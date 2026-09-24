## ADDED Requirements

### Requirement: Markers keep their true ground positions, and the catalogue is drawn small

The estate SHALL place every marker at its school's real coordinates on the flat map and
SHALL NOT move a ground point to resolve an overlap. Where onboarded markers collide the
estate SHALL separate their plates while their ground points stay fixed. A marker for a
school without a package SHALL be drawn smaller than an onboarded one and SHALL carry no
plate, so that forty-six of them read as a roster rather than as forty-six claims.

An FM contractor bidding on these campuses knows where they are, so a marker nudged for
legibility is a map that is wrong in the one way this audience can check by eye. Drawing the
catalogue small rather than grouping it is what a fixed-scale map allows: with no camera there
is no distance at which markers collide, so there is nothing to aggregate.

#### Scenario: Two nearby onboarded schools stay separately readable

- **WHEN** two onboarded schools a kilometre apart are shown on the island
- **THEN** both plates are separately readable
- **AND** both ground points are unchanged from their roster coordinates

#### Scenario: The catalogue is small and the onboarded schools are not

- **WHEN** the island is drawn
- **THEN** every school without a package is a small marker with no plate, and every
  onboarded school is a larger marker with its plate

## MODIFIED Requirements

### Requirement: The estate draws itself from the build and states where its geography and its badges come from

The estate SHALL draw the island and every marker from data held in the build and SHALL NOT
request a tile service, a basemap, a font or any other resource over the network. It SHALL
make reachable, in one interaction from the session menu, that the planning-area boundaries
are the 55 areas of the Urban Redevelopment Authority's Master Plan 2019 published under the
Singapore Open Data Licence, and that each crest is the school's own as published on the
Ministry of Education's SchoolFinder and remains the property of that school.

A demonstration that depends on venue wifi is a demonstration that can fail in the room, and
a tile service also discloses the presenter's viewport to a third party for no benefit the
pitch needs. The crests are real and are not ours, so showing them without their attribution
would read as branding this product does not hold. The attribution is a menu row rather than
a standing line or a strip control, which is how every commercial mapping surface discharges
the same obligation.

#### Scenario: The estate renders with no network

- **WHEN** the application is loaded with no network available
- **THEN** the estate renders every marker and no request leaves the page

#### Scenario: Provenance is on the screen that uses it

- **WHEN** the estate is on screen and the session menu's attribution row is activated
- **THEN** the boundary authority, its licence and the crest attribution are all readable

#### Scenario: A school with no crest file is not left blank

- **WHEN** a school has no crest on disk
- **THEN** a monogram is drawn in its place and the marker states that it is a monogram

### Requirement: A school's mass is pickable, and picking it does what picking its marker does

Every school on the island SHALL be one control — its marker, its crest and its plate
together — such that activating any part of it has one effect: an onboarded school is
selected, and a school with no package begins onboarding. That control SHALL be reachable
from a keyboard, and no school SHALL be reachable only through the panel beside the map.

A reader points at the thing on the map. A click that lands beside a small piece of the
marker and does nothing reads as a map that is decorative, which is the conclusion an
evaluator is already half expecting.

#### Scenario: Picking an onboarded school's mass opens it

- **WHEN** any part of an onboarded school's marker — its crest, its ring or its plate — is
  activated
- **THEN** that school is selected and its site plan is drawn

#### Scenario: Picking a school with no package begins onboarding

- **WHEN** any part of the marker of a school under contract with no package is activated
- **THEN** onboarding begins for that school

#### Scenario: Nothing is reachable only by its marker

- **WHEN** every school on the island is enumerated
- **THEN** each is reachable both from its marker and from the panel beside the map, and both
  lead to the same place

#### Scenario: Every school is reachable from a keyboard

- **WHEN** the island is driven from a keyboard alone
- **THEN** every school's marker can be focused and activated

## REMOVED Requirements

### Requirement: Markers keep their true ground positions, and only the catalogue is ever aggregated

**Reason**: A flat map at one framing has no camera distance at which markers collide, so
there is no aggregation to specify.
**Migration**: *Markers keep their true ground positions, and the catalogue is drawn small*,
above.

### Requirement: The estate survives a machine that refuses WebGL

**Reason**: The estate is drawn flat for every machine; there is no renderer to refuse and no
substitute surface to fall back to.
**Migration**: None. `dashboard-plan-2d` — *The Dashboard is drawn flat at four altitudes of
one selection* — states that no renderer is required.

### Requirement: Every camera movement can be switched off without losing anything

**Reason**: A flat map has no camera, no flight and no preset.
**Migration**: Reduced motion is still honoured for the transitions that remain, under
`dashboard-plan-2d` — *Moving between altitudes honours reduced motion*.

### Requirement: Every altitude offers a way back to its establishing shot

**Reason**: A plan has no camera to move, so there is no shot to return to. The `Reset view`
control was removed at Ray's direction, 24 September 2026.
**Migration**: None. Each altitude draws at one fixed framing.
