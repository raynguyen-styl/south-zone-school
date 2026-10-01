## REMOVED Requirements

### Requirement: A store is optional, and its absence is stated rather than implied

**Reason**: Ray, 1 October 2026: no fallback. Since `broker-fed-both-modes` the store holds the
estate and both sources' history, so an API running without it shows a screen that looks like a
working estate while nothing on it is kept — with a wrong password, the dashboard still came up full
of data.

**Migration**: Replaced by *The store is required, and the API does not run without it*. The
in-memory history window and the build-schools estate are removed from the API.

## ADDED Requirements

### Requirement: The store is required, and the API does not run without it

The API SHALL NOT serve anything unless its store answers with the configured user and password and
its estate can be read. At start it SHALL check the store a bounded number of times, then read or
seed the estate; on any failure it SHALL log the reason, naming the setting to look at and never a
credential's value, and SHALL exit with a non-zero status. While running, three consecutive store
failures — a check or a write — SHALL make it log the last reason and exit the same way.

A screen full of readings with no store behind it reads as a working estate; onboardings and
history quietly do not persist, and nothing on screen makes that obvious. The container restarts
the API, and it stays down until the store answers, while the web keeps serving and says so.

#### Scenario: No store address

- **WHEN** the API starts with `SZS_CLICKHOUSE_URL` empty
- **THEN** it logs that it does not run without its store, naming `SZS_CLICKHOUSE_URL`, and exits
  without listening

#### Scenario: Refused credentials

- **WHEN** the API starts with a password ClickHouse rejects
- **THEN** it logs that ClickHouse refused the user, naming `SZS_CLICKHOUSE_USER` and
  `SZS_CLICKHOUSE_PASSWORD` but not the password, and exits without listening

#### Scenario: A store that does not answer

- **WHEN** the API starts and the store does not answer within its start-up retries
- **THEN** it logs that the store did not answer at its address and exits without listening

#### Scenario: The store is lost while running

- **WHEN** the store stops answering under a running API
- **THEN** within three consecutive failed checks or writes the API logs the reason and exits, and
  open screens state that the stream has stopped

#### Scenario: A running API states its store

- **WHEN** the health route or the source sentence is read on a running API
- **THEN** it names the store's depth of history, and neither ever states an in-memory window
