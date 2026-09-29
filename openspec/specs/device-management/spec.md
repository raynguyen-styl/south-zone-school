# device-management Specification

## Purpose
What is installed, what each device is judged against, where that limit came from, and
whether the platform is still hearing from it. The screen a technical evaluator opens once
they believe the map.

## Requirements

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

Each sensor type's detail SHALL present every threshold the type is judged against with its
warning level, its alarm level, its clear band, its authority classification and the sentence
giving its basis, SHALL express a staleness tolerance as a number of missed reports, and SHALL
NOT offer any control that edits a threshold. It SHALL state why the figures are not editable,
and SHALL take every figure from the published threshold data rather than from a figure typed
into the view. A discrete type SHALL state its declared states and that its severity comes
from the threshold table.

"Where does that number come from?" is the question that decides whether the rest of the
screen is believed. A statutory exposure limit such as the long-term and short-term ammonia
levels is not the operator's to move, and an editable field that changes nothing downstream
is worse than no field at all. Naming the authority on each row is what lets a reader tell a
law from a standard from a rule we chose.

#### Scenario: No figure is retyped

- **WHEN** every figure in a type's detail is compared against the published threshold data
- **THEN** each one matches, and no threshold figure appears as a literal in a view module

#### Scenario: A statutory row names its authority and its basis

- **WHEN** a limit whose authority is statutory is read in a type's detail
- **THEN** it states that authority and the sentence that gives the published basis of its
  figures

#### Scenario: Nothing on the screen edits a threshold

- **WHEN** the controls on a type's detail are enumerated
- **THEN** none of them changes a threshold value
- **AND** the detail states why the figures are read-only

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

The Installed panel SHALL offer, beside the list it narrows, a control that scopes it to all
onboarded schools or to one of them, SHALL read and write that scope through the one
selection the address carries so that the school open on the Dashboard is the school the list
shows, SHALL apply the scope to the list, its type groupings and its counts, and SHALL state
the scope in the list's heading. The control SHALL appear on the Installed panel only, SHALL
offer only schools that are onboarded and SHALL name them from the roster, never from a
literal.

Two schools' devices interleaved in one table read as one school's. A scope control above a
panel it does nothing to reads as a filter that is broken, which is why it sits with the list.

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

#### Scenario: The scope is offered on the installed list only

- **WHEN** the type catalogue is open
- **THEN** no school scope control is on screen, and the catalogue counts every onboarded
  school

### Requirement: Every registered device is one row in one list, grouped under its type's mark

The Installed panel SHALL present one row per device in the scoped schools' registries,
grouped by sensor type in the taxonomy's order, with each group headed by that type's mark —
the icon the room plan draws for it, in a ring coloured by the worst status among the group's
devices, with the room plan's count badges — its name, what it measures and how many devices
it holds. Each row SHALL state where the device is, its latest reading with its unit, its
state as a severity word and its reporting state. No row SHALL state a topic. The list SHALL
be built from the registries and SHALL NOT hold a device, a room or a school identifier
written into a view module.

A buyer with an estate in their head is asking whether this platform knows their devices or
only draws a picture of a building. Twelve groups with their counts answer *twelve types, and
here is where each one goes*. Heading each group with the mark the room plan uses means a
reader who has seen a device in a room recognises its group here without reading.

#### Scenario: The row count equals the registry

- **WHEN** a school whose package registers a known number of devices is in scope
- **THEN** the list holds exactly that many rows, with no device absent and none invented

#### Scenario: Each group carries the room plan's mark

- **WHEN** the list is rendered
- **THEN** each group is headed by its type's icon in a status ring with the count badges, the
  same icon the room plan draws for a device of that type, and the group counts sum to the
  row count

#### Scenario: No topic is printed in the list

- **WHEN** the list is rendered in full or filtered
- **THEN** no topic string appears in it

#### Scenario: A type with no device installed says so rather than showing a zero

- **WHEN** a sensor type the taxonomy declares has no device in scope
- **THEN** the group states that none is installed, rather than printing a count of zero

### Requirement: Sensor types and their limits are one catalogue, and a type opens its detail

The Devices working area SHALL offer the sensor types as one catalogue — every type the
taxonomy declares, grouped by its domain, each carrying its mark, its name, what it measures
and how many are installed across the onboarded schools — and activating a type SHALL open
its detail beside the catalogue without leaving it: what it measures, its unit or its declared
states, how often it reports, after how many missed reports it is declared silent, the room
kinds it is installed in, the decision it enables, its privacy basis where it has one, how
many are installed and in what state, and every limit it is judged against. The type whose
detail is open SHALL be carried in the address. There SHALL be no separate thresholds panel.

Ray's direction of 25 September 2026: two tables about the same twelve things made a reader
look a type up twice. One catalogue with a detail answers *what is this sensor, where does it
go, and what is it judged against* in one place.

#### Scenario: Activating a type opens its detail

- **WHEN** a type in the catalogue is activated
- **THEN** its detail opens beside the catalogue with its facts and its limits, and the
  address carries that type

#### Scenario: A type opens cold

- **WHEN** the application is opened at an address naming the catalogue and a type
- **THEN** that type's detail is open

#### Scenario: Twelve types, eight domains

- **WHEN** the catalogue is rendered
- **THEN** it lists every type the taxonomy declares, grouped under every domain, and a
  thirteenth type cannot appear without being declared in the taxonomy

#### Scenario: There is no thresholds panel and no health panel

- **WHEN** the Devices panels are enumerated
- **THEN** they are the installed list and the type catalogue, and an address naming a
  retired panel opens the installed list

### Requirement: A room's devices are added, edited and removed from the room panel

