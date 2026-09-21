# telemetry-history Specification

## Purpose
TBD - created by archiving change szs-sensor-taxonomy. Update Purpose after archive.
## Requirements
### Requirement: History is stored as tagged series, InfluxDB line-protocol compatible

Each metric SHALL be a measurement with `school`, `building` and `room` as tags, so a
cluster-wide aggregate is a grouping rather than a join.

The three metrics the demo scenarios depend on are `room_occupancy`, `lighting_power` and
`ammonia_ppm`. The shape SHALL generalise to all twelve sensor types.

#### Scenario: A cluster aggregate needs no join

- **WHEN** energy across every campus is aggregated
- **THEN** it is a grouping over the `school` tag, with no per-campus lookup

#### Scenario: A single room's history is a tag filter

- **WHEN** one room's recent history is retrieved
- **THEN** it is a filter on the `school`, `building` and `room` tags of one measurement

### Requirement: A lighting point carries draw, illuminance and expectation together

The `lighting_power` measurement SHALL carry `watts`, `lux` and `expected_lux` in the
same point.

A burnt lamp is three signals agreeing, and splitting them across measurements would make
the rule a join at exactly the moment latency matters (DoD 1).

#### Scenario: The fault rule is evaluable from one point

- **WHEN** a lighting fault rule runs
- **THEN** it reads scheduled expectation, circuit draw and measured illuminance from a
  single point

#### Scenario: Expectation is recorded, not assumed

- **WHEN** a lighting point is written outside scheduled hours
- **THEN** `expected_lux` records the scheduled expectation for that moment, so the
  history shows why no fault was raised

### Requirement: A missing point is representable as missing

The history SHALL distinguish a measured zero from an absent point, and no write path
SHALL substitute a value for an absent one.

#### Scenario: A silent sensor leaves a gap

- **WHEN** a device fails to report at an expected interval
- **THEN** no point is written for that interval, and the gap is what the no-report rule
  detects

#### Scenario: A gap renders as a gap

- **WHEN** a series containing a gap is charted
- **THEN** the gap is visibly a gap and is not interpolated, zero-filled or connected
  across, because a smooth line through a dead sensor is a lie told by a chart library

#### Scenario: A genuine zero is preserved

- **WHEN** a circuit legitimately draws zero while reporting normally
- **THEN** a point with value zero is written, and it is distinguishable from an absence

### Requirement: The retention window and interval are stated wherever history is shown

Any chart or trend SHALL state the window it covers and the reporting interval of the
series, and SHALL state that the data is simulated.

#### Scenario: A sparkline is not anonymous

- **WHEN** a sensor sparkline is displayed
- **THEN** the window and the interval are available to the reader, so a flat line cannot
  be mistaken for a longer or shorter period than it is

#### Scenario: Backfilled history is disclosed

- **WHEN** history generated before first paint is charted
- **THEN** the interface states that the series is simulated, on the screen where it
  appears

### Requirement: Series are deterministic for a given seed

Given the same seed, interval and elapsed count, the generated history SHALL be identical
across runs.

#### Scenario: A presenter can rehearse

- **WHEN** the demo is opened twice with the same seed
- **THEN** the same values appear, so a rehearsed narration still matches the screen

#### Scenario: A check can assert an exact value

- **WHEN** a browser check advances a known number of intervals from a known seed
- **THEN** it can assert an exact displayed value rather than a range

