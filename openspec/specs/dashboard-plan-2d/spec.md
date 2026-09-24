# dashboard-plan-2d Specification

## Purpose
The Dashboard tab as four flat altitudes of one selection — the island, a school's site
plan, a block's floor plan one level at a time, and a furnished room plan with every device
drawn in place — with a fixed side panel that lists what is there and carries the control
board beside the place it fires at.

## Requirements

### Requirement: The Dashboard is drawn flat at four altitudes of one selection

The Dashboard SHALL draw the island, a school's site plan, a block's floor plan and a room's
plan as two-dimensional drawings, SHALL read which altitude to draw from the one selection
the address carries — the room if one is selected, else the block, else the school, else the
island — and SHALL NOT require a three-dimensional renderer, a camera or a WebGL context on
any machine.

`brief.md Part 02 — What to Build, Per-school digital twin scene` names the floor plan
first and the massing second. A plan is what a facilities manager already reads, it draws on
every laptop the pitch might be given, and it has no camera to lose the reader's place. The
four altitudes are still `brief.md Part 03`'s one twin at different distances: one selection,
one tab, one roll-up.

#### Scenario: Each altitude is chosen by the selection

- **WHEN** the address names a school and a block and a room
- **THEN** the room plan is drawn; removing the room draws the block's floor plan; removing
  the block draws the school's site plan; removing the school draws the island

#### Scenario: No renderer is required

- **WHEN** the Dashboard is opened on a browser that refuses a WebGL context
- **THEN** every altitude draws exactly as it does on a browser that would have granted one,
  and no substitute surface is named because none is needed

#### Scenario: The island is the default

- **WHEN** the application is opened with no school in the address
- **THEN** the island is drawn with every school under contract on it

### Requirement: The site plan and every floor plan are drawn from the onboarded school's own package

The Dashboard SHALL draw a school's grounds, building outlines and courtyards from the
footprint carried in that school's package, SHALL draw each block's rooms from the polygons
the package's cutter produces, and SHALL NOT substitute a shape shared between schools or
generated independently of the package. The surface SHALL state, without interaction, that
the footprint is OpenStreetMap's and that the arrangement inside it is representative rather
than a drawing of record.

A buyer looks for their own buildings first. Two schools that draw as the same plan tell them
the platform does not know their sites. The footprint is real and attributed; everything
inside it is generated and says so — rule 1 at the altitude where the generated thing is
drawn.

#### Scenario: The plan follows the package, not a constant

- **WHEN** a school's site plan is drawn
- **THEN** its outlines, courtyards, block count, floor counts and room counts all come from
  that school's package, and no plan module holds an outline, a floor count or a room count
  of its own

#### Scenario: Two onboarded schools are visibly different plans

- **WHEN** the site plans of two onboarded schools are drawn in turn
- **THEN** their outlines, block counts and room counts differ, and the same plan module drew
  both

#### Scenario: The generated interior is labelled without interaction

- **WHEN** a site plan, a floor plan or a room plan is on screen
- **THEN** the surface states that the footprint is OpenStreetMap's and that the rooms, their
  use and their sensors are a representative arrangement, with no interaction required

### Requirement: Every altitude is coloured by the worst status inside it and states it as a word

The Dashboard SHALL colour each block on the site plan, each floor in the floor picker, each
room on the floor plan and each device on the room plan by the worst status inside it, SHALL
take that status from the store's roll-up rather than deriving one of its own, and SHALL
state the status as a word in document text beside each of those things.

The presenter needs to see where the problem is before clicking into it, from the back of
the room, on a projector that may flatten the tint to grey. Definition of Done criterion 5
asks for the word; the roll-up asks for one derivation so the plan and the tally beside it
cannot disagree.

#### Scenario: A critical room reddens its floor and its block

- **WHEN** one room holds a critical condition
- **THEN** the block containing it on the site plan, the floor containing it in the picker
  and the room itself on the floor plan all read CRITICAL, from the same derived status

#### Scenario: A block whose only trouble is silence reads STALE

- **WHEN** a block contains a device that has stopped reporting and no threshold has been
  crossed anywhere inside it
- **THEN** the block reads STALE rather than NORMAL

#### Scenario: The word is real text in both themes

