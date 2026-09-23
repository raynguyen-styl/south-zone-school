# campus-model Specification

## Purpose
What a school is made of once a package is installed: blocks, floors, rooms of a declared
kind, and the devices that follow from the kind. Derived from the package rather than
authored per school, so onboarding cannot forget a sensor.
## Requirements
### Requirement: A campus acquires its structure without being authored

A campus's blocks, rooms and devices SHALL be derived from its roster entry by a
deterministic generator, and SHALL NOT be written per campus.

This is the mechanical form of DoD 2. A registry that must be authored for each campus is
new work for each campus, whatever file extension it has.

#### Scenario: A campus added to the roster is immediately complete

- **WHEN** a campus is added to the roster and nothing else is changed
- **THEN** it has blocks, rooms and devices, and appears in the portfolio with a status

#### Scenario: No module names a campus in order to build its registry

- **WHEN** the registry generator runs
- **THEN** it reads only the campus identifier and the taxonomy, and the campus-literal
  check passes

#### Scenario: The same campus produces the same registry every run

- **WHEN** the registry for a campus is generated twice with the same run seed
- **THEN** the two registries are identical, device for device

### Requirement: Adding a campus does not disturb any other campus

Generating a campus's registry SHALL depend only on that campus's identifier and the run
seed, and SHALL NOT depend on its position in the roster or on the number of campuses.

A floor plan that quietly changes between rehearsals is a defect nobody sees until the
presenter describes a room that is no longer there.

#### Scenario: A new campus leaves existing registries untouched

- **WHEN** a campus is appended to the roster
- **THEN** every other campus's registry is byte-identical to what it was before

#### Scenario: Reordering the roster changes nothing

- **WHEN** the roster is reordered
- **THEN** every campus's registry is unchanged

### Requirement: Synthetic structure is labelled where it is shown

Blocks, rooms, device placement and floor geometry SHALL be presented as synthetic
wherever they appear, and the campus identity fields SHALL remain real.

A floor plan is the one surface a viewer would otherwise assume had been surveyed.

#### Scenario: The floor plan states that it is synthetic

- **WHEN** a campus floor plan is displayed
- **THEN** the plan carries a visible label stating the layout is synthetic

#### Scenario: Campus identity is not synthesised

- **WHEN** a campus is displayed
- **THEN** its name, address, postal code, coordinates and cluster are the real published
  values from the roster

### Requirement: Every generated device is valid under the taxonomy

Each generated device SHALL carry one of the twelve pilot sensor types, SHALL sit in a
room belonging to its campus, and SHALL produce a topic that matches the topic contract.

#### Scenario: Device types come from the taxonomy

- **WHEN** the registry is validated
- **THEN** every device's type is one of the twelve declared sensor types

#### Scenario: A generated device produces a contract-conformant topic

- **WHEN** a topic is constructed for any generated device
- **THEN** it matches `styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}` and is
  reached by `styl/fm/+/#`

#### Scenario: No generated identifier breaks the grammar

- **WHEN** blocks, rooms and devices are generated for every campus
- **THEN** every identifier satisfies the topic grammar and uses no reserved segment

### Requirement: No generated room implies a camera

Generated devices SHALL NOT include any image-capturing type, and occupancy SHALL be
sensed by doorway thermal or mmWave counting.

This is a school. Student privacy is not a tradeoff being offered.

#### Scenario: The registry contains no camera

- **WHEN** the registry is validated across all campuses
- **THEN** no device type captures an image

### Requirement: Campus status is derived, never stored

A campus's status SHALL be computed by rolling up its rooms, which roll up their devices,
and SHALL NOT be recorded as a field alongside them.

DoD 6 requires the portfolio ranking to match a walk-through. Two sources for one number
are two numbers that will eventually disagree, and the disagreement will appear on screen.

#### Scenario: One critical device makes its campus critical

- **WHEN** a single device in a single room reports a critical condition
- **THEN** its room and its campus both report critical

#### Scenario: A stale device does not read as normal

- **WHEN** a device is stale
- **THEN** it is excluded from the status roll-up rather than counted as normal, and its
  campus reports that it has a stale device

#### Scenario: Status cannot be set directly

- **WHEN** any module attempts to assign a campus status
- **THEN** there is no such field to assign; status is available only as a derived value

