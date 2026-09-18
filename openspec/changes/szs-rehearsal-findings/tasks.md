## 1. The ordering moves, alone, and the baseline is re-measured

Design decision 3. Made on its own so that later figure drift has exactly one possible
cause — the same discipline the timetable extraction used at the close of
`szs-brief-parity`.

- [x] 1.1 Move `orderConditions()` and `SEVERITY_ORDER` from `src/ui/alertBand.js` to `src/data/thresholds.js`, keeping the doc comment about the total order verbatim
- [x] 1.2 Re-export `orderConditions` from `src/ui/alertBand.js` so every existing import keeps working, with a comment saying why the name stayed reachable
- [x] 1.3 Add a `leadConditionAt(conditions)` helper beside it — the worst non-no-report condition, falling back to the worst of all, or null. Pure, so the empty case is testable without a campus. Named for what it selects rather than `worstConditionAt`, because implementation showed "worst in the ordering" and "what the row leads with" are two different conditions on a campus with both a silence and a breach
- [x] 1.4 Run `npm run verify` — 12 gates, 259 tests — and confirm nothing moved
- [x] 1.5 Run `node baseline.mjs --check` and confirm `BASELINE UNCHANGED` before writing any code that depends on this move

## 2. Group A — replay anchors when it leaves live

Spec: `trace-replay`. Design decisions 1 and 2.

- [x] 2.1 Add a monotonic count of reports taken to `src/state/store.js`, incremented in `tick()` and exposed as a reader; it is an integer, not a clock, so `main.js` keeps its monopoly on time
- [x] 2.2 In `src/ui/campusTwin.js`, replace the stored `offset` with a stored anchor report number, deriving `offset = reportsTaken - anchor` on every repaint
- [x] 2.3 Set the anchor when the view leaves live; clear it when it returns, from the Live button, from Escape and from the local Escape handler in `replay.js`
- [x] 2.4 In `src/ui/replay.js`, let an arriving report extend the range at the live end without moving the thumb — the value is derived from the anchor, never written from the tick
- [x] 2.5 Make the stated instant the instant of the anchored report, so the timestamp changes only when the presenter moves the control
- [x] 2.6 Add the aged-out state: when `reportsTaken - anchor >= depth`, return to live and state in one sentence that the replayed report has left memory, how many reports this build holds, and that the delivered platform replays any day from its history store
- [x] 2.7 Confirm the aged-out path never substitutes another report under the old label — it returns to live, it does not clamp
- [x] 2.8 Write `test/replayAnchor.test.js`: the anchor arithmetic as a pure function, that N further reports leave the shown readings identical, that the range grows at the live end, that the stated instant is the anchored report's, and the aged-out transition at exactly the window boundary
- [x] 2.9 Confirm `test/replay.test.js` still passes unchanged, especially that scrubbing changes no condition and no work order
- [x] 2.10 Boot the demo and walk it: scrub back three reports, talk for a minute of demo time, confirm the thumb and the timestamp are where they were left; then let the window run out and read the sentence aloud

## 3. Group B — a ranked thing opens the room it names

Spec: `condition-drill-down`.

- [x] 3.1 In `src/ui/portfolio.js`, resolve the lead condition for a row through `leadConditionAt()` and pass its room to `onActivate`; `rowSummary()` now calls the same function, so the text and the destination cannot disagree
- [x] 3.2 Widen the portfolio's `onActivate` contract to `(campusId, roomId)` and wire it to the existing `openCampus(campusId, roomId)` in `src/main.js`, which already opens the floor the room is on
- [x] 3.3 Give the portfolio map marker the same destination as the row for the same campus, so the two cannot disagree
- [x] 3.4 In `src/ui/dispatch.js`, resolve a stop's first job in visiting order and pass its room, per design decision noted in open question 4
- [x] 3.5 Handle the no-condition and no-room-bound-job cases: open with nothing selected and let the panel say so — no arbitrary selection, no printed zero
- [x] 3.6 Confirm `syncUrl()` carries the room, so a reload mid-rehearsal returns to the same room
- [x] 3.7 Write `test/drillDown.test.js`: the room a row resolves to equals the room its own summary names, for every campus in the estate; the destination is stable across repeated resolutions; a campus with no condition resolves to null
- [x] 3.8 Assert in the same file that resolving a drill-down acknowledges nothing, opens no work order and leaves `store.ranked()` byte-identical
- [x] 3.9 Extend `qa/smoke.mjs` to click the top-ranked row and assert the room panel shows the room the row named — capturing and restoring any selection the DoD 4 walk depends on, because a probe that stole it has broken this suite once before
- [x] 3.10 Boot and walk: portfolio row, portfolio marker, dispatch marker; then the alert band chip, to confirm the path it already had still works

