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

### Requirement: Every altitude is coloured by the worst status inside it and states it as a word

The Dashboard SHALL colour each block on the site plan, each floor in the floor picker, each
room on the floor plan and each device on the room plan by the worst status inside it, SHALL
take that status and its counts from the store's roll-up rather than deriving its own, and
SHALL state the status as a word in document text in the side panel's row for each of those
things, in each marker's accessible name and in its hover card.

The presenter needs to see where the problem is before clicking into it. Definition of Done
criterion 5 asks for the word; it is carried by the fixed panel beside the plan, which cannot
be hidden, rather than printed on the plan. The roll-up asks for one derivation so the plan,
the badges and the panel cannot disagree.

#### Scenario: A critical room reddens its floor and its block

- **WHEN** one room holds a critical condition
- **THEN** the block containing it on the site plan, the floor containing it in the picker
  and the room itself on the floor plan are all coloured critical and carry a critical badge,
  from the same derived status

#### Scenario: A block whose only trouble is silence reads STALE

- **WHEN** a block contains a device that has stopped reporting and no threshold has been
  crossed anywhere inside it
- **THEN** the block is coloured as not reporting, carries a dashed badge, and its panel row
  reads Not reporting rather than Normal

#### Scenario: The word is real text in both themes

- **WHEN** the Dashboard is rendered in either theme at any altitude
- **THEN** every status shown on the plan is present as a word in the panel's document text,
  and the contrast audit measures the panel words and the badge figures against the surfaces
  they sit on

### Requirement: A block opens as a floor plan with a floor picker

When a block is selected, the Dashboard SHALL draw one level of that block at a time as a
floor plan, SHALL offer every level of the block as a picker in which each level carries its
own tint and count badges and states its worst status as a word in its accessible name,
SHALL carry the chosen level in the address, and SHALL open on level one unless the address
or the selected room says otherwise.

A block is a stack of floors and a caretaker walks one at a time. Stacking every level into
one drawing makes each room too small to see; a picker keeps the rooms legible and the other
floors' condition one glance away.

#### Scenario: Picking a level redraws the plan

- **WHEN** a level is chosen in the picker
- **THEN** that level's rooms are drawn, the address carries the level, and the panel lists
  that level's rooms

#### Scenario: Every level carries its word

- **WHEN** a block with four levels holds a critical room on level three
- **THEN** the picker offers four levels, the third carries a critical badge and a critical
  tint, and each level's accessible name states its own worst status

#### Scenario: A floor opens cold

- **WHEN** the application is opened at an address naming a school, a block and a level
- **THEN** that floor plan is drawn with no other altitude visited first

#### Scenario: Selecting a room selects its level

- **WHEN** a room on another level is selected from the panel
- **THEN** the floor picker moves to that room's level

### Requirement: A room with nothing to report is never drawn as normal

The Dashboard SHALL hatch a room whose devices have all fallen silent, SHALL draw a room that
carries no device as an uninstrumented surface, SHALL give neither the colour that means
normal, and SHALL state either condition in the room's hover card, its accessible name and
its panel row.

Definition of Done criterion 3 at the altitude a buyer looks at. A dead battery rendered as a
calm room discredits every other number on the screen.

#### Scenario: A room that has gone quiet is hatched and named

- **WHEN** every device in a room has missed its type's tolerance of consecutive reports
- **THEN** the room is hatched, carries a dashed badge, is not coloured as normal, and its
  hover card and panel row say it is not reporting

#### Scenario: A room with no device says so

- **WHEN** a room in the package carries no device
- **THEN** it is drawn flat with no status colour and no badge, and its hover card and panel
  row say it is not instrumented

### Requirement: The side panel is fixed and carries the place lists and the control board

The Dashboard SHALL keep a side panel on screen at every altitude that cannot be collapsed,
SHALL open it with a summary of the place on screen, SHALL list in it what is at the current
altitude worst first — onboarded schools and the catalogue at the island, each with its
crest; blocks at a school; every room on the chosen level at a block; every device in a
room — each row carrying its severity word, and SHALL offer the control board as a second
tab of that panel which fires at the current selection. The panel's tab SHALL be carried in
the address.

