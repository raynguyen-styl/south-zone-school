## MODIFIED Requirements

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
