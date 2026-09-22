## ADDED Requirements

### Requirement: The API hosts the platform module and owns the judgement in LIVE

In LIVE the API container SHALL host the platform module itself, evaluating every reading
against the published thresholds and owning both ledgers, and SHALL NOT delegate any part
of that judgement to a connected browser. A browser in LIVE SHALL apply only what the API
has already decided.

The Build Brief's component map puts the rule engine server side, and a buyer asks what
happens overnight when nobody is watching a screen. If the browser judged, two open tabs
would be two estates with two sets of alarm identifiers, and an alarm raised at three in
the morning would not exist until somebody opened a laptop. Server-side judgement is also
what makes a recorded history of alarms possible at all.

#### Scenario: Conditions accrue with no browser connected

- **WHEN** the API runs in LIVE with no client connected and a device crosses a published
  threshold
- **THEN** the alarm exists in the API's ledger, and the first client to connect receives
  it in its snapshot rather than raising it for itself

#### Scenario: Two clients see one judgement

- **WHEN** two browsers are connected to the same API and a condition is raised
- **THEN** both show the same alarm with the same identifier, and the ledger holds one
  alarm rather than one per client

#### Scenario: The client does not classify

- **WHEN** a telemetry envelope reaches a LIVE client
- **THEN** its severity is the one carried on the alarm envelope from the API, and no
  browser module recomputes it

### Requirement: The API's telemetry producer is selected by configuration, and every envelope names it

The API SHALL take its LIVE telemetry from exactly one configured producer, being its own
scheduled gateway, a broker subscription on the rollup filter, or an ingest route with no
local producer, and SHALL stamp each telemetry envelope with the producer that supplied
it. The default SHALL be the API's own gateway.

The brief names an event mesh for which no credential has been issued, so a broker in the
seven minute path is an outage the pitch cannot absorb. Naming the producer on the reading
rather than in a setting is what lets an evaluator ask which of the three is running and
get an answer from the data instead of from the presenter. It is also the seam a partner
gateway would arrive through, so it has to be real before anyone claims it exists.

#### Scenario: The default producer needs no broker

- **WHEN** the API starts with no source configured and no broker reachable
- **THEN** it produces telemetry from its own scheduler at the per-type intervals declared
  in the taxonomy, and serves readings without a broker connection

#### Scenario: The producer is readable from a single reading

- **WHEN** any telemetry envelope is inspected on the stream
- **THEN** it names the producer that supplied it, and that name matches the producer the
  API reports in its configuration

#### Scenario: Broker mode consumes the contract topics

- **WHEN** the API is configured to read from a broker and a publisher emits on the
  contract topic patterns
- **THEN** the API admits those messages as readings, and the estate paints from them with
  no other producer running

### Requirement: The API rejects telemetry that does not declare its quality

The API SHALL refuse any telemetry payload that does not carry a quality of measured or
simulated, SHALL count every such refusal, and SHALL expose that count on its own health
surface. It SHALL NOT assign a default quality to a payload that omits one.

Today every reading in this platform is simulated, and the day one real sensor is wired the
screen has to be able to say which is which per reading rather than per screen. A default
would quietly relabel an unknown reading as trustworthy, which is the exact
misrepresentation the disclosure rules exist to prevent, and a rejection nobody counts is a
silent data loss.

#### Scenario: A payload without quality is refused

- **WHEN** a telemetry payload is posted to the ingest route with no quality field
- **THEN** the API refuses it, no reading enters the platform from it, and the refusal
  count increases

#### Scenario: The refusal count is visible

- **WHEN** payloads have been refused for a missing quality
- **THEN** the number refused is readable on the system health surface rather than only in
  a container log

#### Scenario: Quality survives to the stream

- **WHEN** an accepted reading is delivered to a client
- **THEN** the envelope carries the same quality value that was admitted, and no envelope
  reaches a client without one

### Requirement: Every write route fails closed and states that it is an envelope, not a login

The API SHALL check the request origin against an allow-list on every write route, SHALL
require a bearer token on the ingest and package-upload routes, SHALL refuse every call to
the ingest route when the configured token is empty, and SHALL cap an uploaded package at
10 MB. The demonstration control routes SHALL return a refusal when demonstration controls
are configured off.