The panel and the plan are two views of one list; a panel that can be hidden is a list that
can be lost. The crest is how a presenter finds a school without reading, as the board
already does. The control board sits beside the place it fires at because a scenario fired at
a room nobody is looking at produces a change nobody sees.

#### Scenario: The panel cannot be collapsed

- **WHEN** the Dashboard is on screen at any altitude
- **THEN** the panel is visible and no control on it hides it

#### Scenario: Every room on the chosen level is listed, worst first

- **WHEN** a block is open on a level holding rooms of mixed status
- **THEN** the panel lists every room on that level, including those whose status is
  NORMAL, ordered worst first by the roll-up, each with its word

#### Scenario: School rows carry crests

- **WHEN** the island's ranked list and catalogue are rendered
- **THEN** every row carries its school's crest, or its monogram where no crest file exists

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

When the selection moves to a deeper altitude the Dashboard SHALL zoom into the activated
school, block or room; when it moves to a shallower altitude — by a breadcrumb or by the
Dashboard area — it SHALL zoom out from the place just left; when it stays at one altitude,
as when a level is picked, it SHALL cross-fade. The animation SHALL use no timer and read no
clock. Where the viewer's system asks for reduced motion, the Dashboard SHALL apply no
animation and SHALL reach the same drawing and the same words with the motion removed.

`brief.md Part 03` calls the altitudes one twin at different distances; a zoom is the reader
seeing that rather than being told it.

#### Scenario: Opening a block zooms into it

- **WHEN** a block is activated on the site plan
- **THEN** the site plan grows into that block's shape while the floor plan grows out of it,
  and the floor plan is left on screen

#### Scenario: A breadcrumb zooms back out

- **WHEN** the school crumb is activated from a room
- **THEN** the site plan is drawn, arriving from the shape of the block the room was in

#### Scenario: Altitude changes arrive instantly

- **WHEN** reduced motion is requested and a block is selected from the site plan
- **THEN** the floor plan is drawn with no animation and no word or count is lost

### Requirement: Every thing on a plan is a marker with count badges and a hover card

At every altitude the Dashboard SHALL mark each school, block, room and device with the same
vocabulary: its status as a tint or ring from the store's roll-up, the counts of what is open
inside it as badges at fixed corners — critical solid at the top right, warning outlined at
the bottom right, not reporting dashed at the bottom left — and its name, with what is open
written out, in a card shown on hover or keyboard focus. A count of zero SHALL draw no badge,
a count above 99 SHALL read `99+`, and badge figures SHALL be monospace with tabular figures.
No plan SHALL print a name, a room code, a severity word or a reading as standing text.
Markers SHALL be the same size in pixels at every altitude and every window size.

Ray's direction of 24 September 2026, from `design/estate-markers.html`: a plan with a label
on every block and room reads as a wall of text, and the thing that matters — where the
trouble is and how much — is buried in it. A badge at a fixed corner is read by where it sits
and by its fill as well as by its tint, so colour is still never the only signal.

#### Scenario: A block with open conditions carries its badges

- **WHEN** a block holds two critical devices and three in warning
- **THEN** the block on the site plan carries a solid badge reading 2 at its top right and an
  outlined badge reading 3 at its bottom right, and no other standing text

#### Scenario: Nothing open, no badge

- **WHEN** a room holds devices that are all NORMAL
- **THEN** the room carries no badge and its tint is the one that means normal

#### Scenario: The name is one hover away

- **WHEN** a block, a room or a device is hovered or focused
- **THEN** a card names it and states what is open in words, and the card goes when the
  pointer or focus leaves

#### Scenario: Markers keep their size

- **WHEN** the same badge is drawn on the island and on a room plan, or the window is resized
- **THEN** it occupies the same number of pixels

### Requirement: A room plan is furnished by its kind

The Dashboard SHALL draw a selected room as a plan of the room itself — its walls from the
package's polygon, a door on the side facing the block's corridor, and furniture appropriate
to its kind — SHALL generate that furniture deterministically from the room's kind and
polygon so the same room draws the same way on every visit, and SHALL keep every drawn
element inside the room's polygon.

A room drawn as an empty box is a room nobody recognises; a classroom with desks and a
washroom with cubicles is the plan a caretaker already carries in their head, and it gives
each sensor a place to be.

