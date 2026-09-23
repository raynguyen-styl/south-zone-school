## ADDED Requirements

### Requirement: The scenario catalogue is derived from the taxonomy rather than written by hand

The control board SHALL build its catalogue of scenarios from the sensor types and domains
declared in `src/data/taxonomy.js`, and SHALL group its tiles by the eight domains in the
order the Build Brief states them. The board SHALL NOT offer a scenario against a sensor
type, a domain or a discrete state that the taxonomy does not declare.

The only question the room actually has is what happens when a school does something
nobody rehearsed, and an authored list of faults answers only for the faults somebody
remembered. A catalogue that is a function of the taxonomy answers for everything the
platform can judge, which is the same argument as the one the buyer is being sold: the
taxonomy is the product and a school is configuration.

#### Scenario: A sensor type added to the taxonomy becomes fireable with no new code

- **WHEN** a sensor type is added to the taxonomy
- **THEN** the board offers at least one scenario against it, in its domain's group
- **AND** no module outside the data layer is edited to make that happen

#### Scenario: Every group on the board is a domain the brief names

- **WHEN** the catalogue is rendered
- **THEN** each group heading is one of the eight domains taken from the taxonomy, in the
  brief's order, and no group is headed by anything else

### Requirement: Every tile states what it will do before it is pressed

Each tile SHALL state, before it is fired, the threshold figure and unit the scenario will
cross, the authority and published basis of that threshold, the severity it expects to
produce and the number of reports it will take to produce it. Each tile SHALL offer a
control that advances exactly one report alongside the control that fires the scenario.

A presenter who promises CRITICAL and gets WARNING has lost the room, and a threshold that
sustains over several reports looks like a broken product for as long as the presenter
cannot say how many are left. Naming the published basis on the tile is also the moment the
figures stop being ours: an evaluator reads the authority beside the number rather than
taking the number on trust.

#### Scenario: A statutory tile names its authority and its figure

- **WHEN** the short-term ammonia scenario is on screen and has not been fired
- **THEN** the tile states 35 ppm, names the Workplace Safety and Health (General
  Provisions) Regulations First Schedule as its authority, states the severity CRITICAL and
  states how many reports it will take

#### Scenario: A tile that raises nothing says so instead of promising a severity

- **WHEN** a scenario exists to show behaviour that crosses no threshold
- **THEN** the tile states that it raises no alarm by design, in place of a severity

#### Scenario: A report can be advanced one at a time

- **WHEN** one report is stepped against an armed scenario
- **THEN** exactly one report is produced for the target device and the count of reports
  remaining before the promised severity falls by one

### Requirement: The build fails when any part of the taxonomy is unreachable from the board

A build gate SHALL fail when any of the 12 sensor types, any of the 8 domains, any state
declared by a discrete sensor type or any mission-critical condition kind ranked in
`src/data/thresholds.js` has no scenario on the board that reaches it.

"Every possibility can be shown" is worth nothing as a claim and everything as a checked
property. A hand-maintained catalogue satisfies one tile per type while leaving half the
states the platform can represent unreachable, and the state nobody can reach is the state
the buyer asks for.

#### Scenario: A declared discrete state with no scenario fails the build

- **WHEN** the scenario reaching a discrete sensor type's out-of-service state is removed
- **THEN** the catalogue coverage gate fails and names the unreachable state

#### Scenario: Full type coverage does not excuse a missing critical kind

- **WHEN** a catalogue reaches all 12 sensor types but no scenario raises one of the
  mission-critical condition kinds
- **THEN** the catalogue coverage gate fails and names that kind

### Requirement: The build fails when a tile does not produce the severity it promises

A build gate SHALL boot the platform without a browser, fire every scenario in the
catalogue, and fail when a scenario whose expectation names a severity does not produce
exactly that severity within the number of reports its tile states, or when a scenario
declared to raise no alarm raises one.

Completeness is worth much less than proven behaviour. A tile that promises CRITICAL and
delivers WARNING is a presenter contradicted by their own instrument in front of the buyer,
and it is the one failure no rehearsal reliably catches because thresholds move when the
generator is tuned.

#### Scenario: A tile that under-delivers its promise fails the build

- **WHEN** a scenario's deviation is weakened so that it produces WARNING where its tile
  promises CRITICAL
- **THEN** the scenario coverage gate fails and names the scenario, the promised severity
  and the severity produced

#### Scenario: A tile that promises nothing and raises something fails the build

