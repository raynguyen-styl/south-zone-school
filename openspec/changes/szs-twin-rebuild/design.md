## Context

Three competing designs were written and judged three times. The judges picked three
different winners, which is the useful result: each was right about a different lens, and
the disagreement is where the real decisions are.

| | brief | build | demo | robust | honest | total (3 judges) |
| --- | --- | --- | --- | --- | --- | --- |
| **D1** one bus, two sources, three altitudes | 8 | 6 | 9 | 7 | 9 | **118** |
| D2 one twin, two feeds | 7 | 9 | 7 | 8 | 8 | 117 |
| D3 one pipeline, two sources | 9 | 5 | 8 | 6 | 9 | 113 |

**This design starts from D1, corrects its three factual errors, and grafts every idea the
judges named.** D1 wins on aggregate, and it wins on the one question none of the others
answers cheaply: where the rule engine runs. D2's restraint becomes this design's
operational discipline; D3's honesty plumbing becomes its disclosure layer. Judge 3 put it
exactly right — D1 is the visual specification, D2's seam is what makes D1's scene
buildable, and D3's server-side placement is then a hosting change rather than a rewrite.

The three corrections, made once, here, before anything is frozen:

```
three ^0.171                → ^0.186, already installed, with OrbitControls,
                              CSS2DRenderer and GLTFLoader present
GESP footprint --seed 11    → the REAL OSM footprint already extracted to metres,
                              cut into six authored wings, validated to zero
                              containment and overlap problems (plan id redhill-close)
third school = Ang Mo Kio   → Radin Mas Primary School, 1 Bukit Purmei Avenue 099840,
                              cluster S4 — real OSM footprint, six wings, 41 rooms
                              on level 1, already cut and already validated
                              (plan id bukit-purmei)
```

The camera flying the length of the island is good theatre and it costs a validated
41-room cut plus the question *why is a North Zone school in your South Zone demo*, from a
buyer who knows the roster. Keep the instinct for a later school.

What exists and is load-bearing already: the taxonomy (8 domains, 12 types, six topic
patterns with school and building before type), the published-standard thresholds with
authority and basis, the twin roll-up with staleness counted in missed reports, the
deterministic reading generator, the 48-campus roster with real identity, 48 crests on
disk, two ledgers that cannot reach each other, and twelve build gates. What is wrong is
everything above them: a scripted four-fault demo, an SVG relief map, an SVG floor plan,
no device management, no backend, no history, and twenty-five specs describing that.

## Goals / Non-Goals

**Goals:**

- One platform module, hosted twice, so DEMO and LIVE are provably the same judgement.
- A three.js estate of Singapore under school crests, and a three.js school twin massed
  from the real footprint — fancy enough to be the reason the room leans forward.
- A control board that can fire every scenario the system supports, with the coverage
  proved at build time and displayed at run time.
- A third school onboarded on stage from a package, with the evidence computed rather than
  typed.
- One compose file, one `.env`, ClickHouse behind a profile, no build argument anywhere.
- Every screen stating its data source, and every reading carrying its own quality.

**Non-Goals:**

- No frontend framework, no TypeScript, no state library, no login. Unchanged.
- No elapsed-millisecond staleness anywhere, in either mode, at any clock speed.
- No broker in the seven-minute path. Mosquitto exists behind a second profile.
- No fabricated survey. The "3D scan" is a generated massing and says so.
- No editable thresholds. Configuration that does nothing is not offered.
- No claim that LIVE is measured. LIVE is a statement about the transport.

## Decisions

### 1. The platform is one DOM-free module, and the only thing that changes is who hosts it

**This is the decision every other decision hangs off, and it is the question a technical
evaluator asks first.** `src/platform/` — the reading generator, the rule engine, the
staleness sweeper, the alarm ledger and the work-order ledger — is one module that touches
no DOM, reads no clock and imports nothing from `src/ui`. In DEMO the browser hosts it. In
LIVE the `api` container hosts it. Same file, same tests, one judgement.

```
DEMO — a static bundle. No server, no network, no docker.
  control board ─▶ platform ─▶ bus ─▶ store ─▶ views
                   └ telemetry ▸ rules ▸ ledgers ┘
                   src/platform/ — DOM-free, clock-free

LIVE — the same module, hosted by the api container.
  gateway │ mqtt │ POST /api/ingest
        └─▶ platform ─┬─▶ ClickHouse (history)
             the SAME  ├─▶ styl/fm/{school}/alarm + /workorder  (when a broker is configured)
             src/      └─▶ SSE ─▶ bus ─▶ store ─▶ views   (byte-identical above the bus)
```

`qa/platform-purity.mjs` asserts that nothing under `src/platform/` imports `src/ui`,
`src/app`, `document`, `window`, `Date.now` or `performance`. That gate is what turns "the
same module" from a claim into a checked property, and it is the gate that stops the two
hosts from silently diverging while ten people build in parallel.

Three consequences worth stating out loud, because each answers a question that will be
asked. Two open tabs in LIVE cannot double-raise, because the server owns the ledgers and
the originating tab waits for the envelope rather than optimistically mutating. Alarms
accrue overnight in LIVE with nobody watching, because the API is running. And the rule
engine sits where the Build Brief's component map puts it — ThingsBoard, server-side —
so `SZS_RULES_SOURCE=mesh` plus `api/adapters/thingsboard.js` is a documented seam rather
than a rewrite.

*Alternatives rejected.* The rule engine in the browser in both modes (D2) — cheapest, one
copy, and it means no browser open, no alarm in ClickHouse, two tabs are two judgements,
and the alarm topic the brief specifies is never published by a rule engine at all. The
rule engine only in the API (D3) — architecturally the cleanest, and it makes DEMO depend
on a running Node process, which is the wrong risk to carry into a seven-minute pitch on a
machine that may not be ours.

**Serves DoD 4** — the ledgers are in the module, separate, in both modes.

### 2. DEMO runs with no server at all, and that is a requirement, not a convenience

**The pitch is the deliverable, and the pitch machine may be borrowed.** `npm run dev` and
the built bundle opened from disk both give a complete, fireable, onboardable
demonstration with no API, no database and no network. LIVE is where the API is the system.

This is the largest architectural fork among the three designs and it is a risk-appetite
question, not a technical one. The answer is that a demo which needs `docker compose up`
to show anything has a failure mode whose recovery time is longer than the meeting.

*Alternatives rejected.* Making the demo source live in the API so there is exactly one
data path (D3) — it is the more beautiful architecture and it buys a second process
standing between the presenter and a screen.

### 3. LIVE's default source is our own gateway inside the API; MQTT is shipped, profiled and rehearsable

**The brief names Solace and no credential exists, so a broker in the seven-minute path is
theatre with an outage attached.** Three sources, one interface, selected by
`SZS_SOURCE`:

| `SZS_SOURCE` | what it is | where it runs |
| --- | --- | --- |
| `gateway` (default) | the API's scheduler ticking the platform at the taxonomy's real per-type intervals | in the pitch |
| `mqtt` | a real subscription on `styl/fm/+/#` against Mosquitto, or Solace by URL | profile `local-broker`, rehearsal |
| `ingest-only` | `POST /api/ingest`, bearer-token gated, failing closed on an empty token | the seam a partner gateway calls |

Solace PubSub+ accepts MQTT 3.1.1 on 1883/8883 natively, so `api/sources/mqttSource.js`
**is** the Solace adapter with a URL change. That sentence lives in `api/adapters/solace.md`
and in DEPLOY.md, not in a slide. `api/sources/publisher.mjs` (profile `local-broker`)
publishes the brief's four telemetry patterns onto Mosquitto so the MQTT path is walked
before anyone claims it works.

And the contract is not only a naming convention here: when a broker is configured,
`SZS_PUBLISH_CONTRACT_TOPICS=true` makes the rule engine publish its alarms onto
`styl/fm/{schoolId}/alarm` and dispatch publish onto `.../workorder`, so a portfolio
subscriber on `styl/fm/+/#` sees exactly what the brief specifies. Whether or not a broker
is present, every envelope on the internal bus carries its contract topic and
`qa/topic-contract.mjs` fails the build on a topic that does not match.

*Alternatives rejected.* Mosquitto as the mandatory LIVE source (D3) — the most faithful
and the most moving parts; it becomes the default the day a Solace client-username with an
ACL scoped to `styl/fm/>` is issued, which is an open question for the owner. `solclientjs`
in the browser — puts a broker credential in a public bundle.

### 4. Staleness advances on report boundaries and never divides elapsed time

