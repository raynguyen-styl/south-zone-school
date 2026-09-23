# Design — szs-operator-surface

## 1. Where the persistent chrome goes

Today the frame is a top navigation bar carrying six things — identity, a scope sentence, a
mode control with a heading and two descriptions, a mode chip, four counts and a theme
button — plus a 96-pixel rail carrying four areas, plus a credit line under the stage.

It becomes two regions with one job each.

**The rail is what does not change.** Identity at the top, the four working areas in the
middle, session controls at the foot: the data source, the control board and the theme.
Those three belong together because they are the three things that are true of the session
rather than of the screen, and a reader looking for "how do I change what I am looking at"
should find them in one place rather than in two corners.

**The top strip is what does change.** The open counts, the source chip, the Sources
control. Nothing in it is standing prose.

The mode control moves out of the navigation bar, which means the live requirement *The
mode control lives in the navigation bar and is the only one* is modified rather than
deleted. The part that was load-bearing was **one**, not **where**: a buyer who finds two
mode controls has to ask which one won. The modified requirement keeps the count and drops
the address.

**Alternatives rejected.** Leaving the mode control in the top strip and only deleting the
`Source` heading and the `· showing` suffix would have been a two-line change. It leaves the
control stranded in a strip that now carries nothing else persistent, and leaves the reader
with two places to look for session state. The removals the user asked for are symptoms of
the split, not of the labels.

Putting the counts in the rail as well, and deleting the top strip entirely, was the other
option. The counts are already in the rail as badges; a second copy is what the current
navigation bar does and it is redundant there too. But the source chip has to be visible on
every tab without interaction, and a chip alone does not justify a region — so the strip
survives carrying the counts in their expanded, labelled form, which is the form that
answers *what is waiting* rather than *how many*.

## 2. The disclosure, shortened but not weakened

Working-agreement rule 1 and `qa/disclosure.mjs` require that every screen states where its
numbers came from, without interaction. The current implementation satisfies that with a
paragraph. The requirement is satisfiable with a clause.

| Mode | Chip, always visible | Full sentence, one interaction away |
| --- | --- | --- |
| Demo | `Generated in this browser · no sensor is installed` | the existing sentence, unchanged |
| Live | `Read from the API · {host}` | the existing sentence, unchanged |
| Stopped | `The stream has stopped · nothing here is current` | the existing sentence, unchanged |

Both strings are composed in `src/data/sources.js`, which is already the one place the
sentence is composed and already carries the phrases `qa/disclosure.mjs` greps for in the
built bundle. The chip is a second projection of the same data, not a second source of
truth, so the two cannot drift.

This also retires the separate mode indicator. `Demo · in this browser` and `Readings are
generated in this browser` were the same fact stated twice, in two regions, in two
registers. One chip states it once.

**Alternatives rejected.** Making the disclosure a hover-only tooltip, as the earlier text
pass did for the orientation copy, would satisfy the letter of "the screen says so" and not
its purpose: a screenshot of a hover state does not exist, and the artifact most likely to
leave the room is a screenshot. The chip is in every screenshot.

## 3. Attribution, and why it cannot simply go

Three attributions are on screen today and two of them are licence conditions.

| Source | Licence | Obligation |
| --- | --- | --- |
| Building footprints | OpenStreetMap, ODbL | attribution required |
| Planning-area boundaries | URA Master Plan 2019 via data.gov.sg, Singapore Open Data Licence 1.0 | attribution required |
| School crests | published by MOE on SchoolFinder, not openly licensed | attribution is the minimum, and the reason the crests are drawn small and never as a product mark |

A persistent `Sources` control, present at every altitude, opening a panel that names all
three plus the package provenance for whatever is currently drawn. This is how every
commercial mapping surface discharges the same obligation, and it is a stronger disclosure
than the current line, which names two of the three and is only on the estate.

The package provenance sentence — *Building footprint from OpenStreetMap (ODbL). Synthetic
layout inside it…* — stays inline on the school and room altitudes, because it is not an
attribution, it is the statement that everything inside the footprint is generated. That is
rule 1 again, at the altitude where the generated thing is drawn.

**Alternatives rejected.** Moving attribution into the exported CSV only. The export already
carries it, and a licence obligation discharged only in a file nobody opens is not
discharged.

## 4. Inspect and zoom, separated

The twin currently has one gesture. `select()` changes the selection; the repaint notices
the place key changed and flies the camera. So looking is committing, and the establishing
shot is unreachable once left.

