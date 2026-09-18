# trace-replay Specification

## Purpose
TBD - created by archiving change szs-brief-parity. Update Purpose after archive.
## Requirements
### Requirement: A presenter can scrub back through the reports held for a campus

The campus twin SHALL provide a control that moves the view back through the device
reports retained in memory, and forward again to the live instant.

Build Brief §13 lists Replay as one of six elements of the school twin, and §15 predicts
the question: *"Expect that question from an estates director and be ready to answer it
live."* The data is already retained — `engine.js` keeps a fixed window of readings per
device and the room panel already draws sparklines from it — so the missing part is a
control and an honest frame, not a data model.

**The position SHALL name a fixed report, not an offset from the latest one.** Leaving the
live instant anchors the view to the report it is showing, and the anchor SHALL NOT move
when the estate reports again. A position measured backwards from a moving instant put a
presenter in front of a screen whose thumb crept across its track and whose stated
timestamp advanced while nothing was touched, which is the opposite of what a replay
control is for.

#### Scenario: Scrubbing back moves the readings

- **WHEN** the presenter moves the control back by one position
- **THEN** every device value and every sparkline on the campus twin shows the reading at
  that position rather than the latest one

#### Scenario: Returning to live is one action

- **WHEN** the view is at any historical position
- **THEN** a single action returns it to the live instant, releases the anchor, and the
  control is reachable from the keyboard

#### Scenario: The floor plan reflects the scrubbed position

- **WHEN** the view is at a historical position
- **THEN** each room is drawn in the state derived from that position's readings, using the
  same derivation the live view uses

#### Scenario: A device with no reading at that position shows no value

- **WHEN** a device has fewer retained reports than the scrubbed position requires
- **THEN** it renders as having no reading rather than as a zero or as its latest value

#### Scenario: An anchored position does not move when a new report arrives

- **WHEN** the view is anchored to a historical report and the estate takes one or more
  further reports
- **THEN** the readings shown, and the instant stated beside the control, are the same as
  before those reports arrived

#### Scenario: New reports lengthen the reachable history rather than sliding the anchor

- **WHEN** the view is anchored and the estate takes a further report
- **THEN** the control's reachable range grows by that report at the live end, and the
  anchored position continues to name the same report

#### Scenario: The stated distance from live grows as the anchored moment recedes

- **WHEN** the view is anchored and the estate takes a further report
- **THEN** the stated number of reports back increases by one, because the same moment is
  now one report further from live — the instant stated alongside it does not change

#### Scenario: The stated instant and the stated position agree

- **WHEN** the view is at any historical position
- **THEN** the wall-clock instant stated beside the control is the instant of the report
  being shown, and it changes only when the presenter moves the control

#### Scenario: The control itself does not move or resize as its readout changes

- **WHEN** the readout changes between any two positions, including between live and the
  first report back, where the wording grows by around twenty characters
- **THEN** the slider keeps the same width, the same position on the screen and the same
  row height, so the thumb under a presenter's hand does not move on its own
- **AND** the space held for the readout is the width of the widest readout the retained
  window allows, which is known before the first report arrives and does not grow as the
  window fills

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

### Requirement: The platform states it when a replayed report leaves memory

The platform SHALL say so in words, and return to the live instant, when an anchored
report falls out of the window of reports this build holds in browser memory. It SHALL NOT
substitute the oldest report it still holds.

Showing a different report under an unchanged label is the exact failure the anchor
exists to prevent, and silently clamping would reintroduce it at the end of the window.
Build Brief §15 states that replay is free in the delivered platform because every event
lands in ClickHouse; the moment this build runs out is the moment to say both things — the
limit, and the delivered answer — rather than to describe them in the abstract.

#### Scenario: The anchored report ages out

- **WHEN** enough further reports arrive that the anchored report is no longer retained
- **THEN** the view returns to the live instant and states, in a sentence, that the report
  being replayed has left memory and how many reports this build holds

#### Scenario: The oldest retained report is never substituted silently

- **WHEN** the anchored report has aged out
- **THEN** no reading from any other report is shown under the aged-out position's label

#### Scenario: The delivered answer is stated with the limit

- **WHEN** the aged-out sentence is shown
- **THEN** it states that the delivered platform replays any day from its history store,
  so the limit is attributed to this build rather than to the platform