**CLAUDE.md rule 5 is quoted verbatim in the repository and a reviewer will check it
literally.** `src/platform/staleness.js` holds a per-device next-expected-report instant.
On each sweep it advances one expected-interval boundary per device and increments
`missedReports` when nothing landed in that window. It never computes
`floor((now - lastSeen) / interval)`. At 1× the two arithmetics agree; under clock skew, a
paused container or a restarted API they do not, and only one of them can be defended out
loud. `qa/no-elapsed-staleness.mjs` greps for the division pattern across `src/` and
`api/` and fails the build on it.

Which means DoD 3 is demonstrable in LIVE, not only in DEMO — and the numbers are worth
stating because a designer previously concluded it was impossible: a `circuit-energy`
clamp reports every 60 s and goes STALE after 4 missed reports. Silence one and it reads
STALE about five minutes later, at 1× real time, with no clock trick. The System tab's
**Silence a device** control does exactly that, and only when our own gateway is the
publisher — it tells the gateway to stop publishing, which is a real cessation the rule
engine discovers by counting, not an injected alarm. It is absent when the publisher is
not ours, and it writes an operator event either way.

**Serves DoD 3**, in both modes, on screen, with the missed-report count on the row and no
number beside it.

### 5. LIVE runs at 1× real time, and that is why LIVE looks calm

There is no speed multiplier in LIVE. The time controls on the board are visible and
disabled with the reason. A compressed LIVE that says it is compressed is defensible; a
LIVE that runs sixty times faster than the sensors it claims to read invites the one
question this whole prototype exists to survive.

### 6. The crest is the marker, the word is beside it, and the catalogue is silent

**The estate answers where the contract is, which is the question that comes before what
is wrong with it.** Singapore's 55 URA planning areas extrude out of a shader-gradient
sea; the areas holding an onboarded school stand taller and carry a soft ground glow. Each
onboarded school stands under a crest plate — a `Sprite` with `sizeAttenuation: false` at
a fixed 64 px, so a crest reads from the back of a pitch room at every zoom — ringed in the
colour of its **highest** open severity, with the severity WORD in a mono badge beside it
as a `CSS2D` label.

```
 Estate                                                  ┌── Portfolio ──────────────┐
 ╭──────────────────────────────────────────────╮        │ Gan Eng Seng School       │
 │           ·  ·   ⬤ S1 · 7 schools             │       │  CRITICAL · 1 stale       │
 │    ⬤ S2 · 5        ·   ·    ⬤ S3 · 9          │       │  jobs 2 · 412 kWh ▁▃▅▇    │
 │  ·        ╭─────╮                             │       │ Gan Eng Seng Primary      │
 │      ╭────┤crest│  GAN ENG SENG SCHOOL        │       │  NORMAL                   │
 │      │    ╰──┬──╯  ┏━━━━━━━━┓                 │       │  jobs — · 288 kWh ▁▂▃▂    │
 │    ╭─┴──╮    │     ┃CRITICAL┃                 │       ├───────────────────────────┤
 │    │crest│  GAN ENG SENG PRIMARY              │       │ Catalogue · 46 schools    │
 │    ╰──┬─╯    ┏━━━━━━┓                         │       │ under contract, not       │
 │       │      ┃NORMAL┃                         │       │ instrumented    ▸ S1 … S7 │
 ╰──────────────────────────────────────────────╯        └───────────────────────────┘
 Onboarded 2 · CRITICAL 1 · NORMAL 1 · STALE 1 device · Catalogue 46 · no telemetry
 URA Master Plan 2019 · crests as published on MOE SchoolFinder · no basemap tiles
```

**Onboarded crests never cluster.** With two onboarded schools a donut aggregates precisely
the two things the map exists to show. Overlapping onboarded discs settle by lengthening
their stems with a leader line — true positions kept, the crest never moved off its ground
point. The 46 catalogue schools are 60 % size, greyed monogram plates, no ring, no word, no
telemetry, and above a camera-distance threshold they collapse into **cluster-office chips
labelled S1 … S7 with a count** — a grouping an estates manager recognises, not an
arbitrary grid cell. `qa/catalogue-silence.mjs` asserts the store holds no device for any
roster school without a package, which is the cheapest possible answer to *what are those
other 46 pins actually showing me*.

Camera: a 2.4 s intro flight from high north-west to a south-east oblique framing S1–S7;
presets on keys (1 whole zone, 2 onboarded, F fit selection); every flight cut to 0 ms
under `prefers-reduced-motion`. Click a crest and the camera flies 1.4 s while the plate
fades, the estate crossfades, and the school's floor slabs scale y 0→1 staggered 60 ms out
of its own footprint.

*Alternatives rejected.* MapLibre over CARTO tiles, the TreeTilt way — a network fetch on
every pan, the viewport disclosed to a third party, a blank map on venue wifi, and flat.
Supercluster donuts over everything (D3) — two dependencies to sort 48 points, and a donut
that hides which school is critical.

**Serves DoD 5** — the word is on the marker, not only in a panel.

### 7. The twin is massing from the real footprint, and every altitude shows its own worst status

Blocks → floors → rooms, each coloured by the worst status **inside it**, so a block reads
as the worst thing in it and the presenter can see *where* before clicking. Click a block
and its floors explode into trays, each floor's edge glowing its own worst status, so
"Level 2 of Block B" is sayable from ten metres away. Click a floor, then a room; the room
lifts and the panel opens.

```
 Estate › Gan Eng Seng School › Block A · Arena ring › L2 › Washroom A2-03
 ┌ Severity │ Energy │ Occupancy ┐          [Scan] [2D plan P] [Replay]
 ╭─────────────────────────────────────────╮ ┌ A2-03 · Washroom ───────────────┐
 │       ╱▔▔▔▔▔▔▔▔╲   Block B · WARNING    │ │ CRITICAL  washroom-air          │
 │     ╱  L4 NORMAL ╲                      │ │  NH₃ 38.4 ppm vs 35 ppm STEL    │
 │   ╱   L3 NORMAL   ╲                     │ │  ▁▂▃▅▇▇   simulated             │
 │  ┃━━ L2 CRITICAL ━━┃  floors exploded   │ │ STALE     cubicle-occupancy     │
 │   ╲   L1 WARNING   ╱                    │ │  NO REPORT · 4 missed reports   │
 │    ╲──────▓───────╱  Block A · CRITICAL │ ├ Alarms 2 ─────── Acknowledge ───┤
 │        ▓ = selected room, lifted        │ ├ Work orders 1 ── Raise/Advance ─┤
 ╰─────────────────────────────────────────╯ └─────────────────────────────────┘
 Building footprint from OpenStreetMap (ODbL). Synthetic layout inside it — rooms,
 their use and their sensors are a representative arrangement, not a drawing of record.
```

A room whose devices are all silent is hatched `--status-stale` with a dashed edge and the
word STALE — **never** coloured as NORMAL. A room with no device is `--surface-card`, flat,
labelled *not instrumented*. Device pins inside the selected room are shape-coded by kind
(sphere continuous, diamond discrete, cube cumulative, tetrahedron asset) with severity as
the treatment, which is MPA's rule and reads better than twelve flat glyphs.

Three named lenses above the scene, each with its band WORD on the label: **Severity**
(default), **Energy** (cool bands by circuit watts against rating; rooms with no circuit
sensor or a silent one are hatched *no reading*, never at the bottom of the scale; no
`--status-*` colour is used, asserted in smoke by computed style), and **Occupancy**
(BOOKED·OCCUPIED / BOOKED·EMPTY / UNBOOKED·OCCUPIED / EMPTY against the timetable, with CO₂
on the label). Promoting occupancy from a hidden key to a named lens is what makes the
brief's *an over-timetable, stuffy room stands out without a click* legible to a buyer who
has not been told which key to press.

**The alert band is a strip fixed under the nav, full width, at every altitude.** The right
edge is spoken for three times over — room panel, control-board drawer, portfolio panel —
and the brief asks only that the band be fixed in the frame.

The 2D floor plan survives as `src/ui/school/floorPlan.js`: a manual toggle (P) **and** the
automatic fallback when `new WebGLRenderer()` throws, with the same panel, band, selection
and keyboard. The brief's own language is "the floor plan or 3D massing", and leaving the
visible deliverable with nothing when a borrowed laptop refuses WebGL is the one hole none
of the fancy is worth. Rehearse once in fallback mode.

**Serves DoD 3 and DoD 5.**

### 8. The control board is generated from the taxonomy, and both halves of its coverage are checked

**"Show off ALL possibilities" is a checked property, not a count of tiles.** The catalogue
is derived from `SENSOR_TYPES` and `DOMAINS` rather than hand-written, and two gates run:

