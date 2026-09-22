## REMOVED Requirements

### Requirement: The floor plan draws the whole building and marks what is instrumented

`school-twin-3d` takes over the twin, and this cannot be carried forward because the twin is no longer one SVG floor at a time: it is massing from the real OpenStreetMap footprint drilled block to floor to room, where the instrumented-versus-not distinction has to hold at four altitudes and the provenance sentence names ODbL rather than a synthetic plan.

### Requirement: A room's colour is its worst condition, derived once

`school-twin-3d` takes it over, because worst-status roll-up now applies to blocks and floors as well as rooms — a block reads as the worst thing inside it before anything is clicked — and a requirement scoped to a room's fill cannot state that.

### Requirement: A device row states its reading, its limit and its reporting state

`school-twin-3d` takes over the room panel, whose rows must now also carry the per-reading `measured` or `simulated` quality and read identically whether the platform is hosted by this browser or by the API, neither of which existed when this requirement was written.

### Requirement: A sparkline is drawn only from readings that exist

`school-twin-3d` takes over the panel's charts, and the requirement's premise that there is no stored history is exactly what the rebuild removes: in LIVE the series comes from ClickHouse, so the rule about what a sparkline may claim has to be restated against a declared retention window rather than an engine's rolling buffer.

### Requirement: An alert leads to the room in one activation

`school-twin-3d` takes over the path from a condition to its room, which now runs from a full-width alert band through a camera flight into block, floor and room selection, so "campus, block, floor and room selected" no longer describes what the activation must do.

### Requirement: No camera appears anywhere in the twin

`school-twin-3d` takes over the no-camera rule, which must now bind the three.js scene, the `.glb` scan loaded under the Scan toggle and the 2D fallback plan alike, rather than a single SVG surface.
