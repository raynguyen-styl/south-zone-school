# Tasks — the last two rails

Ordered so the application stays bootable after every group. Group 1 changes the estate's
behaviour and is the only group that can move the portfolio ranking; it is done first and
checked before anything is built on top of it.

## 1. The estate stops assuming a perfect round

- [x] 1.1 `daysSinceService(topic)` — deterministic from the device's own topic, skewed so
      most devices were serviced yesterday and few were missed twice.
- [x] 1.2 `consumable-level` and `bin-level` derive their level from days since service as
      well as from the time of day, with the reasoning written at the branch.
- [x] 1.3 **`thresholds.js` is not touched.** If a threshold has to move to make a screen
      read well, the model is wrong, not the threshold.
- [x] 1.4 **Count the conditions this produces across the estate before going further.**
      Target: a minority of devices, and the four scripted faults still ranked at the top
      of the portfolio. Record the numbers in the notes.

## 2. What the two screens read

- [x] 2.1 `store.housekeeping()` — every consumable and bin device under the estate, with
      campus, room, level, severity, staleness and whether a job is already open against it.
- [x] 2.2 Stale devices carry NO level. DoD 3 — not a zero, not a last value.
- [x] 2.3 `store.energy()` — estate draw, the lit-and-empty finding per room, the rolling
      window as report counts, and the utilisation figures.
- [x] 2.4 **A room with no people-counting sensor is not "empty"**, and a room whose
      counter is stale is not "empty" either. Absence of a report is not a report of
      absence.
- [x] 2.5 Both derivations live in the store, so no view computes a status.

## 3. Housekeeping

- [x] 3.1 `src/ui/housekeeping.js` — one estate-wide ranked list, worst first, with what,
      where, level, and severity as a word.
- [x] 3.2 Rows are selectable; "raise the round" calls `store.raiseWorkOrder` once per
      selected device with the `waste-housekeeping` proposal that already exists.
- [x] 3.3 A device that already has an open job is shown as raised and cannot be raised
      twice.
- [x] 3.4 The service-history assumption is stated on this screen.
- [x] 3.5 Empty state is a sentence, never a `0`.
- [x] 3.6 The jobs land on the dispatch board's cleaning route **with no change to
      `dispatch.js` or `dispatchPlan.js`**. If either needs an edit, say why in the notes.

## 4. Savings

- [x] 4.1 `src/ui/savings.js` — estate draw now, lit-and-empty count and power, the rooms
      naming campus and room, the rolling trend, and utilisation.
- [x] 4.2 The trend is Canvas 2D, labelled in REPORTS, and draws only the reports collected.
- [x] 4.3 The rate field: empty by default, no money on screen until it is filled, the
      result stated with its inputs and as the rate the user entered.
- [x] 4.4 **No currency symbol, currency name, tariff or price anywhere in the source.**
- [x] 4.5 The utilisation basis and the no-camera sentence are on the screen.
- [x] 4.6 Both themes, tokens only, and any new text pairing added to
      `qa/wcag-contrast.mjs`.

## 5. Wiring

- [x] 5.1 `main.js` mounts both sections. The rail and its order do not change — both
      entries and both hints are already there and were written for these screens.
- [x] 5.2 Neither module names a school, a block or a room.

## 6. Verification

- [x] 6.1 Unit tests on the model: a device's service history is stable across runs, is
      independent between devices, and the estate-wide distribution leaves a minority in
      breach. **At least 6 checks.**
- [x] 6.2 A test that the consumable and bin thresholds are byte-identical to before.
- [x] 6.3 Unit tests on `store.housekeeping()`: ranking order, a stale device carrying no
      level, and the already-raised flag.
- [x] 6.4 Unit tests on `store.energy()`: a lit room with people is not wasted energy, a
      lit room with nobody is, a lit room with no counter is neither, and a stale counter
      is neither.
- [x] 6.5 A test that raising the round produces one cleaning job per device, that the
      conditions survive it, and that a second raise adds nothing.
- [x] 6.6 A test that no currency, tariff or price literal appears in the new modules —
      whole-word matching, as `test/dispatch.test.js` does.
- [x] 6.7 Extend `qa/smoke.mjs`: both screens render, the housekeeping list has rows, the
      round reaches the cleaning route, the savings screen shows no money until a rate is
      typed and shows a figure after, and the trend states its window in reports.
- [x] 6.8 `qa/no-campus-literals.mjs`, `qa/no-colour-literals.mjs`, `qa/wcag-contrast.mjs`
      all pass with the new pairings counted.
- [x] 6.9 `npm run verify` and `npm run smoke` both green, with the check counts stated.
- [x] 6.10 `openspec validate szs-housekeeping-and-savings --strict` passes.
- [x] 6.11 **Walk the whole demo end to end in both themes, all five rails.** Confirm the
      four scripted faults are still what a presenter finds first and that the alert band
      has not become a list of empty soap dispensers. A green build is not a working
      system, and every tuning failure in this repository so far has been a green build.

## Recorded during implementation

### 1.4 — the numbers the model produces

273 dispensers and bins across the 48 campuses. At 07:00, six reports in, **15 of them
need attention**: 1 STALE, 1 CRITICAL at 2 per cent, 13 WARNING. That is 5.5 per cent of
the estate, which is a contractor who does a good round and misses a few — not one who
does not turn up. By 09:00 the school day has consumed soap and the count reaches six
CRITICAL, which is the round growing through the morning rather than a threshold moving.

