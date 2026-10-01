# Proposal — assistant-direct-to-mesh

## Why

Ray's direction of 30 September 2026: wire the Ask panel to the SAM POC agent **the way
`changi-terminal-demo` does** — the page itself publishes the question on the domain's shared SAM
request topic and listens for the answer on the response and error topics, with the broker login
given to the page as build-time configuration, exactly as Changi and `farm-monitoring` ship it.

Today the page asks `POST /api/assistant/ask` and the API relays the question over its own Solace
session. Neither reference implementation works that way; the relay was this repository's own
choice, made to keep the broker login out of the bundle, and it was described in the commit that
introduced it as the estate's convention when only the topic names were.

Neither `brief.md` nor `context.md` specifies the assistant. This change rests on Ray's direction
alone. It supersedes the wiring half of `assistant-chat-panel` (its `/api/assistant/*` contract and
the relay); that change's panel, rendering and suggestions stand.

## What Changes

- **The page holds its own Solace session for the assistant** (`solclientjs`, over WebSocket),
  publishes `STYL/iot/south-zone-school/system/shared/v1/sam/chat/request` and subscribes the
  matching `response` and `error` topics — Changi's topic triple, envelope and client shape.
- **The broker login is compiled into the bundle.** `VITE_SOLACE_URL`, `VITE_SOLACE_VPN`,
  `VITE_SOLACE_USER` and `VITE_SOLACE_PASSWORD` are build arguments of the web image, as they are
  in Changi's and farm's. **This is an accepted exposure, decided by Ray after it was named:**
  anyone who opens the page can read that login and use it on the broker.
- **Correlation follows Changi**: a reply naming another question's id is never delivered; a reply
  naming no id is delivered when exactly one question is waiting in that browser.
- **The API's relay is removed** — `/api/assistant/status`, `/api/assistant/ask` and `api/sam.js`.
  The API's Solace session stays: it still carries Live's readings.
- **The build-argument gate becomes an allowlist** of exactly the page's Solace and SAM names; any
  other build argument still fails the build, so the database password, the write token and the
  sign-in client secret still cannot reach the bundle.

## Out of scope

- **Why the agent does not answer.** The 504 seen on the UAT host is a question that reached the
  broker and got no reply with its id inside the timeout; moving the transport does not create a
  reply. The SAM POC's event rule for this domain is set up in the console, per
  `docs/sam-poc-setup.md`.
- A chat-only Solace user with a topic ACL. It is the mitigation for the exposure above and needs
  the broker's administrator; until it exists the page uses the login it is given.
- Changi's `mock` mode. This repository never answers in the agent's voice from the page.
- Changi's per-deployment topic overrides. The triple is pinned to `south-zone-school`, so a line
  pasted from a sibling's env cannot send this estate's questions to another demo's agent.

## Simulated and real

The agent, the broker and the topics are real. What the agent reads — the stored history of both
sources — is authored and generated, as everywhere inside a footprint. Nothing about the answer
changes with this change; only the path the question takes.

## What the buyer would conclude

That the dashboard talks to the agent over the same event mesh as the estate's devices, with no
bespoke service in between — the same wiring the other Atlantic demonstrations show. An
integrator who opens the page's source can also see the broker login; that is the cost Ray has
accepted for matching them.
