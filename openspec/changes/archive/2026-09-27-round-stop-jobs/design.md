# Design — round-stop-jobs

## Context

`roundsSection` in `src/ui/views/operations.js` draws one card per trade from `routesFor`
(`src/platform/ledgers/routes.js`). Each stop already carries `stop.jobs`, the open work
orders of that trade at that school. The view printed only their count. The Operations view
is rebuilt on every repaint (`mounted.render()` from `src/main.js`), so any open/closed state
has to live in the view's closure, not in the DOM.

## Decisions

### A stop is a native `<details>` disclosure

The stop line is the `<summary>`: position, school, job count, and the words *Show jobs* /
*Hide jobs*. The list of jobs is the body. `<details>` is keyboard-operable, announces its
expanded state to assistive technology, and needs no script to open — which makes it the
easiest thing on the panel to understand and the hardest to break. The calendar's visit chips
already use it, so the screen has one idiom for "open this to read more".

### The open stops survive a repaint

The view holds a `Set` of open stop keys, `${trade}:${campusId}`, updated from each
disclosure's `toggle` event and read when the round is redrawn. Without it, a stop the reader
opened would close on the next report — a few seconds at demonstration speed. A key whose stop
has left the round is simply never drawn again; nothing prunes it, and nothing needs to.

### A listed job reads as a sentence, not a row of fields

Two lines per job: what it is, then `Room · Priority · Assigned to X` (or *Not assigned
yet*), with *Overdue* as a word when it is. Parts follow as `Needs: 2 × washer` when there are
any; a job with none prints nothing about parts rather than a zero. The words are the board's
own (`priorityLabel`, the caretaker's name, the same room identifier), so a reader moving from
round to board meets the same vocabulary.

Per-job parts reuse the platform's summing: `manifestOf` in `routes.js` is exported and called
with the one job, so a job's parts and the round's manifest cannot disagree about how a part
is named or counted.

### Two ways out of a job, and no controls in it

*Show on the work board* finds the job's row by `data-job-id`, scrolls it into view and
focuses it (`tabindex="-1"`, with a focus ring from the tokens). *Open the room* is the same
`select()` call the board's row makes. Assign, start and close are not repeated on the round:
one job, one place to change it.

### The mark on the followed row is held by the view, not by focus

Focus alone does not survive: the next report rebuilds the board and the focused row with it.
The view keeps `followedJob`, draws `data-followed` on that row every time it is rebuilt, and
puts focus back when it was there before the rebuild. Any other pointer press on the panel
clears it. The ring is drawn from the attribute rather than `:focus`, because focus set by
script after a pointer click is not focus-visible.

### The panel's rows size to their content (a defect found on the way)

Walking this change found that the work board was already clipped before it: `.jobList`
carries `overflow: hidden` to round its corners, which makes it a scroll container, and a
fixed-height grid shrinks a scroll container's row to fit. With 21 open jobs the list was
187 px of its 2 516 px and `.ops__body` never scrolled, so about three jobs could be reached
and *Show on the work board* could not bring a later row into view. `.ops__body` now sets
`grid-auto-rows: max-content`, so sections keep their height and the panel scrolls.
`.analysis__body` shares the rule that caused it but scrolls today (1 555 px of content in an
876 px view) and is left alone.

## Alternatives rejected

- **Link each stop to the work board filtered to that school and trade.** Cheaper — one
  button — but it takes the reader away from the round they were reading, and the board has
  no filter by trade to land on. The feedback asked to see the jobs from the round.
- **A modal or side panel for a stop.** A second surface to open, close and keep in step with
  repaints, for content that fits inline in two lines per job.
- **Repeat the work board's controls inside the stop.** Would make the round a second board;
  a job assigned in one place and read in another is how two views drift apart.
- **Drop `overflow: hidden` from `.jobList`.** Fixes the clipping but loses the rounded
  corners on the one card holding the list, and leaves every future section in the panel open
  to the same shrink; fixing the grid fixes the cause.
- **Double-click to open.** The feedback said "double click into", meaning drill down. A
  double-click is undiscoverable, has no keyboard equivalent and fights text selection; a
  single activation of a disclosure is what people expect.

## Simulated or stubbed

Nothing new is simulated. The jobs are the ledger's work orders in either mode; rooms, parts
and caretakers remain authored data under `src/data/`.

## Definition of Done criteria served

- **4 — Work order and alarm never conflated.** The stop lists work orders only; no alarm
  appears in it and no control on it touches one. Demonstrated by opening a stop that holds
  a job raised from a condition: the job is listed, the condition stays in *Issues*.
- **5 — WCAG AA, severity as a word.** The disclosure is keyboard-operable and states its
  state in words (*Show jobs* / *Hide jobs*); overdue is a word, not a colour; the trade stays
  a colour and a word on the card.
