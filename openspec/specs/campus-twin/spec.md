# campus-twin Specification

## Purpose
TBD - created by archiving change szs-campus-twin. Update Purpose after archive.
## Requirements
### Requirement: The floor plan draws the whole building and marks what is instrumented

The campus twin SHALL render every room the registry holds for the selected block and
floor, and SHALL distinguish instrumented rooms from uninstrumented ones by a means other
than colour alone.

Hiding uninstrumented rooms makes the plan a lie about the building; drawing them
identically makes it a lie about the coverage. A phase-one deployment instruments a
minority of rooms and the plan is the honest place to say so.

#### Scenario: Every room on the floor is drawn

- **WHEN** a block and floor are selected
- **THEN** every room the registry places on that floor appears on the plan

#### Scenario: An uninstrumented room is visibly different

- **WHEN** a room has no devices
- **THEN** it is drawn with a distinct fill pattern and is stated as not instrumented,
  rather than being omitted or drawn as healthy

#### Scenario: The plan states that it is synthetic

- **WHEN** the floor plan is on screen
- **THEN** the synthetic-layout provenance carried in the plan data is visible without
  interaction

### Requirement: A room's colour is its worst condition, derived once

The campus twin SHALL colour a room from the derived status of its devices and SHALL NOT
compute a severity of its own.

#### Scenario: A room with a critical device

- **WHEN** a device in a room has a critical condition
- **THEN** the room is drawn critical and states the word

#### Scenario: A room whose only device has stopped reporting

- **WHEN** every device in a room is stale
- **THEN** the room is marked as not reporting rather than as within thresholds

### Requirement: A device row states its reading, its limit and its reporting state

The campus twin SHALL list every device in the selected room with its type, its latest
reading, the threshold it is compared against, and its reporting state expressed in
REPORTS rather than in elapsed time.

A timestamp beside a demo clock running at sixty times real time invites the wrong
question. The reporting state is the same claim the staleness rule is built on.

#### Scenario: A reporting device

- **WHEN** a device has reported on the most recent interval
- **THEN** its row shows the reading with its unit, and states that it is reporting

#### Scenario: A silent device shows no reading at all

- **WHEN** a device has missed enough reports to be stale
- **THEN** its row states `STALE` and the number of missed reports, and shows NO value,
  NO unit and NO last-known reading

#### Scenario: A device row carries no assignment

- **WHEN** any device or condition row is rendered
- **THEN** it carries no assignee, trade, parts list or due time

### Requirement: A sparkline is drawn only from readings that exist

The campus twin SHALL NOT draw a sparkline for a device with no readings, and may draw
one from the engine's rolling window for a device that has reported.

An empty chart and a flat line both read as a measurement. There is no stored history and
nothing on this screen may imply one.

#### Scenario: A device that has never reported

- **WHEN** a silenced device's row is rendered
- **THEN** no sparkline is drawn and the absence is stated in words

#### Scenario: The window is the engine's, not a stored series

- **WHEN** a sparkline is drawn
- **THEN** it covers at most the engine's rolling window and claims no longer span

### Requirement: An alert leads to the room in one activation

The alert band SHALL open the campus twin at the campus, block, floor and room a condition
belongs to.

This is the path the demonstration exists to show: from "something is wrong somewhere in
the zone" to "this tap, in this washroom, in this block", without leaving the desk.

#### Scenario: Activating a condition from the band

- **WHEN** a condition chip is activated
- **THEN** the campus twin opens with that condition's campus, block and floor selected
  and that room selected

#### Scenario: The selection survives a tick

- **WHEN** the simulation advances while a room is selected
- **THEN** the same room stays selected and its readings update in place

### Requirement: No camera appears anywhere in the twin

The campus twin SHALL NOT render, imply or offer any image, video or camera feed for any
room or device.

This is a school. Student privacy is not a tradeoff being offered, and the people-counting
sensor states its own method on screen.

#### Scenario: The people-count device states its method

- **WHEN** a people-counting device row is rendered
- **THEN** it states that counting is doorway thermal or mmWave with no camera and no
  image

