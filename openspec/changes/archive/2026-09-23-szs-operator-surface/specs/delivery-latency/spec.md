## MODIFIED Requirements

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
