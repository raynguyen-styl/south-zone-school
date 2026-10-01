# Proposal — live-api-bundle-exception

## Why

`assistant-direct-to-mesh` (archived 1 October 2026) compiles the assistant's six Solace and SAM
settings into the bundle, the broker login among them, by Ray's direction of 30 September 2026.
It amended `one-compose-deployment` to say so, but `live-api`'s *The browser reads its
configuration from the API at runtime, and no credential is in it* still states that nothing a
client needs is compiled into the bundle and that no credential appears in it. Two main specs now
disagree, and the one that is wrong is the older.

Neither `brief.md` nor `context.md` speaks to the assistant; this follows Ray's direction.

## What Changes

- `live-api`: the requirement keeps its rule for everything the API serves and names the one
  exception — the assistant's six build-time settings, which are the only thing compiled into the
  bundle and whose login is the only credential that can be in it. Its scenarios read "either
  source" where they read "LIVE", since both sources are served by the API now.

## Out of scope

- Any code. The bundle and the configuration route already behave as the amended requirement
  says; this is the specification catching up.
- The bundle-leak gate both requirements rely on, still unbuilt (carried in
  `assistant-direct-to-mesh` 3.4).

## Simulated and real

Unchanged. Nothing about a reading changes.

## What the buyer would conclude

Nothing new: the specification now says what an integrator reading the bundle would already find.
