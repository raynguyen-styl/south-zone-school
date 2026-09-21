# Design — two audiences, one platform

## Which DoD criteria this serves

**Criterion 5 — WCAG AA and severity as a word — on two new surfaces.** Both screens rank
by a continuous quantity, which is exactly where a designer reaches for a colour gradient
and stops writing words. Every row on both screens carries its severity as a word and its
number as a figure.

**Criterion 4 — a work order is not an alarm — argued from a new angle.** A bin at 92 %
raises a condition. The cleaning round raised from it is a work order. The Housekeeping
screen shows both and never merges the counts, and the round it raises goes through the
same `store.raiseWorkOrder` an operator's button uses.

**Criterion 2 — zero new code for a campus — preserved.** Neither screen may name a
school, a block or a room. Both iterate the estate.

**Criterion 1 — latency — indirectly.** The waste finding on the Savings screen is computed
from the current tick, not from a stored aggregate, so it moves within one interval like
everything else.

## The two screens

```
  HOUSEKEEPING — Cleaning Contractor        SAVINGS — Estates Leadership
  ┌────────────────────────────────┐        ┌────────────────────────────────┐
  │ ▸ needs attention now          │        │ estate draw now      ███ kW    │
  │   dispensers   N   bins   M    │        │ lit and empty        ███ kW    │
  ├────────────────────────────────┤        │ rooms lit, nobody in    N      │
  │ rank │ what  │ where  │ level  │        ├────────────────────────────────┤
  │  1   │ soap  │ campus │  6 %   │        │ rolling estate draw            │
  │  2   │ bin   │ campus │ 94 %   │        │ ▁▂▃▅▆▅▃▂▁▂▃▅  (24 reports)     │
  │ ...  │       │        │        │        ├────────────────────────────────┤
  ├────────────────────────────────┤        │ utilisation: booked vs used    │
  │ [ raise the round ]  → cleaning│        ├────────────────────────────────┤
  │   route on the dispatch board  │        │ your rate per kWh [        ]   │
  └────────────────────────────────┘        │ (nothing shown until typed)    │
                                            └────────────────────────────────┘
```

## The decisions

### The reading model gets a service history, and the thresholds do not move

`consumable-level` currently computes `95 − through_day × 70`, and `bin-level` computes
`10 + through_day × 70`. At the demo's 07:00 start, `through_day` is zero: **every
dispenser in the zone is full and every bin is empty.** The model asserts that a fixed
overnight round reaches all 48 campuses and never misses one — which is the practice the
platform is sold to replace, asserted as a fact of the world.

Each device now carries `daysSinceService`, derived from a hash of its own topic so it is
stable for a device, independent between devices, and unchanged by adding a campus. The
distribution is skewed: most were serviced yesterday, some the day before, a few not for
three days.

**The skew is a modelling choice and it is stated as one.** A uniform draw would put a
quarter of every dispenser in the zone below its alarm level, produce something like thirty
critical conditions across the estate, and bury the four scripted faults the meeting is
about. That failure has happened twice already in this repository — the CO₂ rise at full
occupancy and the instantaneous-versus-mean water flow — and the comments left behind by
both say the same thing: **a model tuned so that everything breaches is not a demonstration
of anything.**

What does **not** change is `thresholds.js`. 25 % and 10 % for a dispenser, 75 % and 90 %
for a bin, each with its stated operational reasoning. Retuning a threshold so a screen
looks better would be exactly the move the whole `basis` field exists to prevent.

**Alternatives rejected.** (a) Starting the demo later in the day so bins fill naturally —
the demo opens at 07:00 because the morning walk happens before school, which is the entire
premise; moving the clock to suit a screen is the tail wagging the dog. (b) A scripted
fifth scenario putting one bin at 95 % — it would populate the screen and prove nothing,
because one scripted bin is not a routing problem. The argument for Housekeeping is that
*six of ninety dispensers* need attention and the crew should visit those six.

### Housekeeping ranks devices, not campuses

