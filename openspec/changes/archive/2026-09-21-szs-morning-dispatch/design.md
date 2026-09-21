# Design — the morning dispatch

## Which DoD criteria this serves, and how it is shown rather than asserted

**DoD 6 — the portfolio's urgency ranking matches a physical walk-through.** The route is
built from the same ranking, and the first stop is the campus at the top of the portfolio.
Two screens derived from one ordering, checkable against each other on stage in five
seconds: open the portfolio, read the top row, open dispatch, read stop one.

**DoD 4 — a work order is not an alarm.** The board carries jobs raised from alarms and jobs
raised from nothing, side by side, behaving identically. A planned filter change has a
trade, parts, a crew and a due time and no reading behind it at all; that is what a work
order is. `qa/no-conflation.mjs` grows a case: the board is built with alarms present and
absent and produces the same jobs.

**DoD 2 — a second campus costs no new code.** Every stop on the route is composed from the
roster and the ledger. Nothing about the plan names a school.

**DoD 5 — severity as a word.** A stop states the worst severity at it as a word, and a job
states its status as a word, exactly as on the campus twin.

## The plan, as a derivation

```
open work orders  ──┐
                    ├─▶  stops = group by (trade, campus)
campus coordinates ─┘         │
                              ├─▶  order = nearest-neighbour from the most urgent stop
                              │
                              ├─▶  manifest = sum parts by SKU, per trade
                              │
                              └─▶  counterfactual = campuses under contract vs stops needed
```

`src/state/dispatchPlan.js` is a pure function of `(workOrders, rankedCampuses, now)`. It is
not a view and it holds no state; the store calls it and the view draws what comes back.
Everything it needs about geography arrives as campus records that already carry real
coordinates.

### Ordering

Nearest-neighbour from the most urgent stop. It is O(n²) on a handful of stops, it is
deterministic, and it is explicable in one sentence to somebody who dispatches vans for a
living — which matters more here than optimality, because the screen has to survive being
questioned.

**The seed stop is the highest-ranked campus with work of that trade**, taken from
`store.ranked()` so the route and the portfolio cannot disagree about what "most urgent"
means.

### Alternatives rejected

**A real routing service.** The correct answer for the delivered system and impossible here:
there is no backend, and `qa/smoke.mjs` fails the build if the page makes a network request.
Straight-line order, labelled, is the honest version of the same idea.

**Inventing a depot.** Every address on these screens is real. A made-up depot on Alexandra
Road would be the one fabricated location among forty-eight true ones, and starting from the
worst fault in the zone is better dispatch policy anyway.

**One route for all trades.** Cheaper to build and wrong in a way the buyer would spot
immediately: a plumber does not carry LED tubes. Trades are vans.

**Optimal routing — 2-opt or held-karp.** Better numbers, unexplainable on stage, and it
would invite a question about drive times that this build cannot answer honestly.

**Deriving the counterfactual from an invented labour rate.** The screen shows stop counts
and a stated minutes-per-walk assumption, and no money at all. We are not the ones who would
price their crews, and a wrong rate on screen is worse than no rate.

## Planned work

`src/data/plannedWork.js` generates preventive-maintenance jobs deterministically from the
run seed, using its own RNG stream — the same discipline as the floor plan, so adding it
cannot perturb the telemetry a rehearsal reproduces.

It picks real rooms from each campus's registry, so a planned job opens the campus twin at a
room that exists and contains the devices the job is about. It carries `raisedFrom: null`
and a `planned` flag, and the board labels it.

**It is raised through the same `raise` the button calls.** A second creation path that only
the demonstration uses is a path that can diverge from the one being sold.

## The counterfactual

```
48 campuses under this contract
 4 stops needed this morning
──
44 searches not made
```

with, immediately beneath it and in the same visual weight:

> At a stated 25 minutes per campus, that is about 18 hours of crew time this morning. The
> 25 minutes is an assumption for this demonstration, not a measurement — replace it with
> your own figure and the arithmetic holds. **This does not remove a contractual inspection
> round; it removes the search.**

The assumption lives in `src/data/dispatch.js` beside the other schedule figures, not inside
a view, and the sentence stating it is rendered from the data rather than typed into markup.

## Where it appears on screen

The `dispatch` rail section, which has been a placeholder since the shell landed.

```
┌─ counterfactual ─────────────┐  ┌─ the zone, with the route drawn ─┐
│ 48 campuses · 4 stops        │  │                                  │
│ assumptions, stated          │  │   (campusMap, plus a route layer)│
├─ routes, by trade ───────────┤  │                                  │
│ ① Gan Eng Seng  2 jobs  —    │  │                                  │
│ ② Radin Mas     1 job  1.9km │  └──────────────────────────────────┘
│ ③ Ang Mo Kio    1 job  9.4km │  ┌─ parts manifest, by trade ───────┐
│                              │  │ 3 × LED tube T8 18 W             │
└──────────────────────────────┘  └──────────────────────────────────┘
```

`campusMap.js` gains a route layer and a `showRoute(campusIds)` method. Markers are built
once and the route is a separate group drawn beneath them, so showing a route is an append
rather than a rebuild and a tick never moves a stop under the reader.

## What is stubbed, for later

- **No road network.** Stated on screen.
- **`conditionsFrom` still returns early for discrete types**, carried forward from
  `szs-campus-twin` and `szs-alarms-and-work-orders`. `door-contact` raises no condition, so
  no alarm-driven job of that kind can reach the board. The proposal table has an entry
  waiting.
- **No storage.** Both ledgers, and therefore the board, live for the length of the page.