- `qa/catalogue-coverage.mjs` fails the build if any of the 12 types or 8 domains has no
  scenario, if any declared discrete state (`vacant` / `engaged` / `out-of-service`,
  `closed` / `open` / `held-open`) is unreachable from the board, or if any `CRITICAL_RANK`
  kind has no scenario that raises it. A hand-written catalogue can satisfy "one tile per
  type" while leaving half the states the system supports unreachable.
- `qa/scenario-coverage.mjs` boots the platform headlessly against the demo transport and
  asserts that every scenario whose `expect` names a severity produces **exactly** that
  alarm within its stated number of reports, and that every *no alarm by design* tile
  (lights-on-empty-room, booked-empty, recess-queue, door-open-traffic) produces none.

Completeness is worth much less than proven behaviour, and the second gate is what stops a
presenter promising the wrong severity on stage.

```
┌ Control board ────────────────────────────── D ──┐
│ Firing at: GES › Block A › L2 › Washroom A2-03   │
│ [Pick on plan] [Random room of kind ▾] [School]  │
├──────────────────────────────────────────────────┤
│ Shown this session                               │
│ types 7/12 · domains 5/8 · silent ✓ · job ✓ · ack│
├ Washroom & Hygiene ──────────────────────────────┤
│ ┌ Ammonia · short-term ──────────── CRITICAL ┐   │
│ │ 38.4 ppm vs 35 ppm · WSH First Schedule    │   │
│ │ Expected: CRITICAL after 2 reports         │   │
│ │                    [Fire]  [Step 1 report] │   │
│ └────────────────────────────────────────────┘   │
│ ┌ Recess queue ──────────── no alarm by design ┐ │
├ Armed · 2 ───────────────────────────────────────┤
│ ammonia-stel  .../a2-03/sensor/washroom-air      │
│ 3 reports · ALARM raised     [Resolve]  [Show]   │
├ Event log ───────────────────────────────────────┤
│ styl/fm/gan-eng-seng-school/a/a2-03/sensor/…     │
└──────────────────────────────────────────────────┘
```

Four affordances earn their place. The **target strip** inherits whatever the presenter last
clicked in the twin, plus *Pick on plan*, *Random room of kind* and *Whole school* — so
firing is two clicks and never a dropdown hunt while the room watches. Every tile states
the threshold, its basis and **lands in n reports** *before* it is pressed, with *Step one
report* beside it, so debounce never surprises anyone. The **coverage meter** is computed
from what this session actually fired, so the presenter can see what they have not yet
shown. And the **event-log tail** shows the last eight envelopes with their contract topics,
which is the best evidence in the build that the taxonomy is live.

Two tiles exist purely to demonstrate DoD 4 from both directions. **close-job-alarm-stays**
closes the newest work order at the target and points at the still-red room. **planned-
maintenance** raises a work order with no alarm behind it. One click each; nothing else in
the build answers that criterion as fast.

In LIVE the board is **visible and disabled** with the reason on screen — *Injections exist
only in DEMO* — because the owner's rule says DEMO and LIVE are the same working system,
and a missing button contradicts that. `SZS_DEMO_CONTROLS=disabled` additionally returns
403 from `/api/demo/*` and `/api/mode`. The disabled board is the product claim; the 403 is
the security boundary. They are different things and both are needed.

### 9. Honesty is composed once and printed everywhere, and quality travels per reading

**A per-surface sentence about the data source is right until the day one measured sensor
appears beside 119 simulated ones — then every sentence is wrong at once.** So two
mechanisms, not one.

The **source line** is composed in exactly one place: `transport.describe().sourceLine`. In
LIVE its content comes verbatim from `GET /api/config` → `disclosure.sourceLine`, which the
API composes from its real state, so the browser cannot word a claim the server is not
doing. `qa/no-mode-literals.mjs` forbids the strings `DEMO`, `LIVE` and `Source:` anywhere
outside `src/app/transport/**` and `src/data/**`.

```
DEMO  Source: demo control board in this browser · no sensor is installed ·
      rule engine runs in this browser · history: 24 reports held in this browser · clock ×60
LIVE  Source: api at <origin> · gateway: simulated — no sensor is installed ·
      rule engine runs in the api container · history: ClickHouse fm, 400 days
LOST  LIVE · DISCONNECTED · last event 3 heartbeats ago
```

The **quality field** is per reading, not per screen: `quality: 'measured' | 'simulated'` on
every telemetry envelope. The API **rejects** a payload without it and counts the rejection
on the System tab. ClickHouse stores it as an `Enum8`. Sensors has a Quality column. The
room panel gives a simulated reading the `--sim-fg` treatment and the word. Analysis footers
state the share of simulated rows in the window they aggregated. That survives contact with
a real gateway; a sentence in the chrome does not.

`qa/disclosure.mjs` runs **inside the image build** against the BUILT script and requires
every durable phrase. `qa/no-bundle-leaks.mjs` fails the build if any `.env` key name or a
password-shaped value reaches `dist/`. `qa/smoke.mjs` boots both modes, and in LIVE kills
the `api` container and asserts the word DISCONNECTED appears within two heartbeats — a
failure nobody proves is visible is a failure that will be silent in the room.

### 10. A school is a package on disk, validated on the server, and the evidence is computed

`packages/<school-id>/` holds `manifest.json` (counts, provenance, **sha256 per file**),
`school.json` (identity read from the roster — a package may not rename a school),
`footprint.geojson` (WGS84, with the real OSM way and relation ids in
`properties.source`), `floors.json` (the 2D scan: room polygons in metres from the
cutters), `plan-L1.svg … plan-Ln.svg` (the human-readable sheets, with a title block and
the provenance sentence in the border), `massing.glb` (the 3D scan), `registry.csv` and
`programme.json`.

**`registry.csv` is the artefact that makes "onboards without a developer" concrete**:
`device_id, building_id, room_id, room_kind, sensor_type, topic, rated_w, capacity,
expected_lux, expected_interval_ms, stale_after_missed`. It is the row-per-device list a
facilities manager would hand to ThingsBoard, with topics built by the taxonomy's own
builders so 100 % of them must match `styl/fm/+/#`.

The **3D scan is binary glTF**, written by a ~150-line `scripts/lib/gltfWriter.mjs` (three's
`GLTFExporter` wants DOM globals in Node), and it is **loaded back into the school scene
under a Scan toggle** via `GLTFLoader` while the selectable rooms stay built from
`floors.json`. That turns the `.glb` from a file in a folder nobody opens into the thing on
screen when the presenter says *this is the 3D scan we generated*.

Import is validated **server-side** in LIVE — manifest hashes, `assertIdentifier` on every
id, `parseTopic` + `matchesRollup` on every topic, every room polygon inside its outline
with no overlaps, kinds against `ROOM_KINDS`, types against `SENSOR_TYPES`, the school id
present in the roster — with a 10 MB cap and no path from an uploaded file name to a disk
path. In DEMO the browser runs the **same validator module**, because DEMO has no server by
design. The evidence card is computed by whichever side validated, and says so:

```
Radin Mas Primary School · 1 Bukit Purmei Avenue · S4
blocks 6 · rooms 41 on L1 · devices 118 · topics 118/118 matched by styl/fm/+/#
footprint: OpenStreetMap relation 2302714, ways 542146987 and 1553605924 (ODbL)
onboarded in 0.31 s · new code: none · integrations added: none
```

The crest rises on the island with the words **NO REPORT YET** until its first interval
lands — never a zero, not even for a school that is thirty seconds old.

**Disk and git are the source of truth for a package**, not ClickHouse. A package is
inspectable, diffable and onboardable with the API down; ClickHouse holds a
`fm.device_registry` copy for joins. A wiped database between rehearsals loses history, not
schools. The manifest's sha256 digests feed `qa/determinism.mjs`, so a package edit that
silently renames every room id fails `verify` instead of failing on stage.

**Serves DoD 2**, demonstrated on stage and gated by `qa/no-campus-literals.mjs`, which
forbids any school id anywhere in `src/` outside `src/data/roster.js`.

### 11. Two tables, disjoint enums, and a gate that parses the DDL

**DoD 4 asserted at the storage layer is the answer a technical evaluator accepts.**
`fm.alarm_events` and `fm.workorder_events` are separate append-only tables with separate
status enums. `qa/schema-conflation.mjs` **parses** the DDL and fails if the two status
enums share a value, or if a column named `value`, `threshold`, `metric` or `severity`
appears on the work-order table. Grepping for column names catches the obvious case;
parsing the enums catches the subtle one.

