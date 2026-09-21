# topic-contract Specification

## Purpose
TBD - created by archiving change szs-sensor-taxonomy. Update Purpose after archive.
## Requirements
### Requirement: A topic names its school and building before its sensor type

Every telemetry topic SHALL place `{schoolId}` and `{buildingId}` ahead of any segment
describing what the sensor measures.

This ordering is the reason the portfolio is affordable. It lets the cluster rollup
consume every campus through one wildcard subscription instead of one integration per
campus, which is what makes the 49th school cost configuration rather than code
(Build Brief §4.3, DoD 2).

#### Scenario: Canonical telemetry topic

- **WHEN** a room sensor publishes a reading
- **THEN** its topic is `styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}`

#### Scenario: Cluster-wide rollup by wildcard

- **WHEN** the portfolio subscribes to `styl/fm/+/#`
- **THEN** it receives telemetry from every registered campus without naming any of them,
  and adding a campus requires no subscription change

#### Scenario: Type-first ordering is rejected

- **WHEN** a topic is constructed that names the sensor type before the school
- **THEN** the contract check fails the build, because a type-first hierarchy cannot be
  rolled up per campus by wildcard

### Requirement: The sibling topic patterns are disjoint under the rollup wildcard

Telemetry, room occupancy, consumables, asset health, alarms and work orders SHALL each
have a distinct pattern that cannot be confused with another under `styl/fm/+/#`.

#### Scenario: The sensor segment disambiguates room telemetry

- **WHEN** a room publishes both a sensor reading and a room occupancy count
- **THEN** the two arrive on `.../{roomId}/sensor/{type}` and `.../{roomId}/occupancy`
  respectively, and no subscriber can mistake one for the other

#### Scenario: Every sibling pattern is reachable and unambiguous

- **WHEN** the contract check enumerates every topic the system can generate
- **THEN** each matches exactly one of the six declared patterns, and no generated topic
  matches two

### Requirement: Identifiers have a stated grammar

`schoolId`, `buildingId`, `roomId`, `deviceId` and `type` SHALL each be lowercase,
hyphen-separated, free of the topic separator, and stable for the life of the entity.

#### Scenario: An identifier cannot break the hierarchy

- **WHEN** an identifier containing `/`, whitespace, or an uppercase character is used to
  construct a topic
- **THEN** construction fails loudly rather than producing a topic with an extra level

#### Scenario: Identifiers are stable

- **WHEN** a campus is renamed for display
- **THEN** its `schoolId` does not change, because a topic that changes when a label
  changes breaks every stored history series keyed on it

### Requirement: Topics are constructed and parsed in one place

The system SHALL expose a single topic builder and a single parser, and no module outside
the data layer SHALL assemble a topic by string concatenation.

#### Scenario: Round trip

- **WHEN** a topic is built from its parts and then parsed
- **THEN** the parsed parts equal the originals for all six patterns

#### Scenario: No ad-hoc construction

- **WHEN** the repository is checked for topic-shaped string literals outside the data
  layer
- **THEN** none are found, because a second place that builds topics is a second place
  that can drift from the contract

### Requirement: A room drill-down displays its own topic

The interface SHALL show the topic of the entity being viewed at room level and below.

#### Scenario: The contract is visible to an evaluator

- **WHEN** a room or washroom drill-down is open
- **THEN** its topic is displayed, so a technical evaluator can verify the ordering rule
  and the rollup claim without having to ask