- **WHEN** the plan is rendered in either theme
- **THEN** every severity word on it is present as document text and the contrast audit
  measures it against the surface it sits on

### Requirement: A block opens as a floor plan with a floor picker

When a block is selected, the Dashboard SHALL draw one level of that block at a time as a
floor plan, SHALL offer every level of the block as a picker in which each level carries its
own severity word, SHALL carry the chosen level in the address, and SHALL open on level one
unless the address or the selected room says otherwise.

A block is a stack of floors and a caretaker walks one at a time. Stacking every level into
one drawing makes each room too small to name; a picker keeps the rooms legible and the
other floors' condition one glance away.

#### Scenario: Picking a level redraws the plan

- **WHEN** a level is chosen in the picker
- **THEN** that level's rooms are drawn, the address carries the level, and the panel lists
  that level's rooms

#### Scenario: Every level carries its word

- **WHEN** a block with four levels holds a critical room on level three
- **THEN** the picker offers four levels and the third reads CRITICAL while the others read
  their own worst status

#### Scenario: A floor opens cold

- **WHEN** the application is opened at an address naming a school, a block and a level
- **THEN** that floor plan is drawn with no other altitude visited first

#### Scenario: Selecting a room selects its level

- **WHEN** a room on another level is selected from the panel
- **THEN** the floor picker moves to that room's level

### Requirement: A room plan is furnished by its kind and says it is generated

The Dashboard SHALL draw a selected room as a plan of the room itself — its walls from the
package's polygon, a door on the side facing the block's corridor, and furniture appropriate
to its kind — SHALL generate that furniture deterministically from the room's kind and
polygon so the same room draws the same way on every visit, SHALL keep every drawn element
inside the room's polygon, and SHALL state on the surface that the layout is generated.

A room drawn as an empty box is a room nobody recognises; a classroom with desks and a
washroom with cubicles is the plan a caretaker already carries in their head, and it gives
each sensor a place to be. No school publishes its room layouts, so the furniture is made up
and must say so — rule 1 at the smallest altitude.

#### Scenario: A room's furniture follows its kind

- **WHEN** a classroom, a washroom, a laboratory, a plant room and a staircase are each
  opened
- **THEN** each draws furniture of its own kind — desks and a board, cubicles and basins,
  benches, plant and a switchboard, flights of stairs — and no two kinds draw the same set

#### Scenario: The drawing is deterministic and contained

- **WHEN** the same room is opened twice, or the same package is cut on two machines
- **THEN** the furniture is placed identically both times and every element lies inside the
  room's polygon

#### Scenario: The layout says it is generated

- **WHEN** a room plan is on screen
- **THEN** the surface states without interaction that the layout is a representative
  arrangement and not a drawing of record

### Requirement: Every device in a room is drawn in place as an icon carrying its severity and its word

The Dashboard SHALL draw every device registered in the selected room on the room plan as an
icon of its sensor type, placed where a device of that type is installed — at the door for a
door contact or a people counter, on a cubicle for cubicle occupancy, at the plant for
vibration, at the ceiling centre for a light sensor, on a wall otherwise — SHALL mark each
icon with its severity as a ring and as a word, and SHALL NOT show a number for a device that
has stopped reporting.

An engineer in the room says *the ammonia sensor on the wall by the third cubicle*, and a plan
where the sensor is drawn there is a plan that conversation can happen on. The icon is the
type; the ring and the word are the severity; the two vocabularies do not borrow from each
other. Definition of Done criterion 3: silence is drawn as silence, never as a value.

#### Scenario: Twelve types, twelve icons

- **WHEN** devices of every sensor type are drawn
- **THEN** each type draws a distinct icon, and the same type draws the same icon in every
  room

#### Scenario: Placement follows the type

- **WHEN** a washroom holding a door contact, a cubicle sensor, a basin dispenser and an
  air-quality sensor is opened
- **THEN** the door contact is at the door, the cubicle sensor on a cubicle, the dispenser
  at the basins and the air-quality sensor on a wall, and no two devices share a point

#### Scenario: A silent device shows no number

- **WHEN** a device in the room has missed its type's tolerance of consecutive reports
- **THEN** its icon carries the word STALE and the count of missed reports, and shows no
  value

