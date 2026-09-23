# security-access Specification

## Purpose
What the platform watches for after hours, and what it refuses to watch at all. A door
held open on a plant room is a condition; a person moving through a school is not, and no
camera exists anywhere in the sensor model.
## Requirements
### Requirement: A door contact raises a condition when a door is held open

The platform SHALL raise a condition when a door contact reports the held-open state, and
SHALL NOT raise a condition merely because a door is open.

A door being open is somebody walking through it. At every campus, through a school day,
that is hundreds of openings and none of them is a fact anybody should be told about. Held
open is a distinct state a magnetic contact declares after its own local timer, and it is
the state the taxonomy has declared for this type since the taxonomy was written.

#### Scenario: An open door raises nothing

- **WHEN** a door contact reports open without the held-open state
- **THEN** no condition is raised, however many consecutive reports it stays open for

#### Scenario: A held-open door raises a security condition

- **WHEN** a door contact reports the held-open state for the sustain period
- **THEN** a condition of kind `security` is raised against that device, naming the room

#### Scenario: The condition clears when the door closes

- **WHEN** a door that was held open reports closed
- **THEN** the condition is no longer raised, and the alarm raised from it is cleared by
  the reading returning rather than by any operator action

### Requirement: The held-open state is reachable and is one of the declared states

The platform SHALL report the state of a door contact as one of the states the taxonomy
declares for that type, and the held-open state SHALL be reachable.

The taxonomy declares three states and the reading model produced two. A declared state
that nothing can produce is a specification that disagrees with the implementation, in the
document the buyer is being asked to trust as the product's structure.

#### Scenario: A held-open door reports the third state

- **WHEN** a door contact is in the held-open state
- **THEN** its state is reported as `held-open`, and `held-open` is among the states the
  taxonomy declares for the type

#### Scenario: Held open implies open

- **WHEN** a door contact reports the held-open state
- **THEN** it also reports as open, so no reading can describe a door that is closed and
  held open at once

### Requirement: Severity follows the room the door secures

The platform SHALL raise the held-open condition as CRITICAL for a room kind that secures
plant or chemicals, and as WARNING for every other room kind, and the condition SHALL state
the basis of that judgement as an operational rule.

A propped plant room door and a propped staircase door are different facts, and only the
room distinguishes them. The judgement is ours rather than a published standard's, and
saying so is what keeps the sourced citations elsewhere in the product worth anything.

#### Scenario: A plant room or laboratory is critical

- **WHEN** a held-open condition is raised against a door in a plant room or a laboratory
- **THEN** its severity is CRITICAL

#### Scenario: Any other room is a warning

- **WHEN** a held-open condition is raised against a door in any other room kind
- **THEN** its severity is WARNING

#### Scenario: The basis claims no standard it does not have

- **WHEN** a held-open condition is on screen
- **THEN** its basis names an operational rule and cites no regulation or published
  standard

### Requirement: The held-open condition reaches every existing surface without new code

The platform SHALL surface the held-open condition through the alert band, the campus twin,
the domain filter, the alarm lifecycle and the dispatch board, and SHALL do so without any
change to those modules.

This is criterion 2 argued along its other axis. Onboarding a campus costs no new code; so
does adding a rule inside a domain that already exists. If a view has to learn about doors,
the taxonomy is a diagram rather than a structure.

#### Scenario: The Security and Access filter has something in it

- **WHEN** the campus twin is filtered to the security-access domain at a campus with a
  held-open door
- **THEN** the room carrying that door is shown in that domain

#### Scenario: The condition can be acknowledged and can raise a job

- **WHEN** an operator acknowledges the held-open condition and raises a work order from it
- **THEN** the alarm stays active with an acknowledgement recorded against a role, and a
  general-trade work order is raised carrying a door closer

#### Scenario: Closing the job does not shut the door

- **WHEN** the work order raised from a held-open condition is closed while the door is
  still held open
- **THEN** the condition remains raised and the alarm remains active

### Requirement: The demonstration includes a held-open door at its own campus

The platform SHALL script a held-open plant room door as a fourth scenario, at a campus
that hosts no other scripted fault, and the scenario SHALL find its room by kind rather
than by name.

A domain that is reachable but never populated on the seeded run is a domain the room never
sees. Four faults at four campuses also give the portfolio ranking something to sort that
is not a coincidence of one school.

#### Scenario: The scenario names no school

- **WHEN** the scenario selects its room
- **THEN** it selects by room kind from the host campus registry, and the host campus is
  read from the roster

#### Scenario: An unusual seed does not crash the application

- **WHEN** the host campus registry contains no instrumented plant room for a given seed
- **THEN** the scenario falls back to another room carrying a door contact rather than
  throwing, and throws only if the campus has no door contact at all

### Requirement: Cubicle occupancy raises no condition, as a stated decision

The platform SHALL NOT raise any condition from cubicle occupancy, and the reason SHALL be
recorded in the code rather than left as an omission.

The obvious rule — a cubicle engaged for an unusually long time — is a surveillance feature
pointed at children in a school toilet. It is declined rather than deferred, on the same
ground as the no-cameras rule: student privacy is not a tradeoff this product offers.

#### Scenario: A long engagement raises nothing

- **WHEN** a cubicle occupancy sensor reports engaged for any number of consecutive reports
- **THEN** no condition is raised

#### Scenario: The decision is written down where the rule would have been

- **WHEN** the condition rules are read
- **THEN** the absence of a cubicle-occupancy rule is stated as a decision with its reason,
  at the point in the code where such a rule would otherwise sit

