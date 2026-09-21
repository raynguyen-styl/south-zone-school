# Tasks — the morning dispatch

Ordered so the application stays bootable after every group. Depends on
`szs-alarms-and-work-orders` for the work order ledger and on `szs-portfolio-view` for the
ranking and the map. Both are complete.

## 1. Geography, in one place

- [x] 1.1 `src/data/geo.js` — `metresBetween` and the degree constants move out of
      `src/ui/projection.js`. Distance between two campuses is geodesy, not projection, and
      a derivation under `src/state/` must not have to import from `src/ui/` to get it.
- [x] 1.2 `projection.js` imports them rather than declaring them, so there is still one
      set of constants and the axis scaling cannot drift from the distance arithmetic again.
- [x] 1.3 `test/portfolio.test.js` imports from the new home. No behaviour changes.

## 2. Planned work

- [x] 2.1 `src/data/plannedWork.js` — preventive maintenance generated from the run seed on
      **its own RNG stream**, so adding it cannot perturb the telemetry a rehearsal
      reproduces.
- [x] 2.2 Jobs land in rooms that exist, chosen from each campus's registry, so a planned
      job opens the twin at a real room with the devices the job is about.
- [x] 2.3 Each carries `raisedFrom: null` and a `planned` flag. **A work order needs no
      alarm to exist** — DoD 4, stated by the data rather than by a comment.
- [x] 2.4 Raised through the same `raise` the interface calls. No second creation path.
- [x] 2.5 Enough of it, across enough campuses and at least two trades, that the board is a
      board rather than one line.

## 3. The plan

- [x] 3.1 `src/state/dispatchPlan.js` — a pure function of open jobs, the ranked campuses
      and `now`. Holds no state, reads no clock, imports nothing from `src/ui/`.
- [x] 3.2 Jobs group into stops by `(trade, campus)`; stops group into one route per trade.
- [x] 3.3 Nearest-neighbour ordering, seeded from the **highest-ranked campus with work of
      that trade** — read from the same ranking the portfolio uses, so the two screens
      cannot disagree about what urgent means. DoD 6.
- [x] 3.4 Each stop after the first carries its straight-line distance from the previous;
      the route carries a total.
- [x] 3.5 A parts manifest per route, summed by part number. **No price, anywhere.**
- [x] 3.6 The counterfactual: campuses under contract, stops required, and the stated
      minutes-per-campus assumption carried from `src/data/dispatch.js`.
- [x] 3.7 `store.dispatchPlan(now)` exposes it.

## 4. The interface

- [x] 4.1 `src/ui/dispatch.js` — the board: the counterfactual, the routes, the manifests,
      and the zone map with the route drawn.
- [x] 4.2 `campusMap.js` gains a route layer beneath the markers and `showRoute(campusIds)`.
      Markers stay built-once; showing a route appends rather than rebuilds.
- [x] 4.3 Numbered stop badges on the map that match the numbers in the list.
- [x] 4.4 **The screen states that the order is straight-line and not a road route**, from
      the data rather than from markup.
- [x] 4.5 The counterfactual states its assumption beside the number, and states that a
      contractual inspection round is not removed.
- [x] 4.6 A planned job is labelled as planned; an alarm-driven one says what it came from.
- [x] 4.7 A job on the board opens the campus twin at its room.
- [x] 4.8 An empty board says there is no outstanding work. No zeroes printed.
- [x] 4.9 Trade routes are switchable, and the map follows the selected one.
- [x] 4.10 Styles from tokens only; every status and severity stated as a word.

## 5. Wiring

- [x] 5.1 `main.js` mounts the dispatch section in place of its placeholder.
- [x] 5.2 The planned work is raised during the pre-roll, before the first screen.
- [x] 5.3 `r` re-firing the scenarios does not duplicate the planned work.
- [x] 5.4 The section updates on the tick without moving the selected trade.

## 6. Verification

- [x] 6.1 Unit tests for the plan: grouping, one route per trade, nearest-neighbour order,
      the first stop matching the portfolio's ranking, distances, manifest aggregation, the
      empty case.
- [x] 6.2 Unit tests that planned work is deterministic under a seed and lands in real rooms.
- [x] 6.3 A test that the plan contains at least one job with no alarm behind it. DoD 4.
- [x] 6.4 A test that no price, cost or rate appears anywhere in the plan.
- [x] 6.5 Extend `qa/no-conflation.mjs`: the board builds identically with alarms present and
      absent, because a job does not need one.
