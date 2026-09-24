## ADDED Requirements

### Requirement: The target is chosen by school, section, level, room and device

The board SHALL offer its target through five successive choices — a school, then a section
within it, then a level of that section, then a room on that level, then a device in that
room — and SHALL present the schools as a list carrying each school's crest and name. Each
choice SHALL narrow the next, SHALL disable any option holding no device, and the board SHALL
state the chosen device in words, naming its school, its section, its level, its room and its
type.

Ray's direction of 24 September 2026: a presenter describes a target the way the buyer
would — *level two, the girls' washroom* — and a device list per section made them read every
room on every floor to find it. Five narrow choices are the altitudes the Dashboard drills
through, so the board teaches the same model the product is arguing for.

#### Scenario: The school list carries crests

- **WHEN** the board's school choice is rendered
- **THEN** each onboarded school is offered with its crest and its name

#### Scenario: Each choice narrows the next

- **WHEN** a section is chosen
- **THEN** the level choice offers only that section's levels, the room choice only rooms on
  the chosen level, and the device choice only devices in the chosen room

#### Scenario: An empty option cannot be chosen

- **WHEN** a level or a room holds no device
- **THEN** it is offered disabled

#### Scenario: The chosen device is stated in words

- **WHEN** a device is chosen
- **THEN** the board names its school, its section, its level, its room and its sensor type

#### Scenario: No school name is written into the board

- **WHEN** the board module is searched for a school identifier or name
- **THEN** none is found, and every name shown came from the roster

### Requirement: A scenario fires at the target already on screen

The board SHALL take as its default target the device selected on the Dashboard, else a
device in the selected room, else on the selected level, else in the selected block, else at
the selected school, SHALL offer choosing another target by school, section, level, room and
device, and SHALL state the current target in words before any scenario is fired. The board
SHALL name the target's room rather than its topic wherever the target is stated, including
in the record of what has been fired.

Firing has to be two clicks while the room is watching, and a scenario fired at a room nobody
is looking at produces a change nobody sees. The topic stays off this surface because it is
the integration argument printed where the operational one belongs.

#### Scenario: The board inherits the selection made on the Dashboard

- **WHEN** a room is selected on the Dashboard and the board is opened
- **THEN** the board's choices name that school, section, level and room, and a fired
  scenario affects a device in that room

#### Scenario: The target is named by its room, never by its topic

- **WHEN** the target is stated, before or after firing
- **THEN** it is named by school, section, level, room and sensor type, and no topic string
  appears

#### Scenario: The record of a firing names where it landed

- **WHEN** a scenario has been fired
- **THEN** the record names the room it was fired at, in words

## MODIFIED Requirements

### Requirement: The board is reached from the Dashboard's side panel

The control board SHALL be offered as a tab of the Dashboard's side panel, beside the list
of what is at the current altitude, SHALL carry no control of its own that closes it, and
SHALL NOT be offered from the session menu or from any other working area. Choosing the tab
SHALL be carried in the address so that the board can be opened cold.

The board fires at what the presenter has on screen. It is left the way it is reached — by
the panel's other tab — and a close button on a panel tab is a leftover of the drawer it used
to be.

#### Scenario: The board is a panel tab

- **WHEN** the Dashboard is on screen and the panel's control-board tab is chosen
- **THEN** the board is shown in the panel, targeting the current selection, and the
  address carries the panel tab

#### Scenario: The board has no close control

- **WHEN** the board is open
- **THEN** no control on the board closes it, and choosing the panel's Places tab returns to
  the place list

#### Scenario: The session menu offers no board

- **WHEN** the session menu is opened on any working area
- **THEN** no control-board item is in it

#### Scenario: The board opens cold

- **WHEN** the application is opened at an address naming a school and the board's panel tab
- **THEN** the site plan is drawn with the board open beside it

## REMOVED Requirements

### Requirement: The coverage meter counts what this session actually fired

**Reason**: The coverage line is removed from the board (Ray, 24 September 2026). Coverage
of the taxonomy stays a build-time property proved by `qa/scenario-coverage.mjs` and the
catalogue-coverage gate.
**Migration**: None on screen; the fired log still records every firing.

### Requirement: The target is chosen by school, then section, then device

**Reason**: The target is chosen down to level and room, and the random device of a chosen
type is removed.
**Migration**: Replaced by "The target is chosen by school, section, level, room and device".

### Requirement: A scenario fires at the target the presenter already has on screen

**Reason**: The random device of a chosen type is removed and the target is chosen down to level and room.
**Migration**: Replaced by "A scenario fires at the target already on screen".
