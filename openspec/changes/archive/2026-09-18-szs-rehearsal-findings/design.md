## Context

Five findings from a browser walk of the running build, three days before the pitch. The
proposal groups them A to E. This document is only about the three that need a decision
before anybody types: the replay anchor, where the worst-condition ordering should live,
and how a `viewBox` zoom keeps a marker legible. Groups C and E are mostly execution.

What exists today, and matters to all of it:

```
  main.js ──────────── the only module that reads a clock or a timer
     │                 drives store.tick(at) on the interval
     ▼
  store.js ─────────── depth(campusId): retained reports, saturating at
     │                 WINDOW = 24 (engine.js)
     │                 readingAt(state, offset, depth): offset reports
     │                 BEFORE THE NEWEST — 0 is live
     ▼
  campusTwin.js ────── holds `offset`, passes it down, repaints
     │                 "AN INDEX, NEVER A TIME" (line 136)
     ▼
  replay.js ────────── the range input; value === offset
```

The contradiction is entirely in the last two boxes. `offset` is measured *backwards from
the newest report*, and the newest report changes on every tick. Nothing is broken in the
store; the view is asking a relative question and printing an absolute answer.

Also relevant: `orderConditions()` lives in `src/ui/alertBand.js` and is the single
ordering of conditions in the application. `openCampus(campusId, roomId)` in `main.js`
already accepts a room, and `campusTwin.js:146` already opens the floor a requested room
is actually on. `createProjection(bounds, box)` returns `project()` and `metresPerUnit`;
`BOX` in `campusMap.js` is one frozen constant; `scaleBar(projection, maxUnits)` computes
the bar rather than hardcoding it.

## Goals / Non-Goals

**Goals:**

- A replay position that names a fixed report and keeps naming it while the estate keeps
  reporting, and that says in words when that report leaves memory.
- One ordering of conditions, consumed by every view that needs to know which condition
  at a campus is the worst — so a drill-down can never disagree with the alert band or
  the portfolio ranking.
- The same sentence for a sighted presenter and a screen reader, on both maps.
- Zoom and pan that keep severity legible as a shape, from tokens, with no dependency.

**Non-Goals:**

- No map library, no tiles, no routing service, no network request. The proposal records
  why, including that a fully offline Leaflet build is possible and was still refused.
- No change to any derived figure. `npm run smoke` and the rehearsal baseline must come
  back identical; if a number moves, the change is wrong.
- No persistence of the replay anchor across a reload or into the URL. Deliberate; see
  Decision 2's rejected alternative.
- No animation of the zoom. A tween is a second thing that can stutter on a projector.

## Decisions

### 1 — The store counts reports taken; the anchor is a report number

A monotonically increasing count of reports the platform has taken, exposed by the store
and incremented in `tick()`. The twin stores `anchor = reportsTaken - offset` at the
moment it leaves live, and thereafter derives `offset = reportsTaken - anchor` on every
repaint.

```
   BEFORE                             AFTER
   offset stored, now moves           anchor stored, offset derived
   ────────────────────────────       ──────────────────────────────────
   t0  offset 3   06:57               t0  anchor 3   06:57   "3 back"
   t1  offset 3   07:01               t1  anchor 3   06:57   "4 back"
   t2  offset 3   07:05               t2  anchor 3   06:57   "5 back"
       ▲ SAME LABEL,                      ▲ SAME MOMENT,
         DIFFERENT REPORT                   HONESTLY RE-LABELLED
```

**What holds still is the report and the stated instant — not the thumb**, and that
distinction was got wrong in the first draft of this document. `offset` has to GROW by one
per report, because that is what keeps it pointing at the same report; so the "N reports
back" count rises and the thumb travels toward the old end of the track. Measured in the
browser, parked for 21 reports: the stated instant held at `06:57` throughout while the
count went 3 → 21. Before the change the instant went `06:57` → `07:28` and the count sat
at 3 — the thumb moved *and* the content moved, which is the worse of the two.

