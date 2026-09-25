## ADDED Requirements

### Requirement: The contract is stated once, on the sensor-type catalogue, behind a closed disclosure

The interface SHALL make the topic contract readable on screen in exactly one place — a
disclosure at the head of the Devices working area's sensor-type catalogue, closed by default
and labelled as the topic contract — which SHALL state the telemetry pattern with its segments
named, that a topic names its school and building before its sensor type, the wildcard the
portfolio subscribes with, and the shape of the payload published on it. No other surface
SHALL render a topic string or a topic pattern: not a device's detail, not the room panel,
not a device list, not a type's detail, not the control board's target or its record of what
it fired, and not the catalogue outside that disclosure.

The purpose of showing the contract has never been operational. It is there so a technical
evaluator can check the ordering rule for themselves — that a topic names its school and its
building before it names its sensor type, which is the whole reason the portfolio consumes
the estate through `styl/fm/+/#` instead of through forty-eight point-to-point integrations.
The catalogue is the sheet an integrator reads, so the contract sits at its head; it moved
there when the platform-health panel was removed (Ray, 25 September 2026).

Closed by default, rather than absent, because the check has to be possible without asking
us. An evaluator who has to request the topic format has found a product that is hiding it.

#### Scenario: The contract is visible to an evaluator

- **WHEN** the sensor-type catalogue is opened and its topic-contract disclosure is expanded
- **THEN** the telemetry pattern is displayed with school and building before the sensor
  type, the wildcard is named, and the payload shape is stated

#### Scenario: The disclosure is closed until it is opened

- **WHEN** the sensor-type catalogue is opened
- **THEN** the disclosure is present, labelled and closed, and no topic pattern is in the
  document text until it is expanded

#### Scenario: No device or type carries an integration disclosure

- **WHEN** any device's detail or any type's detail is opened
- **THEN** no topic and no pattern is in it

#### Scenario: No operational surface renders a topic

- **WHEN** the room panel, the installed device list, the sensor-type catalogue with its
  disclosure closed and the control board are each rendered
- **THEN** no topic string appears in any of them

#### Scenario: The build fails on a topic rendered outside the disclosure

- **WHEN** a topic string or pattern is rendered by any surface other than the topic-contract
  disclosure
- **THEN** the build fails and names the surface

## REMOVED Requirements

### Requirement: The contract is stated once, on the platform-health panel, behind a closed disclosure

**Reason**: The platform-health panel is removed (Ray, 25 September 2026).
**Migration**: Replaced by "The contract is stated once, on the sensor-type catalogue, behind
a closed disclosure".
