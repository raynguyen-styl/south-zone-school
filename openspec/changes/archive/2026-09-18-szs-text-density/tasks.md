## 1. The primitive, alone, and the baseline re-measured

Built and merged on its own, so that if a figure moves later there is exactly one place to
look — the same discipline `szs-rehearsal-findings` used for the condition ordering.

- [x] 1.1 Add `src/ui/footnote.js` exporting `createFootnotes(mount, { label, notes })`, taking strings and never composing copy, so no UI text moves into a `ui/` module
- [x] 1.2 Render collapsed as one line: an `ⓘ` affordance, the label, the note count, and a chevron. `aria-expanded`, `aria-controls`, a real `<button type="button">`
- [x] 1.3 Expand in place on click, Enter and Space; collapse on the same control and on Escape
- [x] 1.4 Bound the expanded height and scroll past it, so no number of notes can push the evidence off screen. **Built as `--footnote-h-expanded: 22vh`, not as a pixel count** — the codebase already had `--band-h-expanded: 30vh` for exactly this problem, which answers design open question 2 with its own precedent. Smaller than the band: a footnote is never the more important of the two
- [x] 1.5 Style it from tokens only — no hex literal, no hardcoded space or font size
- [x] 1.6 Add its two colour pairings to `qa/wcag-contrast.mjs` in both themes
- [x] 1.7 Add `test/footnote.test.js` for the pure part: the label's count, and that the notes it is given come back unaltered
- [x] 1.8 Re-measure the baseline before anything consumes it

## 2. Savings — the calculator and the room list take the screen

Measured at 8 blocks, 1,690 characters, 488px. The most cluttered rail in the app.

- [x] 2.1 Keep the spread sentence and the booked-share sentence visible; they are findings, not disclaimers, and Build Brief §18 is why the spread in particular stays
- [x] 2.2 Shorten the tariff qualifier to one visible line that still says, in words, that the arithmetic is applied to simulated readings — **this is the Rule 1 risk in this change and the sentence is not optional**
- [x] 2.3 Move the empty-room counting rule, the utilisation basis, the trend window and the energy provenance into one disclosure
- [x] 2.4 Verify the rate field and the wasting-room list are both above the fold at 1280x720
- [x] 2.5 Measure the prose height before and after and record both figures. **Measured with one probe at one viewport, before and after: 488px → 190px, a 61% cut.** Five notes folded; the two findings, the no-camera promise, the money qualifier and a one-line provenance stayed

## 3. Housekeeping — the round takes the screen

- [x] 3.1 Move the ranking-basis paragraph into a disclosure beside the heading it explains
- [x] 3.2 Move the service-history assumption and the dispatch provenance into the same disclosure
- [x] 3.3 Verify the action list and **Raise the round** are both above the fold at 1280x720. Measured: button, list and the fifth row all in view
- [x] 3.4 Confirm every row still states its severity as a word with nothing expanded

## 4. Campus twin room panel — the readings take the panel

Two `condition-row__basis` blocks measured at 165px and 150px: the largest single blocks
in the application.

- [x] 4.1 Collapse each condition's regulatory basis behind its own affordance on that row. **The room panel went 470px → 140px, a 70% cut** — the two basis blocks were 165px and 150px, the largest single blocks in the application
- [x] 4.2 Keep the no-camera line visible — it is a promise about children in a school, not a disclaimer
- [x] 4.3 Shorten the out-of-hours booking note, keeping it visible
- [x] 4.4 Confirm the condition's own severity word and its reading stay visible with nothing expanded
- [x] 4.5 Confirm the work-order empty state still says what it means rather than showing a zero

## 5. Dispatch — the plan takes the screen

- [x] 5.1 Move the walking assumption, the stop-ordering basis and the schedule provenance into one disclosure
- [x] 5.2 Shorten the per-job alarm-origin sentence and **keep it visible on every job** — DoD 4, and a spec requirement in this change says it may be shortened and not collapsed
- [x] 5.3 Reduce the map's basemap note to one line without dropping the no-network claim
- [x] 5.4 Confirm the trade tabs, the stop list and the first job are all visible at 1280x720. Measured: tabs, map and first job in view; the stop list is a reachable scroller with 557px of travel and the page does not scroll

## 6. Portfolio — left alone, and checked

- [x] 6.1 Reduce the map's basemap note to one line, the same treatment as Dispatch
- [x] 6.2 Confirm the ranked row summaries are unchanged — they are the ranking's evidence and were measured at 26px each
- [x] 6.3 Confirm no row summary lost its room name, which is what the drill-down navigates by

