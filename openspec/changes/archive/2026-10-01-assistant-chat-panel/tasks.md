# Tasks — assistant-chat-panel

## 1. Data and client

- [x] 1.1 `src/data/assistant.js`: panel copy, suggested questions by context, limits
- [x] 1.2 `src/app/assistant/client.js`: `status()` and `ask()` against `/api/assistant/*`; a missing endpoint resolves to not connected

## 2. Panel

- [x] 2.1 `src/ui/assistantText.js`: safe Markdown subset to DOM
- [x] 2.2 `src/ui/assistant.js`: header with connection word, context line and switch, log with suggestions, message states (pending with stop, failed with retry, answered with copy), composer
- [x] 2.3 Shell region `.shell__assistant`; Ask control in the band
- [x] 2.4 `src/main.js` builds the client and the panel, composes the context from the selection, and refreshes it on repaint
- [x] 2.5 Styles in tokens only, both themes (`src/styles/assistant.css`); the shell pins its three rows so the panel can share the view's row and leave the band and clock line uncovered

## 3. Gates and tests

- [x] 3.1 Unit tests: Markdown subset (tables, lists, code, markup shown as text); client maps 404 and network failure to not connected
- [x] 3.2 `qa/smoke.mjs`: open the panel from the band, see *Not connected*, send a question and see it marked not sent, close with Escape

## 4. Verification

- [x] 4.1 `npx openspec validate assistant-chat-panel --strict`
- [x] 4.2 `npm run verify`
- [x] 4.3 `npm run verify:built` and `npm run verify:served`
- [x] 4.4 Screenshots in both themes: empty with a room open, not sent, and an answer with a table (the answer from a route stub in the screenshot script only)

## Carried forward

At phone width the application already overflows before the panel opens (the band is clipped), and the panel inherits that. A responsive frame is a separate change.

## 5. Wiring the agent over the event mesh (Ray, 29 September 2026: "the same as Changi")

- [x] 5.1 `solclientjs` as a runtime dependency, imported by `api/` only
- [x] 5.2 `api/samReply.js`: Changi's reply parser, pure and tested
- [x] 5.3 `api/sam.js`: the relay — one broker session, the topic triple, correlation, single-pending fallback, interim frames ignored, timeout, in-flight and per-minute bounds; transport injectable for tests
- [x] 5.4 `api/index.js`: `GET /api/assistant/status` and `POST /api/assistant/ask`, validated against `ASSISTANT_LIMITS`; not connected when the broker is not configured
- [x] 5.5 `docker-compose.yml` (all but the broker password line, which the session's secret guard would not let an agent write — Ray adds it), `env.example`, `DEPLOY.md`: the broker and topic variables, and the SAM gateway handler to configure
- [x] 5.6 Tests: parser shapes; relay correlation, foreign id dropped, single-pending fallback, error topic, timeout, bounds; the bundle holds no broker setting
- [x] 5.7 `npm run verify`, `npm run build`, `npm run verify:served`; `docker compose up` with the broker unset shows *Not connected*
- [x] 5.7a Aligned with `iot-platform` (flat request, history in context, receipt and A2A frames, template errors, request shape); its env names (`SOLACE_*`, `VITE_SOLACE_*`, `VITE_SAM_*`) read by `api/samConfig.js`, the API reading the whole `.env` through `env_file`, so its lines paste unchanged. Topics deliberately not taken from its names
- [ ] 5.8 **Blocked on Ray**: the broker's WebSocket URL, VPN and login for `.env`, and the SAM event-mesh gateway handler on the SAM side. Then ask from the panel against the connected agent — **carried forward** (archived 1 October 2026) as `assistant-direct-to-mesh` 5.5 and 5.6, which moved the question from the API's relay into the page, as `changi-terminal-demo` asks it; the relay this change built (5.4–5.6, 5.7a) was removed there
