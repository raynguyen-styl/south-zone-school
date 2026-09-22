# Tasks — the estate map and the authored site plan

Ordered so the application stays bootable after every group. Depends on
`szs-portfolio-view` for the section wiring and the projection, and on `szs-campus-twin`
for the floor plan. Both are archived.

## 1. The island, as data

- [x] 1.1 `src/data/singapore.js` — URA's Master Plan 2019 planning-area boundaries, from
      data.gov.sg under the Singapore Open Data Licence, simplified with Douglas–Peucker
      at 0.0005° and rounded to four decimals. **40,505 vertices to 2,166**, 46 KB of
      source.
- [x] 1.2 `BOUNDARY_SOURCE` — the attribution, as data, so the screen cannot state it two
      ways.
- [x] 1.3 `islandBounds()`, `ringContains()`, `planningAreaAt()` — derived, never stated,
      for the same reason `rosterBounds()` is.
- [x] 1.4 Islets under about 0.02 km² dropped. The coastline a viewer recognises, at a
      size a bundle can carry.

## 2. The crests

- [x] 2.1 48 crests from MOE SchoolFinder, one per campus, scaled to 192 px, in
      `src/assets/crests/<campus-id>.png`.
- [x] 2.2 `src/data/crests.js` — the manifest read from the DIRECTORY via
      `import.meta.glob`, so adding a crest is dropping in a file. **Written out in full
      rather than through a variable**, because Vite only replaces the literal expression
      and the variable form fails silently to monograms.
- [x] 2.3 `monogram(name)` — letters for a campus with no crest, including one onboarded
      on stage.
- [x] 2.4 `CREST_SOURCE` — attribution and the statement that each crest remains its
      school's property.

## 3. The relief map

- [x] 3.1 `src/ui/estateMap.js` — `oblique()`, `sideFaces()`, `topFace()`: an oblique
      projection of the planning areas, extruded and painted back to front. No WebGL, no
      library, no tile service.
- [x] 3.2 Planning areas the contract reaches stand higher and take the accent wash, so
      the estate is a raised region before a crest is read.
- [x] 3.3 A crest on a stem at every campus, on a white plate, ringed. Below half the
      whole-island zoom the crests hide and each campus is a dot on its true point.
- [x] 3.4 `liftDiscs()` — overlapping crests lift, never move sideways: the ground point
      is a real coordinate. **Bounded, with an epsilon** — see group 7.
- [x] 3.5 Wheel, drag, keyboard and four buttons: out, in, frame the estate, whole island.
      A pan that ends over a pin does not open it.
- [x] 3.6 Area names counter-scaled with the zoom, like the pins, because a font size
      inside an SVG is in the drawing's units.

## 4. The estate section

- [x] 4.1 `src/ui/estate.js` — map and list, one highlight state, one activation path.
- [x] 4.2 The list groups every campus by cluster, with its crest, level and street.
- [x] 4.3 Which campuses open is read from the roster; the count in the note is derived
      from the same answer that greys the rest.
- [x] 4.4 A campus that does not open is greyed, skipped by Tab, and says it is live in
      the Portfolio.
- [x] 4.5 `src/ui/rail.js` — `estate` first, and `resolveSection` falls back to it.
- [x] 4.6 `src/main.js` mounts it, passing the roster, the boundaries, the crests and the
      provenance sentence.
- [x] 4.7 No severity, no counts, no readings on this screen.

## 5. The authored site plan

- [x] 5.1 `src/data/sitePlans.js` — the pilot's grounds, building outlines, courtyard and
      light-well from OpenStreetMap (ways 172245188 and 172245203, relation 2297289,
      ODbL), in metres about the grounds' centre.
- [x] 5.2 Three cutters: `ringBlock`, `doubleWing`, `wellBlock`. A floor is a list of
      `[kind, weight]`; every kind is checked against `ROOM_KINDS` at construction.
- [x] 5.3 `SITE_PLAN_OF` in `roster.js` — the one line that says which campus has the
      shape, so `qa/no-campus-literals.mjs` passes with no exception added.
- [x] 5.4 `registry.js` reads blocks and rooms from the plan when a campus has one, and
      runs the SAME budget, priority and topic construction afterwards.
- [x] 5.5 `floorplan.js` — `authoredPlan()`: metres to plan units at one uniform scale,
      rotated so the site's long axis runs across the box, with `site` carrying grounds,
      outlines, courtyards, north and the scale bar.
- [x] 5.6 Each room carries its polygon AND the bounding rectangle every existing consumer
      reads, so the determinism fingerprint, the validity gate and the floor selector are
      untouched.
- [x] 5.7 One window size across all floors, positioned per floor. The plan pans between
      levels rather than zooming.

## 6. Drawing the authored plan

- [x] 6.1 `floorPlan.js` draws a polygon room as a `path` and a generated room as a `rect`,
      through the same group, the same classes and the same states.
- [x] 6.2 The site layer under the rooms: grounds dashed, outlines a shade below the rooms,
      courtyards sunken and labelled "open to sky".
