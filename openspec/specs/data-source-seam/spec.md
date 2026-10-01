# data-source-seam Specification

## Purpose
The rule that makes Demo and Live one system rather than two products that agree. Exactly
one consumer of events and exactly two producers behind one interface, with the platform
module hosted by the browser in one mode and by the API container in the other — the same
file, checked by a build gate.

## Requirements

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

### Requirement: A reading is classified once, by the platform, and never again by a view

The platform SHALL be the only place a reading is compared with a threshold, and a severity
SHALL reach a view only on an envelope the platform emitted. The store SHALL project
envelopes and SHALL NOT derive a severity, a band or an ordering of its own.

Two classifiers eventually disagree, and the disagreement arrives as a room shown as normal
in the twin and as a warning in the table beside it, in front of the buyer. It would also
break the seam itself: a view that can classify is a second rule engine running in the
browser, in live mode, beside the one in the API.

#### Scenario: Every surface states one severity

- **WHEN** a room holds a reading outside its threshold
- **THEN** the twin, the sensors table and the estate all state the same severity word, taken
  from the same emitted envelope

#### Scenario: The store cannot classify

- **WHEN** the store's operations are enumerated
- **THEN** none of them compares a reading with a threshold

#### Scenario: A reading with no condition carries no severity

- **WHEN** a reading arrives and the platform reports no condition for it
- **THEN** no surface shows a severity for that reading

### Requirement: Staleness is counted in missed reports and never divided out of elapsed time

The platform SHALL hold a next expected report instant for each device, advance it by one
expected interval per sweep, and increment that device's missed report count when nothing
arrived in the window it just closed. No module in either host SHALL derive a missed report
count by dividing an elapsed duration by an interval.

This is Definition of Done criterion 3 made arithmetically defensible. At one times real time
the two arithmetics agree; under a skewed clock, a paused container or a restarted API they
do not, and only the boundary count can be explained out loud to somebody who asks why the
number is what it is.

#### Scenario: A silenced clamp reaches stale by counting

- **WHEN** a device whose type declares a 60 000 ms expected interval and 4 missed reports
  before stale stops reporting
- **THEN** it reads STALE once 4 reports have been missed, which is about five minutes at one
  times real time
- **AND** its row shows the word and the missed report count and no value

#### Scenario: Elapsed-time arithmetic fails the build

- **WHEN** any module divides an elapsed duration by an interval to produce a missed report
  count
- **THEN** the build fails and names the module

#### Scenario: A pause does not inflate the count

- **WHEN** a host is paused and resumed
- **THEN** each device's missed report count has advanced by the boundaries the sweeper
  actually swept, and not by the length of the pause

### Requirement: Live mode runs at one times real time and offers no speed control

Live mode SHALL emit readings for each sensor type at the interval that type declares, and
SHALL NOT offer a speed multiplier. The time controls SHALL stay visible in live mode and be
disabled with the reason stated on screen.

A live screen that runs many times faster than the sensors it claims to read invites exactly
the question this prototype exists to survive, and it cannot be answered honestly. The
controls stay visible rather than disappearing because the claim is that both modes are one
system, and a control that vanishes contradicts that as loudly as a wrong number would.

#### Scenario: The time controls are present and refused

- **WHEN** the control surface is rendered in live mode
- **THEN** each time control is present and disabled, and the reason is readable without
  interaction

#### Scenario: Readings arrive at the declared cadence

- **WHEN** readings from one sensor type are observed in live mode over several intervals
- **THEN** they arrive at the interval that type declares and at no multiple of it

### Requirement: Every envelope on the internal bus carries the contract topic it would be published on

Every telemetry, occupancy, consumable, asset, alarm and work order envelope SHALL carry a
topic built by the taxonomy's own builders, matching one of the six published patterns and
matching the portfolio wildcard, in both hosts, whether or not a broker is present. The build
SHALL fail on a generated topic that does not match.

The ordering, school and building before sensor type, is the commercial argument: a portfolio
consumes the whole cluster through one wildcard subscription instead of one integration per
campus. If the contract exists only at the edge where a broker might one day be attached,
then what has been demonstrated is a naming convention, and the ordering can be broken by
anyone who finds it inconvenient before the broker arrives.

