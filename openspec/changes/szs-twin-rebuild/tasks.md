# Tasks — the twin rebuild

Ten packages. **WP0 blocks everything and lands alone**; WP1 blocks everything that touches
data; WP9 lands last and proves the whole thing. Every other package owns a disjoint set of
files, listed under it, so they can be built at the same time without touching each other.

Ownership is the rule that makes that true. Two packages never edit one file. Where that was
unavoidable — `src/theme/tokens.css` — WP0 lands the complete token list on day one and
ownership transfers to WP9 at that moment. Each UI package owns exactly one stylesheet named
for it.

## The order

| Package | Title | Depends on |
| --- | --- | --- |
| **WP0** | Contracts, tokens, skeleton and the recorded stream | — *(blocks everything)* |
| **WP1** | The platform module: telemetry, rules, staleness, ledgers, registry, cutters | WP0 |
| **WP2** | School packages, the generator, and onboarding on stage | WP0, WP1, WP3, WP5 |
| **WP3** | The API, ClickHouse, one compose file and the deploy runbook | WP0, WP1 |
| **WP4** | The spine: transports, store, shell, nav and the three.js stage | WP0, WP1 |
| **WP5** | The estate: Singapore in 3D under school crests | WP0, WP1, WP2, WP4 |
| **WP6** | The school twin, the room, and the lenses | WP0, WP1, WP4 |
| **WP7** | The control board and the scenario catalogue | WP0, WP1, WP4 |
| **WP8** | Device management, work orders, housekeeping and analysis | WP0, WP1, WP3, WP4 |
| **WP9** | Honesty gates, both themes, smoke and the record | WP0, WP1, WP2, WP3, WP4, WP5, WP6, WP7, WP8 |

## 1. WP0 — Contracts, tokens, skeleton and the recorded stream

Freezes every contract the other nine packages code against, and nothing else. JSDoc typedefs for every bus envelope (reading, occupancy, consumable, asset, alarm, workorder, sys) and every command; the Transport interface (start, stop, onEvent, command, snapshot, history, describe); the platform API (tick, command, onEnvelope, admit) and the store API (rooms, room, blocks, ranked, housekeeping, energy, events, systemHealth, replay, selection), both written into design.md as the published contract; the shared package validator and digest; the full token list including --scene-*, --sim-fg, --status-*-hatch and --drawer-w; every npm script name in one go so no other package touches package.json. Also records a real SSE session to api/fixtures/stream.ndjson with a 30-line replay server, so WP5 through WP8 build against real data before WP3's API exists — the cheapest fix for the worst dependency in the build order. One agent, lands alone, blocks everything.

**Owns.** `openspec/changes/szs-twin-rebuild/** (proposal.md, design.md, tasks.md, 11 delta specs)`, `src/app/bus/bus.js`, `src/app/bus/envelope.js`, `src/app/transport/Transport.js`, `src/platform/package/schema.js`, `src/platform/package/digest.js`, `src/theme/tokens.css (ownership transfers to WP9 the moment WP0 lands)`, `vite.config.js`, `package.json`, `package-lock.json`, `api/fixtures/stream.ndjson`, `api/fixtures/serve.mjs`, `qa/platform-purity.mjs`, `qa/no-mode-literals.mjs`, `qa/no-build-args.mjs`, `qa/no-elapsed-staleness.mjs`

**Depends on.** nothing — it lands first and alone

**Done when.**

- [ ] design.md carries the envelope shapes, the Transport interface, the platform API, the store API and every /api route shape, and every later package's first commit compiles against them unchanged
- [ ] npx openspec validate szs-twin-rebuild --strict passes with 11 delta specs
- [ ] qa/platform-purity.mjs, qa/no-mode-literals.mjs, qa/no-build-args.mjs and qa/no-elapsed-staleness.mjs all run and pass on an empty tree (they must never be written retroactively)
- [ ] node api/fixtures/serve.mjs streams the recorded session over SSE and a hand-written client reads reading, alarm, workorder and sys events from it
- [ ] tokens.css defines every token the estate, school, board and manage packages name in design.md, in both themes
- [ ] npm run verify passes on the untouched repository with the new script chain

## 2. WP1 — The platform module: telemetry, rules, staleness, ledgers, registry, cutters