Both ledgers gain append-only `hydrate(events)` so a LIVE restart rebuilds them by replay,
and neither gains a `clear()`. Replay is what keeps the ledgers append-only, which is what
makes the gate meaningful. In the header, at every estate row and on the System tab, alarms
and open work orders are **two counts that are never summed**.

Retention is 400 days for raw telemetry and 3 years for hourly aggregates and both ledgers.
The longer window is the brief's third job — *the data pays for the next school* — and
year-on-year utilisation is only answerable with a year of it. Every seeded row carries
`source='seed'` and `quality='simulated'`, and the Analysis footer states the share.

### 12. Ranking is by condition first, with the brief's ordering one click away

The brief says the portfolio view is sorted by open work orders (§01, §03) and also that
the ranking must match a manual walk-through (DoD 6). Those two disagree the moment a
critical alarm has no work order yet.

**Default: worst open condition → staleness → warning count → open work orders.** A walk
finds conditions, not tickets, and DoD 6 is the criterion being measured. Open work orders
and today's kWh are both columns on every row, and a sort control offers *by open work
orders* as the brief names it. The DoD 6 check runs against the default, and the sort
control says which is which. Nothing is hidden either way.

### 13. The scripted demo dies; the work-order board lives

The owner said delete the fake scripted demo. That kills `openOvernightJob`,
`openPlannedWork`, the re-fire key, the four-fault opening and the scripted morning route.
It does not kill the **Work** section: alarms and work orders side by side, never summed,
with trade, crew, parts, due time and a route grouped by trade. The brief's first job is
*a caretaker gets a work order, not a data dump*, and a route is a legitimate feature — only
the script was fake. Every job on the board was raised by a visible action: the control
board, an operator, or planned work seeded at boot and labelled `planned`.

### 14. Zero dependencies in the API, one compose file, and a lazy nginx upstream

`api/` speaks to ClickHouse over ClickHouse's own HTTP interface with `fetch` and
`FORMAT JSONEachRow` — which is exactly what a client library wraps, and is one fewer thing
to audit and one fewer thing to fail natively on the aarch64 Graviton host. The only
optional dependency is `mqtt`, pure JS, imported dynamically and only when
`SZS_SOURCE=mqtt`.

**The single highest-value operational decision in this design is four lines of nginx:**

```nginx
resolver 127.0.0.11 valid=10s;
set $api http://api:8400;
location /api/ { proxy_pass $api; proxy_buffering off; proxy_cache off;
                 proxy_http_version 1.1; proxy_set_header Connection ''; }
```

nginx resolves the upstream lazily, so a dead API cannot crash-loop the web container and
cannot take DEMO — which needs no API at all — off the screen. The bundle stays up and the
shell says *API unreachable* in words. `depends_on: { api: { condition: service_started,
required: false } }`, never `service_healthy`.

`depends_on: { clickhouse: { condition: service_healthy, required: false } }` is what lets
one compose file start in production with the profile off. ClickHouse carries
`max_server_memory_usage_to_ram_ratio 0.5` for the day somebody sets
`COMPOSE_PROFILES=local` in the shared host's `.env` by mistake, and DEPLOY.md says in bold
that they must not — that host runs on the order of fifty containers on fifteen gigabytes.

Zero build arguments anywhere, asserted by `qa/no-build-args.mjs`. Everything the browser
needs arrives from `GET /api/config` at runtime; everything the API needs arrives as
runtime environment; credentials live only in the API's environment.

### 15. The stream degrades visibly, and reconnects losslessly

SSE, not WebSocket (nothing flows browser→server on the stream; commands are POSTs) and not
polling (it would spend the 30 s DoD 1 budget on the poll interval). An in-memory ring of
the last 5,000 envelopes is served against `Last-Event-ID`, so a short reconnect through a
buffering proxy loses nothing. A 5 s heartbeat; after three missed heartbeats the chip
reads DISCONNECTED with the count. If no event arrives for 45 s the client falls back to
polling `/api/snapshot` every 10 s and the System tab says *stream buffered, polling* — a
buffering corporate proxy at the venue then leaves a working demo rather than a frozen
screen, and it still says what happened.

### 16. Quality is chosen at boot, and every flight can be turned off

`renderer.capabilities` picks a tier at boot — shadows off, pixel ratio 1, no transmission
material on the weak tier — with `?quality=low` as an escape hatch and `?quality=high` to
force. `prefers-reduced-motion` zeroes every camera flight and every tween. Smoke asserts
first paint under 2 s on the built bundle, because three.js roughly sextuples it.

## Alternatives rejected

- **MapLibre GL over CARTO raster tiles, the TreeTilt way.** A tile fetch on every pan
  fails on venue wifi, discloses the viewport to a third party, and reads as a web map
  rather than a twin. TreeTilt's marker idea — status on the pin, a legend with live counts,
  click to open — is kept; the tile basemap is what is replaced.
- **Supercluster, or donut clustering of onboarded schools.** Two onboarded schools
  aggregated into a donut hides exactly what the map exists to show. Catalogue crests
  collapse into S1–S7 cluster chips instead; onboarded crests settle by stem length.
- **The rule engine in the browser in LIVE.** No browser open, no alarm in ClickHouse; two
  tabs are two judgements; the alarm topic is never published by a rule engine.
- **The rule engine only in the API, with DEMO served from it.** The cleanest architecture,
  and it makes the pitch depend on a running Node process.
- **`@clickhouse/client` or any ORM.** It wraps the HTTP interface this design uses
  directly. Zero dependencies in `api/` means nothing to audit and nothing native to fail on
  aarch64.
- **Postgres or SQLite for the ledgers.** A second database is a second thing to run in the
  pitch room. Append-only event tables with replay on read are adequate and the owner asked
  for ClickHouse.
- **WebSocket, or polling.** Nothing streams browser→server; SSE reconnects natively with
  `Last-Event-ID` and needs one nginx directive rather than an upgrade block. Polling spends
  the latency budget on the interval, and is kept only as the degraded path.
- **Wavefront OBJ for the 3D scan.** Plain text and dependency-free, and it cannot be loaded
  back into the scene under a Scan toggle without another loader, so the artefact stays a
  file nobody opens. A 150-line glTF writer produces the thing that goes on screen.
- **three's `GLTFExporter` in Node.** It reaches for DOM globals.
- **A fabricated point cloud presented as a survey.** It would be a fake measurement. A
  generated plan sheet and a generated massing that both say *generated* are drawings.
- **A single mega scene from 50 km to 5 m.** Precision, LOD and weeks of polish for a
  transition nobody notices twice. Two scenes, one renderer, a director crossfade.
- **Build-time `VITE_*` configuration, the sibling repos' pattern.** Anything in the bundle
  is public, and changing it needs a rebuild. One image serves local and prod with only
  `.env` differing, which is the owner's requirement.
- **Two compose files, or a `docker-compose.prod.yml`.** Two files drift, and the drift is
  discovered in the room.
- **Editable thresholds, the MPA way.** Statutory and standard figures are not the
  operator's to move, and operational bands are rule-engine configuration in delivery. The
  read-only table with authority and basis is the stronger claim. *Flagged to the owner.*
- **Keycloak or any login on the API.** Forbidden by the no-login rule. `SZS_DEMO_CONTROLS`,
  an `Origin` allow-list and a fail-closed ingest token replace it, and DEPLOY.md says the
  write routes must sit behind the platform's proxy rules before public exposure.
- **ThingsBoard CE in the local profile.** About 2 GB of Java and Postgres to demonstrate a
  contract the API's own rule engine already honours on the wire. A documented adapter stub
  instead.
- **A framework for the control board's state.** The board is tiles bound to a data
  catalogue and a command function, and it is the most-changed file in the week before a
  pitch, so it should be the plainest.

## Risks / Trade-offs

**Scope is the largest risk, and it is the same one D1 named about itself.** Ten work
packages, three.js scenes, an API, ClickHouse, a control board and a package model is the
biggest change this repository has taken. Mitigation: WP0 freezes every contract — envelope
shapes, the `Transport` interface, the platform API, the store API, the route shapes and
the full token list — on day one, and publishes a recorded SSE session
(`api/fixtures/stream.ndjson` plus a 30-line replay server) so WP5–WP8 build against real
data before WP3's API exists. If the calendar tightens, WP0/1/2/4/5/6/7 is a complete DEMO
pitch, and WP3 lands LIVE behind it.

