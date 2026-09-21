# condition-drill-down

## MODIFIED Requirements

### Requirement: Activating a ranked campus opens the room its lead condition names

Activating a ranked campus SHALL open the campus twin at the room named by its lead open
condition, on the floor that room is actually on, with that room's detail
shown in the room panel. This applies wherever the platform ranks campuses — the portfolio
list, the portfolio map and the dispatch map. The room the row names SHALL be the room the
click opens, whatever wording the row uses to name it.

Build Brief §12 describes the dashboard as portfolio, school and room being the same twin
at three distances, and says each click narrows the estate. A click that narrows to the
campus and then stops leaves the presenter to find the room by hand on a floor plan they
have just arrived at, while the row they clicked was already naming it on screen. Build
Brief §19's second sentence — a task with a caretaker's name on it rather than a number to
interpret — is not sayable from a panel reading "No room selected".

The row's wording changed when the campus list stopped phrasing itself as a condition
list, so the property is restated here against the wording rather than against the old
sentence: what matters is that exactly one room is named and that it is the destination.
Under the previous wording the room was one of several locations in the string; it is now
the only one, so the agreement between name and destination is harder to break, not
easier.

#### Scenario: A portfolio row opens the room it named

- **WHEN** the presenter activates a row in the ranked list whose summary names a room
- **THEN** the campus twin opens at that campus, that room is selected, the floor shown is
  the floor that room is on, and the room panel shows that room's detail

#### Scenario: The row names exactly one room, and it is the destination

- **WHEN** a ranked campus holds at least one open condition
- **THEN** its summary names exactly one room, and that room is the room its activation
  opens

#### Scenario: A map marker opens the same room as the row for the same campus

- **WHEN** the presenter activates a campus marker on the portfolio map
- **THEN** the view opens exactly as activating that campus's ranked row would

#### Scenario: The deep link reflects where the click landed

- **WHEN** a ranked campus is activated and its room opened
- **THEN** the address carries both the campus and the room, so a reload mid-rehearsal
  returns to the same room

#### Scenario: A campus with no open condition opens with nothing selected

- **WHEN** the presenter activates a campus that has no open condition
- **THEN** the campus twin opens with no room selected and the panel says so in words,
  and no room is selected arbitrarily
