# Retired by this change

Sixteen capabilities were retired because their subject was replaced rather than extended.
**Every requirement below names the capability that took it over**, so nothing was dropped
silently — which is the whole reason this file exists rather than the deltas simply being
deleted.

They are recorded here rather than as removal deltas because `openspec archive` cannot write
a spec with no requirements left in it: retiring a capability is deleting its file, and the
tool refuses to do that on the strength of a delta. The spec files were deleted by hand in
the same commit that archived this change.


## `campus-twin`

#### Requirement: The floor plan draws the whole building and marks what is instrumented

`school-twin-3d` takes over the twin, and this cannot be carried forward because the twin is no longer one SVG floor at a time: it is massing from the real OpenStreetMap footprint drilled block to floor to room, where the instrumented-versus-not distinction has to hold at four altitudes and the provenance sentence names ODbL rather than a synthetic plan.

#### Requirement: A room's colour is its worst condition, derived once

`school-twin-3d` takes it over, because worst-status roll-up now applies to blocks and floors as well as rooms — a block reads as the worst thing inside it before anything is clicked — and a requirement scoped to a room's fill cannot state that.

#### Requirement: A device row states its reading, its limit and its reporting state

`school-twin-3d` takes over the room panel, whose rows must now also carry the per-reading `measured` or `simulated` quality and read identically whether the platform is hosted by this browser or by the API, neither of which existed when this requirement was written.

#### Requirement: A sparkline is drawn only from readings that exist

`school-twin-3d` takes over the panel's charts, and the requirement's premise that there is no stored history is exactly what the rebuild removes: in LIVE the series comes from ClickHouse, so the rule about what a sparkline may claim has to be restated against a declared retention window rather than an engine's rolling buffer.

#### Requirement: An alert leads to the room in one activation

`school-twin-3d` takes over the path from a condition to its room, which now runs from a full-width alert band through a camera flight into block, floor and room selection, so "campus, block, floor and room selected" no longer describes what the activation must do.

#### Requirement: No camera appears anywhere in the twin

`school-twin-3d` takes over the no-camera rule, which must now bind the three.js scene, the `.glb` scan loaded under the Scan toggle and the 2D fallback plan alike, rather than a single SVG surface.

## `condition-drill-down`

#### Requirement: Activating a ranked campus opens the room its lead condition names

`school-twin-3d` takes over the drill-down, and the two-level SVG path this requirement describes is replaced by four altitudes — crest to block to floor to room to device — reached through a camera flight, so "opens at the room on the floor it is on" no longer states what the activation must do.

#### Requirement: Every view resolves the lead condition from one shared selection

`school-twin-3d` takes over the shared selection call, which must now serve the estate scene, the twin at every altitude, the control board's target strip and the work board; two of the views this requirement enumerates — the portfolio map and the dispatch map — are deleted with the scripted demonstration.

#### Requirement: A dispatch stop opens the room of the job it represents

`school-twin-3d` owns the destination and `work-dispatch-board` the stop, and this cannot be carried forward because the dispatch map it resolves markers on is deleted along with the scripted morning route; the job-first ordering survives as a property of the work board, not of a second map.

#### Requirement: The drill-down changes no condition, no work order and no ranking

`school-twin-3d` takes over the navigation-only rule, which must now hold across a camera flight, a lens change and a scan toggle in a scene where the ledgers may be owned by the API rather than by the tab doing the navigating.

## `condition-surfacing`

#### Requirement: A condition is rendered on at most one surface at any instant

`school-twin-3d` takes over where an open condition appears, and the surfaces this requirement arbitrates between are being replaced: the alert band becomes a full-width strip fixed under the nav at every altitude, and the right edge is now spoken for by the room panel, the control-board drawer and the portfolio panel, so the collapsed-versus-expanded rule has to be rewritten against the new frame.

#### Requirement: A count is stated once per screen

`school-twin-3d` takes over the count placement, and it cannot be carried forward because there are now two counts that are never summed — alarms and open work orders — stated in the header, at every estate row and on the System tab, which is a different arbitration from the one this requirement settles.

#### Requirement: An overlay never leaves the content beneath it partly readable