There is no arrangement in which a fixed moment stays at a fixed pixel in a fixed-width
track whose span is growing, so the thumb's travel is the one honest thing about the
picture: the moment really is receding. Freezing the track at the depth it had when the
anchor was set would stop the thumb, and was rejected — it would make position 0 mean "the
report that was live when you scrubbed" rather than live, which breaks the Live button and
the word `LIVE` for the sake of a stationary pixel.

The count is not a clock and does not breach the rule that `main.js` alone reads one — it
is the same integer the history arrays are already indexed by, given a name.

**Aged out of the window is a stated state, not a clamp.** When
`reportsTaken - anchor >= depth`, the anchored report is no longer retained. The screen
says so in a sentence and returns to live. It does **not** clamp to the oldest retained
report, because that would show a different report under an unchanged label — precisely
the class of defect this whole change removes.

This is the best moment in the demonstration to answer Build Brief §15, which says replay
is free because every event lands in ClickHouse and instructs the team to expect that
question from an estates director and be ready to answer it live. The limit is reached on
screen, in words, and the answer follows from it.

**Alternatives rejected:**

- *Derive the count inside the twin from its own repaints.* Cheapest — no store change at
  all. Rejected: the twin is rebuilt when the presenter changes rail, so the count and
  the anchor would both reset, and the bug would come back the first time somebody
  glanced at Savings and came back.
- *Anchor by retained depth at scrub time* (`depth0 - offset0`). No new state anywhere.
  Rejected: correct only while the window is unsaturated. Once `depth` pins at 24 the
  history shifts underneath, so the arithmetic silently starts pointing at the wrong
  report — a bug that appears only after four hours of demo time and would not be caught
  in a rehearsal.
- *Pause the clock while scrubbing.* Trivial. Rejected: it freezes the live estate behind
  the replay, and the alert band's `SHOWING NOW — not the report being replayed` becomes
  a false statement about a frozen screen.
- *Drop the timestamp and print only "3 reports back".* Also trivial, and self-consistent.
  Rejected as a loss: the wall-clock time is what makes replay legible to an estates
  director, and §13 puts replay in the twin precisely so a trace is readable.

### 2 — The anchor is session state in the view, not in the URL

`main.js` already syncs `section`, `campus` and `room` to the URL so a reload mid-rehearsal
returns to the same place. The anchor is deliberately not added.

A URL is shareable and durable; a report number is meaningful only against a particular
run of a particular seed at a particular wall-clock moment. `?replay=37` reloaded twenty
minutes later would resolve to a different report, or to none — a deep link that lies.

**Alternative rejected:** *anchor in `main.js`, persisted to the URL.* It would buy one
real property — scrub back, visit Savings, return, still anchored. Worth having, and not
worth a deep link that cannot be honoured. If the property is wanted later it belongs in
`main.js` memory without a URL parameter.

### 3 — `orderConditions()` moves to `src/data/thresholds.js`

Group B needs the worst condition at a campus from three call sites. Today the single
ordering lives in `ui/alertBand.js`, so `ui/portfolio.js` and `ui/dispatch.js` would each
import a sibling view to find out what urgency means.

`thresholds.js` already owns severity. Severity ordering belongs with it, and
`alertBand.js` re-exports the name so every existing import keeps working — the same move,
for the same reason and with the same courtesy, as the timetable extraction at the close
of `szs-brief-parity`.

The move is made **on its own, and the rehearsal baseline is re-measured before anything
is built on it**, so later figure drift has exactly one possible cause.

**Alternative rejected:** *leave it in `alertBand.js` and import it from two views.* One
line cheaper and it works. Rejected because it makes the alert band a dependency of the
portfolio and the dispatch screen, and the next reader looking for "what does worst mean"
would have to already know to look in a band component.

### 4 — Zoom keeps markers at constant screen size

Zoom interpolates `viewBox` toward the pointer, not the centre — anchored zoom is what
every map does and what a presenter will expect from a trackpad.

A shrinking `viewBox` magnifies everything inside it, which would break two things the map
depends on. Marker radii are therefore rewritten on each zoom change by the current scale
factor, so a critical ring stays 13 *screen* units and the invisible 11-unit hit target
stays reachable:

