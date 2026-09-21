# Tasks — szs-brief-gaps

Baseline at start: HEAD `f0e928f`, 12 gates, 303 tests, 196 smoke checks, 230 contrast
pairings (lowest 3.54:1), `BASELINE UNCHANGED`, `verify:built` green.

The three capabilities are independent. Sections 1–3 can land in any order; each is
verifiable on its own.

## 1. Delivery latency (DoD 1)

- [x] 1.1 Add the hop table to `src/data/` — each hop, its transport, its budget, and a
      flag saying whether it is measured or designed. Data, not a string in a view.
- [x] 1.2 Add `formatDelivery(measuredMs)` to `src/config/clock.js`, taking the measured
      value as an argument. Pure, so it is testable without a timer.
- [x] 1.3 Measure the tick-to-repaint hop in `src/main.js` and pass it into `setStatus`.
      No other module gains a clock read.
- [x] 1.4 Add the `delivery` status field in `src/ui/shell.js`, labelled so it cannot be
      read as the reporting interval.
- [x] 1.5 Add the hop budget to the basis disclosure on every rail that shows the figure,
      with the measured hop marked on its own line.
- [x] 1.6 Confirm the budgeted hops sum to at most the 30 s commitment, in a test rather
      than by inspection.

## 2. Washroom cluster (Build Brief §13)

- [x] 2.1 Extend the washroom `cubicle-occupancy` device to carry per-cubicle state,
      cubicle count derived from the existing room capacity. **Landed in `src/sim/engine.js`
      rather than `registry.js`** — the registry already carried `capacity` onto the
      device, so what was missing was the reading, not the device field.
- [x] 2.2 Add the per-cubicle and per-dispenser rollup. **Landed in a new
      `src/data/washroom.js` plus a `pointsOf` helper in `src/state/store.js`, not in
      `twin.js`** — `twin.js` rolls device state up into rooms and campuses, and a point
      list is a fact about one device rather than a roll-up across several.
- [x] 2.3 Write `src/ui/washroomCluster.js` — one block, every cubicle, every dispenser.
      No school, building or room identifier anywhere in the module.
- [x] 2.4 Mount it in `src/ui/campusTwin.js`, block-scoped. Not a sixth rail.
- [x] 2.5 Show cubicle detail in `src/ui/roomPanel.js` for a washroom, without turning one
      device into six rows.
- [x] 2.6 State the simulation claim on the cluster surface itself, at the 16px prose
      floor, outside any disclosure.
- [x] 2.7 State the sensing basis — door contact plus passive infrared, no camera — where
      a reader asks how a cubicle is sensed.
- [x] 2.8 Suppress every zero: a block with nothing wrong says so in a sentence.
- [x] 2.9 **Not planned, and needed:** the middle column became a two-surface column with
      a mode control. Measured cause — appending the cluster under the plan took the floor
      plan from 399px to 176px. The control also becomes the home for the energy overlay
      in section 3, so section 3 gained its control early.

## 3. Energy overlay (Build Brief §13)

- [x] 3.1 Add the energy bands and their basis sentence to `src/data/energy.js`. Load, not
      money: no tariff, no currency.
- [x] 3.2 Add the band tokens to `src/theme/tokens.css`, both themes. No hex literal
      leaves that file. **Cool hues, not the warm traffic lights** — a circuit at 90 per
      cent of rating is a headroom question, not an alarm, and amber would say otherwise.
- [x] 3.3 Generalise `roomState` in `src/ui/floorPlan.js` to take a mode. A room with no
      circuit-energy sensor resolves to the existing hatch, never to the lowest band.
- [x] 3.4 Add the overlay control in `src/ui/campusTwin.js` — keyboard-operable, active
      mode reported to assistive technology, severity the default. **Landed in section 2**,
      as the same control the washroom cluster needed.
- [x] 3.5 Pair every band with its word, as severity already is. The middle band is worded
      too, where severity leaves NORMAL blank: TYPICAL is a reading, not the absence of one.
- [x] 3.6 State the overlay coverage beneath the plan: how many of this floor's rooms
      carry a circuit-energy sensor.
- [x] 3.7 State on the plan, without interaction, that the values are simulated and are
      not metered consumption.
- [x] 3.8 **Not planned, and needed:** a floor with no metered circuit now names the
      floors that have one. Measured cause — only 3 or 4 rooms per campus carry a
      circuit-energy sensor and 7 of 10 floors have none, so the default floor showed a
      wholly hatched plan that reads as a broken feature rather than an honest one.
      **See the note under section 5: the underlying coverage is a Build Brief question,
      not a code one, and it is still open.**

## 4. Process debt

- [x] 4.1 Archive the changes whose tasks are closed and whose specs are live. **Twelve
      archived**, taking the active list from 16 to 4 and the live spec set from 6 to 22 —
      sixteen capabilities that were the source of truth for shipped behaviour had been
      sitting inside unarchived changes where nothing consulted them.
- [x] 4.2 `szs-uat-deployment` stays open at 42/55. **BLOCKED on Vincent and on the
      host** — the thirteen open boxes are a hostname, a certificate, an account and a
      sign-off, none of which are ours to tick. Ticking them from here would make the
      record false at the moment it most needs to be true.
