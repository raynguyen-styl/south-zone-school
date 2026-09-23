## ADDED Requirements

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

The application SHALL place the data-source control in the navigation bar, SHALL state the
active mode as a word rather than by the position of a switch alone, and SHALL NOT offer a
second control anywhere that changes the data source.

Which data a screen is showing is a property of the whole session, not of a view, and a buyer
who finds two mode controls has to ask which one won. Stating the mode as a word is the same
rule as severity: a toggle rendered only as a position is unreadable on a projector and to a
reader who cannot see its accent colour.

#### Scenario: The mode is stated as a word

- **WHEN** the navigation bar is rendered
- **THEN** the active mode is stated as a word in document text

#### Scenario: There is one mode control

- **WHEN** the workspace is searched for controls that change the data source
- **THEN** exactly one is found

#### Scenario: Changing mode keeps the reader where they were

- **WHEN** the mode is changed while a room is selected
- **THEN** the same tab and the same selection are shown, fed by the other source

### Requirement: Every tab states its data source without interaction

Each of the four tabs SHALL show the composed data-source sentence without the reader opening
a panel, expanding a note or hovering anything, and SHALL take that sentence from the one
place that composes it.

A disclosure the reader has to go looking for is a disclosure that will not be in the
screenshot. The sentence is short enough to live in a tab's own footer, and putting it there
means every photograph taken of this product carries it.

#### Scenario: The sentence is present on each tab

- **WHEN** each of the four tabs is rendered
- **THEN** the composed data-source sentence is in the document without interaction

#### Scenario: The sentence is composed once

- **WHEN** the wording of the data-source sentence changes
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

No navigation module SHALL contain a school identifier or a school name, and the build SHALL
fail if one appears.

This is rule 3 of the working agreement at the place it is most tempting to break: a rail
entry naming the pilot is two characters of work and it converts the platform into a
dashboard for one customer. The gate already exists; this requirement states that the
navigation is inside its scope.

#### Scenario: A school name in the navigation fails the build

- **WHEN** a navigation module contains a roster school's identifier or name outside a comment
- **THEN** the build fails and names the file and the line
