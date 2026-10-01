# clickhouse-history Specification

## Purpose
Where readings, alarms and work orders live once they have happened, with retention
declared in the schema rather than in a runbook, and the simulated share of every
aggregate carried forward so a generated figure is never quoted as a measured one.

## Requirements

### Requirement: Alarms and work orders are stored in two tables that share no status value

The history store SHALL hold alarm events and work-order events in two separate tables
whose status enumerations share no value, and the work-order table SHALL NOT carry a
measurement, a threshold, a metric or a severity column.

Definition of Done criterion 4 asserted in the interface is a claim; asserted in the
schema it is a property a technical evaluator can read for themselves. The first thing
that evaluator will do is ask to see the storage layer, and a single events table with a
severity column beside an assignee would tell them the separation is cosmetic no matter
what the screen says.

#### Scenario: A status value shared between the two tables fails the build

- **WHEN** the schema is changed so that a value appears in both the alarm status
  enumeration and the work-order status enumeration
- **AND** the schema gate parses the schema file
- **THEN** the build fails and names the shared value

#### Scenario: A measurement column on the work-order table fails the build

- **WHEN** a column named value, threshold, metric or severity is added to the work-order
  table
- **THEN** the schema gate fails the build and names the column

#### Scenario: The two tables are counted, never summed

- **WHEN** open alarms and open work orders are read back from history for one school
- **THEN** they are returned as two counts, and no query in the history layer produces a
  combined total

### Requirement: History is written once and never rewritten

The history layer SHALL append every telemetry reading, alarm event and work-order event
and SHALL NOT expose any operation that updates or deletes a stored event, with the sole
exception of expiry under a declared retention rule.

An append-only ledger is what allows a restarted process to rebuild its live state by
replaying what actually happened rather than by trusting something held in memory. It is
also what makes the separation above checkable after the fact: a table that can be edited
in place is a table whose history proves nothing.

#### Scenario: The write operations are all appends

- **WHEN** the history layer's write operations are enumerated
- **THEN** every one of them appends a row, and none of them updates or deletes a stored
  event

#### Scenario: A ledger rebuilt from history matches the ledger that wrote it

- **WHEN** the stored alarm events and work-order events for a school are replayed into
  empty ledgers
- **THEN** the rebuilt active alarms and open work orders match those held before the
  replay, including each acknowledgement and each assignment

#### Scenario: Expiry removes a row without altering another

- **WHEN** a row passes the retention window declared for its table
- **THEN** it is removed by the declared retention rule, and no other stored row is
  changed

### Requirement: Retention is declared in the schema, with a window for each kind of row

The history schema SHALL declare a retention window on every table it creates, keeping raw
telemetry and events for 400 days and hourly aggregates and both ledger tables for 3
years, and SHALL NOT leave any table without one.

The brief's third job is that the data pays for the next school, and a year-on-year
utilisation figure is only answerable with more than a year behind it. Those two windows
come from the retention decision in this change's design; a table with no window quietly
grows until somebody deletes it by hand, and the figure the business case rests on
disappears with it.

#### Scenario: Every table declares its window

- **WHEN** the schema file is read
- **THEN** raw telemetry and events carry a 400-day retention window, hourly aggregates
  and both ledger tables carry a 3-year window, and no table created by the schema is
  without one

#### Scenario: Changing a window is one edit in one file

- **WHEN** a retention window is changed
- **THEN** the change is made in the schema file alone, and no query, view or view layer
  is edited alongside it

### Requirement: Every stored reading carries its quality, and a seeded row says it was seeded

The history layer SHALL store a quality of measured or simulated on every telemetry row,
SHALL NOT write a row that carries no quality, and SHALL label every row written by the
seeder with a source of seed and a quality of simulated. Any surface aggregating a window
SHALL state the share of simulated rows in the window it aggregated.

A per-screen sentence about the data being generated is correct until the day one measured
sensor appears beside a hundred and nineteen simulated ones, and then every sentence on
every screen is wrong at once. Quality carried on the row survives contact with a real
gateway, and the stated share is what stops seeded depth being read as operating history.

#### Scenario: A reading without a quality is not stored

- **WHEN** a telemetry payload with no quality field reaches the history layer
- **THEN** it is not written, and the rejection is counted where system health is reported

#### Scenario: Seeded history identifies itself

- **WHEN** the seeded history is read back
- **THEN** every seeded row carries a source of seed and a quality of simulated

#### Scenario: A chart states the simulated share of its window

- **WHEN** a chart aggregates a window that contains seeded rows
- **THEN** its footer states the share of simulated rows in that window

