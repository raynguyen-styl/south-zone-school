# workspace-navigation Specification

## Purpose
Four working areas, declared once, each answering a different question — and the estate,
the school and the room as three altitudes of the first rather than three destinations. A
buyer counts the tabs and decides how big the product is.

## Requirements

### Requirement: The workspace is four named tabs, and the navigation declares them once

The application SHALL present exactly four working areas — the twin, operations, devices and
analysis — declared as data in one module that the navigation, the router and the view
registry all read, and SHALL NOT present a fifth area, a duplicate of one of the four under
another name, or a tab whose only content is a link to another tab.

The prototype being replaced had six rail entries whose names described the module that
rendered them rather than the job the reader came to do, and two of them showed the same
conditions twice. A buyer counts the tabs and decides how big the product is; four tabs that
each answer a different question read as a platform, and six that overlap read as a
prototype that grew. Declaring them once is what stops the rail, the address and the mount
table disagreeing about what exists.

#### Scenario: The navigation and the router read one declaration

- **WHEN** a tab is added, removed or renamed
- **THEN** exactly one module is edited
- **AND** the navigation, the address and the view registry all change together

#### Scenario: There are four working areas

- **WHEN** the workspace is rendered
- **THEN** the navigation offers four areas and no more

#### Scenario: A tab that cannot mount says so in place

- **WHEN** a view throws while mounting
- **THEN** the tab states which area failed and leaves the rest of the workspace usable
- **AND** the failure is not rendered as an empty but healthy screen

### Requirement: Portfolio, school and room are one tab at three altitudes

The twin tab SHALL carry the estate, the school and the room as three altitudes of one
selection, SHALL move between them by activating what is on screen rather than by a separate
navigation control, and SHALL state the current altitude and the path taken to it.

The brief's own sentence is that the portfolio, the school and the room are the same twin
viewed at different distances. Splitting them across tabs makes that a claim on a slide
rather than something the reader experiences, and it forces the reader to re-find their
school after every move. One tab with a path is what makes the drill feel like one model.

#### Scenario: Activating a school moves down an altitude

- **WHEN** an onboarded school is activated on the estate
- **THEN** the same tab shows that school's twin
- **AND** the path states the estate and the school

#### Scenario: Activating a section moves to the room altitude

- **WHEN** a section of a school is activated
- **THEN** the same tab shows the rooms in that section with their worst status
- **AND** activating a room shows that room with its devices

#### Scenario: The path returns without losing the selection

- **WHEN** the reader activates the school entry in the path from the room altitude
- **THEN** the school altitude is shown with that room still selected

#### Scenario: An altitude can be opened cold

- **WHEN** the application is opened at an address naming a school and a room
- **THEN** the twin tab opens at the room altitude with that selection
- **AND** no other tab has to be visited first

### Requirement: Activating a school with no package begins onboarding rather than refusing

The estate SHALL treat activation of a school that has no installed package as a request to
onboard that school, SHALL open the onboarding sequence with that school's roster identity
already filled in, and SHALL NOT present a dead marker, a disabled control with no
explanation, or a message that offers the reader nothing to do.

A greyed crest that does nothing is the most common way a demonstration tells a buyer that
the product only works for the schools in the demonstration. The opposite reading — that any
school on the map is one package away — is both true and the argument the pitch is making,
and it costs one activation to show rather than one slide to assert.

#### Scenario: A catalogue school opens the onboarding sequence

- **WHEN** a school with no installed package is activated on the estate
- **THEN** the onboarding sequence opens
- **AND** the school's name, cluster, address and coordinates are already present from the
  roster

#### Scenario: Onboarding completes into the altitude that started it

- **WHEN** a package is accepted for that school
- **THEN** the twin tab shows that school's own twin
- **AND** the estate shows it as onboarded without a reload

#### Scenario: A school with no package carries no telemetry before onboarding

- **WHEN** the onboarding sequence is open and no package has been accepted
- **THEN** no reading, severity or count is shown for that school anywhere

### Requirement: The mode control lives in the navigation bar and is the only one