`school-twin-3d` takes over panel geometry, and the specific failure this requirement was written from — a drawer overlapping the ranked campus list by 408px — belongs to a layout that no longer exists once the estate is a three.js scene with its own portfolio panel.

#### Requirement: A surface that names a different entity reads differently

`school-twin-3d` and `estate-scene` take over the phrasing of a campus row, which must now distinguish an onboarded school with conditions from a catalogue school that carries no telemetry and from a school onboarded seconds ago reading NO REPORT YET — three cases this requirement's campus-row wording does not cover.

#### Requirement: The condition counts are stated continuously in the header

`control-board` takes over what may be fired and `school-twin-3d` where it shows, and the header statement itself changes: it now carries alarms and open work orders as two counts that are never summed, beside the coverage meter and the source chip, so the old three-count sentence is no longer the whole header contract.

## `housekeeping`

#### Requirement: Dispensers and bins carry a service history

`control-board` and `work-dispatch-board` take this over. A service history existed because
the scripted demonstration needed a dispenser to have been refilled at a plausible past time;
with the script deleted, a refill is an event the presenter fires and the ledger records, so
the history is the ledger rather than a parallel authored one.

#### Requirement: The estate's dispensers and bins are ranked in one list

`savings-analysis` and `work-dispatch-board` take this over. A standalone housekeeping rail
ranked consumables against each other in isolation; the new workspace has four tabs and this
ranking belongs where the work is dispatched from, ordered by the same rule every other job
is ordered by.

#### Requirement: The round is raised as ordinary work orders

`work-dispatch-board` takes this over unchanged in intent. It is stated there as a property of
the board rather than of a housekeeping screen, because the requirement is really that no
surface invents a second kind of work.

#### Requirement: The service-history assumption is stated on the screen that uses it

`source-disclosure` takes this over. Disclosure is now composed in exactly one place and
printed by every tab, so a per-screen assumption note is replaced by a rule that no screen may
lack the sentence.

## `map-legibility`

#### Requirement: The map states in words what is under the pointer or the focus ring

`estate-scene` takes over naming what is under the pointer, and it cannot inherit an SVG caption region: the severity word now rides on the crest itself as a CSS2D badge in a three.js scene, so the rule becomes one about the marker rather than about a caption beneath the map.

#### Requirement: Both rails that carry a map cross-highlight between map and list

`estate-scene` takes over the map-and-list link, and the second rail this requirement binds is the dispatch map, which is deleted with the scripted morning route — so the requirement as written names a surface that will not exist.

#### Requirement: The maps zoom and pan without a mapping library or a network request

`estate-scene` takes over navigation, which is now an OrbitControls camera over extruded URA planning areas with named presets and an intro flight, so scenarios written about SVG zoom levels, marker pointer targets and a scale bar cannot describe the behaviour being built.

#### Requirement: Any geography drawn on the map is real, attributed, and otherwise absent

`estate-scene` takes over geography and its provenance, but the "otherwise absent" branch is obsolete: the rebuild draws the URA Master Plan 2019 planning areas and real OpenStreetMap footprints, so the requirement must be restated as an attribution obligation rather than as a choice between geography and a stated absence.

#### Requirement: The legibility rules bind every plan encoding, not only severity

`estate-scene` carries colour-never-alone onto the crest and `school-twin-3d` onto the plan, and the rule has to be rewritten because there are now three named lenses — severity, energy and occupancy — each with its band word on its label, where this requirement assumed a two-mode SVG plan.

## `morning-dispatch`

#### Requirement: The morning plan groups open work into stops and routes by trade

`work-dispatch-board` takes over grouping and per-trade routing, but it cannot inherit this requirement's premise that a plan exists at boot: the scripted overnight job is deleted, so every job on the board was raised by a visible action and the board is built from the ledger rather than from a prepared morning.

#### Requirement: The route is ordered by straight-line proximity and says so on screen

`work-dispatch-board` takes over route ordering and its honesty statement, which must now be worded through the single composed source line rather than as a surface-local sentence, and must rank its first stop by the estate's new default ordering rather than by the deleted portfolio's.

