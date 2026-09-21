# Tasks — the eighth domain

Ordered so the application stays bootable after every group. Depends on nothing that is not
already committed; the point of the change is how little it touches.

## 1. The signal

- [x] 1.1 `readingFor` for `door-contact` emits `held_open` beside `open`. Normal traffic
      never sets it — an open door is a person walking through, hundreds of times a day.
- [x] 1.2 Held open implies open, asserted rather than assumed, so no reading can describe
      a door that is closed and held open at once.
- [x] 1.3 `stateOf` returns `held-open`, making the third state the taxonomy declares
      reachable for the first time.

## 2. The rule

- [x] 2.1 `conditionsFrom` raises a held-open condition for `door-contact`, following the
      `light-presence` precedent: a branch that returns its own condition rather than going
      through `thresholdsFor`, because a door is not a scalar crossing a limit.
- [x] 2.2 Severity from `device.kind` — CRITICAL for plant rooms and laboratories, WARNING
      elsewhere. No new registry field; `device.kind` is already read by the lighting rule.
- [x] 2.3 The `basis` names an operational rule and cites no standard, because there is no
      published limit on how long a plant room door may stand open and a fake citation
      would devalue the real ones beside it.
- [x] 2.4 **`cubicle-occupancy` still raises nothing, and the code says why** — a long-
      engagement rule is a surveillance feature pointed at children. Declined, not deferred.
- [x] 2.5 The discrete early return goes, replaced by explicit per-type handling, so a
      thirteenth discrete type fails loudly rather than silently raising nothing.

## 3. The sustain period

- [x] 3.1 `SUSTAIN_MS['door-contact:held-open']` raised from 300,000 to 1,200,000 ms. The
      old figure was the SENSOR's local held-open timer written into the PLATFORM's sustain
      table; at a ten-minute interval it resolved to one report, so the sustain rule did
      not apply to this type at all.
- [x] 3.2 The comment distinguishes the two timers, so the next person does not restore the
      five minutes as a correction.

## 4. The fourth scenario

- [x] 4.1 `plantRoomDoor(seed)` in `scenarios.js`, finding its room BY KIND, never by name.
- [x] 4.2 A fourth host campus in `SCENARIO_HOSTS`, hosting no other scripted fault.
- [x] 4.3 Its copy in `SCENARIOS` — headline, detail and basis, written as the room will
      hear it.
- [x] 4.4 Wired into `allDeviations`.
- [x] 4.5 **A seed that produces no instrumented plant room falls back rather than
      throwing.** A presenter reaching for `?seed=` must not be able to take the demo down;
      this cost us a boot crash once already in `burntLighting`.

## 5. Verification

- [x] 5.1 Unit tests: an open door raises nothing however long it stays open; a held-open
      door raises after the sustain period and not before; the condition clears when the
      door closes.
- [x] 5.2 Unit tests: severity is CRITICAL in a plant room and a laboratory, WARNING
      elsewhere; the basis cites no regulation.
- [x] 5.3 A test that `stateOf` can return every state the taxonomy declares for every
      discrete type — which is what would have caught this gap three changes ago.
- [x] 5.4 A test that cubicle occupancy raises nothing at any occupancy, for any number of
      consecutive reports.
- [x] 5.5 A test that the scenario is deterministic under a seed and names no school.
- [x] 5.6 A test that the condition reaches the store's condition list, carries the kind
      `security`, and has a proposal with a trade and a part.
- [x] 5.7 **A test asserting the eight declared domains can all raise a condition** — the
      gate this change exists to make pass, written so it fails again if a ninth domain is
      ever declared without a rule.
- [x] 5.8 Extend `qa/smoke.mjs`: the security-access filter has a room in it, the held-open
      condition is acknowledgeable, and it raises a general-trade job with a door closer.
- [x] 5.9 All existing gates still pass, with no new contrast pairing needed — no new
      colour, token or component is introduced, and if one is, the change is wrong.
- [x] 5.10 `npm run verify` and `npm run smoke` both green, with the check counts stated.
- [x] 5.11 `openspec validate --strict` passes for this change.
- [x] 5.12 **`git show --stat` shows no change to `src/ui/`**, which is the demonstration
      that the rule reached five screens for free. If a view was touched, say which and why.
