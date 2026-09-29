# south-zone-schools

A **pre-award demonstration platform** for smart facilities management across the Ministry
of Education's South Zone school cluster in Singapore.

WI-037 / ENG-020.

---

## What this is, and what it is not

**It is not a deployment.** No sensor is installed anywhere. Every reading on every screen
is produced by the platform's own model, and every screen names its data source — `Demo`, or
`Live` and its host — in the clock line.

**It is an argument about a design.** An FM contractor has won the contract to manage 40–50
MOE South Zone campuses. Today their crews walk every school every morning to find burnt
lamps and choked toilets. This exists to show that the walk can stop.

**What is real, and what is not.** School names, addresses, postal codes, coordinates,
education levels, MOE cluster assignments and crests are real and public. Building
footprints are OpenStreetMap's and are attributed in the session menu's licence row.
Everything inside a footprint — rooms, their use, their sensors, every reading — is
generated, and the package files record it. The caretakers are invented.

## The shape of it

**Two schools onboarded, a third's floor plan prepared as a file to upload on stage, and two
modes of operation that are the same system underneath.**

Four working areas:

| Tab | The question it answers |
|---|---|
| **Dashboard** | Where is it, and what is wrong there? |
| **Operations** | What do we do about it, and who is doing it? |
| **Devices** | What is installed, and is it healthy? |
| **Analysis** | What is this actually saving? |

The dashboard carries four altitudes of one selection, drawn flat — the island under school
crests, a school's site plan from its own footprint, a block one floor at a time, a room
furnished by its kind with every device drawn where it is fitted — because they are the same
model seen at different distances, not four screens.

### One system, two data sources

`src/platform/` holds the reading generator, the rule engine, the staleness sweeper, both
ledgers, the assignment rules and the roll-up. It imports no view, touches no DOM and reads
no clock.

- **Demo** hosts it in the browser, driven by the control board. No API, no database, no
  network — a pitch that depends on a container starting is a pitch that can fail in the
  room.
- **Live** hosts it in the API container, reading from a store.

It is the same file in both, and `qa/platform-purity.mjs` fails the build if it ever stops
being. A test boots it from a browser-shaped harness and a Node-shaped one and asserts
byte-identical alarm sequences over a simulated day.

### The third school, from its floor plan file

The build carries no package for the third school. Its floor plan is a file,
[`onboarding/radin-mas-primary.floorplan.json`](onboarding/radin-mas-primary.floorplan.json)
(format `szs-floor-plan/1`): the OpenStreetMap footprint, every block with its floor-to-floor
height, and every level with its elevation and every room's kind and polygon, under a manifest
carrying the plan's sha256 and its counts. `npm run floor-plan` writes it byte for byte from
[`onboarding/source/`](onboarding/source/).

Click the school in the catalogue, choose the file, and the shared validator checks it — its
school, its digest, its counts, the geometry of every room on every level — before anything is
created. The school is created with its rooms and **no device**, and reads *Not instrumented*
until a device is fitted. Any catalogue school accepts a file that names it.

**Fitting it is dragging.** At block and room altitude the side panel offers the twelve sensor
types; drop one on a room of the floor plan, or on the room plan, and it is fitted through the
same `addDevice` command as the form below. At a room, a click fits a type too.

### A room's devices

At room altitude, the side panel adds, edits and removes the room's devices in any school that
is online, whether installed or onboarded on stage. Each change is a platform command, like an
acknowledgement, and it is checked by whichever host applies it: one device per type per room,
because that is what the topic contract can name; a label of at most forty characters; and only
the settings `src/data/registry.js` declares for that type, within its bounds. A refusal comes
back in words.

**A change lives where the platform lives.** In Demo, that is this browser's session. In Live,
it is the API process, which tells every connected screen on `styl/fm/$sys/registry`. Nothing is
written back to a school's package under `src/data/packages/`, so a reload in Demo or an API
restart in Live returns a school to its package. In Live the commands are writes, so they fail
closed without `SZS_WRITE_TOKEN` ([DEPLOY.md](DEPLOY.md)).

