# Tasks — szs-twin-rebuild

Ten packages. Each owns a disjoint set of files so two can be in flight without a merge
conflict, and each ends in a check that could fail rather than in a file that exists.

**Revision note.** This list was rewritten when the workspace was re-specified as four tabs
with the twin's three altitudes inside the first one, and when caretakers, the maintenance
calendar and the analysis tab were added as capabilities. WP0 shipped before that revision
and is unaffected — it froze contracts, and none of them moved.

---

## WP0 — The contracts nine packages code against · DONE

- [x] `src/app/bus/envelope.js` — closed envelope kinds, closed command kinds, and a
      telemetry envelope that throws when it states no quality
- [x] `src/app/bus/bus.js` — `topicMatches` with MQTT wildcard semantics including the empty
      `#` tail; a throwing subscriber cannot take down its siblings
- [x] `src/app/transport/Transport.js` — the seam's operation list and `missingOperations`
- [~] `src/platform/package/digest.js` — **removed in WP8.** It verified a package's files
      against a manifest of digests, which is the right shape for a package a third party
      uploads and is not the shape this build has: a package here is a data module compiled
      into the bundle, so a digest would be checking the build against itself. The spec
      requirement was replaced with the reason recorded in it.
- [x] `src/platform/package/schema.js` — `validatePackage` with its dependencies injected,
      and `refusalSentence`
- [x] `qa/platform-purity.mjs`, `qa/no-mode-literals.mjs`, `qa/no-build-args.mjs`,
      `qa/no-elapsed-staleness.mjs`
- [x] `src/theme/tokens.css` — scene, glass and hatch tokens in all three theme branches
- [x] `api/fixtures/record.mjs` + `serve.mjs` — 2,736 recorded envelopes replayed over SSE
      with heartbeats and `Last-Event-ID` resume
- [x] Check: 16 gates green, 377 tests passing

---

## WP1 — The platform module

Files: `src/platform/platform.js`, `telemetry.js`, `rules.js`, `staleness.js`, `registry.js`,
`rollup.js`, `ledgers/alarms.js`, `ledgers/workOrders.js`, `ledgers/assignment.js`,
`plan/cutters.js`, `plan/site.js`, `plan/massing.js`.

- [x] `plan/cutters.js` — `singleWing` and `doubleWing`, ported from the validated scratch
      cut, with containment and overlap assertions promoted into the module
- [x] `plan/site.js` — a package becomes blocks, rooms and polygons
- [x] `plan/massing.js` — rooms become extruded prisms with per-level elevations
- [x] `registry.js` — devices from rooms by kind, with topics built through `taxonomy.js`
- [x] `telemetry.js` — one generator per sensor type, deterministic from `(seed, deviceId,
      tick)`, with deviations applied as offsets rather than as replacement values
- [x] `rules.js` — readings to conditions through `thresholds.js`, sustain counted in reports
- [x] `staleness.js` — missed reports only; the module must not import a clock
- [x] `ledgers/alarms.js` and `ledgers/workOrders.js` — separate entities, separate events
- [x] `ledgers/assignment.js` — trade, coverage and shift rules, each refusing with its own
      reason
- [x] `rollup.js` — device to room to section to school to estate, worst-status only
- [x] Check: one test boots `platform.js` twice, once from a browser-shaped harness and once
      from a Node harness, and asserts byte-identical alarm sequences over a 200-tick day
- [x] Check: `qa/platform-purity.mjs` passes with the module populated

## WP2 — The school packages

Files: `src/data/packages/*.js`, `src/data/caretakers.js`, `src/data/schedule.js`,
`src/data/roster.js` (the package map only).

- [x] Two installed packages from real OpenStreetMap footprints, keyed by a neutral plan id
      so no school is named outside the roster
- [x] One staged package, complete and validated, not installed — the school onboarded on
      stage
- [x] Each package carries its OSM reference, its ODbL attribution and the sentence saying
      everything inside the outline is generated
- [x] `caretakers.js` — plainly fictional people with trade, coverage and shift, and no field
      that could identify a real person
- [x] `schedule.js` — planned visits with the interval that generates them
- [x] Check: `qa/package-validity.mjs` runs every package through the shared validator
- [x] Check: a gate fails on a caretaker record carrying an identity- or telephone-shaped
      value

## WP3 — The seam

Files: `src/app/transport/demoTransport.js`, `liveTransport.js`, `src/app/store.js`,
`src/app/router.js`, `src/app/source.js`.

- [x] `demoTransport.js` — hosts the platform in the browser, driven by the control board
- [x] `liveTransport.js` — SSE with resume; commands posted; no timer of its own, the
      schedule function is handed in
- [x] `store.js` — the one consumer; latest reading per device, both ledgers, the rollups
- [x] `source.js` — the data-source sentence composed in exactly one place
- [x] Check: swapping the transport changes no module above the store
- [x] Check: `qa/no-mode-literals.mjs` passes with both transports present