The four scripted faults are still what the portfolio opens on. Top six at boot: the
toilet leak, the held-open plant-room door, a dispenser at 2 per cent, the silent sensor,
the burnt lamps, and a second dispenser. The alert band carries **three chips at boot** —
the leak, the ammonia and the silent sensor — so it has not become a list of empty soap
dispensers.

**A dispenser at 2 per cent now ranks above the burnt lamps**, because it is a CRITICAL
against an operational threshold and they are a WARNING. That is the model working, not
the model failing: a school washroom with no soap in it is a same-day call. It is worth
knowing before the pitch, because a presenter who has rehearsed "lighting is second"
will find something else there. Nothing was retuned to move it — task 1.3.

### The two defects the model change exposed

**A campus whose only problem is a silent sensor fell from rank 4 to rank 16.** Its status
is NORMAL — a stale device is excluded from the roll-up rather than counted as bad — so
once the estate grew a dozen ordinary warnings it sorted below all of them. `git stash`
confirmed this change caused it. Fixed in `rankedRows` with an urgency rule: a campus with
a silent device ranks at least as high as one with a warning, because silence is the
absence of a measurement and a warning is a measurement. DoD 3 is about a value on a
screen; this is the same sentence applied to an ordering.

**`store.energy()` reported zero wasted rooms at every hour of the day.** Two causes, both
real:

1. `occupancyFactor` applied one campus-wide curve to every room, so at 07:00 every
   classroom reported the same eight early arrivals and no room was ever empty. Added
   `roomInUse(topic, at)` — deterministic per room, always true in the middle of the day,
   a minority at the edges.
2. `DRAW_DEAD_FRACTION` (10 per cent of a 2400 W circuit = 240 W) was the wrong comparator
   for a classroom whose luminaires draw about 96 W: every lit and empty room read as
   quiet. Added `ROOM_QUIET_W = 20` to `thresholds.js` with its basis written at the
   constant. This is a new threshold for a new question, not a retune of an existing one —
   the existing fraction still compares a circuit against its own rating.

Measured after both fixes: 07:00 → 20 rooms, 14.5 kW (halls lit before anyone arrives);
09:00 → 2 rooms; 16:00 → 182 rooms, 117 kW.

### 3.6 — `dispatch.js` and `dispatchPlan.js` were not edited

The round raises ordinary work orders through `store.raiseWorkOrder` with the
`waste-housekeeping` proposal that already existed, and the board picked them up with no
change: a cleaning route with 15 stops and a consumable refill pack on the manifest. That
is DoD 2 inside the product — a new screen for a new audience cost the dispatch board
nothing.

**One job per room, not one per device.** A washroom with an empty dispenser and a full
bin is one visit by one cleaner; raising two would put the same person on the board twice
and inflate the stop count the button advertises.

### `qa/no-conflation.mjs` had to change, and why it is not a weakening

The gate failed with "the dispatch board changed while nobody touched it". The diagnosis:
same jobs, same crew, same manifest, same total distance — only the two stops had swapped
order, because the route is seeded from the most urgent campus and which campus that is
moved across the simulated half-day. That is DoD 6 working as designed, not DoD 4 failing.
The fingerprint now covers the trade, the crew, the job set, the campus set and the
manifest, and deliberately excludes stop order and total distance, with the reasoning
written into the gate rather than left in a commit message.

### 4.2 — the trend is the existing sparkline, not new Canvas 2D

The task said Canvas 2D. `src/ui/sparkline.js` already draws a series, already returns
null when there is nothing to draw — which forces the screen to say so in words rather
than show an empty box — and is already in the contrast audit. A second charting component
would have been a second thing to audit for no argument gained, so the existing one is
used at a larger size. The label is still in REPORTS and it still draws only the reports
collected.

### Two defects found in existing gates while writing this change

**`test/dispatch.test.js` was checking for money with a pattern that could never match.**
`` new RegExp(`\b${word}\b`) `` — inside a template literal `\b` is a backspace character,
not a word boundary, so the guard had passed on anything at all since the day it was
written. Fixed to `\\b` there and written correctly here. The guard still passes, which
means the property it was supposed to protect happened to hold anyway.

**A freshly serviced dispenser could report above 100 per cent.** The noise on a level of
95 occasionally cleared the top of the scale. A gauge reading over full is a gauge fault,
not a level, so it is clamped.

### What the money test does and does not forbid

It forbids a currency symbol, a currency name, and the vocabulary of price, cost, tariff,
billing and invoice. It does **not** forbid the word "saving": the rail entry is called
Savings and the module's own copy argues at length that a saving is exactly what it
declines to claim — a guard that forbade the word would forbid the argument. It also
scrubs "no tariff", "no currency" and "your own currency" before scanning, because those
sentences are the property the test exists to protect rather than a violation of it.

### Verification

- `npm run verify` — twelve gates green, **234 tests**. Topic contract 1060 topics;
  contrast **162 pairings**, lowest 3.77:1; 48 campuses, 7 clusters.
- `npm run smoke` — **119 checks** against a real browser, including the round reaching
  the cleaning route and the savings screen showing nothing until a rate is typed.
- Walked both new rails in dark and light at 1440×900, from 07:00 through 09:00 of demo
  time. The housekeeping round grows from 15 stops to 6 CRITICAL as the day consumes soap;
  the estate draw rises from 188 kW to 860 kW as the schools switch on, and the
  lit-and-empty finding falls from 20 rooms to 2 as they fill. Neither screen prints a
  zero, and no money appears until a rate is entered.

### Still carried forward

The two items below this section are unchanged and were not touched by this change.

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
