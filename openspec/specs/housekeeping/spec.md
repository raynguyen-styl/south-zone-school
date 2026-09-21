# housekeeping Specification

## Purpose
TBD - created by archiving change szs-housekeeping-and-savings. Update Purpose after archive.
## Requirements
### Requirement: Dispensers and bins carry a service history

The reading model SHALL give each consumable dispenser and each waste bin a deterministic
number of days since it was last serviced, and SHALL derive its level from that as well as
from the time of day.

The existing model refills every dispenser and empties every bin overnight at all 48
campuses. That is a model of an estate where the fixed walk round already works perfectly,
which is the practice this platform is sold to replace — so the demonstration could not show
the problem, because the simulation assumed it away.

#### Scenario: Not every dispenser is full at the start of the day

- **WHEN** the estate is simulated at the start of a school day
- **THEN** some dispensers are low enough to need a refill and some bins are full enough to
  need collecting, while most are not

#### Scenario: The distribution is skewed towards recently serviced

- **WHEN** the levels across the whole estate are counted at the start of a school day
- **THEN** a minority of devices are in breach, so that the housekeeping conditions do not
  outnumber the scripted faults on the alert band

#### Scenario: A device's service history is stable and independent

- **WHEN** the same device is simulated in two separate runs at the same seed
- **THEN** it has the same service history, and adding a campus does not change any other
  campus's devices

#### Scenario: The thresholds are unchanged

- **WHEN** the consumable and bin thresholds are read
- **THEN** they are the levels and the stated reasoning that were already there, unchanged
  by this change

### Requirement: The estate's dispensers and bins are ranked in one list

The platform SHALL present every consumable dispenser and waste bin under the contract in a
single ranking, worst first, each row naming what it is, which campus and which room it is
in, its level, and its severity as a word.

A cleaning supervisor works a round, not a site. Ranking campuses would hide a single empty
dispenser at an otherwise healthy campus, which is exactly what the current fixed round
misses.

#### Scenario: The ranking is by how close the device is to failing its purpose

- **WHEN** the housekeeping list is shown
- **THEN** a dispenser closer to empty ranks above one further from empty, a bin closer to
  overflowing ranks above one further from it, and the two kinds are ranked against each
  other by severity first

#### Scenario: Severity is stated as a word beside the level

- **WHEN** a row is shown
- **THEN** its severity appears as a word and not only as a colour

#### Scenario: A silent device is not shown as empty or as full

- **WHEN** a dispenser or bin has missed enough reports to be stale
- **THEN** its row states that it is not reporting and shows no level

#### Scenario: Nothing to do is said in words

- **WHEN** no dispenser or bin is below or above its level
- **THEN** the screen says so in a sentence and does not print a zero

### Requirement: The round is raised as ordinary work orders

The platform SHALL raise the housekeeping round through the same work order path an
operator's button uses, producing cleaning-trade jobs that appear on the existing dispatch
board.

A round is not a new kind of entity. Adding one would put a third thing beside the alarm and
the work order, and the distinction between those two is what criterion 4 asks us to keep
clear.

#### Scenario: Raising the round produces work orders on the cleaning route

- **WHEN** a supervisor raises the round from the housekeeping screen
- **THEN** one work order per selected device is raised with the cleaning trade and the
  consumable refill part, and those jobs appear on the dispatch board's cleaning route

#### Scenario: The conditions are not cleared by raising the round

- **WHEN** the round has been raised
- **THEN** the dispensers are still low and the bins are still full, and their conditions
  remain active until the readings change

#### Scenario: A device already carrying a job is not raised twice

- **WHEN** the round is raised while one of the devices already has an open job against it
- **THEN** no second job is raised for that device

### Requirement: The service-history assumption is stated on the screen that uses it

The platform SHALL state, on the housekeeping screen, that the service history behind the
levels is an assumption for this demonstration rather than a measurement of any current
round.

The walk-time assumption on the dispatch board is given this treatment already. A figure
that rests on an assumption must carry the assumption on the same screen, which is the
project's first rule.

#### Scenario: The assumption appears beside the figures it produces

- **WHEN** the housekeeping screen is shown
- **THEN** the assumption behind the levels is stated on that screen

#### Scenario: The screen names no school

- **WHEN** the campus-literal check is run over the user interface modules
- **THEN** the housekeeping module contains no school identifier

