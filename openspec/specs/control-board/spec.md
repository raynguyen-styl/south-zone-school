# control-board Specification

## Purpose
The presenter's instrument, replacing a script nobody could deviate from. Every condition
the platform can raise is one button away, derived from the taxonomy and the threshold
table rather than authored — because the only question the room really has is what happens
when their school does something nobody rehearsed.

## Requirements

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
choosing another target by school, then section, then device, SHALL offer a random device of
a chosen sensor type as an alternative to picking one, and SHALL state the current target in
words before any scenario is fired. The board SHALL name the target's room rather
than its topic wherever the target is stated, including in the record of what has been fired.

Firing has to be two clicks while the room is watching. A dropdown hunt through blocks,
floors and rooms in front of a buyer reads as a presenter who does not know their own
product, and a scenario fired at a room nobody is looking at produces a change nobody sees.

The topic came off this surface because it is the integration argument printed where the
operational one belongs. A presenter says "the science lab at Henderson Road"; the string
that addresses it belongs on the screen an integrator opens.

#### Scenario: The board inherits the selection made in the twin

- **WHEN** a room is selected in the twin and the board is opened
- **THEN** the target strip names that school, section and room, and a fired scenario affects
  a device in that room

#### Scenario: The target is named by its room, never by its topic

- **WHEN** the target is stated, before or after firing
- **THEN** it is named by school, section, room and sensor type, and no topic string appears

#### Scenario: A random target of a kind is always a target that can carry the scenario

- **WHEN** a random device of a chosen type is requested for a scenario
- **THEN** the device selected is of the sensor type that scenario acts on, and the target is
  named by school, section, room and type before the scenario is fired

#### Scenario: The record of a firing names where it landed

- **WHEN** a scenario has been fired
- **THEN** the record names the room it was fired at, in words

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

Where injection is not offered, and where the demonstration controls have been disabled by
configuration, the board SHALL render every tile and every time control visible and disabled
with the reason stated on screen. The board SHALL NOT be omitted from the product.

Where a tile cannot fire at the **chosen device**, the board SHALL present the scenarios that
can fire at it as the working set, and SHALL keep the remainder on screen beneath a heading
that states they do not apply to this device and names the sensor type each one needs.

A missing button is read as a different product, and the whole argument of this build is
that the two modes are the same system with a different data source. A disabled control with
its reason beside it says that plainly, while an absent one invites the buyer to conclude
the demonstration mode was the only one that ever worked.

The same reasoning applies to a tile that does not match the chosen device, and it is why
those tiles are grouped rather than removed: the presenter has to be able to answer a
question about a capability they can still see, and the catalogue has to keep looking as
large as it is. What changes is the order. A presenter who has just chosen a device wants
that device's scenarios in front of them, not scattered through thirty-two tiles of which
most are grey.

#### Scenario: The board is present and inert where injection does not apply

- **WHEN** the application is in the source where readings arrive from outside the browser
- **THEN** every tile is visible, every tile is disabled, and the reason that injections
  exist only in the demonstration source is on screen

#### Scenario: The chosen device's scenarios are the working set

- **WHEN** a device is chosen
- **THEN** the scenarios that can fire at it are presented first, as a group headed by that
  device's sensor type

#### Scenario: The rest of the catalogue stays visible and says what it needs

- **WHEN** a device is chosen
- **THEN** every remaining scenario is still on screen, disabled, beneath a heading stating
  they do not apply to this device, each naming the sensor type it needs

#### Scenario: The time controls state why they do not move

- **WHEN** the time controls are shown in that source
- **THEN** they are visible and disabled and state that the clock runs at real time

#### Scenario: A disabled tile produces nothing

- **WHEN** a disabled tile is activated
- **THEN** no deviation is armed, no envelope is produced and no event is logged

### Requirement: Switching to the live source closes the board and says why it is inert

When the data source changes to LIVE while the board is the open tab of the Dashboard's side
panel, the application SHALL keep the board's tab offered and SHALL render the board inert as
the existing requirement demands, stating on the board that injection exists only in the
demonstration source. The board SHALL remain openable in LIVE.

A panel full of disabled buttons is still the honest thing to show in LIVE: the distinction
the existing requirement protects — that a missing control reads as a different product — is
protected by the tab staying present, staying labelled, and the board carrying the reason.
It no longer needs closing on the switch, because as a panel tab it no longer covers the
screen the buyer came to see.

#### Scenario: Switching to Live closes an open board

- **WHEN** the board is the open panel tab and the data source is changed to LIVE
- **THEN** the board's tab is still offered, every tile on it is disabled, and the board
  states that injection exists only in the demonstration source

#### Scenario: The board is still reachable in Live

- **WHEN** the board's panel tab is chosen in LIVE
- **THEN** every tile is visible, every tile is disabled, and the reason is on screen

#### Scenario: Switching back to Demo restores the board

- **WHEN** the data source is changed back to DEMO
- **THEN** the board's controls are live again and the target the presenter had chosen is
  still chosen

### Requirement: The target is chosen by school, then section, then device

The board SHALL offer its target through three successive choices — a school, then a section
within it, then a device within that section — and SHALL present the schools as a list
carrying each school's crest and name. Each choice SHALL narrow the next, and the board SHALL
state the chosen device in words, naming its school, its section, its room and its type.

A presenter hunting through one flat list of every device in the estate, in front of a
buyer, is the failure the target strip was meant to prevent and the flat picker reintroduced.
Three narrow choices are faster than one long one and, more importantly, they are the same
three levels the twin drills through — so the board's picker teaches the same model the
product is arguing for rather than a second, flatter one.

The crest is how a presenter finds the school they mean without reading. It is drawn at the
size the estate draws it and is never used as a product mark.

#### Scenario: The school list carries crests

- **WHEN** the board's school choice is rendered
- **THEN** each onboarded school is offered with its crest and its name

#### Scenario: Each choice narrows the next

- **WHEN** a school is chosen
- **THEN** the section choice offers only that school's sections, and the device choice
  offers only devices within the chosen section

#### Scenario: The chosen device is stated in words

- **WHEN** a device is chosen
- **THEN** the board names its school, its section, its room and its sensor type

#### Scenario: No school name is written into the board

- **WHEN** the board module is searched for a school identifier or name
- **THEN** none is found, and every name shown came from the roster

### Requirement: The board is reached from the Dashboard's side panel

The control board SHALL be offered as a tab of the Dashboard's side panel, beside the list
of what is at the current altitude, and SHALL NOT be offered from the session menu or from
any other working area. Choosing the tab SHALL be carried in the address so that the board
can be opened cold.

The board fires at what the presenter has on screen. A scenario fired at a room nobody is
looking at produces a change nobody sees, and a board three clicks away in a settings menu is
a board a presenter loses their place opening.

#### Scenario: The board is a panel tab

- **WHEN** the Dashboard is on screen and the panel's control-board tab is chosen
- **THEN** the board is shown in the panel, targeting the current selection, and the
  address carries the panel tab

#### Scenario: The session menu offers no board

- **WHEN** the session menu is opened on any working area
- **THEN** no control-board item is in it

#### Scenario: The board opens cold

- **WHEN** the application is opened at an address naming a school and the board's panel tab
- **THEN** the site plan is drawn with the board open beside it
