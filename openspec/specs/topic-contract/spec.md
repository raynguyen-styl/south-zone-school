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

### Requirement: A room drill-down displays its own topic

The interface SHALL make a device's contract topic readable on screen, in the device's own
detail, behind a disclosure that is closed by default and is labelled as integration detail.
That disclosure SHALL also state the shape of the payload published on it. No other surface
SHALL render a topic string: not the room panel, not a device list, not the control board's
target or its record of what it fired, and not the platform health table.

The purpose of showing a topic has never been operational. It is there so a technical
evaluator can check the ordering rule for themselves — that a topic names its school and its
building before it names its sensor type, which is the whole reason the portfolio consumes
the estate through `styl/fm/+/#` instead of through forty-eight point-to-point integrations.
That purpose is fully served by one disclosure on the screen an integrator opens.

What it was doing instead was appearing on four operational surfaces at once. A supervisor
deciding whether a toilet block needs a plumber has no use for
`styl/fm/{school}/{block}/{room}/sensor/air-quality`, and a string of that length beside
every reading is the implementation rendered as furniture. It also actively works against the
argument it exists to support: an evaluator who sees the topic everywhere reads a system that
has leaked its transport into its interface, which is the opposite of the claim that the
taxonomy is the product.

Closed by default, rather than absent, because the check has to be possible without asking
us. An evaluator who has to request the topic format has found a product that is hiding it.

#### Scenario: The contract is visible to an evaluator

- **WHEN** a device's detail is opened and its integration disclosure is expanded
- **THEN** its topic is displayed, so a technical evaluator can verify the ordering rule and
  the rollup claim without having to ask

#### Scenario: The disclosure is closed until it is opened

- **WHEN** a device's detail is opened
- **THEN** the integration disclosure is present, labelled and closed, and no topic string is
  in the document text until it is expanded

#### Scenario: The payload shape is stated beside the topic

- **WHEN** the integration disclosure is expanded
- **THEN** it states the shape of the payload published on that topic

#### Scenario: No operational surface renders a topic

- **WHEN** the room panel, the installed device list, the platform health table and the
  control board are each rendered
- **THEN** no topic string appears in any of them

#### Scenario: The build fails on a topic rendered outside the disclosure

- **WHEN** a topic string is rendered by any surface other than the integration disclosure
- **THEN** the build fails and names the surface