- **WHEN** a scenario declared to raise no alarm by design produces an alarm
- **THEN** the scenario coverage gate fails and names that scenario

#### Scenario: The gate needs no browser

- **WHEN** the scenario coverage gate runs as part of the build
- **THEN** it completes without a DOM, a rendered view or a network request

### Requirement: The board carries scenarios for absence as well as for readings

The board SHALL offer scenarios that stop a device reporting, that exhaust a device's
battery, that return a silenced device to reporting and that take a whole school off the
air, in addition to the scenarios derived from a single sensor type.

Definition of Done criterion 3 is that a silent sensor is never a zero, and a catalogue
built only from readings can cross every threshold in the estate and never once show
absence. A buyer who has been sold on live telemetry is entitled to see what the screen does
when the telemetry stops, on demand, rather than being told it is handled.

#### Scenario: A silenced device reads as stale, not as nominal

- **WHEN** the silence scenario is fired at a device and its missed-report tolerance is
  exceeded
- **THEN** the device reads STALE with its missed-report count and shows no value
- **AND** the room containing it is not shown as NORMAL

#### Scenario: A silenced device can be brought back in front of the room

- **WHEN** the recover scenario is fired at a device that is reading STALE
- **THEN** the device resumes reporting, its missed-report count returns to nothing and its
  stale condition clears

#### Scenario: A school off the air is stale at every device, not empty

- **WHEN** the school-offline scenario is fired at an onboarded school
- **THEN** every device at that school reads STALE and no device reads a value of zero

### Requirement: Two scenarios demonstrate that an alarm and a work order are separate, one from each direction

The board SHALL carry a scenario that closes the newest open work order at the target while
leaving its alarm and the target's severity unchanged, and a scenario that raises planned
work at the target with no alarm behind it.

Definition of Done criterion 4 is the thing a technical evaluator checks first, and it is
normally answered with a paragraph. Two tiles answer it in one click each, from both
directions, which is the difference between the separation being asserted and the
separation being watched.

#### Scenario: Closing a job leaves the alarm where it was

- **WHEN** the close-job scenario is fired at a target with an open alarm and an open work
  order
- **THEN** the work order becomes closed, the alarm keeps its status and its audit trail,
  and the target keeps its severity on screen

#### Scenario: Planned work exists with no alarm behind it

- **WHEN** the planned-maintenance scenario is fired at a target with no active condition
- **THEN** an open work order exists at that target and the count of active conditions is
  unchanged

### Requirement: A scenario fires at the target the presenter already has on screen

The board SHALL take as its default target the selection last made in the twin, SHALL offer
picking a room on the plan, a random room of a chosen kind and the whole school as
alternatives, and SHALL state the current target in words before any scenario is fired.

Firing has to be two clicks while the room is watching. A dropdown hunt through blocks,
floors and rooms in front of a buyer reads as a presenter who does not know their own
product, and a scenario fired at a room nobody is looking at produces a change nobody sees.

#### Scenario: The board inherits the selection made in the twin

- **WHEN** a room is selected in the twin and the board is opened
- **THEN** the target strip names that school, block, floor and room, and a fired scenario
  affects a device in that room

#### Scenario: A random target of a kind is always a target that can carry the scenario

- **WHEN** a random room of a chosen kind is requested for a scenario
- **THEN** the room selected carries at least one device of the sensor type that scenario
  acts on, and the target strip names it before the scenario is fired

### Requirement: The board injects deviations and never writes to the alarm ledger

The board's command surface SHALL be limited to adding and removing deviations in the
reading generator and to operator actions that the dispatch surface already offers. The
board SHALL NOT create, acknowledge, clear, suppress or resolve an alarm, and resolving an
armed scenario SHALL remove the deviation only, leaving the alarm to clear through the rule
engine's own clear band.

A board that could clear an alarm directly would make every green screen in the
demonstration a screen the presenter could have produced by pressing a button, which is the
same misrepresentation as a human-clearable alarm and destroys the value of the rule engine
underneath. It is also Definition of Done criterion 4 at the one surface most likely to
breach it.

#### Scenario: Resolving a scenario does not clear its alarm by itself

- **WHEN** an armed scenario is resolved
- **THEN** the deviation is removed, and the alarm clears only once the readings return
  inside the clear band for that threshold

#### Scenario: The board's commands are enumerated and none touches the alarm ledger

