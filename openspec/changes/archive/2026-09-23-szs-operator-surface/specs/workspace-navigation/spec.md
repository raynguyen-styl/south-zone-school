## ADDED Requirements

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

## MODIFIED Requirements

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