**The GPU budget is unproven on the actual machine.** Shadow maps, `MeshPhysicalMaterial`
with transmission, ACES tone mapping and 48 `CanvasTexture` crests can drop below 30 fps on
integrated graphics. The auto quality tier and `?quality=low` are designed in and unproven
until somebody runs it on the projector. **This is a rehearsal task, not a code task, and it
must have a slot.**

**LIVE is still simulated at the gateway.** No sensor exists. Every surface says so and the
quality field says so per reading, but a presenter who narrates LIVE as *real sensors* undoes
all of it in one sentence. The run-of-show scripts the sentence.

**Sharing `src/platform/` between Vite and Node.** `qa/platform-purity.mjs` catches the
import; a Node dynamic-import smoke of every module the API imports catches the rest, and
both run in `npm run verify` rather than at container start in the room.

**Unauthenticated write routes on a public host.** `POST /api/schools` takes a file upload
and `POST /api/ingest` takes telemetry, on a host with no login. The envelope is
`SZS_DEMO_CONTROLS`, an `Origin` allow-list, a fail-closed bearer token, a 10 MB cap and
strict validation — and that is not the same as an authenticated API. **Named for the owner
below; confirm with whoever owns that host before it is reachable from outside.**

**48 crests over a 30 km island will collide**, particularly around Bishan and Ang Mo Kio.
Stem settling plus S1–S7 chips handle it in theory; label legibility at projector distance
has not been tested at any distance.

**Two tabs in DEMO are two independent estates.** The source line says *in this browser* so
a second screen does not mislead, but a presenter mirroring to a second laptop should know.

**The colour-literal gate now covers shader uniforms and canvas textures**, where a hex is
easiest to forget. `src/scene/palette.js` is the only module allowed to read a token, and
the gate greps `src/scene/**` for hex and rgb literals.

**Three of the four judges' unresolved conflicts were risk-appetite calls, not technical
ones**, and every one of them has been decided above rather than deferred. If the owner
disagrees with any, the ones that would cost real rework are decisions 1, 2 and 3.

## What is simulated or stubbed

| Real | Simulated, generated or stubbed |
| --- | --- |
| School names, addresses, postal codes, coordinates, clusters, levels, crests | Every block, room, device and reading inside a footprint |
| Building footprints — OpenStreetMap, attributed on screen with way and relation ids, for all three schools | Room layouts cut from those footprints — representative, not a drawing of record |
| The topic contract, checked at build and carried on every envelope | The gateway that publishes on it — the API's own scheduler, labelled *simulated — no sensor is installed* |
| The rule engine, the thresholds and their published basis | Every reading it evaluates |
| The measured API→paint hop | The radio, gateway and broker hops — a design budget, labelled as one |
| ClickHouse, its schema, its TTLs and its queries | 14 days of seeded history, `source='seed'`, `quality='simulated'`, stated on every chart |
| Two ledgers, their lifecycles and the gate that keeps them apart | Every alarm and every work order in them |
| `POST /api/ingest` as a working, token-gated route | That anything external calls it today |
| `mqttSource.js` against Mosquitto, walked in the `local-broker` profile | Solace — the same client with a URL change, no credential issued |
| `api/adapters/thingsboard.js` — the mapping, documented | Its body, which throws until a tenant exists |
| The `.glb` massing and the SVG plan sheets, generated deterministically | That either is a survey. Neither is measured, and both say so in the drawing border |
| The package validator, its hashes and the evidence card | The device budget behind the 118 devices it counts |

## DoD criteria served

**DoD 1 — sensor to dashboard ≤ 30 s.** The API stamps `emittedAtMs` on every SSE envelope;
`src/main.js` measures envelope-arrival to paint and the System tab shows it beside the
committed figure and the hop table, with only the measured hop marked measured. SSE makes
the budget trivial by construction; polling would have spent it. Smoke asserts the figure
is present and numeric in both modes.

**DoD 2 — second-school onboarding, zero new code.** Radin Mas Primary is a package and a
click. The evidence card is computed, not typed, and reads *onboarded in 0.31 s · new code:
none · integrations added: none*. `qa/no-campus-literals.mjs` forbids a school id anywhere
in `src/` outside `roster.js`; `qa/package-validity.mjs` validates every package and
re-runs the overlap test; `qa/determinism.mjs` proves importing a third school moves
nothing at the first two.

**DoD 3 — a silent sensor is never a zero.** STALE is counted in missed reports by a
boundary-advancing sweeper, never by dividing elapsed time
(`qa/no-elapsed-staleness.mjs`). A stale device shows the word and the count and **no
number**. A room whose devices are all silent is hatched, never NORMAL. Demonstrated in
DEMO by the board's silence tile, and in LIVE by the System tab's *Silence a device* against
our own gateway — a 1-minute circuit clamp reaches STALE about five minutes later at 1×,
with no clock trick.

**DoD 4 — work order and alarm never conflated.** Two ledgers with no reference between
them, two ClickHouse tables with disjoint enums parsed by `qa/schema-conflation.mjs`, two
counts never summed in the header, `qa/no-conflation.mjs` running a simulated day against
the platform and the API routes, and two control-board tiles that demonstrate the separation
in one click from each direction.

**DoD 5 — WCAG AA, severity as a word.** The severity word is a `CSS2D` DOM label in the 3D
scene, a mono badge on every crest plate, and a column in every table — so it is real text a
screen reader gets and `qa/wcag-contrast.mjs` can audit in both themes. The Energy lens uses
no `--status-*` colour and carries its band word, asserted in smoke by computed style.

**DoD 6 — ranking matches a manual walk-through.** One derivation feeds the estate crest,
the portfolio panel and the morning route. The default ordering is condition first, the
brief's work-order ordering is a sort toggle, and the DoD 6 check names which it ran
against.

---

## Decision log

Every entry below resolved a genuine disagreement between the three designs, or a
question the brief does not settle. The reason matters more than the choice: a later
change that wants to reverse one should have to argue with the reason.

### Which design to build from

**Design 1 (one bus, two sources, three altitudes), corrected on three facts, with every graft the judges named**

It has the highest aggregate score across the three judges (118 vs 117 vs 113), it wins the owner's own lens (item 5, everything must look fancy) by treating the crest-to-massing transition and the presenter's board as the product rather than as deferred polish, and — as judge 3 put it — its pure platform seam is precisely what lets design 2's restraint and design 3's server-side placement be adopted later without touching a module.

### Where the rule engine runs

**One DOM-free, clock-free module under src/platform/, hosted by the browser in DEMO and by the api container in LIVE**

It is the only placement that satisfies all three lenses at once: DEMO needs no server, LIVE puts rules where the Build Brief's component map puts them, two tabs cannot double-raise, and alarms accrue overnight with nobody watching. qa/platform-purity.mjs turns 'the same module' into a checked property rather than a claim.

### Whether DEMO may depend on a running server

**No. DEMO is a static bundle: no API, no database, no network, no docker**

The pitch is the deliverable and the machine may be borrowed. A demo whose recovery time exceeds the meeting is not a demo. This is a risk-appetite call, and it is the one place where brief fidelity would have cost the buyer.

### The identity of the third school

**Radin Mas Primary School, 1 Bukit Purmei Avenue 099840, cluster S4 — site plan id bukit-purmei**

Its real OSM footprint is already extracted to metres, cut into six authored wings and validated to zero containment and overlap problems with 41 rooms on level 1. All three designs were stale here; two picked Zhangde, one picked Ang Mo Kio, which is outside the zone. A real footprint beside a real footprint is the honest configuration and the geometry work is done.

### Gan Eng Seng Primary's footprint

**Its already-extracted real OSM footprint (relation 2302713, way 172100564), plan id redhill-close — not a seed-11 generated one**

Design 1 would have thrown away finished, validated work and downgraded the on-screen provenance sentence from real to synthetic, which is the opposite direction from every other decision here.

### The three.js version

**^0.186, already installed with OrbitControls, CSS2DRenderer and GLTFLoader**

Design 1 pinned ^0.171 from a reference repo. Trivial, and it would have caused an install churn on day one of WP0.

### The LIVE transport