#### Scenario: Selecting an icon selects the device

- **WHEN** a device icon is activated
- **THEN** that device is selected in the one selection and the panel shows its row

### Requirement: A room with nothing to report is never drawn as normal

The Dashboard SHALL hatch a room whose devices have all fallen silent and label it STALE on
the floor plan, SHALL draw a room that carries no device as an uninstrumented surface
labelled as such, and SHALL give neither the colour that means normal.

Definition of Done criterion 3 at the altitude a buyer looks at. A dead battery rendered as a
calm room discredits every other number on the screen.

#### Scenario: A room that has gone quiet is hatched and named

- **WHEN** every device in a room has missed its type's tolerance of consecutive reports
- **THEN** the room is hatched, carries the word STALE, and is not coloured as normal

#### Scenario: A room with no device says so

- **WHEN** a room in the package carries no device
- **THEN** it is drawn flat, labelled as not instrumented, with no status colour and no
  reading

### Requirement: Looking at a thing and opening it are two gestures, and detail is panel state

Every selectable thing at every altitude — a school on the island, a block on the site plan,
a room on the floor plan, a device on the room plan — SHALL offer two gestures: activating
its body SHALL select it and move to it; activating its inspect control SHALL open its detail
in the panel without changing the altitude. Which thing's detail is open SHALL be held in the
one selection, so a detail opened from the plan and one opened from the panel list are the
same state. Both gestures SHALL be reachable from a keyboard.

One gesture that both selects and moves means a reader cannot look at something without
committing to it. Detail as panel state is what stops the plan drawing one room while the
panel describes another.

#### Scenario: Activating a body moves to it

- **WHEN** a block's body on the site plan is activated
- **THEN** the block is selected and its floor plan is drawn

#### Scenario: Inspecting opens detail and leaves the altitude

- **WHEN** a room's inspect control on the floor plan is activated
- **THEN** its detail opens in the panel and the floor plan is still drawn

#### Scenario: A thing with nothing wrong can still be inspected

- **WHEN** a room, a block or a device whose status is NORMAL is on screen
- **THEN** it carries an inspect control, and activating it opens its detail

#### Scenario: Detail from the plan and from the list are one state

- **WHEN** a room's detail is opened from the panel list and then its inspect control on the
  plan is activated
- **THEN** one detail is open, on that room, and no second panel appears

### Requirement: The side panel is fixed and carries the place lists and the control board

The Dashboard SHALL keep a side panel on screen at every altitude that cannot be collapsed,
SHALL list in it what is at the current altitude worst first — onboarded schools and the
catalogue at the island, blocks at a school, every room on the chosen level at a block,
every device in a room — and SHALL offer the control board as a second tab of that panel
which fires at the current selection. The panel's tab SHALL be carried in the address.

The panel and the plan are two views of one list; a panel that can be hidden is a list that
can be lost. The control board sits beside the place it fires at because a scenario fired at
a room nobody is looking at produces a change nobody sees.

#### Scenario: The panel cannot be collapsed

- **WHEN** the Dashboard is on screen at any altitude
- **THEN** the panel is visible and no control on it hides it

#### Scenario: Every room on the chosen level is listed, worst first

- **WHEN** a block is open on a level holding rooms of mixed status
- **THEN** the panel lists every room on that level, including those whose status is
  NORMAL, ordered worst first by the roll-up

#### Scenario: The control board is a panel tab

- **WHEN** the panel's control-board tab is chosen
- **THEN** the board is shown in the panel with its target inherited from the current
  selection, and the address carries that panel tab

#### Scenario: The staged school is listed first in the catalogue

- **WHEN** the island's catalogue is listed and a school's package is in the build but not
  installed
- **THEN** that school is listed first and marked as staged, and activating any catalogue
  school begins onboarding

### Requirement: Moving between altitudes honours reduced motion

Where the viewer's system asks for reduced motion, the Dashboard SHALL apply no transition
when the altitude, the level or the selection changes, and SHALL reach the same drawing and
the same on-screen words with the motion removed.

#### Scenario: Altitude changes arrive instantly

- **WHEN** reduced motion is requested and a block is selected from the site plan
- **THEN** the floor plan is drawn with no transition and no word or count is lost