Moves today's simulation and state layer into one DOM-free, clock-free module that both the browser and the api container import. sim/engine.js splits: readingFor and daysSinceService into telemetry.js (which gains applyDeviation and silence), conditionsFrom, stateOf and the sustain rule into rules.js, and the report-boundary sweeper into staleness.js. state/alarms.js and state/workOrders.js move verbatim and each gains an append-only hydrate(events) so a LIVE restart rebuilds by replay; neither gains clear(). sitePlans.js's ringBlock, wingBlock, doubleWing, wellBlock and hallBlock move verbatim into plan/cutters.js and become spec-driven rather than constant-driven; plan/massing.js is pure geometry (floors and rooms to positions and indices) shared by the three.js scene, the glTF writer and the SVG plan sheets. registry.js builds blocks, rooms and devices from a package rather than from a hardcoded plan. roster.js drops SITE_PLAN_OF, ONBOARDING_CAMPUS_ID, SCENARIO_HOSTS and SCENARIOS; onboarded is derived from the packages present.

**Owns.** `src/platform/platform.js`, `src/platform/telemetry.js`, `src/platform/rules.js`, `src/platform/staleness.js`, `src/platform/random.js`, `src/platform/registry.js`, `src/platform/ledgers/alarms.js`, `src/platform/ledgers/workOrders.js`, `src/platform/plan/cutters.js`, `src/platform/plan/massing.js`, `src/data/roster.js`, `src/data/workProposals.js`, `test/platform/**`, `deletion of src/sim/**, src/state/**, src/data/registry.js, src/data/sitePlans.js, src/data/floorplan.js, src/data/onboarding.js`

**Depends on.** WP0

**Done when.**

- [ ] qa/platform-purity.mjs passes: nothing under src/platform imports src/ui, src/app, document, window, Date.now or performance
- [ ] qa/no-elapsed-staleness.mjs passes: no module divides elapsed time by an interval to produce a missed-report count
- [ ] node --test on the moved suites passes with no assertion changed except import paths
- [ ] a single test boots platform.js twice — once from a browser-shaped harness, once from a Node harness — and asserts byte-identical alarm sequences over a 200-tick simulated day
- [ ] qa/no-conflation.mjs runs a simulated day against platform.js and all six of its checks pass
- [ ] alarms.hydrate(events) and workOrders.hydrate(events) rebuild both ledgers from an event list and neither module exports a clear()

## 3. WP2 — School packages, the generator, and onboarding on stage

Turns a school into data. Converts today's hand-authored Henderson Road plan into packages/gan-eng-seng-school/, builds packages/gan-eng-seng-primary/ from the already-extracted Redhill Close OSM footprint and its six authored wings, and generates packages-staging/radin-mas-primary/ from the already-validated Bukit Purmei footprint (six wings, 41 rooms on level 1) — staged rather than installed, so the presenter onboards it live. Each package carries manifest.json with sha256 per file, school.json, footprint.geojson with the real OSM ids, floors.json, plan-L1..Ln.svg with a title block and the provenance sentence in the border, massing.glb from a ~150-line writer, registry.csv and programme.json. The browser-side importer is a drop zone with a side-by-side 2D and 3D preview and the evidence card; in DEMO it validates in-page with WP0's shared validator, in LIVE it posts the zip to WP3's route and prints the server's card. The generator half starts the day WP1's cutters land; the importer half is accepted once WP3's route and WP5's mount slot exist.

**Owns.** `packages/gan-eng-seng-school/**`, `packages/gan-eng-seng-primary/**`, `packages-staging/radin-mas-primary/**`, `scripts/onboarding/generate-package.mjs`, `scripts/onboarding/convert-siteplan.mjs`, `scripts/lib/gltfWriter.mjs`, `scripts/lib/planSvg.mjs`, `scripts/lib/osmToMetres.mjs`, `src/data/packages.js`, `src/ui/onboard/importer.js`, `src/ui/onboard/evidence.js`, `src/styles/onboard.css`, `qa/package-validity.mjs`, `qa/catalogue-silence.mjs`, `qa/determinism.mjs`, `test/package/**`, `test/sitePlan.test.js`

