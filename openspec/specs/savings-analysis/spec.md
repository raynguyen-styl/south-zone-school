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

### Requirement: A report can be taken away, and names its data source

The analysis tab SHALL produce a report of what is on screen as a file the reader can keep,
and that file SHALL carry the period, the tariff, the scope and the data source's word, and
each row's quality, without the reader adding them.

This is the one artifact of the demonstration most likely to be forwarded to somebody who was
not in the room. The data-source word travels with the figures for the same reason it stands
in the clock line.

#### Scenario: The export carries the data source

- **WHEN** a report is exported
- **THEN** the file names the data source the figures came from

#### Scenario: The export carries the window and the tariff

- **WHEN** a report is exported
- **THEN** the file states the period aggregated and the tariff applied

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
