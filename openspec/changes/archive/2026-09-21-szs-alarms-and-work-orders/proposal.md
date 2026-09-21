# Alarms and work orders

## Why

This is **Definition of Done criterion 4**, and it is the one a technical evaluator will
test hardest, because it is the one most demonstration platforms get wrong.

An alarm is a threshold crossing. It is raised by the rule engine, it is owned by
engineers, and **it clears when the reading comes back — never because a person pressed a
button.** A work order is an assignable human task. It is raised by dispatch, it carries a
trade, a parts list, an assignee and a due time, and it closes when the work is done.
Either can outlive the other. Conflating them is how an FM contractor ends up with a
system that reports a washroom as fixed because somebody acknowledged the alarm.

Today the platform has half of this and says so honestly. `acknowledged` sits on every
condition and nothing sets it, because the engine rebuilds its condition list from scratch
on every tick and an acknowledgement written onto that list would be erased ten simulated
minutes later. There is no work order entity at all. The campus twin's condition rows
carry a measurement, a threshold and a citation and deliberately carry nothing else —
`szs-campus-twin` recorded that as the boundary this change crosses.

The buyer's own words for the problem are a crew that walks every school every morning.
The answer is not a screen that says something is wrong. It is a screen that says *this
tap, this trade, these parts, by this time* — and that still says the tap is leaking after
someone has been dispatched to it.

## The shape of it, and why

**Two ledgers, side by side, that never write to each other.** `src/state/alarms.js` holds
the alarm lifecycle; `src/state/workOrders.js` holds the work order lifecycle. A work order
records the alarm it was raised from, as provenance. Nothing in the reverse direction: an
alarm does not know whether anybody has been sent, because whether anybody has been sent
does not change whether the ammonia is above 35 ppm.

**The alarm ledger survives the tick; the conditions do not.** The engine is pure and
recomputes every condition on every tick, which is what makes the simulation replayable.
The ledger keys on the condition's stable id and reconciles: an id it has not seen becomes
a new ACTIVE alarm, an id that stops appearing becomes CLEARED. That reconciliation is the
only place in the system that decides an alarm is over, and **no user action can reach it**.

**Acknowledgement records a role, a demo instant and a status — and changes nothing else.**
`{actor, at, status}`, appended to an audit trail, per the Build Brief's alarm-lifecycle
requirement. An acknowledged alarm stays on the alert band with an `ACK` mark and stays
counted in the active total. What it stops being is *unread*. The two counts in the status
bar — active and unacknowledged — are already separate for exactly this reason.

**The actor is a role, never a person.** `Duty Engineer` and `Cleaning Supervisor`, not a
name. There is no login in this prototype, seed data carries no real staff identity, and a
screen that showed an invented person's name beside an audit record would be the one piece
of theatre in an otherwise defensible build. The screen says the delivered system records
the signed-in user.

**Raising a work order from an alarm pre-fills the trade and the parts, and the human
confirms it.** An ammonia alarm proposes plumbing and a flush-valve kit; three burnt
luminaires propose electrical and three LED tubes. This is the moment the demonstration is
built around — it is where the morning walk is replaced — and it is a *proposal*, from a
mapping table under `src/data/`, not an automatic dispatch. The rule engine does not get to
send a technician.

**Two counters at the top of every screen that are never summed.** `CONDITIONS 6 active ·
4 unacknowledged` and `WORK ORDERS 3 open · 1 overdue`. Adding them would produce a number
that means nothing, and keeping them apart is DoD 4 stated in the one place that is on
screen for the whole seven minutes.

**One work order exists before the demo opens.** The burnt lighting at Ang Mo Kio happened
overnight and the night duty engineer raised a job against it. A dispatch board that is
empty until the presenter clicks something is a board nobody can believe, and a pre-existing
job is also what makes the DoD-4 moment demonstrable from a cold start: close it, and the
lamps are still dark.

## What the buyer should conclude

That the platform models their operation rather than their sensors. An engineer
acknowledges an alarm so the room knows it is being looked at; a supervisor closes a job
when the work is done; and the ammonia reading decides, by itself, whether the washroom is
still a hazard. Those are three different people making three different statements, and
the screen never lets one of them be mistaken for another.

## What is simulated and what is real

**Real:** the alarm-clearing rule, which is the existing `hasCleared` band from
`src/data/thresholds.js` and has not moved. The school names, addresses and clusters. The
ammonia exposure levels the alarms cite.

**Simulated and labelled:** every reading, as before. The trades, the parts catalogue and
the response targets are a plausible FM schedule written for this demonstration — they are
not the buyer's own catalogue and the screen does not imply they are. The single
pre-existing work order is scripted, and states that it is.

## What this change does not do

- **No estate-wide dispatch board, no technician route, no parts manifest.** Work orders
  appear on the campus they belong to and are counted in the status bar. The morning
  route, the van's parts list and the map of the run are `szs-morning-dispatch`, which is
  the demo's closing move and needs this change under it first.
- **No SLA escalation, no notification, no email, no roster.** A work order has a due time
  and says when it has passed it. Nothing is sent anywhere — this build makes no network
  request, and `qa/smoke.mjs` fails if that stops being true.
- **No login and no real identity.** The actor is a role chosen from a short list.
- **No editing of an alarm.** There is no acknowledge-and-clear, no suppress, no shelve
  and no manual raise. Every one of those is a real product feature and every one of them
  is also a way to make a demonstration look like it fixed something it did not.
- **No work order history across days.** There is no storage; the ledger lives for the
  length of the page, and `r` re-fires the scripted scenarios.
