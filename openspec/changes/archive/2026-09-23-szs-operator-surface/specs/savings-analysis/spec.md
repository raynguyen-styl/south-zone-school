## MODIFIED Requirements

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
