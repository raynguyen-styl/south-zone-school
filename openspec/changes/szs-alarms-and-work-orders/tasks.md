# Tasks — alarms and work orders

Ordered so the application stays bootable after every group. Depends on
`szs-campus-twin` for the room panel the controls live in, and on `szs-campus-model` for
the conditions the alarms reconcile against. Both are complete.

## 1. The data

- [x] 1.1 `src/data/dispatch.js` — trades, a parts catalogue, response targets per
      priority, and the crews a job can be assigned to. **Crews are roles, never names.**
- [x] 1.2 The operator roles an acknowledgement or a status change can be recorded
      against. Also roles, and stated on screen as such.
- [x] 1.3 `PROPOSAL_FOR` — condition kind to `{ trade, parts, priority }`. Keyed on the
      engine's existing `kind`, so a new sensor type inherits a proposal rather than
      needing a new branch in a view.
- [x] 1.4 Everything in this file carries a provenance sentence: this is a plausible FM
      schedule written for the demonstration, not the buyer's catalogue.

## 2. The alarm ledger

- [x] 2.1 `src/state/alarms.js` — `createAlarms()` with `sync`, `acknowledge`, `all`,
      `byId`, `counts`. Statuses `ACTIVE`, `ACKNOWLEDGED`, `CLEARED`.
- [x] 2.2 `sync(conditions, at)` reconciles: unseen id becomes `ACTIVE`; an id that stops
      being reported becomes `CLEARED`; an id present in both is untouched, so an
      acknowledgement survives every later tick.
- [x] 2.3 `acknowledge(id, { actor, at })` appends `{ status, actor, at }` to the audit
      trail and changes nothing else. Acknowledging twice is a no-op, not an error.
- [x] 2.4 **There is no `clear` operation on the public surface.** A person cannot clear an
      alarm, and the way to make that true is to give them nothing to call.
- [x] 2.5 A cleared alarm refuses acknowledgement.
- [x] 2.6 The ledger takes every instant as an argument. It never reads a clock.

## 3. The work order ledger

- [x] 3.1 `src/state/workOrders.js` — `createWorkOrders()` with `raise`, `advance`,
      `close`, `cancel`, `all`, `forRoom`, `counts`. Statuses `OPEN`, `ASSIGNED`,
      `IN_PROGRESS`, `CLOSED`, `CANCELLED`.
- [x] 3.2 Ids from a deterministic counter, so a seeded rehearsal reproduces.
- [x] 3.3 A work order carries trade, parts, crew, priority, `dueAt`, `raisedFrom` and an
      audit trail — and **no measurement, threshold or severity**. DoD 4.
- [x] 3.4 `dueAt` is `raisedAt` plus the response target for the priority, in demo time.
- [x] 3.5 **The module never imports the alarm ledger.** `raisedFrom` is a string a human
      can follow, not a dependency.
- [x] 3.6 An illegal transition throws rather than silently succeeding — closing a
      cancelled job is a bug, not a no-op.

## 4. Wiring the two into the store

- [x] 4.1 `store.tick(at)` syncs the alarm ledger from the conditions it just derived.
      **Nothing else in the tick touches either ledger.**
- [x] 4.2 `store.conditions()` returns each condition with its alarm status and audit
      trail attached, so the band's existing `acknowledged` field becomes real.
- [x] 4.3 `store.room(...)` returns the room's work orders alongside its devices and
      conditions, as a separate list that is never merged into either.
- [x] 4.4 `store.workOrders(campusId)` and estate-wide counts for the status bar.
- [x] 4.5 `store.acknowledge(...)`, `store.raiseWorkOrder(...)`, `store.advanceWorkOrder(...)`
      — thin pass-throughs, so a view never holds a ledger.
- [x] 4.6 The campus roll-up's `openWorkOrders` feature, which `twin.js` already declares
      and nothing has ever set, is populated.

## 5. The interface

- [x] 5.1 A condition row in the room panel gains `Acknowledge`, which states the actor and
      the demo instant once pressed and then reads as acknowledged.
- [x] 5.2 A condition row gains `Raise work order`, which shows the proposed trade, parts
      and due time and requires a second, explicit confirmation.
- [x] 5.3 `src/ui/workOrderPanel.js` — the jobs at the selected room, each stating trade,
      parts, crew, due time and status **as a word**, with its lifecycle controls.
- [x] 5.4 The conditions list and the work orders list are visually distinct and are never
      interleaved. DoD 4 on screen.
- [x] 5.5 An overdue job says so, from a `now` passed down rather than read.
- [x] 5.6 The campus twin header states open work orders as a second count.
- [x] 5.7 The status bar gains a `Work orders` field beside `Conditions`. The two are never
      summed.