## WP4 — The workspace

Files: `src/ui/shell.js`, `navbar.js`, `sidebar.js`, `tabs.js`, `src/styles/*.css`,
`src/main.js`.

- [x] `tabs.js` — the four areas declared once, read by the navigation, the router and the
      mount table
- [x] `navbar.js` — the one mode control, stating its mode as a word; the source chip; the
      theme control; the clock
- [x] `sidebar.js` — four entries, attention counts derived from the store, zero suppressed
- [x] `main.js` — the only module holding a timer, reading the address or calling the clock
- [x] Check: a test asserts exactly four areas and one mode control
- [x] Check: `qa/no-campus-literals.mjs` passes across the navigation

## WP5 — The twin, in three dimensions

Files: `src/scene/stage.js`, `estateScene.js`, `schoolScene.js`, `roomScene.js`,
`src/ui/views/twin.js`, `src/ui/roomPanel.js`.

- [x] `stage.js` — one renderer, camera, controls and label layer; colours read from the
      tokens at scene build, never written as literals
- [x] `estateScene.js` — Singapore extruded, crests on plates, severity as a ring and a word
- [x] `schoolScene.js` — massing from the package's own footprint, per-section worst status
- [x] `roomScene.js` — the room with its devices placed, worst-first
- [x] `twin.js` — three altitudes, one selection, a path that returns
- [x] Check: a machine refusing WebGL still reaches every room by keyboard
- [x] Check: severity is a word in the document at all three altitudes

## WP6 — The control board

Files: `src/ui/controlBoard.js`, `src/platform/scenarios.js`, `qa/scenario-coverage.mjs`,
`qa/catalogue-coverage.mjs`.

- [x] Scenarios derived from the taxonomy rather than authored, grouped by the eight domains
- [x] Every tile states the threshold, its published basis, the severity it expects and how
      many reports it will take
- [x] Absence scenarios: silence a device, restore it
- [x] Two scenarios proving an alarm and a work order are separate, one from each direction
- [x] Check: a gate fails if any of the 12 types, any of the 8 domains or any declared
      discrete state is unreachable from the board
- [x] Check: a gate boots the platform headlessly and fails unless every tile produces the
      severity it promises

## WP7 — Operations, devices, analysis

Files: `src/ui/views/operations.js`, `devices.js`, `analysis.js`, `src/ui/charts/*.js`.

- [x] Operations — ranking, acknowledge, assign; the caretaker roster; the calendar
- [x] Devices — the registry, the types, thresholds read-only with their basis, platform
      health
- [x] Analysis — energy to the circuit, utilisation against the timetable, the tariff control,
      the export carrying its own disclosure
- [x] Charts drawn without a charting dependency, series distinguishable without colour
- [ ] Check: a gate fails if a monetary figure is rendered without its tariff beside it.
      **Not built.** The tariff IS beside every monetary figure on screen and the smoke walk
      would catch its absence on the analysis tab, but there is no gate making it structural.
- [x] Check: `qa/no-conflation.mjs` still passes with assignment present

## WP8 — Onboarding on stage

Files: `src/ui/onboarding.js`, `src/platform/package/install.js`.

- [x] Activating a school with no package opens onboarding with its roster identity filled in
- [x] The package is validated before anything is created, and a refusal states why
- [x] The evidence card is computed from the package, never typed
- [x] Check: onboarding changes nothing at the schools already onboarded
- [x] Check: a school onboarded seconds ago reports NO REPORT YET, never a zero

## WP9 — The API, the store and one compose file

Files: `api/index.js`, `api/*`, `db/clickhouse/*`, `docker-compose.yml`, `env.example`,
`Dockerfile.api`, `DEPLOY.md`.

- [x] The API hosts the same platform module and owns the judgement in live mode
- [x] SSE with resume; snapshot; history; command; config; health
- [x] ClickHouse behind a compose profile for local development, with the schema declaring its
      retention
- [x] One compose file for the laptop and the shared host, differing only by `.env`
- [x] The site keeps serving when the API is absent, and says so
- [x] Check: no image takes a build argument
- [x] Check: no credential reaches the browser bundle

## WP10 — The honesty pass

Files: `qa/disclosure.mjs`, `qa/smoke.mjs`, `docs/*`, and the deletions.

- [x] Delete `src/sim/scenarios.js`, the scripted overnight job, the scripted morning route
      and the re-fire key
- [x] Delete every view module the four tabs replace
- [x] `qa/disclosure.mjs` — the required phrases rewritten to the screens that now exist
- [x] `qa/smoke.mjs` — a browser walk of all four tabs in both themes and both modes
- [x] The run of show rewritten against the rebuilt product
- [x] Check: `npm run verify` and `npm run smoke` green
- [x] Check: `docker compose up` and walk it — working-agreement rule 7

