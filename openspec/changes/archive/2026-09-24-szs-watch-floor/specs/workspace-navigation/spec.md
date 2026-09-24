## MODIFIED Requirements

### Requirement: One persistent rail carries identity, the areas and the session controls

The application SHALL present exactly one persistent rail carrying the product identity and
the four working areas with their badges, and SHALL NOT place any other control in it. The
controls that are properties of the session rather than of a screen — the data source, the
control board and the theme — SHALL be gathered behind exactly one menu in the band above the
content. No other region SHALL persist across every tab except that band and the strip that
carries the source statement and the attribution control.

A reader looking for *how do I change what I am looking at* should find those controls in one
place. What changed is which place. Gathering them at the foot of the rail put them as far
from the content as the frame allows, and left the rail's middle empty while its labels were
squeezed against their own badges. They are settings rather than instruments — chosen in the
first minute of a demonstration and then left alone — so they belong behind one menu rather
than standing permanently in the frame.

**The rail is left with one job: where am I.** That is what lets it be read without being
looked at, which is the only thing a persistent rail is for.

#### Scenario: The session controls are in the rail

- **WHEN** the workspace is searched for the data-source control, the control-board control
  and the theme control
- **THEN** none of the three is in the rail; the rail carries the areas alone

#### Scenario: Nothing persistent stands outside the rail and the strip

- **WHEN** the workspace is searched for regions present on every tab
- **THEN** the rail, the band and the strip are found, and none carries a sentence of
  standing description

#### Scenario: The session controls are behind one menu

- **WHEN** the workspace is searched for the data-source control, the control-board control
  and the theme control
- **THEN** all three are found within one menu, and that menu is in the band

#### Scenario: The rail carries the areas and nothing else

- **WHEN** the rail is rendered
- **THEN** it contains the product identity and the four working areas with their badges, and
  no control that changes the data source, the theme or the board

#### Scenario: Nothing persistent stands outside the rail, the band and the strip

- **WHEN** the workspace is searched for regions present on every tab
- **THEN** exactly three are found, and none carries a sentence of standing description

#### Scenario: The rail carries no standing prose

- **WHEN** the rail is rendered
- **THEN** it contains the four area names and their badges, and no sentence explaining what
  an area is for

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

## ADDED Requirements

### Requirement: The band states where you are, and says nothing the screen below is saying

The band above the content SHALL state the reader's place: the ancestors of that place as
crumbs that navigate, and the place itself as a title. It SHALL NOT repeat the last crumb as
the title, and SHALL NOT restate a figure, a count or a description that the region below it
already carries.

A frame that describes its own contents is a frame competing with them. The estate's title was
a count of the markers drawn directly beneath it and a restatement of the tally beside it; a
section's title repeated its own last crumb and then the device counts the panel row below was
already carrying. Both are the standing scope line under another name, and the reason to state
the rule rather than fix the two instances is that the instances will come back.

At the estate there are no ancestors, so there are no crumbs and the title is the place.

#### Scenario: The title is the place and the crumbs are its ancestors

- **WHEN** a section within a school is open
- **THEN** the crumbs name the estate and the school, the title names the section, and the
  section is not named twice

#### Scenario: The estate has a title and no crumbs

- **WHEN** the estate is shown
- **THEN** the band carries a title naming the estate and no crumb trail

#### Scenario: The band restates nothing the content carries

- **WHEN** any altitude is shown
- **THEN** the band carries no count, no device figure and no sentence of description that
  appears in the region below it

#### Scenario: A crumb navigates

- **WHEN** a crumb is activated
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