Three gestures instead, at every altitude:

| Gesture | Effect |
| --- | --- |
| Pick a thing's body | select it, frame it, show its overview |
| Pick its inspect control | open its detail, camera unchanged |
| Pick **Reset view** | return to the establishing shot for the current altitude, selection unchanged |

The inspect control is drawn on the thing itself — in the CSS2D label that already exists
for every pickable object, as a second element beside the name. That is why it can be
seamless: the label is already positioned, already themed, already keyboard-reachable, and
already the thing the reader is pointing at.

Detail is a panel state, not a camera state, so `framedKey` is unaffected by opening one.
`builtKey` is unaffected too: a detail panel is DOM, not geometry. Both invariants from
`szs-twin-rebuild` survive untouched, which is the test of whether this design fits the one
it is extending.

**Reset view** is `current.overview()` with `framedKey` cleared. It is a button in the
stage's corner rather than a keystroke, because a presenter's hands are on a trackpad and a
keystroke nobody can see is not a feature in a pitch.

**Alternatives rejected.** Double-click to inspect, single to zoom. Undiscoverable, and on a
projector at four metres nobody can see which one the presenter did. Modifier-click: same
problem, plus it is not reachable from a keyboard without a second mechanism.

## 5. Why "Rooms needing attention" goes

The section list is already ordered worst first, by the platform's roll-up. The rooms list
underneath it filtered the same roll-up to `needsAttention` and ordered it the same way.
Two orderings of one fact, and the filter meant a room that is fine had no row at all — so
the only way to look at a healthy room was to find it in three dimensions and click its
mass, which is the gesture that was not wired.

It becomes one list of every room in the open section, worst first, each with its inspect
control. Definition of Done criterion 6 is that the ranking matches a physical walk; a walk
does not skip the rooms that are fine, it passes them.

## 6. The device detail card

What a device row can answer today: what it is, what it reads, whether it is healthy. What
anybody asks next: and what is it supposed to be, and when did we last hear from it, and how
fast did that get here, and has it been doing this all morning.

The card carries seven things, all of them already in the platform and none of them new
judgement:

1. type, measure, unit, and the room it is in
2. the current reading, or the absence, never a zero
3. the limit, its authority and its published basis, read from `src/data/thresholds.js`
4. reporting interval, missed reports, and reports remaining before silence
5. **the measured delivery figure** for the most recent report
6. **a trend**, drawn only from held history, stating how deep that history is
7. **an event log**, alarms and work orders ordered together and never merged

Items 5, 6 and 7 are requirements carried out of `szs-twin-rebuild`, which specified them
and did not build them. They are built here because the device detail is the surface all
three were specified against.

**The delivery figure is measured, and only the measured hop is marked measured.** The
envelope has carried `emittedAtMs` from both producers since `szs-twin-rebuild` —
`demoTransport` stamps it from the browser's clock, `api/index.js` from the server's — and
the store keeps the newest on `stream.emittedAtMs`. Nothing displayed it. The card states
the one hop that was measured, host-emit to store-receive, as measured; `DELIVERY_HOPS` in
`src/data/latency.js` supplies the budget for the hops a prototype with no sensor cannot
measure, marked as budget. Two words, never summed into one figure that implies more
measurement than happened. This is Definition of Done criterion 1, on screen, for the first
time.

**The trend is not a chart of what the platform wishes it had.** It draws the reports held
in this session and says how many that is. In Demo that is the tab's history; in Live it is
what the API returns. A device with two reports draws two points and says "2 reports held",
rather than interpolating a curve.

## 7. Auto-assign

**It proposes; a person commits.** Auto-assign fills every unassigned job with a proposal
and shows the reasoning per job. Nothing is written until the operator accepts, and a single
job's proposal can be overridden or dismissed before that.

The rule, in `src/platform/`, beside the eligibility rule it reuses:

1. eligible only — the existing `assignWorkOrder` refusals, unrelaxed: right trade, covers
   the school's cluster, on shift before the job is due
2. among the eligible, the caretaker with the most remaining capacity
3. ties broken by fewest overdue, then by identifier, so the proposal is deterministic and
   `qa/determinism.mjs` can hold it

Remaining capacity needs a ceiling, so `src/data/caretakers.js` gains a declared `capacity`
per caretaker — how many open jobs that person is rostered to carry. It is data, it is
illustrative like the rest of that file, and the screen says so with the same provenance
sentence that already covers it.

