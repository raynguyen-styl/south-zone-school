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

### Requirement: Compose profiles decide which services run, and production runs the web and the API alone

The compose file SHALL place the history database, its seeder, the local broker and the
local publisher behind named profiles, SHALL declare every profiled dependency as an
optional dependency, and SHALL bring up the web service and the API service alone when no
profile is selected.

Without optional dependencies a production start waits forever for a container that was
never scheduled, and the failure looks like a broken product rather than a configuration
choice. Profiles are also what keeps the demonstration's local convenience out of a shared
host that does not have the memory for it.

#### Scenario: No profile brings up the web and the API only

- **WHEN** the stack is brought up with no profile selected
- **THEN** the web service and the API service reach a running state
- **AND** no database, broker, seeder or publisher container is scheduled, and neither
  running service waits on one

#### Scenario: The local profile adds history and seeds it once

- **WHEN** the stack is brought up with the local profile selected
- **THEN** the history database and a one-shot seeder are scheduled alongside the web
  service and the API service
- **AND** the seeder runs to completion and does not restart

#### Scenario: The broker profile is additional and never implied

- **WHEN** the stack is brought up with the local broker profile selected in addition to
  the local profile
- **THEN** a broker and a local publisher are scheduled
- **AND** with that profile unselected neither is scheduled, whatever the other profiles
  are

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

The build SHALL NOT accept a build argument in any container image definition or in the
compose file, and every value that differs between environments SHALL reach the running
containers as runtime environment rather than being compiled into an image.

An image built with configuration inside it is an image that must be rebuilt to be
reconfigured, which means the artefact rehearsed is not the artefact deployed. Closing the
list of build arguments at zero is what makes the claim that one image serves both
environments checkable rather than stated.

#### Scenario: A build argument in an image definition fails the build

- **WHEN** a build argument declaration is introduced into any container image definition
- **THEN** the build-argument gate fails and the build does not pass

#### Scenario: A build argument in the compose file fails the build

- **WHEN** a build arguments key is introduced into any service in the compose file
- **THEN** the build-argument gate fails and the build does not pass

#### Scenario: Changing a value needs no rebuild

- **WHEN** a value in the environment file is changed and the containers are recreated from
  the existing images
- **THEN** the change takes effect in what the API serves and in what the browser reads at
  runtime, with no image rebuilt

### Requirement: No credential reaches the browser bundle

Credentials SHALL exist only in the API container's environment, and the built browser
bundle SHALL contain no environment key name, no broker or database host, user or password,
and no value shaped like a secret, asserted by a gate that fails the build.

Anything in the bundle is public, because the bundle is served to every viewer. A
demonstration that ships a broker password to the browser has created a real exposure out
of a screen nobody was looking at, and this deployment is intended to be reachable from a
shared host.

#### Scenario: A credential in the environment does not reach the built output

- **WHEN** a credential value is set in the environment file and the images are built
- **THEN** it is present in the API container's environment
- **AND** it appears in no file of the built browser output

#### Scenario: A leaked key name fails the build

- **WHEN** an environment key name or a value shaped like a password is introduced into the
  built browser output
- **THEN** the bundle-leak gate fails and the build does not pass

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

### Requirement: The runbook names the profile that must never run on the shared host, and the deployment is guarded against it

The deployment runbook SHALL state prominently that the local profile must never be
selected in the shared host's environment file, with the reason, and the history database
SHALL carry a server memory ratio cap of half of host memory so that the mistake degrades
rather than destabilises the host.

The shared host runs on the order of fifty containers on fifteen gigabytes and the history
database will take a gigabyte of them. A warning alone is a warning somebody will act
against at speed under pressure, so the deployment carries both the sentence and the cap. A
demonstration platform that takes a shared host down has cost more credibility than it can
win back in the room.

#### Scenario: The runbook states the prohibition with its reason

- **WHEN** the deployment runbook is read
- **THEN** it states prominently that the local profile must not be selected on the shared
  host, and gives the memory reason for it

#### Scenario: The database caps its own memory against the mistake

- **WHEN** the history database service starts
- **THEN** it reads a configuration setting its server memory usage to at most half of host
  memory

#### Scenario: The production footprint is two containers with declared limits

- **WHEN** the stack is running with no profile selected
- **THEN** the web service and the API service each declare a memory limit of 256m, for a
  declared footprint of 512m
- **AND** no database, broker or publisher container is present

### Requirement: A school onboarded during the demonstration survives a restart

The deployment SHALL hold onboarded school packages on a named persistent volume, and a
school onboarded while the stack is running SHALL still be onboarded after the API
container is recreated.

A school onboarded on stage is the demonstration of the zero-code onboarding claim, and it
will be onboarded again in a later rehearsal or a later meeting. A package that vanished
with a container restart would make the claim look like a trick, and a package on disk is
inspectable and diffable in a way a database row is not.

#### Scenario: An onboarded school outlives its container

- **WHEN** a school is onboarded while the stack is running and the API container is
  recreated
- **THEN** the school is still onboarded and its package is still present

#### Scenario: Losing history does not lose a school

- **WHEN** the history store's volume is removed between rehearsals and the stack is brought
  up again
- **THEN** every previously onboarded school is still onboarded
- **AND** only history is missing, which the screen states as its depth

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
