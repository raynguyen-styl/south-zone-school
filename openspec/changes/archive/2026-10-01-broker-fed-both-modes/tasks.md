# Tasks — broker-fed-both-modes

Ordered so the build is green after every section.

## 1. The platform splits its tick

- [x] 1.1 `src/platform/platform.js`: `produce(at)`, `ingest(reading)`, `sweep(at)`; `tick(at)` built from them; `silenced` becomes a generator flag, missed reports are counted at the sweep
- [x] 1.2 Test: a simulated day by produce → ingest → sweep raises the same alarm sequence as `tick`; a reading lost between produce and ingest is a missed report
- [x] 1.3 `npm run verify` green with no gate changed

## 2. The store holds the estate and the data source

- [x] 2.1 `db/clickhouse/init.sql`: `schools`, `school_plans`, `rooms`, `devices` (ReplacingMergeTree by version, `deleted`); `data_source` on readings, alarms, work orders; `readings_daily_v2` with its view and a one-time backfill
- [x] 2.2 `api/estateStore.js`: seed when empty, load plans and devices, write a plan with its rooms, write a device version; pure SQL builders tested
- [x] 2.3 `src/platform/registry.js` / `platform.install`: build a registry from a plan and stored device records
- [ ] 2.4 **Blocked on Ray**: `sh db/clickhouse/provision.sh clickhouse` against `atlantic-super-admin`'s instance — that stack does not start until `CLICKHOUSE_PASSWORD` is set in its own `.env`. The schema was applied to bibo-bus's `backend-clickhouse-1` and to a throwaway instance, both clean

## 3. The API ingests from two brokers

- [x] 3.1 `mqtt` as a runtime dependency; `api/mqtt.js` (connect, subscribe, publish JSON) against `mosquitto:1883`
- [x] 3.2 `api/index.js`, on the `api/solace.js` session: subscribe `styl/fm/>` on the Live session (shared with the SAM relay)
- [x] 3.3 `api/ingest.js`: parse a contract topic and body into a reading, refuse the rest with a count; pure and tested
- [x] 3.4 `api/index.js`: `platforms.demo` and `platforms.live`; the demo loop (produce on the demo clock → publish → tick marker); the Demo sweep on the marker, the Live sweep on the interval; every write to the store tagged; structure changes applied to both and written
- [x] 3.5 Routes take `?source=` — config, stream, snapshot, ledgers, history, school — and commands carry it; board commands go to Demo only
- [x] 3.6 `api/sourceHub.js`: a stream that cannot resume opens on the current picture (last reading per device, silences, ledgers, tick), written before the screen joins; replayed readings carry no release stamp; `deviceDetail.js` says so

## 4. The page reads both sources from the API

- [x] 4.1 `src/app/transport/apiTransport.js` (from `liveTransport.js`) with a `source`; `demoTransport.js` removed
- [x] 4.2 `src/main.js`: no demo timer; the demo clock from the stream; `?seed`/`?speed` retired
- [x] 4.3 `src/app/transport/modes.js`, `src/data/sources.js`, `src/app/source.js`: sentences for the broker-fed sources
- [x] 4.4 The page sends the signed-in reader's token on writes

## 5. Writes are authorised

- [x] 5.1 `api/verifyToken.js`: verify a CIAM access token against the realm's JWKS (RS256, issuer, expiry, azp); cache the keys
- [x] 5.2 `mayWrite`: token when the login is on; write token or `SZS_OPEN_WRITES=1` when off; the actor from the token
- [x] 5.3 Tests: a valid token passes; a bad signature, another issuer, an expired token are refused

## 6. Deployment, gates, docs

- [x] 6.1 `docker-compose.yml`: `SZS_MQTT_URL`, demo clock settings, `SZS_OPEN_WRITES`; `env.example`
- [x] 6.2 Gates and tests that assumed a browser-hosted Demo: `test/seam.test.js`, `qa/smoke.mjs` (against the stack), `qa/disclosure.mjs` phrases, anything importing `demoTransport`
- [x] 6.3 `CLAUDE.md`, `README.md`, `openspec/config.yaml`, `DEPLOY.md`: both modes through the API and the store; the removed rule; running it
- [x] 6.4 `agent-draft/szs-agent-config.md`: `data_source` in every query, `readings_daily_v2`, the `rooms` table

## 7. Verification

- [x] 7.1 `npm run verify` — 18 gates and the test suite
- [ ] 7.2 **Blocked on Ray**: `docker compose up -d --build` with `atlantic-super-admin`'s ClickHouse and `common`'s Mosquitto; `/api/config?source=demo` reports the broker and the store — after 2.4, and after the line with an empty key in this checkout's `.env` is fixed (compose refuses the file); the `szs_api` password that line exposed should be rotated by rerunning `provision.sh`
- [ ] 7.3 **Blocked on Ray** (after 7.2): on the wire: readings on `styl/fm/#` in Mosquitto; rows in `szs.readings` with `data_source = demo`
  - Done against a throwaway `clickhouse-server:24.8` on 127.0.0.1:18123 (schema from `init.sql`): the store is seeded on first start (48 schools, 2 plans, 257 rooms, 489 devices), readings and `readings_daily_v2` fill with `data_source = demo`. Still to do against `atlantic-super-admin`'s instance.
- [ ] 7.4 **Blocked on Ray** (after 7.2): `SZS_SMOKE_BASE=http://127.0.0.1:8300 npm run verify:served` — 3 browser gates
  - Passes against the API on the host behind `vite preview` (127.0.0.1:4173), with and without a store, four walks in a row. The walk's band and fitting steps were racing the 10-second report cycle; both now follow their element by identity. Still to do against the compose stack on 8300.
- [ ] 7.5 **Blocked on Ray** (after 7.2): restart the API: an onboarded school and a fitted device are still there
  - Done against the throwaway store: after the walk, a restarted API read 3 schools from the store and Radin Mas's three fitted devices in both sources. Still to do against `atlantic-super-admin`'s instance.
- [ ] 7.6 **Blocked on Ray**: a real device publishing on Solace, for Live readings

## Carried forward at archive (1 October 2026)

Archived with 2.4 and 7.2–7.6 open, as `szs-uat-deployment` was: each is blocked on Ray and says
on what, and the code they verify is in place and verified everywhere this machine could reach.
Found during the work and not done by it, for a later change to take:

- **No screen reads stored history.** The page's charts and device history start when the
  screen opens and grow from the stream; `transport.history()` and `GET /api/history?source=` are
  built and filtered by source, and nothing calls them. A screen opened at noon shows the morning
  only once a backfill is added.
- **A rehearsal cannot be reset from the stage.** An onboarding and a fitted device are stored,
  as `estate-store` requires, so after one run the staged school is no longer staged, and the
  smoke walk's onboarding step fails against a store that has been walked once. Today the only
  reset is emptying the store (*A store is optional*, its third scenario). Proposed: a
  write-authorised "reset the demonstration" command that returns the estate to the build's two
  schools — Ray to decide.