**A job with no eligible caretaker is left unassigned and says why.** That is the case the
feature exists to make visible: an auto-assign that always succeeds has hidden the
understaffed cluster, which is the finding the supervisor most needed.

**It never touches an alarm.** Rule 4, at the surface that most invites breaking it — a
control that fills a board in one press is exactly where an alarm would get swept along.
`qa/no-conflation.mjs` is extended to press it against a board holding both.

**Alternatives rejected.** Round-robin: simpler, deterministic, and assigns work to somebody
already holding six jobs while somebody else holds none, which is the opposite of the
argument. Nearest-caretaker by distance: we have school coordinates but no caretaker
positions, so it would require inventing one, and an invented position driving a visible
decision is the kind of fiction this project does not ship.

## 8. Trade colour

Five trades, five colours, defined in `src/theme/tokens.css` and redefined for the light
theme, like every other colour in the product. Read into three.js at scene build where a
scene needs them.

Three rules:

- **Never the only signal.** The trade word is beside the colour on the roster, on a job, on
  an issue and on a calendar entry — the same rule severity follows, for the same reason.
- **Never borrowed from severity.** A trade colour that reads as amber next to a WARNING
  badge would make a plumbing job look urgent. The two palettes are audited to stay
  distinguishable from each other, not only from their backgrounds.
- **AA in both themes**, added to `qa/wcag-contrast.mjs`.

The caretaker monogram is initials on a disc filled with the trade colour. Not a photograph;
not a generated face. These are invented people shown to a contractor who employs real
caretakers, and a plausible face is the point at which an illustrative roster starts to look
like exported staff data.

## 9. The calendar grid

A month grid, weeks as rows and days as columns, with a week view beside it. Visits sit in
day cells coloured by trade and labelled with the trade word. Drawn with CSS grid; no
library.

**It is still not padded to look busy.** A month with four visits draws four visits and 24
empty days. The existing reasoning stands — a reader checks a calendar by scanning for
density, so a calendar populated to look alive is the most convincing kind of fiction — and
a grid makes the emptiness more visible than a list did, which is correct rather than a
problem.

The move control survives the redesign: a visit that has not raised a work order can still
be moved, and one that has still cannot.

## 10. Routes, stops and the parts manifest

Carried from `szs-twin-rebuild`. Open work groups into one stop per school and one route per
trade. Stops are ordered by straight-line distance from the first, computed from the roster's
real coordinates, **and the screen says that is what it is** — a straight line is not a
driving route, and a board that implies it has drive times has claimed a routing engine we
do not have. Each route carries a parts manifest summed by part across its stops, because
the argument is that the van is loaded once.

## 11. Where the topic goes

`topic-contract`'s live requirement *A room drill-down displays its own topic* was written so
a technical evaluator could verify the ordering rule on screen. That purpose survives; its
placement does not. The topic moves into an **Integration** disclosure inside the device
detail card, alongside the payload shape — closed by default, on the screen an integrator
opens, and off the four surfaces a supervisor uses.

`device-management`'s scenario *Every row carries the topic its device publishes on* is
removed outright. A column of topic strings across every device in the estate is the
implementation as furniture.

`qa/topic-contract.mjs` is unaffected: it validates generated topics, not rendered ones.

## 12. Verification

A gate is an argument, not an assertion.

- `qa/disclosure.mjs` — extended to require the chip's phrases as well as the sentence's, so
  shortening the disclosure cannot become removing it.
- `qa/attribution.mjs` — **new**. Boots the built bundle, opens the Sources panel at every
  altitude and asserts OpenStreetMap, ODbL, URA Master Plan 2019 and MOE SchoolFinder are all
  named. A licence obligation that can be deleted by a layout change needs a gate.
- `qa/no-topic-literals.mjs` — extended to fail on a topic string rendered anywhere outside
  the device detail's Integration disclosure.
- `qa/no-conflation.mjs` — extended to press auto-assign against a board holding both
  ledgers, and to open a device's event log, asserting neither moved the other.
- `qa/wcag-contrast.mjs` — extended to the five trade colours in both themes, and to assert
  each is distinguishable from every severity colour.
- `qa/scenario-coverage.mjs` — extended to drive the hierarchical picker rather than the flat
  one, so the new selection path is what the 32 tiles are fired through.
- `qa/smoke.mjs` — updated in step with every removal. The assertions on the credit line and
  the standing sentence move to the Sources panel and the chip; they are not dropped.

And rule 7: `docker compose up`, both modes, every tile, the third school onboarded, both
themes, walked.
