# savings-analysis Specification

## Purpose
What the platform is worth, traceable to the readings it came from: energy in energy units
first, money only at a tariff the reader can see and change, and waste attributed to a
circuit specific enough to send somebody to.

## Requirements

### Requirement: Every figure on the analysis tab traces to readings the platform holds

The analysis tab SHALL derive every chart, total and comparison from readings and ledger
events the store holds, SHALL state the window it aggregated and the number of reports in it,
and SHALL NOT render a figure that was typed, assumed or extrapolated beyond that window.

This is the tab where the numbers become money, and money is the claim a buyer will repeat to
their own board. A figure with no traceable window behind it is the one thing on this screen
that could survive the meeting, be quoted, and then be found to have been an illustration.

#### Scenario: A chart states its window and its report count

- **WHEN** a chart is rendered
- **THEN** it states the period covered and how many reports it was drawn from

#### Scenario: A figure beyond the held window is refused

- **WHEN** a requested period is longer than the history held
- **THEN** the tab states the depth actually held and draws only that

#### Scenario: No typed total appears

- **WHEN** the analysis modules are searched for a hard-coded total, saving or percentage
- **THEN** none is found outside the data layer

### Requirement: Energy is reported in energy units, and money only at a rate the reader sets

The analysis tab SHALL state consumption and avoided consumption in kilowatt-hours, SHALL
convert to money only through a tariff the reader can see and change, and SHALL show the
tariff and its unit beside every monetary figure.

An unqualified dollar figure is a quotation waiting to be misused; the same number with the
rate beside it is an argument the buyer can check against their own bill. Making the rate
editable on screen is also the fastest way to answer the objection that our assumed tariff is
not theirs.

#### Scenario: The tariff is visible beside the money

- **WHEN** a monetary figure is rendered
- **THEN** the tariff used and its unit are stated beside it

#### Scenario: Changing the tariff changes every monetary figure

- **WHEN** the tariff is changed
- **THEN** every monetary figure on the tab recomputes and the energy figures do not move

#### Scenario: Energy is stated first

- **WHEN** a saving is stated
- **THEN** it is stated in energy units, with the monetary equivalent secondary

### Requirement: The analysis names the school and the circuit specifically enough to act on

The analysis tab SHALL attribute waste to a named school, block and circuit rather than to an
estate-wide total alone, SHALL divide every chart by school so that each school's contribution
is readable on its own, and SHALL order what it shows by the size of the avoidable figure.

"The estate wastes eleven per cent" is a fact nobody can act on. "This corridor circuit at
this school draws its full rating through the night" is a work order. The brief's whole
argument for instrumentation is that the platform localises waste, so an analysis that only
totals it is arguing the opposite case.

Dividing by school is the same argument one level up. A single bar chart mixing every
school's circuits answers *which circuit* and not *which school*, and *which school* is the
question the buyer is holding — they run forty-eight of them and they are deciding where to
send somebody tomorrow. It is also the shape that scales: a chart that is legible for two
schools and illegible for twelve has quietly conceded that this is a two-school
demonstration.

#### Scenario: Waste is attributed to a circuit

- **WHEN** the energy analysis is rendered
- **THEN** each row names the school, the block and the circuit it is about

#### Scenario: Every chart is divided by school

- **WHEN** more than one school is onboarded
- **THEN** each chart presents each school's figures as its own grouping, named, rather than
  interleaving them in one series

#### Scenario: One school's figures can be read alone

- **WHEN** a school's grouping is read
- **THEN** its own total and its own rows are legible without subtracting another school's

#### Scenario: The ordering is by avoidable energy

- **WHEN** rows are ordered
- **THEN** the largest avoidable figure is first, and the ordering rule is stated on screen

#### Scenario: A row opens the place it names

- **WHEN** a row is activated
- **THEN** the twin tab opens at the room that row is about

#### Scenario: A school with nothing avoidable says so

- **WHEN** an onboarded school has no avoidable draw in the window
- **THEN** its grouping states that rather than drawing a bar of zero

### Requirement: Utilisation is compared against the timetable and is never raised as an alarm

The analysis tab SHALL compare counted occupancy against the timetabled use of a room, SHALL
present a mismatch as an observation carrying both figures, and SHALL NOT create a condition,
an alarm or a work order from a utilisation mismatch.

A room used differently from its booking is a planning fact, not a fault, and a platform that
alarms on it will be switched off by the school within a week. Keeping the comparison in
analysis is also what keeps the alarm ledger meaning one thing.

#### Scenario: Both figures are shown

- **WHEN** a utilisation mismatch is rendered
- **THEN** the counted occupancy and the timetabled expectation are both stated

#### Scenario: No condition is raised

- **WHEN** a utilisation mismatch exists
- **THEN** no alarm and no work order references it

#### Scenario: The privacy note travels with the count

