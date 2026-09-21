# portfolio-view Specification

## Purpose
TBD - created by archiving change szs-portfolio-view. Update Purpose after archive.
## Requirements
### Requirement: The portfolio opens on every campus under contract

The portfolio SHALL render one marker per campus in the roster and one row per campus in
the ranked list, and SHALL state the campus count from the data rather than from a
literal.

The count and the cluster span are the two figures on this screen an evaluator can check
against their own contract. A header that states them independently of the data is a
header that will eventually be wrong in the one place that is checkable.

#### Scenario: Every campus is on screen

- **WHEN** the portfolio is rendered
- **THEN** the number of markers and the number of rows both equal the number of campuses
  in the roster

#### Scenario: A campus added to the roster appears with no code change

- **WHEN** a campus is added to the roster
- **THEN** it appears on the map and in the list, with a status, and no module outside the
  data layer is edited

### Requirement: The ranking is read, never recomputed

The portfolio SHALL take each campus's status and ordering from the store's derivation and
SHALL NOT derive a status, a severity or an ordering of its own.

Two places deriving urgency are two numbers that will eventually disagree, and the
disagreement appears on screen in front of the buyer.

#### Scenario: The map and the list agree

- **WHEN** a campus has a critical condition
- **THEN** its marker and its row both show CRITICAL, from the same derived value

#### Scenario: A campus that has stopped reporting outranks a quiet one

- **WHEN** one campus has a stale sensor and another has nothing wrong
- **THEN** the campus with the stale sensor appears higher in the list

### Requirement: Severity is legible without colour

The portfolio SHALL state each campus's severity as a word, and SHALL distinguish markers
by shape or fill pattern as well as by hue.

A reviewer may be colour-blind and the pitch room's projector is not ours. DoD 5.

#### Scenario: The ranking survives a grayscale screenshot

- **WHEN** the portfolio is rendered without colour
- **THEN** each campus's severity is still readable from its text and its marker shape

#### Scenario: A stale campus is marked as stale, not as a severity

- **WHEN** a campus has a device that has stopped reporting
- **THEN** it is marked STALE rather than given a threshold severity it has not crossed

### Requirement: The map works with no network

The portfolio's map SHALL be drawn from coordinates held in the roster and SHALL NOT
request a tile service, a basemap, a font or any other resource over the network.

A demo that depends on a reachable service is a demo that can fail in front of the buyer,
and this prototype otherwise makes no outbound request at all.

#### Scenario: The map renders offline

- **WHEN** the application is loaded with no network available
- **THEN** the map renders every campus marker, and no request leaves the page

#### Scenario: The map states what it is

- **WHEN** the map is rendered
- **THEN** it states that positions are real coordinates plotted without a basemap

### Requirement: A campus that cannot yet be opened says so

The portfolio SHALL respond to a campus being activated, and where the destination view
does not exist it SHALL name what would open rather than appearing to navigate.

A no-op that looks like navigation is read as a broken product; an honest placeholder is
read as an early build.

#### Scenario: Activating a campus before the twin exists

- **WHEN** a campus is activated and the campus twin is not in the build
- **THEN** the portfolio states which campus was selected and what will open there

### Requirement: The portfolio states that its readings are generated

The portfolio SHALL carry the simulation disclosure on the same screen as the figures it
qualifies.

#### Scenario: The disclosure is present with the numbers

- **WHEN** the portfolio is on screen showing campus statuses
- **THEN** the disclosure that every reading is generated is visible without interaction