```
   viewBox 1000 wide   →  r = RADIUS.CRITICAL          = 13
   viewBox  250 wide   →  r = RADIUS.CRITICAL × 0.25   = 3.25 user units
                          ... which is still 13 on screen
```

Severity is a shape before it is a colour (DoD 5); a shape that grows into a blob at 4x
zoom stops being one. Strokes get `vector-effect="non-scaling-stroke"` for the same
reason.

The scale bar is recomputed at each level, because `scaleBar()` reads `metresPerUnit` and
the metres per *screen* unit changes with the zoom. A bar that kept its caption while the
picture grew would be the only wrong measurement on the screen.

Pan is clamped so the padded zone bounds cannot leave the frame, and zoom-out is clamped
at the full zone. There is a reset control and a key for it. Arrow keys are free on both
rails that hold a map — the global handler only routes arrows to replay when the mounted
section exposes `scrub`, which Portfolio and Dispatch do not.

**Alternatives rejected:**

- *A CSS `transform: scale()` on the SVG element.* Far simpler. Rejected: it scales
  stroke widths and text, so the scale bar caption, the stop badges and the severity
  shapes all distort, and the hit targets move out from under the pointer.
- *Animate the `viewBox` transition.* Rejected: nothing about a stutter on an unknown
  projector is worth the polish.

### 5 — The caption is a reserved slot, and it is the same string

Both maps gain a caption line beneath the plan carrying exactly what `markerLabel(row)`
already returns and already serves as the marker's `aria-label` — name, cluster, severity
word, and the counts.

Two consequences worth stating. A sighted presenter and a screen reader receive the same
sentence, which on a screen audited for DoD 5 is a property rather than a coincidence.
And the slot's height is reserved, so nothing below the map moves when the pointer enters
it.

**Alternatives rejected:**

- *An SVG `<title>` child.* Three lines, works everywhere. Rejected: it is an OS tooltip
  in the OS font at the OS colours, so it cannot come from `tokens.css`, it waits about a
  second, and it never appears for a keyboard user.
- *A floating label pinned to the marker.* Styleable and instant. Rejected on the
  roster's own geometry: four pairs of campuses sit closer than the 11-unit hit radius and
  two pairs are genuinely co-located, a primary and a secondary sharing one address — so
  the label would overlap its twin or clip off the edge of the map exactly where the
  estate is densest.

### 6 — The coastline is real or it is absent

Group E draws geography, and geography is one of the few things in this build that is not
ours to invent. The dataset must be a public one — Singapore Land Authority / data.gov.sg
publish planning-area boundaries; OpenStreetMap publishes coastline — committed to the
repository with a provenance constant naming the source and its licence, following the
pattern every other module in `src/data/` already uses.

A simplified coastline is preferred over planning-area polygons: 48 markers over 50-odd
filled subdivisions is noise, and the outline is what makes the zone recognisable.

**If the dataset is not obtained and verified, the group is dropped** and the map keeps the
sentence it already carries admitting the coastline is absent. A hand-drawn approximation
under five-decimal-place school coordinates would be the one untrue thing on the screen,
and an FM contractor bidding on MOE campuses is exactly the reader who would notice.

## Which DoD criteria this serves, and how it shows

| Group | Criterion | Demonstrated on screen by |
|---|---|---|
| A | None directly — it serves Build Brief §13 (*nothing is presented as live that is not*) and Rule 1 | Scrubbing back and talking for a minute: the timestamp does not move. Then letting the window run out: the screen states the limit and returns to live. |
| B | **6** — portfolio ranking matches a manual walk-through | Clicking the top-ranked row lands in the room its own summary named, on that room's floor. The drill-down and the ranking cannot disagree because both read one ordering. |
| B | **4** — work order never conflated with an alarm | The room the click lands on shows its condition and its work order as separate things, which is the existing panel doing its job at the end of a path that now works. |
| C | **5** — WCAG AA, severity stated as a word | The caption states the severity word, and it is the identical string the screen reader receives. Contrast for the slot is added to the `wcag-contrast` pairings in both themes. |
| D | **5** — legible on a projector | Zooming to a cluster keeps the ring, disc, hollow disc and dashed edge distinguishable, and the scale bar re-reads correctly at each level. |
| E | None | Legibility only. It adds no claim and is gated on real data. |

