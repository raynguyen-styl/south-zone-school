# Design — the brief's own words, restored

## The shape of the problem

Three capabilities that look unrelated share one property: each replaces an **assertion**
with **evidence**.

```
        WHAT WE SAY TODAY                 WHAT THE BRIEF ASKED FOR
  ┌────────────────────────────┐   ┌────────────────────────────────┐
  │ "the reading is 188 kW"    │──▶│ "and here is the trace that    │
  │                            │   │  got it there"        (replay) │
  ├────────────────────────────┤   ├────────────────────────────────┤
  │ "the estate wastes 14.5 kW"│──▶│ "and here is what YOUR school  │
  │                            │   │  wastes"        (per-campus)   │
  ├────────────────────────────┤   ├────────────────────────────────┤
  │ "20 rooms lit with nobody  │──▶│ "and the timetable says those  │
  │  in them"                  │   │  rooms were booked" (timetable)│
  └────────────────────────────┘   └────────────────────────────────┘
```

That is also the order of commercial value, and it is the order the tasks are grouped in.

---

## Capability 1 — trace replay

### What is replayable, and what is not

This is the only decision in the change with a wrong answer that looks right.

```
  THE ESTATE AT TIME T
  ═══════════════════════════════════════════════════════════

  ┌─────────────────────┐   ┌──────────────────────────────┐
  │  DEVICE READINGS    │   │  CONDITIONS (alarms)         │
  │                     │   │                              │
  │  state.history[]    │   │  sustain / debounce state    │
  │  24 per device      │   │  accumulated across ticks    │
  │  already in memory  │   │  NOT stored per tick         │
  │                     │   │                              │
  │  stateOf() is PURE  │   │  cannot be re-derived from   │
  │  → derivable at any │   │  a single historical reading │
  │    index, honestly  │   │                              │
  └─────────────────────┘   └──────────────────────────────┘
          REPLAYABLE                  NOT REPLAYABLE
```

A condition is not a function of one reading. `conditionsFrom()` is pure, but whether a
reading has *sustained* long enough to become a condition depends on the ticks before it,
and that accumulation is held once, at the live instant. Re-deriving an alarm list at
scrub position 11 would produce a list that is plausible, on screen, beside real numbers —
and that never actually existed.

So the boundary is drawn where the data is, not where the demo would flatter us:

- **The traces replay.** Device values, sparklines, and the floor-plan tint, because
  `stateOf(device, reading)` takes a reading and nothing else.
- **The alert band does not.** It stays at the live instant, dimmed, labelled.
- **Work orders do not.** They are session state with their own timestamps.

Nothing is reconstructed. Anything that cannot be replayed honestly says it is not being
replayed.

### Alternatives rejected

**Re-run the engine from t0 for a true time machine.** The simulation is deterministic
given a seed, so this is genuinely possible: 144 ticks × 48 campuses × ~70 devices. It is
rejected for three reasons, in increasing order of weight. It costs seconds on a shared
laptop. It destroys the live state the presenter is standing in front of. And it would
still not restore the alarm set truthfully unless the whole alarm engine were re-run and
re-accumulated — at which point the demo has forked into two estates and the presenter is
one keystroke from showing the wrong one.

**Snapshot the whole view model on every tick.** A ring buffer of derived state per tick.
Rejected: it duplicates `state.history`, which already holds the source data, and its cost
grows with every campus onboarded on stage — including the one the buyer names.

**Put the scrubber in the status bar, globally.** Rejected: a global control implies the
whole application is rewound, including work orders and alarms, which is precisely the
claim the previous section refuses to make. The brief also places Replay inside the school
twin (§13), and a portfolio of 48 campuses has no single trace to scrub.

### The honesty line, and what it buys

§15 says replay is free *because every event lands in ClickHouse*. That is true of the
delivered system and false of this build, which holds twenty-four reports in memory.

The scrubber therefore carries a sentence naming both:

> Replaying the last N reports held in this browser. The delivered system replays any day
> at any school from ClickHouse; this build makes no network request.

This does double duty. It keeps the claim honest, and it is the first place in the product
where a **reused Atlantic component is named on screen** — which is the standing question
from Build Brief §7 (*"four Atlantic components are reused as-is"*) that a technical
evaluator will otherwise ask out loud.

### Where the control lives

Campus twin, beneath the floor plan, where the thing being scrubbed is visible. Keyboard
reachable; left and right arrows step one report. The live position is the rightmost, and
returning to it is one key, because a presenter who cannot get back to live has lost the
demo.

---

## Capability 2 — per-campus savings

### The smallest change that makes §19's third sentence true

`store.energy()` already opens a per-campus loop and already builds `byRoom` per campus. It
accumulates into estate-wide totals and throws the campus boundary away at the end. The
change is to keep it.

```
  store.energy()

    for each campus                    ┌──────────────────────┐
      for each device      ────────▶   │ drawW  wastedW       │  estate (today)
        accumulate                     │ wasted[]  window[]   │
                                       │ utilisation          │
      ── the boundary that ──          └──────────────────────┘
         already exists here                      +
                                       ┌──────────────────────┐
                                       │ byCampus[]           │  NEW
                                       │   campusId, name     │
                                       │   drawW, wastedW     │
                                       │   rooms              │
                                       └──────────────────────┘
```

### "The range, not the average of one"

§18's closing habit is a warning against exactly the figure this screen prints today. The
screen gains, beside the estate total, the spread across campuses — the highest, the
lowest, and how many campuses are in the figure at all.

