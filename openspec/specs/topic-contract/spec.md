# topic-contract Specification

## Purpose
One address space for every reading, alarm and work order across the estate. A topic names
its school and building **before** it names its sensor type, which is what lets the
portfolio consume the whole zone through `styl/fm/+/#` instead of one integration per
school.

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

### Requirement: The contract is stated once, on the platform-health panel, behind a closed disclosure

The interface SHALL make the topic contract readable on screen in exactly one place — a
disclosure on the Devices working area's platform-health panel, closed by default and
labelled as the topic contract — which SHALL state the telemetry pattern with its segments
named, that a topic names its school and building before its sensor type, the wildcard the
portfolio subscribes with, and the shape of the payload published on it. No other surface
SHALL render a topic string or a topic pattern: not a device's detail, not the room panel,
not a device list, not the control board's target or its record of what it fired, and not
the health panel outside that disclosure.

The purpose of showing the contract has never been operational. It is there so a technical
evaluator can check the ordering rule for themselves — that a topic names its school and its
building before it names its sensor type, which is the whole reason the portfolio consumes
the estate through `styl/fm/+/#` instead of through forty-eight point-to-point integrations.
One disclosure on the screen an integrator opens serves that purpose fully. The per-device
copy came off at Ray's direction, and it was redundant: every device's topic is the same
pattern with its identifiers filled in, so the pattern once says everything a hundred topics
said.

Closed by default, rather than absent, because the check has to be possible without asking
us. An evaluator who has to request the topic format has found a product that is hiding it.

#### Scenario: The contract is visible to an evaluator

- **WHEN** the platform-health panel is opened and its topic-contract disclosure is expanded
- **THEN** the telemetry pattern is displayed with school and building before the sensor
  type, the wildcard is named, and the payload shape is stated

#### Scenario: The disclosure is closed until it is opened

- **WHEN** the platform-health panel is opened
- **THEN** the disclosure is present, labelled and closed, and no topic pattern is in the
  document text until it is expanded

#### Scenario: No device carries an integration disclosure

- **WHEN** any device's detail is opened
- **THEN** no topic, no pattern and no integration disclosure is in it

#### Scenario: No operational surface renders a topic

- **WHEN** the room panel, the installed device list, the platform-health panel with its
  disclosure closed and the control board are each rendered
- **THEN** no topic string appears in any of them

#### Scenario: The build fails on a topic rendered outside the disclosure

- **WHEN** a topic string or pattern is rendered by any surface other than the topic-contract
  disclosure
- **THEN** the build fails and names the surface
