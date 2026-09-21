# telemetry-simulation Specification

## Purpose
TBD - created by archiving change szs-campus-model. Update Purpose after archive.
## Requirements
### Requirement: A silent device produces no reading at all

A device that has stopped reporting SHALL produce no value, and the simulation SHALL
record the absence as a missed report rather than emitting a zero, a null, or a repeated
last-known value.

DoD 3. Every monitoring product in this market renders a dead sensor as zero. Not doing
so is worth more to this pitch than any chart in the deck.

#### Scenario: Silence is an absence, not a number

- **WHEN** a device is silenced and the simulation ticks
- **THEN** no reading is produced for that device and its missed-report count increases

#### Scenario: A stale device shows a word, not a value

- **WHEN** a device has missed more reports than its type tolerates
- **THEN** the interface shows `STALE` as a word and shows no value in its place

#### Scenario: Stale is not a shade of warning

- **WHEN** a stale device and a warning device are shown together
- **THEN** they are visually distinct and their severity words differ

### Requirement: Staleness is counted in missed reports, never in elapsed time

The simulation SHALL determine staleness from the count of consecutive missed reports and
SHALL NOT compare timestamps against a clock.

The demo clock can run up to six hundred times faster than the wall clock. An
elapsed-time rule declares the entire estate dead within a minute of a fast rehearsal.

#### Scenario: The demo clock multiplier does not create staleness

- **WHEN** the simulation runs at an accelerated clock multiplier
- **THEN** no device becomes stale that would not have become stale at normal speed

#### Scenario: A paused clock does not create staleness

- **WHEN** the demo clock is held
- **THEN** no device's reporting state changes

### Requirement: A condition is raised only when the reading repeats

The simulation SHALL raise a condition only after a metric has breached its threshold on
a stated number of consecutive REPORTS, and SHALL derive that number from the sustain
period already declared for the metric rather than from a new table.

An alarm engine with no debounce raises a condition every time noise touches a limit, and
a facilities manager learns within a week to stop reading the screen. Requiring the
reading to repeat is what makes an alert worth walking to.

Counted in reports for the same reason staleness is: the demo clock can run six hundred
times faster than the wall clock, and the debounce being sold is the delivered one.

#### Scenario: A single noisy report is not a condition

- **WHEN** a metric crosses its warning level on one report and is back within it on the
  next
- **THEN** no condition is raised

#### Scenario: A sustained breach is a condition

- **WHEN** a metric breaches on the number of consecutive reports its sustain period
  requires
- **THEN** the condition is raised, with the severity the threshold table gives it

#### Scenario: The debounce does not depend on the demo clock

- **WHEN** the same reports arrive at an accelerated clock multiplier
- **THEN** the same conditions are raised at the same report counts

### Requirement: An ordinary school day is not a wall of conditions

The reading models SHALL place an ordinary, correctly functioning space within its
thresholds across the whole teaching day, and the estate SHALL NOT raise conditions at a
rate that buries the faults a viewer is being shown.

This is a constraint on the MODELS, not on the thresholds: every threshold carries a
statutory or standards citation and none may be moved to make a screen look calmer. A
model that puts a healthy classroom above a sourced limit is a wrong model.

#### Scenario: Ordinary occupancy is not an over-occupancy condition

- **WHEN** rooms are occupied at their timetabled rosters through the teaching day
- **THEN** no occupancy condition is raised anywhere in the estate

#### Scenario: The scripted faults are legible against the background

- **WHEN** the estate is observed at any point in the teaching day
- **THEN** the scripted faults are present, and the total count of conditions across all
  48 campuses stays in single figures

### Requirement: A run reproduces exactly from its seed

Given the same seed, the same interval and the same elapsed ticks, the simulation SHALL
produce identical readings, identical conditions, and identical timing.

A demo whose faults appear at random cannot be rehearsed.

#### Scenario: Two runs with one seed agree

- **WHEN** the simulation is run twice from the same seed for the same number of ticks
- **THEN** the sequence of conditions raised is identical in content and order

#### Scenario: A different seed produces a different run

- **WHEN** the seed is changed
- **THEN** the readings differ, while the three scripted scenarios still fire

### Requirement: The three scripted scenarios fire at their designated campuses

The simulation SHALL raise the burnt-lighting, washroom-hazard and silent-sensor scenarios
at the campuses designated in the roster, and SHALL read those designations from data.

#### Scenario: Scenario placement follows the roster

- **WHEN** a scenario host is changed in the roster
- **THEN** the scenario fires at the new campus with no other change

#### Scenario: Lighting failure is discriminated, not guessed

- **WHEN** luminaires report low lux on a lit schedule
- **THEN** the condition distinguishes a failed lamp from a failed driver using the
  reported power draw, and names the replacement part

#### Scenario: The washroom scenario raises both of its conditions

- **WHEN** the washroom scenario fires
- **THEN** a water-flow condition and an ammonia condition are both raised at the same
  room, and the ammonia figure is stated against its published exposure limit

#### Scenario: The portfolio is never empty when the room first sees it

- **WHEN** the application boots
- **THEN** the scripted scenarios have fired and the alert band shows their conditions

### Requirement: A condition is a threshold crossing and carries no assignment

A condition raised by the simulation SHALL carry its measurement, its threshold and its
location, and SHALL NOT carry an assignee, a trade, a parts list or a due time.

DoD 4. A work order is a separate entity with a separate lifecycle, introduced by a later
change. Conflating them here would be the failure a technical evaluator checks for first.

#### Scenario: A condition has no owner

- **WHEN** a condition is raised
- **THEN** it has no assignee and no due time

#### Scenario: A condition states what it measured and what it crossed

- **WHEN** a condition is displayed
- **THEN** it states the measured value, the threshold crossed, and the room it happened in

### Requirement: Every reading is disclosed as generated

The interface SHALL state, on the screen where readings appear, that no sensor is
installed and every reading is generated in the browser.

#### Scenario: The disclosure is present at rest

- **WHEN** the application is running and showing readings
- **THEN** the simulation disclosure is visible without any interaction

#### Scenario: The disclosure survives the build

- **WHEN** the production bundle is built
- **THEN** the disclosure text is present in the built assets and its absence fails the build

