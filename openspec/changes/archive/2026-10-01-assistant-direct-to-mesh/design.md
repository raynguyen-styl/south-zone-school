# Design — assistant-direct-to-mesh

## Decision 1 — the page's own session, loaded only when asked for

`src/app/assistant/solaceSession.js` is the one browser module that imports `solclientjs`, and it
imports it dynamically, so the bundle's entry chunk does not carry the client and a deployment
with the assistant off never downloads it. The interface is Changi's `solaceTransport.js`
(`connect`, `subscribe`, `publish` JSON, `on('state' | 'message')`, `connected`, `detail`), less
its wall-clock reads: `qa/no-wall-clock.mjs` allows a clock in `src/main.js` only, so the session
reads none and the client takes `nowMs`, `schedule`, `cancel` and `newId` from `main.js`.

A browser reaches Solace over WebSocket only. `VITE_SOLACE_URL` must be the broker's `wss://`
(or `ws://`) address; the API's `tcps://` SMF address will not open in a page, and the panel says
so in words rather than failing to connect.

## Decision 2 — Changi's client, this repository's parser

`src/app/assistant/client.js` keeps the panel's interface (`status()`, `ask({question, context,
history, signal})`) and implements it as Changi's `createSamClient`: a pending map keyed by
`correlationId`, a publish on the request topic, a timeout, and delivery from the response or error
topic. The request is the flat `{ correlationId, text, context, ts, source }`, with the
conversation in `context.history`, as the API's relay sent it.

The frame parser is the API's `samReply.js`, moved to `src/app/assistant/samReply.js` unchanged.
It is Changi's parser plus what `farm-monitoring` and `iot-platform` learned on the wire: the
gateway's "Request received by gateway…" receipt and unfinished A2A frames keep the question
waiting, and SAM's `[Template Error]` is a failure. Changi's parser would deliver the receipt to a
lone waiting question as its answer.

**Correlation is Changi's.** Another question's id is never delivered. No id at all goes to the
single question waiting in this browser. `farm-monitoring` made strict matching its default
because two tabs each rendered the other's answer; with the session in the browser, the pending
map is one reader's, so the no-id fallback can only confuse two readers who ask within the same
few seconds, which is the tradeoff Changi ships.

## Decision 3 — build arguments, allowlisted

The web image takes `VITE_SOLACE_URL`, `VITE_SOLACE_VPN`, `VITE_SOLACE_USER`,
`VITE_SOLACE_PASSWORD`, `VITE_SAM_MODE` and `VITE_SAM_TIMEOUT_MS`, and nothing else.
`qa/no-build-args.mjs` checks each `ARG` and each `args:` key against that list. `VITE_SAM_MODE`
is `solace` or off, as Changi's; default off, so a build with no Solace settings says the
assistant is off rather than failing to connect.

The timeout default stays 40 s, `farm-monitoring`'s measured figure for a history question;
Changi's 25 s is what the UAT host is currently set to and is what produced the 504 there.

## Alternatives rejected

- **Keep the relay.** Rejected by Ray: it is not how the reference demonstrations work.
- **Hand the login to the signed-in page at runtime from the API.** Keeps the build-argument rule
  and makes the login reachable only after sign-in, but every signed-in reader still receives it,
  and it is not Changi's wiring. Offered; not chosen.
- **A chat-only Solace user.** The right mitigation for either approach; needs the broker's
  administrator. Carried forward, not rejected.

## Risks

- **The broker login is public.** It is the same login the API uses to take in Live's readings on
  `styl/fm/>`, so a reader who lifts it from the bundle can publish readings the Live screen would
  judge as real. Mitigation: a chat-only user whose ACL allows publishing the request topic and
  subscribing the response and error topics, and nothing else.
- **Changing the login needs a rebuild of the web image**, where every other setting takes effect
  on a restart. `DEPLOY.md` says so.

## Definition of Done

This serves none of the brief's criteria directly; it is the assistant's wiring. It is checked by
the unit tests of the client against a fake session, by the smoke walk (the panel opens, says why
it is not connected where no broker is configured, and closes), and on the UAT host by one
question answered, per `docs/sam-poc-setup.md` §5.