#### Requirement: Planned maintenance appears on the board alongside alarm-driven work

`work-dispatch-board` holds planned work and `control-board` raises it, because the rebuild's answer to DoD 4 is a planned-maintenance tile fired in front of the room rather than deterministic planned jobs generated from a seed before anyone is watching.

#### Requirement: Each route carries a parts manifest aggregated by part

`work-dispatch-board` takes over the manifest, which now aggregates jobs whose parts come from a package `registry.csv` rather than from a generated registry, so the requirement's scenarios cannot be carried across the change in data provenance unaltered.

#### Requirement: The board states the saving as an illustration with its assumptions visible

`work-dispatch-board` takes over the saving claim, and it cannot be carried forward as written because it counts stops against 48 campuses under contract while only the onboarded schools now carry any work at all, which would make the stated assumption arithmetically wrong on screen.

#### Requirement: The board opens the campus twin at the room a job is about

`school-twin-3d` owns the destination and `work-dispatch-board` the activation, because a job now opens a block, floor, room and device in the massing built from the real footprint rather than a campus and a room on an SVG plan.

#### Requirement: An empty board says what it means

`work-dispatch-board` takes over the empty state, which must now distinguish an onboarded school with no open work from the 46 catalogue schools that can never have any, a case the old requirement's single "no outstanding work" sentence does not admit.

## `per-campus-savings`

#### Requirement: The energy picture is available per campus, not only for the estate

`savings-analysis` takes this over. Per-school attribution is no longer an option on a screen
that defaults to an estate total; it is the required shape of the analysis, which must reach
the circuit.

#### Requirement: The savings screen states the spread across campuses, not a single figure

`savings-analysis` takes this over in its ordering requirement: rows are ordered by avoidable
energy and the ordering rule is stated, which shows the spread by construction rather than as
a separate statistic.

#### Requirement: Selecting a campus carries through to the rate arithmetic

`savings-analysis` takes this over, with the tariff as a visible control that recomputes every
monetary figure and moves no energy figure.

## `plan-overlay`

#### Requirement: One plan carries both encodings, switchable

`school-twin-3d` takes over the encodings, and two are no longer enough: the rebuild promotes occupancy from a hidden key to a third named lens over the same massing, so a requirement that fixes the switch at severity and energy would forbid the lens that makes an over-timetabled, stuffy room legible without a click.

#### Requirement: An energy band is always paired with a word

`school-twin-3d` takes over the band-word pairing, which must now hold for all three lenses on a three.js label rather than for one overlay's SVG fill, and is asserted in smoke by computed style so no `--status-*` colour leaks into the energy scale.

#### Requirement: A room with no energy sensor is drawn as unknown, not as idle

`school-twin-3d` takes over the unknown convention, which now has to cover a room with no circuit sensor, a room whose sensor is silent and a room in a school that is catalogued but not instrumented — three cases the old overlay's single hatch does not separate.

#### Requirement: The overlay states that its energy figures are generated

`school-twin-3d` renders it and `source-disclosure` words it, because a per-surface sentence about simulated energy becomes wrong the moment one measured reading arrives beside the generated ones; the claim now comes from the composed source line and the per-reading quality field.

#### Requirement: The overlay control is reachable by keyboard

`school-twin-3d` takes over keyboard operability, which must now cover the lens switch, the camera presets, the block-floor-room drill and the 2D fallback toggle together, rather than one overlay control on an SVG plan.

## `portfolio-view`

#### Requirement: The portfolio opens on every campus under contract

`estate-scene` takes over the estate, and this cannot be carried forward because one marker per campus is no longer the right model: two onboarded schools carry crests, severity rings and telemetry, while the other 46 are a silent greyed catalogue that collapses into S1–S7 cluster-office chips and for which `qa/catalogue-silence.mjs` fails the build if a device ever exists.

#### Requirement: The ranking is read, never recomputed

`estate-scene` takes over the ranking, which now records its own decision — worst open condition, then staleness, then warning count, then open work orders — with the Build Brief's "by open work orders" available as a sort toggle, so a requirement that only forbids a second derivation does not say which ordering the DoD 6 check runs against.

#### Requirement: Severity is legible without colour