The application SHALL place the data-source control in the rail's session controls, SHALL
state the active mode as a word rather than by the position of a switch alone, and SHALL NOT
offer a second control anywhere that changes the data source. The control SHALL carry no
standing description of either mode; what each mode means SHALL reach a pointer through a
tooltip and a screen reader through the accessible name.

Which data a screen is showing is a property of the whole session, not of a view, and a
buyer who finds two mode controls has to ask which one won. Stating the mode as a word is the
same rule as severity: a toggle rendered only as a position is unreadable on a projector and
to a reader who cannot see its accent colour. What moved is only the address. An earlier
version of this requirement fixed the control to the navigation bar, and the navigation bar
is being emptied; the part that was load-bearing is **one**, not **where**.

The descriptions came off the screen because they were a paragraph of standing prose in the
one region visible at every moment of a demonstration, and they crowded out the sentence
that genuinely must be legible without interaction — where the numbers came from — which is
a separate region and is stated on every tab regardless.

#### Scenario: The mode is stated as a word

- **WHEN** the rail is rendered
- **THEN** the active mode is stated as a word in document text

#### Scenario: There is one mode control

- **WHEN** the workspace is searched for controls that change the data source
- **THEN** exactly one is found

#### Scenario: Changing mode keeps the reader where they were

- **WHEN** the mode is changed while a room is selected
- **THEN** the same tab and the same selection are shown, fed by the other source

#### Scenario: Neither mode's description stands on screen

- **WHEN** the rail is rendered
- **THEN** neither mode's description is in the document text, and each is reachable as the
  control's tooltip and accessible name

### Requirement: Every tab states its data source without interaction

Each of the four tabs SHALL state its data source without the reader opening a panel,
expanding a note or hovering anything. That statement SHALL name the producer, and in LIVE
SHALL name the host. The full composed sentence SHALL remain reachable in one interaction,
and both the statement and the sentence SHALL be projected from the one module that composes
them.

A disclosure the reader has to go looking for is a disclosure that will not be in the
screenshot, and the artifact most likely to leave the room is a screenshot. What changed is
the length, not the presence: a clause carries the same fact as a paragraph and survives in
a frame that a paragraph was crowding. `no sensor is installed` in DEMO and the host's name
in LIVE are the two facts a reader needs to decide whether to trust a figure; the rest of
the sentence is elaboration and elaboration can be one click away.

Making it a tooltip instead would satisfy the letter of *the screen says so* and not its
purpose, because a hover state does not appear in a photograph.

#### Scenario: The sentence is present on each tab

- **WHEN** each of the four tabs is rendered
- **THEN** its data source is stated in the document without interaction

#### Scenario: The statement names the producer

- **WHEN** the workspace is in DEMO
- **THEN** the statement says that no sensor is installed and that the readings are
  generated in this browser

#### Scenario: The statement names the host in Live

- **WHEN** the workspace is in LIVE
- **THEN** the statement names the host the readings are read from

#### Scenario: The full sentence is one interaction away

- **WHEN** the statement is activated
- **THEN** the full composed sentence is shown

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

The application SHALL present exactly one persistent rail carrying, in order: the product
identity, the four working areas with their badges, and the controls that are properties of
the session rather than of a screen — the data source, the control board and the theme. No
other region SHALL persist across every tab except the strip that carries the open counts,
the source statement and the Sources control.

A reader looking for *how do I change what I am looking at* should find those controls in
one place. Splitting them between a top bar and a side rail is what produced the surface
this change is replacing: identity in one corner, mode in another, theme in a third, and a
scope sentence in the middle of them describing something none of them did. Grouping by
what a control governs, rather than by where there was room, is the only grouping a reader
can learn once.

#### Scenario: The session controls are in the rail

- **WHEN** the workspace is rendered
- **THEN** the data-source control, the control-board control and the theme control are all
  within the rail

#### Scenario: Nothing persistent stands outside the rail and the strip

- **WHEN** the workspace is searched for regions present on every tab
- **THEN** exactly two are found, and neither carries a sentence of standing description

#### Scenario: The rail carries no standing prose

- **WHEN** the rail is rendered
- **THEN** it contains the four area names, their badges and the session controls, and no
  sentence explaining what an area is for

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