- [x] 5.13 **Walk the whole demo end to end, in both themes**, including the new domain
      filter. A green build is not a working system.

---

## Recorded during implementation

- **The gate found two more silent domains before it found nothing.** The first version of
  `every declared domain can raise a condition` ran a simulated school day and asserted all
  eight appeared. It failed on `waste-housekeeping` and `asset-health` — not because those
  domains have no rule, but because the simulation's tuning never takes a bin past 75 % or
  a bearing past 4.5 mm/s within the demo window. That is a claim about tuning, not about
  structure, so the test was rewritten to drive `conditionsFrom` directly with a
  deliberately breaching reading for each of the twelve sensor types. It now asserts
  REACHABILITY, which is the property that was actually false for `security-access`.
  A second, weaker test asserts the four domains the pitch walks through are populated on
  the rehearsal seed.

- **The sustain period for this type was the wrong number in the right table.**
  `SUSTAIN_MS['door-contact:held-open']` held 300,000 ms — the SENSOR's own five-minute
  held-open timer, written into the PLATFORM's table of how long a condition must persist.
  At the ten-minute reporting interval `sustainReports` turned that into one report, so the
  sustain rule did not apply to this type at all. Raised to 1,200,000 ms, which is two
  reports and the better operational figure besides. A test now asserts the declared period
  is more than one report at the demo interval, so this cannot silently recur for another
  type.

- **`git diff --stat` shows nothing under `src/ui/` and nothing in any stylesheet.** The
  held-open door reaches the alert band, the campus twin, the domain filter, the room
  panel, the alarm lifecycle, the proposal form, the work order panel and the dispatch
  board's general route, and not one of those modules was opened. That is task 5.12 and it
  is the strongest form the argument takes.

- **`qa/smoke.mjs`'s focus-ring check was measuring the length of the walk in front of it.**
  `document.body.focus()` is a no-op on a body that is not focusable, so the tab seek
  started from whatever control the previous section had clicked, and the number of presses
  it needed depended on which screen that was. It went from passing to failing twice as
  sections were added, and widening the seek to sixty only postponed it. The body is now
  made focusable for a moment so the next Tab starts at the top of the document. Run twice
  to confirm.

- **The portfolio's opening screen got better by accident.** Two CRITICAL campuses now sit
  at opposite ends of the zone — Henderson Road and Bartley — rather than one, which makes
  the estate read as an estate on the first slide.

- **Counts at the end of this change:** `npm run verify` — 200 unit tests plus eleven
  gates, all green. `npm run smoke` — 91 checks against a real browser, stable across two
  runs. Walked end to end in both themes: portfolio (two criticals, ranked) -> the campus
  twin at cluster S6 -> Security & Access filter -> plant room -> the door reading
  `held-open` -> acknowledge -> raise -> the general route with a door closer on its
  manifest.

---

## Carried forward, still not dropped

- **`waste-housekeeping` and `asset-health` are reachable but never populated on the
  rehearsal seed.** Both have rules and thresholds; the simulation simply never takes a bin
  past 75 % or a bearing past 4.5 mm/s inside the demo window. Not a defect, and not worth
  a scripted fault of its own — but the Housekeeping screen will want the bins to move, so
  whoever builds it should expect to tune `bin-level` rather than to find it broken.
- **Housekeeping and Savings are still placeholders.** Both were named as the first things
  to cut if runway ran short. The runway is now three days and CP1 is tomorrow.
- **After-hours door monitoring** is named in the taxonomy's own decision line for
  `door-contact` and is not implemented. It needs the buyer's school calendar — term dates,
  public holidays, CCA evenings, the caretaker legitimately on site at 06:00 — and that is
  a conversation to have at CP1, not a rule to guess at. **Blocked on the client**, and
  worth raising with Vincent tomorrow as a question rather than shipping a guess.

## Not in this change

Access control, badging, door release, credentials of any kind. Door-open counts, dwell
analytics, tailgating detection, perimeter zoning. Any rule at the level of a person.
Each is named in `proposal.md` with why.
