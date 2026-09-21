## Why

Three commitments in the Build Brief have no answer on screen, and the fourth point here
is the process debt that makes it hard to see which of them are still open.

The sharpest is **DoD 1 — sensor-to-dashboard latency under 30 seconds.** It is named
once in the whole repository, in a proposal, and never in code. Meanwhile the status bar
says `Reporting: every 10 min` and nothing beside it, so a buyer reading that screen
against a 30-second commitment has been invited to conclude that the two contradict each
other. They do not: a reporting interval and a delivery latency are different quantities,
and the screen currently states only one of them.

Then the two capabilities the original brief-parity round deferred under the old Monday
deadline, both from Build Brief §13: the washroom cluster — "every cubicle and every
dispenser, for one block, at a glance" — and the energy overlay, "switchable over the
same plan". The deadline that justified deferring them has moved.

## What Changes

**1. The latency commitment gets an answer on the screen it is doubted on.**

- The status bar separates two quantities it currently conflates: how often a device
  reports, and how long after a report this screen shows it.
- The delivery figure is **measured, not asserted**, for the hop this prototype actually
  owns — the interval tick to the repaint that follows it. `src/main.js` measures it,
  because it is the only module permitted a clock, and passes it down as a number.
- The hops this prototype does not own — radio, gateway, broker — are stated as a
  **designed budget** in the basis disclosure, labelled as a budget and not as a
  measurement. **This is the part a buyer must not mistake for telemetry.**
- **No elapsed-time figure appears on any device row.** Reporting state stays counted in
  missed reports (DoD 3). At `?speed=60` an elapsed figure is wrong, and a screen that
  showed one would undermine the staleness rule it sits next to.

**2. The washroom cluster, inside the campus twin.**

- A washroom's `cubicle-occupancy` device carries **per-cubicle state in its payload**,
  one device per washroom as now. Not one device per cubicle: two devices of the same
  type in one room collide on `.../{roomId}/sensor/cubicle-occupancy`, and the topic
  contract is a checked property, not a preference.
- Dispensers keep the per-device topic they already have,
  `styl/fm/{schoolId}/consumable/{deviceId}`.
- The cluster is **block-scoped and lives in the twin**, not a sixth rail. A school is
  configuration; a new rail per capability is the shape the platform argument rejects.

**3. The energy overlay, over the same floor plan.**

- One plan, switchable between what it encodes: condition severity, or circuit energy.
- Rooms with no `circuit-energy` sensor are **hatched, exactly as rooms phase one has not
  reached already are** — the plan's existing convention for "not known", reused rather
  than reinvented. The overlay therefore states its own coverage instead of implying that
  an unlit room is an idle one.
- Energy bands are paired with a word, as severity is. DoD 5.

**4. Process debt.**

- Archive the changes whose tasks are closed and whose specs are live.
- `szs-uat-deployment` stays open. Its thirteen boxes are blocked on Vincent and on the
  host, and closing them from here would be a false record.

### Out of scope

- **No tariff, no currency, no metered consumption.** The overlay shows circuit load, not
  money; `src/data/energy.js` holds no rate deliberately and this change does not add one.
- **No per-cubicle device rows.** The cubicle detail is a payload, not six devices.
- **No elapsed-time staleness anywhere**, including in the new washroom view.
- **No cameras**, in the cluster view or anywhere else. Cubicle state is door contact plus
  PIR; occupancy is doorway thermal or mmWave.
- **No real latency measurement across a real transport**, because there is no transport.
  The figure that is measured is the browser hop, and it says so.
- No change to the 12 pilot sensor types, the 8 domains, or the 48-campus roster.

### What is simulated, and what is real

| Real | Simulated |
| --- | --- |
| The browser-hop delivery figure — genuinely measured in the running page | The radio/gateway/broker budget — a design target, labelled as one |
| School names, addresses, postcodes, coordinates | Every cubicle state, dispenser level and circuit reading |
| The topic contract, checked at build | The floor plans the overlay paints |

### What the buyer should conclude

That the 30-second commitment is a claim this team has decomposed into hops and is
willing to be measured on, rather than a number on a slide; that washroom servicing —
the brief's own lead use case — has a screen a supervisor could work a morning from; and
that adding an overlay to the twin did not require adding a screen, because the taxonomy
is the product.

## Capabilities

### New Capabilities
- `delivery-latency`: how the platform states reporting interval, delivery latency and the
  budget for the hops it does not own, and where each is allowed to appear.
- `washroom-cluster`: every cubicle and every dispenser for one block, at a glance, inside
  the campus twin.
- `plan-overlay`: one floor plan, switchable between condition severity and circuit energy,
  with unknown coverage stated rather than implied.

### Modified Capabilities
- `basis-disclosure`: the basis must now carry the latency hop budget and name which hop is
  measured and which is designed.
- `map-legibility`: the legibility rules — colour never alone, a word beside every band —
  now bind the energy overlay as well as the severity encoding.

## Impact

- **Data** — `src/data/registry.js` (cubicle payload shape), `src/data/twin.js` (per-cubicle
  rollup), `src/data/energy.js` (overlay bands and their basis sentence).
- **UI** — `src/ui/floorPlan.js` (overlay mode), `src/ui/campusTwin.js` (overlay control,
  cluster mount), `src/ui/roomPanel.js` (cubicle detail), `src/ui/shell.js` (status fields),
  a new `src/ui/washroomCluster.js`.
- **Time** — `src/main.js` only, for the measured hop. `qa/no-wall-clock.mjs` continues to
  enforce that nothing below it reads a clock.
- **Theme** — new tokens for the energy bands in `src/theme/tokens.css`. No hex literal
  leaves that file.
- **Gates** — `qa/topic-contract.mjs` must still pass unchanged, which is the constraint
  that chose the cubicle payload shape. `qa/lint-contrast.mjs` gains the overlay bands in
  both themes. `qa/smoke.mjs` gains the cluster and the overlay.
- **No new dependency.** No framework, no map library, no state library.