**Depends on.** WP0, WP1, WP3, WP5

**Done when.**

- [ ] all three packages validate; every room polygon lies inside its outline, no two rooms overlap, and the counts in manifest.json match what the cutters produce
- [ ] every topic in every registry.csv parses with parseTopic and matches ROLLUP_WILDCARD — 100 percent, not most
- [ ] massing.glb loads in an external glTF viewer AND in the school scene's GLTFLoader with one node per block and one per floor
- [ ] qa/determinism.mjs compares the manifest digests and fails when a package edit renames room ids
- [ ] qa/catalogue-silence.mjs asserts the store holds no device for any roster school without a package
- [ ] onboarding radin-mas-primary in DEMO and in LIVE both return an evidence card reading 'new code: none · integrations added: none' with the elapsed ms measured by the side that validated
- [ ] the crest rises reading NO REPORT YET, never NORMAL and never a zero, until its first interval lands
- [ ] qa/no-campus-literals.mjs still passes with packages/ outside src/

## 4. WP3 — The API, ClickHouse, one compose file and the deploy runbook

Hosts WP1's platform module server-side and gives it history, a stream and a deployment. Zero npm dependencies: node:http plus a small router, ClickHouse over its own HTTP interface with fetch and FORMAT JSONEachRow, and mqtt imported dynamically only under SZS_SOURCE=mqtt. Three sources behind one interface (gateway, mqtt, ingest-only). SSE with a 5,000-envelope Last-Event-ID ring, a 5 s heartbeat and a documented polling fallback. GET /api/config composes disclosure.sourceLine server-side. Two append-only ClickHouse tables with disjoint status enums, a 400-day raw TTL, hourly aggregate and energy materialised views, and an idempotent seeder. One compose file with the local and local-broker profiles, required:false on clickhouse, the lazy nginx upstream, a ClickHouse memory ratio cap, and a DEPLOY.md that says in bold that COMPOSE_PROFILES=local must never be set in the shared host's .env.

**Owns.** `api/index.js`, `api/config.js`, `api/clock.js`, `api/router.js`, `api/pipeline.js`, `api/sources/localGateway.js`, `api/sources/mqttSource.js`, `api/sources/ingest.js`, `api/sources/publisher.mjs`, `api/adapters/thingsboard.js`, `api/adapters/solace.md`, `api/adapters/README.md`, `api/history/store.js`, `api/history/clickhouseHttp.js`, `api/history/memoryStore.js`, `api/state/hydrate.js`, `api/stream/sse.js`, `api/routes/**`, `api/system/severity.js`, `api/Dockerfile`, `db/clickhouse/schema.sql`, `db/clickhouse/seed.mjs`, `deploy/clickhouse/config.d/memory.xml`, `docker/mosquitto/mosquitto.conf`, `docker-compose.yml`, `Dockerfile`, `nginx.conf`, `.dockerignore`, `env.example`, `DEPLOY.md`, `qa/schema-conflation.mjs`, `qa/no-bundle-leaks.mjs`, `qa/api-honesty.mjs`, `test/api/**`

**Depends on.** WP0, WP1

**Done when.**

- [ ] docker compose up -d --build brings up web + api + clickhouse + a one-shot seed on a laptop, and web + api only with COMPOSE_PROFILES= empty; the same command, the same file
- [ ] stopping the api container leaves the site serving and DEMO fully working, and the shell says 'API unreachable' in words — nginx never restarts
- [ ] qa/schema-conflation.mjs parses schema.sql and fails a deliberately introduced shared enum value and a deliberately added severity column on workorder_events
- [ ] qa/no-build-args.mjs finds no ARG in any Dockerfile and no args: in compose; qa/no-bundle-leaks.mjs finds no .env key name or password-shaped value in dist/
- [ ] qa/api-honesty.mjs asserts every SSE telemetry event carries quality and source, that a payload without quality is rejected and counted, and that sourceLine names the mode and the source kind
- [ ] POST /api/ingest with an empty SZS_INGEST_TOKEN returns 401 for every call including an empty Authorization header
- [ ] a killed and restarted api rebuilds live alarms and open work orders from the two event tables via hydrate, with no ledger gaining a clear()
- [ ] SZS_SOURCE=mqtt under the local-broker profile consumes the publisher's messages on styl/fm/+/# and the estate paints from them
- [ ] the seeder is idempotent: a second run writes no duplicate rows

