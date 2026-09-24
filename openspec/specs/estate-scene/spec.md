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

### Requirement: Every onboarded school states its severity as a word beside its marker

The estate SHALL render each onboarded school's highest open severity as a word in document
text alongside its marker, and SHALL NOT let the ring colour be the only carrier of that
severity.

Definition of Done criterion 5 requires severity as a word in both themes, and the pitch
room's projector is not ours. A reviewer may be colour blind, a projector may render green
and amber almost identically, and a word rendered as real text is also the only form a
screen reader and the contrast gate can both reach. A severity painted only into a scene
texture is a severity nobody can audit.

#### Scenario: The severity word is auditable text

- **WHEN** the estate is rendered in either theme
- **THEN** each onboarded marker's severity word is present as document text
- **AND** the contrast gate audits it against its background in that theme

#### Scenario: The ranking survives a grayscale screenshot

- **WHEN** the estate is viewed without colour
- **THEN** each onboarded school's severity is still readable from the word beside its
  marker

#### Scenario: The word and the ring change together

- **WHEN** a school's highest open severity changes
- **THEN** the word beside its marker and the ring around it both change, from the same
  derived value

### Requirement: A school with nothing to report says so, and is never drawn as nominal

The estate SHALL mark an onboarded school whose device has stopped reporting as STALE
rather than showing that school as nominal, and SHALL show a school that has been onboarded
but has not yet reported the words NO REPORT YET rather than any figure.

Definition of Done criterion 3 says a dead battery must never look like all clear, and the
estate is the altitude at which the temptation is greatest, because a quiet school and a
silent school look the same from the island. A zero beside a school that has been live for
thirty seconds is the reading the buyer will remember when the first genuine gap appears.

#### Scenario: A silent device promotes the school to STALE

- **WHEN** a device at an onboarded school has missed its type's stale-after-missed count of
  consecutive reports
- **THEN** that school's marker reads STALE and does not read NORMAL

#### Scenario: A school that has just onboarded shows no number

- **WHEN** a school has been onboarded and no reporting interval has yet landed
- **THEN** its marker reads NO REPORT YET and shows no value and no count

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

Every school on the island SHALL be one control — its marker, its crest and its plate
together — such that activating any part of it has one effect: an onboarded school is
selected, and a school with no package begins onboarding. That control SHALL be reachable
from a keyboard, and no school SHALL be reachable only through the panel beside the map.

A reader points at the thing on the map. A click that lands beside a small piece of the
marker and does nothing reads as a map that is decorative, which is the conclusion an
evaluator is already half expecting.

#### Scenario: Picking an onboarded school's mass opens it

- **WHEN** any part of an onboarded school's marker — its crest, its ring or its plate — is
  activated
- **THEN** that school is selected and its site plan is drawn

#### Scenario: Picking a school with no package begins onboarding

- **WHEN** any part of the marker of a school under contract with no package is activated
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
estate SHALL separate their plates while their ground points stay fixed. A marker for a
school without a package SHALL be drawn smaller than an onboarded one and SHALL carry no
plate, so that forty-six of them read as a roster rather than as forty-six claims.

An FM contractor bidding on these campuses knows where they are, so a marker nudged for
legibility is a map that is wrong in the one way this audience can check by eye. Drawing the
catalogue small rather than grouping it is what a fixed-scale map allows: with no camera there
is no distance at which markers collide, so there is nothing to aggregate.

#### Scenario: Two nearby onboarded schools stay separately readable

- **WHEN** two onboarded schools a kilometre apart are shown on the island
- **THEN** both plates are separately readable
- **AND** both ground points are unchanged from their roster coordinates

#### Scenario: The catalogue is small and the onboarded schools are not

- **WHEN** the island is drawn
- **THEN** every school without a package is a small marker with no plate, and every
  onboarded school is a larger marker with its plate
