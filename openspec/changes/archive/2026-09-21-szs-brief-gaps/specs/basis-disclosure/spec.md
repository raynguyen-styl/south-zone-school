## ADDED Requirements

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
