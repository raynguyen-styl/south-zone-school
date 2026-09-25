## ADDED Requirements

### Requirement: The prototype ships as a self-contained static image

The repository SHALL produce a container image that serves the built bundle over HTTP with
no runtime dependency on any other service, and the image MUST NOT contain a Node runtime,
a package manager or application source.

A static prototype that needs a process is a prototype that can fall over mid-meeting. The
build stage is discarded so that the only shipped layer is nginx and the bundle, which is
also what keeps the image small enough to rebuild on a shared four-core host.

#### Scenario: The image serves the application with nothing else running

- **WHEN** the image is run with no other container, no network and no environment
  variables set
- **THEN** it answers HTTP on its exposed port with the application, and every screen
  functions

#### Scenario: The shipped layer carries no build tooling

- **WHEN** the final image is inspected
- **THEN** it contains no `node` binary, no `npm`, no `node_modules` and no directory from
  `src/`

#### Scenario: The image reports its own health

- **WHEN** the container has started
- **THEN** a health check requesting the document root from inside the container succeeds,
  and the container reports healthy to the runtime

### Requirement: The image takes no build arguments and no secrets

The image build SHALL accept no build arguments, and no secret of any kind MUST be
introduced into the image, its layers or its build history.

Anything passed to a browser bundle at build time is compiled into the shipped JavaScript
and readable by anyone who opens the page. Sibling demos in this estate pass broker and
administrator credentials that way, which means those values are not secrets once built.
This prototype has no identity provider, no history API and no broker, so the correct
number of build arguments is zero — and an empty list stated as a decision is different
from an absent list left as an oversight.

#### Scenario: The build needs no configuration

- **WHEN** the image is built with no arguments supplied
- **THEN** the build succeeds and produces the same application that `npm run dev` serves

#### Scenario: The closed list is stated where somebody would add to it

- **WHEN** a reader opens the build definition looking for where to pass a value
- **THEN** they find a statement that the list is closed at zero, and that a credential
  belongs in a server-side container rather than in this image

### Requirement: A missing file returns an error rather than the application shell

The serving configuration MUST NOT fall back to the application shell for a request that
does not match a file, and a request for a path with no file behind it SHALL return HTTP
404.

Every URL this application produces is the document root with a query string; nothing reads
the path. A single-page fallback would therefore serve no purpose while making a request for
a missing asset return HTTP 200 with the shell — so a deploy check that reads only the
status code would pass against a broken deploy. Honest 404s are worth more than a fallback
nothing uses.

#### Scenario: A request for an asset that does not exist

- **WHEN** a path under the assets directory that has no file behind it is requested
- **THEN** the response is HTTP 404, and its body is not the application shell

#### Scenario: The application's own URLs still resolve

- **WHEN** the document root is requested with any combination of the application's query
  parameters, including the simulation escape hatch
- **THEN** the application shell is served and the requested section renders

#### Scenario: The condition that would reintroduce a fallback is recorded

- **WHEN** the serving configuration is read
- **THEN** it states that the fallback is absent because the application routes on query
  parameters, and names path-based routing as the condition that would require one

### Requirement: Cache headers distinguish the entry document from fingerprinted assets

The serving configuration SHALL mark fingerprinted assets as immutable and long-lived, and
SHALL mark the entry document as not cacheable.

A demo is redeployed between meetings, and the failure mode of a cached entry document is
telling somebody to clear their browser cache mid-presentation. Fingerprinted assets never
change under their own name, so they carry the opposite treatment.

#### Scenario: A fingerprinted asset is cacheable

- **WHEN** a built asset with a content hash in its name is requested
- **THEN** the response carries a long-lived immutable cache directive

#### Scenario: The entry document is not cacheable

- **WHEN** the entry document is requested
- **THEN** the response instructs the client not to cache it

### Requirement: The deployment is reproducible from the checkout

The repository SHALL declare the host port, the container name, the restart policy and a
memory limit in a file under version control, so that a deploy can be reproduced from the
checkout without reference to any previous operator's shell history.

The target host runs on the order of fifty containers on fifteen gigabytes. An unbounded
container there affects every other demo on the machine, so the memory ceiling is part of
the deployment rather than an afterthought.

#### Scenario: A second operator reproduces the deploy

- **WHEN** somebody who has never deployed this service checks out the repository on the
  host and follows the runbook
- **THEN** they produce the same container name, the same port binding and the same limits
  as the previous deploy, with no undocumented flags

#### Scenario: The host port can be overridden without editing a file

- **WHEN** the measured port survey shows the default port is taken
- **THEN** the deploy can be performed on another port by supplying it inline, and the
  runbook says to record the new port with the date it was measured

#### Scenario: The container is bounded

- **WHEN** the running container is inspected
- **THEN** it carries an explicit memory limit and a restart policy

### Requirement: The runbook records the facts a deploy would otherwise rediscover

The repository SHALL carry a deployment runbook stating the target architecture, the
measured port with the date of measurement, the build-time hazard to the shared host, the
verification steps, the rollback procedure and a manual walk of the demonstration.

The target host is `aarch64`, so an image built on an x86 machine will not run. A build on
that host has previously degraded shared infrastructure every other demo depends on. A port
table with no date is a port table nobody can trust three weeks later. Each of these was
learned expensively once already, and a runbook that omits them invites learning them again.

#### Scenario: The architecture constraint is stated before the build command

- **WHEN** a reader follows the runbook
- **THEN** they are told the host is `aarch64` and to build on the host, before they reach
  any build instruction

#### Scenario: The port carries its provenance

- **WHEN** the runbook states the host port
- **THEN** it states the date the port was measured on the host and the fallback to take if
  it is no longer free

#### Scenario: Verification does not rely on a status code alone

- **WHEN** the runbook's verification steps are followed
- **THEN** they confirm the served content type and size and enumerate the built assets,
  rather than accepting an HTTP 200 as proof

#### Scenario: The manual walk begins with the disclosure

- **WHEN** the runbook's manual check is followed after a deploy
- **THEN** its first step is to confirm the simulation disclosure is visible, and it states
  that a missing disclosure means taking the demo down

#### Scenario: Rollback is documented and scoped to this service

- **WHEN** a deploy has to be reverted
- **THEN** the runbook gives a procedure that returns the previous revision and names no
  other container on the host

### Requirement: The deployment adds nothing to shared infrastructure

The deployment MUST NOT require a change to the shared reverse proxy, MUST NOT join a
shared network, and MUST NOT target any container other than its own.

A static demo needs no proxy route: the shared configuration file is bind-mounted, so
force-recreating it to pick up an edit briefly interrupts every demo's routing on the host.
A public hostname is a load-balancer rule provisioned outside this repository, not a proxy
change.

#### Scenario: No proxy route is needed

- **WHEN** the service is deployed and reachable on its host port
- **THEN** no server block, path prefix, upstream or hostname was added to the shared
  reverse proxy

#### Scenario: The deploy is scoped to one service

- **WHEN** any command in the runbook is executed
- **THEN** it affects only this service's container and image
