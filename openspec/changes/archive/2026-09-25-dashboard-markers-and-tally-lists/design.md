# Design — dashboard-markers-and-tally-lists

## Context

The Dashboard draws four altitudes as inline SVG (`src/ui/plan/`), each built once per
place and updated in place on every report. Every label, word, count and inspect control is
SVG text in the plan's own units, so it scales with the drawing: large on a room plan,
unreadably small on the island, and always competing with the geometry it labels. The
design board `design/estate-markers.html` proved a different arrangement on the island —
fixed-size HTML markers over the map, counts as badges, the name on hover — and this change
applies it everywhere.

Constraints that shape the design: `src/main.js` is the only module that may hold a timer or
read the clock (`qa/no-wall-clock.mjs`); no hex outside `tokens.css`; no campus literal in
`ui/`; views never ask which mode they are in; both themes are audited to AA.

## Goals / Non-Goals

**Goals:** one marker vocabulary at four altitudes; markers the same size at every zoom;
moving between altitudes animated; no standing text on any plan; the band's counts lead
somewhere; the control board targets a room.

**Non-Goals:** a map library, a canvas renderer, a pan-and-zoom camera; changing what the
roll-up computes; a deep link to a single work order in Operations.

## Decisions

### 1. Markers are HTML over the SVG, positioned from the view box

Each plan keeps its SVG for geometry and gains an overlay `div` of the same box holding the
markers. A plan point is mapped to overlay pixels with the arithmetic of
`preserveAspectRatio="xMidYMid meet"` — scale = min(width / vbW, height / vbH), centred —
using the overlay's `clientWidth`/`clientHeight`.

*Why not `getScreenCTM()`:* it includes ancestor CSS transforms, so a layout taken during a
zoom animation would be wrong. `clientWidth` ignores transforms. *Why not SVG markers sized
in plan units:* a badge must be the same number of pixels on the island (≈1 px a unit) and in
a room (≈80 px a metre); in plan units that is a per-plan rescale on every resize, and the
hover card would still need HTML.

A `ResizeObserver` relays out the overlay. It is not a timer and reads no clock.

### 2. Two kinds of marker

- **Point markers** (schools on the island, devices in a room) are `<button>`s: a disc (the
  crest, or the sensor type's icon via `<svg><use href="#icon-…">`) in a status ring, with
  badges and a hover card inside the button. The button is the control.
- **Area markers** (blocks on the site plan, rooms on the floor plan) are badge clusters at
  the area's anchor with `pointer-events: none`; the SVG group underneath stays the control,
  keeps its tint, hatch and `data-status`, and drives one shared hover card per overlay on
  `pointerenter`/`focus`. An area with nothing open shows no badge — the tint says NORMAL.

Badges: critical solid at top right, warning outlined at bottom right, not reporting dashed
at bottom left, from the roll-up node's counts; zero suppressed; `99+` above 99. A device is
one thing, so its badge is an empty dot at the same corner with the same fill — the corner
and fill carry the state, and no number appears that could be read as a count or a reading.

### 3. Collisions lift and fan, in pixel space

On the island, heads that would overlap are separated by a short deterministic relaxation
(pairwise push, weak spring to the ground point), and a stem is drawn from each lifted head
to its fixed ground point in a pixel-space SVG inside the overlay. Ground points never move.
Catalogue dots are not relaxed; a head may cover one at the island zoom.

### 4. Zoom with the Web Animations API

The plan host holds the outgoing and the incoming plan in two stacked wrappers during a
change of place. Direction comes from altitude depth (island 0 … room 3):

- **In:** the outgoing wrapper scales so the activated thing's rectangle fills the stage and
  fades; the incoming wrapper starts scaled into that rectangle and grows to fill.
- **Out:** the reverse, using the rectangle of the place just left, measured in the
  incoming plan after it has been laid out.
- **Same depth** (a level change): a short cross-fade.

`element.animate()` returns an `Animation` whose `finished` promise removes the outgoing
wrapper; it holds no timer and reads no clock, so `qa/no-wall-clock.mjs` is satisfied by
construction. `matchMedia('(prefers-reduced-motion: reduce)')` skips the animation and
swaps immediately. A report arriving mid-animation updates the incoming plan in place, as
it would at rest.

### 5. No inspect; detail follows selection

The dashboard stops reading `inspect`. The panel opens with a summary card for the place on
screen (school: crest, address, counts in words; block: levels and counts; room: kind, area,
counts); a device's detail is shown when the device is selected. The router keeps the
`inspect` parameter so older links still parse, and navigation clears it.

### 6. The board narrows through five choices

School (crests) → section → level → room → device, each narrowing the next and each
disabling options with no device. The default target is inherited from the selection:
device, else the room's first device, else the level's, else the block's, else the school's.
The meter, the random-of-a-type picker and the close control are removed; the fired log
stays.

### 7. The band's lists are built in one place and kept across repaints

`src/ui/tallyLists.js` turns the store's live alarms and work orders into five lists (the
same partition `store.counts()` uses: critical, not reporting, warning, open, overdue), each
item carrying a title, a place in words and a target selection resolved from the school's
registry (block and level from the room). `main.js` passes `now` and `go`. The navbar keeps
one `<details>` per cell across repaints, so an open list survives a report arriving, and
rebuilds a list's rows only when its item ids change. One list open at a time; Escape and an
outside click close it. A list longer than thirty items ends with a link to Operations.

### 8. What leaves the screen and what stays

Removed: `dashboard__credit`, `menu__provenance`, `onboard__provenance`, `detail__quality`,
the analysis generated-share sentence and its export line, the caretaker and dispatch
provenance notes, `NO_SENSOR_INSTALLED` and the dead compact-statement helpers. The demo
producer sentence becomes "Readings are driven by the control board in this browser."

Kept: the clock-line source word, the stream-state words, the licence row.
`qa/disclosure.mjs` is re-pointed at those phrases plus the new producer phrase, so the gate
still fails a build that loses the data-source statement.

## Risks / Trade-offs

- **The word leaves the plan** → Mitigation: the fixed panel carries it at every altitude,
  the accessible name carries it, and the hover card carries it. The contrast audit moves to
  the badge ink pairs.
- **Area badges over dense floors** → only areas with something open carry badges, and
  badges are 19 px; a floor with every room critical is still one badge per room.
- **Hover does not exist on touch** → focus shows the card, and activating opens the thing;
  the panel lists everything the hover card says.
- **Animation mid-report** → the incoming plan is the one updated; the outgoing one is
  inert and removed when its animation finishes.

## Migration Plan

Single deploy; no data migration. Links carrying `inspect=` still open (the parameter is
ignored by the Dashboard). Rollback is reverting the commit.

## Open Questions

None blocking. Whether the data-source word may also go is a decision for Ray with the
honesty implication stated in the proposal; this change keeps it.
