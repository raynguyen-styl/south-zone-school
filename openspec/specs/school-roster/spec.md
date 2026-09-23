# school-roster Specification

## Purpose
The forty-eight real MOE South Zone campuses under this contract, with their real names,
addresses, postal codes, clusters and coordinates. The one file allowed to name a school,
which is what lets every module above it stay school-agnostic.
## Requirements
### Requirement: Every campus is a real MOE South Zone school

Every entry in the roster SHALL appear in MOE's published School Clusters list for the
South Zone, and SHALL carry the cluster it is published under.

#### Scenario: Roster membership is checked, not asserted

- **WHEN** the roster is validated
- **THEN** every campus is matched against the published South Zone list, and a campus
  that does not appear fails the build

#### Scenario: A West Zone campus cannot be included

- **WHEN** a campus belonging to another MOE zone is added to the roster
- **THEN** validation fails, naming the campus and the zone it actually belongs to

### Requirement: Cluster identifiers follow MOE's own labels

Clusters SHALL be identified as `S1` through `S7` and SHALL carry the Cluster
Superintendent's name. Invented cluster names SHALL NOT be used.

#### Scenario: Cluster chips match the org chart

- **WHEN** a campus's cluster is displayed
- **THEN** it reads as one of `S1`..`S7`, which is the identifier the buyer's own
  organisation uses

#### Scenario: The cluster filter names the superintendent

- **WHEN** the portfolio is filtered by cluster
- **THEN** the filter shows the Cluster Superintendent's name alongside the identifier

#### Scenario: An unknown cluster fails validation

- **WHEN** a campus names a cluster outside `S1`..`S7`
- **THEN** validation fails

### Requirement: Every cluster in the zone is represented

The roster SHALL contain at least one campus from each of `S1` through `S7`.

A portfolio in which three of seven clusters are empty is a portfolio that does not look
like the zone it claims to cover.

#### Scenario: No cluster is dark

- **WHEN** the roster is validated
- **THEN** each of the seven clusters has at least one campus, and validation fails
  naming any that does not

### Requirement: Coverage is stated as a subset, never implied as complete

Where the roster is described in the interface, it SHALL state how many of the zone's
campuses it covers.

#### Scenario: The count is honest

- **WHEN** the portfolio header describes its coverage
- **THEN** it states the number of campuses shown and the number in the full zone, rather
  than implying the roster is the whole zone

#### Scenario: A reader can tell what is missing

- **WHEN** an estates manager looks for a campus that is in the zone but not in the demo
- **THEN** the coverage statement explains its absence, rather than leaving the reader to
  conclude the data is wrong

### Requirement: Real-world fields are accurate and separable from synthetic ones

Name, address, postal code, coordinates, education level and cluster SHALL be real and
correct. Every other field on a campus SHALL be synthetic and identifiable as such.

#### Scenario: Coordinates are inside Singapore and near their postal code

- **WHEN** the roster is validated
- **THEN** every coordinate falls within Singapore's bounds and is consistent with its
  stated postal district

#### Scenario: Synthetic fields are not mistaken for surveyed fact

- **WHEN** a campus's device count, energy figure or work-order count is displayed
- **THEN** the interface's simulation disclosure applies to it, while the campus name and
  address are not qualified because they are real

#### Scenario: No synthetic person appears

- **WHEN** the roster is inspected
- **THEN** it contains no value shaped like a real staff member's name, NRIC or contact
  detail; Cluster Superintendent names are public directory information and are the only
  named individuals

### Requirement: Campus identifiers are stable and independent of display order

A campus's identifier SHALL derive from the school rather than from its position in the
roster, and SHALL NOT change when the roster is reordered or edited.

#### Scenario: Reordering does not renumber

- **WHEN** a campus is added, removed or reordered
- **THEN** no other campus's identifier changes, because a topic and a history series are
  keyed on it

#### Scenario: Identifiers satisfy the topic grammar

- **WHEN** a campus identifier is used to build a topic
- **THEN** it satisfies the identifier grammar of the topic contract without translation

### Requirement: The pilot campus and each scenario host are named in data

Which campus is the pilot, and which campus hosts which demo scenario, SHALL be
properties of the roster data rather than constants in a UI module.

#### Scenario: No school id appears in a view

- **WHEN** the repository is checked for campus identifiers outside the data layer
- **THEN** none are found, because a screen that knows a school's name is a screen the
  next school needs code to render

#### Scenario: The pilot can be changed without code

- **WHEN** the pilot designation is moved to a different campus
- **THEN** no module outside the data layer requires modification

