# Proposal — store-required

## Why

Ray, 1 October 2026: with `SZS_CLICKHOUSE_PASSWORD` deliberately wrong, the dashboard still
came up full of data — "fix that, I don't need fallback".

Today the store is optional by specification (`clickhouse-history`, *A store is optional, and its
absence is stated rather than implied*; `estate-store`, *With the store unreachable the API still
starts, and says so*). With no store address, an unreachable store or refused credentials, the API
installs the build's two schools, generates Demo's readings, keeps history in memory and states it
in one clause of the source sentence. The screen looks like a working estate. Since
`broker-fed-both-modes` the store holds the estate and both sources' history, so a deployment
without it is not a degraded demonstration but a different one, and a reader cannot tell.

Two quieter fallbacks go with it: an onboarding or a device change the store refuses is applied in
memory anyway and only logged ("onboarded but not stored"), and a reading batch the store refuses
is logged and dropped while the screen carries on.

Neither `brief.md` nor `context.md` addresses this; it follows Ray's direction. It is consistent
with `brief.md Part 02 — What to Build`, *ClickHouse + History*: every event lands in ClickHouse.

## What Changes

- **The API does not run without its store.** No store address, a store that does not answer
  within its start-up retries, refused credentials, or an estate that cannot be read: the API logs
  the reason — naming the setting, never a value — and exits. It serves nothing.
- **Losing the store while running stops the API.** Three consecutive failures — a check or a
  write — and the API logs why and exits; the container restarts and does not come up again until
  the store answers. Open screens say the stream has stopped, as they do for any lost API.
- **A structure change is written before it is applied.** An onboarding or a device change the
  store refuses is not made, and the reader is told.
- The in-memory history window, the build-schools estate and their sentences are removed from the
  API. The compose file's store address defaults to `http://clickhouse:8123`.

## Out of scope

- The browser. It already says, in words, that its data source did not answer, and that the stream
  has stopped.
- The brokers. A missing Mosquitto or Solace session is still stated on screen and does not stop
  the API: those are where events come from, not where the estate is.
- Unit tests and gates that run the platform in-process: they never needed a store and still do
  not.

## Simulated and real

Unchanged: Demo's readings are generated, Live's are devices'. What changes is that neither is
shown unless the store is there to keep it.

## What the buyer would conclude

That what is on screen is what is in the database. A demonstration that runs without its store is
one where onboarding and history quietly do not persist; that can no longer happen.