`estate-scene` takes over colour-never-alone, which must now be satisfied by a severity word in a mono badge beside a crest sprite in three dimensions, not by marker shape and fill pattern in SVG.

#### Requirement: The map works with no network

`estate-scene` takes over the offline guarantee, and it is now stronger and differently scoped: DEMO makes no request of any kind because it has no server at all, while LIVE deliberately talks to its own API, so a blanket "no request leaves the page" would forbid the second mode.

#### Requirement: A campus that cannot yet be opened says so

`estate-scene` takes it over, because the reason a campus cannot be opened has changed from "the twin is not in the build" to "this school is in the catalogue and is not instrumented", which is a permanent statement about coverage rather than a placeholder for an unfinished view.

#### Requirement: The portfolio states that its readings are generated

`estate-scene` prints it and `source-disclosure` composes it, because the estate now shows onboarded schools with per-reading quality beside a catalogue with no readings at all, and a single screen-level sentence about generated readings cannot describe both.

## `savings`

#### Requirement: The platform names energy being wasted specifically enough to fix it

`savings-analysis` takes this over and strengthens it: the attribution must reach the school,
the block and the circuit, the ordering must be by avoidable energy, and activating a row must
open the twin at the room it names.

#### Requirement: Energy is reported in energy units, and money only at the buyer's rate

`savings-analysis` takes this over and makes the rate a control on screen rather than a
constant in the data layer, so the objection that our tariff is not theirs can be answered in
the room.

#### Requirement: Trends are drawn only from history that exists

`savings-analysis` and `clickhouse-history` take this over between them. The analysis tab
states the window and the report count it drew from; the history capability states the depth
available and what happens when the question is longer than the raw window.

#### Requirement: Utilisation is compared against what the platform actually knows

`savings-analysis` takes this over, together with the requirement retired from
`timetable-utilisation`.

#### Requirement: Both new screens carry their provenance and name no school

`source-disclosure` takes over the provenance half, composed once and printed by every tab.
The no-school half is unchanged and is enforced by the existing build gate, restated in
`workspace-navigation`.

## `telemetry-history`

#### Requirement: History is stored as tagged series, InfluxDB line-protocol compatible

`clickhouse-history` takes over storage, and the shape changes with it: history is now two ClickHouse tables with disjoint status enums, queried over the HTTP interface with `FORMAT JSONEachRow` and gated by a DDL-parsing conflation check, so an InfluxDB line-protocol tag model is the wrong contract to keep.

#### Requirement: A lighting point carries draw, illuminance and expectation together

`clickhouse-history` takes over the point shape, which must now be expressed as columns on the telemetry table alongside `quality` and `source` and match what the platform module emits in both hosts, rather than as a measurement defined for the browser engine alone.

#### Requirement: A missing point is representable as missing

`clickhouse-history` takes over gaps, and it cannot be carried forward unchanged because absence must now survive a write path that crosses the API, a rejected payload counter and a retention TTL — not only a generator that declines to emit.

#### Requirement: The retention window and interval are stated wherever history is shown

`clickhouse-history` states the retention and `source-disclosure` words it, because the window is now a real figure that differs by mode and by table — 400 days raw, three years for hourly aggregates and both ledgers — and the footer must additionally state the share of simulated rows in the window it aggregated.

#### Requirement: Series are deterministic for a given seed

`clickhouse-history` takes over seeded history alongside `data-source-seam`, because determinism now has to hold for seeded rows labelled `source='seed'` and `quality='simulated'` in a store that survives between rehearsals, which a requirement about history generated before first paint does not describe.

## `telemetry-simulation`

#### Requirement: A silent device produces no reading at all

`data-source-seam` takes over absence, because the reading generator and staleness sweeper now live in one DOM-free platform module hosted by the browser in DEMO and by the `api` container in LIVE, and a requirement written against a browser-only simulation cannot say what the API must do — or not do — when a real gateway stops publishing.

#### Requirement: Staleness is counted in missed reports, never in elapsed time

`data-source-seam` takes over the missed-report rule, because staleness is now advanced one expected-interval boundary at a time by a sweeper that must hold at the LIVE 1× clock and behind a paused or restarted container, and the old requirement's demo-clock-multiplier scenarios describe only the browser host that is being replaced.

