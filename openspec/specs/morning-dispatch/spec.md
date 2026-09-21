# morning-dispatch Specification

## Purpose
TBD - created by archiving change szs-morning-dispatch. Update Purpose after archive.
## Requirements
### Requirement: The morning plan groups open work into stops and routes by trade

The platform SHALL build a dispatch plan from the open work orders across the whole estate,
SHALL group jobs at the same campus into one stop, and SHALL produce a separate route for
each trade that has work.

A plumbing crew and an electrical crew travel in different vehicles. A single route across
all trades would send a plumber to collect LED tubes and would be recognised as unusable by
anybody who dispatches vans.

#### Scenario: Jobs at one campus are one stop

- **WHEN** two work orders of the same trade are open at the same campus
- **THEN** the route contains one stop for that campus, listing both jobs

#### Scenario: Two trades produce two routes

- **WHEN** open work orders span more than one trade
- **THEN** the plan contains one route per trade, each with its own stops and its own parts
  manifest

#### Scenario: A closed job leaves the plan

- **WHEN** a work order is closed
- **THEN** it no longer appears on any route, and its campus leaves the route if it has no
  other open work

### Requirement: The route is ordered by straight-line proximity and says so on screen

The platform SHALL order the stops of a route by straight-line distance, starting from the
highest-ranked campus with work of that trade, and SHALL state on the screen where the route
appears that the order is straight-line and not a road route.

There is no road network, no traffic and no drive time in this build. Presenting a
straight-line order as an optimised drive would be the first claim a buyer could disprove.

#### Scenario: The route states what kind of route it is

- **WHEN** a route is on screen
- **THEN** the screen states that the order is by straight-line distance and that a routing
  service would be used in the delivered system

#### Scenario: The first stop is the most urgent campus

- **WHEN** a route is built
- **THEN** its first stop is the campus that the portfolio ranks highest among those with
  work of that trade

#### Scenario: Distances are stated between consecutive stops

- **WHEN** a route has more than one stop
- **THEN** each stop after the first states its straight-line distance from the previous
  stop, and the route states a total

### Requirement: Planned maintenance appears on the board alongside alarm-driven work

The platform SHALL include work orders that were raised from no alarm, SHALL mark them as
planned, and SHALL treat them identically to alarm-driven work in every other respect.

Most of a facilities contractor's book is preventive maintenance. A board that showed only
alarm-driven jobs would describe a purely reactive operation, and it would hide the clearest
statement this product can make about Definition of Done criterion 4: a work order needs no
alarm to exist.

#### Scenario: A planned job has no alarm behind it

- **WHEN** the plan is built
- **THEN** it contains at least one work order whose originating alarm is absent, marked as
  planned

#### Scenario: Planned work is generated deterministically

- **WHEN** the application is started twice with the same seed
- **THEN** the same planned work orders are produced, at the same campuses and rooms

#### Scenario: Planned work is created through the same operation as any other job

- **WHEN** a planned work order is created
- **THEN** it is created by the same raise operation the interface uses, and carries a trade,
  a crew, parts and a due time

### Requirement: Each route carries a parts manifest aggregated by part

The platform SHALL produce, for each route, the parts required by every job on it, summed by
part number, and SHALL NOT attach a price to any part.

#### Scenario: The same part at three campuses is one line

- **WHEN** three jobs on one route each require the same part
- **THEN** the manifest states that part once, with the summed quantity

#### Scenario: A route whose jobs need no parts says so

- **WHEN** no job on a route requires a part
- **THEN** the manifest states that no parts are required rather than showing an empty list
  or a zero

#### Scenario: No money appears on the manifest

- **WHEN** the manifest is on screen
- **THEN** no price, cost or rate is shown

### Requirement: The board states the saving as an illustration with its assumptions visible

The platform SHALL state the number of campuses under contract and the number of stops the
plan requires, SHALL show the assumption used to convert stops into time, and SHALL state
that a contractual inspection round is not removed.

A figure whose assumptions are not on the same screen is a figure that will be quoted back
at us. This is the project's first rule applied to the one number on the screen that is an
argument rather than a measurement.

#### Scenario: The assumption is on the screen with the number

- **WHEN** the estimated saving is displayed
- **THEN** the minutes-per-campus assumption behind it is displayed with it, and is
  identified as an assumption rather than a measurement

#### Scenario: The claim is bounded

- **WHEN** the estimated saving is displayed
- **THEN** the screen states that a contractual inspection round is not removed

#### Scenario: No money is claimed

- **WHEN** the estimated saving is displayed
- **THEN** it is expressed in stops and time, and no cost or rate appears

### Requirement: The board opens the campus twin at the room a job is about

The interface SHALL make each job on the board activate the campus twin at the campus and
room the job names.

#### Scenario: A job leads back to its evidence

- **WHEN** a job on the dispatch board is activated
- **THEN** the campus twin opens at that campus with that room selected

### Requirement: An empty board says what it means

The interface SHALL state, when no work is open anywhere in the estate, that there is no
work outstanding, and SHALL NOT render an empty region or a zero.

#### Scenario: Nothing outstanding

- **WHEN** no work order is open at any campus
- **THEN** the board states that there is no outstanding work rather than showing an empty
  list

