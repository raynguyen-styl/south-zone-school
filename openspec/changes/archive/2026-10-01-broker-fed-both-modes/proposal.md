# Proposal — broker-fed-both-modes

## Why

Ray's direction of 30 September 2026: **both modes hook to the database, and the only difference
between them is where the events come from.** Live takes events from real devices through the
Solace broker; Demo takes them from the platform's generator through the local Mosquitto broker.
The data — schools, blocks, rooms, devices, readings, alarms, work orders — is in ClickHouse in
both.

Today the two modes are two hostings. Demo runs the whole platform inside the browser tab, with
no API, no broker and no database; only Live goes through the API and ClickHouse. So the
demonstration never exercises the path the delivered system uses, a school onboarded or a device
fitted in Demo vanishes on reload, and nothing a presenter does in Demo is ever in the store.

This is also what `brief.md Part 02 — What to Build`, *The component map*, describes — *Solace
Event Mesh: every sensor reading, alarm
and work order moves through it*, and *ClickHouse + History: all KPI and replay data … because
every event lands in ClickHouse, any day at any school can be replayed.* The rule this change
removes, *the demonstration must run with nothing but a browser*, was this repository's own
working agreement, not the brief's.

## What Changes

- **BREAKING — Demo no longer runs in the browser.** The in-browser platform (`demoTransport`)
  is removed. Both modes are served by the API, and the page reads both through one transport.
- **One pipeline, two brokers.** The API ingests from **Mosquitto** (`mosquitto:1883`, from
  `atlantic-platform/common`) for Demo and from **Solace** (the SAM POC broker) for Live, both on
  the topic contract `styl/fm/{school}/{building}/{room}/sensor/{type}`, and runs the same rule
  engine, ledgers and roll-up on each. Every stored row says which source it came from.
- **The demo generator and control board run in the API.** The API invents the demonstration's
  readings and publishes them to Mosquitto; a control-board scenario is a command to the API,
  which changes what it publishes. The browser never connects to Mosquitto, which stays
  reachable only inside the platform network. (The assistant's Solace session in the page is
  `assistant-direct-to-mesh`'s, and carries no reading.)
- **Both sources at once; the navbar toggle filters.** The API ingests both brokers
  concurrently, with a separate set of ledgers per source. The toggle chooses which source's
  events, alarms and work orders the screen shows.
- **The estate's structure is in ClickHouse.** The 48-school roster, each onboarded school's
  plan, its blocks and rooms, and its devices are tables in `szs`, seeded from the repository's
  packages on first start. Onboarding a school and fitting, editing or removing a device write
  to them, so they survive a reload and a restart — in both modes.
- **The store is `atlantic-super-admin`'s ClickHouse** (container `clickhouse`, on
  `solace-pubsub-geo-filtering_backend`), on a laptop and on EC2, provisioned by the existing
  `db/clickhouse/provision.sh clickhouse`.
- **A write from the page is authorised by the API.** With the CIAM login on, the API verifies
  the signed-in reader's token on every write; with it off (a laptop), writes need the write
  token unless `SZS_OPEN_WRITES=1` is set for local development. Today's Live screens send no
  credential at all and every write from them is refused.
- **The demonstration clock moves to the API.** Speed, seed and the demo start time are API
  settings; the clock line reads the demo clock the API reports.
- **The working agreement, the specs, the gates and the docs** stop requiring a browser-only
  demonstration. `verify:served` and the smoke walk run against the compose stack.

## Capabilities

### New Capabilities

- `broker-ingestion`: both data sources reach the platform through a broker on the topic
  contract; the demo generator publishes to Mosquitto; staleness is still counted in reports.
- `estate-store`: the roster, plans, blocks, rooms and devices are held in ClickHouse, seeded
  once, read at start, and written by onboarding and device changes.
- `write-authorization`: every write from the page is authorised by the API.

### Modified Capabilities

- `data-source-seam`: the platform is hosted by the API for both sources; the browser-only
  requirement is removed; the mode change filters by source through one transport.
- `clickhouse-history`: every row carries its data source; the store is required, not optional.
- `control-board`: the board drives the API's generator.

## Impact

- `src/platform/`: the tick split into *produce*, *ingest* and *sweep* (the composite `tick`
  kept, so every gate that runs a simulated day still does).
- `api/`: an MQTT client (`mqtt`, MIT, pure JS), Solace ingestion, two platform instances,
  the demo generator loop, per-source routes, the estate store, token verification.
- `src/app/`: one API transport with a source; `demoTransport.js` removed; `main.js` loses the
  demo timer.
- `db/clickhouse/init.sql`: the structure tables and a `data_source` column.
- `docker-compose.yml`, `env.example`, `DEPLOY.md`, `README.md`, `CLAUDE.md`,
  `openspec/config.yaml`, the gates that assumed a browser-only Demo, and `qa/smoke.mjs`.

## What is real, what is simulated

Unchanged in substance. Demo readings are generated — now by the API, through a real broker,
into a real database — and every row says `simulated` and `demo`. Live readings are whatever the
devices on the Solace broker publish, and every row says `live`. School identities are real;
everything inside a footprint is authored. Storing generated readings makes them durable, not
real, and the data-source word on screen still says which is which.

## What the buyer concludes

The demonstration is the delivered system's own path — a broker, an ingestion service, a rule
engine and a store — with only the event source swapped. What a presenter onboards, fits and
fires is still there tomorrow, and the same screen switches between the demonstration's
generator and real devices without a restart.

## Out of scope

- The browser reading the roster from the API. The roster is seeded into the store and served
  from it, but the page keeps the bundled copy of the same file for the island map; switching the
  map to a fetched roster is a later change.
- Real device payload formats beyond the contract stated in the design; an adapter per vendor
  comes when a vendor does.
- Replay of a past day on screen.