- **WHEN** the board's command surface is enumerated by the conflation gate
- **THEN** no command writes to the alarm ledger

#### Scenario: A work-order tile uses the same action a caretaker would

- **WHEN** a tile acts on a work order
- **THEN** it invokes the operator action the dispatch surface offers, and changes no alarm

### Requirement: Every fired scenario is recorded as an injection with its identifier

The board SHALL record each firing in the event log as an injection carrying the scenario
identifier and the target, SHALL show each live deviation in an armed list with the contract
topic it publishes on, and SHALL show the contract topics of the most recent eight envelopes
on the bus.

An injected alarm that cannot later be told apart from an emergent one turns the event log
into something nobody can reason about, including the presenter half an hour later. The
topics are also the best evidence in the build that the contract is live rather than
documented, because an evaluator can read `styl/fm/{schoolId}/...` scrolling past and check
that school and building precede the sensor type.

#### Scenario: A firing leaves a traceable record

- **WHEN** a scenario is fired
- **THEN** the event log gains an entry marked as an injection, carrying that scenario's
  identifier and its target

#### Scenario: An armed deviation shows the topic it publishes on

- **WHEN** a scenario is armed
- **THEN** its row states the full contract topic of the affected device, and that topic is
  matched by the estate subscription `styl/fm/+/#`

#### Scenario: The log tail shows real contract topics

- **WHEN** envelopes are flowing
- **THEN** the last eight are listed with their contract topics, and each one parses back
  into a school, a building, a room and a sensor type

### Requirement: The coverage meter counts what this session actually fired

The board SHALL display, computed from the scenarios fired in the current session rather
than from the catalogue, how many of the 12 sensor types and how many of the 8 domains have
been exercised, and whether a silent sensor, a raised work order and an acknowledged alarm
have each been shown.

A presenter under time pressure cannot hold in their head which of eight domains they have
already covered, and the meter is what turns "we can show everything" into something the
room watches being demonstrated. A meter computed from the catalogue would read full before
a single tile was pressed, which is exactly the claim this change exists to stop making.

#### Scenario: A fresh session claims no coverage

- **WHEN** the board is opened and no scenario has been fired
- **THEN** the meter states that nothing has been fired yet rather than printing a zero

#### Scenario: The meter reaches full coverage by firing alone

- **WHEN** scenarios are fired until every sensor type and every domain has been exercised
- **THEN** the meter reads 12 of 12 types and 8 of 8 domains, with silent sensor, work
  order raised and alarm acknowledged each marked as shown

### Requirement: Nothing fires unless a person fires it

The platform SHALL begin a session with no injected deviation, and no scenario SHALL be
fired at boot, on a timer or by a key that repeats a previous firing. Every deviation present
in a session SHALL be traceable to an operator action in the event log.

A demonstration that opens with four faults already on screen is a script, and the honest
answer to what happens when a school does something unrehearsed is then that nothing
happens. Every fault being fired in front of the room is what makes the platform read as a
system rather than a recording, and it is what this change replaces the script with.

#### Scenario: A cold start has nothing armed

- **WHEN** the application has finished booting and no tile has been pressed
- **THEN** the armed list is empty and states that no scenario has been fired, and no
  injected condition is active

#### Scenario: No key re-fires a set of faults

- **WHEN** the keyboard shortcuts of the application are enumerated
- **THEN** none of them fires a scenario or a group of scenarios

### Requirement: Where the board cannot fire, it stays on screen and says why

In a mode where injection is not offered, and where the demonstration controls have been
disabled by configuration, the board SHALL render every tile and every time control visible
and disabled with the reason stated on screen. The board SHALL NOT be hidden or omitted.

A missing button is read as a different product, and the whole argument of this build is
that the two modes are the same system with a different data source. A disabled control with
its reason beside it says that plainly, while an absent one invites the buyer to conclude
the demonstration mode was the only one that ever worked.

#### Scenario: The board is present and inert where injection does not apply

- **WHEN** the application is in the mode where readings arrive from outside the browser
- **THEN** every tile is visible, every tile is disabled, and the reason that injections
  exist only in the demonstration mode is on screen

#### Scenario: The time controls state why they do not move

- **WHEN** the time controls are shown in that mode
- **THEN** they are visible and disabled and state that the clock runs at real time

#### Scenario: A disabled tile produces nothing

- **WHEN** a disabled tile is activated
- **THEN** no deviation is armed, no envelope is produced and no event is logged