### Requirement: Seeding is idempotent, bounded and refuses a populated store

The seeder SHALL write no more than the configured span of history, which is 14 days by
default, SHALL write nothing when the store already holds rows for that span and the
seed-on-empty setting is on, and SHALL be safe to run repeatedly without creating a
duplicate row.

A seeder that appends on every start doubles the history each time somebody brings the
stack up, and the first person to notice is the presenter watching a chart show twice the
energy it showed in rehearsal. Bounding the span also keeps the local stack inside the
memory the compose file gives it.

#### Scenario: A second run adds nothing

- **WHEN** the seeder is run twice against the same store
- **THEN** the second run writes no additional rows, and the row count is unchanged

#### Scenario: A populated store is left alone

- **WHEN** the seeder is run with seed-on-empty on and the store already holds history
- **THEN** it writes nothing and reports that the store was already populated

#### Scenario: The seeded span is bounded

- **WHEN** the seeder runs with the default configuration against an empty store
- **THEN** it writes 14 days of history and no more

### Requirement: Every history surface states the depth of the history behind it

Replay, trends and any other surface reading history SHALL state in words the depth
available to it, naming the browser window in Demo and the retained database depth in
Live, and SHALL NOT present one depth while drawing from the other.

Replay is the moment a buyer decides whether there is a system underneath or a screen that
looks like one. A scrubber that offers a year and holds twenty-four reports is discovered
in the room, by the one person who scrubs to the far end; a scrubber that says what it
holds is read as an honest early build.

#### Scenario: Demo replay names its browser window

- **WHEN** replay is opened in Demo
- **THEN** it states the number of reports held in this browser, and offers no span beyond
  them

#### Scenario: Live replay names its retained depth

- **WHEN** replay is opened in Live with a history database configured
- **THEN** it states the retained depth in days, and the span it offers matches that depth

#### Scenario: A trend card names the store it drew from

- **WHEN** a trend card is rendered in either mode
- **THEN** it names whether it was drawn from the browser window or from the history
  database

### Requirement: A store is optional, and its absence is stated rather than implied

The system SHALL start and run when the store does not answer or none is configured, serving
history from an in-memory window and installing the estate from the packages the build carries,
and the screen SHALL name that shallower depth rather than implying a database is behind it. When
the store answers, it SHALL be the source of both the history and the estate's structure, for
both data sources. Emptying the store SHALL lose history and every onboarding and device change
recorded in it, and SHALL NOT lose a school the build installs.

The store is expected in both modes now (`broker-fed-both-modes`); its absence is a degraded
state the screen must state, not a supported way to run. A Live or Demo screen that silently
implies stored history it does not have is the kind of claim that is checked once and never
forgiven.

#### Scenario: The stack starts with no store address

- **WHEN** the deployment is started with the store address empty, or with a store that does
  not answer
- **THEN** the system starts, every screen renders, history is served from the in-memory window,
  and the estate is the build's own schools

#### Scenario: The screen names the in-memory depth

- **WHEN** no store answers
- **THEN** the depth stated on screen names the in-memory window and the number of reports it
  holds, and no screen states a retention in days

#### Scenario: An emptied store keeps the schools installed at start-up

- **WHEN** the store is emptied between rehearsals and the API is restarted
- **THEN** the two schools the build installs are seeded again with their blocks, rooms and
  devices, and a school onboarded on stage is back in the catalogue, ready to onboard again,
  with every device fitted since gone with the history

### Requirement: Every stored row names its data source

Every reading, alarm event and work-order event SHALL be stored with `data_source` of `demo` or
`live`, and every read of history SHALL filter by it. A current-state query over alarms or work
orders SHALL group by the data source and the identifier together, because each source numbers
its own.

#### Scenario: Demo history never answers a Live question

- **WHEN** Live history is requested from the API for a device that has Demo readings and no Live
  readings
- **THEN** no reading is returned
- **AND** the history route answers with an empty series rather than with the other source's rows

#### Scenario: Rows written before this change stay Live

- **WHEN** the schema is applied to a store with existing rows
- **THEN** those rows read `data_source = live`

### Requirement: The daily aggregate keeps each source and each extreme apart

The daily aggregate SHALL be keyed by data source, school, room, device, metric and day, and SHALL
hold a true minimum and maximum per bucket — never a sum of minimums — backfilled once from the raw
readings still retained.

#### Scenario: A merged bucket keeps its true minimum

- **WHEN** two parts holding one bucket's rows are merged
- **THEN** the bucket's minimum is the smaller of the two, not their sum