**Default SZS_SOURCE=gateway (the API's own scheduler ticking the platform); mqtt behind the local-broker profile against Mosquitto; POST /api/ingest bearer-gated as the third**

The brief names Solace but no credential and no topic ACL exists, so a broker in the seven-minute path is a third process that can fail in the room. Solace PubSub+ accepts MQTT 3.1.1 natively, so mqttSource.js IS the Solace adapter with a URL change — shipped, profiled and rehearsable, which keeps the fidelity without betting the pitch on it.

### Whether the topic contract is load-bearing or a naming convention

**Every internal bus envelope carries its contract topic and qa/topic-contract.mjs gates it; when a broker is configured, the rule engine publishes alarms onto styl/fm/{schoolId}/alarm and dispatch onto .../workorder**

Design 3's best structural idea. A portfolio subscriber on styl/fm/+/# then sees exactly what the brief specifies, and the wire is the contract rather than a convention — without requiring a broker to be present for the demo to run.

### How missed reports are counted in LIVE

**A staleness sweeper advances one expected-interval boundary per device and increments the count; no elapsed-millisecond division anywhere, gated by qa/no-elapsed-staleness.mjs**

CLAUDE.md rule 5 is quoted verbatim in the repository and a reviewer will check it literally. At 1x the two arithmetics agree; under clock skew, a paused container or a restarted API they do not, and only one of them can be defended out loud.

### Whether a silent sensor can be demonstrated in LIVE

**Yes. The System tab carries 'Silence a device' when our own gateway is the publisher; a circuit-energy clamp reports every 60 s and goes STALE after 4 missed reports, about five minutes at 1x**

Design 1 conceded DoD 3 could not be shown in LIVE inside seven minutes, having looked at the two-hour consumable interval rather than the one-minute clamp. Telling the gateway to stop publishing is a real cessation the rule engine discovers by counting — not an injected alarm. The control is absent when the publisher is not ours, and writes an operator event either way.

### LIVE clock speed

**1x real time, always. Time controls are visible and disabled in LIVE with the reason**

A compressed LIVE that states its compression is defensible; a LIVE running sixty times faster than the sensors it claims to read invites the one question this prototype exists to survive. LIVE looking calm is the honest outcome.

### Clustering on the estate

**Onboarded crests never cluster and settle by lengthening their stems; catalogue crests collapse into S1-S7 cluster-office chips above a camera-distance threshold**

With two onboarded schools a donut aggregates precisely the two things the map exists to show. Cluster offices are a grouping an estates manager recognises, unlike a grid cell, and 48 crests over a 30 km island genuinely do collide around Bishan and Ang Mo Kio.

### What the portfolio ranks by

**Default: worst open condition, then staleness, then warning count, then open work orders. The brief's 'by open work orders' is a sort toggle, and both figures are columns on every row**

The brief says both, in different sections, and they disagree the moment a critical alarm has no work order yet. DoD 6 is the criterion being measured and a walk finds conditions, not tickets. The toggle keeps the brief's own wording available and the sort control says which is which.

### The alert band's placement

**A full-width strip fixed under the nav, at every altitude**

The right edge is spoken for three times over — room panel, control-board drawer, portfolio panel — and the brief asks only that the band be fixed in the frame whatever else is on screen.

### The control board in production

**Visible and disabled with the reason on screen; SZS_DEMO_CONTROLS=disabled additionally returns 403 from /api/demo/* and /api/mode**

The owner's rule 4 says DEMO and LIVE are the same working system, and a missing button contradicts that. The disabled board is the product claim; the 403 is the security boundary. They are different things and both are needed.

### How the scenario catalogue is built and proved

**Generated from the taxonomy, gated twice: catalogue-coverage asserts every type, domain and declared discrete state is reachable; scenario-coverage boots the platform headlessly and asserts each scenario produces exactly the severity it promises within the reports it promises**

Design 2 had the completeness half, design 3 had the behavioural half, and each without the other leaves a real hole. A hand-written catalogue can satisfy 'one tile per type' while leaving half the states unreachable; a complete catalogue can still promise the wrong severity on stage.

### How honesty is composed

**One source line, composed server-side in LIVE and served as GET /api/config disclosure.sourceLine, printed by the chip, the legend, every tab footer and the room panel; plus a per-reading quality field the API rejects a payload for omitting**

Per-surface sentences are right until the day one measured sensor appears beside 119 simulated ones, when every sentence becomes wrong at once. The per-reading field survives that; the sentence does not. qa/no-mode-literals.mjs stops a view wording a second, staler claim beside the real one.

### The 3D scan format and its role

**Binary glTF from a ~150-line writer, loaded back into the school scene under a Scan toggle via GLTFLoader, with selectable rooms still built from floors.json**

OBJ is a hundred lines safer and stays a file in a folder nobody opens. The .glb is the artefact you hand someone AND the thing on screen when the presenter says 'this is the 3D scan we generated'. three's GLTFExporter is rejected by all three designs for the same correct reason: it wants DOM globals in Node.

### Where an onboarding package is validated, and what is the source of truth

**Validated server-side in LIVE with sha256 per file and a server-computed evidence card; the same shared validator runs in the browser in DEMO. Disk and git are the source of truth; ClickHouse holds a device_registry copy**

'So the browser decided it was valid?' is a question with only one good answer, and DEMO has no server by design, so the validator must be one module either side can host. A package on disk is inspectable, diffable and onboardable with the API down; a wiped database between rehearsals then loses history, not schools.

### History retention

**400 days raw telemetry, 3 years for hourly aggregates and both ledgers, 400 days for events**

The brief's third job is 'the data pays for the next school', and year-on-year utilisation is only answerable with a year of history. Retention is a TTL in one DDL file and costs nothing at demo volumes. Every seeded row is labelled and the Analysis footer states the share of simulated rows in the window it aggregated.

### The ClickHouse client

**None. ClickHouse's own HTTP interface with fetch and FORMAT JSONEachRow; api/ carries zero npm dependencies, with mqtt imported dynamically only under SZS_SOURCE=mqtt**

The client library wraps exactly that interface. Zero dependencies means nothing to audit and nothing native to fail on the aarch64 Graviton host, which is the one machine this must run on and the one nobody can debug quickly.

### Whether the dispatch and morning-route surface survives

**The script dies; the board lives. Delete the scripted overnight job, the planned-work opening and the re-fire key; keep a Work section with trade, crew, parts, due time and a route grouped by trade**

The owner said delete the fake scripted demo. A route is a legitimate feature and the brief's first job is 'a caretaker gets a work order, not a data dump'. What was fake was the script, not the concept — and now every job on the board was raised by a visible action.

### nginx's dependency on the API

**Lazy upstream resolution (resolver 127.0.0.11 valid=10s; set $api ...; proxy_pass $api) with depends_on condition service_started, required false**

Every judge named this as the highest-value graft. A dead API must not crash-loop nginx and must not take DEMO — which needs no API at all — off the screen. The bundle stays up and says 'API unreachable' in words.

### Thresholds editability

**Read-only, with authority, basis and a sentence saying why; per-school overrides stated as rule-engine configuration in delivery**

Statutory and standard figures are not the operator's to move, and configuration that does nothing is not offered. All three designs agreed — which is not the same as the owner agreeing, and the MPA reference the owner cited has them editable, so it is raised below.

### API request authentication under the no-login rule

**SZS_DEMO_CONTROLS gating /api/demo/* and /api/mode; an ALLOWED_ORIGINS allow-list on every POST; a bearer token that fails closed on empty for /api/ingest and /api/schools; a 10 MB upload cap with strict validation and no path from a file name to a disk path; credentials only in the api container's environment, proved absent from dist/ by qa/no-bundle-leaks.mjs**

The no-login rule stands, and an unauthenticated file-upload route on a public host is a real exposure that none of the three designs fully closed. This is as far as the envelope goes without a login, and the residual risk is named for the host's owner rather than buried.

### Which fallback surfaces are kept

**An SVG island for the estate AND the SVG floor plan for the school, both mounting automatically when WebGL is refused, with the same panel, band, selection and keyboard**

Design 3 kept the estate fallback and deleted floorPlan.js, leaving the visible deliverable with nothing on a borrowed laptop. The brief's own language is 'the floor plan or 3D massing'. Rehearse once in fallback mode so the presenter has seen it.

### Token ownership across parallel work

**WP0 owns src/theme/tokens.css and lands the complete token list on day one; ownership transfers to WP9 the moment WP0 lands. No other package edits it**

tokens.css is the contract every scene reads through palette.js, so it cannot be edited concurrently by seven packages — and a named ownership transfer is honest where a shared file is not.

### Stylesheet ownership

**Each UI package owns exactly one stylesheet named for it (shell, estate, school, board, manage, work, onboard); WP9 owns base.css and components.css**

It is the only partition of src/styles/ that gives every package a file it can change without a merge conflict, and it makes the no-file-overlap rule true rather than aspirational.

---

## The environment template

One file differs between a laptop and the shared host. This is it.

```
# env.example — THE ONE FILE THAT DIFFERS BETWEEN A LAPTOP AND THE UAT HOST.
#
# Copy to .env once. `.env` is gitignored; this template carries placeholders, never a
# value. There is no docker-compose.prod.yml and there will not be one: two compose files
# drift, and the drift is discovered in the room.
#
# Nothing here is compiled into the browser bundle. The Dockerfiles take no build
# arguments (qa/no-build-args.mjs fails the build on one), the browser reads its
# configuration from GET /api/config at runtime, and credentials live only in the api
# container's environment (qa/no-bundle-leaks.mjs proves none reached dist/).
#
#   cp env.example .env
#   docker compose up -d --build
#
# ------------------------------------------------------------------ which services run
# local        adds clickhouse + a one-shot seeder, so LIVE has history to show.
# local-broker additionally adds mosquitto + a publisher, for rehearsing SZS_SOURCE=mqtt.
#
# PRODUCTION LEAVES THIS EMPTY. web + api only. NEVER set `local` in the shared host's
# .env: that host runs on the order of fifty containers on fifteen gigabytes and
# ClickHouse wants a gigabyte of them. DEPLOY.md says this in bold and means it.
COMPOSE_PROFILES=local

# ------------------------------------------------------------------ ports
# 8300 comes from Build Brief §5 and HAS NOT BEEN MEASURED ON THE HOST. Run `ss -tln`
# there before the first deploy and record the measured result with its date.
SZS_HTTP_PORT=8300
# Local inspection only. Never published in production.
SZS_CLICKHOUSE_PORT=8123
# local-broker profile only.
SZS_MQTT_PORT=1883

# ------------------------------------------------------------------ mode and controls
# What the page OPENS in. The nav toggle changes it at runtime; this is not a build flag.
SZS_DEFAULT_MODE=demo            # demo | live
# disabled → /api/demo/* and /api/mode return 403, AND the control board renders visible
# but disabled with the reason on screen. Visible-and-disabled is deliberate: the owner's
# rule says DEMO and LIVE are the same working system, and a missing button contradicts it.
SZS_DEMO_CONTROLS=enabled        # enabled | disabled        production: disabled
# Checked on every POST. Same-origin behind nginx; the vite dev origin is only for `npm run dev`.
SZS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8300
# Set by the deploy script to the git sha. Served by GET /api/config, never baked in.
SZS_BUILD_REF=dev

# ------------------------------------------------------------------ the LIVE source
# gateway      the api's own scheduler ticking the platform at the taxonomy's real
#              per-type intervals. THE PITCH PATH. Disclosed everywhere as
#              "gateway: simulated — no sensor is installed".
# mqtt         a real subscription on styl/fm/+/# — mosquitto locally, Solace in
#              production. Solace PubSub+ accepts MQTT 3.1.1 natively, so this is the
#              Solace adapter with a URL change. See api/adapters/solace.md.
# ingest-only  no local producer; POST /api/ingest is the only writer.
SZS_SOURCE=gateway               # gateway | mqtt | ingest-only
SZS_GATEWAY_SEED=7
SZS_GATEWAY_LABEL=simulated gateway — no sensor is installed
# EMPTY = POST /api/ingest returns 401 for EVERY call, including one with no header.
# Fails closed on purpose: an empty token must never mean an open route.
SZS_INGEST_TOKEN=
# disabled → POST /api/schools returns 403. Set disabled on any host reachable from
# outside until the exposure question below is answered by whoever owns that host.
SZS_ONBOARD_UPLOAD=enabled       # enabled | disabled

# Read only when SZS_SOURCE=mqtt. No broker credential ever reaches the browser bundle;
# the browser talks to /api and nothing else.
SZS_MQTT_URL=mqtt://broker:1883  # production: mqtts://<solace-host>:8883
SZS_MQTT_USERNAME=               # production: a client-username whose ACL is scoped to
                                 # styl/fm/> and nothing wider
SZS_MQTT_PASSWORD=<MQTT_PASSWORD>
SZS_MQTT_CLIENT_ID=szs-api
SZS_TOPIC_FILTER=styl/fm/+/#
# When a broker is configured, the rule engine publishes its alarms onto
# styl/fm/{schoolId}/alarm and dispatch onto .../workorder, so a portfolio subscriber sees
# the brief's contract rather than an internal event.
SZS_PUBLISH_CONTRACT_TOPICS=true

# ------------------------------------------------------------------ rules
# local  the api evaluates and owns both ledgers — the same module the browser runs in DEMO.
# mesh   the api does NOT evaluate; it consumes alarms from the alarm topic through
#        api/adapters/thingsboard.js, whose mapping is documented and whose body throws
#        until a tenant exists. This is the seam, named, not a claim that it is wired.
SZS_RULES_SOURCE=local           # local | mesh

# ------------------------------------------------------------------ history
# EMPTY = in-memory history, and the screen says "history: in-memory, last 24 reports"
# rather than implying a database. That is a supported production posture, not a failure.
SZS_CLICKHOUSE_URL=http://clickhouse:8123   # production: the platform's ClickHouse
SZS_CLICKHOUSE_DB=fm
SZS_CLICKHOUSE_USER=szs
SZS_CLICKHOUSE_PASSWORD=<CLICKHOUSE_PASSWORD>
SZS_CLICKHOUSE_MIGRATE=true
# 400 days of raw telemetry — a school year plus a term, so year-on-year utilisation stays
# answerable on the Analysis screen. Aggregates and both ledgers keep 3 years.
SZS_RETENTION_DAYS=400
SZS_SEED_DAYS=14
SZS_SEED_ON_EMPTY=true           # production: false

# ------------------------------------------------------------------ local publisher
# local-broker profile only. Publishes the brief's four telemetry patterns onto mosquitto
# so SZS_SOURCE=mqtt is walked before anyone claims it works.
SZS_PUBLISHER_SEED=7

# ------------------------------------------------------------------ the production .env
#
#   COMPOSE_PROFILES=                      (empty — web + api only)
#   SZS_DEFAULT_MODE=live
#   SZS_DEMO_CONTROLS=disabled
#   SZS_ALLOWED_ORIGINS=https://<public hostname>
#   SZS_BUILD_REF=<git sha, set by the deploy script>
#   SZS_SOURCE=gateway                     (mqtt once a Solace ACL is issued)
#   SZS_INGEST_TOKEN=<issued>              (or left empty, which closes the route)
#   SZS_ONBOARD_UPLOAD=disabled            (until the host's owner says otherwise)
#   SZS_CLICKHOUSE_URL=<platform ClickHouse, or empty for in-memory and say so>
#   SZS_SEED_ON_EMPTY=false
#
# Same file, same `docker compose up -d --build`, different values. Nothing else changes.
```

---

## The compose file, in outline

```yaml
# docker-compose.yml — ONE file for the laptop and for the UAT host.
#
# The only thing that differs is .env. There is no docker-compose.prod.yml and there will
# not be one: two files drift, and the drift is discovered in the room.
#
#   production                 web + api                        COMPOSE_PROFILES=
#   laptop                     web + api + clickhouse + seed    COMPOSE_PROFILES=local
#   rehearsing the MQTT source + broker + publisher             COMPOSE_PROFILES=local,local-broker
#
# NO BUILD ARGUMENTS ANYWHERE, AND THE LIST IS CLOSED AT ZERO. qa/no-build-args.mjs fails
# the build on an `ARG` in any Dockerfile or an `args:` key here. Everything the browser
# needs arrives at runtime from GET /api/config; everything the api needs arrives as
# runtime environment; credentials live only in the api container.

name: szs

services:

  # ---------------------------------------------------------------------------- web
  web:
    build:
      context: .
      target: web              # one Dockerfile, two targets — nothing to keep in sync
    image: szs-facilities-web
    container_name: szs-facilities-web
    restart: unless-stopped
    ports:
      - "${SZS_HTTP_PORT:-8300}:8080"
    # NOT `condition: service_healthy`. nginx.conf resolves the upstream lazily:
    #
    #   resolver 127.0.0.11 valid=10s;
    #   set $api http://api:8400;
    #   location /api/ { proxy_pass $api;  proxy_http_version 1.1;
    #                    proxy_set_header Connection '';
    #                    proxy_buffering off; proxy_cache off;
    #                    chunked_transfer_encoding off; proxy_read_timeout 3600s;
    #                    add_header X-Accel-Buffering no; }
    #
    # so a dead api cannot crash-loop nginx and cannot take DEMO — which needs no api at
    # all — off the screen. The bundle stays up and the shell says "API unreachable" in
    # words. The buffering directives are the three SSE-critical lines.
    depends_on:
      api:
        condition: service_started
        required: false
    deploy:
      resources:
        limits:
          memory: 256m
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:8080/"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 5s

  # ---------------------------------------------------------------------------- api
  api:
    build:
      context: .
      target: api              # node:22-alpine; npm ci --omit=dev --ignore-scripts;
                               # copies src/platform, src/data, api/, db/, packages/
    image: szs-facilities-api
    container_name: szs-facilities-api
    restart: unless-stopped
    expose:
      - "8400"                 # never published to the host; nginx proxies /api/
    environment:
      PORT: 8400
      SZS_DEFAULT_MODE: ${SZS_DEFAULT_MODE:-demo}
      SZS_DEMO_CONTROLS: ${SZS_DEMO_CONTROLS:-enabled}
      SZS_ALLOWED_ORIGINS: ${SZS_ALLOWED_ORIGINS:-}
      SZS_BUILD_REF: ${SZS_BUILD_REF:-dev}
      SZS_SOURCE: ${SZS_SOURCE:-gateway}
      SZS_GATEWAY_SEED: ${SZS_GATEWAY_SEED:-7}
      SZS_GATEWAY_LABEL: ${SZS_GATEWAY_LABEL:-}
      SZS_INGEST_TOKEN: ${SZS_INGEST_TOKEN:-}
      SZS_ONBOARD_UPLOAD: ${SZS_ONBOARD_UPLOAD:-enabled}
      SZS_MQTT_URL: ${SZS_MQTT_URL:-}
      SZS_MQTT_USERNAME: ${SZS_MQTT_USERNAME:-}
      SZS_MQTT_PASSWORD: ${SZS_MQTT_PASSWORD:-}
      SZS_MQTT_CLIENT_ID: ${SZS_MQTT_CLIENT_ID:-szs-api}
      SZS_TOPIC_FILTER: ${SZS_TOPIC_FILTER:-styl/fm/+/#}
      SZS_PUBLISH_CONTRACT_TOPICS: ${SZS_PUBLISH_CONTRACT_TOPICS:-true}
      SZS_RULES_SOURCE: ${SZS_RULES_SOURCE:-local}
      SZS_CLICKHOUSE_URL: ${SZS_CLICKHOUSE_URL:-}
      SZS_CLICKHOUSE_DB: ${SZS_CLICKHOUSE_DB:-fm}
      SZS_CLICKHOUSE_USER: ${SZS_CLICKHOUSE_USER:-}
      SZS_CLICKHOUSE_PASSWORD: ${SZS_CLICKHOUSE_PASSWORD:-}
      SZS_CLICKHOUSE_MIGRATE: ${SZS_CLICKHOUSE_MIGRATE:-true}
      SZS_RETENTION_DAYS: ${SZS_RETENTION_DAYS:-400}
    volumes:
      # A school onboarded on stage survives a restart. Disk and git are the source of
      # truth for a package; ClickHouse holds a device-registry copy for joins.
      - szs-packages:/data/packages
    depends_on:
      # `required: false` (compose >= 2.20) is the line that lets ONE file start in
      # production with no profile. Without it, prod waits forever for a container that
      # was never scheduled.
      clickhouse:
        condition: service_healthy
        required: false
      broker:
        condition: service_healthy
        required: false
    deploy:
      resources:
        limits:
          memory: 256m
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:8400/api/health"]
      interval: 15s
      timeout: 3s
      retries: 5
      start_period: 10s

  # --------------------------------------------------------------------- clickhouse
  clickhouse:
    image: clickhouse/clickhouse-server:24.8-alpine   # multi-arch; publishes arm64
    profiles: ["local"]
    container_name: szs-clickhouse
    restart: unless-stopped
    environment:
      CLICKHOUSE_DB: ${SZS_CLICKHOUSE_DB:-fm}
      CLICKHOUSE_USER: ${SZS_CLICKHOUSE_USER:-szs}
      CLICKHOUSE_PASSWORD: ${SZS_CLICKHOUSE_PASSWORD:?set SZS_CLICKHOUSE_PASSWORD in .env}
      CLICKHOUSE_DEFAULT_ACCESS_MANAGEMENT: 1
    volumes:
      - szs-clickhouse:/var/lib/clickhouse
      # deploy/clickhouse/config.d/memory.xml sets
      # max_server_memory_usage_to_ram_ratio 0.5 — insurance for the day somebody sets
      # COMPOSE_PROFILES=local in the shared host's .env by mistake. DEPLOY.md says in
      # bold that they must not.
      - ./deploy/clickhouse/config.d:/etc/clickhouse-server/config.d:ro
      - ./db/clickhouse/schema.sql:/docker-entrypoint-initdb.d/001_schema.sql:ro
    ulimits:
      nofile: 262144
    ports:
      - "${SZS_CLICKHOUSE_PORT:-8123}:8123"    # local inspection only
    deploy:
      resources:
        limits:
          memory: 1536m
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:8123/ping"]
      interval: 10s
      timeout: 3s
      retries: 12
      start_period: 15s

  # --------------------------------------------------------------------------- seed
  seed:
    build:
      context: .
      target: api
    image: szs-facilities-api
    profiles: ["local"]
    restart: "no"                              # one-shot; it must not loop
    command: ["node", "db/clickhouse/seed.mjs"]
    environment:
      SZS_CLICKHOUSE_URL: ${SZS_CLICKHOUSE_URL:-http://clickhouse:8123}
      SZS_CLICKHOUSE_DB: ${SZS_CLICKHOUSE_DB:-fm}
      SZS_CLICKHOUSE_USER: ${SZS_CLICKHOUSE_USER:-}
      SZS_CLICKHOUSE_PASSWORD: ${SZS_CLICKHOUSE_PASSWORD:-}
      SZS_SEED_DAYS: ${SZS_SEED_DAYS:-14}
      SZS_SEED_ON_EMPTY: ${SZS_SEED_ON_EMPTY:-true}
      SZS_GATEWAY_SEED: ${SZS_GATEWAY_SEED:-7}
    depends_on:
      clickhouse:
        condition: service_healthy
    deploy:
      resources:
        limits:
          memory: 256m

  # ------------------------------------------------------------------------- broker
  # Only for rehearsing SZS_SOURCE=mqtt. The pitch path does not use it, and no Solace
  # credential exists yet — see api/adapters/solace.md.
  broker:
    image: eclipse-mosquitto:2                 # multi-arch
    profiles: ["local-broker"]
    container_name: szs-broker
    restart: unless-stopped
    volumes:
      # listener 1883; allow_anonymous true — LOCAL ONLY, stated at the top of the file.
      # Production uses Solace's own credentials and an ACL scoped to styl/fm/>.
      - ./docker/mosquitto/mosquitto.conf:/mosquitto/config/mosquitto.conf:ro
    ports:
      - "${SZS_MQTT_PORT:-1883}:1883"
    deploy:
      resources:
        limits:
          memory: 64m
    healthcheck:
      test: ["CMD", "mosquitto_sub", "-h", "127.0.0.1", "-t", "$$SYS/broker/uptime", "-C", "1", "-W", "3"]
      interval: 15s
      timeout: 5s
      retries: 5
      start_period: 5s

  # ---------------------------------------------------------------------- publisher
  # Publishes the brief's four telemetry patterns onto the broker so the MQTT path is
  # walked rather than asserted. Never runs in production; nothing local publishes there.
  publisher:
    build:
      context: .
      target: api
    image: szs-facilities-api
    profiles: ["local-broker"]
    restart: unless-stopped
    command: ["node", "api/sources/publisher.mjs"]
    environment:
      SZS_MQTT_URL: ${SZS_MQTT_URL:-mqtt://broker:1883}
      SZS_MQTT_USERNAME: ${SZS_MQTT_USERNAME:-}
      SZS_MQTT_PASSWORD: ${SZS_MQTT_PASSWORD:-}
      SZS_PUBLISHER_SEED: ${SZS_PUBLISHER_SEED:-7}
      SZS_API_URL: http://api:8400
    depends_on:
      broker:
        condition: service_healthy
      api:
        condition: service_healthy
    deploy:
      resources:
        limits:
          memory: 128m

volumes:
  szs-clickhouse:
  szs-packages:

# Memory on the shared host in production: web 256m + api 256m = 512m. ClickHouse,
# mosquitto and the publisher are not present there and must not be.
#
# aarch64: every image above is multi-arch and neither the api nor the publisher has a
# native dependency — ClickHouse is spoken to over its own HTTP interface with fetch, and
# `mqtt` is pure JS and imported dynamically only under SZS_SOURCE=mqtt. Build ON the
# host, as DEPLOY.md has always insisted.
#
# Proof it is up, in one line:  curl -s localhost:${SZS_HTTP_PORT:-8300}/api/health
```