- [x] 6.6 Extend `qa/smoke.mjs`: the dispatch section renders routes, stops numbered to match
      the map, a manifest, the straight-line disclosure, the assumption beside the
      counterfactual, and a job that navigates to its room.
- [x] 6.7 `qa/no-campus-literals.mjs`, `qa/no-colour-literals.mjs`, `qa/no-wall-clock.mjs`,
      `qa/no-camera-types.mjs`, `qa/wcag-contrast.mjs` still pass, with the new surfaces
      added to the contrast audit.
- [x] 6.8 `npm run verify` and `npm run smoke` both green, with the check counts stated.
- [x] 6.9 `openspec validate --strict` passes for this change.
- [x] 6.10 **Walk the whole seven-minute demo end to end, in both themes.** Portfolio →
      alert → campus → room → reading → acknowledge → raise → dispatch board. A green build
      is not a working system.

---

## Recorded during implementation

- **`store.ranked()` was a method calling itself through `this`.** `dispatchPlan` needed
  the same ordering, and `const { dispatchPlan } = store` in a view would have handed back
  a function that threw. The ranking is now a closure, `rankedRows()`, that both the
  method and the plan call. `test/dispatch.test.js` destructures the store on purpose.

- **A scheduled job's due time read as an hour in the past.** `duePhrase` printed a clock
  face only, and a scheduled round has a forty-eight hour target — so a job raised at
  06:00 showed "due 06:00" at 07:00 and was not flagged overdue, which looks like a defect
  rather than like two days of runway. It now states the day as well: "due Fri 06:00",
  "tomorrow 06:00", or the bare clock when it is today. Found by walking the board, not by
  any gate.

- **An open proposal form was wiped by the repaint interval.** `main.js` redraws every
  second for the clock, the room panel rebuilds its condition rows from the store, and the
  half-finished form went with them — so a presenter who pressed *Raise work order* and
  then started explaining the proposal watched it vanish mid-sentence. The panel now holds
  the pending condition id and re-opens the form after a rebuild. This is the second
  defect of this exact shape (the alert band was the first) and neither was visible in any
  count on screen. `qa/smoke.mjs` now waits 2.5 seconds and asserts the form is still
  there. **Pre-existing, from `szs-alarms-and-work-orders`, fixed here because the board
  depends on the spine that it broke.**

- **The stop badges were drawn at eleven user units and were legible on a laptop only.**
  Enlarged to thirteen, the same radius as a critical marker, after looking at them at
  projector scale.

- **`qa/smoke.mjs`'s focus-ring check was tabbing a fixed twelve times** to find the rail
  from wherever the walk had left the focus. Adding the dispatch board to the walk pushed
  the starting point deeper into the campus twin and it silently stopped reaching. Now
  sixty, which is past the whole document.

- **The money check in `test/dispatch.test.js` had to move to whole words.** "End of rated
  life" is how a lighting round is actually written up, and a substring match on "rate"
  failed on it.

- **Counts at the end of this change:** `npm run verify` — 183 unit tests plus eleven
  gates, all green; `wcag-contrast` 136 pairings; `no-conflation` now also builds a board
  on an alarm-free estate and asserts a half-day of new alarms does not move it.
  `npm run smoke` — 83 checks against a real browser. Walked end to end in both themes:
  portfolio -> alert chip -> campus -> room -> reading -> acknowledge -> raise -> the new
  job appearing as stop 1 of the plumbing route at the campus the portfolio ranks first.

---

## Carried forward, still not dropped

- **`conditionsFrom` returns early for discrete types.** `door-contact` and
  `cubicle-occupancy` raise no condition, so the `security-access` domain still has nothing
  to show and no alarm-driven job of that kind can reach the board. Carried from
  `szs-campus-twin` and `szs-alarms-and-work-orders`.
- **Housekeeping and Savings are still placeholders.** Both were named as the first things
  to cut if runway ran short, and the runway is now four days.

## Not in this change

Road routing, drive times, traffic, depots, vehicles, technician rosters, shift patterns,
capacity or skills matching, cost, price, billing, printing, export, notifications and SLA
escalation. Each is named in `proposal.md` with why.
