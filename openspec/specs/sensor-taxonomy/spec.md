# sensor-taxonomy Specification

## Purpose
The naming and grouping every other capability stands on: eight operational domains and
twelve pilot sensor types, grouped by the decision each one enables rather than by the
wire it runs on. Get this wrong and every dashboard above it is rebuilt school by school,
which is the one failure the Build Brief singles out by name.
## Requirements
### Requirement: Sensors are grouped by the decision they enable

The taxonomy SHALL define exactly eight operational domains, and every sensor type SHALL
belong to exactly one of them. Domains SHALL describe operational decisions, not physical
wiring, protocols or vendors (Build Brief §4.1).

The eight are: lighting & energy; washroom & hygiene; air quality & comfort; occupancy &
space; water & plumbing; security & access; waste & housekeeping; asset & building health.

#### Scenario: Domain membership is total and exclusive

- **WHEN** the taxonomy is loaded
- **THEN** every sensor type names exactly one of the eight domains, and no type is
  unassigned or assigned twice

#### Scenario: Domain is an operational lens, not a wiring group

- **WHEN** the campus twin is filtered to a single domain
- **THEN** it shows every room affected by that class of decision regardless of how those
  sensors are wired or which protocol they speak

#### Scenario: A ninth domain is a change, not an addition

- **WHEN** a sensor type is proposed that fits none of the eight domains
- **THEN** the taxonomy rejects it rather than adding a catch-all, because a catch-all
  domain is where an unowned decision goes to be forgotten

### Requirement: Twelve pilot sensor types are defined with their operational meaning

The taxonomy SHALL define the twelve pilot sensor types of Build Brief §4.2, each
carrying its domain, measured parameter, unit, decimal places, expected reporting
interval and the operational decision it enables.

#### Scenario: A type carries what a reading needs to be rendered honestly

- **WHEN** any sensor type is looked up
- **THEN** its unit, decimal places and expected reporting interval are available, so no
  interface has to guess how to display or when to distrust a value

#### Scenario: The enabled decision is recorded

- **WHEN** a sensor type is looked up
- **THEN** it states the operational decision it exists to enable, so a later screen can
  explain why a reading matters rather than only what it is

#### Scenario: An unknown type fails loudly

- **WHEN** a device is registered with a type not in the taxonomy
- **THEN** registration throws at construction, because a silently absent type renders as
  a blank tile that looks exactly like a healthy quiet one

### Requirement: No sensor type captures images

The taxonomy SHALL NOT contain any camera, image or video sensor type. People counting
SHALL be doorway thermal or mmWave.

These are schools. Student privacy is a constraint, not a tradeoff (Build Brief §4.2 #3).

#### Scenario: Occupancy without imaging

- **WHEN** room utilisation is measured against the timetable
- **THEN** the measurement is a doorway count with no image captured at any point

#### Scenario: The constraint is visible, not merely observed

- **WHEN** occupancy sensing is described in the interface
- **THEN** it states that no camera is used, because an estates manager who has to ask is
  an estates manager who already had the objection

### Requirement: Every threshold states its basis

Each sensor type's warning and alarm levels SHALL carry a `basis` naming the standard,
specification or operational rule the figure came from. A threshold with no basis SHALL
fail validation.

#### Scenario: Ammonia thresholds are anchored to exposure limits

- **WHEN** the ammonia threshold is inspected
- **THEN** it states 25 ppm long-term and 35 ppm short-term, and names the ACGIH TLV-TWA
  and TLV-STEL values that Singapore WSH permissible exposure levels follow

#### Scenario: An invented figure cannot ship

- **WHEN** a sensor type defines a threshold with an empty or missing basis
- **THEN** validation fails, because a figure nobody can source is a figure that will be
  challenged in the room

### Requirement: Thresholds have a clear band, not a bare limit

Each type SHALL define a clear level strictly inside its alarm level, so that returning
to normal requires crossing back past a band.

#### Scenario: A value hovering at its limit

- **WHEN** a reading oscillates narrowly around its alarm threshold
- **THEN** the clear level is not reached, so a single condition cannot produce a stream
  of identical alarms

#### Scenario: The clear level is derivable, not hidden

- **WHEN** an alarm is displayed
- **THEN** the value required to clear it can be obtained from the sensor type rather
  than recomputed by the view

### Requirement: A burnt lamp is detected from three agreeing signals

Lighting fault detection SHALL require the scheduled state, the circuit draw and the
measured illuminance together. No single signal SHALL be sufficient.

#### Scenario: Scheduled on, no draw, no light

- **WHEN** the lighting schedule says a circuit is on, the circuit draws no current, and
  measured lux is far below the expected level
- **THEN** a lighting fault condition is raised

#### Scenario: A dark room at night is not a fault

- **WHEN** measured lux is low but the schedule says the circuit is off
- **THEN** no fault is raised, because darkness outside scheduled hours is correct
  behaviour and alerting on it would train the operator to ignore the system

#### Scenario: A switched-off circuit during scheduled hours is distinguishable

- **WHEN** the schedule says on, lux is low, but the circuit draws normal current
- **THEN** the condition raised is distinct from a burnt lamp, because the parts a
  technician should pack are different