## 4. Group C — the maps say what is under the pointer

Spec: `map-legibility`, first two requirements.

- [x] 4.1 Add a caption region to `createCampusMap`, beneath the plan, with a reserved height so nothing below it moves when the pointer enters the map
- [x] 4.2 Write `markerLabel(row)` into the caption on hover and on keyboard focus, and clear it on leave and blur — the same string already served as the marker's accessible name
- [x] 4.3 Confirm the caption is not announced twice to a screen reader: the sentence already exists as the marker's accessible name, so the caption is decorative to assistive technology
- [x] 4.4 Pass `onHighlight` from `src/ui/dispatch.js`, which currently passes none, and cross-highlight the hovered stop in the route panel
- [x] 4.5 Add the reverse direction on dispatch: hovering or focusing a stop in the route panel highlights its marker
- [x] 4.6 Style the caption from existing tokens only, and add its foreground/background pairing to `qa/wcag-contrast.mjs` in both themes
- [x] 4.7 Write `test/mapLegibility.test.js` for the pure part: that `markerLabel()` states the severity word for each of CRITICAL, WARNING, NORMAL and STALE, and that it names the campus and cluster
- [x] 4.8 Run `npm run verify` and confirm `wcag-contrast OK` with its pairing count increased, not merely still passing
- [x] 4.9 Re-run the measured layout sweep at 1280x720, 1440x900 and 1600x1000 in both themes, and confirm zero page scroll and zero clipping where the last change left them

## 5. Group D — the maps zoom and pan

Spec: `map-legibility`, third requirement. Design decision 4. Droppable.

- [x] 5.1 Hold zoom and pan as a `viewBox` rectangle inside `createCampusMap`, outside the data path, so `update(rows)` cannot reset it
- [x] 5.2 Implement anchored zoom — the point under the pointer stays under the pointer — clamped so zooming out stops at the padded zone bounds
- [x] 5.3 Implement pan, clamped so the estate cannot leave the frame
- [x] 5.4 Hold marker size on the glass across zoom levels, so severity stays the same apparent size and the pointer target stays reachable. Built as one `scale(k)` appended to each marker group's existing `translate`, rather than as a rewrite of individual radii — the ring, the dot and the invisible hit target are already children of that group, so one attribute holds all three and there is no per-element bookkeeping to drift. Measured: a marker is 9.72 px at the zone and 9.72 px at eight times
- [x] 5.5 Add `vector-effect="non-scaling-stroke"` wherever a stroke carries meaning — the critical ring, the stale dash, the route polyline
- [x] 5.6 Recompute the scale bar at each zoom level, so the bar and its caption continue to agree
- [x] 5.7 Add keyboard zoom, keyboard pan and a reset control with a key, checking that arrows do not collide with the global replay handler on the two rails that hold a map
- [x] 5.8 Add a check that a zoom level survives several repaints, and that a zoomed map still has 48 markers and a correct scale bar. **Both went into `qa/smoke.mjs` and neither could be a `node --test` case:** `createCampusMap` needs a DOM, a layout and a real `getBoundingClientRect`, and the two properties that matter are measurements — a marker's size on the glass, and a `viewBox` surviving an arriving report. The block navigates with `interval=1` on purpose, because at the default ten minutes no report would arrive inside the window it waits and the check would pass having measured nothing
- [x] 5.9 Boot and walk on both rails, including a zoom held while the estate reports

## 6. Group E — the zone gets a coastline

Spec: `map-legibility`, fourth requirement. Design decision 6. **Blocked and droppable.**

