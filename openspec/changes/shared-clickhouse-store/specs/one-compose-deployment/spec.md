## REMOVED Requirements

### Requirement: Compose profiles decide which services run, and production runs the web and the API alone

**Reason**: The compose file no longer carries a database, a broker or a publisher, so there
is nothing left for a profile to keep off the shared host. The one remaining optional
service, the seeder, runs only when asked for by name.

**Migration**: Replaced by *The stack runs no database of its own, and reaches the
platform's on one network name*. A `COMPOSE_PROFILES` left in an old `.env` selects nothing.

### Requirement: The runbook names the profile that must never run on the shared host, and the deployment is guarded against it

**Reason**: The profile and the database it brought up are gone, so the prohibition and the
memory cap on that database have nothing to guard.

**Migration**: Replaced by *This stack's store is one database and one user on an existing
instance, provisioned once*, which bounds this stack's use of a shared instance instead.

### Requirement: A school onboarded during the demonstration survives a restart

**Reason**: It named a persistent volume of packages that was never built. An onboarding
survives because the API logs it in the store and replays the log at start-up.

**Migration**: Replaced by *A school onboarded during the demonstration survives a restart
wherever a store is configured*.

## ADDED Requirements

### Requirement: The stack runs no database of its own, and reaches the platform's on one network name

The compose file SHALL NOT define a database service. The API service SHALL join the
external network `solace-pubsub-geo-filtering_backend` in addition to the project's own
network, and SHALL reach its store at `http://clickhouse:8123` on a laptop and on the
shared host alike. The web service SHALL NOT join the platform network. The compose file
MUST NOT create or remove that network.

On the development laptop, bibo-bus's local ClickHouse sits on a network of that name; on
the shared host, the atlantic stack's shared ClickHouse does. One literal name reaches a
ClickHouse in both places, so the store address is identical in both environment files and
the compose file needs no switch. A stack that owned the shared network could take it down
with its own `down`.

#### Scenario: The compose file carries no database

- **WHEN** the compose file's services are enumerated
- **THEN** none of them is a database server
- **AND** the platform network is declared external, under the name
  `solace-pubsub-geo-filtering_backend`

#### Scenario: The API reaches the store by the same name in either place

- **WHEN** the stack is up on a machine where a ClickHouse named `clickhouse` is on the
  platform network
- **THEN** the API resolves `clickhouse` and its HTTP interface answers from inside the API
  container
- **AND** the environment template's store address is `http://clickhouse:8123`

#### Scenario: Only the API is on the shared network

- **WHEN** the running containers' networks are inspected
- **THEN** the API container is on the project network and the platform network
- **AND** the web container is on the project network only

#### Scenario: No store address still starts

- **WHEN** the stack is brought up with the store address empty
- **THEN** the web service and the API service reach a running state and the API serves its
  in-memory window, as *A store is optional* requires

#### Scenario: Seeding is run by name

- **WHEN** the stack is brought up with no argument
- **THEN** no seeder container is scheduled
- **AND** `docker compose run --rm seed` seeds whichever store the environment file names

### Requirement: This stack's store is one database and one user on an existing instance, provisioned once

The repository SHALL carry one provisioning script that creates the `szs` database and its
tables on an existing ClickHouse, and a user allowed only SELECT and INSERT on `szs.*`
with a per-query memory ceiling. The script SHALL act as the admin that ClickHouse
container was started with, from inside that container, and MUST NOT require the admin's
password to be typed or stored in this repository's environment file. It SHALL generate this
stack's password into the environment file when none is set, SHALL print no password, and
SHALL be safe to run again.

A shared instance holds other demos' data. This stack's claim on it is one database, and a
credential that can do nothing but read and append there is the smallest claim that works.
The instance's superuser belongs to the stack that owns the instance, not to every demo that
borrows it.

#### Scenario: Provisioning creates exactly what the stack uses

- **WHEN** the script is run against a ClickHouse with no `szs` database
- **THEN** the `szs` database holds the tables and the view `init.sql` declares
- **AND** the stack's user holds SELECT and INSERT on `szs.*` and no other grant

#### Scenario: The script ends by proving the credential

- **WHEN** the script completes
- **THEN** it has connected as the stack's user with the password in the environment file
  and read from `szs`

#### Scenario: A second run changes nothing

- **WHEN** the script is run again against the same instance with the same environment file
- **THEN** it succeeds, no table is recreated or emptied, and the password is unchanged

#### Scenario: No password is printed

- **WHEN** the script runs, whether it generates a password or reuses one
- **THEN** neither the admin's password nor the stack's appears in its output or as an
  argument of any process on the host

### Requirement: A school onboarded during the demonstration survives a restart wherever a store is configured

With a store configured, the API SHALL record each onboarding in the store and SHALL
reinstall every recorded school when it starts. With no store configured, an onboarding
SHALL last until the API restarts, and the runbook SHALL say so.

A school onboarded on stage is the demonstration of the zero-code onboarding claim, and it
will be shown again in a later meeting. A package that vanished with a container restart
would make the claim look like a trick, so wherever a store exists the onboarding outlives
the container, and where none exists the runbook does not pretend otherwise.

#### Scenario: An onboarded school outlives its container

- **WHEN** a school is onboarded in Live with a store configured and the API container is
  recreated
- **THEN** the school is still onboarded

#### Scenario: Without a store the runbook states the limit

- **WHEN** the deployment runbook's note on session state is read
- **THEN** it states that with no store configured an onboarding lasts until the API
  restarts
