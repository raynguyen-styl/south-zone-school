# device-management Specification

## Purpose
What is installed, what each device is judged against, where that limit came from, and
whether the platform is still hearing from it. The screen a technical evaluator opens once
they believe the map.

## Requirements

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

### Requirement: Selecting a device row and selecting a room in the twin are one selection

Activating a row SHALL frame and open the room that holds that device in the school twin,
and selecting a room in the twin SHALL bring that room's rows into view in the list and mark
them as selected. The list and the twin SHALL read one selection and SHALL NOT each hold one
of their own.

Two surfaces holding two selections is two answers to "what am I looking at", and the
disagreement appears on screen in front of the buyer at the moment they click between them.
It is also the whole argument for a device list living inside a twin rather than beside one:
a table that cannot point at the building is a spreadsheet.

#### Scenario: A row opens its room in the twin

- **WHEN** a device row is activated
- **THEN** the twin frames that device's room and opens its panel, with that device listed
  in it

#### Scenario: A room in the twin highlights its rows

- **WHEN** a room is selected in the twin
- **THEN** the list scrolls to that room's rows and marks them as selected

#### Scenario: The selection survives moving between sections

- **WHEN** a room is selected and the view is changed from the twin to the device list and
  back
- **THEN** the same room is still selected in both

### Requirement: A device that has stopped reporting states STALE and its missed-report count, never a value

A row for a device that has missed at least the number of consecutive reports its sensor
type tolerates SHALL state the word STALE and the number of missed reports, and SHALL NOT
display a reading value, a bar, a sparkline point, an elapsed duration or a timestamp for
that device. No row in the list SHALL state an elapsed duration or a wall-clock time.

Rendering absence as nominal discredits the whole platform, which is why Definition of Done
criterion 3 names it, and a table is where it is easiest to do by accident: the last known
value sitting quietly in a cell reads as current. Counting missed reports rather than
elapsed milliseconds is what keeps the judgement defensible when the clock is driven faster
than real time, when a container was paused, or when the hosting process was restarted.

#### Scenario: A silent device shows the word and the count and no digits

- **WHEN** a device has missed its type's tolerated number of consecutive reports
- **THEN** its row reads STALE with the number of missed reports
- **AND** its reading cell holds no value

#### Scenario: No row anywhere states a duration or a timestamp

- **WHEN** every cell of every row is inspected
- **THEN** none of them states an elapsed duration or a wall-clock time

#### Scenario: A device that resumes reporting loses its stale state

- **WHEN** a silent device publishes a report again
- **THEN** its missed-report count returns to nothing, its band and value are shown again,
  and the word STALE is gone

### Requirement: The list narrows to what needs attention without printing a zero

The list SHALL be narrowable by domain, by devices in a warning or alarm band and by devices
that have stopped reporting, SHALL state how many rows the current narrowing shows, and when
a narrowing matches nothing SHALL say what that means in words rather than displaying a zero
or an empty grid.

The estates manager's question is never "show me everything", it is "show me what is wrong
in the washrooms". A zero in an empty table is ambiguous between nothing is wrong, nothing
is instrumented and nothing loaded, and only one of those three is good news; saying which
one is meant is the difference between a screen that reassures and a screen that is ignored.

#### Scenario: Nothing silent is stated as a sentence

- **WHEN** the list is narrowed to devices that have stopped reporting and every device is
  reporting
- **THEN** the list states in words that every device at this campus is reporting, and shows
  no zero

#### Scenario: A domain narrowing shows only that domain's types

- **WHEN** the list is narrowed to one of the eight domains in the taxonomy
- **THEN** every remaining row belongs to a sensor type classified in that domain, and the
  row count is stated

### Requirement: Every threshold is shown read-only with its authority and its published basis

The thresholds view SHALL present each threshold with its warning level, its alarm level,
its clear band, its authority classification and the sentence giving its basis, SHALL express
a sustain requirement as a number of reports and a staleness tolerance as a number of missed
reports, and SHALL NOT offer any control that edits a threshold. It SHALL state on screen why
the figures are not editable, and SHALL take every figure from the published threshold data
rather than from a figure typed into the view.

"Where does that number come from?" is the question that decides whether the rest of the
screen is believed. A statutory exposure limit such as the long-term and short-term ammonia
levels is not the operator's to move, and an editable field that changes nothing downstream
is worse than no field at all, because the buyer will discover it is theatre after they have
trusted it. Naming the authority on each row is what lets a reader tell a law from a standard
from a rule we chose.

#### Scenario: No figure is retyped

- **WHEN** every figure in the thresholds view is compared against the published threshold
  data
- **THEN** each one matches, and no threshold figure appears as a literal in a view module

#### Scenario: A statutory row names its authority and its basis

- **WHEN** a row whose authority is statutory is read
- **THEN** it states that authority and the sentence that gives the published basis of its
  figures

#### Scenario: Nothing on the screen edits a threshold

- **WHEN** the controls on the thresholds view are enumerated
- **THEN** none of them changes a threshold value
- **AND** the screen states why the figures are read-only

### Requirement: The System view states the monitoring platform's own health in words

The System view SHALL state, as text rather than by indicator colour alone, the mode the
platform is running in, the source line as the transport describes it, the state of the event
stream with the number of heartbeats missed, where the rule engine is running, and how deep
the retained history is. It SHALL show the count of active alarms and the count of open work
orders as two separately labelled figures and SHALL NOT display their sum.

A buyer is being asked to trust a monitoring platform, and a monitoring platform that cannot
report its own condition is asking for trust it has not earned. Stating the depth of history
in words is also what stops an in-memory window being read as a database. A single combined
figure would conflate an alarm with a work order in precisely the place a reader would take
the number as authoritative, which is Definition of Done criterion 4 lost on the one screen
that claims to be the system's own account of itself.

#### Scenario: A lost stream is stated, not implied

- **WHEN** the event stream has missed enough heartbeats to be considered lost
- **THEN** the view states that the stream is disconnected and the number of heartbeats
  missed, and no figure on screen is presented as current

#### Scenario: The two counts are never summed

- **WHEN** the active alarms and the open work orders are displayed
- **THEN** they appear as two separately labelled figures, and no figure on the view equals
  their sum

#### Scenario: History held in memory says so

- **WHEN** the platform is running with no history database configured
- **THEN** the view states the depth as the number of reports held in memory rather than
  naming a database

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

### Requirement: The installed list follows a school scope

The Devices working area SHALL offer a control that scopes it to all onboarded schools or to
one of them, SHALL read and write that scope through the one selection the address carries
so that the school open on the Dashboard is the school the list shows, SHALL apply the scope
to the installed list, its type groupings and its counts, and SHALL state the scope in the
list's heading. The control SHALL offer only schools that are onboarded and SHALL name them
from the roster, never from a literal.

Two schools' devices interleaved in one table read as one school's, and a reader who wanted
the other one had to scroll for it. A scope shared through the selection means one question
— *which school am I looking at* — has one answer across the product.

#### Scenario: Scoping to one school

- **WHEN** one onboarded school is chosen in the scope control
- **THEN** every row in the installed list belongs to that school, the type groupings count
  only its devices, and the heading names the school

#### Scenario: All schools

- **WHEN** the scope is set to all schools
- **THEN** every onboarded school's devices are listed and the heading states how many
  schools

#### Scenario: The scope is the selection

- **WHEN** a school is open on the Dashboard and the reader moves to Devices
- **THEN** the list is scoped to that school without any further choice

#### Scenario: No school is named in the view

- **WHEN** the Devices module is searched for a school identifier or name
- **THEN** none is found, and every name offered came from the roster