This platform has no sign-in by design, and an unauthenticated write route on a shared host
is a real exposure rather than a theoretical one. Failing closed on an empty token is the
decision that matters most: an operator who has not issued a token has not opened a route,
and the opposite default is how an ingest endpoint becomes a public write endpoint by
omission. Calling this an envelope rather than authentication is what stops anyone treating
it as a control it is not.

#### Scenario: An empty token closes the route

- **WHEN** the ingest token is configured empty and a request arrives, whether it carries
  an empty authorisation header, no header, or any token at all
- **THEN** the API refuses it as unauthorised and admits no reading

#### Scenario: A foreign origin is refused

- **WHEN** a write request arrives with an origin that is not in the allow-list
- **THEN** it is refused, and the state of the platform is unchanged

#### Scenario: Demonstration controls can be switched off at the route

- **WHEN** demonstration controls are configured off and a client calls a demonstration
  control route
- **THEN** the API refuses the call, and the refusal is a boundary the deployment runbook
  names as an envelope rather than authentication

### Requirement: The API streams events and replays what a reconnecting client missed

The API SHALL deliver events to a client as a server-sent stream, SHALL emit a heartbeat
every 5 s while the stream is open, SHALL hold the last 5,000 envelopes and SHALL serve the
missed envelopes in order when a client reconnects quoting the last identifier it received.
It SHALL also serve a complete current snapshot on request, for a client whose stream is
not flowing.

A pitch room is the worst network anyone will run this on, and a buffering proxy that drops
a stream must not leave an estate screen frozen on stale figures that read as nominal. A
replayable stream means a reconnect costs nothing; a snapshot means a client with no usable
stream can still be correct while it says what happened. This is also what keeps the 30 s
sensor to dashboard commitment from being spent on a poll interval.

#### Scenario: A reconnect loses nothing

- **WHEN** a client disconnects, events are emitted while it is away, and it reconnects
  quoting the last envelope identifier it received
- **THEN** it receives every envelope emitted in its absence, in the order they were
  emitted, before it receives new ones

#### Scenario: A quiet stream still proves it is alive

- **WHEN** no telemetry is emitted for longer than the heartbeat period
- **THEN** the client receives a heartbeat, so an idle stream and a dead stream are
  distinguishable

#### Scenario: A client with no stream can still be correct

- **WHEN** a client requests the snapshot instead of the stream
- **THEN** it receives the current rooms, conditions, alarms and open work orders, and the
  figures agree with what the stream would have delivered

### Requirement: Every emitted envelope carries the instant the API released it

The API SHALL stamp each envelope with the instant it was emitted, so that the delivery hop
to a rendered screen is measured rather than asserted. It SHALL NOT present any other hop
in the sensor to dashboard path as measured.

Definition of Done criterion 1 commits to 30 s from sensor to dashboard, and a platform
that prints that number without measuring anything is asking a buyer to take latency on
trust. Only one hop in this build genuinely exists to be measured, and marking it as the
only measured one is what keeps the rest of the figure an honest design budget.

#### Scenario: The hop is measured from the stamp

- **WHEN** an envelope arrives at a client and is painted
- **THEN** the elapsed time from the stamped emission instant to the paint is shown as a
  measured figure beside the 30 s commitment

#### Scenario: The unmeasured hops are marked as budget

- **WHEN** the delivery path is shown as a table of hops
- **THEN** only the API to paint hop is marked measured, and the radio, gateway and broker
  hops are marked as a design budget

### Requirement: LIVE advances at real time and offers no speed multiplier

The API SHALL advance at 1x real time in LIVE and SHALL NOT accept any instruction to run
faster. Where a client offers time controls, those controls SHALL be visible and disabled
with the reason stated.

A compressed clock that says it is compressed is defensible. A LIVE screen running many
times faster than the sensors it claims to read invites the one question this prototype
exists to survive, and a buyer who spots it stops believing the rest. LIVE looking calm is
the honest outcome, and hiding the time controls instead of disabling them would suggest
the two modes are different products.

#### Scenario: No route changes the rate

- **WHEN** the API's routes and configuration are enumerated
- **THEN** none of them sets a clock speed, and readings arrive at the per-type intervals
  declared in the taxonomy

#### Scenario: The time controls say why they are off

- **WHEN** a client is in LIVE
- **THEN** the time controls are on screen, disabled, and carry the reason in words