At a room of any onboarded school, the Dashboard's side panel SHALL offer, beside each device
in the room's list, a control to edit it and a control to remove it, and under the list a control
to add a device; an uninstrumented room SHALL offer the add control too. Adding SHALL choose a
sensor type the room does not already hold — the types the room's kind reports offered first —
with an optional label and the settings that type uses, prefilled from the data layer's defaults
for the room's kind. Editing SHALL change a device's label and its settings and nothing else.
Removing SHALL ask for confirmation before it is done. A refused change SHALL say why in the
panel. The editor SHALL survive the reports that arrive while it is open.

Ray's direction of 25 September 2026. A contractor commissions, relabels, re-rates and
decommissions sensors as routine; a platform whose devices are fixed at onboarding only works on
the day it was installed.

#### Scenario: Adding a device to a room

- **WHEN** a sensor type the room does not hold is chosen and the addition is confirmed
- **THEN** the device appears in the room's list and on the room plan with no report yet, the
  room's roll-up counts it, and it reports on the next interval

#### Scenario: Editing a device's settings

- **WHEN** a circuit's rating is changed from the panel
- **THEN** the device keeps its identity and its history, and the limits it is judged against
  follow the new rating from the next report

#### Scenario: Removing a device asks first

- **WHEN** a device's remove control is activated
- **THEN** the panel asks for confirmation, and only a confirmation removes the device from the
  list, the room plan and the roll-up

#### Scenario: An uninstrumented room can be instrumented

- **WHEN** a device is added to a room that held none
- **THEN** the room is drawn as instrumented from then on

#### Scenario: A report does not disturb the editor

- **WHEN** a report arrives while a field in the editor is being typed into
- **THEN** the field, its value and its focus are unchanged

### Requirement: A device change is a platform command, validated by the host that applies it

Adding, editing and removing a device SHALL be commands applied by the platform — hosted by the
browser in Demo and by the API in Live — and the platform SHALL refuse, with a sentence, a change
to a school that is not online, a room that is not in the school, a sensor type the taxonomy does
not declare, a second device of one type in one room, a label longer than the data layer's limit
or carrying control characters, and a setting the type does not declare or outside its declared
bounds. A device's type and room SHALL NOT be editable, because together they name its topic.
Removing a device SHALL stop its reports and SHALL leave its alarm to be cleared by the rule
engine on the next report, and SHALL NOT change any work order. Every accepted change SHALL answer
with the school's updated structure. In Live the commands SHALL be writes, refused wherever writes
are switched off.

The topic contract names the school, the building, the room and the type, so one device per type
per room is the contract itself, not a user-interface rule. Validating in the platform means the
browser and the API refuse the same things for the same reasons, and a client that skipped its
own checks gets nothing past the API.

#### Scenario: A second device of one type in one room is refused

- **WHEN** an addition names a type the room already holds
- **THEN** it is refused with a sentence that says the room already has one, and nothing changes

#### Scenario: A setting out of bounds is refused

- **WHEN** a circuit rating outside its declared bounds, or a setting the type does not use, is
  sent
- **THEN** the change is refused with a sentence naming the setting, and nothing changes

#### Scenario: A catalogue school cannot be given a device

- **WHEN** an addition names a school under contract that is not onboarded
- **THEN** it is refused, and the school still carries no device, no alarm and no status

#### Scenario: A removed device's alarm clears through the rule engine

- **WHEN** a device with an active alarm is removed
- **THEN** its alarm clears on the next report because its condition is no longer reported, and
  every work order raised from that alarm keeps its status

#### Scenario: The same refusal in both modes

- **WHEN** the same invalid change is sent in Demo and in Live
- **THEN** both refuse it with the same sentence

### Requirement: A sensor type is fitted to a room by dragging it onto the room

At block and at room altitude of any online school, the Dashboard's side panel SHALL show a palette
of the twelve sensor types, each with its mark and its name. Dropping a type onto a room on the
floor plan, or onto the room plan, SHALL fit a device of that type to that room through the same
device command and the same checks as the room panel's add control. A room under a drag that would
accept the drop SHALL be marked by more than colour, and the room's name SHALL be stated in the
panel once the drop is made. At room altitude, a type the room already holds SHALL read *Fitted* and
SHALL NOT be offered, and every other type SHALL be fitted by a click or a key as well as by a drag.
A refused drop SHALL say why in the panel, in the platform's own words. The drop position SHALL NOT
set the device's position; placement stays computed from the room.

Ray's direction of 29 September 2026: after uploading a school's floor plan, the presenter goes to
each room and drags devices onto it. The click path is there because a drag cannot be the only way
to do a thing (WCAG 2.2 SC 2.5.7, level AA), and because a projector-room touchscreen does not
drag.

#### Scenario: Dragging a type onto a room on the floor plan

- **WHEN** a washroom air sensor is dragged from the palette onto a washroom on the floor plan
- **THEN** that washroom holds a washroom air sensor with no report yet, the panel names the
  room it went to, and the room is drawn as instrumented

#### Scenario: Dragging a type onto the room plan

- **WHEN** a type is dropped onto the room plan at room altitude
- **THEN** the device is fitted to that room and is selected, showing that it has not
  reported yet

#### Scenario: Fitting without dragging

- **WHEN** a palette entry is activated by a click or by Enter at room altitude
- **THEN** a device of that type is fitted to the room on screen

#### Scenario: A second of one type is refused in words

- **WHEN** a type the room already holds is dropped onto it
- **THEN** nothing changes and the panel shows the platform's sentence saying the room
  already has one

#### Scenario: The same command in both modes

- **WHEN** a type is dropped onto a room in LIVE without the write token configured
- **THEN** the drop is refused with the sentence every other write is refused with, and no
  device is added
