## ADDED Requirements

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
