## MODIFIED Requirements

### Requirement: The workspace is four named tabs, and the navigation declares them once

The application SHALL present exactly four working areas — the dashboard, operations,
devices and analysis — declared as data in one module that the navigation, the router and
the view registry all read, and SHALL NOT present a fifth area, a duplicate of one of the
four under another name, or a tab whose only content is a link to another tab. The first
area SHALL be named Dashboard, and no label, hint, button or sentence in the product SHALL
call it a twin.

The prototype being replaced had six rail entries whose names described the module that
rendered them rather than the job the reader came to do, and two of them showed the same
conditions twice. A buyer counts the tabs and decides how big the product is; four tabs that
each answer a different question read as a platform, and six that overlap read as a
prototype that grew. Declaring them once is what stops the rail, the address and the mount
table disagreeing about what exists. "Dashboard" is the word the buyer uses for the thing
they are looking at; "twin" is the brief's word for the model behind it, and the model is not
what the tab is.

#### Scenario: The navigation and the router read one declaration

- **WHEN** a tab is added, removed or renamed
- **THEN** exactly one module is edited
- **AND** the navigation, the address and the view registry all change together

#### Scenario: There are four working areas

- **WHEN** the workspace is rendered
- **THEN** the navigation offers four areas and no more

#### Scenario: The first area is the Dashboard

- **WHEN** the product's copy is searched
- **THEN** the first area is labelled Dashboard, its address is `tab=dashboard`, and the word
  "twin" appears on no screen

#### Scenario: A tab that cannot mount says so in place

- **WHEN** a view throws while mounting
- **THEN** the tab states which area failed and leaves the rest of the workspace usable
- **AND** the failure is not rendered as an empty but healthy screen

### Requirement: Portfolio, school and room are one tab at three altitudes

The Dashboard tab SHALL carry the island, the school, the block and the room as four
altitudes of one selection, SHALL move between them by activating what is on screen rather
than by a separate navigation control, and SHALL state the current altitude and the path
taken to it as a breadcrumb.

The brief's own sentence is that the portfolio, the school and the room are the same twin
viewed at different distances. Splitting them across tabs makes that a claim on a slide
rather than something the reader experiences, and it forces the reader to re-find their
school after every move. One tab with a path is what makes the drill feel like one model.
The block earned its own altitude because a block is a stack of floors and a floor is what a
caretaker walks.

#### Scenario: Activating a school moves down an altitude

- **WHEN** an onboarded school is activated on the island
- **THEN** the same tab shows that school's site plan
- **AND** the breadcrumb states the island and the school

#### Scenario: Activating a section moves to the room altitude

- **WHEN** a block of a school is activated
- **THEN** the same tab shows that block's floor plan with its rooms and their worst status
- **AND** activating a room on it shows that room with its devices

#### Scenario: The path returns without losing the selection

- **WHEN** the reader activates the school entry in the breadcrumb from the room altitude
- **THEN** the school altitude is shown with that room still selected

#### Scenario: An altitude can be opened cold

- **WHEN** the application is opened at an address naming a school, a block, a level and a
  room
- **THEN** the Dashboard opens at the room altitude with that selection
- **AND** no other tab has to be visited first

### Requirement: Every tab states its data source without interaction

Each of the four tabs SHALL state its data source as a word in its frame, without the reader
opening a panel, expanding a note or hovering anything: the name of the data source in DEMO,
and the name of the data source with the host it is served by in LIVE. The full composed
sentence SHALL be reachable in one interaction, in the session menu beside the control that
changes the source, and both the word and the sentence SHALL be projected from the one
module that composes them.

A disclosure the reader has to go looking for is a disclosure that will not be in the
screenshot, and the artifact most likely to leave the room is a screenshot. What changed is
the length again: the chip and the paragraph came off the frame at Ray's direction, and what
remains without interaction is the one word that decides how a figure is read, in the clock
line that is already in every screenshot. Every simulated figure still carries its own
qualifier where it is drawn.

Making it a tooltip instead would satisfy the letter of *the screen says so* and not its
purpose, because a hover state does not appear in a photograph.

#### Scenario: The sentence is present on each tab

- **WHEN** each of the four tabs is rendered
- **THEN** the data source's name is stated in the frame's clock line without interaction

#### Scenario: The statement names the producer

- **WHEN** the workspace is in DEMO
- **THEN** the clock line names the demonstration source, and the session menu's sentence
  says that no sensor is installed and that the readings are generated in this browser

#### Scenario: The statement names the host in Live

- **WHEN** the workspace is in LIVE
- **THEN** the clock line names the data source and the host the readings are read from

#### Scenario: The full sentence is one interaction away

- **WHEN** the session menu is opened
- **THEN** the full composed sentence is shown beside the data-source control

