# estate-scene Specification

## Purpose
The establishing shot: every school under contract on the island, under its own badge,
with the onboarded ones marked apart by the marker itself. It answers *where is the
contract* before anything answers *what is wrong with it*.

## Requirements

### Requirement: The estate opens on every school under contract, with the onboarded ones marked apart

The estate SHALL place one marker per school in the roster, taking every count it states
from the roster and the installed packages rather than from a literal, and SHALL
distinguish a school that has an onboarded package from a school that has none by the
marker's own treatment rather than by a legend key alone.

An estates manager asks where the contract is before asking what is wrong with it. A map
showing only the instrumented schools reads as a pilot with no route to the rest of the
estate, and a map showing every school identically invites the buyer to believe telemetry
exists where no device has been installed. Both readings are corrected by the marker
itself, which is the only part of the screen the buyer is actually looking at.

#### Scenario: Every school in the roster is on the estate

- **WHEN** the estate is rendered
- **THEN** the number of school markers equals the number of campuses in the roster

#### Scenario: A school added to the roster appears with no code change

- **WHEN** a school is added to the roster
- **THEN** a marker appears for it at its coordinates, in its cluster
- **AND** no module outside the data layer is edited

#### Scenario: The legend counts what is on screen

- **WHEN** the legend is rendered
- **THEN** the onboarded count, the per-severity counts and the catalogue count are all
  derived from the roster and the installed packages, and none is a literal in a view
  module

### Requirement: A school with no package carries no telemetry anywhere on the estate

The estate SHALL show no reading, no severity, no severity ring, no count and no trend for
a school that has no onboarded package, and the build SHALL fail if the store holds a
device for any roster school without one.

The first question a room asks about the uninstrumented pins is what they are actually
showing. A pin carrying an invented status is a claim that a school is instrumented when no
device exists there, and a buyer who catches one such pin has a reason to distrust every
number beside it. Making the silence a build gate rather than a convention is what lets the
presenter answer the question in one sentence.

#### Scenario: A device for a catalogue school fails the build

- **WHEN** the catalogue-silence gate runs and the store holds a device for a roster school
  that has no package
- **THEN** the build fails and names the school

#### Scenario: A catalogue marker shows identity and nothing else

- **WHEN** a marker for a school with no package is inspected on screen
- **THEN** it shows the school's identity and its cluster, and shows no severity ring, no
  severity word, no reading and no count

#### Scenario: The catalogue says what it is

- **WHEN** the legend states the catalogue count
- **THEN** it states that those schools are under contract and are not instrumented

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

### Requirement: The ranked panel reads one derivation and names which ordering was measured

The estate's ranked panel SHALL order onboarded schools by worst open condition, then
staleness, then warning count, then open work orders, SHALL offer ordering by open work
orders as a sort control in the Build Brief's own wording, and SHALL state which of the two
orderings the manual walk-through check was run against. The panel SHALL take its severity
and its ordering from the same derivation that feeds the marker, and SHALL NOT derive an
ordering of its own.

The Build Brief asks for a portfolio sorted by open work orders (§01, §03) and also that
the ranking match a manual walk-through (DoD 6), and those two disagree the moment a
critical alarm has no work order raised against it yet. A walk finds conditions rather than
tickets, so the criterion being measured decides the default and the brief's wording stays
one click away. Two places deriving urgency are two numbers that will eventually disagree
on screen in front of the buyer.

#### Scenario: The default order is condition first

- **WHEN** the ranked panel is rendered
- **THEN** the school with the worst open condition is first
- **AND** open work orders and today's energy appear as separate columns on every row

#### Scenario: The brief's ordering is one click away and labelled

- **WHEN** the sort control is set to ordering by open work orders
- **THEN** the rows re-order by open work orders
- **AND** the control states which ordering the walk-through check was run against

#### Scenario: The marker and the row agree

- **WHEN** an onboarded school has a critical condition
- **THEN** its marker and its row both show CRITICAL, from the same derived value

### Requirement: The estate draws itself from the build and states where its geography and its badges come from

The estate SHALL draw the island and every marker from data held in the build and SHALL NOT
request a tile service, a basemap, a font or any other resource over the network. It SHALL
make reachable, in one interaction from the session menu, that the planning-area boundaries
are the 55 areas of the Urban Redevelopment Authority's Master Plan 2019 published under the
Singapore Open Data Licence, and that each crest is the school's own as published on the
Ministry of Education's SchoolFinder and remains the property of that school.

A demonstration that depends on venue wifi is a demonstration that can fail in the room, and
a tile service also discloses the presenter's viewport to a third party for no benefit the
pitch needs. The crests are real and are not ours, so showing them without their attribution
would read as branding this product does not hold. The attribution is a menu row rather than
a standing line or a strip control, which is how every commercial mapping surface discharges
the same obligation.

#### Scenario: The estate renders with no network

- **WHEN** the application is loaded with no network available
- **THEN** the estate renders every marker and no request leaves the page

#### Scenario: Provenance is on the screen that uses it

- **WHEN** the estate is on screen and the session menu's attribution row is activated
- **THEN** the boundary authority, its licence and the crest attribution are all readable

#### Scenario: A school with no crest file is not left blank

- **WHEN** a school has no crest on disk
- **THEN** a monogram is drawn in its place and the marker states that it is a monogram

### Requirement: A school that cannot be opened says what is missing

The estate SHALL respond to every school being activated. Where the school has a package it
SHALL hand that school on to the twin rather than rendering a twin of its own; where the
school has no package it SHALL name what is missing and what would open, and SHALL NOT
appear to navigate.

A no-op that looks like navigation is read as a broken product, and the question that
follows the catalogue is always whether one of those pins can be clicked. The honest answer
sets up the onboarding the presenter is about to do on stage, so naming the missing package
is worth more here than a disabled marker that explains nothing.

#### Scenario: A school with no package explains itself

- **WHEN** a school with no package is activated
- **THEN** the estate states that the school is under contract and not instrumented, and
  names that a package would onboard it

#### Scenario: Activating a catalogue school creates nothing

- **WHEN** a school with no package is activated
- **THEN** no device, reading, alarm or severity exists for that school afterwards

#### Scenario: An onboarded school is handed on

- **WHEN** an onboarded school is activated
- **THEN** that school is handed to the twin and the breadcrumb names the school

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