#### Scenario: Every envelope in a simulated day is on contract

- **WHEN** a simulated day is run in either host
- **THEN** every envelope carries a topic, and every one of them parses and matches the
  portfolio wildcard

#### Scenario: An off-contract topic fails the build

- **WHEN** a topic is generated that does not match one of the six published patterns
- **THEN** the build fails and names the topic

#### Scenario: Alarms and work orders travel on separate topics

- **WHEN** an alarm envelope and a work order envelope are emitted for the same school
- **THEN** each carries its own contract topic and neither is published on the other's

### Requirement: A stream that has stopped says so rather than leaving the last values on screen

In live mode the transport SHALL count heartbeats on a five second heartbeat, SHALL state a
disconnected condition in words once three heartbeats have been missed, and SHALL NOT go on
presenting the last received values as current. Where no event has arrived for forty-five
seconds the transport SHALL fall back to polling and SHALL state that it has.

The worst failure this system can have is one that looks like calm. Rule 4 says a silent
sensor is never a zero, and the same argument applies to the feed itself: a frozen screen of
nominal readings is a misrepresentation, and a buyer who later learns the stream had been
dead for a minute stops believing every other figure on the screen.

#### Scenario: A dead API is visible, not silent

- **WHEN** the API host stops while live mode is on screen
- **THEN** the word DISCONNECTED appears with the count of missed heartbeats within the
  heartbeat budget
- **AND** no reading is left on screen presented as current

#### Scenario: A short interruption loses nothing

- **WHEN** the stream reconnects after a brief interruption
- **THEN** the transport resumes from the last envelope it received and the envelopes issued
  during the interruption are delivered

#### Scenario: A buffering proxy leaves a working screen

- **WHEN** forty-five seconds pass with no event arriving
- **THEN** the transport polls for a snapshot and the system surface states that the stream is
  buffered and it is polling

### Requirement: A command is answered by whichever host owns the ledgers

An operator command SHALL be sent through the transport and applied by the host running the
platform, and the view that issued it SHALL change nothing until the resulting envelope
arrives. No view, control board or table SHALL write to a ledger.

In live mode the API owns both ledgers, and a view that mutates optimistically gives two open
tabs two different estates, of which the one on the projector is as likely to be the wrong
one. It is also what keeps every operator surface incapable of inventing state the rule
engine never produced, which is the property that makes an injected condition distinguishable
from an emergent one.

#### Scenario: Two tabs stay one estate

- **WHEN** two browsers are connected in live mode and one of them raises a work order
- **THEN** exactly one work order exists, and both show it with the same identifier

#### Scenario: A command with no answer changes nothing

- **WHEN** a view issues a command and no envelope comes back
- **THEN** nothing on screen changes state

#### Scenario: No surface reaches a ledger

- **WHEN** the view and control-board modules are enumerated
- **THEN** none of them imports a ledger or writes to one

### Requirement: A change to a school's structure reaches every connected screen

When the host that owns the platform changes a school's structure — onboarding it, or adding,
editing or removing one of its devices — the client that sent the command SHALL describe the
updated structure from the command's answer, and in Live the API SHALL announce the change on the
platform's own channel, `styl/fm/$sys/registry`, naming the school, so that every connected client
fetches and describes that school. The store SHALL forget held readings and history for any device
of that school that the updated structure no longer carries.

A second screen that went on drawing a device someone had removed would be showing a sensor that
no longer exists as if it were reporting nothing — the silent-sensor failure arrived at from the
other side. Announcing on the platform channel keeps the seam one-way and the envelope contract
unchanged.

#### Scenario: The sending screen redraws at once

- **WHEN** a device is added from one screen
- **THEN** that screen draws it in the same moment the command is answered, in either mode

#### Scenario: A second live screen redraws too

- **WHEN** a device is removed from one screen in Live while a second screen has the same school
  open
- **THEN** the second screen stops drawing the device after the announcement arrives

#### Scenario: A removed device leaves nothing behind in the store

- **WHEN** a school's updated structure no longer carries a device
- **THEN** no reading or history for that device's topic is held, counted or charted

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
