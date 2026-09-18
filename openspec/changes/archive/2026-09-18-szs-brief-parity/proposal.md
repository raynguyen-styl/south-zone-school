# Proposal — the brief's own words, restored

## Why

The requirements this project has been built against are a derived document. The source is
the Build Brief deck itself, and re-reading the deck against the code turns up four things
the derivation dropped.

Build Brief §13 lists **six** elements of the school twin, each with a sentence saying why
it earns its place on screen. The derived document compresses that slide into one line —
*"live floor plan with domain coloring and persistent alert band"* — and four elements go
with it:

| §13 element | In this build |
|---|---|
| The campus in plan | built |
| Rooms by state — *"tinted by occupancy against timetable and by CO₂"* | tinted by worst severity, filterable by domain |
| The washroom cluster — *"every cubicle and every dispenser, for one block, at a glance"* | absent |
| The energy overlay — *"switchable over the same plan"* | a separate screen, estate totals only |
| The alert band | built |
| **Replay** — *"scrub back through the day's occupancy and energy trace"* | **absent** |

§15 does not merely list Replay. It predicts the question:

> *"Replay is free — Expect that question from an estates director and be ready to answer
> it live."*

The brief told us we would be asked. We have no answer, and the pitch is **Monday
21-Sep-2026**.

Two more omissions, both small to state and both load-bearing:

**§18** ends the Definition of Done with a habit: *"never present the pilot school's
numbers as the zone's numbers … quote the range, not the average of one."* The savings
screen currently prints one estate-wide figure — `188.1 kW` — and cannot break it out by
campus at all. `store.energy()` iterates every campus and then discards the distinction.

**§19** says the build is not finished until an estates manager can honestly say three
sentences. Two of them we can say today. The third is:

> *"I can show the second school's principal exactly what the first one saved, in the first
> one's own numbers."*

We cannot say it. There are no per-school numbers to show.

And a thread that runs through §5, §8, §9 and §13: headcount is compared **against the
timetable**, four separate times. In this build `taxonomy.js` poses the question —
*"Is this room being used the way the timetable says it is?"* — `thresholds.js` claims in
its own basis text that *"occupancy is compared against the timetable"*, and the actual
comparator is the room's capacity. The timetable itself is one line inside the simulation:

```js
// engine.js:193
if (h >= 8 && h < 15) return true;   // "The core of the timetable: the room is booked"
```

That is a timetable living in `src/sim/`, which CLAUDE.md puts in `src/data/`, and it is a
question the product asks on screen and never answers. `registry.js:327` already names this
exact failure mode, about a different sensor:

> *"A type the product claims and never demonstrates is worse than a type it does not
> claim."*

## What changes

Three capabilities, each shippable on its own, in the order they pay off.

**1 — Trace replay.** A scrubber on the campus twin that moves back through the reports
already held in memory. `engine.js:573` keeps `WINDOW = 24` readings per device; the
sparklines in the room panel already read that array; `stateOf()` is pure. The data and the
derivation both exist. What is missing is a control and an honest frame around it.

**2 — Per-campus savings.** `store.energy()` gains a per-campus breakdown, and the savings
screen gains the range across campuses and a campus selection that the rate arithmetic
follows. This is what makes §19's third sentence sayable.

**3 — Timetable utilisation.** `roomInUse()` moves out of the simulation into
`src/data/timetable.js` **with its behaviour preserved exactly**, becoming declared data
with provenance rather than a condition buried in a reading model. The occupancy domain
then surfaces the comparison the brief describes — booked and empty, occupied and unbooked
— as an observation rather than an alarm.

## What does not change

- **No new rail.** The brief names five views and the app has five. The washroom cluster
  and the energy overlay from §13 are noted here as understood omissions rather than
  smuggled in; both belong inside the twin, and neither is worth opening before Monday.
- **No alarm is raised for utilisation.** A booked room standing empty is a class at
  assembly as often as it is waste. Raising it as a condition would put a warning on most
  classrooms at 08:00 and bury the three faults the meeting is about — the failure
  `engine.js:100` already documents for CO₂.
- **Replay does not rewind work orders or alarms.** Sustain and debounce are genuinely
  stateful across ticks; a reconstructed alarm set would be an alarm set that never
  existed. The alert band stays at the live instant and says so.
- **No claim that any day can be replayed.** §15 says replay is free *because every event
  lands in ClickHouse*. This build holds twenty-four reports in memory and will say so on
  the screen where the scrubber is, naming ClickHouse as what the delivered system uses.

## Risk, stated plainly

**Capability 3 can move every number in the rehearsed demo.** `roomInUse()` feeds
`readingFor()`, which feeds people-count, circuit-energy and lighting. A change to it
reshapes the estate — and the run-of-show has been written against measured figures
(`188.1 kW`, `14.5 kW`, 20 wasted rooms, 15 housekeeping stops, `17.5 h saved`).

This is why the first task in capability 3 is a **pure extraction with no behavioural
change**, verified by asserting those figures are identical before and after. The timetable
is *declared*, not *altered*. If the comparison surface then proves too large for the
remaining days, groups 1 and 2 ship without it and the extraction stands on its own as a
correctness fix.

Four days remain, one of them a weekend, and `szs-uat-deployment` still has twelve open
boxes blocked on the host. Capability 1 is the one that answers a question the brief says
will be asked; capability 2 is the one that unblocks a named acceptance sentence. If only
two land, those are the two.
