# Tasks — assistant-direct-to-mesh

## 1. The page's session and client

- [x] 1.1 `src/app/assistant/solaceSession.js`: the one browser module that imports `solclientjs`, dynamically; Changi's interface, no clock
- [x] 1.2 `src/app/assistant/samReply.js`: the parser moved from `api/`, unchanged
- [x] 1.3 `src/app/assistant/client.js`: Changi's client behind the panel's `status()` / `ask()`; Changi's correlation; timeout; stop
- [x] 1.4 `src/config/env.js` reads the six build-time settings; `src/data/assistant.js` holds the topic domain, source and timeout
- [x] 1.5 `src/main.js` builds the client with the clock, timers and id source

## 2. The API relay goes

- [x] 2.1 Remove `/api/assistant/status`, `/api/assistant/ask` and `api/sam.js`; the session stays for Live
- [x] 2.2 `api/samConfig.js` keeps the session's settings only — renamed `api/meshConfig.js` (`meshSettings`)

## 3. Build and gates

- [x] 3.1 `Dockerfile` and `docker-compose.yml`: the six build arguments, from `.env`; `.dockerignore` keeps `.env` out of the build context, which Vite would otherwise read on its own
- [x] 3.2 `qa/no-build-args.mjs`: an allowlist of exactly those six; it reads compose's list form, and fails on a planted `ARG SZS_WRITE_TOKEN` and a planted client secret
- [x] 3.3 Tests: the client against a fake session (published request, own answer, another's answer dropped, no-id fallback, receipt waits, error topic, timeout, late answer, stop, not-connected reasons); the parser tests move with it — `test/assistantClient.test.js`, 16 tests
- [ ] 3.4 **Carried forward, not built by this change**: the bundle-leak gate `one-compose-deployment` has required since `szs-twin-rebuild` (`qa/no-bundle-leaks.mjs`) was never written. It matters more now that the bundle can hold a login; until it exists, 5.2 checks `dist/` by hand

## 4. Docs

- [x] 4.1 `CLAUDE.md`, `DEPLOY.md`, `env.example`, `docs/sam-poc-setup.md`, `README.md`: the page holds the session; the exposure; `wss://`; a rebuild to change the login. Also `openspec/config.yaml` and `broker-fed-both-modes`' proposal, which said the page never connects to a broker

## 5. Verification

- [x] 5.1 `npm run verify` — 18 gates and the test suite: 210 tests pass
- [x] 5.2 `npm run build`; the entry chunk carries no `solclientjs`; with no `VITE_SOLACE_*` the bundle carries no broker address
  - Built through the web Dockerfile's build stage, not the host, so the checkout's environment file could not reach it. The 521 KB `solclientjs` library is its own chunk, reached only by `import()`; the entry chunk carries no broker address and no login, only the setting names the panel's sentences use. A second build with placeholder arguments (`wss://broker.invalid:443`, `placeholder-user`, `solace`, `25000`) carried each into the bundle.
- [x] 5.3 `verify:served` — 3 browser gates; the smoke opens the assistant and reads why it is not connected
  - Passes on the Docker-built bundle behind `vite preview`, against a fresh API: attribution, no-rendered-topics, smoke 188 checks. The old `/api/assistant/status` answers 404.
- [ ] 5.4 A round trip against the local broker: a question published by the page, an answer published back with its id, shown in the panel
  - **Not done**: there is no Solace broker on this machine (the local Mosquitto speaks MQTT, not SMF), and the UAT broker's login is not readable here. The client is proven against a fake session; the real round trip is 5.5.
- [ ] 5.5 **Blocked on Ray**: the SAM POC event rule for `south-zone-school`, and one question answered on the UAT host
- [ ] 5.6 **Blocked on the broker's administrator**: a chat-only Solace user, then `VITE_SOLACE_USER` / `VITE_SOLACE_PASSWORD` switched to it

## Carried forward at archive (1 October 2026)

Archived with 3.4 and 5.4–5.6 open. 5.5 and 5.6 are blocked on Ray and on the broker's
administrator; 5.4 cannot be run on this machine and is subsumed by 5.5; 3.4 is the bundle-leak
gate `one-compose-deployment` has required since `szs-twin-rebuild`, still unbuilt and now more
useful. The delta was moved from a new `assistant` capability onto `assistant-chat`, which
`assistant-chat-panel` created, so the assistant is specified in one place.