### Requirement: A restarted API rebuilds its ledgers by replaying recorded events

The API SHALL rebuild its active alarms and open work orders at start by replaying the
recorded event history, and SHALL NOT expose any operation that empties a ledger.

An estates manager is being asked to believe a container restart is not a data event. If a
deploy or a crash silently emptied the alarm ledger, every count on screen would be a
function of uptime rather than of the estate, and the overnight accrual this design exists
to support would be worthless. Replay on read is also what keeps both ledgers append-only,
which is what makes the separation between them checkable at the storage layer.

#### Scenario: A restart keeps the estate

- **WHEN** the API is stopped and restarted while alarms are active and work orders are
  open
- **THEN** the same active alarms and open work orders are present after the restart, with
  their recorded instants and statuses intact

#### Scenario: No ledger can be emptied

- **WHEN** the API's routes and the ledgers' operations are enumerated
- **THEN** none of them removes or resets recorded alarms or work orders in bulk

### Requirement: The API can silence one of its own devices, and records it as an operator action

Where the API's own gateway is the producer, the API SHALL provide a control that stops
that device reporting, SHALL record the action as an operator event, and SHALL leave the
resulting condition to be discovered by the staleness sweeper counting missed reports. The
control SHALL be absent when the producer is not the API's own gateway.

This is how criterion 3 is demonstrated in LIVE rather than only in the browser. A circuit
energy clamp reports every 60 s and is declared stale after 4 missed reports in the
taxonomy, so a silenced clamp reads STALE about five minutes later at real time with no
clock trick. It matters that the cessation is real and the alarm is discovered rather than
injected, because an injected alarm proves nothing about a dead battery. Offering the
control over a producer we do not own would be a claim to stop somebody else's sensor.

#### Scenario: A silenced device reaches STALE by counting

- **WHEN** a device fed by the API's own gateway is silenced and its expected reporting
  intervals pass
- **THEN** it is marked STALE once its declared number of consecutive reports has been
  missed, and the missed report count is shown with no reading beside it

#### Scenario: The control is not offered over a producer we do not own

- **WHEN** the API's producer is a broker subscription or the ingest route
- **THEN** the silence control is absent, and the reason is stated on the system health
  surface

#### Scenario: The action is on the record

- **WHEN** a device is silenced
- **THEN** an operator event records the device, the actor role and the instant, whether or
  not the resulting condition has been raised yet

### Requirement: The browser reads its configuration from the API at runtime, and no credential is in it

The API SHALL serve, on one read-only route, every setting a client needs to run, including
the deployed build reference, the producer in use and the history depth available. That
response SHALL NOT contain any credential, secret value or configuration key name that
identifies one.

One image has to serve a laptop and a shared host with only the environment differing, so
anything the browser needs at build time is a setting that requires a rebuild to change,
and anything baked into the bundle is public. Keeping credentials to the API container is
the difference between a demonstration and a broker password on a public web server.

#### Scenario: A client boots with no build-time configuration

- **WHEN** a client loads the built bundle in LIVE
- **THEN** it takes the build reference, the producer in use and the history depth from the
  API's configuration route, and nothing it needs was compiled into the bundle

#### Scenario: The configuration response carries no secret

- **WHEN** the configuration response is inspected with credentials set in the API's
  environment
- **THEN** no credential value and no key name identifying one appears in it, and none
  appears in the built bundle

### Requirement: The API carries no runtime dependency it does not need

The API SHALL run on the platform runtime alone for its default producer, with no installed
package required, and SHALL load a broker client only when a broker producer is configured.
It SHALL reach its history store over that store's own HTTP interface rather than through a
client library.

The one machine this must run on is a shared host nobody can debug quickly, and a package
that fails to build natively there fails on the morning of a deploy. Zero dependencies also
means there is nothing for a buyer's security team to audit in the component they are being
asked to host, which is the question that follows the demonstration rather than the one
asked during it.

#### Scenario: The default path installs nothing

- **WHEN** the API image is built and started with its default producer
- **THEN** it serves configuration, stream and snapshot with no installed package present

#### Scenario: The broker client is loaded only when it is used

- **WHEN** the API is started with a producer other than the broker
- **THEN** no broker client is loaded, and starting with the broker producer loads it at
  that point
