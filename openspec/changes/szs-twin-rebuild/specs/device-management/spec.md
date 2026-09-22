## ADDED Requirements

### Requirement: Every registered device at a school is one row in one list

The platform SHALL present, for the school in the current selection, one row per device in
that school's registry, and each row SHALL state where the device is, its domain, its
latest reading with its unit, the band that reading falls in, its state as a severity word,
the quality of that reading, its count of missed reports and its contract topic. The list
SHALL be built from the school's registry and SHALL NOT hold a device, a room or a school
identifier written into a view module.

A buyer with an estate in their head is asking whether this platform knows their devices or
only draws a picture of a building. A room panel answers for one room at a time; a list of
every device, carrying the topic each one publishes on, is what turns the taxonomy from a
claim on a slide into something an evaluator can count. Building it from the registry is
also what keeps Definition of Done criterion 2 true: a school that onboards as data appears
here with no view edited.

#### Scenario: The row count equals the registry

- **WHEN** a school whose package registers a known number of devices is selected
- **THEN** the list holds exactly that many rows, with no device absent and none invented

#### Scenario: Every row carries the topic its device publishes on

- **WHEN** the list is rendered
- **AND** each row's topic is compared against the topic the taxonomy builds for that device
- **THEN** they are identical, and every one of them is matched by the estate wildcard
  `styl/fm/+/#`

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

### Requirement: A trend card draws only from held history and states how deep that history is

A trend for a device SHALL be drawn from the history the platform holds for that device,
SHALL state in words the depth of the window it drew from, and SHALL NOT draw a continuous
line across a period in which that device reported nothing.

A chart that interpolates across silence is the same defect as a table showing a last known
value: it turns a dead battery into a smooth line. Stating the depth in words is what stops
a fourteen-point browser window and a database-backed year being read as the same claim, and
the buyer is entitled to know which of the two they are looking at before they draw a
conclusion from the shape.

#### Scenario: Each card names its own depth

- **WHEN** the trend view is opened
- **THEN** each card states, in words, the depth of history it was drawn from

#### Scenario: A gap in reporting is drawn as a gap

- **WHEN** a device reported nothing for part of the window being charted
- **THEN** the trace is broken over that period and the break is labelled with the
  missed-report count, and no value is drawn across it

#### Scenario: A device with no history yet says so

- **WHEN** a device has produced no report since the platform started
- **THEN** its card states that no report has landed yet, and draws no line and no zero

### Requirement: The event log orders both ledgers together and never merges them

The event log SHALL present alarm entries and work-order entries in one ordered log in which
every entry names the ledger it came from, SHALL offer a narrowing to alarms alone and a
narrowing to work orders alone, and SHALL NOT show a measurement, a threshold or a severity
on a work-order entry, nor a trade, a parts list or an assignee on an alarm entry.

An alarm is a threshold crossing owned by the rule engine; a work order is an assignable
human task owned by dispatch. Conflating them fails Definition of Done criterion 4, and it
is the first thing a technical evaluator checks. Ordering them on one timeline is
nonetheless what shows a single root cause producing two records at once, which is the
reason for having the log at all; naming the ledger on every entry is what keeps that
adjacency from reading as one entity.

#### Scenario: One root cause reads as two aligned entries

- **WHEN** a condition raises an alarm and dispatch raises a work order for the same room
- **THEN** both appear as separate entries, each naming its ledger, aligned on the domain
  timeline

#### Scenario: Each narrowing shows one ledger only

- **WHEN** the log is narrowed to alarms
- **THEN** no work order is listed
- **AND** when it is narrowed to work orders, no alarm is listed

#### Scenario: A work-order entry carries no measurement

- **WHEN** a work-order entry is inspected
- **THEN** it carries a trade, an assignee and a status, and carries no severity, no
  threshold and no measured value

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

### Requirement: The delivery figure is measured, and only the hop that was measured is marked measured

The System view SHALL display an observed delivery time as a number, against the commitment
of 30 seconds from sensor to dashboard stated in the Build Brief's definition of done, and
SHALL present the hop table with exactly one hop marked as measured and every other hop
labelled as a design budget.

Delivery latency is the one figure in the definition of done a buyer can hold a delivery team
to, so an unmeasured claim here is the overstatement that would put every other number on
screen in doubt. No sensor is installed, so the radio, gateway and broker hops are a budget
and nothing else; marking them as measured would be a fabricated measurement rather than a
labelled simulation.

#### Scenario: A numeric delivery figure is present

- **WHEN** the System view is rendered in either mode
- **THEN** a numeric observed delivery figure is shown beside the 30 second commitment

#### Scenario: Exactly one hop claims to be measured

- **WHEN** the hop table is read
- **THEN** one row is marked as measured and every remaining row is labelled as a design
  budget

#### Scenario: The figure is observed rather than authored

- **WHEN** the delivery figure is traced back to its source
- **THEN** it comes from an observation taken at run time, and no delivery figure is written
  as a literal in a view module

### Requirement: A device can be silenced only where the platform itself is the publisher

The System view SHALL offer a control that stops publication of one device from the
platform's own gateway, SHALL NOT offer that control when readings arrive from a publisher
the platform does not own, and SHALL record an operator event when the control is used. The
resulting stale condition SHALL be reached by the rule engine counting missed reports, and
the control SHALL NOT write an alarm of its own.

This is how a silent sensor is demonstrated on a system running at real time rather than only
under a fast clock, which is Definition of Done criterion 3 proved rather than asserted. An
injected alarm would prove nothing, because the question in the room is whether the platform
notices silence by itself. Offering the control against a publisher we do not own would claim
a reach over someone else's estate that we do not have.

#### Scenario: A silenced device reaches STALE by counting

- **WHEN** a device whose sensor type reports on a one minute interval and tolerates four
  missed reports is silenced through the control
- **THEN** its row reaches STALE after four missed reports, with the count shown and no
  value
- **AND** no alarm was written by the control itself

#### Scenario: The control is absent for a publisher the platform does not own

- **WHEN** readings arrive from a publisher outside the platform
- **THEN** the control is not offered, and the reason is stated on screen

#### Scenario: Using the control is recorded

- **WHEN** the control is used against a device
- **THEN** an operator event naming that device appears in the event log