- **WHEN** an occupancy figure is rendered
- **THEN** it states that counting is doorway thermal or millimetre-wave and involves no camera

### Requirement: A report can be taken away, and carries its own provenance

The analysis tab SHALL produce a report of what is on screen as a file the reader can keep,
and that file SHALL carry the period, the tariff, the data-source sentence and the count of
simulated rows in the window, without the reader adding them.

A screenshot leaves the room without its disclosure; an exported file that carries the
sentence cannot. This is the one artifact of the demonstration most likely to be forwarded to
somebody who was not in the room, which makes it the one that most needs to explain itself.

#### Scenario: The export carries the disclosure

- **WHEN** a report is exported
- **THEN** the file contains the composed data-source sentence

#### Scenario: The export carries the window and the tariff

- **WHEN** a report is exported
- **THEN** the file states the period aggregated and the tariff applied

#### Scenario: The export states the simulated share

- **WHEN** a report is exported from a window containing simulated readings
- **THEN** the file states how many of the rows were simulated

### Requirement: The avoided walk is stated as time, with its assumption, and claims no money

Where the analysis states what the platform saves against the morning walk, it SHALL state it
as time, SHALL state the assumption it rests on beside it, and SHALL NOT convert avoided
walking into a monetary saving.

Avoided walking time is defensible: it is the count of rooms that no longer need visiting
times a stated minutes-per-room. Converting it to money requires a labour rate we have not
been given and a claim about what the contractor would do with the freed time, and a buyer
who spots either assumption stops believing the energy figures too.

#### Scenario: The assumption is on screen

- **WHEN** avoided walking time is stated
- **THEN** the minutes-per-room assumption and the room count are stated beside it

#### Scenario: No money is claimed for avoided walking

- **WHEN** avoided walking time is stated
- **THEN** no monetary figure is derived from it

### Requirement: Charts are drawn without a charting library and stay readable without colour

Every chart SHALL be drawn with the platform's own drawing code rather than a third-party
charting dependency, SHALL label its axes with units, and SHALL distinguish its series by more
than colour. Where a chart distinguishes avoidable from unavoidable quantity, it SHALL carry
that distinction on the marks themselves and SHALL label the avoidable portion in words as
well as in colour.

The stack rules close the dependency list, and a charting library is the most common way that
list gets reopened. The legibility rule is the same one the rest of the product follows: a
projector that flattens the palette must not flatten the meaning.

Colouring the avoidable portion on the bar puts the judgement where the quantity is. Stating
it only in a caption underneath asks the reader to carry a number from a sentence back up to
a shape, which is the step at which a room stops following — and the avoidable share is the
one figure on this tab the buyer will repeat to their own board.

It is still never colour alone. The avoidable portion carries its word and its figure, for
the same reason every severity does.

#### Scenario: No charting dependency is added

- **WHEN** the manifest is inspected
- **THEN** it carries no charting library

#### Scenario: Avoidable quantity is marked on the chart itself

- **WHEN** a chart shows draw of which some part is avoidable
- **THEN** the avoidable part is distinguished on the mark rather than only in a note beneath
  it

#### Scenario: The avoidable portion is labelled in words

- **WHEN** an avoidable portion is drawn
- **THEN** its figure and the word avoidable are in the document text

#### Scenario: Series are distinguishable without colour

- **WHEN** a chart carries more than one series
- **THEN** each series is labelled, and the labelling does not depend on colour alone

#### Scenario: Axes carry units

- **WHEN** a chart is rendered
- **THEN** both axes state what they measure and in what unit

#### Scenario: A chart with no data says so

- **WHEN** a chart has no readings in its window
- **THEN** it states that rather than drawing an empty axis pair

### Requirement: Every figure and chart follows a school scope

The Analysis working area SHALL offer a control that scopes it to all onboarded schools or
to one of them, SHALL read and write that scope through the one selection the address
carries, SHALL compute every figure, chart and window note from the scoped readings alone,
and SHALL state the scope beside the figures. The exported report SHALL carry the scope it
was exported under.

A saving stated across two schools is not the saving either school's estates manager asked
about. Scoping the figures to the school under discussion is what lets the number be quoted
in that school's meeting, and stating the scope beside it is what stops it being quoted in
the wrong one.

#### Scenario: Scoping to one school

- **WHEN** one onboarded school is chosen in the scope control
- **THEN** the avoidable-energy figure, the money figure, the walk figure and every chart are
  computed from that school's readings only, and the heading names the school

#### Scenario: All schools

- **WHEN** the scope is set to all schools
- **THEN** the figures and charts cover every onboarded school and the heading says so

#### Scenario: The export names its scope

- **WHEN** the report is exported under a school scope
- **THEN** the export states which school it covers and contains that school's rows only

#### Scenario: The scope is the selection

- **WHEN** a school is chosen in the Devices scope and the reader moves to Analysis
- **THEN** Analysis is scoped to the same school without any further choice
