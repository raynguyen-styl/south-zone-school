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

Concrete counts, measured rather than asserted. Fill the right-hand column as each lands.

- [ ] 5.1 `npm run verify` — 12 gates green, test count **at or above 303** (expect
      roughly +25: latency ~6, cluster ~12, overlay ~8).
- [ ] 5.2 `qa/topic-contract.mjs` green **with no change to the contract**. This is the
      gate that chose the cubicle payload shape; if it needs editing, decision 2 is wrong.
- [ ] 5.3 `qa/no-wall-clock.mjs` green — still exactly one module reading a clock.
- [ ] 5.4 `npm run smoke` — **at or above 196 checks**, plus new checks for: both status
      figures present at rest; the cluster showing every cubicle in a block; a stale
      controller not rendering as vacant; the overlay switching and hatching uninstrumented
      rooms; the coverage line present.
- [ ] 5.5 `npm run lint:contrast` — **at or above 230 pairings** with the energy bands
      added in both themes, floor no worse than 3.54:1.
- [ ] 5.6 `npm run lint:colours` — no hex literal outside `tokens.css`.
- [ ] 5.7 `npm run verify:built` — the built bundle still carries every required
      provenance phrase, plus the new cluster and overlay phrases.
- [ ] 5.8 Baseline check: derived figures unchanged at the same seed, except where the
      cubicle payload legitimately adds detail. Any diff is explained, not waved through.
- [ ] 5.9 **Boot it and walk all seven minutes of the demo.** CLAUDE.md rule 6: a green
      build is not a working system. Both themes, at projector width.
- [ ] 5.10 Walk it a second time on a campus other than the scripted one, to demonstrate
      DoD 2 for the two new surfaces rather than assert it.

### Open, and honestly so

- 5.9 and 5.10 need a human at the keyboard. I can drive the DOM and measure it; I cannot
  see the screen. Anything about how this **looks** on a projector stays open until
  somebody looks.
