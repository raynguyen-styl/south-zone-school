# digital-twin-model Specification

## Purpose
The estate, a school, a section, a room and a device as one model seen at five distances.
Status is rolled up — worst-of, never recomputed — so a school cannot be red on the map
and green when it is opened, which is the single most trust-destroying thing a monitoring
product can do.
## Requirements
### Requirement: Three thing types, one data model across all three zoom levels

The twin model SHALL define exactly three thing types — `school:facility:{schoolId}`,
`school:room:{roomId}` and `school:device:{sensorId}` — and the portfolio, campus twin
and room drill-down SHALL each be a query over one of them (Build Brief §5.1).

#### Scenario: The portfolio is a query, not a separate dataset

- **WHEN** the portfolio view is rendered
- **THEN** it reads facility things only, and does not load any device thing to decide a
  campus's colour

#### Scenario: Every school renders through the same path

- **WHEN** any two campuses are opened in turn
- **THEN** both render from the same code reading the same thing types, so an estates
  manager does not relearn the dashboard between buildings

### Requirement: Durable structure lives in attributes, changing state in features

A thing's hierarchy, identity and fixed properties SHALL be attributes. Values that change
with telemetry SHALL be features.

#### Scenario: Hierarchy is navigable in both directions

- **WHEN** a device thing is inspected
- **THEN** its attributes name its room, building and facility, and the facility's rooms
  can be found without scanning every device in the cluster

#### Scenario: A structural field never changes on a tick

- **WHEN** a telemetry batch is applied
- **THEN** no attribute is modified, because a cluster that reassigns itself on a reading
  is a cluster nobody can trust to rank

### Requirement: Aggregation rolls up, and the rule is stated

A room thing's status SHALL be the worst status among its devices. A facility thing's
status SHALL be the worst status among its rooms. The aggregation SHALL be defined once.

#### Scenario: Worst condition wins

- **WHEN** a room contains one critical device and eleven normal ones
- **THEN** the room's status is critical, and so is its facility's

#### Scenario: Aggregation is not recomputed per view

- **WHEN** the same campus is shown on the portfolio and in the campus twin
- **THEN** both read the same rolled-up status, so the two screens cannot disagree

### Requirement: Reporting state is a property of the twin

Each device thing SHALL carry a reporting state of `REPORTING` or `STALE`, derived from
consecutive missed expected reports rather than from elapsed wall-clock time. No view
SHALL compute staleness.

Counting missed reports rather than elapsed milliseconds is deliberate: the demo runs its
own clock faster than real time, and any elapsed-time rule breaks the moment it does
(DoD 3).

#### Scenario: Silence is detected without a view

- **WHEN** a device stops reporting while no screen showing it is open
- **THEN** its twin is `STALE` when the screen is next opened, because detection did not
  depend on rendering

#### Scenario: Stale is never zero

- **WHEN** a device is `STALE`
- **THEN** its last known value is shown as last known with its age, and no zero, dash or
  nominal reading is substituted

#### Scenario: Staleness propagates upward

- **WHEN** a device becomes `STALE`
- **THEN** its room and facility reflect that a device is not reporting, so a campus
  cannot appear all-clear while one of its sensors is silent

#### Scenario: A demo clock multiplier does not change the rule

- **WHEN** the demo clock runs at a multiplier of real time
- **THEN** the number of missed reports required to become `STALE` is unchanged

### Requirement: A thing exists for every registered device, and registration is total

Every device in a campus registry SHALL have a twin, and the count of reporting devices
shown on a campus SHALL be derived from its twins rather than stated as a literal.

#### Scenario: The device count is earned

- **WHEN** a campus displays how many devices are reporting
- **THEN** the figure is computed from that campus's twins, so a campus claiming 114
  devices has 114 twins

#### Scenario: A registry entry with no twin fails at construction

- **WHEN** a campus registry names a device the twin model cannot build
- **THEN** construction throws, rather than producing a campus that renders with a
  silently missing sensor

