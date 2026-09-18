## Why

Five things were found by walking the running demonstration in a browser rather than by
reading the code, three days before the pitch. Each one is a place where the platform
already knows the answer and the screen does not say it.

The first is not cosmetic. The replay position is an offset from a moving `now`, so a
presenter who parks the slider and starts talking watches the screen walk away from them:
the track lengthens, the thumb creeps toward the end without being touched, and the
timestamp beside it advances. Measured unpaused at `interval=1&speed=60`, parked at "3
reports back" and touching nothing — slider max 6 to 23, thumb 50% to 13% of the track,
label `06:57` to `07:28`. Build Brief §15 says replay is free because every event lands in
ClickHouse, and tells the team to expect that question from an estates director and be
ready to answer it live. A screen that drifts mid-answer is the worst possible place for
it.

The second breaks the drill-down path the whole dashboard hierarchy rests on. Build Brief
§12 describes portfolio to school to room as each click narrowing the estate. Today the
portfolio row prints the room — `Washroom A1-05 — flow lpm 9.4 L/min against 5 L/min` —
and then throws it away: the click lands on the campus with no room selected, the first
floor rather than the floor the fault is on, and a right-hand panel reading "No room
selected". The screen tells the presenter where to go and the click does not take them
there.

The remaining three are map legibility. A sighted presenter gets no name on hover even
though `markerLabel()` already composes exactly the right sentence and already serves it
to screen readers as `aria-label`; the Dispatch map is passed no `onHighlight` at all, so
hovering it does nothing anywhere; the maps cannot be zoomed; and the zone is drawn with
no coastline, which the module's own header admits.

## What Changes

**Group A — replay anchors when it leaves live** (Build Brief §13, §15)

- Leaving the live instant records the absolute report the view is anchored to. The
  slider then addresses a fixed report: the readings and the stated instant stop moving,
  and an arriving report is added at the live end rather than sliding the anchor.
- The stated distance from live still grows — "3 reports back" becomes "4 reports back"
  when a report arrives, and the thumb travels with it — because the anchored moment
  genuinely is receding. What must not change, and previously did, is the report being
  shown and the instant printed beside it.
- Returning to live releases the anchor. Escape and the Live button behave as they do now.
- When the anchored report ages out of the retained window, the screen says so in words
  and returns to live rather than silently showing a different report. This build holds
  24 reports (`WINDOW` in `src/sim/engine.js`); the delivered platform replays any day
  from ClickHouse, which is Build Brief §15's own answer and is already on screen.

**Group B — a ranked thing opens the room it names** (Build Brief §12, §19)

- Activating a portfolio row, a portfolio map marker or a Dispatch map marker opens the
  campus twin **at the room the worst open condition names**, on the floor that room is
  actually on, with that room's detail in the right-hand panel.
- "Worst" is decided by the same `orderConditions()` the alert band already uses. No view
  forms a second opinion about urgency — DoD 6 depends on there being exactly one.
- A campus with no open condition opens as it does today, with nothing selected and the
  panel saying so. Zero states stay suppressed.
- A Dispatch marker is more specific than a portfolio one: the stop already carries the
  jobs at that campus, so it opens the room of its own first job.

**Group C — the maps say what is under the pointer** (Build Brief §12, DoD 5)

- Both maps gain a caption slot beneath the plan that states, in words, what is hovered
  or keyboard-focused: the string `markerLabel()` already produces, so a sighted
  presenter and a screen reader receive **literally the same sentence**.
- A reserved caption height, so nothing below it moves when the pointer enters the map.
- The Dispatch map is given the `onHighlight` it is currently not passed, and its route
  panel cross-highlights the hovered stop.
- Not a floating tooltip: four pairs in the roster sit closer than the marker hit radius
  and two pairs are genuinely co-located — a primary and a secondary sharing one address
  — so a label pinned to a marker would overlap its twin or clip off the map edge.

**Group D — the maps zoom and pan** (Build Brief §12)

- Zoom and pan by interpolating the SVG `viewBox`. Keyboard and pointer, with a reset to
  the full zone, and the existing computed scale bar re-reading at every zoom level.
- Marker and badge geometry stays legible at every level — severity is a shape before it
  is a colour and it must survive being zoomed.
- No map library, no tile server, no network request. `BOX` is already one frozen
  constant and `createProjection()` already maps positions into it.

**Group E — the zone gets a coastline** (Build Brief §12)

