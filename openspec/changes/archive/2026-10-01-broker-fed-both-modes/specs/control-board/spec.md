## ADDED Requirements

### Requirement: The board drives the API's generator, and every viewer sees what it fires

Firing, resolving, silencing and resuming from the board SHALL be commands to the API's Demo
instance, which changes what it publishes to Mosquitto from its next report. The resulting
readings, alarms and work orders SHALL reach every screen showing Demo, through the broker and the
store. The board SHALL remain unavailable for Live, where the readings are not the platform's to
change.

The demonstration is now shared by every viewer; a scenario fired by the presenter is one every
screen on Demo shows, and one the store keeps.

#### Scenario: A fired scenario reaches a second screen

- **WHEN** a presenter fires an ammonia scenario at a washroom while a second browser shows Demo
- **THEN** both screens show the washroom's reading rise and the alarm raise, with one alarm id

#### Scenario: A scenario is stored like any reading

- **WHEN** a scenario has raised an alarm
- **THEN** the store holds the readings that raised it and the alarm's events, marked `demo`