#### Requirement: A condition is raised only when the reading repeats

`data-source-seam` takes over debounce, because the rule engine now runs server-side in LIVE where the Build Brief's component map puts it, and the number of reports a breach must sustain is proved by `qa/scenario-coverage.mjs` against every control-board tile rather than against the three scripted faults this requirement was written around.

#### Requirement: An ordinary school day is not a wall of conditions

`data-source-seam` takes over the quiet-background property, which now has to hold for the same generator in two hosts across two onboarded schools; the requirement's own scenario counts conditions across all 48 campuses, and that is false the moment 46 of them become a greyed catalogue carrying no telemetry at all.

#### Requirement: A run reproduces exactly from its seed

`data-source-seam` takes over determinism, because it must now hold for one module in two hosts and for registries read from a validated package rather than generated from an identifier, and the old requirement's final scenario is anchored to scripted scenarios that are being deleted.

#### Requirement: The three scripted scenarios fire at their designated campuses

`control-board` takes over what may be shown, with the generator itself in `data-source-seam`: nothing carries this forward, because designated scenario hosts and a four-fault opening are exactly what the rebuild deletes in favour of a catalogue derived from the taxonomy and fired at whatever room the presenter has on screen.

#### Requirement: A condition is a threshold crossing and carries no assignment

`data-source-seam` takes over the separation, because both ledgers now sit inside the hosted platform module and their disjointness is asserted at the storage layer by `qa/schema-conflation.mjs` parsing the DDL, which a requirement scoped to a browser simulation's in-memory condition cannot reach.

#### Requirement: Every reading is disclosed as generated

`data-source-seam` takes over the seam and `source-disclosure` the wording, because a sentence saying every reading is generated in the browser becomes false the instant the API hosts the platform, so disclosure is now composed once from the transport and carried per reading as a `measured` or `simulated` quality field.

## `timetable-utilisation`

#### Requirement: The timetable is declared data, not a condition inside the simulation

`savings-analysis` takes this over. The timetable remains declared data in the data layer; the
requirement moves because the comparison it exists for now lives on the analysis tab rather
than inside a simulation that no longer exists in that form.

#### Requirement: Occupancy is compared against the timetable and the comparison is shown

`savings-analysis` takes this over unchanged in intent, with the privacy note about doorway
counting attached to the figure rather than to the screen.

#### Requirement: A utilisation mismatch is an observation and never an alarm

`savings-analysis` takes this over unchanged. It is restated there because the analysis tab is
the surface that would most plausibly be tempted to raise one.

#### Requirement: The savings screen distinguishes wasted rooms that were timetabled

`savings-analysis` takes this over in its requirement that waste is attributed to a named
school, block and circuit specifically enough to act on.

## `trace-replay`

#### Requirement: A presenter can scrub back through the reports held for a campus

`clickhouse-history` takes over replay, and the requirement's whole anchoring model is written against a fixed window of readings held in browser memory; in LIVE replay becomes a query against a 400-day store, so what an anchor means and how far it reaches must be restated per mode.

#### Requirement: Replay never presents reconstructed alarms as historical fact

`clickhouse-history` takes it over, because alarms are no longer only a live in-memory accumulation: both ledgers are append-only tables with `hydrate(events)` replay behind them, so the honest statement about what can and cannot be rewound is different in LIVE from what this requirement asserts.

#### Requirement: The replay control states the extent of what it holds

`clickhouse-history` takes over the extent statement, which must now come from the composed source line — 24 reports in this browser in DEMO, ClickHouse over 400 days in LIVE, an in-memory window on the shared host — rather than naming ClickHouse as a component of some future delivered system.

#### Requirement: The platform states it when a replayed report leaves memory

`clickhouse-history` takes it over, and the requirement cannot survive as written because its premise is that the delivered answer is elsewhere; once history is a real store behind a compose profile, ageing out is a DEMO-only condition and the sentence that attributes the limit to "this build" has to be composed from the actual depth in effect.

## `washroom-cluster`

#### Requirement: One block's washrooms are readable at a glance

