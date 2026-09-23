## ADDED Requirements

### Requirement: Every job on the board was raised by a visible action, and the board says which one

The platform SHALL record, on every work order, the action that raised it, being an
operator action, a control board injection, or planned work seeded at boot, and the
dispatch board SHALL state that origin on the job. No work order SHALL be created by a
scripted scenario fired at start-up.

The board this one replaces opened with jobs a script had written, so the honest answer to
where a job came from was that we typed it in. A buyer who can trace every job back to a
reading somebody watched cross a threshold, or to a person who pressed something, reads the
board as an operational surface; a board whose jobs appear from nowhere reads as a slide
with buttons on it.

#### Scenario: A job raised from a condition names the operator and the condition

- **WHEN** an operator raises a work order from an active condition
- **AND** the job is shown on the board
- **THEN** the job states the role that raised it and the condition it was raised from

#### Scenario: Nothing on the board at boot claims an origin it does not have

- **WHEN** the application finishes booting
- **THEN** every open work order carries the planned origin and is marked planned
- **AND** no job on the board references a condition that no visible action raised

#### Scenario: The board can be filtered to what this session produced

- **WHEN** the board is filtered to jobs raised since the application started
- **THEN** each remaining job names the action that raised it, and the jobs seeded as
  planned work are removed by the filter

### Requirement: The board carries work-order operations only

The dispatch board SHALL offer only operations that change a work order, and SHALL NOT
offer any control that acknowledges, clears, shelves or suppresses an alarm. Where a job
names the condition it was raised from, that reference SHALL be text a reader can follow to
the condition and SHALL NOT be a control that changes it.

Definition of Done criterion 4 is the one a technical evaluator checks first, and this is
the single screen with both a condition and a job on it, so it is where a conflation would
show. A board that cleared the ammonia alarm because the plumbing crew closed the job would
report a washroom as safe while the reading was unchanged.

#### Scenario: Closing a job leaves its condition on screen

- **WHEN** a job raised from an active condition is closed on the board
- **THEN** the job leaves the open list
- **AND** the condition is still shown as active at its room, with its severity word
  unchanged

#### Scenario: No control on the board changes an alarm

- **WHEN** the board's controls are enumerated
- **THEN** none of them sets the status of an alarm

#### Scenario: A condition that clears leaves the job on the board

- **WHEN** a condition clears while the job raised from it is still open
- **THEN** the job is still on the board and still on its route

### Requirement: Planned work appears on the board and is treated as any other job

The board SHALL include work orders raised from no condition, SHALL mark them as planned,
and SHALL treat them identically to condition-driven work in routing, in assignment, in
their parts manifest and in every status they can take. Planned work SHALL be produced
deterministically from the seeded data, so that the same jobs appear at the same rooms on
every run.

Most of a facilities contractor's book is preventive maintenance, so a board carrying only
condition-driven jobs describes a purely reactive operation the buyer does not run. It is
also the plainest statement this product can make about Definition of Done criterion 4,
because a work order that never had an alarm behind it cannot be the same entity as one.

#### Scenario: A planned job exists with no condition behind it

- **WHEN** the board is first shown
- **THEN** at least one open job is marked planned and references no condition

#### Scenario: A planned job is dispatched like any other

- **WHEN** a planned job is assigned, started and closed
- **THEN** it moves through the same statuses as a condition-driven job, appears on the
  route for its trade, and contributes its parts to that route's manifest

#### Scenario: The same seed produces the same planned work

- **WHEN** the application is started twice with the same seed
- **THEN** the same planned jobs are produced, at the same schools and the same rooms

### Requirement: Activating a job takes the twin to the place the job names

The board SHALL make every job activate the same selection the twin uses, at the school,
block, floor and room the job names, and the place shown SHALL be the place the job's row
states.

The brief's first job for this product is that a caretaker gets a work order rather than a
data dump, and a task nobody can walk to is a data dump with a due time on it. A board and a
twin that disagreed about where the work is would be read, correctly, as two systems
stitched together for a demonstration.

#### Scenario: A job leads back to its evidence

- **WHEN** a job on the board is activated
- **THEN** the twin opens at that school with that room selected and its panel open
- **AND** the breadcrumb names the same block, floor and room the job's row states

#### Scenario: Selecting the room finds the job

- **WHEN** a room with an open job is selected in the twin
- **THEN** that job is highlighted on the board without the reader searching for it

### Requirement: An empty board states what it means rather than showing a zero

Where no work order is open, at a school or across the estate, the board SHALL say so in
words and SHALL NOT render a zero, an empty list or an empty region.

A zero is read either as a value that has not loaded or as a screen that is broken, and the
board is shown at the moment of highest attention in the room. A sentence that names the
state is read as a working system with nothing outstanding.

#### Scenario: Nothing outstanding anywhere

- **WHEN** no work order is open at any school
- **THEN** the board states that there is no outstanding work, and shows no route, no zero
  and no empty list

#### Scenario: One school with nothing outstanding

- **WHEN** work is open elsewhere in the estate but not at the selected school
- **THEN** that school is absent from every route, and its panel states that there are no
  open work orders at this campus rather than showing a zero

### Requirement: The time the plan avoids is stated with its assumption and claims no money

Where the board states the time a plan avoids, it SHALL show beside the figure the
minutes-per-campus assumption it rests on, SHALL identify that assumption as an assumption
made for this demonstration rather than a measurement, SHALL state that a contractual
inspection round is not removed, and SHALL express the claim in stops and time with no
price, cost or rate.

This is the one figure on the board that is an argument rather than a reading, and an
argument whose assumption sits on another screen is an argument that gets quoted back at us
with the assumption missing. The figure is 25 minutes per campus, held in
`src/data/dispatch.js`, and its authority is this demonstration itself rather than any
published or measured source, which is exactly why it has to be printed beside the number.

#### Scenario: The assumption is beside the figure

- **WHEN** the avoided time is displayed
- **THEN** the minutes-per-campus assumption is displayed with it, without interaction, and
  is identified as an assumption rather than a measurement

#### Scenario: The claim is bounded

- **WHEN** the avoided time is displayed
- **THEN** the screen states that a contractual inspection round is not removed

#### Scenario: No money is claimed

- **WHEN** the avoided time is displayed
- **THEN** it is expressed in stops and in time, and no cost, price or rate appears with it
