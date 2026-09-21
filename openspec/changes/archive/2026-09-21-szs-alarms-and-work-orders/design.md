# Design — alarms and work orders

## Which DoD criteria this serves, and how it is shown rather than asserted

**DoD 4 — a work order is never conflated with an alarm.** Demonstrated in three moves on
one screen, not claimed on a slide:

1. Acknowledge the ammonia alarm at Gan Eng Seng. The chip stays on the band, marked
   `ACK`, still counted in `6 active`. The unacknowledged count drops. **Nothing clears.**
2. Raise a work order from it. Plumbing, a flush-valve kit, due 09:00. Close it. The
   alarm is still `ACKNOWLEDGED`, still on the band, because 38.4 ppm is still 38.4 ppm.
3. Let the reading come back inside its clear band — or press `r` to re-fire and watch the
   burnt-lamp alarm at Ang Mo Kio clear on its own. **The alarm clears and the work order
   does not.** Two lifecycles, visibly independent, on the same screen in under a minute.

`qa/no-conflation.mjs` runs exactly that argument headlessly and fails the build if either
direction ever leaks. It is a behavioural gate, not a grep: it acknowledges every alarm in
a booted estate and asserts no work order moved, then closes every work order and asserts
no alarm moved.

**DoD 3 — a silent sensor is never a zero.** A stale condition is an alarm like any other:
it can be acknowledged, it can have a job raised against it, and it clears only when the
device reports again. Acknowledging it does not make the device report.

**DoD 5 — severity as a word, never colour alone.** Both lifecycles state their status as
a word: `ACTIVE`, `ACKNOWLEDGED`, `CLEARED`; `OPEN`, `ASSIGNED`, `IN PROGRESS`, `CLOSED`.

## The alarm ledger

```
condition (pure, rebuilt every tick)      alarm (durable for the life of the page)
  id  styl/fm/…/washroom-air:nh3_ppm  →     id          the condition id
  severity, value, threshold, basis        status      ACTIVE | ACKNOWLEDGED | CLEARED
  campusId, roomId, location               raisedAt    demo instant
                                           history     [{ status, actor, at }]
```

`sync(conditions, at)` is the only writer of `ACTIVE` and `CLEARED`:

- an id present this tick and absent from the ledger → a new `ACTIVE` alarm;
- an id in the ledger as `ACTIVE` or `ACKNOWLEDGED` and absent this tick → `CLEARED`;
- an id present in both → untouched, so an acknowledgement survives every subsequent tick.

`acknowledge(id, { actor, at })` is the only writer of `ACKNOWLEDGED`, and it refuses an
alarm that is already cleared. There is no `clear(id)` in the module's public surface. That
absence is the design: **a person cannot clear an alarm in this platform**, and the way to
make that true is to give them nothing to call.

### Alternatives rejected

**Mutating `acknowledged` on the condition, where the field already is.** One line, and
wrong: the engine rebuilds its condition array on every tick from device state, so the flag
would be erased within one interval. Making the engine remember acknowledgements instead
would put a user-interface concern inside the pure simulation and break its replayability —
the same run would no longer produce the same conditions.

**A single `events` ledger holding both alarms and work orders, distinguished by a `type`
field.** Cheaper, and it is precisely the shape that produces the failure DoD 4 names. One
table with one status column invites one status vocabulary, and the first time somebody
adds `RESOLVED` to it the two lifecycles have merged. The two modules share no status
value, and a gate asserts the two sets are disjoint.

**Clearing an alarm when its work order closes.** Superficially helpful and the exact
misrepresentation the criterion exists to prevent.

## The work order ledger

```
id          wo-1001, from a deterministic counter
campusId, roomId              where the work is
raisedFrom  the alarm id, or null for planned work
trade       electrical | plumbing | cleaning | mechanical | general
parts       [{ sku, label, quantity }]
priority    immediate | same-day | scheduled
dueAt       raisedAt + the response target for that priority
assignee    a ROLE — "Plumbing Crew A" — never a person
status      OPEN | ASSIGNED | IN_PROGRESS | CLOSED | CANCELLED
history     [{ status, actor, at, note }]
```

A work order never reads the alarm ledger. `raisedFrom` is provenance a human can follow;
it is not a dependency, and a work order whose alarm cleared an hour ago is still open
until somebody closes it.

`dueAt` is a demo instant computed from `at`, so it moves with the demo clock and never
with the wall clock. Overdue is `dueAt < now`, evaluated in `main.js` where the clock
lives, and passed down — no module below `main.js` calls `Date.now()`.

### Alternatives rejected

**Deriving the trade and parts automatically and opening the job without a human.** It
demonstrates better for ten seconds and it is a different product: it means the rule engine
dispatches technicians on a threshold crossing. The mapping is a *proposal* the operator
confirms, and the screen says so.

**An assignee picked from a list of invented staff names.** A fabricated person's name in
an audit record is the one thing on the screen that would be untrue rather than simulated.
Crews are roles.

## Where it appears on screen

**The room panel** grows two things. Each condition row gets an `Acknowledge` button and a
`Raise work order` button; below the device table a `Work orders` section lists the jobs at
this room. The two lists are visually distinct and are never interleaved.

**The campus twin header** states open work orders beside its device status, as a second
count, never folded into the first.

**The status bar** gains a `Work orders` field alongside `Conditions`.

**The alert band chip stays navigation only.** A button inside a button is invalid markup
and an `ACK` control there would let a presenter acknowledge an alarm without looking at
the evidence — which is the habit the product is arguing against. The chip shows the `ACK`
mark that already exists in `alertBand.js`; acknowledgement happens where the reading is.

## What is stubbed, for the change after this one

- **The dispatch section is still a placeholder.** Work orders exist estate-wide in the
  ledger and are counted in the status bar; nothing yet lists them across campuses, routes
  them or produces a parts manifest. `szs-morning-dispatch` reads this ledger.
- **`conditionsFrom` still returns early for discrete types**, carried forward from
  `szs-campus-twin`: `door-contact` and `cubicle-occupancy` cannot raise a condition, so
  the `security-access` domain still has nothing to show and no alarm of that kind can be
  acknowledged. Named here so it is not discovered during the dispatch change.
- **No storage.** Both ledgers are in memory for the life of the page, by design — there is
  no backend, and a demo that implied persistence would be claiming something untrue.
