# Design — broker-fed-both-modes

## Context

`src/platform/platform.js` is one module hosted twice today: by the browser for Demo
(`src/app/transport/demoTransport.js`, stepped by the timer in `src/main.js`) and by the API for
Live (`api/index.js`, stepped by its own interval, persisting to ClickHouse through
`api/clickhouse.js`). Its `tick(at)` does two jobs in one loop: it **generates** a reading for
every device and **judges** it (state, sustain, conditions, staleness, alarms, planned visits).

The shared infrastructure already exists on the laptop and on EC2, on the network
`solace-pubsub-geo-filtering_backend`:

| Service | Owner | Reached as |
|---|---|---|
| ClickHouse 24.8 | `atlantic-super-admin` | `http://clickhouse:8123` |
| Mosquitto 2 | `atlantic-platform/common` | `mqtt://mosquitto:1883` (anonymous; host port loopback-only) |
| Solace (SAM POC) | the platform | `SZS_SOLACE_URL` — `tcps://…` |

## Goals / Non-Goals

**Goals:** one path for both sources — broker → API → ClickHouse → screen; the structure in the
store; both sources ingested at once; the toggle filters; writes from the page authorised.

**Non-goals:** the page fetching the roster (it stays bundled; it is also seeded into the store);
vendor payload adapters; on-screen replay.

## Decisions

### 1. The tick splits into produce, ingest and sweep

```
produce(at)          → readings[]          generator state only: per-school streams,
                                            control-board deviations, silenced devices
ingest(reading)      → void                judge one reading: last value, state, sustain,
                                            this device's current conditions
sweep(at)            → { alarmEvents, workOrderEvents, silent }
                                            close the reporting window: a device with no
                                            reading since the last sweep misses one report;
                                            staleness; alarms.sync; planned visits due
tick(at)             = sweep(at) after ingesting produce(at)   — unchanged behaviour
```

`tick` stays, built from the three, so `qa/determinism.mjs`, `scenario-coverage`,
`no-conflation`, `catalogue-silence` and the test suite still run a simulated day in-process and
still prove the same things. Staleness is still counted in missed reports — a report is *missed*
when no reading arrived in the window a sweep closes — so it holds at any speed and for either
broker. The module still reads no clock and imports no view.

*Alternative rejected.* **A separate generator module outside the platform.** Cleaner on paper;
it would split the control board's deviations from the devices they deviate and double the
places a device list is walked, for no behaviour gained.

### 2. The API hosts two platform instances, one per data source

`platforms = { demo, live }`, each with its own device states and its own ledgers. The structure
(registries) is shared: every onboarding and device change is applied to both. Ledgers are not
shared, because a simulated ammonia spike must never raise an alarm on the live estate, and a
real alarm must never be cleared by the control board.

```
Demo:  API produce(demo clock) ──MQTT──► mosquitto:1883 ──MQTT──► API ingest → platforms.demo ─┐
Live:  devices ──► Solace (SMF) ──────────────────────────────► API ingest → platforms.live ─┤
                                                                                              ▼
                                         ClickHouse szs.* — every row carries data_source ◄──┘
                                                                                              ▼
                                 /api/*?source=demo|live ──SSE──► the page (the toggle picks)
```

**The demo sweep is driven by the stream, not by a second clock.** After publishing a batch the
generator publishes a tick marker on `styl/fm/$sys/tick` on the same MQTT connection. Mosquitto
delivers one publisher's messages in order, so the marker arrives after the batch, and the demo
instance sweeps when it arrives. A reading lost in transit is then a missed report, which is the
truth. Live sweeps on the API's own reporting interval, because real devices send no marker.

**Reading payload on the contract topic**, both brokers:

```json
{ "at": 1790000000000, "values": { "nh3": 18.2, "voc": 1.1 }, "quality": "simulated" }
```

`at` is epoch ms (ISO accepted), `values` are the type's metrics, `quality` is `measured` or
`simulated` and a frame without it is refused — the rule `live-api` already states. A topic that
names no registered device is counted and dropped, never guessed at.

### 3. The demo generator and control board run in the API

The demo instance produces on the **demo clock**: start `SZS_DEMO_START` (07:00 SGT today by
default), speed `SZS_DEMO_SPEED` (60), seed `SZS_SEED`. `fireScenario`, `resolveScenario`,
`silenceDevice` and `resumeDevice` are commands to `platforms.demo`; Live refuses them, as
today. The browser never touches a broker. The `?seed=` and `?speed=` URL parameters go: the
demonstration is now shared by every viewer, so its clock is the server's.

