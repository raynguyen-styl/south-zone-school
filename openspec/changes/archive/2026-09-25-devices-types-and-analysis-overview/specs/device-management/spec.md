## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Every registered device at a school is one row in one list

**Reason**: Group headings take the room plan's mark rather than a glyph, and the scenario
about a topic in each device's detail described a disclosure removed earlier.
**Migration**: Replaced by "Every registered device is one row in one list, grouped under its
type's mark".

### Requirement: The System view states the monitoring platform's own health in words

**Reason**: The Health panel is removed (Ray, 25 September 2026). What it stated is on screen
elsewhere: the stream's state and the source in the clock line, the history depth in the
session menu's source sentence, the alarm and work counts as separate cells in the band, and
the silent devices under the band's Not reporting list and the Installed attention filter.
**Migration**: The topic contract it carried moves to the type catalogue (topic-contract).
