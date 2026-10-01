## MODIFIED Requirements

### Requirement: The stack runs no database of its own, and reaches the platform's on one network name

The compose file SHALL NOT define a database service or a broker service. The API service SHALL
join the external network `solace-pubsub-geo-filtering_backend` in addition to the project's own
network, and SHALL reach its store at `http://clickhouse:8123` and the demonstration's broker at
`mqtt://mosquitto:1883` on a laptop and on the shared host alike. The web service SHALL NOT join
the platform network. The compose file MUST NOT create or remove that network.

The store is `atlantic-super-admin`'s ClickHouse and the broker is `atlantic-platform/common`'s
Mosquitto, on the development laptop and on the shared host both (Ray, 30 September 2026). One
literal name reaches each in both places, so the addresses are identical in both environment
files and the compose file needs no switch. Mosquitto accepts anonymous clients, so it is reached
only on that network and never published beyond it. A stack that owned the shared network could
take it down with its own `down`.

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

#### Scenario: No store address still starts

- **WHEN** the stack is brought up with the store address empty
- **THEN** the web service and the API service reach a running state and the API serves its
  in-memory window, as *A store is optional* requires

#### Scenario: Seeding is run by name

- **WHEN** the stack is brought up with no argument
- **THEN** no seeder container is scheduled
- **AND** `docker compose run --rm seed` seeds whichever store the environment file names