## 5. WP4 — The spine: transports, store, shell, nav and the three.js stage

Everything between the seam and the scenes. demoTransport holds a Platform instance in the browser and answers commands synchronously; liveTransport is an EventSource with fetch commands, backoff, Last-Event-ID, heartbeat counting and a 45 s polling fallback, and takes its source line verbatim from GET /api/config. store.js is a projection only — it never classifies a reading; severity arrives on alarm envelopes. main.js is the only browser module that reads the URL, calls Date.now or holds a timer. The shell carries the big DEMO|LIVE toggle, the source chip, the breadcrumb, the alert-band slot, the two never-summed counts and the drawer slot. The stage owns one WebGLRenderer shared by both scenes, the CSS2D renderer, the raycast loop, the theme repaint, palette.js as the only module that reads a token, an automatic quality tier from renderer.capabilities with ?quality escape hatches, and a 40-line tween that prefers-reduced-motion zeroes.

**Owns.** `src/app/transport/demoTransport.js`, `src/app/transport/liveTransport.js`, `src/app/store.js`, `src/main.js`, `src/config/env.js`, `src/config/clock.js`, `src/ui/shell.js`, `src/ui/rail.js`, `src/ui/theme.js`, `src/ui/sourceChip.js`, `src/ui/modeToggle.js`, `src/ui/footnote.js`, `src/scene/stage.js`, `src/scene/palette.js`, `src/scene/geo.js`, `src/scene/camera.js`, `src/scene/tween.js`, `src/scene/labels.js`, `src/scene/quality.js`, `src/styles/shell.css`, `test/spine/**`

**Depends on.** WP0, WP1

**Done when.**

