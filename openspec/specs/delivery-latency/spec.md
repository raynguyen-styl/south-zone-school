# delivery-latency Specification

## Purpose
How fresh a reading on screen actually is, stated as two different figures that must never
be confused: the sensor reporting interval, which is a product claim, and the delivery
latency from sensor to screen, which is Definition of Done criterion 1.

## Requirements

### Requirement: Reporting interval and delivery latency are stated as two figures

The platform SHALL state how often a device reports and how long after a report the
screen shows it as two separate, separately labelled figures, and SHALL NOT present
either one as though it were the other.

Definition of Done criterion 1 commits to sensor-to-dashboard latency under 30 seconds.
A status bar that says only `Reporting: every 10 min` invites a buyer to read the
platform as ten minutes stale and to conclude the commitment is not met. The two
quantities are unrelated: one is how often a sensor speaks, the other is how long the
platform takes to show what it said.

#### Scenario: Both figures are on the surface at rest

- **WHEN** the platform is opened on any rail with nothing expanded
- **THEN** a reporting-interval figure and a delivery-latency figure are both visible
- **AND** each carries a label distinguishing it from the other

#### Scenario: The interval figure tracks the interval parameter

- **WHEN** the platform is opened at a stated reporting interval
- **THEN** the reporting-interval figure states that interval
- **AND** the delivery-latency figure does not change with it

### Requirement: The measured hop is measured, and the rest is a budget

The platform SHALL distinguish the delivery hop it measures from the hops it does not,
SHALL label the unmeasured hops as a design budget rather than an observation, and SHALL
NOT present any unmeasured hop as telemetry. The measured figure SHALL be on screen, in a
device's own detail, for the most recent report that device delivered — not only in a
disclosure that has to be expanded, and not only as a commitment stated in words.

CLAUDE.md rule 1. This prototype has no radio, no gateway and no broker; a single
end-to-end latency figure would be a fabrication. What it does have is an interval tick
and a repaint, and the time between those two is real and worth stating.

Worth stating, and until now not stated. Definition of Done criterion 1 is a number — sensor
to dashboard in thirty seconds or less — and the product has carried the instants needed to
compute it on every envelope from both producers, and displayed none of them. A criterion
that is satisfiable and unsatisfied is worse than one that is hard: it means the argument was
built and then not made.

The device's detail is where it belongs, because latency is a property of a delivery rather
than of the session, and because that is the screen where a reader is already asking how
fresh the number beside it is.

#### Scenario: The measured figure is the browser hop and says so

- **WHEN** the delivery-latency figure is read
- **THEN** it identifies which hop it measures

#### Scenario: The measured figure is on screen for a device that has reported

- **WHEN** a device's detail is opened after that device has delivered a report
- **THEN** the measured hop's figure is stated, with the word measured, without expanding a
  disclosure

#### Scenario: The unmeasured hops are disclosed as a budget

- **WHEN** the basis disclosure carrying the delivery figure is expanded
- **THEN** each hop between sensor and screen is listed with its budget
- **AND** the list states which single hop is measured and which are designed

#### Scenario: Measured and budgeted are never summed into one figure

- **WHEN** the delivery figure is rendered
- **THEN** no single number is presented that adds the measured hop to a budgeted one

#### Scenario: The budget sums to the committed figure

- **WHEN** the stated hop budgets are added together
- **THEN** the total does not exceed the committed sensor-to-dashboard latency

#### Scenario: A device that has not reported states that rather than a figure

- **WHEN** a device that has never delivered a report is inspected
- **THEN** its detail states that no report has arrived, and shows no latency figure

### Requirement: No delivery figure is derived from the wall clock below main

The platform SHALL compute the delivery figure in the one module permitted a clock and
SHALL pass it downward as a value, and no view module SHALL read the wall clock to
produce it.

`src/main.js` is the only module that may call `Date.now()` or hold a timer, enforced by
`qa/no-wall-clock.mjs`. That rule is what makes the simulation replayable, and a latency
readout is not a reason to breach it.

#### Scenario: The wall-clock gate still passes

- **WHEN** the repository's wall-clock gate is run
- **THEN** it reports no module other than the entry point reading a clock

#### Scenario: The figure is testable without a timer

- **WHEN** the delivery figure's formatting is exercised in a test
- **THEN** the measured value is supplied as an argument

### Requirement: No device row states an elapsed time

The platform SHALL continue to express a device's reporting state in missed reports and
SHALL NOT display an elapsed duration, a last-seen timestamp or an age on any device row.

Definition of Done criterion 3, and the reason `src/config/clock.js` decides nothing about
staleness. The demo clock can run at sixty times real time; an elapsed figure beside it is
either meaningless or actively wrong, and it would discredit the missed-report rule that
sits in the same table.

#### Scenario: Reporting state is still counted in reports

- **WHEN** a device has missed reports
- **THEN** its row states the number of missed reports
- **AND** states no elapsed duration and no timestamp

#### Scenario: A stale device is still stale by count

- **WHEN** the demo clock runs at an accelerated multiplier
- **THEN** no device becomes stale as a consequence of elapsed time alone
