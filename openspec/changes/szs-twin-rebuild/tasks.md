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
- [x] `src/platform/package/digest.js` — digest lines, parsing and verification with the
      hasher injected by the host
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

- [ ] `plan/cutters.js` — `singleWing` and `doubleWing`, ported from the validated scratch
      cut, with containment and overlap assertions promoted into the module
- [ ] `plan/site.js` — a package becomes blocks, rooms and polygons
- [ ] `plan/massing.js` — rooms become extruded prisms with per-level elevations
- [ ] `registry.js` — devices from rooms by kind, with topics built through `taxonomy.js`
- [ ] `telemetry.js` — one generator per sensor type, deterministic from `(seed, deviceId,
      tick)`, with deviations applied as offsets rather than as replacement values
- [ ] `rules.js` — readings to conditions through `thresholds.js`, sustain counted in reports
- [ ] `staleness.js` — missed reports only; the module must not import a clock
- [ ] `ledgers/alarms.js` and `ledgers/workOrders.js` — separate entities, separate events
- [ ] `ledgers/assignment.js` — trade, coverage and shift rules, each refusing with its own
      reason
- [ ] `rollup.js` — device to room to section to school to estate, worst-status only
- [ ] Check: one test boots `platform.js` twice, once from a browser-shaped harness and once
      from a Node harness, and asserts byte-identical alarm sequences over a 200-tick day
- [ ] Check: `qa/platform-purity.mjs` passes with the module populated

## WP2 — The school packages

Files: `src/data/packages/*.js`, `src/data/caretakers.js`, `src/data/schedule.js`,
`src/data/roster.js` (the package map only).

- [ ] Two installed packages from real OpenStreetMap footprints, keyed by a neutral plan id
      so no school is named outside the roster
- [ ] One staged package, complete and validated, not installed — the school onboarded on
      stage
- [ ] Each package carries its OSM reference, its ODbL attribution and the sentence saying
      everything inside the outline is generated
- [ ] `caretakers.js` — plainly fictional people with trade, coverage and shift, and no field
      that could identify a real person
- [ ] `schedule.js` — planned visits with the interval that generates them
- [ ] Check: `qa/package-validity.mjs` runs every package through the shared validator
- [ ] Check: a gate fails on a caretaker record carrying an identity- or telephone-shaped
      value

## WP3 — The seam

Files: `src/app/transport/demoTransport.js`, `liveTransport.js`, `src/app/store.js`,
`src/app/router.js`, `src/app/source.js`.

- [ ] `demoTransport.js` — hosts the platform in the browser, driven by the control board
- [ ] `liveTransport.js` — SSE with resume; commands posted; no timer of its own, the
      schedule function is handed in
- [ ] `store.js` — the one consumer; latest reading per device, both ledgers, the rollups
- [ ] `source.js` — the data-source sentence composed in exactly one place
- [ ] Check: swapping the transport changes no module above the store
- [ ] Check: `qa/no-mode-literals.mjs` passes with both transports present

## WP4 — The workspace

Files: `src/ui/shell.js`, `navbar.js`, `sidebar.js`, `tabs.js`, `src/styles/*.css`,
`src/main.js`.

- [ ] `tabs.js` — the four areas declared once, read by the navigation, the router and the
      mount table
- [ ] `navbar.js` — the one mode control, stating its mode as a word; the source chip; the
      theme control; the clock
- [ ] `sidebar.js` — four entries, attention counts derived from the store, zero suppressed
- [ ] `main.js` — the only module holding a timer, reading the address or calling the clock
- [ ] Check: a test asserts exactly four areas and one mode control
- [ ] Check: `qa/no-campus-literals.mjs` passes across the navigation

## WP5 — The twin, in three dimensions

Files: `src/scene/stage.js`, `estateScene.js`, `schoolScene.js`, `roomScene.js`,
`src/ui/views/twin.js`, `src/ui/roomPanel.js`.

- [ ] `stage.js` — one renderer, camera, controls and label layer; colours read from the
      tokens at scene build, never written as literals
- [ ] `estateScene.js` — Singapore extruded, crests on plates, severity as a ring and a word
- [ ] `schoolScene.js` — massing from the package's own footprint, per-section worst status
- [ ] `roomScene.js` — the room with its devices placed, worst-first
- [ ] `twin.js` — three altitudes, one selection, a path that returns
- [ ] Check: a machine refusing WebGL still reaches every room by keyboard
- [ ] Check: severity is a word in the document at all three altitudes