- [ ] toggling DEMO to LIVE and back stops one transport, starts the other, calls restore() and remounts the section without re-creating the store, the ledgers or any view
- [ ] qa/no-wall-clock.mjs passes with src/main.js as the only browser module reading a clock; api/clock.js is the api's documented exception
- [ ] qa/no-mode-literals.mjs passes: the strings DEMO, LIVE and 'Source:' appear nowhere outside src/app/transport/** and src/data/**
- [ ] qa/no-colour-literals.mjs passes over src/scene/**: palette.js is the only module resolving a token and no hex or rgb literal appears in a shader uniform or a canvas texture
- [ ] pressing T re-themes both scenes without rebuilding either
- [ ] killing the api container in LIVE shows the word DISCONNECTED within two heartbeats and never a frozen screen that reads as nominal
- [ ] first paint of the built bundle is under 2 s on the reference machine

## 6. WP5 — The estate: Singapore in 3D under school crests

URA planning areas extruded out of a gradient sea, with a crest plate on every school. Onboarded crests are fixed-screen-size sprites ringed by their highest open severity with the severity word in a mono CSS2D badge, STALE promoted when any device is silent; catalogue crests are 60 percent greyed monograms with no ring, no word and no telemetry, collapsing into S1-S7 cluster chips above a camera-distance threshold. Overlapping onboarded discs settle by lengthening their stems, true positions kept. A 2.4 s intro flight, camera presets on keys 1/2/F, and the click-to-school transition: camera flight, crossfade, floor slabs rising staggered out of the footprint. The legend carries live per-severity counts, the catalogue count and the full provenance line; the portfolio panel ranks onboarded schools worst-first with open work orders and today's kWh as separate columns and a sort toggle for the brief's ordering. estateFlat.js is today's SVG relief, mounted automatically when WebGL is refused, with the status ring and the word added.

**Owns.** `src/scene/estate/estateScene.js`, `src/scene/estate/crestMarker.js`, `src/scene/estate/catalogueMarker.js`, `src/scene/estate/settle.js`, `src/scene/estate/clusterChips.js`, `src/ui/estate/estateFlat.js`, `src/ui/estate/legend.js`, `src/ui/estate/portfolioPanel.js`, `src/styles/estate.css`, `test/estate/**`

**Depends on.** WP0, WP1, WP2, WP4

**Done when.**

- [ ] with WebGL disabled the SVG island mounts automatically with the same markers, status rings, severity words, legend and callbacks, and the source line says so
- [ ] no store device exists for any of the 46 catalogue schools (qa/catalogue-silence.mjs) and no catalogue marker carries a ring or a severity word
- [ ] two onboarded crests one kilometre apart stay separately readable at island zoom, and their ground points are unchanged
- [ ] the severity word is DOM text that qa/wcag-contrast.mjs audits in both themes, on the marker and in the legend
- [ ] prefers-reduced-motion cuts the intro flight and the click-to-school flight to zero
- [ ] the portfolio panel's default order and the morning route's order come from one derivation, and the sort control names which the DoD 6 check ran against

## 7. WP6 — The school twin, the room, and the lenses

Massing from the package footprint, coloured block to floor to room by worst status. Click a block and its floors explode into trays with each floor's edge glowing its own worst status; click a floor, then a room, and the room lifts and the panel opens with devices worst-first — severity word, value with unit in tabular mono, threshold and basis, quality, and for a silent device the word STALE with the missed-report count and no number. Device pins inside the selected room are shape-coded by kind with severity as the treatment. Three named lenses with band words on the labels: Severity, Energy (cool bands, no --status-* colour, hatched where there is no circuit sensor) and Occupancy (booking state against headcount with CO2 on the label). The alert band is a full-width strip fixed under the nav at every altitude. The Scan toggle loads the package's massing.glb through GLTFLoader while selectable rooms stay built from floors.json. Replay scrubs the browser window in DEMO and ClickHouse in LIVE, each stating its depth. floorPlan.js is the 2D toggle and the automatic WebGL-refused fallback with the same panel, band, selection and keyboard.

**Owns.** `src/scene/school/schoolScene.js`, `src/scene/school/blockMesh.js`, `src/scene/school/picker.js`, `src/scene/school/lenses.js`, `src/scene/school/scanLayer.js`, `src/scene/school/devicePins.js`, `src/ui/school/roomPanel.js`, `src/ui/school/alertBand.js`, `src/ui/school/washroomCluster.js`, `src/ui/school/replay.js`, `src/ui/school/floorPlan.js`, `src/ui/sparkline.js`, `src/styles/school.css`, `test/school/**`

**Depends on.** WP0, WP1, WP4

**Done when.**

- [ ] with WebGL disabled the SVG floor plan mounts automatically with the same room panel, alert band, selection and keyboard, and the demo is walkable end to end in fallback mode
- [ ] a room whose devices are all silent is hatched and labelled STALE and is never coloured NORMAL
- [ ] the Energy lens uses no --status-* custom property, asserted in smoke by computed style, and every band carries its word
- [ ] a washroom's panel shows every cubicle as VACANT / ENGAGED / OUT OF SERVICE / NO REPORT and every dispenser's level, derived from the multi-point payload, never invented
- [ ] alarms and work orders are two separate lists in the panel with two separate actions, and neither list can show the other's entity
- [ ] the Scan toggle renders massing.glb over the same footprint at the same origin, and rooms remain selectable from floors.json underneath it
- [ ] replay states its depth in words — '24 reports held in this browser' or '400 days retained in ClickHouse' — and colours from readings against limits, not from alarms

## 8. WP7 — The control board and the scenario catalogue

The presenter's instrument, and the thing that replaces the scripted demo. The catalogue is generated from the taxonomy rather than authored, grouped by the eight domains in the brief's order, and every tile states the threshold, its basis, the severity it expects and how many reports it lands in, with a Step-one-report button beside Fire. The target strip inherits whatever was last clicked in the twin, plus Pick on plan, Random room of kind and Whole school. Cross-cutting tiles for silence, battery, recover and school-offline; compound tiles for the brief's stories; and the two DoD 4 tiles — close-job-alarm-stays and planned-maintenance — that demonstrate the separation from both directions. A live coverage meter computed from what this session actually fired, an armed list showing each deviation's exact bus topic and the alarm it produced, time controls that are disabled in LIVE with the reason, and an event-log tail of the last eight envelopes with their contract topics. In LIVE the whole board is visible and disabled with its reason on screen.

**Owns.** `src/data/scenarios.js`, `src/ui/board/board.js`, `src/ui/board/tiles.js`, `src/ui/board/targetStrip.js`, `src/ui/board/timeControls.js`, `src/ui/board/coverage.js`, `src/ui/board/log.js`, `src/styles/board.css`, `qa/scenario-coverage.mjs`, `qa/catalogue-coverage.mjs`, `test/board/**`

**Depends on.** WP0, WP1, WP4

**Done when.**

- [ ] qa/catalogue-coverage.mjs fails the build when any of the 12 types or 8 domains has no scenario, when any declared discrete state is unreachable from the board, or when any CRITICAL_RANK kind has no scenario that raises it
- [ ] qa/scenario-coverage.mjs boots the platform headlessly and asserts every scenario whose expect names a severity produces exactly that alarm within its stated reports, and every 'no alarm by design' tile produces none
- [ ] the coverage meter reaches types 12/12 and domains 8/8 in a single session by firing tiles only, with silent-sensor, work-order-raised and acknowledged all ticked
- [ ] resolving an armed scenario removes the deviation and the alarm clears only through the rule engine's clear band — the board never writes to a ledger (qa/no-conflation.mjs covers the board's command surface)
- [ ] in LIVE every tile is visible and disabled and the reason is on screen, and POST /api/demo/fire returns 403 when SZS_DEMO_CONTROLS=disabled
- [ ] every fired scenario appears in the Events log as kind injection-fired with its scenario id, so an injected alarm can never later be mistaken for an emergent one

## 9. WP8 — Device management, work orders, housekeeping and analysis

The MPA-derived tabs, bound to the same store and the same selection as the twin. Sensors is one row per device with Where, Domain, Reading, Band, State, Quality, Missed and Topic, filterable by domain, attention and silence, with a Trends toggle rendering Canvas 2D cards from the browser window in DEMO or /api/history in LIVE. Events is one ordered log over both ledgers with separate Alarms-only and Work-orders-only filters and a domain timeline strip, so one root cause producing two alarms reads as vertical alignment. Thresholds is read-only with authority, basis, sustain in reports and stale-after-missed, and a link to the devices using each row. System is the monitoring platform's own health in words — mode, source line, stream state with heartbeats missed, where the rule engine runs, ClickHouse, retention, the measured delivery hop against the 30 s commitment, and the Silence a device control when our own gateway is the publisher. Work is the dispatch board with route by trade and parts manifest, and Savings quotes the range across schools and never the average of one.

**Owns.** `src/ui/manage/sensors.js`, `src/ui/manage/trendCards.js`, `src/ui/manage/events.js`, `src/ui/manage/timeline.js`, `src/ui/manage/thresholds.js`, `src/ui/manage/system.js`, `src/ui/work/dispatchBoard.js`, `src/ui/work/workOrderPanel.js`, `src/ui/housekeeping.js`, `src/ui/savings.js`, `src/data/energy.js`, `src/data/latency.js`, `src/styles/manage.css`, `src/styles/work.css`, `test/manage/**`

**Depends on.** WP0, WP1, WP3, WP4

**Done when.**

- [ ] selecting a Sensors row frames and lifts the room in the 3D twin and opens its panel; selecting a room in the twin scrolls and highlights the row
- [ ] a silent device's row shows the word STALE and the missed-report count and no value, and no row anywhere states an elapsed duration or a timestamp
- [ ] alarms and open work orders appear as two counts that are never summed, on the System tab, in the header and on every estate row
- [ ] the System tab's Silence a device control drives a real cessation of publication from our gateway and the device reaches STALE by missed reports about five minutes later at 1x
- [ ] the Thresholds table is generated from src/data/thresholds.js with no figure retyped, and every row carries its authority word and basis sentence
- [ ] the delivery figure is measured, passed down from main.js as a number, and the hop table marks exactly one hop as measured

## 10. WP9 — Honesty gates, both themes, smoke and the record

Lands last and proves the whole thing. The disclosure gate gains the new phrase list and keeps running inside the image build against the built script. Smoke drives the built bundle in both modes: it asserts the source line on every rail, that a silenced device reads STALE with no digit beside it in the Sensors table and on the crest label, that the Energy lens uses no status colour by computed style, that first paint is under 2 s, and — with the compose stack up — it kills the api container and asserts the word DISCONNECTED appears within two heartbeats. The contrast gate gains every new token pair in both themes and audits the severity words in the 3D scene as DOM text. The run-of-show is rewritten as beats mapped to board tiles, with the sentence a presenter must say about LIVE being a simulated gateway. README and CLAUDE.md are reconciled with the code that now exists, and the seven-minute walk is done in both themes on the real projector before the change is archived.

**Owns.** `qa/disclosure.mjs`, `qa/smoke.mjs`, `qa/no-conflation.mjs`, `qa/no-campus-literals.mjs`, `qa/wcag-contrast.mjs`, `qa/no-wall-clock.mjs`, `qa/no-colour-literals.mjs`, `qa/topic-contract.mjs`, `qa/no-topic-literals.mjs`, `qa/no-camera-types.mjs`, `qa/roster-validity.mjs`, `qa/registry-validity.mjs`, `src/theme/tokens.css (from WP0)`, `src/styles/base.css`, `src/styles/components.css`, `README.md`, `CLAUDE.md`, `docs/demo-run-of-show.md`, `docs/brief-gap-analysis.md`

**Depends on.** WP0, WP1, WP2, WP3, WP4, WP5, WP6, WP7, WP8

**Done when.**

- [ ] npm run verify passes every gate; npm run smoke passes in DEMO and in LIVE against the compose stack
- [ ] qa/disclosure.mjs fails when any durable phrase is removed from the built script, proved by deleting one and seeing the image build fail
- [ ] qa/wcag-contrast.mjs passes on both themes including every new scene, drawer, lens and hatch token
- [ ] the full seven-minute walk is completed in DEMO and in LIVE, in both themes, on the projector, with the third school onboarded live and the coverage meter at 12/12 and 8/8
- [ ] CLAUDE.md and README.md describe only what the code does, with no rule left describing a system that is no longer built
- [ ] the eleven superseded specs are archived with a one-line supersession note each and openspec list describes the system that exists

## 11. Retiring what this replaces

Each capability below is superseded rather than deleted: its delta spec removes its
requirements and the named capability takes over the subject. Nothing is dropped silently.

- [ ] telemetry-simulation — the browser-only reading model is superseded by data-source-seam, where one platform module is hosted by the browser in DEMO and by the API in LIVE.
- [ ] morning-dispatch — the scripted overnight job and scripted morning route are superseded by control-board (every fault is fired in front of the room) with the assignable half re-homed in work-dispatch-board.
- [ ] campus-twin — the SVG floor-plan twin is superseded by school-twin-3d, whose massing is built from the package footprint and whose fallback is the same plan.
- [ ] map-legibility — the SVG relief map's legibility rules are superseded by estate-scene, which carries colour-never-alone and the severity word onto the crest marker in three dimensions.
- [ ] plan-overlay — the severity-or-energy toggle over one SVG plan is superseded by school-twin-3d's three named lenses, which add occupancy and put the band word on the label.
- [ ] portfolio-view — the ranked campus list is superseded by estate-scene, which records the ranking decision, shows both orderings and names which one the DoD 6 check ran against.
- [ ] trace-replay — browser-window replay is superseded by clickhouse-history, where replay is a query in LIVE and a stated window in DEMO, each declaring its own depth.
- [ ] telemetry-history — the in-memory history window is superseded by clickhouse-history, which adds retention, aggregates and the storage-layer conflation gate.
- [ ] condition-surfacing — the scripted scenario surfacing rules are superseded by control-board (what may be fired and what it must produce) and school-twin-3d (where an open condition appears).
- [ ] condition-drill-down — the two-level SVG drill is superseded by school-twin-3d's block, floor, room and device hierarchy with one shared selection call.
- [ ] zero-code-onboarding — the typed onboarding form is superseded by school-package, where a school is a validated data package with a computed evidence card rather than a set of typed fields.

## 12. Verification

Concrete counts, because a gate with no number is a gate nobody notices has stopped
running. The figures below are the ones this change must reach before it is archived.

- [ ] `npm run verify` — every gate green, including the eight new ones: `platform-purity`,
      `no-mode-literals`, `no-build-args`, `no-elapsed-staleness`, `catalogue-coverage`,
      `scenario-coverage`, `schema-conflation`, `no-bundle-leaks`
- [ ] `qa/catalogue-coverage.mjs` — **12 of 12 sensor types, 8 of 8 domains**, every declared
      discrete state reachable, every CRITICAL condition kind raisable
- [ ] `qa/scenario-coverage.mjs` — every scenario produces exactly the severity it promises,
      within the reports it promises; **26 scenarios, 0 mismatches**
- [ ] `qa/package-validity.mjs` — **3 packages**, every room polygon inside its outline, no
      overlaps, **100 per cent** of topics matching the portfolio wildcard
- [ ] `qa/catalogue-silence.mjs` — **0 devices** in the store for the 46 schools with no package
- [ ] `qa/schema-conflation.mjs` — the two ledger tables share **no** status value and the work
      order table carries **no** measurement column
- [ ] `qa/no-conflation.mjs` — all six checks pass against `src/platform/platform.js`, including
      the control board's command surface
- [ ] `qa/wcag-contrast.mjs` — every new token pair audited in **both** themes, nothing below AA
- [ ] `qa/disclosure.mjs` — every durable phrase present in the built script, run **inside** the
      image build
- [ ] `npm run smoke` — the built bundle in **both modes**, including: the source line on every
      rail, a silenced device reading STALE with no digit beside it, the Energy lens using no
      status colour by computed style, first paint under 2 s, and the API killed with
      DISCONNECTED appearing within two heartbeats
- [ ] The platform booted twice — browser harness and Node harness — producing **byte-identical**
      alarm sequences over a 200-tick day
- [ ] `docker compose up -d --build` on a laptop brings up web, api, clickhouse and the seeder;
      the same file with an empty profile brings up web and api only
- [ ] `npx openspec validate szs-twin-rebuild --strict` passes with **11 delta specs**
- [ ] **Rule 7.** The whole demonstration walked in a browser, in **both themes**, in **both
      modes**, and once with WebGL refused, before this change is archived

## 13. Open questions

These are the owner's to answer, not ours to assume. None blocks WP0 except the first.

- [ ] The pitch date. CLAUDE.md still says Monday 21-Sep-2026, which is yesterday. The new date decides how much of WP9's polish and rehearsal is affordable and whether LIVE lands before or after the pitch. Nothing else in this design is blocked on it, but WP0 should not freeze without it.
- [ ] Public exposure of the write routes on the shared UAT host. POST /api/schools takes a file upload and POST /api/ingest takes telemetry, on a host with no login. We ship a demo-controls kill switch, an Origin allow-list, a fail-closed bearer token, a 10 MB cap and strict validation — that is an envelope, not authentication. Confirm with whoever owns that host before it is reachable from outside, and tell us whether an ingest token can be issued for it.
- [ ] A Solace client-username with an ACL scoped to styl/fm/> — can one be issued before the pitch? If yes, the MQTT source becomes the LIVE default and the brief's transport is genuinely in the loop. If no, it stays behind the local-broker profile against Mosquitto and we say so out loud.
- [ ] Per-campus threshold overrides. We ship the thresholds table read-only with authority and basis, and say on screen why. The MPA reference you cited as the model has them editable. Does this FM contractor expect to configure a per-campus operational band? If they do, the pitch is the wrong place to find out.
- [ ] Is a ClickHouse host available for production, or does LIVE on the UAT host run in-memory and say so? We will not start ClickHouse on the shared 15 GiB host, so without a managed instance LIVE's history depth is a browser-sized window with a sentence naming it.
- [ ] Is the pitch machine ours? We build the WebGL fallbacks either way, but if the machine is borrowed, the rehearsal needs a slot that runs the whole seven minutes in fallback mode and a slot on the actual projector for the light theme.
- [ ] CLAUDE.md was rewritten to this direction ahead of the code, so the repository currently documents a system that is not yet built. Confirm it stays that way for the duration of this change — WP0's design.md then becomes the record of what is true today — or say the word and it is reverted until WP3 lands.

## Not in this change

Deploying ClickHouse to the shared host. A login. Editable thresholds. A claimed Solace or
ThingsBoard integration — both are documented stubs with the seam named. A surveyed floor
plan. Each is named in `proposal.md` with why.
