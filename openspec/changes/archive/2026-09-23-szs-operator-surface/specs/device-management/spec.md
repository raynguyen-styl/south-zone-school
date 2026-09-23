## ADDED Requirements

### Requirement: Every device has a detail that answers the next question

Every device, whatever its status, SHALL offer a detail carrying: its sensor type, what it
measures and its unit; the room and section it is in; its current reading or the explicit
absence of one; the threshold it is judged against with that threshold's authority and
published basis; its reporting interval; its missed-report count and the reports remaining
before it is declared silent; and the quality of its latest reading.

A row that states a reading and a severity word has answered *what is it doing*. Every
reader's next question is *and what is it supposed to be doing*, and today the only surface
that answers it is a table of every threshold in the product, on another tab, which the
reader then has to match to the device by eye. The limit belongs beside the reading it
judged.

Detail SHALL be available for a device whose status is NORMAL on the same terms as for one
that is not. A product where only the broken things can be examined is a product that cannot
be examined before it breaks, which is precisely the state an evaluator wants to inspect.

#### Scenario: A normal device opens its detail

- **WHEN** a device whose status is NORMAL is inspected
- **THEN** its detail opens carrying its limit, that limit's authority and its published
  basis

#### Scenario: A silent device's detail states absence rather than a value

- **WHEN** a device that has stopped reporting is inspected
- **THEN** its detail states STALE and its missed-report count, and carries no value, no
  unit and no band

#### Scenario: The limit shown is the one the device was judged against

- **WHEN** a device in a room kind whose threshold differs from the representative one is
  inspected
- **THEN** the limit shown is the one that room's rule used, not the representative figure

### Requirement: A trend card draws only from held history and states how deep that history is

A device's detail SHALL draw a trend of its readings from the history the platform actually
holds, and SHALL state alongside it how many reports that history contains and where it came
from. It SHALL NOT interpolate, extrapolate, smooth across a gap or draw a point the
platform does not hold. A gap caused by missed reports SHALL be drawn as a gap.

A trend line is the most persuasive object on a dashboard and the easiest to fabricate. A
smoothed curve drawn through two real points and eleven invented ones is indistinguishable
on screen from a month of telemetry, which is why the depth is stated beside it rather than
inferred from its width.

Drawing a gap as a gap is the same rule as never printing a zero for a silent sensor,
applied to the shape rather than to the number. A line that closes over an outage says the
platform was watching when it was not.

#### Scenario: A device with two reports draws two points

- **WHEN** a device has reported twice and is inspected
- **THEN** the trend draws two points and states that two reports are held

#### Scenario: The depth names its source

- **WHEN** the trend is drawn in either source
- **THEN** it states how many reports are held and whether that history is the reports held
  in this browser or the history the API returned

#### Scenario: An outage is a gap, not a line

- **WHEN** a device missed reports between two held readings
- **THEN** the trend shows a gap across the missed interval rather than a segment joining
  the two

### Requirement: A device's event log orders both ledgers together and never merges them

A device's detail SHALL show the alarms and the work orders that concern it in one
chronological list, each entry labelled with which ledger it belongs to, and SHALL NOT
assign a shared status value, a shared identifier scheme or a shared action to entries from
the two ledgers.

A reader asking what has happened to this device wants one timeline, because the events
happened in one order. That is the legitimate reason to interleave them, and it is also
exactly the pressure that produces a merged "events" ledger with a single status field —
which is working-agreement rule 4 broken in the place it is least likely to be noticed,
because the two entities finally look the same.

Ordering together and merging are different operations. One is a view; the other is a data
model.

#### Scenario: Both ledgers appear in one order

- **WHEN** a device has an alarm raised before a work order and another alarm after it
- **THEN** all three appear in that order in one list

#### Scenario: Each entry says which ledger it is from

- **WHEN** the log is rendered
- **THEN** every entry is labelled as an alarm or as a work order

#### Scenario: The two ledgers share no status value

- **WHEN** the status values used in the log are collected
- **THEN** no value appears in both the alarm set and the work-order set

#### Scenario: Acknowledging from the log moves nothing else

- **WHEN** an alarm is acknowledged from a device's event log
- **THEN** no work order in that log changes status, assignee or due time

### Requirement: The delivery figure is measured, and only the hop that was measured is marked measured

A device's detail SHALL state the delivery latency of its most recent report, SHALL mark as
**measured** only the hop the platform actually timed — the instant the host released the
envelope to the instant the store received it — and SHALL mark every other hop as a
**budget**. It SHALL NOT present a single figure that sums measured and budgeted hops.

Definition of Done criterion 1 is a number: sensor to dashboard in thirty seconds or less.
A prototype with no sensor cannot measure the first hops, and there are two honest things to
do about that. One is to show nothing, which forfeits the criterion. The other is to show
what was measured as measured and what was assumed as assumed, which is stronger than either
a missing figure or a confident total — because an evaluator who finds the distinction has
found a product that distinguishes rather than one that rounds.