`school-twin-3d` takes this over. The washroom block is now a section of the massed school
carrying its own worst status, so readability at a glance is a property of the twin's section
altitude rather than of a separate screen that had to be navigated to.

#### Requirement: Cubicle detail travels inside one device's payload

`school-twin-3d` takes this over in its room-panel requirement, which states every cubicle's
state and every dispenser's level as reported. The payload shape itself is now fixed by
`data-source-seam`, which closes the envelope kinds.

#### Requirement: The cluster states severity as a word and suppresses zero

`school-twin-3d` and `workspace-navigation` take this over. Severity as a word is now a
property of every altitude of the twin rather than of one screen, and zero suppression is
stated where the navigation counts are defined.

#### Requirement: A silent cubicle sensor is not an empty washroom

`data-source-seam` takes this over, generalised: staleness is counted in missed reports for
every device type, and a silent device produces no reading at all rather than a zero. The
cubicle case was the clearest example of the rule and is no longer the only place it is
stated.

#### Requirement: The cluster is a campus surface, not a per-school screen

`workspace-navigation` takes this over. There is no per-school screen left to be confused
with: the school is an altitude of the one twin tab, and no view module may name a school.

#### Requirement: The cluster states that its readings are generated

`source-disclosure` takes this over. The sentence is composed in one place, names the producer
and the rule engine's host, and is printed by every tab without interaction.

#### Requirement: The cluster shows no camera-derived data

`school-twin-3d` takes this over in its no-camera requirement, and the existing build gate is
unchanged. The rule applies to the whole twin at every altitude rather than to one screen.

## `zero-code-onboarding`

#### Requirement: A campus can be added while the application is running

`school-package` takes over onboarding, and it cannot inherit this requirement because a school is no longer a record typed into a form and expanded by a registry generator: it is a validated package on disk carrying a real footprint, cut floors, a device registry and sha256 digests, imported and evidenced rather than entered.

#### Requirement: Onboarding a campus does not disturb the campuses already present

`school-package` takes over isolation, which must now be stated for packages imported into a store that in LIVE is shared across tabs and backed by a `fm.device_registry` copy, rather than for per-campus random streams seeded from an identifier inside one browser.

#### Requirement: The contract roster stays at the campuses under contract

`school-package` takes over the distinction, and the three-way split is new: 48 schools under contract, of which two are onboarded, one is staged for onboarding on stage and 46 are a catalogue with no telemetry — a shape this requirement's two counts cannot state.

#### Requirement: A campus record is validated before anything is created

`school-package` takes over validation, which now runs server-side in LIVE and in the browser in DEMO from one shared validator module over manifest hashes, topics, room polygons, room kinds and sensor types, rather than as form-field checks on a typed record.

#### Requirement: A campus without coordinates onboards completely

`school-package` takes it over, and the case disappears as written: a package carries a real OpenStreetMap footprint in WGS84 with its way and relation ids, so a school with no position is no longer a package this platform can accept.

#### Requirement: The onboarding states what was generated and what was not done

`school-package` takes over the evidence card, which is now computed by whichever side validated and says which side that was, and reports blocks, rooms, devices, topics matched by `styl/fm/+/#`, the footprint's OSM provenance and the elapsed time — a different set of figures from the ones this requirement fixes.

#### Requirement: The onboarding states plainly that it does not persist

`school-package` takes over the persistence statement, and it cannot be carried forward because it is now false in LIVE: disk and git are the source of truth for a package, so the honest sentence states what survives a reload and what a wiped database loses, rather than declaring that nothing is written anywhere.

#### Requirement: The onboarded campus is ranked by the same rule as every other campus

`school-package` takes it over together with `estate-scene`'s ranking, and the rule has changed: a school onboarded on stage stands on the island reading NO REPORT YET until its first interval lands, which is neither a rank earned by conditions nor a zero.

#### Requirement: No view learns the name of a school from this change

`school-package` takes over the no-school-literals guarantee, which is now enforced across the whole of `src/` by `qa/no-campus-literals.mjs` with `src/data/roster.js` as the single exception, rather than as a check scoped to the user-interface modules this change added.
