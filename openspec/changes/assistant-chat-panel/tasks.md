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

## 5. Blocked — on Ray (agent platform details)

- [ ] 5.1 API routes `GET /api/assistant/status` and `POST /api/assistant/ask`, forwarding to the agent platform using configuration from the API's environment
- [ ] 5.2 `env.example` and `DEPLOY.md`: the assistant's environment variables
- [ ] 5.3 Smoke against a connected assistant