## What stays simulated or stubbed

- **The 24-report window is the stub, and Group A makes it visible.** `WINDOW = 24` is
  browser memory, not history. Every other screen already says so; the new aged-out
  sentence is the first place the platform reaches the limit rather than describing it.
- **Distances stay straight-line.** Groups D and E change the picture, not the
  arithmetic, and `ROUTE_BASIS` keeps saying so. This is the reason Group E draws a
  coastline and not roads: roads under an unchanged straight polyline would make an
  honest number read as a driving distance.
- **Every reading and every condition remains generated in the browser** from the seed.
  Nothing in this change moves a figure, and the rehearsal baseline is the check.
- **Real in this change**: the 48 campus positions, and the Group E geometry if it ships.

## Risks / Trade-offs

- **The `orderConditions()` move silently changes an ordering somewhere** → make the move
  alone, run `npm run verify` and re-measure the rehearsal baseline before writing any
  Group B code. Re-export from `alertBand.js` so no import breaks.
- **The anchored replay starts to disagree with the alert band** → the band already says
  `SHOWING NOW — not the report being replayed` and that statement gets *more* true under
  an anchor, not less. Pin it with a test: scrubbing must change no condition and no work
  order, which `test/replay.test.js` already asserts and must keep asserting.
- **Group B changes the selection the smoke walk depends on** → `qa/smoke.mjs` drives a
  DoD 4 walk that relies on a particular room being selected. A probe that changes the
  selection has already broken this once in `szs-brief-parity`; capture and restore the
  selection, and run `npm run smoke` before Group C starts.
- **Zoom plus the 1-second repaint fight each other** → `main.js` repaints on an interval,
  and `map.update(rows)` must not reset the `viewBox`. The zoom state lives outside the
  data path, and a test parks a zoom level across several ticks.
- **The caption slot reintroduces the vertical-space problem just solved** → the height is
  reserved and measured at 1280x720, 1440x900 and 1600x1000 in both themes, the same
  sweep that closed the last change.
- **Group E's dataset has a licence** → data.gov.sg and OpenStreetMap carry different
  attribution obligations. Read the licence before the file is committed, and put the
  attribution where the provenance constant already goes. If the licence is unclear, drop
  the group; it is the least valuable of the five.
- **Five groups three days out is more than fits** → they are independent and ordered by
  pitch risk. A, B and C are the Monday line. D and E are explicitly droppable, and
  dropping them leaves the build in a shippable state.

## Migration Plan

No data migration; there is no persistence. The rollback for any group is a revert of that
group's commits, because each group is independent:

1. Extract `orderConditions()` alone. Verify. **Re-measure the baseline.**
2. Group A, with its tests. Verify, smoke, walk the replay by hand.
3. Group B, with its tests. Verify, smoke — the DoD 4 walk especially.
4. Group C. Verify, smoke, contrast, and the measured layout sweep in both themes.
5. Group D. Verify, smoke, and a zoom held across repaints.
6. Group E only if the dataset is in hand and its licence is read.

Rule 6 applies at every step: a green build is not a working system, so each group ends
with the demo booted and the affected screens walked.

## Open Questions

1. **Does the anchor survive a rail change?** Decision 2 says no, on purpose. If a
   rehearsal shows a presenter losing their place by glancing at Savings, the fix is
   anchor state in `main.js` — still without a URL parameter.
2. **What exactly does the aged-out sentence say?** It has to be readable aloud and it has
   to name the limit and the delivered answer in one breath. Worth drafting against the
   §15 wording before it is typed.
3. **Is the coastline dataset obtainable, and under what licence?** Unresolved and
   unresolvable from inside this repository — it needs a fetch and a licence read. Group E
   does not start until it is answered.
4. **Should a Dispatch marker open its first job's room, or the campus's worst condition's
   room?** The proposal says the first job, because the screen is a route and the stop is
   a job. It is a defensible coin-flip and the spec should state which, so the smoke check
   can assert it.
