# savings Specification

## Purpose
TBD - created by archiving change szs-housekeeping-and-savings. Update Purpose after archive.
## Requirements
### Requirement: The platform names energy being wasted specifically enough to fix it

The platform SHALL identify rooms in which a lighting or power circuit is drawing while the
room's own occupancy sensing reports it empty, and SHALL report the count of such rooms, the
power they are drawing, and where they are.

A monthly consumption figure is not actionable. A circuit, in a named room, on a floor,
drawing while nobody is in it, is — and producing it requires two domains to be read
together, which is the argument for a taxonomy grouped by operational decision rather than
by wiring.

#### Scenario: A lit and empty room is identified by two sensors agreeing

- **WHEN** a room reports a circuit drawing above its dead-circuit level and an occupancy
  reading of nobody present, on the same report
- **THEN** that room is counted as drawing while empty, and its campus and room are named

#### Scenario: A room with no occupancy sensing is not counted

- **WHEN** a room draws power but has no people-counting sensor installed
- **THEN** it is not reported as empty, because the platform does not know that it is

#### Scenario: A stale sensor does not make a room empty

- **WHEN** a room's occupancy sensor has missed enough reports to be stale
- **THEN** the room is not counted as drawing while empty, because absence of a report is
  not a report of absence

#### Scenario: The finding moves with the estate

- **WHEN** the simulation advances past the hours a school is occupied
- **THEN** the count changes within one reporting interval, without a stored aggregate

### Requirement: Energy is reported in energy units, and money only at the buyer's rate

The platform SHALL report energy as power and as energy units, SHALL NOT contain a tariff,
a price or a currency, and SHALL compute a monetary figure only from a rate entered by the
user, stating that the rate is theirs.

A presales saving computed from an assumed tariff is the most challengeable number on any FM
pitch, and defending it consumes the part of the meeting that should be about the platform.
Singapore's regulated tariff is public and changes quarterly; shipping a stale one would be
worse than shipping none.

#### Scenario: No money appears until a rate is entered

- **WHEN** the savings screen is shown with no rate entered
- **THEN** no monetary figure appears anywhere on it, and no zero is printed in place of one

#### Scenario: A rate produces arithmetic that shows its inputs

- **WHEN** a rate per unit of energy is entered
- **THEN** a figure is shown together with the energy it was computed from and a statement
  that the rate is the one entered

#### Scenario: The repository contains no tariff

- **WHEN** the source is checked
- **THEN** it contains no hardcoded tariff, price or currency for energy

### Requirement: Trends are drawn only from history that exists

The platform SHALL draw the estate's energy trend from the reporting window it actually
holds, SHALL label that window in reports rather than in elapsed time, and SHALL NOT present
any period for which it holds no data.

This build keeps a rolling window of readings in memory and nothing else. A thirty-day chart
would be a chart of a model rather than of an estate, and on screen the two are
indistinguishable — which is what makes drawing it the wrong thing to do.

#### Scenario: The window is labelled by report count

- **WHEN** the trend is shown
- **THEN** it states how many reports it covers, not how many minutes or hours

#### Scenario: A short window is shown short

- **WHEN** fewer reports have been collected than the window holds
- **THEN** only the reports collected are drawn, and the label says how many

### Requirement: Utilisation is compared against what the platform actually knows

The platform SHALL report room utilisation from people-counting sensors against each room's
rated capacity, and SHALL state that the delivered system compares against the school's
timetable instead.

Build Brief §4.2 #3 asks whether a room is being used the way the timetable says. This build
has no timetable, and rated capacity is a fire-code occupant figure rather than a booking.
Reporting one while implying the other would misdescribe the measurement.

#### Scenario: The comparison basis is stated

- **WHEN** utilisation is shown
- **THEN** the screen states that it is measured against rated capacity and that the
  delivered system uses the timetable

#### Scenario: Counting is stated as camera-free where it is shown

- **WHEN** a figure derived from people counting is shown
- **THEN** the screen states that counting is by doorway thermal or mmWave sensing with no
  camera and no image

### Requirement: Both new screens carry their provenance and name no school

The platform SHALL state on each new screen that its figures are derived from simulated
readings, and neither screen SHALL contain a school identifier.

Criterion 2 is a claim about the whole codebase. A screen that worked because it had been
written around one campus would be the failure the criterion exists to prevent, and the
simulation disclosure is the project's first rule.

#### Scenario: The disclosure is on the screen where the figure appears

- **WHEN** either new screen is shown
- **THEN** it states that its figures are derived from simulated readings

#### Scenario: Neither screen names a campus

- **WHEN** the campus-literal check is run over the user interface modules
- **THEN** both new modules pass it

