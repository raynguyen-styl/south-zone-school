## ADDED Requirements

### Requirement: The school twin is massed from the onboarded school's own footprint

The twin SHALL build its blocks, floors and rooms from the geometry carried in the
onboarded school's package, and SHALL NOT substitute a shape that is shared between
schools or generated independently of that package.

A buyer arrives with their estate already in their head, and the first thing they look for
is their own buildings. A twin that draws every campus as the same corridor spine tells
them the platform does not know their sites, and nothing shown afterwards recovers that.

#### Scenario: The massing follows the package, not a constant

- **WHEN** the twin is opened for an onboarded school
- **THEN** the block outlines, the floor count and the room count all come from that
  school's package
- **AND** no scene module holds a block outline, a floor count or a room count of its own

#### Scenario: Two onboarded schools are visibly different buildings

- **WHEN** the twins of two onboarded schools are opened in turn
- **THEN** their block outlines, floor counts and room counts differ, and the same scene
  module rendered both

#### Scenario: The scene says whose geometry it is

- **WHEN** the twin is on screen
- **THEN** it states that the building footprint is OpenStreetMap's, with the identifiers
  it was taken from, and that the rooms inside it are a representative arrangement rather
  than a drawing of record

### Requirement: Every altitude is coloured by the worst status inside it

The twin SHALL colour each block, each floor and each room by the worst status of the
devices within it, and SHALL take that status from the store's roll-up rather than
deriving one of its own.

The presenter needs to see where the problem is before clicking into it, from the back of
the room. If a block reads normal while a room inside it is critical, the twin is hiding
the very thing it exists to surface, and a second derivation of worst is a second answer
that will eventually disagree with the alert band on screen beside it.

#### Scenario: A critical room reddens its floor and its block

- **WHEN** one room holds a critical condition
- **THEN** the block containing it and the floor containing it both read CRITICAL before
  any click, while the other floors read their own worst status

#### Scenario: A block whose only trouble is silence reads STALE

- **WHEN** a block contains a device that has stopped reporting and no threshold has been
  crossed anywhere inside it
- **THEN** the block reads STALE rather than NORMAL

#### Scenario: The twin and the alert band agree

- **WHEN** a condition is open at a school
- **THEN** the severity shown on the room, on its floor and on its block comes from the
  same derived status as the entry for that condition in the alert band

### Requirement: Selection drills from block to floor to room to device through one selection

The twin SHALL read the current block, floor, room and device from the single selection
held in the store, and SHALL NOT keep a selection of its own.

Four altitudes onto one data model is the brief's own sentence, and it is only true if
every surface points at the same place. Two selections produce a room panel describing one
room while the scene has another lifted, which reads on stage as the product losing track
of where the presenter is.

#### Scenario: A block opens into floors that each carry their own status

- **WHEN** a block is selected
- **THEN** its floors separate into trays and each tray carries the severity word of the
  worst status on that floor

#### Scenario: A room opens its panel

- **WHEN** a floor is selected and then a room on it
- **THEN** that room lifts in the scene and the room panel opens on the same room

#### Scenario: A selection made elsewhere moves the scene

- **WHEN** the selection is changed by a surface outside the scene
- **THEN** the scene frames and lifts that room with no further click, and the room panel
  shows it

### Requirement: Severity in the scene is carried by a word and a shape, never by colour alone

The twin SHALL state the severity of the selected block, floor and room as text in the
scene, and SHALL distinguish device pins by a shape that follows the kind of device, with
severity applied as a treatment of that shape.

A reviewer may be colour blind and the pitch room's projector is not ours, so a scene that
encodes status only as hue can be unreadable at exactly the moment it matters. Definition
of Done criterion 5 asks for the word, and a word rendered as scene text is also text that
a contrast audit and a screen reader can read.

#### Scenario: The scene survives a grayscale screenshot

- **WHEN** the twin is rendered without colour
- **THEN** the status of the selected block, floor and room is still readable from their
  words, and continuous, discrete, cumulative and asset device pins are still told apart
  by shape

#### Scenario: The severity word is real text

- **WHEN** the contrast audit runs over the scene in both themes
- **THEN** it finds the severity words as text and every pair it measures passes AA

