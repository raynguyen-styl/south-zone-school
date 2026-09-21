# The campus twin

## Why

The portfolio says *Gan Eng Seng School — CRITICAL — Washroom A1-05*. Clicking it says the
campus twin arrives in the next change. This is that change, and it is the one that turns
a dashboard into an argument.

The pitch is a single movement: **an alert on the zone map, a campus, a room, a device, and
the reading that crossed a limit — without anybody leaving their desk.** Every piece of
that except the last two exists. Until the floor plan is on screen, the thing being sold
is a status board, and a status board does not stop the morning walk.

It also carries the two Definition of Done criteria that only a device-level screen can:

- **DoD 1** — thirty seconds from sensor to dashboard. Nothing today shows a device's own
  reporting state, so there is nothing on screen to time or to argue with.
- **DoD 3** — a silent sensor is never a flat zero. The alert band says `STALE` in a chip.
  The place an evaluator will actually check is the device row, next to eleven siblings
  that are reporting numbers. That is where a zero would be, and that is where it has to
  visibly not be.

`src/data/floorplan.js` already generates geometry for all 4,501 rooms and nothing draws
it.

## The shape of it, and why

**A floor plan, a room, and the room's devices — three panels, one selection.** Choosing a
room on the plan fills the device panel; choosing a device does not navigate anywhere,
because a device is a row of facts rather than a page.

**The plan is coloured by CONDITION, with a domain filter on top.** By default a room is
drawn in the severity of its worst condition, which is the question a caretaker is asking
at 07:00. The domain filter — lighting, washroom, air, occupancy — answers Build Brief
§5.2's other question, "show me everything of one kind", without making the default view a
choice the presenter has to explain first.

**Uninstrumented rooms are drawn, and drawn differently.** Phase one instruments about a
fifth of the rooms. Hiding the rest would make the plan a lie about the building; drawing
them identically would make the plan a lie about the coverage. They are drawn hatched and
unlabelled, which is also the best available answer to "what does phase two look like".

**Every device row states when it last reported, in REPORTS.** Not "14:32" — a timestamp
beside a demo clock running at sixty times real time is a number that invites the wrong
question. "Reporting" or "3 reports missed" is the claim being made, and it is the same
claim the staleness rule is built on.

**A sparkline, from the rolling window the engine already keeps, and nothing more.** Twenty
four samples, no axis, no stored history and nothing that implies a database exists. A
device that has never reported has no sparkline — not an empty one, and certainly not a
flat line at zero.

**The alert band's chips become navigation.** Activating a chip opens the campus twin at
that campus, that block, that floor, with that room selected. This is the two-click path
from "something is wrong somewhere in the zone" to "this tap, in this washroom, in this
block" — and it is the seven-minute demo's spine.

## What this change does not do

- **No work orders, no assignment, no parts, no trade, no due time.** A device row and a
  condition row carry measurements and thresholds. DoD 4, and this is the screen on which
  a technical evaluator will look hardest for the two being conflated.
- **No alarm acknowledgement lifecycle.** `acknowledged` exists on a condition and nothing
  sets it. Acknowledgement with an actor and a timestamp is `szs-alarms-and-work-orders`.
- **No stored history, no trend, no comparison across days.** There is no series to draw
  and inventing one would be the only indefensible claim on the screen.
- **No 3D, no real surveyed plan, no BIM import.** The plan is synthetic and says so.
