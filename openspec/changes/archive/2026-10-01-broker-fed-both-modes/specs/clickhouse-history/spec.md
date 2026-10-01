## MODIFIED Requirements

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

## ADDED Requirements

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