## WP6 — The control board

Files: `src/ui/controlBoard.js`, `src/platform/scenarios.js`, `qa/scenario-coverage.mjs`,
`qa/catalogue-coverage.mjs`.

- [ ] Scenarios derived from the taxonomy rather than authored, grouped by the eight domains
- [ ] Every tile states the threshold, its published basis, the severity it expects and how
      many reports it will take
- [ ] Absence scenarios: silence a device, restore it
- [ ] Two scenarios proving an alarm and a work order are separate, one from each direction
- [ ] Check: a gate fails if any of the 12 types, any of the 8 domains or any declared
      discrete state is unreachable from the board
- [ ] Check: a gate boots the platform headlessly and fails unless every tile produces the
      severity it promises

## WP7 — Operations, devices, analysis

Files: `src/ui/views/operations.js`, `devices.js`, `analysis.js`, `src/ui/charts/*.js`.

- [ ] Operations — ranking, acknowledge, assign; the caretaker roster; the calendar
- [ ] Devices — the registry, the types, thresholds read-only with their basis, platform
      health
- [ ] Analysis — energy to the circuit, utilisation against the timetable, the tariff control,
      the export carrying its own disclosure
- [ ] Charts drawn without a charting dependency, series distinguishable without colour
- [ ] Check: a gate fails if a monetary figure is rendered without its tariff beside it
- [ ] Check: `qa/no-conflation.mjs` still passes with assignment present

## WP8 — Onboarding on stage

Files: `src/ui/onboarding.js`, `src/platform/package/install.js`.

- [ ] Activating a school with no package opens onboarding with its roster identity filled in
- [ ] The package is validated before anything is created, and a refusal states why
- [ ] The evidence card is computed from the package, never typed
- [ ] Check: onboarding changes nothing at the schools already onboarded
- [ ] Check: a school onboarded seconds ago reports NO REPORT YET, never a zero

## WP9 — The API, the store and one compose file

Files: `api/index.js`, `api/*`, `db/clickhouse/*`, `docker-compose.yml`, `env.example`,
`Dockerfile.api`, `DEPLOY.md`.

- [ ] The API hosts the same platform module and owns the judgement in live mode
- [ ] SSE with resume; snapshot; history; command; config; health
- [ ] ClickHouse behind a compose profile for local development, with the schema declaring its
      retention
- [ ] One compose file for the laptop and the shared host, differing only by `.env`
- [ ] The site keeps serving when the API is absent, and says so
- [ ] Check: no image takes a build argument
- [ ] Check: no credential reaches the browser bundle

## WP10 — The honesty pass

Files: `qa/disclosure.mjs`, `qa/smoke.mjs`, `docs/*`, and the deletions.

- [ ] Delete `src/sim/scenarios.js`, the scripted overnight job, the scripted morning route
      and the re-fire key
- [ ] Delete every view module the four tabs replace
- [ ] `qa/disclosure.mjs` — the required phrases rewritten to the screens that now exist
- [ ] `qa/smoke.mjs` — a browser walk of all four tabs in both themes and both modes
- [ ] The run of show rewritten against the rebuilt product
- [ ] Check: `npm run verify` and `npm run smoke` green
- [ ] Check: `docker compose up` and walk it — working-agreement rule 7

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

## Open questions

- [ ] **The pitch date.** `CLAUDE.md` records 21-Sep-2026, which has passed. Everything about
      how much of WP5 through WP9 is worth attempting depends on the real date. **On Ray.**
- [ ] **Write routes on the shared host.** The API's command routes are protected by an
      origin allow-list and a fail-closed token, not by authentication. Whether they may be
      publicly reachable on the shared UAT host is a decision, not a default. **On Ray.**
- [ ] **The third school.** The staged package is built for a real school that is in the
      roster's 48. Onboarding it on stage means onboarding a school already under contract,
      which reads correctly as *adding an existing school to the platform* — but if the room
      should instead see a school from outside the contract, the package needs rebuilding
      against a different footprint. **On Ray.**
- [ ] **The tariff.** The analysis tab ships with a placeholder rate and states it as one. The
      buyer's actual tariff would make the figures theirs. **On Ray, or ask in the room.**
- [ ] **`brief.md` in the working directory.** The Build Brief is a customer document sitting
      untracked in the repository root. It is the source of truth for this work and must not
      be committed. **Flagged; on Ray to decide where it lives.**
