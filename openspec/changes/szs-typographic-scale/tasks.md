# Tasks

## 1. The scale

- [x] 1.1 In `src/theme/tokens.css`, set the seven steps to 11 / 12 / 14 / 16 / 20 / 24 /
  32px, keeping them in `rem`.
- [x] 1.2 Rewrite the comment above them to say what each step is FOR, not only what it
  is. The drift this change undoes happened because the tokens named sizes, not jobs.
- [x] 1.3 State the floor rule beside `--text-2xs`: labels only, never a sentence.

## 2. The disclosures come off the floor

- [x] 2.1 Move `.campus-map__note`, `.floor-plan__note`, `.device-row__privacy`,
  `.device-row__booking-note`, `.dispatch__basis`, `.dispatch__provenance`,
  `.replay__note`, `.room-panel__note`, `.proposal__note` and `.work-order__scripted` to
  `--text-base`. **All ten moved; all ten were at the floor.**
- [x] 2.2 Leave `.condition-row__ack` and `.alert-drawer__ack` at the label step, and say
  in the CSS why they were passed over — they state a status, not a provenance.
- [x] 2.3 Re-read the remaining `--text-2xs` sites and confirm each holds a label rather
  than a sentence. **Five held sentences and moved to `--text-xs`:** the replay caveat
  (`SHOWING NOW — not the report being replayed`), the quiet-state sentence, the work
  order's audit trail, the dispatch job's origin phrase (*"Planned maintenance — no alarm
  behind it"*, which is a DoD 4 statement) and the stop's location phrase. The other
  twenty-six are severity words, column heads, record ids and state badges

## 3. Leading

- [x] 3.1 Everything at `--text-lg` and above takes `--leading-tight`. **Four rules were
  inheriting 1.5 from `body`** — `.brand__mark`, `.placeholder__message`,
  `.portfolio__tally-count`, `.twin__name`. The three `--text-2xl` figures already had it
- [x] 3.2 Prose keeps `--leading-normal`; single-line labels take `--leading-snug`.
- [x] 3.3 Check no heading now collides with what is above it. **Nothing clipped at any
  width in either theme** — see 5.1
- [x] 3.4 *(not planned)* `.twin__name` moved to `--text-xl`. The token was defined for
  "a campus name, a view title" and was used **zero** times in the application; the
  campus name was at `--text-lg`, the same step as the brand mark and a tally count. A
  step that exists and is never used is a step the next component will not reach for
  either

## 4. The checks that stop it drifting back

- [x] 4.1 Add a smoke check: every provenance statement, on every rail, at 16px computed
  or larger.
- [x] 4.2 Add a smoke check: no text-bearing node in any view below 11px computed.
- [x] 4.3 Both read COMPUTED values. **This is the point of the check, not a detail.** A
  CSS lint on declared values would have passed the old code happily: all ten of those
  10px disclosures were spelled `var(--text-2xs)`, correctly, in the one file allowed to
  hold a value. Only the rendered size says what the room sees
- [x] 4.4 Make both name the offending element and its measured size when they fail.
- [x] 4.5 *(found while writing it)* The first version of the check reached **4 of the 10
  disclosure classes**, because a walk that only visits rails never opens a room — and
  `.device-row__privacy`, the no-camera statement, and `.room-panel__note`, the
  simulated-reading caveat, are two clicks in. The check now opens a room and the
  conditions drawer on each rail and reaches **6 of 10**

## 5. Overflow — the whole risk

- [x] 5.1 Measure all five rails at 1280, 1440 and 1600, in both themes, for clipping,
  horizontal scroll and any node whose scroll size exceeds its client size. **30
  configurations. Nothing clipped, nothing under 11px, no horizontal page scroll, no
  view scrolling vertically.** An ellipsis was not counted as a clip: it is a designed
  truncation, and the zone line uses one deliberately
- [x] 5.2 Measure the header, with and without the replay caveat. **Held.** The caveat
  moved 10px → 12px and the header is unchanged at 52px with 16px clear between controls
- [x] 5.3 Measure the conditions drawer, open, at each width.
- [x] 5.4 Measure the room panel and the floor plan, which hold the most text per pixel.
- [x] 5.5 Where something cannot hold the larger text, RECORD IT HERE as a measurement.
  **Nothing had to be recorded, and no padding token was touched.** This is a better
  result than expected and is worth saying plainly rather than claiming as skill: the
  grids were already flexible, and the notes that grew most are on their own lines

## 6. Verification

- [x] 6.1 `npm run verify` — **12 gates, 303 tests, no regression.**
- [x] 6.2 `npm run smoke` — **188 checks, up from 186.** Both new.
- [x] 6.3 Contrast — **230 pairings, lowest 3.54:1, unmoved.** This change touches no
  colour, so an unchanged number is the expected result and was checked for that reason
- [x] 6.4 Baseline — **`BASELINE UNCHANGED`.**
- [x] 6.5 Re-run the type audit and record the new distribution against the old.
- [x] 6.6 Rule 6 — boot it and walk the demo. **Walked with instrumentation.**
- [x] 6.7 `openspec validate --strict`.
- [ ] 6.8 **Ask for a screenshot.** Every claim in this file is a DOM measurement, and
  the thing being changed is how something looks. A measurement can prove nothing is
  clipped; it cannot prove the screen reads well. **This is the one box that stays open,
  and it is deliberate** — it cannot be closed from here

## 7. Measured, before and after

Declarations naming each step, across `src/styles/` and `src/theme/`:

| token | was | now | declarations before | after |
| --- | --- | --- | --- | --- |
| `--text-2xs` | 10px | **11px** | 41 | **26** |
| `--text-xs` | 11px | **12px** | 42 | **47** |
| `--text-sm` | 13px | **14px** | 34 | 34 |
| `--text-base` | 15px | **16px** | **5** | **15** |
| `--text-lg` | 18px | **20px** | 7 | 6 |
| `--text-xl` | 24px | 24px | **0** | **1** |
| `--text-2xl` | 32px | 32px | 3 | 3 |

| | Before | After |
| --- | --- | --- |
| Smallest text rendered anywhere | **10px** | **11px** |
| Smallest a simulation disclosure is set at | **10px** | **16px** |
| Disclosures sharing a token with a record id | **10 of 10** | **0** |
| Declarations at the two smallest steps | 83 of 132 (**63%**) | 73 of 132 (**55%**) |
| Steps defined but never used | **1** (`--text-xl`) | **0** |
| Headings inheriting body leading | 4 | **0** |
| Elements clipped, 30 configurations | — | **0** |
| Tests | 303 | 303 |
| Smoke checks | 186 | **188** |
| Contrast pairings | 230 @ 3.54:1 | **230 @ 3.54:1** |
| Baseline | unchanged | **`BASELINE UNCHANGED`** |

## 8. What was NOT done, and is worth doing next

**Spacing rhythm and alignment near-misses.** Measured while auditing type and left
alone deliberately, so that this change reverts cleanly if it has to before a pitch:

- Dispatch shares left edges at **891, 904 and 924px** — three columns within 33px of
  each other, none aligned. Housekeeping has **103 and 105**; Savings has **105 and 118**.
  A 2px misalignment is the classic signal that nobody drew the screen, and it is the
  kind of thing an evaluator registers without being able to name.
- `--space-5` is `1.5rem` and `--space-6` is `2rem`, a 1.33 step in a scale that is
  otherwise doubling. Worth checking whether the rhythm is being used or worked around.

**The density trade is real and is not measured here.** This surface gives back some
information-per-screen, and the justification is that the audience is a buyer in a room
with a borrowed projector rather than an operator at a desk. If this is ever built for
operators at desks, the floor is worth revisiting for that context — the tokens make it
one file to change, which is most of why they exist.