A single summed figure is the dishonest third option. It reads as an end-to-end measurement
and is not one, and the label under it will not survive being screenshotted.

The measurement plumbing already exists: every envelope from both producers carries the
instant its host released it, and the store keeps the newest. Nothing showed it.

#### Scenario: The measured hop is stated as measured

- **WHEN** a device's detail is opened after it has reported
- **THEN** the host-to-store hop is stated with its figure and the word measured

#### Scenario: The unmeasured hops are stated as budget

- **WHEN** the delivery figure is shown
- **THEN** each hop the prototype cannot time is stated with its budget and the word budget

#### Scenario: The two are never summed into one figure

- **WHEN** the delivery figure is rendered
- **THEN** no single number is presented that adds a measured hop to a budgeted one

#### Scenario: The figure is not read from the wall clock

- **WHEN** the modules below `src/main.js` that compute the figure are searched
- **THEN** none of them reads the current time; the figure is derived from instants carried
  on the envelope

### Requirement: A device can be silenced only where the platform itself is the publisher

The detail of a device SHALL offer silencing it only where the platform is the publisher of
that device's readings, SHALL record the silencing as an operator action with the actor that
performed it, and SHALL NOT offer the control where the readings originate outside the
platform. The device SHALL then raise its no-report condition on the ordinary rule, counted
in missed reports.

Silencing is how the absence argument gets demonstrated against a device the reader is
already looking at, rather than through a control board tile pointed at a device chosen from
a list. It is an addition and not a move: the board keeps its silence scenario, because the
board's promise is that everything the platform can raise is one button away.

Offering it where the platform does not publish would be offering to stop somebody else's
sensor, which the platform cannot do and must not appear to.

#### Scenario: Silencing is offered where the platform publishes

- **WHEN** a device whose readings the platform produces is inspected
- **THEN** the detail offers silencing it

#### Scenario: Silencing is not offered where it is not the publisher

- **WHEN** a device whose readings originate outside the platform is inspected
- **THEN** no silencing control is offered

#### Scenario: A silenced device goes stale on the ordinary rule

- **WHEN** a device is silenced and its type's missed-report threshold is reached
- **THEN** it is declared STALE by the same rule any other silent device is, counted in
  missed reports

#### Scenario: The silencing is recorded as an operator action

- **WHEN** a device is silenced
- **THEN** the action is recorded with the actor that performed it

## MODIFIED Requirements

### Requirement: Every registered device at a school is one row in one list

The platform SHALL present, for the school in the current selection, one row per device in
that school's registry, grouped by sensor type with each group stating that type's glyph,
what it measures and how many devices it holds. Each row SHALL state where the device is,
its latest reading with its unit, the band that reading falls in, its state as a severity
word, the quality of that reading and its count of missed reports. No row SHALL state the
topic the device publishes on. The list SHALL be built from the school's registry and SHALL
NOT hold a device, a room or a school identifier written into a view module.

A buyer with an estate in their head is asking whether this platform knows their devices or
only draws a picture of a building. A room panel answers for one room at a time; a list of
every device is what turns the taxonomy from a claim on a slide into something an evaluator
can count. Building it from the registry is also what keeps Definition of Done criterion 2
true: a school that onboards as data appears here with no view edited.

Grouping by sensor type is what makes the list argue for the taxonomy rather than merely
satisfy it. One flat table of everything answers *how many devices*; twelve groups with their
counts answer *twelve types, and here is where each one goes*, which is the claim the buyer
came to check. The glyph comes from the taxonomy, so a thirteenth type cannot appear here
without appearing there.

The topic left the row because a column of topic strings across an entire estate is the
implementation printed as furniture. It remains, once, in a device's own detail, behind a
disclosure the integrator who asked for it will open.

#### Scenario: The row count equals the registry

- **WHEN** a school whose package registers a known number of devices is selected
- **THEN** the list holds exactly that many rows, with no device absent and none invented

#### Scenario: The list is grouped by sensor type with counts

- **WHEN** the list is rendered
- **THEN** each group is headed by a sensor type from the taxonomy, carrying its glyph, its
  measure and the count of devices in it, and the counts sum to the row count

#### Scenario: Every row carries the topic its device publishes on

- **WHEN** each device's integration disclosure is expanded from its detail
- **AND** the topic it states is compared against the topic the taxonomy builds for that
  device
- **THEN** they are identical, and every one of them is matched by the estate wildcard
  `styl/fm/+/#`
- **AND** no topic appears on the row itself

#### Scenario: No topic is printed in the list

- **WHEN** the list is rendered in full or filtered
- **THEN** no topic string appears in it

#### Scenario: A type with no device installed says so rather than showing a zero

- **WHEN** a sensor type the taxonomy declares has no device at the selected school
- **THEN** the group states that none is installed, rather than printing a count of zero

#### Scenario: No school, room or device identifier is written into the view

- **WHEN** the modules that render the list are searched for identifiers
- **THEN** none is found, and the build gate that forbids a school identifier outside the
  data layer passes