- [x] 4.3 Two more stay open, both for the same honest reason — **they need a human
      looking at a screen, and I cannot see one**:
      - `szs-typographic-scale` 6.8 — a screenshot of the new type scale.
      - `szs-project-foundation` 7.8 — boot it and look at it on a projector.
- [x] 4.4 **Not planned:** `szs-campus-twin` would not validate, so it could not archive.
      One requirement opened with `MAY ...` and put its `SHALL NOT` on the second line,
      and the validator reads the first body line only. Reordered; the requirement is
      unchanged in substance. **The same trap caught three requirements in this change's
      own specs** — it is a property of the validator worth knowing about.

## 5. Verification

Measured, not asserted. Baseline at start: 12 gates, 303 tests, 196 smoke checks, 230
contrast pairings, `BASELINE UNCHANGED`.

| | before | after |
| --- | --- | --- |
| gates | 12 | 12 |
| tests | 303 | **340** |
| smoke checks | 196 | **227** |
| contrast pairings | 230 | **278** |
| lowest contrast | 3.54:1 | 3.54:1 |
| derived-figure baseline | unchanged | **unchanged** |

- [x] 5.1 `npm run verify` — 12 gates green, **340 tests**, none failing. Ahead of the
      "at or above 303" bar: latency 10, washroom 16, overlay 11.
- [x] 5.2 `qa/topic-contract.mjs` green **with the contract unedited** — 1060 generated
      topics, 960 telemetry, all reached by the wildcard subscription. This is the gate
      that chose the cubicle payload shape, and it never needed touching, which is the
      evidence that decision 2 was right rather than convenient.
- [x] 5.3 `qa/no-wall-clock.mjs` green — still exactly one module reading a clock, with
      the delivery measurement taken in it and passed downward as a number.
- [x] 5.4 `npm run smoke` — **227 checks**, all passing, against the built bundle.
- [x] 5.5 `npm run lint:contrast` — **278 pairings**, up from 230, all at or above AA,
      floor unchanged at 3.54:1. Added: the energy bands, the washroom cluster and the
      delivery hop table, in both themes.
- [x] 5.6 `npm run lint:colours` — no hex literal outside `tokens.css`.
- [x] 5.7 `npm run verify:built` — the bundle carries all seven required provenance
      phrases, including the two new ones.
- [x] 5.8 Baseline: **`BASELINE UNCHANGED — every figure identical`.** It did not start
      that way, and that is the most useful thing in this section. See below.
- [x] 5.9 Walked mechanically: five rails in both themes, all three column modes, **no
      console errors, no sideways scroll, no empty rail, and every rail states its
      provenance.** *The visual half of this task stays open — see below.*
- [x] 5.10 Walked on three campuses with no code change — Ang Mo Kio Secondary (4
      washrooms, 21 cubicles), Gan Eng Seng (4 washrooms, 21 cubicles) and Bartley
      Secondary (1 washroom, 4 cubicles, and the singular phrasing reads correctly).
      DoD 2 for both new surfaces, demonstrated rather than asserted.

### What the baseline check caught

The first cubicle implementation took a gaussian from the campus telemetry stream — and
`rng` is ONE stream per campus, consumed device by device in order. Every device drawn
after a washroom was re-phased, and the estate's figures moved with it:

| figure | was | became |
| --- | --- | --- |
| wasted rooms | 20 | 28 |
| wasted load | 14.5 kW | 20.2 kW |
| total draw | 188.1 kW | 188.8 kW |
| headcount occupied | 498 | 420 |

Nothing was wrong with any reading. The whole sequence had shifted — and it had moved the
savings screen, which is the money screen, by 40 per cent on wasted rooms. **That is a
coupling worth removing rather than re-baselining around:** adding detail to one sensor
type must not be able to move a figure a buyer is shown. The cubicle count is now hashed
from the device address and the reporting window, which varies over time, reproduces
exactly from the seed, and consumes nothing from the stream. The baseline returned to
identical.

### Still open, and honestly so

- **How this LOOKS on a projector.** I can drive the DOM and measure it; I cannot see it.
  Every geometric claim in this change is a measurement — the plan at 363px, the cluster
  at 587px of a 623px column, the status bar not scrolling at 1280 — and none of them is
  a judgement about whether it reads well from the back of a room. Carried forward
  alongside `szs-typographic-scale` 6.8 and `szs-project-foundation` 7.8.
- **Circuit-energy coverage is thin enough to be a product question, not a code one.**
  Three or four rooms per campus carry a circuit sensor and 7 of 10 floors have none, so
  the energy overlay is mostly hatch. The overlay is honest about it and now points at
  the floors that do have coverage, but if the energy view is meant to carry weight in
  the pitch, **the question is how much of phase one is circuit-metered** — and that is
  the Build Brief's answer to give, not this change's.
- **The measured delivery figure has a misreading risk** worth testing on a real reader
  during rehearsal: `< 30 s to screen · 4 ms this hop` could be heard as a claim to
  deliver in four milliseconds. The wording, the hop table and the `BUDGET` / `MEASURED
  HERE` words are the mitigation; whether they work is a question for a person.
