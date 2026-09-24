## ADDED Requirements

### Requirement: The sentence names the producer, the engine's host and the depth of history

The sentence SHALL state what is producing the readings, SHALL state where the rule engine is
running, and SHALL state how much history sits behind the charts. In Demo it SHALL
additionally state the clock rate, because Demo does not run at real time.

These are the questions a technical evaluator asks in order, and answering them in the same
sentence is cheaper than being asked. Without the depth stated, a window of a few dozen
reports held in a browser tab reads as a database.

#### Scenario: Demo states its producer, its engine, its window and its clock

- **WHEN** the application is on screen in Demo
- **THEN** the sentence states that the readings are driven by the control board in this
  browser, that the rule engine runs in this browser, how many reports of history are held,
  and the clock rate

#### Scenario: Live states its producer and its engine

- **WHEN** Live is running against the API's own gateway
- **THEN** the sentence names the API's store as the source and the platform's model as what
  produces it, and states that the rule engine runs in the API

### Requirement: Every surface that shows a figure states its data source without interaction

Every surface showing a reading, a count or a money figure SHALL state its data source in
its frame as a word, visible without hover, click or any other interaction: the data
source's name, and in LIVE the host. The full composed sentence SHALL be reachable in one
interaction, in the session menu beside the control that changes the source. Both SHALL be
projected from the one module that composes them, and no surface SHALL word either itself.
No surface SHALL carry a further caption, note or qualifier describing its figures as
generated, simulated, illustrative or representative.

Ray's direction of 24 September 2026 took every such caption off the screen. The word that
remains is in the clock line that is already in every screenshot; it is one word, it is not a
disclaimer, and it is what keeps a photograph of the demonstration from being read as a live
estate.

#### Scenario: Each tab states its source in its own frame

- **WHEN** any tab is opened
- **THEN** its clock line names the data source, with no interaction required to reveal it

#### Scenario: The statement names the producer in Demo

- **WHEN** the workspace is in DEMO
- **THEN** the clock line names the demonstration source as a word, and the session menu's
  sentence says the readings are driven by the control board in this browser

#### Scenario: The statement names the host in Live

- **WHEN** the workspace is in LIVE
- **THEN** the clock line names the data source and the host the readings are read from

#### Scenario: No figure carries a simulation qualifier

- **WHEN** the analysis window, a device's detail, the caretaker roster, the dispatch board,
  the onboarding sequence and every Dashboard altitude are rendered
- **THEN** none of them carries a caption or note describing what it shows as generated,
  simulated, illustrative or representative

#### Scenario: A single-tab screenshot still carries its source

- **WHEN** an image is captured of one tab alone
- **THEN** the data source's word is legible in that image, in the clock line

#### Scenario: The statement and the sentence cannot drift

- **WHEN** the wording of either changes
- **THEN** exactly one module is edited and every surface changes

### Requirement: Anything borrowed from a real external source is attributed on the licence row

A building footprint, an administrative boundary, a crest or any other artefact taken from a
published external source SHALL carry that source, its licence and the identifiers needed to
check it, on a row of the session menu present on every surface that draws it and reachable
in one interaction. That row SHALL name every external source the current screen draws from,
whatever altitude it is at.

Two of the three attributions are licence conditions rather than courtesies —
OpenStreetMap's ODbL for the footprints, and the Singapore Open Data Licence for the
planning-area boundaries published through data.gov.sg — so they cannot be dropped by a
layout decision. If the row itself is to go, that is a compliance decision and not a layout
one.

#### Scenario: Every external source is named, at every altitude

- **WHEN** the session menu's attribution row is activated at the island, at a school, at a
  block and in a room
- **THEN** each external source the current screen draws from is named with its licence,
  including the footprint source, the boundary source and the crest source

#### Scenario: The build fails if a licensed source stops being named

- **WHEN** the built bundle is walked at every altitude with the attribution row opened
- **THEN** the build fails unless OpenStreetMap, ODbL, the URA Master Plan boundary source
  and the crest source are each named

## REMOVED Requirements

### Requirement: Quality is stated as a word wherever a reading is shown

**Reason**: A reading's quality leaves the screen (Ray, 24 September 2026). It stays on every
envelope, in the store, in ClickHouse and as a column of the analysis export.
**Migration**: None on screen.

### Requirement: An aggregate states the share of simulated rows in the window it aggregated

**Reason**: The analysis window's generated-share note is removed with the other simulation
qualifiers.
**Migration**: The analysis window note states the window and the scope only.

### Requirement: The sentence names the producer, the rule engine's host and the depth of history

**Reason**: The sentence no longer states that no sensor is installed, and the substitute-surface clause belonged to the retired 3D scene.
**Migration**: Replaced by "The sentence names the producer, the engine's host and the depth of history".

### Requirement: Every surface that shows a figure shows the source sentence without interaction

**Reason**: The per-figure qualifiers, including a reading’s quality in the room panel, are removed.
**Migration**: Replaced by "Every surface that shows a figure states its data source without interaction".

### Requirement: Anything borrowed from a real external source is attributed where it is drawn

**Reason**: The representative-arrangement caption is removed from the screen; the licence row stays.
**Migration**: Replaced by "Anything borrowed from a real external source is attributed on the licence row".
