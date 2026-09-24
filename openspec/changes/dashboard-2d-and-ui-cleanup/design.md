# Design — dashboard-2d-and-ui-cleanup

## Context

See `proposal.md` — Why. What shapes the approach:

- The scene layer (`src/scene/*`, ~1,900 lines of three.js) is the only consumer of WebGL.
  Everything it draws is already computed elsewhere: the island is `src/data/singapore.js`,
  a school's outlines are its package, a block's rooms are polygons the cutters in
  `src/platform/plan/` produce, a device's status is the store's roll-up. The scene never
  owned any fact; it only owned a camera.
- The selection is one object in the address (`src/app/router.js`), and the twin reads its
  altitude from which of `school`, `block`, `room` are present. Adding a floor means adding
  a key, not a mechanism.
- Every list in the side panel is built from the store on every repaint. The control board
  (`src/ui/controlBoard.js`) holds its own state — the target, what has been fired — so it
  cannot be rebuilt on every repaint the way the lists are.
- `qa/no-colour-literals.mjs` fails the build on a hex outside `tokens.css`;
  `qa/no-topic-literals.mjs` fails it on a topic literal outside `taxonomy.js`;
  `qa/no-mode-literals.mjs` fails it on a mode name outside the seam and the data layer;
  `qa/no-campus-literals.mjs` fails it on a school id in `ui/`. The design has to draw a
  furnished plan with device icons without tripping any of them.
- Three browser gates (`attribution`, `no-rendered-topics`, `smoke`) drive the product by
  its class names and its controls. Most of what they drive is being moved.

## Goals / Non-Goals

**Goals:**

- Four flat altitudes on the existing selection, drawn from the existing data, coloured from
  the existing roll-up, with no renderer to refuse.
- A room a caretaker recognises: furniture by kind, the door facing the corridor, every
  device drawn where its type is installed, as an icon with its severity as a ring and a
  word.
- The frame carrying less: no chip, no paragraph, no Credits button, no Reset view, no
  collapse chevron — with rule 1 still discharged by a word on every screen and a sentence
  one interaction away.
- The board beside the place it fires at.
- Every gate still an argument, walking the new surfaces.

**Non-Goals:**

- No new data in any package. Furniture is generated; a package still carries a footprint
  and a programme, nothing else.
- No lens, replay, alert band or washroom cluster — the unbuilt requirements left in
  `school-twin-3d` stay unbuilt and are listed as carried debt in `tasks.md`.
- No change to the store, the seam, the platform, the API or the packages' cutters.
- No zoom or pan. Each altitude draws at one framing that fits the stage; drilling is how
  you get closer.

## Decisions

### D1 — SVG, not Canvas 2D and not a top-down three.js camera

Each plan is an inline `<svg>` built with the DOM, one element per thing on it.

Why: a room, a block and a school are things a reader clicks, focuses and reads. In SVG each
is a real element — it takes `tabindex`, `role="button"`, `aria-label`, `data-status` — so
the two-gesture requirement, keyboard reach and the contrast audit all come for free, and
severity words are document text `innerText` can see. Colour is `fill: var(--status-alarm)`
in the stylesheet, so the plan is themed by the same tokens as everything else with no
retheme step and no hex anywhere near a view. The whole estate is 55 polygons and 48
markers; a floor is under forty rooms; rebuilding that in SVG is cheap.

Alternatives rejected:

- *Canvas 2D* (the cheaper-looking option, already used for charts): every clickable thing
  needs hand-written hit testing; colours must be read from computed styles at draw time and
  redrawn on a theme change; the severity words are pixels, invisible to `innerText`, a
  screen reader and the contrast gate. It would have reproduced the label-layer problems the
  scene had.
- *Keep three.js with an orthographic top-down camera*: still WebGL, still a fallback path
  for the machine that refuses it, still CSS2D labels floating over a canvas, and the user
  asked for a plan rather than a render seen from above.

### D2 — Geometry is pure and lives under `src/platform/plan/`; drawing lives under `src/ui/plan/`

- `src/platform/plan/furniture.js` — `furnish(room, { corridor })` → the door edge, an
  oriented frame, the furniture items in room metres, and named anchors (door, basins,
  cubicles, plant, switchboard, bins, board). Pure: no DOM, no clock, no randomness; a
  function of the room's polygon and kind. `qa/platform-purity.mjs` already polices this
  directory.
- `src/platform/plan/devicePlacement.js` — `placeDevices(devices, furnished)` → one point per
  device. Each sensor type has an anchor preference (door contact and people counter at the
  door; cubicle sensor one per cubicle; dispenser and flow at the basins; vibration on the
  plant; circuit energy at the switchboard; light at the ceiling centre; air, CO₂ and
  temperature on wall slots), falling back to inset perimeter slots, greedily keeping a
  minimum separation so no two devices share a point.
