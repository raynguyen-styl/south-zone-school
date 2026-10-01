# one-compose-deployment Specification

## Purpose
One compose file for a laptop and for the shared host, differing only by `.env`, so what
was tested is what shipped. No image takes a build argument, because anything baked into a
browser bundle is public.

## Requirements

### Requirement: One compose file serves the laptop and the shared host

The deployment SHALL be defined by exactly one compose file, brought up by one command on
a laptop and on the shared host alike, and SHALL NOT carry a second compose file, a
production variant or an override file for any environment.

Two compose files drift, and the drift is discovered in the room rather than at the desk.
A buyer's technical evaluator reads the one file and knows what runs; a presenter who has
rehearsed locally has rehearsed the thing that will be deployed, because the artefacts are
the same and only the environment file differs.

#### Scenario: There is one compose file and no production variant

- **WHEN** the repository is enumerated for compose definitions
- **THEN** exactly one compose file is present
- **AND** no production, staging or override compose file exists beside it

#### Scenario: The same command brings the stack up in either place

- **WHEN** the stack is brought up on a laptop and on the shared host
- **THEN** the same command and the same compose file are used in both places
- **AND** the only file that differs between the two is the environment file

#### Scenario: The stack proves itself up in one request

- **WHEN** the stack has been brought up on the configured HTTP port
- **THEN** a single request to the API health endpoint on that port answers, with no
  further setup step

### Requirement: The site keeps serving when the API is absent

The web service SHALL resolve its API upstream lazily at request time, SHALL depend on the
API only as an optional started service rather than a healthy one, and SHALL continue
serving the bundle and stating in words that the API is unreachable when the API is stopped
or has never started.

This is the highest-value operational property in the deployment. Demo mode needs no API at
all, so an API failure that took the web container down with it would remove the entire
demonstration for a fault in a service the demonstration does not use. A blank page is read
as a broken product; a served page that names the fault is read as a system with a
diagnosis.

#### Scenario: A stopped API leaves the site up and the web container untouched

- **WHEN** the API container is stopped while the stack is running
- **THEN** the web container keeps serving the bundle, does not restart and does not enter
  a restart loop
- **AND** the demonstration mode remains fully operable, including firing scenarios and
  drilling to a device

#### Scenario: An unreachable API is stated in words

- **WHEN** the API is absent and the interface would otherwise show live data
- **THEN** the shell states that the API is unreachable, in words, rather than showing a
  blank region or a frozen figure

#### Scenario: A later API start is picked up without touching the web container

- **WHEN** the API container is started again after the web container has been serving
  without it
- **THEN** requests proxied to the API begin succeeding without the web container being
  restarted or reconfigured

### Requirement: No image takes a build argument, and configuration arrives at runtime

The build SHALL NOT accept a build argument in any container image definition or in the compose
file other than the page's assistant settings — `VITE_SOLACE_URL`, `VITE_SOLACE_VPN`,
`VITE_SOLACE_USER`, `VITE_SOLACE_PASSWORD`, `VITE_SAM_MODE` and `VITE_SAM_TIMEOUT_MS` — and every
other value that differs between environments SHALL reach the running containers as runtime
environment rather than being compiled into an image.

An image built with configuration inside it is an image that must be rebuilt to be reconfigured,
which means the artefact rehearsed is not the artefact deployed. The assistant's settings are the
one exception, by Ray's direction of 30 September 2026, because the page holds its own session
with the agent's broker as `changi-terminal-demo` does; the list is closed at those six names.

#### Scenario: A build argument in an image definition fails the build

- **WHEN** a build argument declaration other than the six assistant settings is introduced into
  any container image definition
- **THEN** the build-argument gate fails and the build does not pass

#### Scenario: A build argument in the compose file fails the build

- **WHEN** a build argument other than the six assistant settings is introduced under any service
  in the compose file
- **THEN** the build-argument gate fails and the build does not pass

#### Scenario: Changing a value needs no rebuild

- **WHEN** a value in the environment file other than the six assistant settings is changed and
  the containers are recreated from the existing images
- **THEN** the change takes effect in what the API serves and in what the browser reads at
  runtime, with no image rebuilt

### Requirement: No credential reaches the browser bundle

Credentials SHALL exist only in the API container's environment, with one stated exception: the
Solace login the page's assistant uses, which is compiled into the bundle by Ray's direction of
30 September 2026. The store's credentials, the write token and the sign-in client secret SHALL
never reach the bundle.

Anything in the bundle is public, because the bundle is served to every viewer. The broker login
is therefore readable by anyone who opens the page; that exposure was named and accepted, and a
chat-only broker user whose access is limited to the assistant's three topics is what reduces it.

#### Scenario: A credential in the environment does not reach the built output

- **WHEN** the store password, the write token or the sign-in client secret is set in the
  environment file and the images are built
- **THEN** it is present in the API container's environment
- **AND** it appears in no file of the built browser output

#### Scenario: A leaked key name fails the build

- **WHEN** an environment key name other than the six assistant settings, or a value shaped like
  a password other than `VITE_SOLACE_PASSWORD`'s, is introduced into the built browser output
- **THEN** the bundle-leak gate fails and the build does not pass

#### Scenario: The broker login reaches the bundle only through its named build arguments

- **WHEN** the web image is built
- **THEN** the only credential it can contain is the value passed as `VITE_SOLACE_PASSWORD`

### Requirement: The environment template carries placeholders and names what has not been measured

The environment template SHALL be committed with a placeholder in every credential
position and no real value, the working environment file SHALL be excluded from version
control, and any figure in the template that has been assumed rather than verified on the
target host SHALL be labelled as unverified together with the check to run before the first
deployment.

The published HTTP port is taken from Build Brief §5 and has not been measured on the
shared host, which runs on the order of fifty containers. A template that presents an
assumed port as a settled one produces a port clash discovered during a deployment window,
and the same habit is what keeps a credential out of the repository.

#### Scenario: The template holds no real credential

- **WHEN** the committed environment template is read
- **THEN** every credential position holds a placeholder
- **AND** no real password, token or host credential is present

#### Scenario: The working environment file is never committed

- **WHEN** the repository's ignore rules are checked
- **THEN** the working environment file is excluded from version control and is absent from
  the committed tree

#### Scenario: An assumed port says it is assumed

- **WHEN** the HTTP port setting in the template is read
- **THEN** it names Build Brief §5 as the source of the figure, states that it has not been
  measured on the host, and names the check to run before the first deployment

### Requirement: Every image runs on the shared host's architecture with no native build step

Every image in the compose file SHALL be available for the shared host's architecture, and
the API SHALL declare no runtime package dependency that compiles natively, with its one
optional messaging client imported only when the messaging source is selected.

The shared host is aarch64 and it is the one machine this must run on and the one nobody
can debug quickly. A native dependency that fails to build there fails on the day of a
deployment, for a library whose job is wrapping an interface the API can call directly.

#### Scenario: The stack builds on the host architecture

- **WHEN** the stack is built on the shared host's architecture
- **THEN** every image resolves a variant for that architecture and the build completes
  with no native compilation step

#### Scenario: The messaging client is optional and lazily loaded

- **WHEN** the API runs with a source other than the messaging source
- **THEN** the messaging client is never imported, and its absence does not prevent the API
  from starting or serving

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
