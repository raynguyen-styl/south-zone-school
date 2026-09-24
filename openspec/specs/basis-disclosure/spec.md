# basis-disclosure Specification

## Purpose
Every limit this platform judges against is traceable to a published standard, and the
citation is on the screen where the judgement appears. A figure nobody can source is a
figure that gets challenged in the room.
## Requirements
### Requirement: The simulation claim is always visible and never behind a disclosure

The platform SHALL state on every screen, without any interaction, which data source is on
screen — as a word in the frame's clock line — and SHALL state beside every figure derived
from simulated readings that it is so, and SHALL NOT place either statement inside a
collapsed region, a tooltip or any other affordance a viewer must operate to read.

CLAUDE.md Rule 1 and Definition of Done criterion 1. This is a pre-award representation to
a buyer: a dashboard that reads as live telemetry and is not is a misrepresentation, not a
rounding error. The standing sentence came off the frame at Ray's direction; the word in
the clock line and the qualifier beside each figure are what discharge the rule now, and
neither needs a click.

#### Scenario: The claim is present on every rail without interaction

- **WHEN** any working area is opened
- **THEN** the data source's name is visible in the frame's clock line without expanding,
  hovering or scrolling

#### Scenario: A currency figure carries its own qualifier

- **WHEN** a figure denominated in money is displayed
- **THEN** a statement that it is computed from simulated readings is visible beside it,
  on that screen, without interaction

#### Scenario: A reading states its quality where it is shown

- **WHEN** a device's detail is open on a simulated reading
- **THEN** the detail states that the reading is simulated, without interaction

### Requirement: Methodology is reachable on the screen whose figure it explains

Each figure's derivation, counting rule, regulatory basis, assumption or provenance SHALL
be reachable from the screen that figure appears on, and SHALL be reachable by pointer and
by keyboard alike.

A technical evaluator asking where a number came from is the reader this text exists for.
Moving it off the screen entirely, or into the README, would answer them with a shrug.

#### Scenario: Collapsed by default, and it says what it holds

- **WHEN** a screen carrying methodology notes is opened
- **THEN** a single labelled control is shown in place of the notes
- **AND** the label states how many notes it holds

#### Scenario: Expanding shows the notes in place

- **WHEN** the control is activated by click, Enter or Space
- **THEN** every note it holds is displayed on that screen
- **AND** the control reports itself as expanded to assistive technology

#### Scenario: It can be closed the way it was opened

- **WHEN** an expanded disclosure's control is activated again, or Escape is pressed
- **THEN** the notes collapse and the control returns to its labelled single line

#### Scenario: No note is delivered by hover alone

- **WHEN** any methodology note is present on any screen
- **THEN** it is reachable without a pointer hover

### Requirement: A disclosure cannot push the evidence off the screen

An expanded disclosure SHALL be bounded in height and SHALL scroll beyond that bound,
rather than growing to fit its contents.

Five unbounded paragraphs one click later is the same defect this capability exists to
remove. The evidence a reader came for — the named rooms, the ranked list, the floor plan
— must survive somebody opening a footnote.

#### Scenario: The bound holds regardless of how many notes there are

- **WHEN** a disclosure holding any number of notes is expanded
- **THEN** its height does not exceed its stated bound
- **AND** its contents scroll within it

#### Scenario: No screen gains a page scrollbar

- **WHEN** every disclosure on a rail is expanded, at any supported viewport size
- **THEN** the page does not scroll in either axis

### Requirement: Collapsing text changes no figure and no severity word

Introducing, expanding or collapsing a disclosure SHALL NOT alter any reading, condition,
ranking, count, threshold or derived figure, and every severity word SHALL remain visible
without interaction.

Definition of Done criterion 5: traffic-light colour is never the only signal, so the
severity word is not text that may be folded away. Criterion 3: a no-report condition
states itself in words, and that statement is the condition and not its basis.

#### Scenario: The derived figures are identical

- **WHEN** the platform is compared before and after this change at the same seed
- **THEN** every derived figure is identical

#### Scenario: Severity words stay on the surface

- **WHEN** any rail is opened with no disclosure expanded
- **THEN** every severity a screen reports is stated as a word

#### Scenario: A silent sensor still says so without interaction

- **WHEN** a sensor has missed enough reports to be stale
- **THEN** its no-report condition is stated in words without expanding anything

### Requirement: A work order's origin is stated without interaction

Where a job originates from an alarm, the platform SHALL say so where the job is listed,
without interaction, and SHALL say that closing the job does not clear the alarm.

Definition of Done criterion 4, and the thing a technical evaluator in the room checks
first. An alarm is a threshold crossing owned by the rule engine; a work order is an
assignable human task owned by dispatch. This sentence may be shortened. It may not be
collapsed.

#### Scenario: The origin is on the job, not in a footnote

- **WHEN** a job raised against an alarm is listed
- **THEN** its origin and the fact that closing it does not clear the alarm are both
  visible without expanding anything

### Requirement: The latency budget is disclosed hop by hop

The basis disclosure on any screen carrying a delivery figure SHALL list each hop between
a sensor and this screen with the latency budgeted for it, and SHALL name which hop is
measured and which are designed targets.

Definition of Done criterion 1 is a number a buyer will test. The honest answer to "how
do you know it is under thirty seconds?" is a decomposition they can argue with, not a
single figure they can only accept or reject. This is methodology, so it belongs here
rather than on the surface — but the figure it explains stays on the surface, per the
requirement that the simulation claim is never behind a disclosure.

#### Scenario: Every hop is named with its budget

- **WHEN** the basis disclosure on a screen carrying the delivery figure is expanded
- **THEN** each hop from sensor to screen is listed with a budgeted duration

#### Scenario: Measurement and intent are distinguished

- **WHEN** the hop list is read
- **THEN** exactly the hops this prototype runs are marked as measured
- **AND** every other hop is marked as a design target

#### Scenario: The disclosure does not become the only statement

- **WHEN** the disclosure is collapsed
- **THEN** the delivery figure itself is still visible on the screen