### Requirement: A room with nothing to report is never drawn as normal

The twin SHALL hatch a room whose devices have all fallen silent and label it STALE, and
SHALL draw a room that carries no device as an uninstrumented surface labelled as such.
Neither SHALL be given the colour that means normal.

This is Definition of Done criterion 3 at the altitude a buyer actually looks at. A dead
battery rendered as a calm room is the failure that would discredit every other number on
the screen, and an empty room rendered as healthy invites the question of what else the
platform is guessing.

#### Scenario: A room that has gone quiet is hatched and named

- **WHEN** every device in a room has missed its type's tolerance of consecutive reports
- **THEN** the room is hatched, carries the word STALE, and is not coloured as normal

#### Scenario: A room with no device says so

- **WHEN** a room in the package carries no device
- **THEN** it is drawn flat and labelled as not instrumented, with no status colour and no
  reading

### Requirement: The room panel lists devices worst first with the limit each is judged against

The room panel SHALL order the devices in the selected room worst status first, and for
each SHALL show the severity word, the value with its unit in tabular figures, the
threshold it was judged against, the authority and published basis of that threshold, and
whether the reading is measured or simulated.

An engineer in the room will ask where a limit came from before accepting that a space is
unsafe, and a number with no stated basis is an opinion. Ordering worst first is what lets
a caretaker act without reading the whole list.

#### Scenario: A statutory exceedance names its authority

- **WHEN** a washroom air-quality device reports ammonia above the 35 ppm short-term
  exposure level
- **THEN** the panel shows CRITICAL, the value with its unit, the 35 ppm limit, and the
  Workplace Safety and Health (General Provisions) Regulations First Schedule as its basis

#### Scenario: A silent device shows no number at all

- **WHEN** a device in the selected room has stopped reporting
- **THEN** the panel shows the word STALE and the count of missed reports, and shows no
  value, no unit and no band for it

#### Scenario: The worst device is at the top

- **WHEN** a room holds a critical device, a warning device and a normal device
- **THEN** they appear in the panel in that order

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

### Requirement: The scan layer is a generated massing, says so, and leaves the rooms selectable

The twin SHALL render the scan layer from the package's massing file over the same
footprint and at the same origin as the massing it overlays, SHALL keep every room
selectable from the package's floor geometry while it is shown, and SHALL state on screen
that the massing is generated and is not a survey.

Handing someone a three-dimensional model of their school is the most persuasive artefact
in the build and therefore the easiest to overclaim. Nobody surveyed the building, and a
model presented as a scan is the one misrepresentation on this screen that a facilities
engineer would find within a day of buying.

#### Scenario: The scan lands where the building is

- **WHEN** the scan layer is toggled on
- **THEN** it renders over the same footprint at the same origin, and toggling it off
  returns the same view

#### Scenario: Rooms stay selectable under the scan

- **WHEN** the scan layer is shown and a room is clicked
- **THEN** the room is selected from the package's floor geometry and the room panel opens
  on it

#### Scenario: The scan states what it is

- **WHEN** the scan layer is shown
- **THEN** the screen states that the massing was generated from the footprint and is not
  a measured survey

### Requirement: The twin remains walkable when the browser refuses WebGL

The twin SHALL mount the two-dimensional floor plan automatically when the renderer cannot
be created, and SHALL also offer that plan as a manual toggle. The plan SHALL carry the
same room panel, alert band, selection and keyboard as the scene.

The visible deliverable cannot be the one thing that disappears on a borrowed laptop. The
brief's own language is the floor plan or the three-dimensional massing, so the plan is a
supported surface rather than an apology, and the demonstration has to be completable on
it from end to end.

#### Scenario: A refused renderer falls back without a reload

- **WHEN** the renderer cannot be created
- **THEN** the floor plan mounts in its place with no reload, and the same room panel,
  alert band, selection and keyboard work on it

#### Scenario: The plan is also a choice

- **WHEN** the plan toggle is used with a working renderer
- **THEN** the plan is shown on the same selection, and the toggle returns to the scene

#### Scenario: The whole walk completes on the plan

- **WHEN** the demonstration is walked with the renderer refused
- **THEN** every room, device, alarm and work order reachable in the scene is reachable on
  the plan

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
