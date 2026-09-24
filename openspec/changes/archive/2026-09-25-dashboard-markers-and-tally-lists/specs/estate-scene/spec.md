## ADDED Requirements

### Requirement: Every onboarded school carries its counts as badges and its name on hover

The estate SHALL draw each onboarded school as its crest in a ring coloured by its worst
status, SHALL carry the school's open counts from the roll-up as badges at fixed corners —
critical solid at the top right, warning outlined at the bottom right, not reporting dashed
at the bottom left — with no badge for a zero and `99+` above 99, and SHALL show the school's
name, its cluster and its counts in words in a card on hover or keyboard focus. The marker
SHALL carry no plate and no standing text, and its accessible name SHALL state the school,
its status as a word and its counts.

Ray's direction of 24 September 2026, from `design/estate-markers.html`: two plates side by
side already collide on the island, and forty-eight of them would be a wall of text. The
corner and the fill of a badge carry the state as well as its tint, so colour is never the
only signal; the ranked panel beside the map carries every school's word.

#### Scenario: Counts, not words, at rest

- **WHEN** an onboarded school has two critical devices and one in warning
- **THEN** its marker carries a solid 2 at the top right and an outlined 1 at the bottom
  right, and no name or word is drawn beside it

#### Scenario: The name comes up on hover and focus

- **WHEN** an onboarded school's marker is hovered or focused from the keyboard
- **THEN** a card shows its name, its cluster and its counts in words

#### Scenario: A school with nothing open carries no badge

- **WHEN** an onboarded school's worst status is NORMAL
- **THEN** its ring is the normal colour and it carries no badge

## MODIFIED Requirements

### Requirement: A school with nothing to report says so, and is never drawn as nominal

The estate SHALL mark an onboarded school whose device has stopped reporting with the
not-reporting ring and a dashed badge counting its silent devices rather than showing that
school as nominal, and SHALL draw a school that has been onboarded but has not yet reported
with a dashed ring, no badge and a hover card reading No report yet, rather than any figure.

Definition of Done criterion 3 says a dead battery must never look like all clear, and the
estate is the altitude at which the temptation is greatest, because a quiet school and a
silent school look the same from the island.

#### Scenario: A silent device promotes the school to STALE

- **WHEN** a device at an onboarded school has missed its type's stale-after-missed count of
  consecutive reports
- **THEN** that school's marker carries the not-reporting ring and a dashed badge, and its
  panel row reads Not reporting rather than Normal

#### Scenario: A school that has just onboarded shows no number

- **WHEN** a school has been onboarded and no reporting interval has yet landed
- **THEN** its marker has a dashed ring and no badge, and its hover card and panel row say
  No report yet

#### Scenario: Staleness is not dressed as a threshold crossing

- **WHEN** a school has a silent device and no reading outside a threshold
- **THEN** the estate shows staleness rather than a severity the school has not crossed

### Requirement: A school's mass is pickable, and picking it does what picking its marker does

Every school on the island SHALL be one control — its crest, its ring and its badges
together, or its dot for a school with no package — such that activating any part of it has
one effect: an onboarded school is selected, and a school with no package begins onboarding.
That control SHALL be reachable from a keyboard, and no school SHALL be reachable only
through the panel beside the map.

A reader points at the thing on the map. A click that lands on a badge and does nothing reads
as a map that is decorative.

#### Scenario: Picking an onboarded school's mass opens it

- **WHEN** any part of an onboarded school's marker — its crest, its ring or a badge — is
  activated
- **THEN** that school is selected and its site plan is drawn

#### Scenario: Picking a school with no package begins onboarding

- **WHEN** the marker of a school under contract with no package is activated
- **THEN** onboarding begins for that school

#### Scenario: Nothing is reachable only by its marker

- **WHEN** every school on the island is enumerated
- **THEN** each is reachable both from its marker and from the panel beside the map, and both
  lead to the same place

#### Scenario: Every school is reachable from a keyboard

- **WHEN** the island is driven from a keyboard alone
- **THEN** every school's marker can be focused and activated

### Requirement: Markers keep their true ground positions, and the catalogue is drawn small

The estate SHALL place every marker at its school's real coordinates on the flat map and
SHALL NOT move a ground point to resolve an overlap. Where onboarded markers collide the
estate SHALL lift the colliding markers off their ground points on short stems and separate
them just far enough for every badge to show, while each stem ends at the fixed ground
point. A marker for a school without a package SHALL be drawn as a small dot, a third of an
onboarded marker, naming the school in a card on hover or focus.

An FM contractor bidding on these campuses knows where they are, so a marker nudged for
legibility is a map that is wrong in the one way this audience can check by eye. Gan Eng
Seng School and Gan Eng Seng Primary are a kilometre apart and print on top of each other at
the island's zoom.

#### Scenario: Two nearby onboarded schools stay separately readable

- **WHEN** two onboarded schools a kilometre apart are shown on the island
- **THEN** both markers and every badge on them are separately readable
- **AND** a stem from each lifted marker ends at its unchanged roster coordinates

#### Scenario: The catalogue is small and the onboarded schools are not

- **WHEN** the island is drawn
- **THEN** every school without a package is a small dot with no standing text, and every
  onboarded school is a larger crest marker

## REMOVED Requirements

### Requirement: Every onboarded school states its severity as a word beside its marker

**Reason**: The plate beside each marker is removed (Ray, 24 September 2026); the word moves
to the ranked panel, the hover card and the accessible name.
**Migration**: Replaced by "Every onboarded school carries its counts as badges and its name
on hover".
