## ADDED Requirements

### Requirement: Each count in the band opens the list behind it and leads to its place

Each cell of the band's tally — Critical, Not reporting, Warning, Work open and Overdue —
SHALL be a control that opens a list of the alarms or work orders it counts, drawn from the
same partition the count is computed from, each item naming what it is and where it is in
words. Activating an item SHALL take the reader to that item's room on the Dashboard, with
the item's device selected where it has one. One list SHALL be open at a time; it SHALL stay
open while reports arrive, and SHALL close on Escape, on activating an item or on a click
outside it. A list longer than thirty items SHALL end with a way to the Operations area.

Ray's direction of 24 September 2026: *two critical* in the band is a figure a presenter can
read but not act on. The list is the shortest path from the number the room is looking at to
the place it describes, and building it from the count's own partition means the list and
the figure cannot disagree.

#### Scenario: The critical cell lists the critical alarms

- **WHEN** the Critical cell reads 2 and is activated
- **THEN** a list of exactly those two alarms opens, each naming its condition, its school
  and its room

#### Scenario: An item takes the reader to its room

- **WHEN** an alarm in the list is activated
- **THEN** the Dashboard opens at that alarm's room with its device selected, and the list
  closes

#### Scenario: Work open lists the open jobs

- **WHEN** the Work open cell is activated
- **THEN** a list of the open work orders opens, each naming its trade or summary and its
  room, and activating one opens that room on the Dashboard

#### Scenario: An open list survives a report

- **WHEN** a list is open and a report arrives
- **THEN** the list stays open and reflects the new partition

## MODIFIED Requirements

### Requirement: Every tab states its data source without interaction

Each of the four tabs SHALL state its data source as a word in its frame, without the reader
opening a panel, expanding a note or hovering anything: the name of the data source in DEMO,
and the name of the data source with the host it is served by in LIVE. The full composed
sentence SHALL be reachable in one interaction, in the session menu beside the control that
changes the source, and both the word and the sentence SHALL be projected from the one
module that composes them.

The artifact most likely to leave the room is a screenshot, and the word in the clock line
is in every screenshot. It is one word and not a disclaimer, and it is what stops a picture
of demonstration readings from being read as a live estate.

#### Scenario: The sentence is present on each tab

- **WHEN** each of the four tabs is rendered
- **THEN** the data source's name is stated in the frame's clock line without interaction

#### Scenario: The statement names the producer

- **WHEN** the workspace is in DEMO
- **THEN** the clock line names the demonstration source, and the session menu's sentence
  says what drives the readings and where the rule engine runs

#### Scenario: The statement names the host in Live

- **WHEN** the workspace is in LIVE
- **THEN** the clock line names the data source and the host the readings are read from

#### Scenario: The full sentence is one interaction away

- **WHEN** the session menu is opened
- **THEN** the full composed sentence is shown beside the data-source control

#### Scenario: The sentence is composed once

- **WHEN** the wording of either changes
- **THEN** exactly one module is edited and all four tabs change
