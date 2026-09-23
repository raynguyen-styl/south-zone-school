## ADDED Requirements

### Requirement: Looking at a thing and opening it are two gestures

Every pickable thing at every altitude SHALL offer two distinct gestures: picking its body
SHALL select it, frame it and show its overview; activating a separate inspect control on
that thing SHALL open its detail without moving the camera. The inspect control SHALL be
drawn on the thing itself, SHALL be reachable from a keyboard, and SHALL be present on every
pickable thing regardless of its status.

One gesture that both selects and flies means a reader cannot look at something without
committing to it. In a pitch that is the difference between a presenter browsing a building
and a presenter navigating it, and the room can tell which one they are watching.

The control is drawn into the label that already exists for every pickable object, so it is
already positioned, already themed, already keyboard-reachable and already the thing the
reader is pointing at — which is what lets it be an affordance rather than a second widget
bolted beside the scene.

Detail is a panel state, never a camera state. Opening one SHALL NOT reframe the scene and
SHALL NOT rebuild its geometry.

#### Scenario: Picking a body frames it and shows its overview

- **WHEN** a section's body is picked
- **THEN** it is selected, the camera frames it, and its overview is shown

#### Scenario: Inspecting opens detail and leaves the camera alone

- **WHEN** a section's inspect control is activated
- **THEN** its detail opens and the camera has not moved

#### Scenario: A thing with nothing wrong can still be inspected

- **WHEN** a room, a section or a device whose status is NORMAL is on screen
- **THEN** it carries an inspect control, and activating it opens its detail

#### Scenario: Inspecting rebuilds no geometry

- **WHEN** a detail is opened and closed
- **THEN** the scene's geometry is not rebuilt and its framing is unchanged

#### Scenario: Both gestures are reachable from a keyboard

- **WHEN** the scene is driven from a keyboard alone
- **THEN** both selecting a thing and inspecting it are reachable

### Requirement: An opened section lists every room in it, worst first, and hides none

When a section is open, the panel SHALL list every room in that section, ordered worst status
first, each stating its severity word, its level and its own inspect control. The panel SHALL
NOT filter the list to rooms needing attention.

The section list above it is already ordered worst first by the platform's roll-up. Filtering
the rooms to those needing attention ranked the same facts a second time and then hid
everything that was fine — so a healthy room had no row at all, and the only way to open one
was to pick its mass, which is the gesture that was not wired.

Definition of Done criterion 6 is that this ordering matches a physical walk. A walk does not
skip the rooms that are fine; it passes them, which is exactly what a reader scanning an
ordered list does.

#### Scenario: Every room in the section has a row

- **WHEN** a section holding rooms of mixed status is opened
- **THEN** the panel lists every room in that section, including those whose status is NORMAL

#### Scenario: The order is worst first and is the platform's

- **WHEN** a section holds a critical room, a stale room, a warning room and a normal room
- **THEN** they appear in that order, taken from the roll-up rather than recomputed

#### Scenario: A section with nothing wrong still lists its rooms

- **WHEN** every room in the open section is NORMAL
- **THEN** every one of them is listed, and no empty state is shown in place of the list

## MODIFIED Requirements

### Requirement: Selection drills from block to floor to room to device through one selection

The twin SHALL read the current block, floor, room and device from the single selection
held in the store, and SHALL NOT keep a selection of its own. Which thing's detail is open
SHALL also be held in that selection, so that a detail opened in the scene and a detail
opened from a list are the same state.

Four altitudes onto one data model is the brief's own sentence, and it is only true if
every surface points at the same place. Two selections produce a room panel describing one
room while the scene has another lifted, which reads on stage as the product losing track
of where the presenter is.

The same reasoning extends to detail. A detail panel that kept its own idea of what was
open would let the scene lift one room while the panel described another, which is the
identical fault one level down.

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

#### Scenario: A detail opened from a list and from the scene are one state

- **WHEN** a room's detail is opened from the panel list and then the same room's inspect
  control is activated in the scene
- **THEN** one detail is open, on that room, and no second panel appears

### Requirement: The room panel lists devices worst first with the limit each is judged against

The room panel SHALL order the devices in the selected room worst status first, and for
each SHALL show the severity word, the value with its unit in tabular figures, the
threshold it was judged against, the authority and published basis of that threshold, and
whether the reading is measured or simulated. Each device SHALL carry an inspect control
that opens its detail. No device row SHALL show the topic the device publishes on.

An engineer in the room will ask where a limit came from before accepting that a space is
unsafe, and a number with no stated basis is an opinion. Ordering worst first is what lets
a caretaker act without reading the whole list.

The topic came off the row because it is the integration argument printed on the operational
surface. It remains available, in the device's own detail, behind a disclosure an integrator
opens and a supervisor does not.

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

#### Scenario: No topic is printed on a device row

- **WHEN** the room panel is rendered with any device selected or unselected
- **THEN** no topic string appears in it

#### Scenario: Every device can be inspected, whatever its status

- **WHEN** a room holds a device whose status is NORMAL
- **THEN** that device carries an inspect control and activating it opens its detail
