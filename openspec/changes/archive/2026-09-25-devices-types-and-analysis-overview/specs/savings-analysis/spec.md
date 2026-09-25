## ADDED Requirements

### Requirement: Across every school the analysis compares schools; within one it names the circuit

With every onboarded school in scope, the analysis tab SHALL present each measure as one
comparison chart with one row per school — device status by school, potential saving by
school, and rooms against their timetable by school — and SHALL NOT repeat a chart for each
school. It SHALL name the largest single opportunities across the estate in a table that
states the school, the block and the room of each. With one school in scope, it SHALL
attribute draw to a named circuit, block and room, ordered by the avoidable figure. A row
SHALL open the place it names: a school row scopes the tab to that school, and a circuit or
room row opens that room on the Dashboard.

Ray's direction of 25 September 2026: with every school selected an operator scrolled a stack
of near-identical charts and could not compare schools at all. The comparison is the
question — *which school first* — and the circuit is the answer within one; "the estate
wastes eleven per cent" is still a fact nobody can act on.

#### Scenario: All schools compares schools

- **WHEN** the scope is every onboarded school
- **THEN** each chart holds one row per school, named, and no chart is drawn per school

#### Scenario: The largest opportunities are named down to the room

- **WHEN** the scope is every onboarded school and some draw is avoidable
- **THEN** a table names the largest opportunities with each one's school, block and room,
  largest first, and each opens its room

#### Scenario: One school names its circuits

- **WHEN** one school is in scope
- **THEN** its circuits are drawn by name, the largest avoidable first, and the ordering rule
  is stated on screen

#### Scenario: A school row narrows the scope

- **WHEN** a school's row on a comparison chart is activated
- **THEN** the tab is scoped to that school

#### Scenario: A school with nothing avoidable says so

- **WHEN** an onboarded school has no avoidable draw in the window
- **THEN** its row states that rather than drawing a bar of zero

### Requirement: The tab opens with the figures an operator compares

The analysis tab SHALL open, for the schools in scope, with a strip of figures computed from
the held readings: the potential saving in kilowatt-hours over a school day with its money at
the reader's tariff beneath it and the tariff control beside it, the share of current circuit
draw that is avoidable, the number of rooms used differently from their timetable, the number
of dispensers and bins due a visit, and the morning walk avoided with its assumption. A figure
with nothing to count SHALL say so in words rather than printing a zero.

These are the five figures an estates manager repeats: what it would save, how much of the
draw is waste, where the timetable is wrong, what housekeeping must do today, and the walk the
platform replaces. Stating them first, for the scope on screen, is what makes the charts
beneath them evidence rather than decoration.

#### Scenario: The strip follows the scope

- **WHEN** the scope changes from all schools to one
- **THEN** every figure in the strip is recomputed from that school's readings

#### Scenario: Money sits under the energy it prices

- **WHEN** the potential saving is stated
- **THEN** its kilowatt-hours are stated first and its money beneath, beside the tariff and
  its unit

#### Scenario: Nothing to count says so

- **WHEN** no circuit is drawing in an empty room
- **THEN** the saving figure states that in words, and no zero kilowatt-hours or zero dollars
  is printed

## MODIFIED Requirements

### Requirement: Charts are drawn without a charting library and stay readable without colour

Every chart SHALL be drawn with the platform's own drawing code on a canvas rather than a
third-party charting dependency, SHALL label its axes with units, SHALL carry a legend naming
each series beside its colour, and SHALL distinguish its series by more than colour. Where a
chart distinguishes avoidable from unavoidable quantity, it SHALL carry that distinction on the
marks themselves — the avoidable portion in its own hue and hatched, the draw in a timetabled
room in a neutral hue — and SHALL label the avoidable portion in words as well as in colour.
A status chart SHALL use the severity colours with their words; a utilisation chart SHALL NOT
use a severity colour.

The stack rules close the dependency list, and a charting library is the most common way that
list gets reopened. Colouring the avoidable portion on the bar puts the judgement where the
quantity is, which is the potential saving Ray asked to see at a glance (25 September 2026).
It is still never colour alone: the hatch, the legend's words and the figures in the table
carry the same distinction.

#### Scenario: No charting dependency is added

- **WHEN** the manifest is inspected
- **THEN** it carries no charting library

#### Scenario: Avoidable quantity is marked on the chart itself

- **WHEN** a chart shows draw of which some part is avoidable
- **THEN** the avoidable part is drawn in its own hue with a hatch on the mark, and the
  legend names it

#### Scenario: The avoidable portion is labelled in words

- **WHEN** an avoidable portion is drawn
- **THEN** its figure and the word avoidable are in the document text

#### Scenario: Series are distinguishable without colour

- **WHEN** a chart carries more than one series
- **THEN** each series is named in the legend and in the chart's table, and the avoidable
  series also carries a hatch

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
and SHALL state the scope beside the figures. With every school in scope the charts compare
the schools; with one in scope they describe it. The exported report SHALL carry the scope it
was exported under.

A saving stated across two schools is not the saving either school's estates manager asked
about. Scoping the figures to the school under discussion is what lets the number be quoted
in that school's meeting, and stating the scope beside it is what stops it being quoted in
the wrong one.

#### Scenario: Scoping to one school

- **WHEN** one onboarded school is chosen in the scope control
- **THEN** the figure strip and every chart are computed from that school's readings only,
  and the heading names the school

#### Scenario: All schools

- **WHEN** the scope is set to all schools
- **THEN** the figures cover every onboarded school, the charts compare them one row per
  school, and the heading says so

#### Scenario: The export names its scope

- **WHEN** the report is exported under a school scope
- **THEN** the export states which school it covers and contains that school's rows only

#### Scenario: The scope is the selection

- **WHEN** a school is chosen in the Devices scope and the reader moves to Analysis
- **THEN** Analysis is scoped to the same school without any further choice

## REMOVED Requirements

### Requirement: The analysis names the school and the circuit specifically enough to act on

**Reason**: A chart repeated per school is replaced by comparison charts across schools
(Ray, 25 September 2026).
**Migration**: Replaced by "Across every school the analysis compares schools; within one it
names the circuit".
