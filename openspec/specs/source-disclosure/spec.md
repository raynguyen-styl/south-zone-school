# source-disclosure Specification

## Purpose
The screen always states where its numbers came from, without a panel to open. A dashboard
that reads as live telemetry and is not is a misrepresentation to a buyer, not a rounding
error.

## Requirements

### Requirement: The sentence describing the data source is composed in exactly one place

The application SHALL compose the sentence that describes where its readings come from in
one module, and every surface that shows it SHALL print that composed sentence rather than
wording a claim of its own. No module outside the transport layer and the data layer SHALL
contain the mode names or the label that introduces that sentence.

A sentence written per surface is correct on the day it is written and wrong on the day the
system changes underneath it, and the surface nobody remembered to edit is the one the
evaluator reads. One composed sentence cannot disagree with itself, and a build gate is what
keeps a second, staler claim from appearing beside it.

#### Scenario: A view that words its own claim fails the build

- **WHEN** a module outside the transport layer and the data layer contains the literal text
  of a mode name or the source label
- **THEN** the build fails and names the file and the line

#### Scenario: Four surfaces print one sentence

- **WHEN** the source chip, the estate legend, a tab footer and the room panel are on screen
  in the same session
- **THEN** all four show the same sentence, character for character

### Requirement: In Live the sentence comes from the server's account of its own state

In Live the browser SHALL take the source sentence verbatim from the configuration the API
serves, which the API composes from the state it is actually running in, and SHALL NOT
substitute, shorten or extend it.

The question this build exists to survive is whether Live is really the same system, and a
sentence the browser composed is a claim nobody checked. Composing it where the sources,
the rule engine and the store actually are means the browser cannot word a claim the server
is not doing.

#### Scenario: The sentence on screen matches what the server serves

- **WHEN** Live is on screen and the API is running
- **THEN** the sentence rendered is identical to the source line in the served
  configuration

#### Scenario: Changing the server's source changes the sentence with no rebuild

- **WHEN** the API is restarted with a different source kind and the browser bundle is
  unchanged
- **THEN** the sentence on screen names the new source kind

### Requirement: The disclosure is proved present in the built script, inside the image build

The build SHALL fail unless every durable disclosure phrase is present in a built script
asset, and that check SHALL run inside the image build rather than only on a developer's
machine. Presence in page metadata alone SHALL NOT satisfy it.

The failure mode is invisible: a refactor drops a constant, or a minifier removes it, and
the build looks entirely normal. The one thing missing is the sentence that keeps the
demonstration honest, and nobody notices until an evaluator believes the readings are
measured. This gate has already caught a build whose only surviving copy of the phrase was
in a description tag no visitor ever sees, and metadata is not a screen.

#### Scenario: Deleting a phrase fails the image build

- **WHEN** a durable disclosure phrase is removed from the source and the image is built
- **THEN** the build fails and names the missing phrase

#### Scenario: Metadata alone does not pass

- **WHEN** a phrase is present in the page metadata but in no built script
- **THEN** the gate fails and states that the disclosure has left the screen

### Requirement: A stream that has stopped says so rather than letting the last paint read as live

While the browser is not receiving events, the source sentence SHALL state that the
connection is lost and how many heartbeats have been missed, and the figures already painted
SHALL NOT continue to be presented as current. Where the client has fallen back to polling,
the sentence SHALL say that rather than continuing to claim a live stream.

An estate with nothing wrong and an estate whose feed died look identical on a dashboard,
and the second one is the failure that discredits the platform in the room. The heartbeat is
5 s and the disconnected state is declared after three are missed, so the screen tells the
truth about a dead feed well inside the 30 s commitment the Build Brief sets for sensor to
dashboard.

#### Scenario: Killing the feed is visible in words within two heartbeats

- **WHEN** the API is stopped while Live is on screen
- **THEN** the word DISCONNECTED and the count of missed heartbeats appear within two
  heartbeats

#### Scenario: A buffered stream is named as buffered

- **WHEN** no event has arrived for the fallback interval and the client begins polling
- **THEN** the sentence states that the stream is buffered and that the screen is polling

### Requirement: Every reading carries a quality of measured or simulated, and a payload without one is refused

Every telemetry envelope SHALL carry a quality field whose value is exactly one of measured
or simulated. The API SHALL reject an ingested payload that omits it, SHALL count that
rejection, and SHALL show that count where system health is reported. Stored history SHALL
keep the value alongside the reading.

A sentence in the chrome is right until the day one measured sensor appears beside a hundred
generated ones, and then every sentence on every screen is wrong at once. A field on the
reading survives that day; a sentence does not. Refusing the payload rather than defaulting
it is what stops an unlabelled reading entering the store and becoming indistinguishable
later.

#### Scenario: An unlabelled payload is refused and counted

- **WHEN** a payload without a quality field is posted to the ingest route
- **THEN** it is rejected and the rejection is counted on the screen that reports system
  health

#### Scenario: Quality survives storage and retrieval

- **WHEN** a reading is written to history and later read back
- **THEN** it carries the quality it was stored with

#### Scenario: Two qualities on one screen each state their own

- **WHEN** a measured reading and a simulated reading appear in the same view
- **THEN** each states its own quality rather than taking a claim made for the screen

### Requirement: A figure the platform measured is distinguished from a figure it budgeted

Where the platform reports a latency or a delivery time, it SHALL mark as measured only the
leg it timed itself, SHALL label every other leg as a design budget, and SHALL show the
committed target of 30 s from sensor to dashboard beside them.

Definition of Done criterion 1 is the first number an evaluator checks, and an unlabelled
table of hops reads as an end-to-end measurement across radios, gateways and brokers that
nobody has installed. Naming the one real measurement is more persuasive than implying four,
because the one can be reproduced on the spot.

#### Scenario: Only the timed leg is marked measured

- **WHEN** the hop table is on screen
- **THEN** the leg the application timed is marked measured and every other leg is marked as
  a budget

#### Scenario: No claim is made across hardware that is not installed

- **WHEN** no sensor, gateway or broker exists in the path
- **THEN** no figure on that screen is presented as having been measured through one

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