The portfolio ranks campuses because an estates manager thinks in sites. A cleaning
supervisor thinks in **rounds**: a flat list of the things that need doing, worst first,
with the address beside each. So Housekeeping is one estate-wide list of devices, grouped
for the round by campus only when the round is raised.

**Alternatives rejected.** Reusing the portfolio's campus ranking with a housekeeping
filter. It answers the wrong question — "which school is worst for bins" is not something
anybody does anything about — and it would hide a single empty dispenser at an otherwise
healthy campus, which is precisely the thing the current walk round misses.

### The round is raised through the ordinary work order path

"Raise the round" loops the selected rows and calls the same `store.raiseWorkOrder` that
the room panel's button calls, with the `waste-housekeeping` proposal that `dispatch.js`
already carries — cleaning trade, same day, a consumable refill pack. No new entity, no
batch type, no bulk status.

The result is that the jobs appear on the dispatch board's **cleaning** route, which was
built before this screen existed and needs no change to receive them. That is the same
argument `szs-security-access` made and it is worth making twice.

**Alternatives rejected.** A "round" object holding many stops. It would be a third entity
beside the alarm and the work order, and the one thing DoD 4 asks is that entities here
stay distinct and few.

### Savings shows waste, not a saving

The screen's honest headline is not "you saved X". It is **"this much is being drawn by
circuits in rooms with nobody in them, right now"** — a fact the platform can produce and
the buyer can act on, computed by intersecting two domains the estate already reports:
`circuit-energy` / `light-presence` watts and `people-count` headcount, in the same room,
on the same tick.

That intersection is the argument for the taxonomy being grouped by decision rather than by
wiring. Neither sensor alone says anything interesting; together they name a fitting to
switch off.

**Alternatives rejected.** (a) A monthly energy figure with a percentage improvement —
requires history this build does not have, so it would be fabricated. (b) A carbon or Green
Mark figure — a real certification scheme, and a prototype printing a score is making a
claim it has not earned.

### The tariff is an input, and the field is empty

A presales savings figure computed from an assumed tariff is the single most challengeable
number on any FM pitch. It invites a five-minute argument about the rate, in which nobody
is talking about the platform.

So the rate is a field. Empty by default, no money on screen, and the zero-suppression rule
means nothing is printed rather than a `0` shown. Type a rate and the arithmetic appears
beside its inputs, stated as *at the rate you entered*. **No currency symbol and no currency
name appears anywhere in the code**, because we do not know what the buyer contracts in and
guessing adds nothing.

**Alternatives rejected.** Shipping the current regulated tariff. It is public, it is real,
and it changes quarterly — a figure that is right today and stale at the pitch, presented
as if we had checked.

### The rolling window is drawn as what it is

The estate-draw trend comes from the engine's 24-report window, which is all the history
that exists. It is labelled with its own length in reports, not in minutes, for the same
reason staleness is counted in reports: the demo clock moves and a minutes label would be
wrong at any other speed.

**Alternatives rejected.** Projecting a 24-hour profile by evaluating the reading model
forward. It is deterministic and it would look impressive, and it would be a chart of a
model rather than of the estate — indistinguishable on screen from real history, which is
what makes it the wrong thing to draw.

## What is simulated or stubbed after this change

- **Every reading**, as everywhere. Both screens carry their own provenance line.
- **The service-history distribution** — an assumption about how often a round currently
  reaches a dispenser, stated on the Housekeeping screen beside the figures it produces.
- **Utilisation** is measured against a room's `capacity`, which is a generated occupant
  figure, not a timetable. The screen says the delivered system compares against the
  school's timetable; this build compares against rated capacity.
- **No tariff, no carbon factor, no historical baseline.** All absent rather than stubbed.

## The risk this change carries

More conditions across the estate means more chips in the alert band and a portfolio
ranking that may reorder. The scripted faults must still be the first things a presenter
finds, and the four host campuses must still rank at the top. **This has to be checked by
walking the demo after the model changes, not inferred from the tests passing** — the
tuning failures listed above were all green builds.
