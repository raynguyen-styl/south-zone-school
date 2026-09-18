# Tasks — the brief's own words, restored

Groups 1–3 are trace replay, 4–5 per-campus savings, 6–8 timetable utilisation. **Each
capability ships on its own.** If time runs out, stop at a group boundary rather than in
the middle of one — a half-built scrubber is worse than none.

Before starting any group, capture the baseline figures once. Group 6 depends on them and
they are also what the run-of-show quotes.

- [x] **0.1** Record the rehearsal baseline at `?paused=1&seed=7`, 07:00, in the scratchpad:
      portfolio tally, estate draw, wasted draw and rooms, housekeeping stops, dispatch
      campuses and hours saved. These are the figures group 6 must not move.

---

## 1 — Replay: the data path

- [x] **1.1** Confirm what `state.history` actually holds per device at the live instant:
      length, oldest-to-newest ordering, and what a device that started reporting late
      looks like. Write down the answer; the control's edge cases are all here.
- [x] **1.2** Establish that `stateOf(device, reading)` gives the same answer for a
      historical reading as it did when that reading was live. This is the property the
      floor-plan tint depends on; if it does not hold, the scrubber tints rooms wrongly and
      the whole capability is unsound.
- [x] **1.3** Decide and record how a device with fewer reports than the scrubbed position
      renders. It is *no reading*, never zero and never its latest value — DoD 3 applies to
      a scrubbed view exactly as it applies to a live one.
- [x] **1.4** Add a selected-position concept to the campus twin's view state, defaulting to
      live. Nothing in `src/ui/` may read a clock to decide it; the position is an index,
      passed in, like every other piece of time in this codebase.

## 2 — Replay: the control

- [x] **2.1** Build the scrubber beneath the floor plan. Range over the retained reports,
      rightmost is live.
- [x] **2.2** Keyboard: left and right step one report, and one key returns to live. A
      presenter who cannot get back to live has lost the demo. Follow the existing
      convention in `src/main.js` — the handler skips when focus is in an input.
- [x] **2.3** Wire the position through to the room panel's device values and sparklines,
      and to the floor-plan tint.
- [x] **2.4** Empty state: fewer than two retained reports says there is not yet enough
      history to replay, rather than rendering an inert control.

## 3 — Replay: the honest frame

- [x] **3.1** The `REPLAY` marker on the campus twin whenever the position is not live. A
      word, not a colour — DoD 5.
- [x] **3.2** The alert band keeps showing live conditions and says so while scrubbed. Do
      not hide it and do not re-derive it; the design records why at length.
- [x] **3.3** The extent sentence beside the control: how many reports this build holds, and
      ClickHouse named as what the delivered system replays from. This is the first place a
      reused Atlantic component appears on screen — get the wording right, it answers a
      question from Build Brief §7 that would otherwise be asked out loud.
- [x] **3.4** Confirm no work order or alarm changes while scrubbing, and that returning to
      live leaves the session exactly as it was.
- [x] **3.5** Add the new text pairs to `qa/wcag-contrast.mjs`.
- [x] **3.6** Walk it in both themes. The `REPLAY` marker is the one element whose whole job
      is to be noticed from the back of a room.

## 4 — Savings: the breakdown

- [x] **4.1** Extend `store.energy()` with the per-campus breakdown. The loop already exists
      and already has the campus in hand; keep what is being discarded rather than
      recomputing it.
- [x] **4.2** Test that the breakdown sums exactly to the estate totals. If these ever
      disagree, the screen is showing two different estates.
- [x] **4.3** A campus with nothing wasted carries no wasted figure — not a zero.
- [x] **4.4** Test that a campus onboarded during the session appears in the breakdown on
      the same terms as any other. DoD 2 applies here too.

## 5 — Savings: the screen

- [x] **5.1** Show the range across campuses beside the estate total, with the count of
      campuses it covers — Build Brief §18's closing habit.
- [x] **5.2** One campus reporting is named, not presented as a range.
- [x] **5.3** Campus selection, and carry it through to the rate arithmetic so the result
      sentence names the school. This sentence is Build Brief §19's third statement; read
      it aloud before accepting the wording.
- [x] **5.4** Clearing the selection returns cleanly to the estate figure.
- [x] **5.5** Confirm no monetary figure appears anywhere before a rate is typed — for a
      campus or for the estate. This is the screen's strongest property; a selection must
      not be the thing that breaks it.
- [x] **5.6** The basis sentence follows a campus figure as it follows the estate figure.
- [x] **5.7** Contrast pairs, both themes, and re-run the money guard in
      `test/housekeeping.test.js` — it greps this screen's copy for currency words.

## 6 — Timetable: the extraction, which changes nothing

> **Do not improve the model in this group.** Moving and changing at once means any figure
> that shifts has two possible causes, four days before the pitch.

- [x] **6.1** Create `src/data/timetable.js` and move the booking logic from
      `src/sim/engine.js` **unchanged**. Same branches, same hash, same hours.
- [x] **6.2** Write the provenance into the module: a representative school day for this
      demonstration, not the buyer's and not any school's, and the platform reads a real
      timetable from the school's own system. Follow the pattern `src/data/dispatch.js`
      already sets.
- [x] **6.3** Point the reading model at the module. No other behavioural change in
      `engine.js`.
- [x] **6.4** **Re-measure every figure from task 0.1 and confirm each is identical.** If
      one has moved, this was not an extraction — find out why before going further.
- [x] **6.5** Run `npm run verify` and `npm run smoke`. Determinism is already gated; this
      is the group most likely to trip it.

## 7 — Timetable: the comparison

- [x] **7.1** Classify a counted room into the four states — booked/occupied,
      booked/empty, unbooked/occupied, unbooked/empty.
- [x] **7.2** A room with no counter, or whose counter has gone quiet, is **outside** the
      comparison. Not empty. The same guard `store.energy()` already uses.
- [x] **7.3** Assert that the comparison raises nothing: no condition, no alarm, no work
      order, and the portfolio tally is byte-identical with the classification present.
      This is the group's load-bearing test.
- [x] **7.4** Surface it in the Occupancy & Space domain on the campus twin, stated in
      words.

## 8 — Timetable: the sentence that was only ever a comment

- [x] **8.1** On the savings screen, state how many of the wasted rooms fell inside a booked
      period.
- [x] **8.2** None booked is said in words, not printed as a zero.
- [x] **8.3** Check the arithmetic holds together on screen: the booked share cannot exceed
      the wasted room count, and the sentence must read correctly when they are equal.
- [x] **8.4** Contrast pairs, both themes.

## 9 — Finishing

- [x] **9.1** `npm run verify` — all gates, all tests.
- [x] **9.2** `npm run smoke` — against the built bundle, not the dev server.
- [x] **9.3** `docker compose build && docker compose up -d`, then walk all five rails in the
      container. CLAUDE.md rule 6: a green build is not a working system.
- [x] **9.4** Walk the whole demo end to end, both themes, and confirm the four scripted
      faults still lead the portfolio in the same order.
- [x] **9.5** Update the Vietnamese presenter guide with the new controls and any figure
      that moved. It is outside the repository by design — do not commit it.
- [x] **9.6** Record in the scratchpad what was deliberately not done: the washroom cluster
      and the energy overlay from Build Brief §13, and the portfolio's energy-trend ranking
      from §15. All three are understood omissions, and the next reader should find them
      written down rather than rediscover them from the deck.