- [x] 6.3 North mark and scale bar in a chrome layer, moved to the corners of whichever
      window is on screen. **The arrow turns; the letter does not.**
- [x] 6.4 The severity mark is a pennant above a polygon room's label, since a sector has
      no corner a reader would call top-left. Shape, not colour alone. DoD 5.
- [x] 6.5 `hideCollidingLabels()` — largest rooms keep their names; a suppressed label
      leaves the room drawn, selectable and named in full to a screen reader.
- [x] 6.6 Styles from tokens only; new tokens for the map's land, sides, shadow, labels
      and the crest plate, in both themes.

## 7. Recorded during implementation

**The page hung on the estate section, with no error anywhere.** `liftDiscs` settles a
disc at `other.y - need`, and `other.y - (other.y - need)` returns a rounding error under
`need` often enough to retrigger the same lift forever. The symptom was a tab that never
finished loading — `DOMContentLoaded` waits for module scripts — so nothing was logged and
the browser's own devtools could not attach. Found by bisecting with console markers. It
is now bounded by a counter and settled with an epsilon, and `test/estate.test.js` hands
it forty-eight campuses at one point, which is the case that would have caught it.

**The crests silently fell back to monograms.** `import.meta.glob` is not a function that
exists at runtime; Vite replaces the literal expression. Assigning it to a variable first
left the source unrecognised, the manifest empty, and every campus drawn with letters —
with nothing failing anywhere. Written out in full now, with the reason beside it.

**The ring's rooms and its corridor were sampled at different angles.** The corridor's
outer edge and a room's inner edge are the same curve; two independent samplings produced
polylines a centimetre apart that crossed, and the overlap gate correctly called it an
overlap. One shared set of angles.

**The delivery figure's smoke check was pinned to a string.** It asserted the measured hop
read identically before and after its disclosure closed, which held only while every
repaint between the two reads cost the same. The estate map is heavier to paint than the
portfolio, so the figure legitimately moved. The check now asserts the claim is still
stated and still well formed, which is what its own comment says it is for. The map's
drop shadow also lost its CSS blur filter — a full-viewport raster on every paint, worth a
quarter of a second on the opening screen — for an offset silhouette that reads the same.

**The first framing was too far out to read.** Fitting the whole site into the plan box
left one floor a quarter of it and the room names unreadable. Per-floor windows fixed the
size and broke the type scale, since a label's size is in the drawing's units; one window
size positioned per floor holds both.

## 8. Verification

- [x] 8.1 `test/estate.test.js` — 19 checks: 55 planning areas, the island inside
      Singapore's bounds, every campus on land, the pilot in Bukit Merah, a point at sea in
      no area, even-odd containment closing the ring, every campus's crest file present, no
      orphan crest, monograms, the tilt, the extrusion, the disc settle including the
      degenerate case, and that exactly the campuses with a site plan are the ones that
      open.
- [x] 8.2 `test/sitePlan.test.js` — 18 checks: the geometry helpers, the plan naming no
      school, both halves of the provenance, every room inside its building, no label in a
      courtyard, the registry running the same budget, room identifiers indistinguishable
      from generated ones, every registry room drawn exactly once, polygon and rectangle
      travelling together, one window size across floors, and a generated campus carrying
      neither.
- [x] 8.3 `qa/registry-validity.mjs` extended: an authored pair is judged by its polygons
      with a shared-wall margin, and every authored room is checked inside its building and
      out of its courtyards.
- [x] 8.4 `qa/disclosure.mjs`: ten required phrases, not seven — the URA boundaries, the
      SchoolFinder crests and the OpenStreetMap footprint join the simulation claims.
- [x] 8.5 `qa/wcag-contrast.mjs`: the crest plate, the monogram ink, the open ring, the
      stem and the area labels added. **290 pairings across both themes, lowest 3.54:1.**
- [x] 8.6 `qa/smoke.mjs`: six rails, not five, in every section walk; the estate rail
      states its basis with nothing expanded.
- [x] 8.7 `npm run verify` — **12 gates green, 377 tests, 0 failing.**
- [x] 8.8 `npm run smoke` — **227 checks green** against the built bundle.
- [x] 8.9 `npm run verify:built` — the disclosure gate passes on `dist/`, all ten phrases
      in the script.
- [x] 8.10 Walked in a browser in both themes at 1440×900: estate map, crest hover, the
      one campus that opens, the twin's four blocks and thirteen floors, the critical
      washroom, and back.

## Not in this change

A second authored campus. A surveyed or imported floor plan. Any basemap, tile service or
network request. Severity on the estate map. A crest anywhere outside the estate section.
Each is named in `proposal.md` with why.

## Open questions

- **Should the estate map open framed on the contract or on the whole island?** Assumed the
  contract, with a control for the island, because the first thing the screen has to do is
  show the estate rather than the country. If the room needs the national context first,
  the opening frame is one call in `main.js`.