- `src/data/deviceIcons.js` — twelve 24×24 stroke paths keyed by sensor type. Authored data,
  in the data directory, with the rule that a type with no icon fails the module at load —
  the same discipline `registry.js` applies to an unknown type.
- `src/ui/plan/{svg,estatePlan,sitePlan,floorPlan,roomPlan}.js` — build an `<svg>` for one
  altitude and return `{ element, update(ctx) }`. The plan is built when the *place* changes
  and updated in place when a *report* arrives, exactly the build-key discipline the scene
  had, so labels do not flicker and focus is not lost ten times a minute.

Alternatives rejected: furniture inside the packages (a package carrying layouts is a code
change wearing a data change's clothes, and no school publishes its layouts anyway);
furniture computed inside the SVG builder (untestable in Node, and the placement rules are
the part most worth a unit test).

### D3 — Coordinates and framing

Packages are in metres, x east, y south — SVG's own orientation, so a plan drawn straight
from the numbers is the right way up. Each altitude fits its subject to a `viewBox` with a
margin and `preserveAspectRatio="xMidYMid meet"`; the `<svg>` is positioned to fill the
stage *to the left of the fixed panel*, so the drawing centres in the space a reader can see
rather than under the panel. Text is set in metres (a room label is about 1.4 m tall on a
floor plan, 0.5 m on a room plan) and scales with the drawing.

The island reuses the equirectangular projector the scene had, corrected for latitude — at
Singapore's span the error against a proper projection is under a pixel.

### D4 — The block is an altitude and the floor is in the address

`router.js` gains `level` (dropped, like `block`, when there is no school) and
`ALTITUDE.BLOCK` (block present, room absent). The floor plan opens on `level` if the address
carries one, else on the selected room's level, else on level one. Picking a level writes it;
picking a room on another level writes both. The breadcrumb gains a *Level N* crumb.

Alternative rejected: small multiples of every floor at once. In the ring block the sectors
become too small to name, and the reader loses the one advantage of a plan, which is that
they can read it.

### D5 — Status colouring on the plan

A room, a block and a device carry `data-status`; the stylesheet does the rest. NORMAL draws
in a neutral slab fill with its word small, so a healthy floor is quiet; CRITICAL, WARNING and
STALE take their status tint and stroke; STALE is additionally hatched with an SVG pattern
whose lines are the stale token; a room with no device draws sunken with a dashed edge and
the words *Not instrumented*. Every state carries its word as text. New text-on-surface pairs
(the severity words on the slab and on the map land) are added to `qa/wcag-contrast.mjs`.

### D6 — The side panel is fixed and has two tabs

`.dashboard__panel` is a fixed column over the right of the stage with a two-tab header:
*Places* and *Control board*, carried as `selection.panel === 'board'`. The places body is
rebuilt on every repaint as today. The board is mounted once when its tab is chosen and kept
across repaints; it is dropped when the tab changes. Its `onClose` returns the panel to the
place list. In LIVE the board mounts inert with its reason, as today; the tab stays offered.

Alternatives rejected: keeping the drawer and only moving the menu item (the board would
still cover the plan it fires at); rebuilding the board every repaint (loses the chosen
target and the fired set).

### D7 — What states the data source now

`src/data/sources.js` gains a keyed table `SOURCE_WORD` — the data layer may name modes —
giving `Demo` and `Live · <host>`; `src/app/source.js` exposes `sourceWord(state)` beside
`sourceSentence(state)`. `main.js` composes the clock line as
`<word> · <clock> · <rate> · <interval>`. The full sentence is set into a note under the
data-source switch in the session menu on every repaint. The chip, the footer paragraph and
`sourceChip()` go. `qa/disclosure.mjs` drops the two compact-clause phrases and keeps the
rest; `qa/smoke.mjs` asserts the word is in the document on every tab with nothing opened,
and the sentence appears when the menu is opened.

Alternative rejected: no word at all, with the Demo/Live switch position as the only
statement. Rule 1 exists because a screenshot leaves the room; a switch inside a closed menu
is not in the screenshot.

### D8 — Attribution is a row in the session menu

A nested `<details class="menu__credits">` under a rule in the menu panel, summary *Sources
and licences*, body the existing `SOURCE_CREDITS` list plus the current package's provenance.
No script. `qa/attribution.mjs` opens the menu and the row at four altitudes and reads it.

This is the one place the design departs from the letter of the request (*get rid of the
Credit*). The button is gone from the frame; the attribution is not, because ODbL and the
Singapore Open Data Licence require it and a menu row is how every commercial mapping
surface meets that. Flagged in the proposal for Ray.

### D9 — The topic contract is stated once

`taxonomy.js` — the one file allowed to hold a topic literal — exports `TELEMETRY_PATTERN`
(`styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}`). Devices › Health renders a closed
`<details>` labelled *Topic contract* carrying the pattern, the sentence that school and
building come before the type, `ROLLUP_WILDCARD`, and the payload shape. Closed `<details>`
content is not rendered, so `innerText` — which is what `no-rendered-topics` reads — does not
see it until the gate opens it. The per-device `detail__integration` block is removed.

### D10 — The scope control is the selection

`src/ui/scope.js` builds one `<select>` (*All schools* + every onboarded school, named from
the roster) that writes `selection.school` and clears everything below it. Devices and
Analysis filter on `selection.school` when it names an onboarded school and otherwise show
all. This makes the school open on the Dashboard the school Devices and Analysis show, which
is the one-selection principle carried across tabs. Activating the Dashboard area clears the
school (D11), so the scope does not follow the reader home — which is the behaviour asked
for.

### D11 — Activating the Dashboard area is a reset

`onTab` for the default area writes `{ tab, school: null, block: null, level: null,
room: null, device: null, inspect: null, panel: null }`. Stale links carrying `?tab=twin`
still open: the router falls back to the default tab for an unknown name.

### D12 — Naming

Tab id `dashboard`, label *Dashboard*; module `src/ui/views/dashboard.js`; CSS prefix
`dashboard`; every "twin" in product copy replaced (*Open its twin* → *Open on the
dashboard*; the engine sentence's "twin" → "roll-up"). Code identifiers that are not
user-visible (`src/data/twin.js`, the roll-up's typedefs) are left alone: the user asked
about wording in the app, and the digital-twin model is the brief's own term for the data
model behind it. Spec names are paths and are not renamed; `school-twin-3d` keeps its unbuilt
requirements.

## What is simulated or stubbed after this change

- Every room's furniture and every device's position are generated from the room's kind and
  polygon. They are labelled as a representative arrangement on the surface that draws them.
- Every reading is generated, as before; the word in the clock line says which producer.
- The board is inert in LIVE, as before.

## Definition of Done criteria this design serves, and how each is shown on screen

- **DoD 2 — second-school onboarding with zero new code.** The site plan, floor plans and
  room plans are drawn from the package alone. Demonstrated by onboarding the staged third
  school from the catalogue and drilling it to a room; `qa/smoke.mjs` does this walk.
- **DoD 3 — a silent sensor never renders as a flat zero.** A stale device's icon carries
  STALE and its missed count and no value; a room whose devices are all silent is hatched
  and worded. Demonstrated by firing the silence scenario from the board *in the panel beside
  the room* and watching the icon change.
- **DoD 5 — WCAG AA and severity as a word alongside colour.** Every block, floor, room and
  device on every plan carries its word as document text; new pairs are audited by
  `qa/wcag-contrast.mjs`.
- **DoD 6 — ranking matches a physical walk.** The panel lists every room on the chosen
  level worst first from the roll-up, none hidden; the floor picker carries each level's
  word so the walk can be read floor by floor.

## Risks / Trade-offs

- [Small rooms in the ring block make labels collide] → labels are set in metres and the
  block is fitted to the stage; a room too small for its label shows its number only, and
  the word moves to the panel row, which always carries it.
- [Furniture that strays outside an irregular polygon] → every item is kept only if its
  corners are inside the room and clear of the wall by 0.3 m; `test/furniture.test.js` runs
  every room of every package through that check.
- [Two devices of one type in one room fight for one anchor] → placement is greedy with a
  minimum separation; a type with no free anchor falls back to a wall slot, never to the
  same point.
- [Removing the chip weakens rule 1 in screenshots] → the word is in the clock line, which is
  in every screenshot; each simulated figure keeps its own qualifier; smoke asserts both.
- [A closed `<details>` in the health panel is a topic literal in the DOM] → it is not in
  `innerText` until opened, which is what the gate and a reader both see; the gate opens it
  to check reachability and reads the surfaces with it closed.
- [Losing three.js is a large diff] → the scene modules are deleted whole; nothing else
  imported them except the view being replaced.

## Migration Plan

Browser bundle only; nothing persisted changes. Deploy is `docker compose up -d --build`.
Old links: `?tab=twin` falls back to the default area; `?school&block&room` still opens the
room. Rollback is the previous commit.

## Open Questions

None that change the specs or the tasks. The attribution row (D8) is a flagged interpretation
awaiting Ray's confirmation; either answer leaves the rest of the change unaffected.