#### Scenario: The sentence is composed once

- **WHEN** the wording of either changes
- **THEN** exactly one module is edited and all four tabs change

### Requirement: One persistent rail carries identity, the areas and the session controls

The application SHALL present exactly one persistent rail carrying the product identity and
the four working areas with their badges, and SHALL NOT place any other control in it. The
controls that are properties of the session rather than of a screen — the data source, the
theme and the attribution of what the product borrows — SHALL be gathered behind exactly one
menu in the band above the content. No other region SHALL persist across every tab except
that band and the clock line at the foot of the content.

A reader looking for *how do I change what I am looking at* should find those controls in one
place. They are settings rather than instruments — chosen in the first minute of a
demonstration and then left alone — so they belong behind one menu rather than standing
permanently in the frame. The control board left the menu because it is not a setting: it is
an instrument, and it belongs beside the thing it fires at, on the Dashboard's side panel.
The strip that carried the disclosure chip and the attribution control is gone; the clock
line is what remains of it.

**The rail is left with one job: where am I.** That is what lets it be read without being
looked at, which is the only thing a persistent rail is for.

#### Scenario: The session controls are in the rail

- **WHEN** the workspace is searched for the data-source control, the theme control and the
  attribution
- **THEN** none of the three is in the rail; the rail carries the areas alone

#### Scenario: Nothing persistent stands outside the rail and the strip

- **WHEN** the workspace is searched for regions present on every tab
- **THEN** the rail, the band and the clock line are found, and none carries a sentence of
  standing description

#### Scenario: The session controls are behind one menu

- **WHEN** the workspace is searched for the data-source control, the theme control and the
  attribution
- **THEN** all three are found within one menu, and that menu is in the band

#### Scenario: The control board is not a session control

- **WHEN** the session menu is opened on any tab
- **THEN** it offers no control board; the board is reached from the Dashboard's side panel

#### Scenario: The rail carries the areas and nothing else

- **WHEN** the rail is rendered
- **THEN** it contains the product identity and the four working areas with their badges, and
  no control that changes the data source, the theme or the board

#### Scenario: Nothing persistent stands outside the rail, the band and the strip

- **WHEN** the workspace is searched for regions present on every tab
- **THEN** exactly three are found — the rail, the band and the clock line — and none carries
  a sentence of standing description

#### Scenario: The rail carries no standing prose

- **WHEN** the rail is rendered
- **THEN** it contains the four area names and their badges, and no sentence explaining what
  an area is for

### Requirement: The band states where you are, and says nothing the screen below is saying

The band above the content SHALL state the reader's place as one breadcrumb: every ancestor
of the place as a crumb that navigates, and the place itself as the final crumb, marked as
current and set at the title's weight. It SHALL NOT restate a figure, a count or a
description that the region below it already carries.

A frame that describes its own contents is a frame competing with them. The estate's title
was a count of the markers drawn directly beneath it and a restatement of the tally beside
it; a section's title repeated its own last crumb and then the device counts the panel row
below was already carrying. Both are the standing scope line under another name. What
changed is that the place is now the last crumb rather than a separate title, so the trail
reads as one breadcrumb from the island to the room — which is what Ray asked for and what a
reader arriving mid-demonstration needs.

On a working area other than the Dashboard the breadcrumb is the area's name alone.

#### Scenario: The title is the place and the crumbs are its ancestors

- **WHEN** a room within a block within a school is open
- **THEN** the breadcrumb reads the island, the school, the block, the level and the room, in
  that order, with the room as the final crumb marked current

#### Scenario: The estate has a title and no crumbs

- **WHEN** the island is shown
- **THEN** the breadcrumb carries the island's name alone, marked current, with no ancestor
  before it

#### Scenario: The band restates nothing the content carries

- **WHEN** any altitude is shown
- **THEN** the band carries no count, no device figure and no sentence of description that
  appears in the region below it

#### Scenario: A crumb navigates

- **WHEN** an ancestor crumb is activated
- **THEN** the selection moves to the place that crumb names

## ADDED Requirements

### Requirement: Activating the Dashboard area returns to the island

Activating the Dashboard area in the rail SHALL clear the school, block, level, room, device
and inspected thing from the selection and show the island, whether the reader is on another
tab or already on the Dashboard at a lower altitude.

The rail's areas are how a presenter gets home. An area that keeps whatever was open makes the
Dashboard the one place in the product that cannot be left by clicking its own name.

#### Scenario: From another tab

- **WHEN** a school is selected and the reader is on Operations, and the Dashboard area is
  activated
- **THEN** the island is shown with no school selected

#### Scenario: From a lower altitude

- **WHEN** a room is open on the Dashboard and the Dashboard area is activated
- **THEN** the island is shown with no school, block, level, room or device selected