- Singapore's coastline and, if it reads better, the MOE-relevant planning-area
  boundaries, drawn as SVG paths through the existing projection from a **public dataset
  bundled in the repository**. No library, no tiles, no request at runtime.
- **This group is gated on obtaining the dataset.** It is real public geography, so it
  cannot be approximated or drawn by hand: an inaccurate coastline under accurate school
  positions would be the one untrue thing on the screen. If the dataset is not in hand
  and verified before the pitch, this group is dropped and the map keeps the sentence it
  already carries about the coastline being absent.

### Explicitly out of scope

- **No map library.** Not Leaflet, not MapLibre, not Google. A fully offline Leaflet build
  is possible — no tile layer, local GeoJSON only — and it was considered and refused:
  it would be the repository's first runtime dependency, it ships its own palette outside
  `src/theme/tokens.css`, `qa/no-colour-literals.mjs` and `qa/wcag-contrast.mjs` would
  both need exemptions, and most of `campusMap.js` would be rewritten to buy Web Mercator
  at a scale where the projection module already argues it is invisible.
- **No routing service and no road distances.** Distances stay straight-line and the
  screen keeps saying so. Drawing roads under an unchanged straight polyline would make
  an honest number read as a driving distance.
- **No network request of any kind**, at runtime or on load. That is the reason the map
  has no basemap in the first place.
- **No change to how conditions, work orders, rankings or figures are derived.** Group B
  reads an existing ordering; it does not create one. The rehearsal baseline must come
  back unchanged.
- The washroom cluster view and the energy overlay on the floor plan remain deliberate
  omissions, recorded at the close of `szs-brief-parity` and not reopened here.

### Real and simulated

- **Real**: the 48 campus names, addresses, postal codes and coordinates; and, in Group E,
  the coastline geometry, which is public survey data or it is not included.
- **Simulated**: every reading, every condition, the 24-report retained window, and the
  straight-line distances. Each already says so on the screen it appears on, and Group A
  adds one more such sentence at the moment the retained window runs out.

### What the buyer concludes

That the screen behaves the way the person using it expects. Scrub back and the moment
stays put. Click the thing that says a washroom is flooding and land in that washroom.
Point at a dot and read which school it is. None of these add a claim; they stop the
platform from losing information it already has, which is a different and more credible
kind of quality than a new feature.

## Capabilities

### New Capabilities
- `condition-drill-down`: activating any ranked campus — a portfolio row, either map's
  marker, a dispatch stop — opens the campus twin at the room its worst open condition
  names, on that room's floor, with that room in the panel; and does so from one shared
  ordering rather than a per-view opinion.
- `map-legibility`: what the offline SVG maps must tell a sighted presenter and a screen
  reader in the same words — the hover and focus caption, the cross-highlight between map
  and list on both rails, zoom and pan by `viewBox`, and the optional bundled coastline.

### Modified Capabilities
- `trace-replay`: the replay position becomes an anchored report rather than an offset
  from a moving instant, and the screen states it when the anchored report leaves the
  retained window. The base spec is in the not-yet-archived `szs-brief-parity`.

## Impact

**Changed**

- `src/ui/replay.js`, `src/ui/campusTwin.js` — the anchor, its release, and the
  aged-out-of-window state (Group A).
- `src/ui/portfolio.js`, `src/ui/dispatch.js`, `src/main.js` — pass the room through
  `openCampus(campusId, roomId)`, which already accepts one and already opens the right
  floor (Group B).
- `src/ui/campusMap.js`, `src/ui/projection.js` — the caption slot, the Dispatch
  `onHighlight`, and `viewBox` zoom and pan (Groups C, D).
- `src/styles/components.css`, possibly `src/theme/tokens.css` — caption slot and zoom
  affordances, from existing tokens wherever they exist.

**Added**

- `test/replayAnchor.test.js`, `test/drillDown.test.js`, `test/mapLegibility.test.js` —
  pure-function coverage for the anchor arithmetic, the worst-condition selection and the
  caption string.
- `src/data/coastline.js` plus a bundled public geometry file, only if Group E proceeds.

**Not changed**

- No new runtime dependency. `dependencies` stays empty.
- `src/sim/engine.js`, `src/state/store.js`, `src/data/thresholds.js` — untouched. If a
  figure moves, this change is wrong.
- Every gate in `npm run verify` and every check in `npm run smoke` must pass, and
  `wcag-contrast` must still cover the caption slot in both themes.