## 7. Verification

Figures are the counts at the close of `szs-rehearsal-findings`. Each must rise or hold.

- [x] 7.1 `npm run verify` — 12 gates green, **297 tests, 0 failing** (289 at the close of `szs-rehearsal-findings`, plus 8 footnote cases)
- [x] 7.2 `qa/wcag-contrast.mjs` — **216 pairings**, up from 204, lowest 3.77:1. Six new pairings cover the trigger at rest, under the pointer, and the note text inside the panel, on the card, sunken and raised surfaces
- [x] 7.3 `npm run smoke` — **174 checks** against the built bundle, up from 161. Thirteen new: the fold shuts by default and states its count, the money keeps its qualifier, a keyboard alone opens it, the bound holds, Escape closes it, and on every rail the severity words, the no-report wording, the alarm origin and the no-camera promise all survive with nothing expanded
- [x] 7.4 `node baseline.mjs --check` — **`BASELINE UNCHANGED — every figure identical.`** A text change that moved a figure would be a bug
- [x] 7.5 Re-run the prose measurement on all five rails and record the before and after in this file
- [x] 7.6 Layout sweep at 1280x720, 1440x900 and 1600x1000 in both themes with **every disclosure on every rail expanded at once**: no page scroll in either axis, no panel over its 22vh bound, no console error. Thirty combinations, all clean
- [x] 7.7 Rule 6 — walked all five rails in both themes against the built bundle. Both containers that extend past the fold at 1280x720 are reachable scrollers (557px and 338px of travel), not clipped content

## 8. Open, and stated

- [x] 8.1 Whether a disclosure should stay open across a rail change — **answered: no.** Changing rail is changing subject, the same reasoning as the replay anchor. Verified in the sweep: every disclosure starts shut on arrival
- [x] 8.2 Whether the height bound should be a fraction of the pane rather than a fixed 160px — **answered: a fraction, `22vh`**, following `--band-h-expanded`. A pixel bound was written first and replaced before it shipped
- [x] 8.3 Whether the room panel wants one disclosure for all conditions rather than one per row — **answered: one per row.** A cistern refill band and a permissible-exposure limit are not the same kind of claim and must not arrive under one label. The label drops its count when it holds one note, so three rows read "Basis" three times rather than "Basis (1)" three times

## 10. Measured, before and after

One probe, one viewport, run against the same build before and after. The probe counts
every visible element whose own text runs to 55 characters or more and which has no child
carrying text of its own.

| rail | before | after | cut |
| --- | --- | --- | --- |
| Savings | 488px | **190px** | **61%** |
| Campus twin, room panel | 470px | **140px** | **70%** |
| Dispatch | 418px | **233px** | 44% |
| Housekeeping | 351px | **235px** | 33% |
| Portfolio | 125px | **78px** | 38% |

**Two of those figures understate the cut and one row is honest about it.** The probe cannot
tell a paragraph from a block of stat tiles whose labels happen to concatenate past 55
characters, so Housekeeping's 235px still contains 162px of stat tiles and the button, and
Dispatch's 233px still contains 83px of trade tabs. Counting only prose: Housekeeping went
189px to 73px and Dispatch 335px to 150px, both a 61% cut. The table reports the raw probe
rather than the flattering number.

Nine sentences moved behind four disclosures. None was deleted.

## 11. What the cut got wrong on the first pass, and how it was caught

**Five existing smoke checks failed, and every one of them was right.** The first pass moved
the walking assumption, the route-ordering basis, the service-history sentence and the
rolling-window extent into disclosures. Those checks exist because somebody had already
decided each of those claims must be *printed*, not merely reachable:

- the walking assumption qualifies an hours-avoided figure a contractor could bank, and its
  second half is a promise about the scope of their own inspection round
- "not a road route" prevents a contractor reading an ordered list of stops as a drive time
  this build cannot produce — a misreading prevented only on request is a misreading
- "modelled from a service history" is a Rule 1 word, not a methodology word
- a chart with no stated extent reads as a time series, and this build has none

Each now keeps a one-line visible qualifier with the full paragraph in the disclosure, which
is the pattern the money and the energy provenance already used. The cut was applied
inconsistently and the tests found it.

**A second defect, found by measuring rather than by looking:** `.footnote__panel { display:
flex }` overrides the user agent's `[hidden] { display: none }`, because a class selector
outranks it. Every panel was visible while `aria-expanded` said otherwise, and Savings
measured 505px — worse than the 488px it started at. Fixed with an explicit
`.footnote__panel[hidden]` rule.
