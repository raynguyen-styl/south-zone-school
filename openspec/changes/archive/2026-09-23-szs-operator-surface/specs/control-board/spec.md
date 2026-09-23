## ADDED Requirements

### Requirement: Switching to the live source closes the board and says why it is inert

When the data source changes to LIVE while the board is open, the application SHALL close
the board and SHALL state on the control that opens it that injection exists only in the
demonstration source. The board SHALL remain openable in LIVE, and SHALL render inert as the
existing requirement demands when it is opened.

A drawer full of disabled buttons left standing over a live dashboard is the worst of both
readings: it occupies the screen the buyer came to see, and every control on it is refusing.
Closing it when the source changes is what a presenter would do by hand a half-second later,
and the board is still one click away for the evaluator who asks what those buttons were.

This is not the board being hidden. The distinction the existing requirement protects — that
a missing control reads as a different product — is protected by the control that opens it
staying present, staying labelled, and carrying the reason.

#### Scenario: Switching to Live closes an open board

- **WHEN** the board is open and the data source is changed to LIVE
- **THEN** the board closes and the control that opens it states that injection exists only
  in the demonstration source

#### Scenario: The board is still reachable in Live

- **WHEN** the board is opened in LIVE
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

## MODIFIED Requirements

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
