# Tasks — campus model and telemetry simulation

Ordered so the application stays bootable after every group. Depends on
`szs-sensor-taxonomy` for types, thresholds and the twin, and on `szs-school-roster` for
campus identity and scenario placement. Both are complete.

## 1. Seeded randomness

- [x] 1.1 `src/sim/random.js` — `mulberry32`, plus a string hash so a campus id becomes a
      seed. Pure; takes its seed, never reads a clock.
- [x] 1.2 A campus's stream is seeded from `hash(campusId) ^ runSeed`, so two campuses
      never share a sequence and **adding a campus cannot disturb another's**.
- [x] 1.3 Helpers the generator actually needs: `int(min, max)`, `pick(array)`,
      `weighted(pairs)`, `gaussian(mean, sd)`. No general-purpose library.

## 2. Registry generation

- [x] 2.1 `src/data/registry.js` — `registryFor(campusId, seed)` returning blocks, rooms
      and devices. Pure function of its arguments.
- [x] 2.2 Block and room counts scale by campus level: a junior college is larger than a
      primary school and the portfolio should not look uniform under a scroll.
- [x] 2.3 Room kinds drawn from a fixed table — classroom, washroom, corridor, staircase,
      hall, library, laboratory, staff room, plant room. Each kind carries which sensor
      types belong in it, because a `cubicle-occupancy` sensor in a library is the kind of
      detail a facilities manager notices immediately.
- [x] 2.4 Devices placed per room from its kind's type list. **No camera, ever** — the
      existing `qa/no-camera-types.mjs` guards the taxonomy, and 6.2 below guards the
      registry.
- [x] 2.5 Every generated identifier satisfies the topic grammar and uses no reserved
      segment. Checked at construction, not at first publish.
- [x] 2.6 The pilot and the three scenario hosts get the specific rooms their scenarios
      need, **placed by room kind rather than by campus name** — a corridor with
      luminaires, a washroom with flow and air, a room with a battery device.
- [x] 2.7 Device count per campus lands roughly 40–80, scaled by level. **See open
      question 1 — this is one constant.**

## 3. Floor geometry

- [x] 3.1 `src/data/floorplan.js` — rectangles on a grid with a corridor spine, in SVG
      coordinates. Enough to point at a room; not a survey.
- [x] 3.2 Deterministic from the same seed as the registry, so a room's position does not
      move between renders.
- [x] 3.3 Every room in the registry has geometry, and no geometry exists without a room.
- [x] 3.4 The plan carries a **"synthetic layout"** label as part of the geometry data, so
      a view cannot render the plan without it.

## 4. Simulation engine

- [x] 4.1 `src/sim/engine.js` — `createEngine({seed, intervalMs})` with `tick(instant)`.
      Takes the instant as an argument; reads no clock. `qa/no-wall-clock.mjs` enforces it.
- [x] 4.2 Per-type reading models: lux against a lit schedule, watts against expected
      draw, ppm, ppl, °C/RH, flow, contact state, fill level, vibration. Plausible, not
      elaborate — a sparkline's worth of shape.
- [x] 4.3 **A silenced device produces NO reading.** Not a zero, not a null, not a repeat.
      `missedReports` increments and nothing else happens.
- [x] 4.4 Conditions produced through the existing `classify` and `classifyLighting` from
      `thresholds.js`. **No second threshold table.**
- [x] 4.5 A rolling in-memory window per device, sized for a sparkline. No history, no
      persistence, and nothing that implies either exists.
- [x] 4.6 A condition carries measurement, threshold, unit and location — and **no
      assignee, trade, parts list or due time**. DoD 4.

## 5. Scenarios and state

- [x] 5.1 `src/sim/scenarios.js` — the three scenarios as deviations applied to generated
      campuses, reading their hosts from `SCENARIO_HOSTS` in the roster.
- [x] 5.2 Scenario 1: three `light-presence` devices under 20% expected lux with their
      circuit under 10% expected watts, so `classifyLighting` returns `LAMP_FAULT` and the
      part is nameable.
- [x] 5.3 Scenario 2: continuous flow with no cubicle occupancy, **and** ammonia at
      38.4 ppm. Two conditions, one root cause, same room.
- [x] 5.4 Scenario 3: one device silenced. Nothing else. The unspectacular one that
      matters most.
- [x] 5.5 `src/state/store.js` — the single thing a view reads. Twins, campus statuses and
      the ordered condition list, all derived. **No view computes a status.**
- [x] 5.6 Scenarios fire at boot so the portfolio is never empty when the room first sees
      it, with a keyboard cue to re-fire. **See open question 2.**
- [x] 5.7 `src/main.js` starts the engine on the reporting interval and feeds the store
      into the alert band and the status bar.

