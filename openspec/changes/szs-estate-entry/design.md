# Design — the estate map and the authored site plan

## The screen

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Choose a campus          48 campuses under this FM contract across South Zone│
├──────────────────────────────────────────┬───────────────────────────────────┤
│                              − + ⌂ ◌     │ EVERY CAMPUS, BY CLUSTER          │
│            ___                           │ 1 campus opens from this screen — │
│        ___/   \___        ⬤  ⬤           │ the one with an authored site     │
│   ____/           \__   ⬤ ⬤ ⬤ ⬤          │ plan. Every campus is live in the │
│  /  ANG MO KIO       \_  ⬤ ◉ ⬤           │ Portfolio.                        │
│ |    TOA PAYOH         | ⬤ ⬤             │                                   │
│  \__  BUKIT MERAH   __/  ⬤               │ Cluster S1 · 5 campuses           │
│     \______________/                     │  (◌) Ang Mo Kio Primary School    │
│     ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀  ← extruded side    │      Primary · Portfolio only     │
├──────────────────────────────────────────┤  (◉) Gan Eng Seng School          │
│ Planning-area boundaries: URA Master Plan│      Secondary · 1 Henderson Road │
│ 2019, via data.gov.sg … School crests as │                                   │
│ published on MOE SchoolFinder …          │ Cluster S2 · 11 campuses …        │
└──────────────────────────────────────────┴───────────────────────────────────┘
```

Map left, list right, at the same split the portfolio uses. The **list** is the column
that survives a narrow viewport, for the same reason the portfolio's does: it is the one
that can be read aloud, and it reaches every campus including the ones the map greys.

## Why the relief is SVG and not a library

The obvious option is a 3D library — three.js, deck.gl, MapLibre with terrain. Each brings
a megabyte or more of dependency, a WebGL context, and a class of failure this prototype
has spent its whole life avoiding: a pitch laptop with a driver that falls back to
software rendering, in a room that is not ours.

What is actually needed is smaller than any of them. The island is 55 polygons. Tilting
them is one scale of `y` about the box's middle; extruding them is one quad per edge; the
depth order is latitude, because nothing overlaps in plan. That is an oblique projection
painted back to front — the same algorithm as an isometric game from 1989 — and it is
about eighty lines in `src/ui/estateMap.js`. No context to lose, no shader to compile,
nothing to feature-detect, and it scales with the layout because it is a `viewBox` like
every other drawing here.

**It is also honest about what it is.** A tilted extrusion of a boundary file does not look
like terrain and does not pretend to be: Singapore has no relief to speak of, and a map
that gave it some would be inventing a fact on the one screen where everything is real.
The height says *this is the estate* — the planning areas the contract reaches stand
higher — and nothing else.

## The crests

48 PNGs at 192 px, one per campus, from MOE SchoolFinder. Each is imported through Vite's
`import.meta.glob`, so it is fingerprinted into `dist/assets/` and served under nginx's
`immutable` rule. 2.5 MB total for the estate, which is a one-time cost on a demo served
from the same host as the page.

**The manifest is read from the directory, never from a list.** Adding a campus's crest is
dropping `<campus-id>.png` into `src/assets/crests/`. A campus with no file gets a
monogram drawn from its name and nothing fails — which matters for a campus onboarded on
stage, whose crest nobody has.

**Every crest sits on a white plate.** Forty-eight schools have forty-eight ideas about a
background, several of them transparent and several white. A plate is the one ground all
of them were drawn to be seen on, in both themes, and it is why `--crest-ink` and
`--crest-ring-open` are audited against the plate rather than against the land.

## Collision: the crests are lifted, never moved

Two campuses in the roster share an address and several more are within a hundred metres.
Their ground points are correct and must not move — a pin that slides to make room is a
pin in the wrong place.

So the ground point is fixed and the **stem lengthens**. `liftDiscs` takes the pins south
to north and raises any disc that would land on one already placed, until it clears every
disc it touched. Upward only, so a crest is always above its own campus and a stem never
crosses another pin's foot. Below half the whole-island zoom the crests are hidden
entirely and each campus is a dot on its true point, which is the honest drawing at a zoom
where forty-eight schools occupy a centimetre.

**The settle needs an epsilon, and finding that out cost an afternoon.** A disc lifted to
exactly clear another sits at `other.y - need`, and `other.y - (other.y - need)` comes back
a rounding error under `need` often enough to retrigger the same lift — forever. The
symptom was not a wrong pin; it was a page that never finished loading, with no error
anywhere. `test/estate.test.js` now hands it every campus at one point, which is the case
that would have caught it.

## The authored site plan

### What is real, and where the line is

| Layer | Source | Real? |
| --- | --- | --- |
| Grounds boundary | OpenStreetMap way 172245188 | yes, ODbL |
| Building outlines | OSM relation 2297289, way 172245203 | yes, ODbL |
| Courtyard and light-well | OSM inner ways 172245208, 172245187 | yes, ODbL |
| Which block is which | read off the footprint | inference |
| Rooms, their use, their sensors | generated from a programme | **no** |

The line is the outer wall. Everything on the outside of it is published; everything
inside is ours. The plan's `provenance` says exactly that, in the data rather than in a
caption a view has to remember, and `qa/disclosure.mjs` requires the OpenStreetMap half to
survive bundling.

### Rooms are cut, not placed

Three cutters, chosen per block by its shape:

- **`ringBlock`** — the arena ring. Sectors between the courtyard and the outer wall, with
  a corridor band around the courtyard. Where the block is too thin to hold a room, the
  corridor runs to the wall instead; that gap is one pair of angles in the block's record.
- **`doubleWing`** — the west wing. A central corridor with rooms either side, cut across
  the wing's length.
- **`wellBlock`** — the south block. A U-shaped corridor around the light-well, with a bar
  of rooms north and south and a column at the east end.

Authoring a floor is then a list of `[kind, weight]`. Four levels of four blocks is about
forty lines of data, and a typo in a kind throws at construction because `floorRooms`
checks every one against `ROOM_KINDS`.

**One set of angles for every edge on a ring floor.** The corridor's outer edge and each
room's inner edge are the same curve. Sampling them independently produced two polylines
a centimetre apart that crossed each other, which the overlap gate correctly called an
overlap. They are sampled once and shared.

### The window, and why it is the same size on every floor

Fitting the whole site into the plan box leaves one floor a quarter of it, with room names
nobody can read from the back of a room. Fitting each floor to its own rooms fixes the
size and breaks something worse: a label's size is in the drawing's units, so every level
would set its room names at a different size.

So every floor of an authored campus shares **one window size** — the widest floor's —
positioned on its own block. The plan pans between floors rather than zooming. The scale
bar therefore means the same thing on every level, which is what lets it be drawn at all.

### Labels

Rooms cut from a real footprint are not a grid, so two anchors can land a few units apart.
`hideCollidingLabels` takes the rooms largest-first and drops any label whose estimated box
overlaps one already kept. A suppressed label costs nothing that matters: the room is still
drawn, still selectable, still named in full to a screen reader, and names itself in the
panel when chosen.

Widths are estimated from the character count rather than measured. Measuring means
`getComputedTextLength` per label on a plan rebuilt whenever the floor changes, to decide
something an estimate settles.

## Alternatives rejected

- **A 3D library for the map.** A megabyte and a WebGL context to draw 55 polygons, and a
  new way for the demo to fail on a borrowed laptop. See above.
- **A tile basemap behind the crests.** It would look better than anything here and it
  would end offline-by-construction, which is a property the demo has been built around
  and `qa/smoke.mjs` check 6 asserts.
- **Terrain or building extrusion on the estate map.** Inventing relief Singapore does not
  have, on the one screen where everything is real.
- **Severity on the estate map.** A red ring around a school's own crest. It also
  duplicates the portfolio, and two screens ranking the same estate is two rankings that
  will eventually disagree — the defect `portfolio-view` already has a requirement about.
- **Opening every campus from the estate map with its generated plan.** Tempting, and it
  makes the greying unnecessary. Rejected because the screen would then promise the
  buyer's own building and deliver a diagram forty-seven times out of forty-eight; the
  greyed pin is the honest version, and it says where the generated plan lives.
- **Hand-placing the pilot's rooms as coordinates.** Faster for one campus and a dead end
  for the second. The cutters took a day and make the next authored campus a list of
  kinds.
- **Authoring the plan from the school's published photographs.** They show the arena and
  the heritage gallery, not a layout, and reading a plan out of photographs would produce
  a drawing that looks surveyed and is not.
- **Putting the crests in the portfolio's list too.** The portfolio ranks by urgency; a
  badge beside a severity is decoration competing with the one thing that row is for.

## What is still simulated, and what is now merely inferred

- Every reading, alarm, work order, dispenser and route: unchanged, simulated, and each
  rail still says so.
- Every room at the pilot, its use and its sensors: **synthetic**, stated on the plan.
- Which OpenStreetMap outline is "Block A" and which is "Block D": **inference from the
  footprint**, not a fact from the school. The labels are descriptive — Arena ring, West
  wing, South block, Sports hall — rather than claiming the school's own block names.
- The 20 m scale bar: derived from the real metre-to-unit scale, so it is true of the
  footprint and says nothing about the rooms inside it.

## The DoD criteria this serves, and how it shows rather than asserts

- **DoD 2 (zero-code onboarding).** Strengthened where it was most exposed. A site plan is
  keyed by a shape (`henderson-road`), and the roster says which campus carries it, so
  `qa/no-campus-literals.mjs` still passes with no exception added. The estate map decides
  which pins open by asking the roster, not by knowing a name. On stage: add a campus
  through the existing form and it appears in the estate list, with a monogram, greyed,
  saying it is live in the Portfolio — with no file touched.
- **DoD 5 (AA, and never colour alone).** A pin that opens is stated four ways: a heavier
  accent ring, full colour against greyed neighbours, its name on the map, and the words
  "Opens the campus twin" in its accessible name and in the caption. A pin that does not
  is greyed, skipped by Tab, and says why. 290 contrast pairings pass in both themes.
- **DoD 6 (ranking matches a walk-through).** Protected by keeping severity off this
  screen entirely, so there is exactly one ranking of the estate and it is the portfolio's.
- **Rule 1 (anything simulated says so).** Extended rather than weakened: three provenance
  phrases join the seven the disclosure gate already required, and the smoke suite now asks
  all six rails — not five — whether they state their basis with nothing expanded.
