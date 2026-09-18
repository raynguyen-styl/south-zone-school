## ADDED Requirements

### Requirement: A presenter can scrub back through the reports held for a campus

The campus twin SHALL provide a control that moves the view back through the device
reports retained in memory, and forward again to the live instant.

Build Brief §13 lists Replay as one of six elements of the school twin, and §15 predicts
the question: *"Expect that question from an estates director and be ready to answer it
live."* The data is already retained — `engine.js` keeps a fixed window of readings per
device and the room panel already draws sparklines from it — so the missing part is a
control and an honest frame, not a data model.

#### Scenario: Scrubbing back moves the readings

- **WHEN** the presenter moves the control back by one position
- **THEN** every device value and every sparkline on the campus twin shows the reading at
  that position rather than the latest one

#### Scenario: Returning to live is one action

- **WHEN** the view is at any historical position
- **THEN** a single action returns it to the live instant, and the control is reachable
  from the keyboard

#### Scenario: The floor plan reflects the scrubbed position

- **WHEN** the view is at a historical position
- **THEN** each room is drawn in the state derived from that position's readings, using the
  same derivation the live view uses

#### Scenario: A device with no reading at that position shows no value

- **WHEN** a device has fewer retained reports than the scrubbed position requires
- **THEN** it renders as having no reading rather than as a zero or as its latest value

### Requirement: Replay never presents reconstructed alarms as historical fact

While the view is at a historical position, the application MUST NOT display a set of
conditions or work orders as though it were the set that existed at that position.

Whether a reading has sustained long enough to become a condition depends on the ticks
before it, and that accumulation is held only at the live instant. A reconstructed alarm
list would be plausible, adjacent to real numbers, and false. CLAUDE.md rule 1 makes the
weaker version of this mistake — presenting something as live that is not — the failure the
whole product is designed to avoid.

#### Scenario: The alert band states that it is not being replayed

- **WHEN** the view is at a historical position
- **THEN** the alert band continues to show the live conditions and states that it is
  showing the live instant rather than the scrubbed one

#### Scenario: Work orders are not rewound

- **WHEN** the view is at a historical position
- **THEN** work orders raised during the session remain as they are, and nothing implies
  they have been rewound

### Requirement: The replay control states the extent of what it holds

The control SHALL state how much history this build retains and MUST NOT imply that an
arbitrary day can be replayed.

Build Brief §15 says replay is free *because every event lands in ClickHouse*. That is a
property of the delivered system. This build retains a bounded window in browser memory and
makes no network request, and the difference has to be visible at the point where a viewer
would otherwise assume otherwise.

#### Scenario: The extent is stated where the control is

- **WHEN** the replay control is on screen
- **THEN** it states the number of reports retained and names the component the delivered
  system would replay from

#### Scenario: The view is unmistakably marked while scrubbed

- **WHEN** the view is at any position other than the live instant
- **THEN** the campus twin carries a visible marker stating that it is replaying, using a
  word and not colour alone

#### Scenario: A campus with too little history says so

- **WHEN** fewer than two reports have been retained for a campus
- **THEN** the control states that there is not yet enough history to replay rather than
  rendering an inert control
