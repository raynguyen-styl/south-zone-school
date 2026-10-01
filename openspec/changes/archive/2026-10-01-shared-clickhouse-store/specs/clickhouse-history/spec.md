## REMOVED Requirements

### Requirement: History is optional, and its absence is stated rather than implied

**Reason**: Its rationale was that the shared host would not run a database, which is no
longer so, and its scenarios named a compose profile that no longer exists. One scenario
was also untrue: an onboarding is recorded in the store, so emptying the store undoes
onboardings made on stage.

**Migration**: Replaced by *A store is optional, and its absence is stated rather than
implied*, with the same two behaviours and the third stated as it is.

## ADDED Requirements

### Requirement: A store is optional, and its absence is stated rather than implied

The system SHALL start and run with no history database configured, serving history from
an in-memory window instead, and the screen SHALL name that shallower depth rather than
implying a database is behind it. Emptying the store SHALL lose history and the onboardings
recorded in it, and SHALL NOT lose a school installed at start-up.

A deployment may be brought up where no store is reachable or none has been provisioned,
so an in-memory window is a supported posture and not a failure. A Live screen that
silently implies stored history it does not have is the kind of claim that is checked once
and never forgiven, and a stack that refuses to start without a database is a stack that
cannot be demonstrated at all.

#### Scenario: The stack starts with no store address

- **WHEN** the deployment is started with the store address empty
- **THEN** the system starts, every screen renders, and history is served from the
  in-memory window

#### Scenario: The screen names the in-memory depth

- **WHEN** no history database is configured
- **THEN** the depth stated on screen names the in-memory window and the number of reports
  it holds, and no screen states a retention in days

#### Scenario: An emptied store keeps the schools installed at start-up

- **WHEN** the history store is emptied between rehearsals and the API is restarted
- **THEN** every school installed at start-up, with its blocks, rooms and devices, is
  present, and a school onboarded on stage is back in the catalogue, ready to onboard again
