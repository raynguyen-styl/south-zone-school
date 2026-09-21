# Campus model and telemetry simulation

## Why

Three changes have landed and **nothing on screen has a value yet.** The alert band
renders its quiet state forever, the status bar counts zero conditions, and the portfolio
cannot rank 48 campuses by "what needs attention" because no campus has a device and no
device has a reading.

That is not a cosmetic gap. Four of the six Definition of Done criteria are currently
unprovable:

- **DoD 1** — sensor-to-dashboard latency of 30 seconds or less. There is no sensor and
  no dashboard, so there is nothing to time.
- **DoD 3** — a silent sensor is never a flat zero. `twin.js` has unit tests for it and
  the behaviour has never been seen on a screen. A criterion the buyer cannot watch happen
  is a criterion we are asserting, which is exactly what the Build Brief tells us not to do.
- **DoD 6** — portfolio urgency ranking matches a physical walk-through. There is no
  ranking because there is no urgency.
- **DoD 2** — second-school onboarding with zero new code. This one is the reason the
  change is shaped the way it is: see below.

So this change gives the estate a pulse. It is the last piece of plumbing before the
views, and every view after it becomes a thin render over real state rather than a mock
that has to be rebuilt once the data arrives.

## The shape of it, and why

**The device registry is GENERATED FROM THE ROSTER, not authored.** Forty-eight
hand-written registries would take a day, would drift within an hour of the first edit,
and would quietly destroy the claim we are making. DoD 2 says onboarding a campus costs
zero new code; a registry that has to be written per campus *is* the new code. So a campus
gets its blocks, rooms and devices from a deterministic generator seeded by its own
identifier — which means campus 49 arrives complete, and we can prove that on stage by
adding one line to `roster.js` in front of the room.

The cost of that decision is honest and worth stating: a generated campus does not have
the real floor plan of the real school. Blocks and rooms are plausible synthetic
structure, labelled as such. Only the campus identity — name, address, postal code,
coordinates, cluster — is real. Build Brief §2 asks for a convincing estate, not a
surveyed one, and a caretaker looking at Block A Level 2 will recognise the shape of a
Singapore school without recognising their own.

**The simulation is deterministic and seeded.** The same `?seed` produces the same run,
so a rehearsal reproduces and a screenshot can be retaken. A demo whose faults appear at
random is a demo that cannot be rehearsed, and Monday is not the morning to discover that.

**Staleness is counted in missed reports.** Restating it here because this change is where
it becomes real rather than tested: `?speed=60` runs the demo clock sixty times faster
than the wall clock, and any elapsed-time staleness rule would declare the whole estate
dead within a minute. The simulation increments a missed-report counter when a device does
not publish, and `twin.js` already knows what to do with it.

## What Changes

- **`src/data/registry.js`** — a deterministic generator producing, for any campus in the
  roster, its blocks, its rooms, and the devices in each room drawn from the 12 pilot
  sensor types. Same campus id, same registry, every run.
- **`src/data/floorplan.js`** — synthetic floor geometry for the generated rooms, so the
  campus twin has something to draw. SVG coordinates, no images.
- **`src/sim/engine.js`** — the tick loop. Takes the instant as an argument, publishes
  readings on the reporting interval, increments missed reports for silenced devices,
  and emits conditions through the threshold classifier that already exists.
- **`src/sim/scenarios.js`** — the three scenarios from `roster.js` wired into the engine:
  three burnt luminaires at Ang Mo Kio Secondary, a washroom leak with ammonia at 38.4 ppm
  at Gan Eng Seng School, and a battery-dead sensor at Radin Mas Primary.
- **`src/state/store.js`** — the single place a view reads from. Conditions, twins and
  campus status, all derived; no view computes a status of its own.
- The alert band stops being empty and the status bar starts counting, because `main.js`
  finally has something to give them.

Deliberately **not** in this change:

- Any view. The portfolio, the campus twin and the dispatch are separate changes and this
  one must land first.
- Alarm acknowledgement and work orders. Those are a lifecycle, not a reading, and
  conflating them here is exactly the DoD 4 failure we are guarding against. A condition
  in this change is a threshold crossing and nothing more.
- Real floor plans for real schools. Synthetic, labelled, and stated in the disclosure.
- Historical series. The simulation produces a rolling window in memory; there is no
  InfluxDB and nothing pretends there is.

## Capabilities

### New Capabilities

- `campus-model`: how a campus acquires blocks, rooms and devices without anyone writing
  them, and what is real versus synthetic within one.
- `telemetry-simulation`: how readings are produced, how a scenario fires, how silence is
  represented, and how the run reproduces.

### Modified Capabilities

None. `sensor-taxonomy` and `school-roster` are consumed unchanged.

## Impact

**Code.** New: `src/data/registry.js`, `src/data/floorplan.js`, `src/sim/engine.js`,
`src/sim/scenarios.js`, `src/state/store.js`, `qa/registry-validity.mjs`,
`qa/determinism.mjs`. Modified: `src/main.js`, to start the engine and feed the band.

**Simulated versus real.** Real: campus identity, cluster, address, coordinates, the
sensor taxonomy, the topic contract, and every threshold figure. Synthetic: blocks, rooms,
device placement, and every reading. The distinction is already carried by the status bar
disclosure; this change is the first one where the disclosure is doing real work.

**Downstream.** Unblocks `szs-portfolio-view`, `szs-campus-twin`,
`szs-alarms-and-work-orders` and `szs-morning-dispatch`. The dispatch in particular cannot
exist without a fault to dispatch against.

**Schedule.** This is the critical path. CP1 is 17-Sep and the pitch is 21-Sep; the
portfolio view is the next change and depends entirely on this one.

## What the buyer would conclude

That the platform has a model of their estate rather than a picture of it. Specifically:
that a room is a thing with devices in it, that a device can go quiet and the platform
notices, and that the count on the portfolio is derived from the same data the floor plan
draws from — not typed into two places by someone preparing a demo.

The moment that carries this is DoD 3. A sensor stops reporting and the interface says
**STALE**, in a colour that is not a shade of warning, with the word on screen and the
last known value explicitly withheld. Every monitoring product in this market renders a
dead sensor as zero. Showing that we do not is worth more than any chart in the deck.

## Open questions

1. **How many devices per campus is credible?** The mock dataset claimed 128 active
   sensors at one school. A default of roughly 40 to 80 per campus scaled by level is
   assumed; a figure the contractor recognises from their own scoping would be better.
   **For Terry, before Monday — it is one constant.**
2. **Do the three scenarios all fire at boot, or on a presenter cue?** Assumed at boot,
   so the portfolio is never empty when the room first sees it, with a keyboard cue to
   re-fire. **For the rehearsal to settle.**
