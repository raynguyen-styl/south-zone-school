# Tasks — the portfolio view

Ordered so the application stays bootable after every group. Depends on
`szs-campus-model` for the store, which is complete.

## 1. Projection

- [x] 1.1 `src/ui/projection.js` — `project({lat, lng}, bounds, box)` returning SVG
      coordinates. Pure; no DOM, no roster import.
- [x] 1.2 Longitude compressed by `cos(midLatitude)` so the zone is not stretched sideways.
- [x] 1.3 Bounds come from `rosterBounds()` with a margin, so a campus added outside the
      current span **rescales the map rather than falling off it**.
- [x] 1.4 A scale bar in metres, computed from the projection rather than stated.

## 2. The map

- [x] 2.1 `src/ui/campusMap.js` — one SVG, one marker per campus, built once and updated
      in place.
- [x] 2.2 Markers carry **shape as well as colour**: ring for critical, filled for
      warning, hollow for normal, dashed for stale. DoD 5.
- [x] 2.3 Every marker is keyboard reachable and carries an `aria-label` stating school,
      cluster and severity **as words**.
- [x] 2.4 **No network request of any kind.** No tiles, no basemap, no remote font.
- [x] 2.5 The map states that positions are real coordinates plotted without a basemap.

## 3. The ranked list

- [x] 3.1 `src/ui/portfolio.js` — the section, composing the tally, the map and the list.
- [x] 3.2 One row per campus, from `store.ranked()`. **The view sorts nothing.**
- [x] 3.3 Each row states the severity word, the cluster, and its conditions in short form.
- [x] 3.4 Rows are built once and updated in place, so a tick does not steal focus from a
      presenter tabbing the list.
- [x] 3.5 Zero values suppressed — an empty tally segment is absent, not `0`.

## 4. One highlight

- [x] 4.1 Hover, focus and selection resolve to a single highlighted campus id.
- [x] 4.2 Highlighting a row highlights its marker and the reverse, from one place.
- [x] 4.3 Activating a campus calls back to `main.js`; with no campus twin in the build it
      names what would open rather than appearing to navigate.

## 5. Wiring

- [x] 5.1 `main.js` mounts the portfolio for the `portfolio` section and re-renders it on
      the tick, alongside the band and the status bar.
- [x] 5.2 A view that throws does not take the shell with it.
- [x] 5.3 Styles in `components.css` from tokens only. No hex literal anywhere.

## 6. Verification

- [x] 6.1 Unit tests for the projection: known corners land at known coordinates; a point
      outside the bounds does not escape the box; adding a campus rescales.
- [x] 6.2 Unit tests for the view's composition against the DOM stub: marker count equals
      campus count, severities are words, nothing is sorted locally.
- [x] 6.3 `qa/no-campus-literals.mjs` and `qa/no-colour-literals.mjs` still pass.
- [x] 6.4 Extend `qa/smoke.mjs`: the portfolio renders 48 markers, the first row is the
      critical campus, the severity words are present, and **no network request leaves the
      page after boot**.
- [x] 6.5 `npm run verify` and `npm run smoke` both green.
- [x] 6.6 `openspec validate --strict` passes for this change.
- [x] 6.7 **Boot it and look at it, in both themes.** A green build is not a working
      system.

---

## Open questions

- **Does the room want the map or the list first?** Assumed map-left, list-right, because
  an operations manager with 48 sites asks "where" before "in what order". Worth watching
  at CP1 — if Vincent reads the list and ignores the map, the split should flip.

## Not in this change

The campus twin and any drill-down. Work orders, assignment, dispatch. Any history,
series or trend. A tile basemap or coastline. Each is named in `proposal.md` with why.

---

## Recorded during implementation

**Marker stacking, found by clicking.** Markers are built in ranked order, so the 45
campuses within thresholds were painted LAST and a quiet neighbour eleven units away
covered the critical pin — and took its click. Markers are now re-stacked worst-last on
every update.

**A pointer target larger than the mark.** A campus within thresholds is drawn at six
user units. An invisible eleven-unit circle takes the pointer for every marker regardless
of how small its mark is, which is also what lets the quiet ones be drawn that small. Four
pairs in the roster are closer than that and two are genuinely co-located, so their
targets overlap — that is geography, and it is why the ranked list is not optional.

**The projection carries two longitude factors, not one.** The cosine is the obvious one.
The second is that a degree of longitude at the equator is 111.32 km against 110.57 km
for a degree of latitude, and leaving it out made the drawn scale disagree with
`metresBetween` by 0.7 per cent — small, invisible, and exactly what a scale bar should
not quietly be wrong by. Caught by task 6.1.

**A focus-ring check had stopped checking anything.** Adding a `page.click` before it
meant the rail item was focused by POINTER, `:focus-visible` no longer matched, and the
check was measuring the browser's default outline — 3px of near-white — and passing. It
now tabs to the element and measures the token.

**The tally suppresses zeroes rather than printing them**, and `NORMAL` is drawn in the
idle colour rather than green: 45 campuses painting themselves green would out-shout the
one that is not, which is the opposite of what the list is for. The word is still there
for DoD 5.

**The scope sentence is not repeated in the view.** It is in the header a centimetre
above, and the campus count is the figure an evaluator checks against their own contract
— stating it twice is stating it two different ways eventually.