- [x] 5.8 The scripted job states that it is part of the demonstration scenario.
- [x] 5.9 Styles from tokens only; every status stated as a word as well as a colour.

## 6. The scripted opening

- [x] 6.1 One work order raised during the pre-roll against the overnight lighting fault at
      the burnt-lamp campus, by a night-shift role.
- [x] 6.2 It is raised through the same `raise` the interface calls — no second path.
- [x] 6.3 `r` re-firing the scenarios does not duplicate it.

## 7. Verification

- [x] 7.1 `qa/no-conflation.mjs` — a **behavioural** gate, not a grep. Boot an estate,
      acknowledge every alarm, assert no work order moved; close every work order, assert
      no alarm moved; assert the two status vocabularies are disjoint; assert the alarm
      ledger exposes no clearing operation.
- [x] 7.2 Wire it into `npm run verify`.
- [x] 7.3 Unit tests for the alarm ledger: reconciliation across ticks, acknowledgement
      surviving a tick, clearing on the condition stopping, a cleared alarm refusing
      acknowledgement, no clock read.
- [x] 7.4 Unit tests for the work order ledger: due time from the demo clock, illegal
      transitions throwing, deterministic ids, no measurement fields present.
- [x] 7.5 Unit tests that ticks alone raise no work order.
- [x] 7.6 `qa/no-wall-clock.mjs`, `qa/no-campus-literals.mjs`, `qa/no-colour-literals.mjs`,
      `qa/no-camera-types.mjs` still pass.
- [x] 7.7 Extend `qa/smoke.mjs`: acknowledge the ammonia alarm and assert the chip stays,
      the active count holds and the unacknowledged count falls; raise and close a work
      order and assert the alarm has not moved; assert the two counters are separate
      fields; assert the scripted job is on screen at boot and labelled.
- [x] 7.8 `npm run verify` and `npm run smoke` both green, with the check counts stated.
- [x] 7.9 `openspec validate --strict` passes for this change.
- [x] 7.10 **Walk the DoD-4 argument in a browser, in both themes**: acknowledge, raise,
      close, and watch the alarm outlive the job. A green build is not a working system.

---

## Recorded during implementation

**The gate passed on its first run, which is not a comfortable result.** `qa/no-conflation.mjs`
is the check this whole change exists for, so it carries its own anti-vacuity assertions —
it fails if a section acknowledged nothing, raised nothing, or ran a day that produced no
alarms. Those guards, not the passing headline, are why the result is believable.

**The clock had to move up the file.** `main.js` built the shell before it built the demo
clock, and a work order panel needs `now` at mount time to say whether a job is late. `now`
became a hoisted function declared immediately after the store, which also makes the rule
it enforces easier to see: everything below `main.js` is handed the instant.

**`openWorkOrders` was already on the facility twin and had never been set.** It has been
declared since the taxonomy change. It is populated now, beside the device counts and
deliberately outside `status` — a campus with three open jobs and no live alarm is within
thresholds, and folding jobs into the status would make the portfolio's ranking disagree
with what a person would find walking the school. DoD 6.

**Raising a job has to re-derive immediately.** The campus roll-up carries an open-job
count, and waiting for the next tick meant ten simulated minutes of a button that
apparently did nothing. `raiseWorkOrder` and `advanceWorkOrder` re-derive before returning.

**The test DOM grew `remove()` and a class-only `querySelector`.** The proposal box is
removed on cancel and looked up to avoid stacking two. The stub throws on any selector it
cannot honour, rather than silently returning null, on the same principle as the rest of
that file.

**A condition that returns after clearing is a NEW alarm.** It was tempting to reopen the
old record and keep its acknowledgement. An intermittent leak that comes back already
marked as read is the leak nobody looks at twice.

**The contrast audit grew from 98 pairings to 114.** The work order card sits on the sunken
surface rather than the card surface, and its status word is coloured by its own lifecycle
rather than by a severity, so nothing already audited covered it.

## Carried forward, still not dropped

- **`conditionsFrom` returns early for discrete types.** `door-contact` and
  `cubicle-occupancy` still raise no condition, so the `security-access` domain has
  nothing to acknowledge and no job can be raised against a door held open. The proposal
  table has a `security` entry waiting for it.
- **The dispatch section is still a placeholder.** The ledger it will read now exists and
  is counted estate-wide in the status bar; the board, the route and the parts manifest
  are `szs-morning-dispatch`.

## Not in this change

Estate-wide dispatch, technician routing, parts manifests, SLA escalation, notifications,
sign-in, real staff identities, alarm suppression or shelving, and any storage that
outlives the page. Each is named in `proposal.md` with why.
