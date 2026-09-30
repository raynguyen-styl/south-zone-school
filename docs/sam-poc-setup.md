# SAM POC — agent and event rule for the South Zone assistant

What to put in the SAM POC console so the Ask panel is answered by a real agent. Two objects: an
**agent**, and an **event rule** that binds it to this demo's three topics. Written after
`farm-monitoring`'s `ai/sam-agent/sam-poc-setup.md`, the estate's most exercised set-up against
this console; where a figure here comes from farm's measurements it says so.

**The wiring on this side is the API, not the browser.** The API holds the broker session and
relays each question (`api/sam.js`); the page asks `/api/assistant/*`. The broker login is runtime
environment on the API only — see `DEPLOY.md`, *The assistant*.

## 1 · Agent

| Field | Value |
|---|---|
| **Name** | `south-zone-schools-agent` |
| **Display name** | South Zone Schools Analyst |
| **Description** | Read-only analyst for the South Zone Schools demo: why an alarm fired, why a work order is open, late or unassigned, why a caretaker can or cannot take a job, what a sensor has read. Answers the current screen from the `context` the dashboard sends and history from the read-only `szs` ClickHouse connector. Advises only. |
| **Instructions** | The block under *Instructions* in `agent-draft/szs-agent-config.md` — **see the limit below first.** |
| **Model** | The strongest on the POC. It must return strict single-object JSON and chain several queries; a small model breaks the JSON first (farm's finding). |
| **Toolsets** | Only what the instructions name. No generic code-interpreter toolset — its presence is the usual reason a model emits `code`/`function` fields instead of an answer (farm). |
| **Connectors** | ClickHouse, database `szs`, as the read-only `szs_agent` user — never `szs_api`, which can insert. |

### The console limits — the draft does not fit yet

- **Instructions: 10 000 characters, hard.** Past that the field truncates silently, and an agent
  cut mid-sentence misbehaves for reasons nobody traces back to the paste. **The draft's block is
  16 389 characters.** Move *Caretakers and assignment* and *Thresholds* / *Using the database* into
  the two Skills the draft already describes (`assignment-diagnosis`, `telemetry-investigation`),
  and keep the always-on block under ~9 800.
- **A lone-token `{brace}` is rejected** — the console reads `{id}` as one of its own template
  variables. `{a,b}` and `{payload.text}` are fine. The draft has none today.

## 2 · Event rule

| Field | Value |
|---|---|
| Name | `South_Zone_Schools_Queries` |
| **Topics** (incoming) | `STYL/iot/south-zone-school/system/shared/v1/sam/chat/request` |
| Message Format | **JSON** |
| Target Type | Agent |
| Agent | `south-zone-schools-agent` |
| **Success Response** topic | `STYL/iot/south-zone-school/system/shared/v1/sam/chat/response` |
| **Error Response** topic | `STYL/iot/south-zone-school/system/shared/v1/sam/chat/error` |
| Enable structured invocation | **off** to start |
| Defer acknowledgment | **off** |

The API subscribes to the response and error topics **literally**, so the rule must publish to
exactly those strings — not a `…/response/<id>` variant.

The request body is **flat** — the message IS the object:

```json
{ "correlationId": "szs-…", "text": "why is WO-12 late?",
  "context": { "tab": "operations", "place": "Operations · Attention", "dataSource": "Live",
               "schoolId": null, "roomId": null, "history": [ { "role": "user", "text": "…" } ] },
  "ts": 1790000000000, "source": "south-zone-schools" }
```

so `{payload.text}`, `{payload.correlationId}`, `{payload.context}` and `{payload.ts}` resolve
directly in Additional Instructions.

### Additional Instructions

It is the last thing the model reads, so the reply contract is restated here:

```text
Answer this South Zone Schools question: {payload.text}

correlationId: {payload.correlationId}
ts (epoch ms): {payload.ts}
context (what the reader has open, and the conversation so far in context.history): {payload.context}

Reply with ONE raw JSON object and nothing else:
{"correlationId":"<the value above, verbatim>","reply":"<Markdown>","actions":[]}
Write every line break inside reply as \n. No code fences around the object, no text before
or after it. Emit nothing while running queries — only the final object.
```

**Why the id matters more than anything else here.** The API is **strict**: a reply that does
not carry the question's `correlationId` is shown to nobody, because every question from every
reader comes back on the one shared response topic (farm made strict its default after two tabs
on its deployment each rendered the other's answer). An agent that answers in plain Markdown with
no id therefore times out at 40 s. `SZS_SAM_LENIENT_CORRELATION=true` lets an id-less reply reach
a lone waiting question, for a gateway that genuinely cannot echo it — unsafe with two readers.

**Markdown is fine inside `reply`**; the panel renders paragraphs, lists, tables and code as text.
A raw line break inside the JSON string would make the whole message unparseable; the API
repairs that, but the instruction above avoids needing to.

### Enable structured invocation — off

It would enforce the reply shape, but if the console wraps the structured result in its own
envelope the API sees a frame with no answer, treats it as interim, and the question times out
with no visible error (farm). Turn it on only after confirming on the wire that the published
body is still the bare object.

### Defer acknowledgment — off

Deferring makes the broker redeliver a request whose processing failed or timed out; with a
multi-query agent the redelivery lands after the reader has already seen the failure, and they get
a second answer to a question they watched fail (farm). The API's timeout is the retry policy.

## 3 · Timeout

`SZS_SAM_TIMEOUT_MS=40000`, farm's measured figure: a history question is several queries through
the gateway. **Set the agent's own timeout on the POC below 40 s**, so a slow answer arrives as a
frame on the error topic — which the panel shows as a failure with the agent's reason — rather than
as silence.

## 4 · What the API does with each frame

| Frame | Treated as |
|---|---|
| `Request received by gateway…` | receipt — keep waiting |
| no answer text, `final: false`, or an A2A `working`/`submitted` state | interim — keep waiting |
| answer text with this question's `correlationId` | **the answer** |
| answer text with another question's id | somebody else's — dropped |
| answer text with no id | dropped (strict), unless lenient correlation is on |
| `[Template Error …]` in the text | failure: *"The agent failed while writing its answer. Ask again."* |
| anything on the **error** topic | failure, with the frame's text as the reason |

The answer is read from `reply`, `text`, `answer`, `content`, `output` or an A2A `message.parts`,
through `payload` / `message` / `data` / `result` / `body` wrappers, fenced or double-encoded.

## 5 · Checking it on the wire

Before blaming the agent, confirm the rule fires: in the broker's Try-Me console subscribe to
`STYL/iot/south-zone-school/system/shared/v1/sam/chat/>` and ask a question from the panel.
Expect the request frame, then **exactly one** frame on `/response` carrying a non-empty `reply`
and the same `correlationId`. Only interim frames means the final object was never published — a
rule problem, not a prompt problem. Then `curl -s https://<host>/api/assistant/status` should read
`"connected": true`, and the API log `assistant: broker session up`.
