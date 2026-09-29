# workspace-navigation Specification

## Purpose
Four working areas, declared once, each answering a different question — and the estate,
the school and the room as three altitudes of the first rather than three destinations. A
buyer counts the tabs and decides how big the product is.

## Requirements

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

### Requirement: Activating a school with no package begins onboarding rather than refusing

The estate SHALL treat activation of a school that has no installed package as a request to
onboard that school, SHALL open the onboarding sequence with that school's roster identity
already filled in and a control to choose the school's floor plan file, and SHALL NOT present a
dead marker, a disabled control with no explanation, or a message that offers the reader nothing
to do. A school for which a floor plan file is prepared SHALL lead the catalogue and SHALL be
marked *Staged*.

A greyed crest that does nothing is the most common way a demonstration tells a buyer that
the product only works for the schools in the demonstration. The opposite reading — that any
school on the map is one file away — is both true and the argument the pitch is making,
and it costs one activation to show rather than one slide to assert.

#### Scenario: A catalogue school opens the onboarding sequence

- **WHEN** a school with no installed package is activated on the estate
- **THEN** the onboarding sequence opens with a control to choose a floor plan file
- **AND** the school's name, cluster, address and coordinates are already present from the
  roster

#### Scenario: The staged school leads the catalogue

- **WHEN** the estate's catalogue is shown
- **THEN** Radin Mas Primary School is its first entry and reads *Staged*

#### Scenario: Nothing is offered to create until a file validates

- **WHEN** the onboarding sequence is open and no valid file has been chosen
- **THEN** no create control is offered, and a refused file's problems are listed

#### Scenario: Onboarding completes into the altitude that started it

- **WHEN** a floor plan file is accepted for that school and creation is confirmed
- **THEN** the twin tab shows that school's own twin
- **AND** the estate shows it as onboarded without a reload

#### Scenario: A school with no package carries no telemetry before onboarding

- **WHEN** the onboarding sequence is open and no package has been accepted
- **THEN** no reading, severity or count is shown for that school anywhere

### Requirement: The mode control lives in the navigation bar and is the only one

The application SHALL offer exactly one control that changes the data source, SHALL place it
in the session menu in the band, and SHALL state the active data source as a word in the
document without interaction. That statement MAY be made by the disclosure rather than by the
control itself. The control SHALL carry no standing description of either mode; what each
mode means SHALL reach a pointer through a tooltip and a screen reader through the accessible
name.

Which data a screen is showing is a property of the whole session, not of a view, and a buyer
who finds two mode controls has to ask which one won. The part of this requirement that is
load-bearing is **one**, and that a reader can tell which source is running **without
touching anything**.

**WHAT MOVED IS WHICH THING SAYS IT.** The control and the disclosure chip were both stating
the source, at opposite corners of the frame, in two registers: one as a highlighted segment,
one as a sentence. That is the same fact twice, and of the two copies the sentence is the one
worth keeping — `Generated in this browser — no sensor is installed` and `Read from the API —
served by {host}` tell a buyer what they actually need, which is not the name of a mode but
who produced the number they are looking at. It is also the copy that survives a screenshot,
which the earlier requirement that a toggle must not be read by position alone was really
about.

So the control may be behind a menu, and the word may come from the chip. What is still
forbidden is a screen on which the reader cannot tell, without interacting, where its numbers
came from.

#### Scenario: The mode is stated as a word

- **WHEN** the session menu is opened
- **THEN** the active mode is stated as a word, and by more than the position of a switch

#### Scenario: The active source is stated as a word without interaction

- **WHEN** any tab is rendered and nothing has been opened
- **THEN** the active data source is stated as a word in the document text

#### Scenario: There is one mode control

- **WHEN** the workspace is searched for controls that change the data source
- **THEN** exactly one is found

#### Scenario: Changing mode keeps the reader where they were

- **WHEN** the mode is changed while a room is selected
- **THEN** the same tab and the same selection are shown, fed by the other source

#### Scenario: Neither mode's description stands on screen

- **WHEN** the session menu is opened
- **THEN** neither mode's description is in the document text, and each is reachable as the
  control's tooltip and accessible name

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

### Requirement: The navigation states what needs attention before a tab is opened

The navigation SHALL carry, for each tab that owns work, a count of what is open and
unattended, SHALL derive those counts from the store rather than from a view, and SHALL
suppress a count that is zero rather than printing it.

An estates manager should be able to tell from the rail whether anything has happened since
they last looked. A zero printed beside every tab trains the reader to stop reading the rail,
which is the opposite of what the badge is for.

#### Scenario: A tab with open work carries its count

- **WHEN** work orders are open
- **THEN** the operations tab states how many, in the navigation

#### Scenario: A zero is suppressed

- **WHEN** nothing is open for a tab
- **THEN** no count is rendered beside it

### Requirement: Nothing in the navigation names a school

No module under `src/ui/` SHALL contain a school identifier or a school name as a literal,
and the rail, the strip and every label in them SHALL be composed from the roster and from
the store.

The taxonomy is the product and a school is data. A school id written into a navigation
module is the first crack in that argument, and it is the crack a buyer evaluating whether
this scales to forty-eight campuses is looking for. `qa/no-campus-literals.mjs` fails the
build on one.

#### Scenario: A school name in the navigation fails the build

- **WHEN** a school identifier is written into any module under `src/ui/`
- **THEN** the build fails and names the file and the literal

#### Scenario: The scope of the contract is not restated as standing prose

- **WHEN** the persistent frame is rendered
- **THEN** it carries no sentence counting the campuses under contract, the campuses
  onboarded or the clusters, because each of those is a fact the estate itself already draws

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

### Requirement: The active area is marked by more than colour, and a zero is never badged

The rail SHALL mark the active area by an inset marker and `aria-current` as well as by
tint, and SHALL carry a badge on an area only where that area's count is not zero.

A projector flattens an accent tint to nothing, and then a reader cannot tell which tab they
are on. A count printed beside every area teaches the reader to stop reading the rail, and
then they miss the one that is not zero.

#### Scenario: The active area survives a projector

- **WHEN** the accent tint is removed from the rendering
- **THEN** the active area is still identifiable from the marker and from `aria-current`

#### Scenario: An area with nothing waiting carries nothing

- **WHEN** an area's count is zero
- **THEN** no badge is rendered for it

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

### Requirement: The open counts are a tally of even cells, each carrying its word

The band SHALL present the open counts as cells of one width, divided from each other, each
carrying its figure above the word for what it counts. A count of zero SHALL NOT be drawn as a
cell. The figures SHALL be monospace with tabular figures, so that a count gaining a digit
moves nothing.

The estate's condition should be the first thing a reader takes from the screen and the last
thing they forget, and four small figures in a corner are neither. Cells of one width are what
make it readable as an instrument cluster: the positions can be learned once, so the third
figure is always Warning wherever the eye lands, and a reader walking in halfway through can
take the estate's state without anybody explaining it.

The words are not decoration. Traffic-light colour is never the only signal in this product,
and a bare coloured figure is exactly that.

#### Scenario: Every cell is the same width

- **WHEN** the tally is rendered with counts of one and eighteen
- **THEN** both cells occupy the same width and their figures sit on the same line

#### Scenario: A zero is not a cell

- **WHEN** a count is zero
- **THEN** no cell is drawn for it

#### Scenario: Every figure carries its word

- **WHEN** the tally is rendered
- **THEN** each figure has the word for what it counts in the document beside it

#### Scenario: A clean estate says so in words

- **WHEN** every count is zero
- **THEN** the band states that nothing is open, in words, rather than drawing four noughts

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