### The control board

Not a script. **32 scenarios derived from the twelve sensor types and the published
threshold table**, covering all eight domains and every declared sensor state. Each tile
states the limit it will cross, the published basis of that limit, the severity it expects
and how many reports it will take.

Two gates make that checkable rather than claimed: one fails if anything in the taxonomy is
unreachable from the board, and the other boots the platform headlessly, fires every tile at
a real device and fails unless each one produces exactly the severity it promised.

**[docs/demo-run-of-show.md](docs/demo-run-of-show.md)** is twenty minutes, move by move:
what to click, what to say, and where the answer to every question is on screen.

## Running it

```bash
cp env.example .env          # once; the only file that differs between local and prod
sh db/clickhouse/provision.sh backend-clickhouse-1   # once; see below
docker compose up -d --build
```

Then **http://localhost:8300**.

One compose file for both deployments, and no database of its own. The API joins the
platform network `solace-pubsub-geo-filtering_backend` and keeps Live's history in a `szs`
database on the ClickHouse it finds there as `clickhouse`: bibo-bus's local one on a laptop,
which needs bibo-bus's backend up with its `local` profile, and the shared one on the UAT
host. `provision.sh` creates that database and its user once per machine. Empty
`SZS_CLICKHOUSE_URL` and the API runs an in-memory window instead, and the screen states
that depth rather than implying a database. `docker compose run --rm seed` writes a few days
of marked history into an empty store.

`npm run dev` remains the inner loop for editing the frontend, and is not how the
demonstration is run.

Useful query parameters:

| Parameter | Effect |
| --- | --- |
| `?mode=demo\|live` | Which data source. The navigation bar is the same control. |
| `?tab=dashboard\|operations\|devices\|analysis` | Which working area. |
| `?school=&block=&level=&room=&device=` | Open the dashboard at any altitude, cold. |
| `?panel=board` | Open the control board in the dashboard's side panel. |
| `?seed=<int>` | Reproducible run, so a rehearsal matches the pitch. |
| `?speed=<int>` | Demonstration clock multiplier. Demo only; the screen states it. |

## Verification

```bash
npm run verify      # 18 gates, then the test suite
npm run smoke       # a browser walk of the built product, four altitudes and both sources
docker compose up   # and walk it
```

The gates are arguments rather than assertions. `no-conflation` boots the platform,
acknowledges every alarm and closes every work order and proves neither moved the other.
`determinism` onboards the third school from its floor plan file and proves nothing at the
first two shifted.
`scenario-coverage` fires all 32 board tiles and compares what the rule engine raised
against what each tile promised. `catalogue-silence` proves the other 46 schools carry no
device, no alarm and no status.

**A green build is not a working system.** Bring it up, flip both modes, fire the board,
onboard the third school and walk it in both themes before calling anything done.

## Where things are

| Path | What is in it |
|---|---|
| `src/platform/` | The product, minus the screen. No DOM, no clock, no network. |
| `src/data/` | Everything authored or generated, including every sentence the product claims. |
| `src/data/packages/` | The two schools installed at boot, as data. A school is a package. |
| `onboarding/` | The third school's floor plan file, uploaded on stage, and the programme it is written from. |
| `src/app/` | The seam: the bus, the two transports, the one store. |
| `src/ui/plan/` | The island, the site plan, the floor plan and the room plan, as inline SVG. |
| `src/platform/plan/` | The cutters, the furniture and the device placement: pure geometry. |
| `src/ui/` | Four tabs and the control board. No school is named here. |
| `api/` | The API, hosting the same platform module. |
| `db/clickhouse/` | The schema, with its retention declared in it; `provision.sh`, which puts it and its user on an existing ClickHouse; the seeder. |
| `qa/` | The gates. |
| `openspec/` | Behaviour, specified before it was built. |