*Alternative rejected.* **The page publishing to Mosquitto over WebSocket** (Changi's pattern).
Mosquitto is anonymous; exposing it would let anyone on the internet inject readings.

### 4. The estate's structure is in ClickHouse

`ReplacingMergeTree(version)` tables, written by insert only, so `szs_api` keeps its
`SELECT, INSERT` grant and nothing is ever rewritten in place:

| Table | Key | Holds |
|---|---|---|
| `szs.schools` | `school_id` | the roster: name, cluster, level, address, postal code, lat, lng |
| `szs.school_plans` | `school_id` | the plan id, origin (`build` \| `upload`), the package as JSON |
| `szs.rooms` | `(school_id, room_id)` | block, level, kind, label, area, capacity — derived at install |
| `szs.devices` | `(school_id, device_id)` | room, type, label, settings as JSON; `deleted` for a removal |

Every row carries `version` (epoch ms) and `deleted`; reads use `FINAL` and `deleted = 0`.

**Start:** if `school_plans` is empty, seed it from the packages installed at boot and their
derived devices, and seed `schools` from the roster. Then build each registry from its plan and
**its devices as the store holds them**, and install it in both instances. **Onboarding** inserts
the plan and its rooms. **A device change** inserts a new device row version. The `installs` log
stays as the record of when a school was onboarded.

`rooms` exists so the agent can query room names — the limitation the agent draft records.

With the store unreachable at start the API installs from the packages in memory, says so in its
source sentence, and retries; nothing it holds is written until the store answers.

### 5. Every row says which source it came from

`data_source LowCardinality(String)` — `demo` or `live` — on `readings`, `alarms` and
`work_orders`, added idempotently by `init.sql` (`ADD COLUMN IF NOT EXISTS … DEFAULT 'live'`, so
existing rows, all Live, keep their meaning). Every read filters by it. Alarm and work-order ids
are numbered per instance, so the same id can exist in both sources: a current-state query groups
by `(data_source, alarm_id)`, never by the id alone.

**The daily aggregate is rebuilt, because it was wrong twice.** `readings_daily` has no source in
its key, so Demo and Live sums would merge into one row; and as a plain `SummingMergeTree` it has
always been summing `min_value` and `max_value` on merge, so a stored minimum is the sum of the
minimums of the parts that merged. It is derived data, so it is replaced rather than repaired:
`szs.readings_daily_v2`, keyed `(data_source, school_id, room_id, device_id, metric, day)`, with
`SimpleAggregateFunction(min|max|sum, …)` columns, its own materialized view, and a one-time
backfill from the 30 days of `readings` still held. The old table and view are left in place,
unread, for an administrator to drop.

### 6. One transport in the page, with a source

`liveTransport.js` becomes `apiTransport.js`, constructed with `source`. Every route takes
`?source=` (`/api/config`, `/api/stream`, `/api/snapshot`, `/api/ledgers`, `/api/history`,
`/api/school/:id`), and a command carries it. `demoTransport.js` is deleted. `main.js` keeps its
role as the only module with a clock, and loses the demo timer: the demo clock arrives on the
stream as the demo instance's `lastAt` and speed.

### 7. Writes from the page are authorised

| Login | A write needs |
|---|---|
| `SZS_AUTH_ENABLED=true` | the signed-in reader's CIAM access token, verified by the API (RS256 against the realm's JWKS, issuer, expiry, `azp` = the configured client) — sent by the page as `Authorization: Bearer` |
| off | `x-szs-token` = `SZS_WRITE_TOKEN`, unless `SZS_OPEN_WRITES=1` (local development; logged at start) |

Verification uses `node:crypto` against keys fetched from the discovery document's `jwks_uri`
and cached; no dependency. The actor recorded on a command becomes the signed-in user's name when
there is one.

## What is simulated or stubbed

- Demo readings are generated by the API; every row says `simulated` and `demo`.
- The Live ingestion accepts the stated payload contract only; no real device has published on
  `styl/fm/…` to this broker yet, so Live shows *no report yet* until one does.
- The page still bundles the roster for the island map (out of scope above).

## Definition of Done criteria served

- **1. Latency ≤ 30 s** — now measurable on Demo too: generator publish → broker → ingest → SSE.
- **2. Onboarding with zero new code** — and the onboarded school survives a restart.
- **3. A silent sensor never renders as a zero** — staleness counted per sweep, for both brokers.
- **4. Work order and alarm never conflated** — two ledgers per source, still separate.

## Risks / Trade-offs

- **The pitch now depends on four containers** (web, API, ClickHouse, Mosquitto). That is the
  risk the removed rule existed to avoid; Ray has accepted it. The API still starts with the
  store down and says so.
- **The demonstration is shared.** One presenter's scenario is every viewer's scenario.
- **MQTT ordering** is per publisher and per connection; the tick marker relies on it. A
  reconnect mid-batch can drop readings, which then read as missed reports — the honest failure.
- **Two instances double memory and CPU**; at 500 devices per source this is small.
- **Anonymous Mosquitto** is safe only because it is not reachable from outside the network.

## Migration

`sh db/clickhouse/provision.sh clickhouse` on each machine re-applies `init.sql` (idempotent:
new tables, new columns). The first API start seeds the structure. No data is lost.
