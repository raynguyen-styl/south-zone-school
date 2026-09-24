## MODIFIED Requirements

### Requirement: Every surface that shows a figure shows the source sentence without interaction

Every surface showing a reading, a count or a money figure SHALL state its data source in
its frame as a word, visible without hover, click or any other interaction: the data
source's name, and in LIVE the host. The full composed sentence SHALL be reachable in one
interaction, in the session menu beside the control that changes the source. Both SHALL be
projected from the one module that composes them, and no surface SHALL word either itself.
Every figure derived from simulated readings SHALL keep its own qualifier where it is drawn.

CLAUDE.md rule 1 asks for the disclosure on the screen where the number appears, and a
screen is photographed, projected and quoted one tab at a time. What changed, at Ray's
direction on 24 September 2026, is that the chip and the paragraph came off the frame. The
word that remains is in the clock line that is already in every screenshot, and the
qualifiers beside each simulated figure — the analysis window note, the reading's quality,
the generated-interior caption — were never in the chip and are unchanged.

A hover-only statement would fail this requirement. A hover state is not in a screenshot,
and the screenshot is the artifact most likely to leave the room.

#### Scenario: Each tab states its source in its own frame

- **WHEN** any tab is opened
- **THEN** its clock line names the data source, with no interaction required to reveal it

#### Scenario: The statement names the producer in Demo

- **WHEN** the workspace is in DEMO
- **THEN** the clock line names the demonstration source as a word, and the session menu's
  sentence states that no sensor is installed and that the readings are generated in this
  browser

#### Scenario: The statement names the host in Live

- **WHEN** the workspace is in LIVE
- **THEN** the clock line names the data source and the host the readings are read from

#### Scenario: The full sentence is one interaction away, on every surface

- **WHEN** the session menu is opened on any surface carrying a figure
- **THEN** the full composed sentence is shown beside the data-source control

#### Scenario: The room panel qualifies the readings beside it

- **WHEN** a room is opened and a device's detail is shown with its reading
- **THEN** the detail states the reading's quality in the same frame as the reading

#### Scenario: A single-tab screenshot still carries its provenance

- **WHEN** an image is captured of one tab alone
- **THEN** the data source's word is legible in that image, in the clock line

#### Scenario: The statement and the sentence cannot drift

- **WHEN** the wording of either changes
- **THEN** exactly one module is edited and every surface changes

### Requirement: Anything borrowed from a real external source is attributed where it is drawn

A building footprint, an administrative boundary, a crest or any other artefact taken from a
published external source SHALL carry that source, its licence and the identifiers needed to
check it, on a row of the session menu present on every surface that draws it and reachable
in one interaction. That row SHALL name every external source the current screen draws from,
whatever altitude it is at. Layouts generated inside a real outline SHALL be labelled as a
representative arrangement rather than a drawing of record, and that label SHALL be visible
without interaction on the surface that draws them.

This is the mirror image of an undisclosed simulation: a real thing borrowed without
attribution misleads in the other direction, and the school roster on these screens is real,
public and known by heart to any contractor bidding on these campuses. Naming the footprint
and its identifiers is also what lets an evaluator check that the building on screen is
their building.

Two of the three attributions are licence conditions rather than courtesies —
OpenStreetMap's ODbL for the footprints, and the Singapore Open Data Licence for the
planning-area boundaries published through data.gov.sg — so they cannot be dropped by a
layout decision. The standing Credits control came off the frame at Ray's direction; the
obligation moved into the session menu, which is present on every surface, rather than
going away. If the row itself is to go, that is a compliance decision and not a layout one.

The provenance of a generated interior is a different thing and stays inline. It is not an
attribution; it is the statement that everything inside the real outline was made up, which
is rule 1 at the altitude where the made-up thing is drawn.

#### Scenario: Every external source is named, at every altitude

- **WHEN** the session menu's attribution row is activated at the island, at a school, at a
  block and in a room
- **THEN** each external source the current screen draws from is named with its licence,
  including the footprint source, the boundary source and the crest source

#### Scenario: A footprint names the source that supplied it

- **WHEN** a school's footprint is on screen and the attribution row is activated
- **THEN** the identifiers of the ways and relations the footprint came from are named

#### Scenario: Generated rooms are labelled as representative

- **WHEN** rooms cut from a real footprint are shown
- **THEN** the surface states without interaction that the arrangement is representative and
  is not a drawing of record

#### Scenario: Real identity and generated interior are labelled apart

- **WHEN** a screen shows a school's real name, address and cluster together with its
  generated blocks, rooms and devices
- **THEN** each of the two is labelled for what it is

#### Scenario: The build fails if a licensed source stops being named

- **WHEN** the built bundle is walked at every altitude with the attribution row opened
- **THEN** the build fails unless OpenStreetMap, ODbL, the URA Master Plan boundary source
  and the crest source are each named
