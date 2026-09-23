# alarms-and-work-orders Specification

## Purpose
Two separate entities with two separate lifecycles. An alarm is a threshold crossing owned
by the rule engine, for engineers; a work order is an assignable human task owned by
dispatch, with a trade, a parts list and a due time. Acknowledging one never touches the
other.
## Requirements
### Requirement: An alarm clears only when its condition stops, never by a human action

The platform SHALL clear an alarm only when the rule engine stops reporting the condition
that raised it, and SHALL NOT expose any operation by which a person clears, suppresses,
shelves or resolves an alarm.

This is the half of Definition of Done criterion 4 that a buyer can be misled by. An
acknowledgement that also cleared would let a washroom be reported as safe because
somebody pressed a button, while the ammonia reading was unchanged.

#### Scenario: A reading that is still over its limit keeps its alarm

- **WHEN** an alarm has been acknowledged and its reading is still outside the threshold
- **THEN** the alarm remains active and continues to be counted among active conditions

#### Scenario: A reading that returns inside its clear band clears its own alarm

- **WHEN** the rule engine stops reporting a condition
- **THEN** the alarm for that condition becomes cleared, with the instant recorded

#### Scenario: There is no operation that clears an alarm

- **WHEN** the alarm ledger's operations are enumerated
- **THEN** none of them sets an alarm to cleared

### Requirement: Acknowledging an alarm records an actor, an instant and a status

The platform SHALL move an alarm from active to acknowledged on an explicit operator
action, SHALL record the actor, the demo instant and the resulting status as an audit
entry, and SHALL change nothing else about the alarm.

The actor SHALL be an operational role rather than a person's name, because this build has
no sign-in and no staff roster, and an invented name in an audit record would be a
fabrication rather than a simulation.

#### Scenario: Acknowledgement is recorded

- **WHEN** an operator acknowledges an active alarm
- **THEN** the alarm's status becomes acknowledged and an audit entry records the role,
  the demo instant and the new status

#### Scenario: An acknowledged alarm stays on screen

- **WHEN** an alarm has been acknowledged
- **THEN** it remains in the alert band, marked as acknowledged, and is still counted as
  active while the unacknowledged count falls

#### Scenario: A cleared alarm cannot be acknowledged

- **WHEN** an operator attempts to acknowledge an alarm that has already cleared
- **THEN** the attempt is refused and the alarm's status is unchanged

### Requirement: An alarm survives the simulation rebuilding its conditions

The platform SHALL keep alarm state across ticks even though the rule engine recomputes
every condition on every tick, by reconciling the ledger against the conditions reported
for that tick.

#### Scenario: An acknowledgement outlives a tick

- **WHEN** a tick is taken after an alarm has been acknowledged and its condition is still
  reported
- **THEN** the alarm is still acknowledged

#### Scenario: A condition seen for the first time raises an alarm

- **WHEN** a tick reports a condition whose identifier is not in the ledger
- **THEN** a new active alarm is recorded with the instant it was raised

### Requirement: A work order carries a trade, parts, an assignee and a due time

The platform SHALL represent a work order as an assignable task with a trade, a parts
list, an assigned crew and a due time, and SHALL NOT give it a measurement, a threshold or
a severity.

The assignee SHALL be a crew or role rather than a named individual.

#### Scenario: A raised work order is a task, not a reading

- **WHEN** a work order is raised
- **THEN** it carries a trade, a parts list, a crew and a due time, and carries no
  measurement, threshold or severity

#### Scenario: The due time follows the demo clock

- **WHEN** a work order is raised at a demo instant
- **THEN** its due time is that instant plus the response target for its priority, and is
  not derived from the wall clock

### Requirement: A work order and an alarm have independent lifecycles

The platform SHALL allow a work order to be raised, assigned, started and closed without
changing any alarm, and SHALL allow an alarm to be acknowledged or cleared without changing
any work order.

This is Definition of Done criterion 4 stated as a property, and it is verified
mechanically rather than asserted.

#### Scenario: Closing a work order leaves its alarm alone

- **WHEN** a work order raised from an alarm is closed
- **THEN** the alarm's status and audit trail are unchanged

#### Scenario: Acknowledging an alarm leaves its work orders alone

- **WHEN** an alarm with an open work order is acknowledged
- **THEN** every work order raised from it keeps its status and its due time

#### Scenario: A cleared alarm leaves an open job open

- **WHEN** an alarm clears while a work order raised from it is still open
- **THEN** the work order remains open

#### Scenario: The two lifecycles share no status

- **WHEN** the alarm statuses and the work order statuses are compared
- **THEN** no value appears in both sets

### Requirement: Raising a work order from an alarm proposes a trade and parts for a human to confirm

The platform SHALL propose a trade, a parts list and a priority for a work order raised
from an alarm, derived from the kind of condition, and SHALL require an explicit operator
action to raise it.

The rule engine SHALL NOT raise, assign or dispatch a work order on its own.

#### Scenario: An air hazard proposes the right trade

- **WHEN** an operator begins raising a work order from an ammonia alarm
- **THEN** a plumbing trade, a parts list and a response priority are proposed

#### Scenario: Nothing is raised without an operator

- **WHEN** ticks are taken with conditions active and no operator action
- **THEN** no work order is created

### Requirement: Active conditions and open work orders are counted separately on screen

The interface SHALL show the count of active conditions and the count of open work orders
as separate figures, and SHALL NOT present a combined total.

#### Scenario: Both counts are visible at rest

- **WHEN** the application is at rest with conditions active and work orders open
- **THEN** the status bar states the active condition count and the open work order count
  as two distinct fields

#### Scenario: A campus states its open jobs beside its device status

- **WHEN** a campus with open work orders is on screen
- **THEN** the count of open work orders is stated separately from the campus status

### Requirement: The demonstration opens with work already in progress

The platform SHALL raise one scripted work order before the first screen is shown, against
the overnight lighting fault, and SHALL state on screen that it is part of the scripted
scenario.

An empty work order list at the moment of highest attention reads as a feature that does
not work, and a pre-existing job is what makes the independence of the two lifecycles
demonstrable from a cold start.

#### Scenario: A job exists at boot

- **WHEN** the application finishes booting
- **THEN** at least one work order is open and is counted in the status bar

#### Scenario: The scripted job says it is scripted

- **WHEN** the scripted work order is on screen
- **THEN** it is labelled as part of the demonstration scenario

