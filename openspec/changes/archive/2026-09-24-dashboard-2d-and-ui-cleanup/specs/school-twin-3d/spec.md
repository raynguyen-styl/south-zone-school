## REMOVED Requirements

### Requirement: The school twin is massed from the onboarded school's own footprint

**Reason**: The school is drawn as a flat site plan and flat floor plans, not massed.
**Migration**: `dashboard-plan-2d` — *The site plan and every floor plan are drawn from the
onboarded school's own package* — carries the same obligation for the plan.

### Requirement: Every altitude is coloured by the worst status inside it

**Reason**: Restated for the plan, which has a fourth altitude (the floor).
**Migration**: `dashboard-plan-2d` — *Every altitude is coloured by the worst status inside
it and states it as a word*.

### Requirement: Selection drills from block to floor to room to device through one selection

**Reason**: Restated for the plan; the floor is now carried in the address as `level`.
**Migration**: `dashboard-plan-2d` — *A block opens as a floor plan with a floor picker* and
*Looking at a thing and opening it are two gestures, and detail is panel state*.

### Requirement: Severity in the scene is carried by a word and a shape, never by colour alone

**Reason**: There is no scene. On the plan a device is an icon of its type and severity is a
ring and a word.
**Migration**: `dashboard-plan-2d` — *Every device in a room is drawn in place as an icon
carrying its severity and its word*.

### Requirement: A room with nothing to report is never drawn as normal

**Reason**: Restated for the floor plan.
**Migration**: `dashboard-plan-2d` — *A room with nothing to report is never drawn as normal*.

### Requirement: The room panel lists devices worst first with the limit each is judged against

**Reason**: The panel's content is unchanged; what changed is that no device carries an
integration disclosure any more, so the "no topic on the row" clause is covered by
`topic-contract` alone.
**Migration**: `dashboard-plan-2d` — *The side panel is fixed and carries the place lists
and the control board* — for the list; `topic-contract` for the absence of topics.

### Requirement: The scan layer is a generated massing, says so, and leaves the rooms selectable

**Reason**: A scan layer is a three-dimensional overlay over a massing. Neither exists.
**Migration**: None. The plan's generated interior is labelled under `dashboard-plan-2d`.

### Requirement: The twin remains walkable when the browser refuses WebGL

**Reason**: The plan IS the surface; there is nothing to fall back from.
**Migration**: `dashboard-plan-2d` — *The Dashboard is drawn flat at four altitudes of one
selection*.

### Requirement: Looking at a thing and opening it are two gestures

**Reason**: Restated without the camera.
**Migration**: `dashboard-plan-2d` — *Looking at a thing and opening it are two gestures, and
detail is panel state*.

### Requirement: An opened section lists every room in it, worst first, and hides none

**Reason**: Restated for the floor: the panel lists every room on the chosen level.
**Migration**: `dashboard-plan-2d` — *The side panel is fixed and carries the place lists
and the control board*.
