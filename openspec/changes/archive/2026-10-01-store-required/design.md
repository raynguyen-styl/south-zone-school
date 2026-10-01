# Design — store-required

## Decision 1 — exit, and let the container restart

At start the API checks the store with the configured user and password (`SELECT 1`, so refused
credentials fail the check), up to ten times three seconds apart, because on `docker compose up`
ClickHouse may still be starting. Then it reads the estate (seeding an empty store first, as
before). Any failure logs one line naming the cause and the setting to look at — the store address,
the user, or "authentication failed" — and the process exits with status 1. `restart:
unless-stopped` brings it back, and it stays down until the store answers. The web container keeps
serving and the page says its data source did not answer.

## Decision 2 — the same rule while running, with a short tolerance

A health counter is fed by the periodic check (every 15 s) and by every write: a success resets it,
a failure increments it. At three consecutive failures the API logs the last reason and exits. That
tolerates one dropped request and stops within about a minute of a real loss, instead of carrying
on while nothing it shows is kept.

## Decision 3 — write, then apply

An onboarding is previewed on a scratch platform — the same `install(…, { fitted: false })` the
platform's own `onboard` runs — and its plan and rooms are written; only then is it installed in
both sources and announced. A device change is previewed with the same pure function the platform
applies (`addDevice`, `editDevice`, `removeDevice` from `src/platform/devices.js`), written, then
applied. A refused write leaves both sources unchanged and answers with a sentence.

## Alternatives rejected

- **A read-only degraded mode** (serve what is in memory, refuse writes). It is still a screen full
  of data with no store behind it, which is what Ray asked to remove.
- **Exit on the first failed write.** A single dropped request would bounce every open screen; three
  in a row is a lost store.
- **Keep apply-then-write and undo on failure.** Undoing an install or a device change in two
  platform instances is more code and more ways to be wrong than not applying it in the first place.

## Simulated or stubbed

Nothing new. The in-process gates and unit tests construct the platform and the stream hub without
a store, as they always have; only `api/index.js` requires one.

## Definition of Done

Serves the brief's history and onboarding claims by making them unconditional. Checked by running
the API with no store address, with a wrong password and with an unreachable store (each exits and
says why), with a working store (it runs, the three browser gates pass), and by stopping the store
under a running API (it exits within the tolerance).
