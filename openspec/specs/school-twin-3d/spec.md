# school-twin-3d Specification

## Purpose
One school massed from its own real footprint, drilled from section to floor to room to
device. The building is real and attributed; everything inside it is generated and says
so.

## Requirements

### Requirement: The room panel keeps alarms and work orders in two lists with two actions

The room panel SHALL present active alarms and open work orders as two separate lists with
two separate actions, and neither list SHALL be able to display an entry belonging to the
other.

This is Definition of Done criterion 4 at the one place both entities appear side by side,
and it is the first thing a technical evaluator will test. A panel that lets a closed job
take a red room back to normal has told the buyer that the platform cannot tell a
threshold crossing from a task, which is the claim the whole dispatch story rests on.

#### Scenario: Closing a job leaves the room red

- **WHEN** the newest work order at the selected room is closed while its condition is
  still reported
- **THEN** the alarm list is unchanged and the room keeps its critical colour and its word

#### Scenario: Acknowledging an alarm leaves the job list alone

- **WHEN** an alarm in the panel is acknowledged
- **THEN** the work order list and its count are unchanged

#### Scenario: Neither list can hold the other's entity

- **WHEN** the entries rendered in each list are enumerated
- **THEN** every entry in the alarm list is an alarm and every entry in the work order
  list is a work order, and no figure in the panel sums the two

### Requirement: A washroom's panel states every cubicle's state and every dispenser's level as reported

The washroom cluster SHALL show one entry per registered cubicle carrying its reported
state as a word and one entry per registered dispenser carrying its reported level, and
SHALL show a cubicle or a dispenser that has not reported as having no report rather than
inventing a state or a level for it.

This is the brief's first named story and the one an estates manager can act on the same
morning, so it is the panel most likely to be inspected closely. A cubicle shown as vacant
because nothing was heard from it is the washroom version of a silent sensor read as a
zero.

#### Scenario: Every cubicle carries one of the declared words

- **WHEN** the washroom cluster is on screen
- **THEN** each cubicle shows VACANT, ENGAGED, OUT OF SERVICE or NO REPORT, and no other
  state appears

#### Scenario: A dispenser that has gone quiet shows no percentage

- **WHEN** a consumable device in the block has stopped reporting
- **THEN** its entry shows NO REPORT with the count of missed reports and no level figure

#### Scenario: Nothing beyond the registry is drawn

- **WHEN** the cluster is compared with the devices registered for that block
- **THEN** the number of cubicles and dispensers shown equals the number registered, and
  every state and level shown came from a reported payload

### Requirement: The twin offers three named lenses, each band labelled with its word

The twin SHALL offer Severity, Energy and Occupancy as named lenses over the same scene,
SHALL name the active lens on screen, and SHALL label every band of the active lens with a
word as well as a colour.

The brief asks that an over-timetabled, stuffy room stand out without a click. That only
happens if occupancy is a lens the presenter can name and point at rather than a hidden
key, and a band with no word is a band the room has to be told how to read.

#### Scenario: The lens is named and its bands are worded

- **WHEN** a lens is active
- **THEN** its name is on screen and each band in its legend carries a word beside its
  colour

#### Scenario: Occupancy reads against the timetable

- **WHEN** the Occupancy lens is active
- **THEN** each room states its booking state against its headcount, with its carbon
  dioxide reading on the label

#### Scenario: Changing lens keeps the place

- **WHEN** the lens is changed
- **THEN** the selected block, floor and room are unchanged, the room panel stays open on
  the same room, and the alert band is unchanged

### Requirement: The Energy lens borrows no severity colour and never shows an absent reading as the bottom of its scale

The Energy lens SHALL render its bands from a palette that uses no status colour, and
SHALL hatch a room whose circuit reading is missing or silent rather than placing it at
either end of the energy scale.

An energy figure painted in the colour that means critical teaches the room that green is
safe and red is dangerous when they mean low load and high load, and the two meanings then
contaminate each other on every later screen. A room with no circuit sensor placed at the
bottom of the scale reads as the most efficient room in the school, which is the energy
version of a silent sensor read as a zero.

#### Scenario: No status colour is used

- **WHEN** the Energy lens is active and the computed style of every coloured element in
  the scene is inspected
- **THEN** none of them resolves to a status colour token

#### Scenario: A room with no circuit reading is hatched

- **WHEN** the Energy lens is active and a room has no circuit device, or its circuit
  device has stopped reporting
- **THEN** the room is hatched and labelled as having no reading, and is not drawn at the
  low end of the scale

### Requirement: The alert band stays fixed in the frame at every altitude

The twin SHALL keep the alert band as a strip fixed under the navigation, listing every
open condition at the school in ranked order, and SHALL keep it in the frame whatever
altitude, lens or panel is on screen.

The brief asks only that the band be fixed in the frame whatever else is shown, and the
reason is that the presenter must never leave the room they are discussing in order to
find out what else is wrong. A band that a panel can cover is a band that will be covered
at the moment somebody asks.

#### Scenario: The band survives a drill

- **WHEN** the selection moves from the school to a block, then a floor, then a room
- **THEN** the band remains on screen listing the same open conditions in the same order

#### Scenario: A panel does not displace the band

- **WHEN** the room panel and a side drawer are both open
- **THEN** the band is still fully visible and nothing overlaps it

### Requirement: Replay colours the twin from the readings held for the instant being replayed

While replaying, the twin SHALL colour rooms from the readings recorded for the replayed
instant judged against their thresholds, and SHALL NOT colour them from the current state
of the alarm ledger.

An alarm acknowledged this morning, or cleared an hour ago, would otherwise rewrite what
the past looked like, and a replay that changes when somebody presses acknowledge is a
replay nobody can offer as evidence. The brief asks for the day to be scrubbed precisely
so that a question from an estates director can be answered live.

#### Scenario: The past does not move when the present does

- **WHEN** an alarm is acknowledged or clears and the same past instant is replayed again
- **THEN** the rooms are coloured exactly as they were on the first replay of that instant

#### Scenario: A reading past its limit is coloured before any alarm exists

- **WHEN** an instant is replayed at which a reading was past its threshold but its
  sustain period had not yet elapsed
- **THEN** the room is coloured from that reading against its threshold, and no alarm is
  shown for it
