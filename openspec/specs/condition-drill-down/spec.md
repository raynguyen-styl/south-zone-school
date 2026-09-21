# condition-drill-down Specification

## Purpose
TBD - created by archiving change szs-rehearsal-findings. Update Purpose after archive.
## Requirements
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

### Requirement: Every view resolves the lead condition from one shared selection

The selection that decides which of a campus's conditions a screen leads with SHALL be a
single function shared by every view that consumes it, built on the single shared
ordering. No view SHALL choose a lead condition by its own rule.

Definition of Done criterion 6 requires the portfolio's urgency ranking to match a
physical walk-through. The alert band, the ranked list and the drill-down all express a
judgement about urgency; if any of them formed that judgement independently they would
eventually disagree in front of the room, and the disagreement would be visible as the
click landing somewhere other than where the row pointed.

**The lead condition is the worst condition that is not a no-report, falling back to the
worst of all when every condition at that campus is one.** This is not the same as "first
in the ordering", and the difference is deliberate: the shared ordering ranks a silence
above a security, asset-health or lighting breach, because a campus that has gone quiet is
one to walk to. But a screen leading with a silence names a room whose only finding is
that the platform has stopped knowing, and sends a drill-down there in preference to a
measured breach somebody can act on. DoD 3 is unaffected — the silence is still counted in
the STALE tally, still promotes the campus in the ranking, and still appears as its own
chip in the band.

#### Scenario: The selection has one definition

- **WHEN** the lead condition at a campus is resolved for any view
- **THEN** it is resolved by one shared function, built on the same ordering the alert
  band uses to order its chips

#### Scenario: A measured breach leads over a no-report at the same campus

- **WHEN** a campus has both a no-report condition and a condition carrying a reading
- **THEN** the condition carrying a reading is the lead condition, and the no-report
  remains counted, ranked and present in the band

#### Scenario: A campus whose only conditions are no-reports leads with one

- **WHEN** every open condition at a campus is a no-report
- **THEN** the lead condition is a no-report, so the campus is never left without a
  destination

#### Scenario: The click lands where the row's own text pointed

- **WHEN** a ranked row displays a summary naming a location and the presenter activates it
- **THEN** the room opened is the room that summary named

#### Scenario: The ordering is total, so the destination is stable

- **WHEN** two conditions at one campus have equal rank and equal severity
- **THEN** the ordering still resolves them in a fixed order, so repeated activations of
  the same campus land on the same room

### Requirement: A dispatch stop opens the room of the job it represents

Activating a dispatch marker SHALL open the room of that stop's first job in visiting
order, rather than the campus's lead condition. On the dispatch screen a marker is a stop
on a route, and a stop carries jobs.

A route is an ordering of work, not an ordering of severity, and the two are allowed to
differ — a crew's first job at a campus is what the supervisor is looking at. Resolving a
dispatch marker through the portfolio's ordering would answer a question the screen is not
asking.

#### Scenario: A stop opens its own first job's room

- **WHEN** the presenter activates a stop marker on the dispatch map
- **THEN** the campus twin opens at the room of that stop's first job in visiting order

#### Scenario: A marker that is not a stop on this route falls back to the lead condition

- **WHEN** the presenter activates a campus marker that carries no work of the selected
  trade, or whose first job names no room
- **THEN** the campus twin opens at the room its lead condition names, exactly as the
  portfolio would open it

#### Scenario: A campus with neither a job nor a condition opens with nothing selected

- **WHEN** the presenter activates a campus marker with no work of this trade and no open
  condition
- **THEN** the campus twin opens with no room selected and the panel says so, rather than
  selecting a room arbitrarily

### Requirement: The drill-down changes no condition, no work order and no ranking

Opening a room by drill-down SHALL be a navigation only. It SHALL NOT acknowledge an
alarm, open or close a work order, or change any campus's rank or status.

Definition of Done criterion 4 keeps alarms and work orders separate, and a navigation
that quietly acknowledged the condition it navigated to would conflate the act of looking
with the act of acting.

#### Scenario: Navigating is not acknowledging

- **WHEN** a ranked campus is activated and its lead condition's room is opened
- **THEN** that condition's acknowledged state is unchanged and no work order is created,
  advanced or closed

#### Scenario: The ranking is unchanged by having been read

- **WHEN** any number of drill-downs are performed
- **THEN** the ranked order of campuses, and every figure on every screen, is identical to
  what it was before

