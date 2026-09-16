# Tasks — the last two rails

Ordered so the application stays bootable after every group. Group 1 changes the estate's
behaviour and is the only group that can move the portfolio ranking; it is done first and
checked before anything is built on top of it.

## 1. The estate stops assuming a perfect round

- [ ] 1.1 `daysSinceService(topic)` — deterministic from the device's own topic, skewed so
      most devices were serviced yesterday and few were missed twice.
- [ ] 1.2 `consumable-level` and `bin-level` derive their level from days since service as
      well as from the time of day, with the reasoning written at the branch.
- [ ] 1.3 **`thresholds.js` is not touched.** If a threshold has to move to make a screen
      read well, the model is wrong, not the threshold.
- [ ] 1.4 **Count the conditions this produces across the estate before going further.**
      Target: a minority of devices, and the four scripted faults still ranked at the top
      of the portfolio. Record the numbers in the notes.

## 2. What the two screens read

- [ ] 2.1 `store.housekeeping()` — every consumable and bin device under the estate, with
      campus, room, level, severity, staleness and whether a job is already open against it.
- [ ] 2.2 Stale devices carry NO level. DoD 3 — not a zero, not a last value.
- [ ] 2.3 `store.energy()` — estate draw, the lit-and-empty finding per room, the rolling
      window as report counts, and the utilisation figures.
- [ ] 2.4 **A room with no people-counting sensor is not "empty"**, and a room whose
      counter is stale is not "empty" either. Absence of a report is not a report of
      absence.
- [ ] 2.5 Both derivations live in the store, so no view computes a status.

## 3. Housekeeping

- [ ] 3.1 `src/ui/housekeeping.js` — one estate-wide ranked list, worst first, with what,
      where, level, and severity as a word.
- [ ] 3.2 Rows are selectable; "raise the round" calls `store.raiseWorkOrder` once per
      selected device with the `waste-housekeeping` proposal that already exists.
- [ ] 3.3 A device that already has an open job is shown as raised and cannot be raised
      twice.
- [ ] 3.4 The service-history assumption is stated on this screen.
- [ ] 3.5 Empty state is a sentence, never a `0`.
- [ ] 3.6 The jobs land on the dispatch board's cleaning route **with no change to
      `dispatch.js` or `dispatchPlan.js`**. If either needs an edit, say why in the notes.

## 4. Savings

- [ ] 4.1 `src/ui/savings.js` — estate draw now, lit-and-empty count and power, the rooms
      naming campus and room, the rolling trend, and utilisation.
- [ ] 4.2 The trend is Canvas 2D, labelled in REPORTS, and draws only the reports collected.
- [ ] 4.3 The rate field: empty by default, no money on screen until it is filled, the
      result stated with its inputs and as the rate the user entered.
- [ ] 4.4 **No currency symbol, currency name, tariff or price anywhere in the source.**
- [ ] 4.5 The utilisation basis and the no-camera sentence are on the screen.
- [ ] 4.6 Both themes, tokens only, and any new text pairing added to
      `qa/wcag-contrast.mjs`.

## 5. Wiring

- [ ] 5.1 `main.js` mounts both sections. The rail and its order do not change — both
      entries and both hints are already there and were written for these screens.
- [ ] 5.2 Neither module names a school, a block or a room.

## 6. Verification

- [ ] 6.1 Unit tests on the model: a device's service history is stable across runs, is
      independent between devices, and the estate-wide distribution leaves a minority in
      breach. **At least 6 checks.**
- [ ] 6.2 A test that the consumable and bin thresholds are byte-identical to before.
- [ ] 6.3 Unit tests on `store.housekeeping()`: ranking order, a stale device carrying no
      level, and the already-raised flag.
- [ ] 6.4 Unit tests on `store.energy()`: a lit room with people is not wasted energy, a
      lit room with nobody is, a lit room with no counter is neither, and a stale counter
      is neither.
- [ ] 6.5 A test that raising the round produces one cleaning job per device, that the
      conditions survive it, and that a second raise adds nothing.
- [ ] 6.6 A test that no currency, tariff or price literal appears in the new modules —
      whole-word matching, as `test/dispatch.test.js` does.
- [ ] 6.7 Extend `qa/smoke.mjs`: both screens render, the housekeeping list has rows, the
      round reaches the cleaning route, the savings screen shows no money until a rate is
      typed and shows a figure after, and the trend states its window in reports.
- [ ] 6.8 `qa/no-campus-literals.mjs`, `qa/no-colour-literals.mjs`, `qa/wcag-contrast.mjs`
      all pass with the new pairings counted.
- [ ] 6.9 `npm run verify` and `npm run smoke` both green, with the check counts stated.
- [ ] 6.10 `openspec validate szs-housekeeping-and-savings --strict` passes.
- [ ] 6.11 **Walk the whole demo end to end in both themes, all five rails.** Confirm the
      four scripted faults are still what a presenter finds first and that the alert band
      has not become a list of empty soap dispensers. A green build is not a working
      system, and every tuning failure in this repository so far has been a green build.

## Carried forward, still not dropped

- **After-hours door monitoring** is still blocked on the buyer's school calendar — term
  dates, public holidays, CCA evenings, the caretaker on site at 06:00. Worth raising with
  Vincent at CP1 as a question rather than shipping a guess.
- **`asset-health` is reachable but never populated on the rehearsal seed.** Unlike
  `waste-housekeeping`, which this change fixes, the vibration model never takes a bearing
  past 4.5 mm/s inside the demo window. There is no screen that needs it yet, so it stays
  recorded rather than fixed.

## Not in this change

A tariff, a price or a currency. Historical trends or a time-series store. Carbon or Green
Mark scoring. Waste weight or recycling rates. Cleaning staff, rosters or productivity.
Retuning any threshold. Each is named in `proposal.md` with why.
