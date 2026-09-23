## MODIFIED Requirements

### Requirement: Every surface that shows a figure shows the source sentence without interaction

Every surface showing a reading, a count or a money figure SHALL state its data source in
its own frame, visible without hover, click or any other interaction. That statement SHALL
name the producer and, in LIVE, the host. The full composed sentence SHALL be reachable in
one interaction from that statement, on every surface that carries it. Both SHALL be
projected from the one module that composes them, and no surface SHALL word either itself.

CLAUDE.md rule 1 asks for the disclosure on the screen where the number appears, and a
screen is photographed, projected and quoted one tab at a time. A disclosure that lives only
in the chrome of another view travels nowhere with the figure it qualifies.

What changed is the length. A paragraph and a clause make the same disclosure, and the
paragraph was standing in the frame at every moment of a twenty-minute demonstration, in the
region the reader's eye returns to between questions. `no sensor is installed` in DEMO, and
the host's name in LIVE, are the two facts that decide whether a figure can be trusted. The
remainder is elaboration, and elaboration can be one interaction away without becoming a
disclosure the reader has to go looking for — because the clause that leads to it is the
thing in the photograph.

A hover-only disclosure would fail this requirement. A hover state is not in a screenshot,
and the screenshot is the artifact most likely to leave the room.

#### Scenario: Each tab states its source in its own frame

- **WHEN** any tab is opened
- **THEN** its frame states the source, with no interaction required to reveal it

#### Scenario: The statement names the producer in Demo

- **WHEN** the workspace is in DEMO
- **THEN** the statement says that no sensor is installed and that the readings are
  generated in this browser

#### Scenario: The statement names the host in Live

- **WHEN** the workspace is in LIVE
- **THEN** the statement names the host the readings are read from

#### Scenario: The full sentence is one interaction away, on every surface

- **WHEN** the statement is activated on any surface carrying a figure
- **THEN** the full composed sentence is shown on that surface

#### Scenario: The room panel qualifies the readings beside it

- **WHEN** a room is opened and its devices are listed with their readings
- **THEN** the panel states the source in the same frame as those readings

#### Scenario: A single-tab screenshot still carries its provenance

- **WHEN** an image is captured of one tab alone
- **THEN** the source statement is legible in that image

#### Scenario: The statement and the sentence cannot drift

- **WHEN** the wording of either changes
- **THEN** exactly one module is edited and every surface changes

### Requirement: Anything borrowed from a real external source is attributed where it is drawn

A building footprint, an administrative boundary, a crest or any other artefact taken from a
published external source SHALL carry that source, its licence and the identifiers needed to
check it, on a control present in the frame of every surface that draws it and reachable in
one interaction. That control SHALL name every external source the current screen draws
from, whatever altitude it is at. Layouts generated inside a real outline SHALL be labelled
as a representative arrangement rather than a drawing of record, and that label SHALL be
visible without interaction on the surface that draws them.

This is the mirror image of an undisclosed simulation: a real thing borrowed without
attribution misleads in the other direction, and the school roster on these screens is real,
public and known by heart to any contractor bidding on these campuses. Naming the footprint
and its identifiers is also what lets an evaluator check that the building on screen is
their building.

Two of the three attributions are licence conditions rather than courtesies —
OpenStreetMap's ODbL for the footprints, and the Singapore Open Data Licence for the
planning-area boundaries published through data.gov.sg — so they cannot be dropped by a
layout decision. What they do not require is a standing line of credits in the frame, and
every commercial mapping surface discharges the same obligation through a control rather
than a caption. A control also states **more** than the line it replaces, which named two of
the three sources and appeared at one altitude.

The provenance of a generated interior is a different thing and stays inline. It is not an
attribution; it is the statement that everything inside the real outline was made up, which
is rule 1 at the altitude where the made-up thing is drawn.

#### Scenario: Every external source is named, at every altitude

- **WHEN** the attribution control is activated at the estate, at a school and in a room
- **THEN** each external source the current screen draws from is named with its licence,
  including the footprint source, the boundary source and the crest source

#### Scenario: A footprint names the source that supplied it

- **WHEN** a school's footprint is on screen and the attribution control is activated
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

- **WHEN** the built bundle is walked at every altitude with the attribution control opened
- **THEN** the build fails unless OpenStreetMap, ODbL, the URA Master Plan boundary source
  and the crest source are each named
