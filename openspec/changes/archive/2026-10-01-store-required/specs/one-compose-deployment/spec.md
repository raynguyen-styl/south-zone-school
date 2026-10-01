## MODIFIED Requirements

### Requirement: The site keeps serving when the API is absent

The web service SHALL resolve its API upstream lazily at request time, SHALL depend on the
API only as an optional started service rather than a healthy one, and SHALL continue
serving the bundle and stating in words that the API is unreachable when the API is stopped,
has never started, or has exited because its store is missing.

A blank page is read as a broken product; a served page that names the fault is read as a system
with a diagnosis. Since `broker-fed-both-modes` both sources are served by the API, so with the API
absent no reading is shown in either — and since `store-required` that includes an API that exited
because its store did not answer.

#### Scenario: A stopped API leaves the site up and the web container untouched

- **WHEN** the API container is stopped while the stack is running
- **THEN** the web container keeps serving the bundle, does not restart and does not enter
  a restart loop
- **AND** the page states that its data source did not answer and shows no reading in either source

#### Scenario: An unreachable API is stated in words

- **WHEN** the API is absent and the interface would otherwise show live data
- **THEN** the shell states that the API is unreachable, in words, rather than showing a
  blank region or a frozen figure

#### Scenario: A later API start is picked up without touching the web container

- **WHEN** the API container is started again after the web container has been serving
  without it
- **THEN** requests proxied to the API begin succeeding without the web container being
  restarted or reconfigured

## REMOVED Requirements

### Requirement: The stack runs no database of its own, and reaches the platform's on one network name

**Reason**: Its scenario *No store address still starts* is the fallback `store-required` removes.

**Migration**: Replaced by *The stack runs no database or broker of its own, and reaches the
platform's on one network name*, which keeps every other scenario and requires the store address.

### Requirement: A school onboarded during the demonstration survives a restart wherever a store is configured

**Reason**: There is no deployment without a store any more, so the runbook's limit for one is
gone.

**Migration**: Replaced by *A school onboarded during the demonstration survives a restart*.

## ADDED Requirements

### Requirement: The stack runs no database or broker of its own, and reaches the platform's on one network name

The compose file SHALL NOT define a database service or a broker service. The API service SHALL
join the external network `solace-pubsub-geo-filtering_backend` in addition to the project's own
network, and SHALL reach its store at `http://clickhouse:8123` — the compose file's default — and
the demonstration's broker at `mqtt://mosquitto:1883` on a laptop and on the shared host alike. The
web service SHALL NOT join the platform network. The compose file MUST NOT create or remove that
network.

The store is `atlantic-super-admin`'s ClickHouse and the broker is `atlantic-platform/common`'s
Mosquitto, on the development laptop and on the shared host both. One literal name reaches each in
both places, so the addresses are identical in both environment files. Mosquitto accepts anonymous
clients, so it is reached only on that network and never published beyond it.

#### Scenario: The compose file carries no database

- **WHEN** the compose file's services are enumerated
- **THEN** none of them is a database server or a broker
- **AND** the platform network is declared external, under the name
  `solace-pubsub-geo-filtering_backend`

#### Scenario: The API reaches the store by the same name in either place

- **WHEN** the stack is up on a machine where a ClickHouse named `clickhouse` is on the
  platform network
- **THEN** the API resolves `clickhouse` and its HTTP interface answers from inside the API
  container
- **AND** the environment template's store address is `http://clickhouse:8123`

#### Scenario: The API reaches the demonstration's broker by name

- **WHEN** the stack is up on a machine where a Mosquitto named `mosquitto` is on the platform
  network
- **THEN** the API's Demo broker session reports connected to `mqtt://mosquitto:1883`
- **AND** no port of that broker is published by this compose file

#### Scenario: Only the API is on the shared network

- **WHEN** the running containers' networks are inspected
- **THEN** the API container is on the project network and the platform network
- **AND** the web container is on the project network only

#### Scenario: No store, no API

- **WHEN** the stack is brought up with no ClickHouse answering at the store address
- **THEN** the web service reaches a running state and says its data source did not answer, and
  the API exits with the reason and is restarted until the store answers

#### Scenario: Seeding is run by name

- **WHEN** the stack is brought up with no argument
- **THEN** no seeder container is scheduled
- **AND** `docker compose run --rm seed` seeds whichever store the environment file names

### Requirement: A school onboarded during the demonstration survives a restart

The API SHALL record each onboarding in the store before the school is installed, and SHALL
reinstall every recorded school when it starts.

A school onboarded on stage is the demonstration of the zero-code onboarding claim, and it will be
shown again in a later meeting. A package that vanished with a container restart would make the
claim look like a trick.

#### Scenario: An onboarded school outlives its container

- **WHEN** a school is onboarded in either source and the API container is recreated
- **THEN** the school is still onboarded