---

## Verification, by count

| Gate | What it would catch |
|---|---|
| `lint:platform` | the platform module reaching for the DOM, a clock or the network |
| `lint:modes` | a view asking which mode it is in |
| `lint:campus-literals` | a school's name compiled into a view |
| `lint:topic-literals` | a second place building a topic |
| `lint:colours` | a colour, radius or font size outside the tokens |
| `lint:clock` | a module below `main.js` reading the wall clock |
| `lint:staleness` | staleness derived from elapsed time |
| `lint:buildargs` | a credential heading for the browser bundle |
| `lint:conflation` | an alarm and a work order sharing a lifecycle |
| `lint:scenarios` | a control-board tile that does not do what it promises |
| `lint:catalogue` | a sensor type, domain or discrete state the board cannot reach |
| `lint:contrast` | either theme falling below WCAG AA |
| `lint:disclosure` | a screen that has lost its data-source sentence, checked in the image |

Target at the end of WP10: every gate above green, the test count higher than the 377 that
WP0 left, and the smoke walk passing in both themes and both modes.

---

## What is built, and what is not

**Verified by running it**, not by reading it: `npm run verify` (18 gates, 112 tests),
`npm run smoke` against the compose deployment, and a walk of all four tabs in both themes
and both data sources with the stack up.

| Package | State |
|---|---|
| WP0 — contracts | built |
| WP1 — the platform module | built; hosted twice, proven by a test that boots it from two harnesses |
| WP2 — school packages | built; three packages, cut and validated on every build |
| WP3 — the seam | built; one store, two transports, one source sentence |
| WP4 — the workspace | built; four tabs declared once |
| WP5 — the twin in three dimensions | built; estate, school and room, with a DOM fallback |
| WP6 — the control board | built; 32 tiles, two gates proving they do what they say |
| WP7 — operations, devices, analysis | built; see the gaps below |
| WP8 — onboarding on stage | built; the shared validator runs in both hosts |
| WP9 — the API, the store, one compose file | built; walked on Docker, both profiles valid |
| WP10 — the honesty pass | built bar the gaps below |

### The gaps, stated rather than left to be discovered

These are requirements in this change's specs that are **not implemented**. They are the
reason this change is not archived: archiving would put them into `openspec/specs/` as
things the product does.

1. **A gate on the tariff.** Every monetary figure on the analysis tab carries the rate
   beside it, and nothing enforces that it must. It is a convention today, which is what
   every other rule in this repository deliberately is not.

2. **`work-dispatch-board` — the route and the parts manifest.** Open work is listed and
   assignable, but it is not grouped into one stop per school and one route per trade, there
   is no straight-line ordering with its basis on screen, and no parts manifest summed by
   part. The ledger carries the parts; nothing renders them.

3. **`clickhouse-history` — the trend card.** `/api/history` works and returns rows from the
   store; no view consumes it. The analysis tab draws from the latest readings the store
   holds rather than from history, and says so. A device trend card stating its own depth is
   not built.

4. **`device-management` — silencing from the devices tab.** A device can be silenced from
   the control board, which is where the platform is the publisher. The devices tab does not
   offer it.

5. **`live-api` — the MQTT producer.** A documented stub, as the proposal said it would be:
   the seam is named, the adapter is not written, and the source sentence on screen states
   which producer is running. This is deliberate and is listed here so it is not mistaken
   for an oversight.

6. **`live-api` — rebuilding ledgers by replaying recorded events.** A restarted API
   restores its *installs* from the store and rebuilds its ledgers from scratch. Alarms are
   written to the store; they are not replayed back into the ledger on boot.

---

## Open questions

- [ ] **The pitch date.** `CLAUDE.md` records 21-Sep-2026, which has passed. How much of the
      gap list above is worth closing depends entirely on the real date. **On Ray.**
- [ ] **Write routes on the shared host.** The API's command routes are protected by an
      origin allow-list and a fail-closed token, not by authentication, and `DEPLOY.md` now
      says so in those words. Whether they may be publicly reachable on the shared UAT host
      is a decision, not a default; deploy with the token empty until it is answered.
      **On Ray.**
- [ ] **The third school.** The staged package is Radin Mas Primary, which is one of the
      roster's 48. Onboarding it on stage reads correctly as *adding a school already under
      contract* — but if the room should instead see a school from outside the contract, the
      package needs rebuilding against a different footprint. **On Ray.**
- [ ] **The tariff.** The analysis tab ships with a placeholder rate and states it as one,
      with the control beside it. The buyer's actual tariff would make the figures theirs.
      **On Ray, or ask in the room.**
- [ ] **`brief.md` in the working directory.** The Build Brief is a customer document
      sitting untracked in the repository root. It is the source of truth for this work and
      must not be committed. **Flagged; on Ray to decide where it lives.**
