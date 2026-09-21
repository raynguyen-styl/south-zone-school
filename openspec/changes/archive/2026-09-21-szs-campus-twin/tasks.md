# Tasks — the campus twin

Ordered so the application stays bootable after every group. Depends on
`szs-campus-model` for the registry, the floor plan and the store, and on
`szs-portfolio-view` for the section wiring. Both are complete.

## 1. What the store can answer about one campus

- [x] 1.1 `store.rooms(campusId)` — every room the registry holds, with its derived
      status, its device count and whether it is instrumented. **Derived, not stored.**
- [x] 1.2 `store.room(campusId, roomId)` — the room plus its devices, each carrying the
      latest reading, the threshold it is compared against, its missed-report count and
      its rolling window.
- [x] 1.3 A stale device's entry carries **no reading and no unit**. Not null-coalesced to
      zero, not the last value with a flag — absent. DoD 3.
- [x] 1.4 `store.locate(campusId, roomId)` — the block and floor a room is on, so a caller
      that has only a condition can open the right plan.
- [x] 1.5 No view computes a status, a severity or an ordering. `qa` has no gate for this;
      the unit tests in 6.2 are the check.

## 2. The floor plan

- [x] 2.1 `src/ui/floorPlan.js` — one SVG from `planFor()`, rooms built once and repainted
      in place.
- [x] 2.2 Rooms coloured by derived status, with **a corner mark and the severity word**,
      never colour alone. DoD 5.
- [x] 2.3 Uninstrumented rooms drawn hatched and labelled as not instrumented — **drawn,
      not hidden**.
- [x] 2.4 The plan's `provenance` rendered on the plan. It is carried in the data so a
      view cannot forget it.
- [x] 2.5 Every room is keyboard reachable and carries an `aria-label` naming the room,
      its kind and its status **as words**.
- [x] 2.6 No pan, no zoom — see `design.md`.

## 3. The room panel

- [x] 3.1 `src/ui/roomPanel.js` — the selected room's devices, one row each.
- [x] 3.2 Each row: type label from the taxonomy, reading with unit, the threshold it is
      compared against, and the reporting state **in reports**.
- [x] 3.3 A stale row shows the word `STALE`, the missed count, and **no value, no unit,
      no sparkline**.
- [x] 3.4 `src/ui/sparkline.js` — an SVG polyline over the engine's rolling window. Drawn
      only with two or more readings. No axis, no stored history, nothing that implies one.
- [x] 3.5 The people-count row states its method: doorway thermal or mmWave, **no camera,
      no image**.
- [x] 3.6 The room's active conditions listed with measurement, threshold and basis — and
      **no assignee, trade, part or due time**. DoD 4.
- [x] 3.7 An uninstrumented room says what it is rather than showing an empty table.

## 4. The section

- [x] 4.1 `src/ui/campusTwin.js` — header, block/floor selector, domain filter, plan, room
      panel.
- [x] 4.2 The header states the campus's real identity — name, cluster, address — and its
      derived status.
- [x] 4.3 The domain filter **dims rather than hides**, so the plan's shape does not change
      under the reader.
- [x] 4.4 Selecting a room updates the panel; a tick updates readings **without changing
      the selection**.

## 5. Wiring

- [x] 5.1 `main.js` owns the selection — campus, block, floor, room — and puts it in the
      URL, so a presenter can return to a screen.
- [x] 5.2 The portfolio's campus activation opens the twin instead of a placeholder.
- [x] 5.3 **The alert band's chips open the twin at the condition's room.** This is the
      demonstration's spine.
- [x] 5.4 Opening the twin with no campus chosen opens the pilot campus rather than an
      empty screen.
- [x] 5.5 A view that throws does not take the shell with it.
- [x] 5.6 Styles from tokens only.

## 6. Verification

- [x] 6.1 Unit tests for the store's new answers: every room accounted for; a stale device
      carries no reading; an uninstrumented room reports as such; `locate` finds the block
      and floor of any room at any campus.
- [x] 6.2 Unit tests for the view's composition: the room's severity equals the store's;
      nothing is sorted or classified locally; no row carries an assignment field.
- [x] 6.3 `qa/no-campus-literals.mjs`, `qa/no-colour-literals.mjs`,
      `qa/no-camera-types.mjs` and `qa/no-wall-clock.mjs` still pass.
- [x] 6.4 Extend `qa/smoke.mjs`: activating the first alert chip lands on the campus twin
      with that room selected; the room shows a device table; **the stale device's row
      shows `STALE` and no number**; the provenance label is on screen.
- [x] 6.5 `npm run verify` and `npm run smoke` both green.
- [x] 6.6 `openspec validate --strict` passes for this change.
- [x] 6.7 **Walk the whole path in a browser, in both themes**: band chip → campus → room →
      the reading that crossed. A green build is not a working system.

---

## Recorded during implementation

**The alert band was rebuilding itself once a second.** `render()` runs on a one-second
timer so the demo clock does not look frozen, and every call replaced the band's children
wholesale. That was invisible while the chips were decoration; the moment they became the
demonstration's primary navigation it meant a presenter who tabbed to a chip lost the
focus ring within a second, and a `ref` to a chip went stale between two lines of a
script. The band now paints only when the signature of what it would paint has changed.

**The not-instrumented hatch was drawn and invisible.** `--border-subtle` against
`--surface-sunken` is roughly 1.05:1, and the pattern's line sat on the tile boundary so
half its width was clipped away. On the pilot's third floor that meant five of seven rooms
read as blank paper rather than as coverage the client has not bought yet — which is the
opposite of the point. Now `--border-strong`, and the line sits at the middle of the tile.

**A device row had no severity of its own.** The store returned a severity only for
discrete types, so at Gan Eng Seng the condition list said CRITICAL twice while 38.4 ppm
and 9.4 L/min sat in the device table in plain text, leaving the reader to work out which
of six devices was the one. A row's severity is now the worst of that device's OWN
conditions — deliberately not `classify()` run a second time, which would disagree with
the condition list for any reading still inside its sustain window.

**The room panel now names its block and level.** Changing floors does not clear the
selection, by design, so the panel can legitimately describe a room that is not on the
plan beside it. It says which floor it is describing rather than leaving the reader to
decode `A1-05`.

**Still open, deliberately.** `conditionsFrom` returns early for discrete types, so
`door-contact` and `cubicle-occupancy` cannot raise a condition and the `security-access`
domain cannot light up. The filter is present and correct; it simply has nothing to show.
Recorded here rather than fixed, so it does not arrive as a surprise in
`szs-alarms-and-work-orders`.

**The open question is answered.** The panel sits on the right at 1200px and above and
drops under the plan below it. Walked at 1440×900 in both themes: three columns read well
and the plan keeps enough height to be a building rather than a strip.

---

## Open questions

- **Does the room panel belong on the right or under the plan?** Assumed right, so the
  plan and the numbers are both visible while a presenter talks. If the pitch room's
  projector is 16:9 and small, under may read better.

## Not in this change

Alarm acknowledgement with an actor and a timestamp, work orders, assignment, parts, trade
and due time — all `szs-alarms-and-work-orders`. Stored history, trends, day-over-day
comparison. Any 3D, BIM or surveyed plan. Each is named in `proposal.md` with why.
