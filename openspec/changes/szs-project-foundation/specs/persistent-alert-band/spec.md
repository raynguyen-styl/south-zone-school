## ADDED Requirements

### Requirement: The alert band holds its position and its height

The alert band SHALL occupy the same region of the layout whether or not anything is
wrong, and SHALL NOT be scrollable out of view from any screen.

A band that appears on alarm pushes the dashboard down at the moment the reader is trying
to read it, and the eye never learns where to look because the place keeps moving
(Build Brief §5.2).

#### Scenario: Nothing shifts when an alarm is raised

- **WHEN** an alarm is raised while a view is open
- **THEN** no other element on the page changes position

#### Scenario: The band cannot be scrolled away

- **WHEN** the reader scrolls any view to its end
- **THEN** the alert band remains visible

#### Scenario: The band is present on every view

- **WHEN** the reader moves between the portfolio, a campus twin, a room, housekeeping,
  savings or dispatch
- **THEN** the band is in the same place on all of them

### Requirement: Mission-critical conditions outrank severity in the ordering

The band SHALL order its contents by a declared mission-critical rank first and by
severity second. The rank SHALL be defined in one place.

#### Scenario: A leak outranks a lamp at equal severity

- **WHEN** a water leak and a lighting fault are both active and both graded high
- **THEN** the leak is shown first, because water damages the building and a dark corridor
  at night does not

#### Scenario: Ordering does not depend on which view is open

- **WHEN** the same set of conditions is active on two different views
- **THEN** the band shows them in the same order

### Requirement: The band never hides a condition it knows about

When more conditions are active than the band can display, it SHALL state how many are
not shown and SHALL be expandable to show them.

#### Scenario: Overflow is counted, not dropped

- **WHEN** more conditions are active than fit
- **THEN** the band states the number not shown and can be expanded to reach them

#### Scenario: An unacknowledged count is visible

- **WHEN** conditions are active
- **THEN** the band states how many are active and how many are unacknowledged

### Requirement: The band is fed by state, not by the open view

Band contents SHALL derive from application state, independent of which view is mounted.

#### Scenario: An alarm raised on another campus still appears

- **WHEN** a condition is raised at a campus other than the one currently open
- **THEN** it appears in the band

#### Scenario: Navigation does not clear the band

- **WHEN** the reader navigates between views
- **THEN** band contents and acknowledgement states are unchanged

### Requirement: The quiet state is stated positively

When nothing is active, the band SHALL say so in words.

#### Scenario: All clear is a statement

- **WHEN** no condition is active across the roster
- **THEN** the band states that every campus is within its thresholds, rather than
  rendering as an empty strip that is indistinguishable from a failure to render

### Requirement: A band entry reaches the thing it describes

Each entry SHALL identify its campus, its location and its condition, and SHALL navigate
to the affected room or campus when activated.

#### Scenario: One action from alert to location

- **WHEN** a band entry is activated
- **THEN** the interface opens the room or campus the condition belongs to

#### Scenario: An entry names where it is

- **WHEN** a condition is displayed in the band
- **THEN** its campus and its location within that campus are both visible without
  expanding it
