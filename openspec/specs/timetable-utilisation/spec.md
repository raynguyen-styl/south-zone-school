# timetable-utilisation Specification

## Purpose
TBD - created by archiving change szs-brief-parity. Update Purpose after archive.
## Requirements
### Requirement: The timetable is declared data, not a condition inside the simulation

The schedule that decides whether a room is booked SHALL live under `src/data/` with its
provenance stated, and the simulation SHALL read it rather than contain it.

CLAUDE.md puts all synthetic data under `src/data/` so that a reviewer has one place to
read to know what is invented. The booking rule is currently a branch inside a reading
model, which makes the one assumption the energy argument rests on invisible to anyone
reading the data directory.

#### Scenario: The simulation reads the timetable rather than defining it

- **WHEN** the reading model needs to know whether a room is booked
- **THEN** it obtains that from the declared timetable module

#### Scenario: The timetable states what it is

- **WHEN** a reviewer reads the timetable module
- **THEN** it states that it is a representative school day written for this
  demonstration, that it is not the buyer's timetable and not any school's, and that the
  delivered platform reads a real timetable from the school's own system

#### Scenario: Extraction changes no demonstrated figure

- **WHEN** the timetable is extracted from the simulation without any intended change of
  behaviour
- **THEN** the portfolio tally, the estate draw, the wasted draw and room count, the
  housekeeping stop count and the dispatch saving are identical to their values before the
  extraction, at the rehearsal seed and starting hour

#### Scenario: The timetable is defined by room kind

- **WHEN** a campus is onboarded during the session
- **THEN** its rooms are timetabled by their kind without any per-campus data being
  supplied, so that onboarding still costs no new data beyond the registry

### Requirement: Occupancy is compared against the timetable and the comparison is shown

The application SHALL classify a counted room into one of the four states formed by whether
it was booked and whether it was occupied, and SHALL surface that classification.

Build Brief §5, §8, §9 and §13 all describe headcount as compared *against the timetable*.
Today `taxonomy.js` poses the question — *"Is this room being used the way the timetable
says it is?"* — the threshold basis text claims the comparison is made, and the actual
comparator is the room's stated capacity. A question the product asks on screen and never
answers is the failure `registry.js` already names for a different sensor type.

#### Scenario: A booked room standing empty is identified

- **WHEN** a room with a people-counting sensor reports no occupants during a period the
  timetable books
- **THEN** it is classified as booked and empty

#### Scenario: An occupied room outside its booked periods is identified

- **WHEN** a room reports occupants outside any period the timetable books
- **THEN** it is classified as unbooked use

#### Scenario: A room without a counter is outside the comparison

- **WHEN** a room has no people-counting sensor, or its counter has gone quiet
- **THEN** it is absent from the comparison rather than classified as empty

#### Scenario: The classification is stated in words

- **WHEN** a classification is shown
- **THEN** it is stated as words rather than by colour alone

### Requirement: A utilisation mismatch is an observation and never an alarm

A room classified as booked and empty, or as unbooked use, MUST NOT raise a condition, an
alarm or a work order.

A booked room standing empty is as often a class at assembly or a wet-weather programme as
it is waste. Raising it would place a warning on most classrooms in the estate from the
start of the school day and bury the scripted faults under rows nobody can act on — the
outcome the simulation's own CO₂ model is deliberately shaped to avoid.

#### Scenario: No condition is produced by the comparison

- **WHEN** rooms are classified against the timetable
- **THEN** no entry appears in the alert band, the portfolio ranking, or any work order
  queue as a result

#### Scenario: The portfolio tally is unaffected

- **WHEN** the comparison classifies any number of rooms as mismatched
- **THEN** the counts of critical, warning, within-threshold and not-reporting campuses are
  unchanged

### Requirement: The savings screen distinguishes wasted rooms that were timetabled

Where the savings screen reports rooms drawing power with nobody in them, it SHALL state
how many of those rooms the timetable had booked.

This is the sentence the simulation already carries as a comment and has never put on a
screen: the schedule lights the room, the timetable fills it, and their disagreement is the
energy argument. "Twenty rooms lit with nobody in them" is a number; "eleven of those
twenty were timetabled for a class" is an argument.

#### Scenario: The booked share of wasted rooms is stated

- **WHEN** the savings screen lists rooms drawing power with no occupants
- **THEN** it states how many of them fell inside a booked period

#### Scenario: None booked is stated in words, not as a zero

- **WHEN** no wasted room falls inside a booked period
- **THEN** the screen says so in words rather than printing a zero

