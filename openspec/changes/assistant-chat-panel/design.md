# Design — assistant-chat-panel

## Context

The shell (`src/ui/shell.js`) owns the frame: the band, the view, the clock line and one
drawer used by onboarding. `src/main.js` composes everything and is the only browser module
that reads the URL, the clock or a timer. The Live transport already talks to the API with
`fetch` against `API_BASE`.

## Decisions

### A docked panel of its own, not the drawer

The drawer belongs to onboarding and replaces its content when it opens. The assistant is
something a reader keeps open while they walk the product, so it gets its own region,
`.shell__assistant`, docked over the right edge of the view at `--drawer-w`. The view keeps
repainting underneath, and the conversation survives tab changes because the panel is built
once by the shell, not by a view.

### The context is composed where the selection lives

`main.js` already builds the breadcrumb from the selection (`placeOf`). It composes the
assistant's context from the same data — tab, school, block, room, device, panel, the place
as a readable path, and the data-source word — and hands it to the panel on every repaint.
The panel shows it and sends it; it never reads the URL or the store itself. A school id
reaches the panel as data, so no school is named in a UI module.

### The client owns the network, and a missing endpoint is a state

`src/app/assistant/client.js` has two calls:

- `status()` → `GET /api/assistant/status` → `{ connected, name? }`
- `ask({ question, context, history, signal })` → `POST /api/assistant/ask` →
  `{ answer }`, where `answer` is Markdown.

A 404, a network failure or a non-JSON reply from `status()` resolves to
`{ connected: false, reason }` rather than throwing, because a browser-only demonstration
has no API and must still run. `ask()` rejects with a sentence the panel prints.

**The contract the API will implement when it is wired:**

```
GET  /api/assistant/status   → 200 { "connected": true, "name": "South Zone Schools Analyst" }
POST /api/assistant/ask      ← { "question": "...", "context": {...}, "history": [{ "role": "user"|"assistant", "text": "..." }] }
                             → 200 { "answer": "markdown" }   | 4xx/5xx { "error": "sentence" }
```

The API forwards to the agent platform with credentials from its environment
(`SZS_ASSISTANT_URL`, `SZS_ASSISTANT_KEY` or whatever the platform needs). The browser never
holds them — the same rule as the Dockerfiles taking no build arguments.

### Answers are rendered as DOM from a Markdown subset

The agent answers in Markdown with tables. Rendering it with `innerHTML` would let any text in
the database — a work order summary, an alarm basis — become markup in the operator's page.
`src/ui/assistantText.js` parses paragraphs, headings, bullet and numbered lists, bold, italic,
inline and fenced code, and pipe tables, and builds elements with `textContent`. Anything else
is shown as text.

### Copy lives in `src/data/assistant.js`

The panel's standing sentences, the suggested questions and the limits (question length,
history turns sent) are data, like every other authored string and number.

### Time

The panel shows no timestamps and holds no timer. The pending state is a CSS animation. The
stop control aborts the request through an `AbortController` the panel owns.

## Alternatives rejected

- **Call the agent platform straight from the browser.** One file fewer, and it would put the
  platform's key in the shipped JavaScript for anyone who opens the page.
- **Put the chat in the onboarding drawer.** Cheaper, but the two would evict each other, and
  onboarding on stage while the assistant is open is exactly the demonstration moment.
- **A canned reply until the agent is wired.** It would make the design review look finished
  and would be a fabricated answer on screen — the thing rule 1 exists to prevent.
- **`innerHTML` with a sanitiser library.** A dependency and a class of bug, for a subset we
  can build with `createElement`.

## Simulated or stubbed

The connection is stubbed by absence: until the API routes exist, `status()` reports not
connected. Nothing else is stubbed and nothing is simulated.

## Definition of Done criteria served

- **5 — WCAG AA, severity as a word.** The panel is keyboard-operable (Escape closes, focus
  returns to the Ask control, Enter sends, Shift+Enter adds a line), the log is an
  `aria-live` region, the connection state is a word and not only a dot, and both themes use
  tokens only. Demonstrated by opening the panel from the keyboard in both themes.