## 6. Verification

Concrete counts, so a green run means something specific.

- [x] 6.1 `qa/registry-validity.mjs` — across **all 48 campuses**: every device type is
      one of the twelve; every device sits in a room of its own campus; every identifier
      satisfies the grammar; every generated topic matches the contract and is reached by
      `styl/fm/+/#`; device counts land in range.
- [x] 6.2 The same check fails on any image-capturing type appearing in a registry.
- [x] 6.3 `qa/determinism.mjs` — snapshot every campus's registry, **append a synthetic
      49th campus, and fail if any existing snapshot moved.** This is the check that keeps
      DoD 2 honest.
- [x] 6.4 Determinism of the run itself: two engines from one seed produce an identical
      condition sequence over **at least 200 ticks**.
- [x] 6.5 Unit tests, **at least 20 assertions**: silence produces no reading; staleness
      counts reports and is unaffected by a 60× clock or a pause; a stale device is
      excluded from roll-up; one critical device makes its campus critical; a condition
      carries no assignee; each of the three scenarios raises what it should.
- [x] 6.6 `qa/no-campus-literals.mjs` and `qa/no-wall-clock.mjs` still pass — neither the
      generator nor the engine may name a school or read a clock.
- [x] 6.7 Extend `qa/smoke.mjs`: after boot the band is **not** quiet, shows the scripted
      conditions, and a stale condition renders the word `STALE` with no value beside it.
- [x] 6.8 `openspec validate --strict` passes for this change.
- [x] 6.9 **Boot it and watch a scenario fire.** A green build is not a working system,
      and the DoD 3 moment has never been seen on a screen.

---

## Open questions

- **How many devices per campus is credible?** The mock dataset claimed 128 active sensors
  at one school. Assumed 40–80 scaled by level, which is defensible but invented. A figure
  the contractor recognises from their own scoping would be better. **For Terry, before
  Monday — task 2.7, one constant.**
- **Do all three scenarios fire at boot, or on a presenter cue?** Assumed at boot with a
  keyboard re-fire, so the first thing the room sees is not an empty portfolio. **For the
  rehearsal to settle — task 5.6.**

## Not in this change

Any view. Alarm acknowledgement, work orders, assignment, parts and dispatch — all of
`szs-alarms-and-work-orders` and `szs-morning-dispatch`. Historical series and any storage.
Real surveyed floor plans. Each is named in `proposal.md` with why.

---

## Recorded during implementation

Three things were built differently from the task text, and one modelling parameter
changed. All four are here so a reviewer does not have to find them by reading diffs.

**Task 2.7 — device budget.** Landed at 40–82 per campus, mean 59, by generating the
building in full and then instrumenting rooms against a budget in priority order. Not
every room is instrumented, which is the honest shape of a phase-one rollout and gives
the campus twin something to say about phase two. The open question above still stands:
a figure Terry recognises from their own scoping would beat an assumed one.

**Task 5.2 — the lighting scenario widened its search.** It asks for three luminaires in
circulation space and then falls back to any lit room. A hard requirement for three
corridors CRASHED THE APPLICATION AT BOOT at some seeds, because `?seed=` is a
presenter-reachable parameter and some seeds instrument only two. `qa/determinism.mjs`
now sweeps twelve seeds and asserts every one composes.

**Task 4.4 — a sustain rule was added, inside the existing threshold table.** A condition
is raised when a metric breaches for N consecutive REPORTS, where N comes from the
`SUSTAIN_MS` periods already declared in `thresholds.js` and defaults to two. Counted in
reports for the same reason staleness is: the demo clock runs at 60x and the delivered
behaviour is what is being sold. No threshold moved and no second table exists.

**The CO2 and occupancy reading models were wrong, and the estate showed it.** At 08:00,
45 of 48 campuses turned amber: every classroom crossed the 1000 ppm ventilation
threshold, and one room in ten reported over its rated capacity. Both were modelling
errors rather than threshold errors — CO2 was modelled at a sealed air-conditioned rise
when MOE classrooms are naturally ventilated, and headcount noise was expressed as a
percentage of a room's *rated* capacity rather than in people against its *timetabled*
roster. The sourced numbers in `thresholds.js` did not move. The estate now runs at 1
critical, 1–3 warning, ~45 normal and 1 stale across the whole teaching day.

**Task 3.4 and the alert band.** The band's chips wrapped onto a second line and the
fixed band height cut that line in half — and because the band is ordered worst-first,
the chip being cut was the STALE one. Collapsed, chips now share a single row and
ellipsise; expanding is an explicit request from the reader and grows the row to a cap.
Nothing the simulation does resizes it.
