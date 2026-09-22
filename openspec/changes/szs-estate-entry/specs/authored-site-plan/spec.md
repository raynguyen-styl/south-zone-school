## ADDED Requirements

### Requirement: A campus may be drawn on a real building footprint

The platform SHALL support campuses whose blocks and rooms are read from an authored site
plan built around a published building footprint, SHALL key that plan by a shape rather
than by a school, and SHALL record in the roster which campus carries it.

Every campus arriving at the twin as the same generated corridor argues that the product
is a diagram. A plan that knew its school would put a campus name outside the data layer
and make the next authored campus a code change, which is DoD 2 lost at the first
opportunity to lose it.

#### Scenario: The site plan names no school

- **WHEN** the site plan module is read
- **THEN** it contains no campus identifier and no school name, and the roster is what
  maps a campus to a plan

#### Scenario: A campus with no authored plan is unaffected

- **WHEN** a campus has no entry mapping it to a site plan
- **THEN** it is drawn with the generated layout exactly as before

### Requirement: An authored plan separates the real footprint from the synthetic interior

An authored plan SHALL state on screen, without interaction, that its building footprint
comes from published data and names the source, and that the rooms inside it, their use
and their sensors are a representative arrangement rather than a drawing of record.

This is the one surface where a viewer would otherwise assume somebody surveyed the
building, and it is now the surface where half of what is drawn genuinely was measured.
The line between the two halves has to be on the screen, not in a repository.

#### Scenario: Both halves are stated on the plan

- **WHEN** an authored plan is on screen
- **THEN** the footprint's source and licence are named, and the rooms are stated to be a
  representative arrangement

#### Scenario: The statement survives the build

- **WHEN** the production bundle is built
- **THEN** the footprint's provenance phrase is present in the script that draws the screen

### Requirement: An authored room is a room like any other

An authored campus SHALL produce room identifiers, labels, block identifiers and topics in
the same form as a generated campus, and SHALL be instrumented by the same device budget
and the same placement priority.

A topic, a condition, a work order and the store's room lookup all carry a room
identifier. If an authored campus numbered its rooms differently, every one of them would
have to know which kind of campus it came from.

#### Scenario: Identifiers are indistinguishable

- **WHEN** an authored campus's registry is built
- **THEN** every room identifier and block identifier matches the shape a generated campus
  produces, and every topic matches the topic contract

#### Scenario: The device budget is unchanged

- **WHEN** an authored campus is instrumented
- **THEN** its device count falls within the same budget as a generated campus of its
  level, and no room is part-instrumented

### Requirement: Every authored room is inside its own building and out of the open air

Every room of an authored plan SHALL lie entirely within one of the site's building
outlines, SHALL NOT overlap another room on the same floor beyond a shared wall, and SHALL
NOT be labelled inside a courtyard.

The value of drawing a real footprint is that a technician recognises the building. A room
that crosses an outer wall or is labelled over an open courtyard withdraws that in one
glance, and it is the kind of error a facilities manager finds in the first ten seconds.

#### Scenario: No room leaves its building

- **WHEN** every authored room is tested against the site's outlines
- **THEN** every vertex of every room lies inside the outline of the building it belongs to

#### Scenario: No two rooms on a floor overlap

- **WHEN** each pair of rooms on an authored floor is tested
- **THEN** no room has a vertex a clear margin inside another, a shared wall being no
  overlap

#### Scenario: No room is labelled over open sky

- **WHEN** an authored room's label position is tested against the site's courtyards
- **THEN** it falls outside every one of them

### Requirement: The floor is legible and the plan does not resize between floors

An authored plan SHALL present each floor through a window of the same size, positioned on
that floor's own block, SHALL state which way north lies, and SHALL show a scale bar
derived from the footprint's own scale.

A window sized per floor would set the room names at a different size on every level,
because a label's size is in the drawing's units. Stating north is not optional once the
site has been turned to fit a landscape box, and a scale bar is what a real footprint earns.

#### Scenario: Every floor is drawn at one scale

- **WHEN** the floors of an authored campus are compared
- **THEN** every window has the same width and height, and they differ only in position

#### Scenario: North and the scale are on the plan

- **WHEN** an authored plan is on screen
- **THEN** a north mark and a scale bar in metres are drawn, and the north letter is
  upright whichever way the mark points

#### Scenario: A label that would collide is not drawn

- **WHEN** two room labels would overlap
- **THEN** the smaller room's label is suppressed, and that room remains drawn, selectable
  and named in full to a screen reader