#### Scenario: A room's furniture follows its kind

- **WHEN** a classroom, a washroom, a laboratory, a plant room and a staircase are each
  opened
- **THEN** each draws furniture of its own kind — desks and a board, cubicles and basins,
  benches, plant and a switchboard, flights of stairs — and no two kinds draw the same set

#### Scenario: The drawing is deterministic and contained

- **WHEN** the same room is opened twice, or the same package is cut on two machines
- **THEN** the furniture is placed identically both times and every element lies inside the
  room's polygon

### Requirement: Every device in a room is drawn in place as an icon carrying its severity

The Dashboard SHALL draw every device registered in the selected room on the room plan as an
icon of its sensor type in a ring coloured by its status, placed where a device of that type
is installed — at the door for a door contact or a people counter, on a cubicle for cubicle
occupancy, at the plant for vibration, at the ceiling centre for a light sensor, on a wall
otherwise — SHALL mark a device that is critical, in warning or not reporting with a dot at
that state's corner in that state's fill, SHALL draw a device with no report yet with a
dashed ring, and SHALL show its type, its reading and its status word in its hover card.
A device that has stopped reporting SHALL show no reading anywhere; its card SHALL state the
count of missed reports instead.

An engineer in the room says *the ammonia sensor on the wall by the third cubicle*, and a plan
where the sensor is drawn there is a plan that conversation can happen on. The icon is the
type; the ring and the dot are the severity. Definition of Done criterion 3: silence is drawn
as silence, never as a value.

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
- **THEN** its icon carries the dashed not-reporting dot, and its hover card states that it
  is not reporting and how many reports it has missed, with no value

#### Scenario: Selecting an icon selects the device

- **WHEN** a device icon is activated
- **THEN** that device is selected in the one selection and the panel shows its detail

### Requirement: Activating a thing opens it, and the panel describes the place on screen

Every selectable thing at every altitude — a school on the island, a block on the site plan,
a room on the floor plan, a device on the room plan, and each row in the panel — SHALL open
it when activated, from a pointer or from a keyboard, and SHALL carry no separate inspect
control. The panel SHALL open with a summary of the place on screen — its name, where it is,
its status as a word and what is open in words — and a selected device's detail SHALL be
shown in the panel.

Ray's direction of 24 September 2026: the inspect glyph on every block, room and row read as
clutter, and a reader who wants to know about a place goes to it. Describing the place on
screen keeps everything the inspect card said one glance away.

#### Scenario: Activating a body moves to it

- **WHEN** a block's body on the site plan is activated
- **THEN** the block is selected and its floor plan is drawn

#### Scenario: No inspect control anywhere

- **WHEN** the Dashboard is walked at every altitude
- **THEN** no inspect control is drawn on the plan or in the panel

#### Scenario: The place on screen is described

- **WHEN** a school, a block or a room is open
- **THEN** the panel opens with that place's name, its status word and what is open inside it
  in words

#### Scenario: A selected device's detail is shown

- **WHEN** a device is activated on the room plan or in the panel
- **THEN** its detail — reading, limit, reporting state — is shown in the panel

### Requirement: Every plan is drawn from the onboarded school's own package

The Dashboard SHALL draw a school's grounds, building outlines and courtyards from the
footprint carried in that school's package, SHALL draw each block's rooms from the polygons
the package's cutter produces, and SHALL NOT substitute a shape shared between schools or
generated independently of the package.

A buyer looks for their own buildings first. Two schools that draw as the same plan tell them
the platform does not know their sites. The footprint's source is attributed on the session
menu's licence row.

#### Scenario: The plan follows the package, not a constant

- **WHEN** a school's site plan is drawn
- **THEN** its outlines, courtyards, block count, floor counts and room counts all come from
  that school's package, and no plan module holds an outline, a floor count or a room count
  of its own

#### Scenario: Two onboarded schools are visibly different plans

- **WHEN** the site plans of two onboarded schools are drawn in turn
- **THEN** their outlines, block counts and room counts differ, and the same plan module drew
  both

#### Scenario: No caption stands on the plan

- **WHEN** a site plan, a floor plan or a room plan is on screen
- **THEN** no caption about the footprint or the arrangement inside it is drawn on the stage
