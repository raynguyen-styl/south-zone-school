## REMOVED Requirements

### Requirement: One plan carries both encodings, switchable

`school-twin-3d` takes over the encodings, and two are no longer enough: the rebuild promotes occupancy from a hidden key to a third named lens over the same massing, so a requirement that fixes the switch at severity and energy would forbid the lens that makes an over-timetabled, stuffy room legible without a click.

### Requirement: An energy band is always paired with a word

`school-twin-3d` takes over the band-word pairing, which must now hold for all three lenses on a three.js label rather than for one overlay's SVG fill, and is asserted in smoke by computed style so no `--status-*` colour leaks into the energy scale.

### Requirement: A room with no energy sensor is drawn as unknown, not as idle

`school-twin-3d` takes over the unknown convention, which now has to cover a room with no circuit sensor, a room whose sensor is silent and a room in a school that is catalogued but not instrumented — three cases the old overlay's single hatch does not separate.

### Requirement: The overlay states that its energy figures are generated

`school-twin-3d` renders it and `source-disclosure` words it, because a per-surface sentence about simulated energy becomes wrong the moment one measured reading arrives beside the generated ones; the claim now comes from the composed source line and the per-reading quality field.

### Requirement: The overlay control is reachable by keyboard

`school-twin-3d` takes over keyboard operability, which must now cover the lens switch, the camera presets, the block-floor-room drill and the 2D fallback toggle together, rather than one overlay control on an SVG plan.