- [ ] 6.1 **BLOCKED — needs a fetch and a licence read, which cannot be done from inside this repository.** Obtain a public Singapore coastline dataset and read its licence. data.gov.sg / Singapore Land Authority and OpenStreetMap carry different attribution obligations. Whoever runs this is the person with network access — flag to the user before starting the group
- [ ] 6.2 If the licence is unclear or the data cannot be verified, **stop here and drop the group**; the map keeps the sentence it already carries admitting the coastline is absent
- [ ] 6.3 Simplify the geometry to what is legible at this scale, keeping the file small enough to bundle, and commit it under `src/data/`
- [ ] 6.4 Add `src/data/coastline.js` with a `COASTLINE_PROVENANCE` constant naming the dataset and its licence, following the pattern every other module in `src/data/` uses
- [ ] 6.5 Render it as SVG paths through `projection.project()`, beneath the marker layer, so the outline and the markers cannot disagree about where a place is
- [ ] 6.6 Style it so no part can be mistaken for a severity mark, and keep the severity marks the only coloured signal on the map
- [ ] 6.7 Put the licence's required attribution with the map, and remove or reword the existing sentence about the coastline being absent
- [ ] 6.8 Add the coastline's pairing to `qa/wcag-contrast.mjs` in both themes, and confirm no marker state became harder to distinguish against it

## 7. Verification

Concrete counts, so a pass is a measurement rather than an impression. Figures are the
counts as of the close of `szs-brief-parity`; each must rise or hold, never fall.

- [x] 7.1 `npm run verify` — 12 gates green, **289 tests, 0 failing** (259 at the close of `szs-brief-parity`, plus 11 replay-anchor, 10 drill-down and 9 map-legibility cases)
- [x] 7.2 `qa/wcag-contrast.mjs` — **204 pairings**, up from 192, lowest 3.77:1. The caption slot's own six pairings were added; the zoom controls needed none, because `--text-secondary` and `--text-primary` on `--surface-card` and `--surface-hover` were already audited pairs — which is the point of taking every colour from the tokens
- [x] 7.3 `npm run smoke` — **161 checks** against the built bundle, up from 140: 5 drill-down, 6 caption and 10 zoom-and-pan
- [x] 7.4 `node baseline.mjs --check` — **`BASELINE UNCHANGED — every figure identical.`** Nothing this change touched moved a derived number, which is what lets the zoom work be read as presentation and not as a change to the estate
- [x] 7.5 Measured layout sweep at 1280x720, 1440x900 and 1600x1000 in both themes, all five rails: **zero page scroll in either axis at every size, zoomed and unzoomed**, and no console error. Also swept 1024x700, where the map pane collapses to 918x156 and `preserveAspectRatio` letterboxes the drawing to 236 px wide — the anchored zoom still holds a campus under the pointer to within 1.14 px there, which is the case `drawnRect()` exists for. The controls add no layout height, being positioned rather than in the flow, and no campus sits under them at the full zone on either rail
- [x] 7.6 Rule 6 — walked all five rails in both themes against the built bundle. **The replay window running out was driven for real:** parked on the oldest of 24 held reports, waited for that report to fall out, and the control returned to live saying "The report being replayed has left memory — this build holds 24 reports and drops the oldest as each new one arrives" followed by the ClickHouse answer. Drill-down verified from the ranked row, the portfolio marker, the alert-band chip and the dispatch marker; the smoke run pins the first and third. **Not verified: a legible screenshot.** The browser pane renders at 475x184 here and scales an emulated viewport down to fit, so every visual claim above is a measurement rather than something I looked at

## 8. Carried forward, not dropped

Open at the close of this change's planning and still open. Listed so the next reader
finds them stated rather than rediscovering them.

- [ ] 8.1 Whether the replay anchor should survive a rail change — design open question 1, deliberately answered "no" for now; revisit if a rehearsal shows a presenter losing their place
- [ ] 8.2 The exact wording of the aged-out sentence — design open question 2, worth drafting against Build Brief §15's own words before it is typed
- [ ] 8.3 Whether a dispatch marker opens its first job's room or the campus's worst condition — design open question 4, decided as the first job and written into the spec, so a later reversal is a spec change and not a quiet one
- [ ] 8.4 **Blocked on Vincent:** whether to reframe the Dispatch screen as the morning plan asked for at 06:00, with an explicit generate action. Raised before `szs-brief-parity` and never answered; unchanged by this change
- [ ] 8.5 **Carried from `szs-uat-deployment`, groups 7-8, 12 open boxes:** no git remote, the `stylpoc.com` hostname question for Vincent, who runs the deploy, host port 8300 never measured, the deploy itself, and the projector check. Docker Desktop is not currently running, so 8300 remains unmeasured
- [ ] 8.6 `szs-brief-parity` is committed and **not archived**; `openspec/specs/` is still empty, which is why this change's `trace-replay` delta cites the unarchived change as the location of its base spec
- [ ] 8.7 The washroom cluster view and the floor-plan energy overlay remain deliberate omissions with reasons recorded; not reopened here