That sentence is also the answer to the question it invites. An estates director who asks
*"is that typical?"* gets a range rather than a reassurance.

### Selection drives the arithmetic

The rate field is the screen's strongest moment precisely because the product refuses to
name a currency until the buyer does. Selecting a campus must carry through to it, or the
selection is decoration:

> *Gan Eng Seng School — 2.1 kW over 12 hours is 25 kWh, which at the rate you entered
> (0.28 per kWh) is 7 a day, in your own currency.*

That sentence, with a school's name in it, is §19's third statement said out loud.

### Zero is suppressed, not printed

A campus wasting nothing does not appear in the breakdown with a `0`. It is absent, and the
empty state says why — CLAUDE.md, and the same rule the housekeeping screen already
follows.

### Alternatives rejected

**A sixth rail for per-school savings.** Rejected: the brief names five views, the app has
five, and a rail added four days before a pitch is a rail nobody has rehearsed.

**Rank campuses by wasted kW on the portfolio.** Tempting — §15 specifies the portfolio as
*"every school ranked by open work orders and today's energy trend"*, which this build does
not do. Rejected for this change: the portfolio's ranking is DoD 6, the one figure the
brief says an estates manager checks by hand against a physical walk-through, and
introducing a second ordering axis four days out risks the criterion the whole demo rests
on. Recorded here as understood, not as done.

---

## Capability 3 — timetable utilisation

### The extraction comes first, and changes nothing

```
  BEFORE                                AFTER

  src/sim/engine.js                     src/data/timetable.js
  ┌──────────────────────────┐          ┌──────────────────────────┐
  │ function roomInUse(t,at) │          │ function roomBooked(t,at)│
  │   if (h >= 8 && h < 15)  │  ──────▶ │   ...IDENTICAL LOGIC...  │
  │     return true          │  move    │                          │
  │   ...                    │  only    │ + PROVENANCE             │
  └──────────────────────────┘          │ + the four-case table    │
                                        └──────────────────────────┘
       a timetable hiding                   a timetable declared
       inside a reading model                as data, with its basis
```

**Step one is a pure move with byte-identical behaviour.** The verification is not a unit
test; it is the demo's own figures. Before and after, at `seed=7`, 07:00, paused:

| | must be unchanged |
|---|---|
| Portfolio tally | `3 critical · 12 warning · 33 within thresholds · 1 not reporting` |
| Estate draw | `188.1 kW` |
| Wasted | `14.5 kW`, 20 rooms |
| Housekeeping | 15 stops |
| Dispatch | 6 campuses, `17.5 h saved` |

If any figure moves, the extraction was not an extraction. This matters more than usual:
the run-of-show handed to the presenter quotes every one of those numbers.

### Why room *kind* and not room

A hand-written timetable for 48 campuses × ~100 rooms is not data; it is several thousand
lines of invention that no reviewer could check and that would need re-inventing for the
campus the buyer names on stage. Room kind is the granularity the registry already works
at (`roomKind()`), it survives onboarding a new campus for free, and it is honest about
what it is: a representative shape, not a school's real schedule.

### The four cases, and which one is the product

```
                 │   BOOKED              │   NOT BOOKED
  ───────────────┼───────────────────────┼──────────────────────
   OCCUPIED      │   as timetabled       │   unbooked use
                 │   (nothing to say)    │   (worth knowing)
  ───────────────┼───────────────────────┼──────────────────────
   EMPTY         │   BOOKED AND EMPTY    │   as timetabled
                 │   ← the whole energy  │   (nothing to say)
                 │     argument lives    │
                 │     in this cell      │
```

`engine.js:217` already states the insight in a comment, and it has never reached a screen:

> *"THE SCHEDULE LIGHTS THE ROOM; THE TIMETABLE FILLS IT, AND THE TWO DISAGREE. That
> disagreement is the entire energy argument."*

Today the savings screen finds rooms drawing power with a headcount of zero. It cannot say
whether those rooms were *supposed* to be occupied. With a declared timetable it can, and
"twenty rooms lit with nobody in them" becomes "eleven of those twenty were timetabled for
a class" — which is a different and much sharper sentence.

### It raises nothing

A booked room standing empty is a class at assembly, a wet-weather programme, a teacher
who took the lesson outside. It is an observation, not a fault.

Raising it as a condition would put a warning on most classrooms in the estate from 08:00
and bury the four scripted faults under a hundred rows nobody can act on — the failure
`engine.js:100` already documents for CO₂ and deliberately models around. The comparison
therefore appears in the occupancy domain and in savings, and never in the alert band.

### Provenance

Stated in the module, in the pattern `dispatch.js:4` already set for the parts catalogue:

> A representative school day written for this demonstration. It is not the buyer's
> timetable and not any school's, and the platform reads a real timetable from the school's
> own system rather than holding one.

The buyer's actual calendar — term dates, public holidays, CCA evenings, the caretaker on
site at 06:00 — remains an open question for Vincent rather than something to guess at.
This change does not close that question and does not pretend to.

### Alternatives rejected

**Model a real MOE timetable.** We do not have one. A fabricated schedule that looks
official is worse than a labelled representative one, and would sit beside the WSH ammonia
citation that is genuinely sourced, devaluing it.

**Change `roomInUse` to something more realistic while moving it.** Rejected outright, and
this is the single most important line in this document. Improving the model and moving the
model in one step means any figure that shifts has two possible causes, four days before a
pitch, with a run-of-show already written against the current numbers.

**Derive the timetable from the occupancy curve already in the engine.** Circular: the
curve is what the timetable is supposed to be compared against.
