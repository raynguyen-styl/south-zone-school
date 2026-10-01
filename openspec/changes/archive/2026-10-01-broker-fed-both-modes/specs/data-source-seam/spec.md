## ADDED Requirements

### Requirement: One platform module is hosted by the API for both data sources

The reading generator, the rule engine, the staleness sweeper, both ledgers and the device
registry SHALL live in one module that imports no view module, touches no document and reads no
clock, and the API SHALL host one instance of it per data source. Time SHALL enter it as an
argument on every call rather than being read inside it.

The question a technical evaluator asks — is the demonstration the same system as the delivered
one — now has a structural answer: it is the same process, the same module and the same store,
with a different broker in front of it. The purity gate keeps the module host-agnostic, which is
what lets a simulated day still run in-process in the gates.

#### Scenario: A view import or a clock read fails the build

- **WHEN** a module in the platform layer imports a view module, touches the document or reads
  the current time
- **THEN** the build fails and names the file and the reference

#### Scenario: One module owns the clock in the browser

- **WHEN** the browser modules are searched for a wall-clock read
- **THEN** only the entry module reads the URL, asks for the current time or holds a timer

### Requirement: A screen that opens between reports is sent what the API holds

When a screen opens a data source's stream and cannot resume one, the API SHALL first send it the
current picture: each installed device's last reading, each silent device's silence after it,
both ledgers and the last window's tick. The picture SHALL be written before the screen joins the
stream's clients, so no later event can be applied before an older one from the picture. A
replayed reading SHALL carry no release stamp, so no delivery figure is computed for it. A screen
resuming a stream whose gap the API still holds SHALL be sent that gap and not the picture.

The page no longer generates its own readings, so without this a screen opened in Live read "no
report yet" on every device for up to a whole reporting interval while the API held every one of
them.

#### Scenario: A screen opened between reports draws every device

- **WHEN** a screen opens a source whose devices have reported, one of them since silenced
- **THEN** it holds every device that has reported, the silent one with its missed reports, and
  both ledgers, before the next report arrives

#### Scenario: A replayed reading is not timed as a delivery

- **WHEN** a device's detail is opened on a screen that received its reading in the picture
- **THEN** the delivery block says the report was released before the screen opened and states
  no figure

#### Scenario: A removed device is not replayed

- **WHEN** a device is removed after it reported and a screen then opens the source
- **THEN** the picture does not carry that device

#### Scenario: A screen from before a restart gets the picture

- **WHEN** a screen resumes with an event id this API process never issued
- **THEN** it is sent the picture rather than nothing

## MODIFIED Requirements

### Requirement: Changing mode swaps the transport and nothing above it

Both data sources SHALL be served through one transport interface, constructed with the source,
and changing mode SHALL stop one transport, start one for the other source and remount the
current section without recreating the store or the views. No module above the transport SHALL
branch on which source is shown.

The claim being made on stage is that these are one system with two event sources. If the screens
are written twice, once per mode, then the mode that was rehearsed is not the mode that is
demonstrated, and every per-mode branch is a defect that only one audience ever sees.

#### Scenario: A mode change keeps the screen it was on

- **WHEN** the mode is changed from Demo to Live and back while a section is open
- **THEN** the same section is on screen afterwards with the same selection, and each source's
  ledgers are as the API holds them

#### Scenario: No view names a mode

- **WHEN** the modules outside the transport layer and the data layer are searched for either
  mode name
- **THEN** none of them contains one

#### Scenario: One interface answers for both hosts

- **WHEN** the operations a view may call on the transport are enumerated
- **THEN** one transport implements them for both sources, and no view calls anything outside it

## REMOVED Requirements

### Requirement: One platform module is hosted by the browser in demonstration mode and by the API in live mode

**Reason**: Ray's direction of 30 September 2026 — both modes go through the API and the store;
the browser no longer hosts the platform. Replaced by *One platform module is hosted by the API
for both data sources*.

**Migration**: `src/app/transport/demoTransport.js` is removed; the page reads both sources
through the API transport with a `source`.

### Requirement: The demonstration runs with no server, no database and no network

**Reason**: Ray's direction of 30 September 2026: both modes hook to the database, and only the
event source differs. The risk this requirement guarded against — a pitch that depends on a
container starting — is accepted; the API still starts and states it when the store is down.

**Migration**: the demonstration is run with `docker compose up` against the shared ClickHouse
and Mosquitto; `verify:served` and the smoke walk run against that stack.
