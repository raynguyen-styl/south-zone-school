# school-package Specification

## Purpose
A school is a data package: a real footprint, a per-level room programme, and the cutter
that turns one into the other. Onboarding is installing one, which is how Definition of
Done criterion 2 becomes something demonstrated on stage rather than asserted on a slide.

## Requirements

### Requirement: A school is onboarded from a data package, never from a code change

The platform SHALL build a school's blocks, floors, rooms and devices only from a package
of data files, and onboarding a school SHALL NOT require an edit to any module under
`src/` outside the roster.

This is Definition of Done criterion 2, and it is the criterion the whole commercial
argument rests on. A buyer being asked to fund campuses three through forty-eight is
asking whether each one is configuration or a project, and a demonstration that answers by
opening an editor has answered that it is a project.

#### Scenario: A package present at boot becomes a school

- **WHEN** a valid package is present and the application starts
- **THEN** that school has blocks, floors, rooms and instrumented devices built from the
  package alone, and no module under `src/` outside the roster was edited

#### Scenario: The build fails if a school identifier reaches a module

- **WHEN** `qa/no-campus-literals.mjs` runs
- **THEN** it fails if any school identifier appears anywhere in `src/` outside the roster
  module

#### Scenario: A school with no package is not a school

- **WHEN** a package is removed and the application is started
- **THEN** that school appears only in the catalogue, with no blocks, rooms or devices

### Requirement: A package ships inside the build and is validated before anything is created

A package SHALL be carried by the build rather than uploaded at run time, and the platform
SHALL validate it — its structure, its identity against the roster, the cutter each block
names, and the geometry every cut produces — before it creates a single room.

**This requirement replaced one about per-file digests, and the reason is worth recording.**
The original text specified a package as a set of uploaded files with a sha256 per file,
which is the right shape for a package a third party hands you: a digest turns "somebody
edited a folder between rehearsals" into a failed verification on a laptop. That is not the
shape this build has. A package here is a data module compiled into the bundle, so there is
no upload whose integrity could differ from the build's, and a digest would be checking the
build against itself. The checks that actually protect the demonstration — identity,
cutters, containment, overlap, minimum area — are unchanged and are stated below.

If packages later become uploadable, the digest requirement comes back with them, and it
should be restored in the words it was written in rather than reinvented.

#### Scenario: A package with an unknown cutter is refused

- **WHEN** a block names a cutter the platform does not carry
- **THEN** validation fails, names the cutter, lists the ones that exist, and creates nothing

#### Scenario: A package whose cut strays outside its building is refused

- **WHEN** a package's geometry puts a room corner outside the outline its block names
- **THEN** validation fails, names the block and the corner, and creates nothing

#### Scenario: A package that does not attribute its footprint is refused

- **WHEN** a package's source does not name where its outlines came from
- **THEN** validation fails, because a real footprint with no attribution reads as a
  surveyed floor plan

#### Scenario: A package that does not say its rooms are generated is refused

- **WHEN** a package's provenance does not state that everything inside the outline is
  generated
- **THEN** validation fails

#### Scenario: Every authored package in the build is checked on every build

- **WHEN** `qa/package-validity.mjs` runs
- **THEN** every package the build carries is cut in full and checked, including the staged
  one that nothing has read

### Requirement: A package takes its school identity from the roster and cannot rename a school

A package SHALL carry a school identifier that is already present in the roster, and
validation SHALL reject a package whose stated name, address, postal code, cluster or
coordinates differ from the roster's values for that identifier.

School names, addresses, postal codes and coordinates are real and public, and an FM
contractor bidding on these campuses knows the roster by heart. Identity is the one factual
layer of the demonstration, and a file drop that could restate it would put that layer in
the hands of whoever last edited a folder.

#### Scenario: A package for a school outside the roster is refused

- **WHEN** a package carries a school identifier that is not in the roster
- **THEN** the import is refused, the identifier is named as the reason, and nothing is
  created

#### Scenario: A package cannot restate an address

- **WHEN** a package states an address or a postal code that differs from the roster's
- **THEN** the import is refused and the roster's value is what remains on screen

#### Scenario: Identity on screen is read from the roster

- **WHEN** a school onboarded from a package is displayed
- **THEN** its name, address, postal code and cluster are the roster's values

### Requirement: Every device in a package publishes on a topic the portfolio already subscribes to

A package SHALL carry one registry row per device naming its building, room, room kind and
sensor type together with the topic that device publishes on, and validation SHALL reject
the package unless every topic parses under the taxonomy's parser and matches the rollup
wildcard `styl/fm/+/#`.

Build Brief §02 makes this the rule that protects the whole rollout: a topic names its
school and building before it names its type, and getting it wrong means every dashboard
above it is rebuilt school by school. A proportion is not a pass here, because the one row
that does not match is the integration somebody then has to write by hand.

#### Scenario: Every topic in every package matches, not most of them

- **WHEN** `qa/package-validity.mjs` runs over every package
- **THEN** it reports the matched topic count as equal to the presented topic count for
  each package, and fails on any shortfall

#### Scenario: A topic that names its type before its building is refused

- **WHEN** a registry row carries a topic whose segments place the sensor type before the
  building
- **THEN** validation fails, names the row, and no device is created for it

#### Scenario: A sensor type outside the pilot set is refused

- **WHEN** a registry row names a sensor type that is not one of the twelve pilot types the
  taxonomy declares
- **THEN** validation fails and names both the row and the unknown type

### Requirement: A package's geometry is validated before anything is created from it

Validation SHALL check that every room polygon lies inside its block outline, that no two
rooms on a floor overlap, that every room kind and sensor type is one the taxonomy
declares, and that every identifier is well formed. On a failed check it SHALL refuse the
package, name the check and the element that failed it, and create no block, room, device
or topic.

A school that half imports on stage is worse than one that is refused, because the room
then watches a presenter work out which half arrived. A refusal that names the failing room
reads as a product behaving correctly in front of a buyer; a partial estate reads as a bug.

#### Scenario: A room outside its block outline is refused

- **WHEN** a package holds a room polygon that crosses its block outline
- **THEN** the import is refused, the room is named, and no device from that package exists

#### Scenario: Overlapping rooms are refused

- **WHEN** two rooms on the same floor overlap
- **THEN** the import is refused and both rooms are named

#### Scenario: The shipped packages pass the same checks in the build

- **WHEN** `qa/package-validity.mjs` runs over every package
- **THEN** every room lies inside its outline, no two rooms on a floor overlap, and the
  gate fails if either stops being true

### Requirement: The same validator runs in the browser and on the server

The platform SHALL validate a package with one shared module, hosted by the browser in
DEMO and by the API in LIVE, and neither host SHALL apply a validation rule the other does
not.

DEMO has no server by design, so the browser must be able to validate, and LIVE has a
server, so the question of whether the browser was the thing that decided a package was
valid has to have an answer. One module is the only arrangement in which both answers are
the same answer.

#### Scenario: Both modes reach the same verdict on the same package

- **WHEN** the same package is imported in DEMO and in LIVE
- **THEN** both report the same verdict and the same block, room and device counts

#### Scenario: Both modes refuse an invalid package for the same reason

- **WHEN** a package that fails a geometry check is imported in each mode
- **THEN** both refuse it and both name the same failing check and the same element

#### Scenario: There is one validator, not two

- **WHEN** the modules that perform validation in each mode are compared
- **THEN** both call the same validator module, and no mode-specific validation rule exists

### Requirement: The evidence card is computed from the package, never typed

On a successful import the platform SHALL present an evidence card whose block, room,
device and matched-topic figures are derived from the imported package, whose footprint
provenance is read from the package, and whose elapsed time is measured by the side that
performed the validation. The card SHALL NOT display a figure that was written by hand.

Definition of Done criterion 2 is a claim, and a claim typed onto a card is a slide with a
border. A card the machine computes is the difference between telling the room that
onboarding added no code and showing them the count of everything it did add.

#### Scenario: The card's counts are the counts the registry holds

- **WHEN** a package is onboarded
- **THEN** the block, room and device figures on the card equal the numbers of blocks,
  rooms and devices the store now holds for that school

#### Scenario: The card names which side validated and how long it took

- **WHEN** a package is onboarded in DEMO and the same package is onboarded in LIVE
- **THEN** each card names the side that validated and states an elapsed time measured by
  that side

#### Scenario: A changed package changes the card

- **WHEN** a package with one device fewer is onboarded
- **THEN** the device figure and the matched-topic figure on the card both fall by one

#### Scenario: The card states what was added

- **WHEN** an evidence card is on screen after an import
- **THEN** it states that no code and no integrations were added

### Requirement: Onboarding a school changes nothing at the schools already onboarded

Onboarding a package SHALL leave every already onboarded school's registry, readings, open
alarms and open work orders unchanged.

If onboarding moved another school's rooms then onboarding would not be configuration, it
would be a change to the whole estate, and the demonstration would be showing the opposite
of what it claims. It is also the moment of highest risk in the pitch, because it happens
live with the other schools already on screen.

#### Scenario: Existing registries are unchanged, digest for digest

- **WHEN** a further school is onboarded
- **THEN** every already onboarded school's registry hashes to what it hashed before

#### Scenario: Work in progress survives an onboarding

- **WHEN** a school is onboarded while alarms are acknowledged and work orders are open
- **THEN** those acknowledgements and those work orders are unchanged

#### Scenario: The gate proves it rather than the presenter

- **WHEN** `qa/determinism.mjs` runs
- **THEN** it fails if importing a further package alters any figure at the schools
  onboarded before it

### Requirement: A school onboarded seconds ago reports NO REPORT YET, never a zero

Until a newly onboarded school's first reporting interval has elapsed, every surface that
shows it SHALL state NO REPORT YET, and SHALL NOT show a severity word, a status ring or a
numeric reading for it.

This is Definition of Done criterion 3 at the moment it is most likely to be broken. A
school that is thirty seconds old has no data by definition, and a marker reading NORMAL or
a row reading zero would be the platform inventing an all-clear in front of the person who
has just handed it the package.

#### Scenario: A school with no reports yet says so

- **WHEN** a school has been onboarded and no reporting interval has elapsed
- **THEN** its marker and its portfolio row read NO REPORT YET and print no reading and no
  severity

#### Scenario: The first interval replaces the words with a status

- **WHEN** the first reporting interval for a newly onboarded school lands
- **THEN** its status is derived from those readings and NO REPORT YET is no longer shown

#### Scenario: A device that has never reported shows the words, not a number

- **WHEN** a device from a newly imported package is opened before its first report
- **THEN** the panel states that it has not reported and shows no value for it

### Requirement: A roster school with no package carries no telemetry at all

The platform SHALL NOT create, store or display a device, a reading, an alarm or a work
order for a roster school that has no package, and SHALL present such a school with its
identity only, stated as under contract and not instrumented.

Most of the roster is catalogue, and the buyer knows exactly which of their campuses have
been touched. A marker carrying an invented number for a school the platform has never seen
is a fabrication rather than a simulation, and it is the one fabrication the person it is
shown to would recognise immediately.

#### Scenario: The store holds nothing for a school with no package

- **WHEN** `qa/catalogue-silence.mjs` runs
- **THEN** it fails if the store holds a single device for any roster school without a
  package

#### Scenario: A catalogue school shows identity and nothing else

- **WHEN** a school with no package is displayed on the estate
- **THEN** it carries no severity word, no status ring and no reading, and states that it
  is under contract and not instrumented

#### Scenario: Opening a catalogue school says why there is nothing there

- **WHEN** a school with no package is activated
- **THEN** it states that no package has been onboarded for it rather than opening an empty
  twin

### Requirement: A package states where its footprint came from and that everything inside it is generated

A package SHALL record the OpenStreetMap way and relation identifiers its footprint was
derived from and SHALL state that the rooms, their use and their sensors are a
representative arrangement, and each plan sheet the package exports SHALL carry the
OpenStreetMap attribution and that statement on its border. The application's screens SHALL
attribute the footprint on the session menu's licence row and SHALL NOT caption the
arrangement.

This build does not survey buildings, and a plan sheet is the artefact most likely to leave
the room on its own and be read as a survey drawing, so the sheet keeps its border. On screen
the caption came off at Ray's direction of 24 September 2026.

#### Scenario: The footprint names its source

- **WHEN** a package's footprint file is inspected
- **THEN** it carries the OpenStreetMap way and relation identifiers it was derived from

#### Scenario: A plan sheet carries the sentence on its own

- **WHEN** a plan sheet from a package is opened outside the application
- **THEN** its border carries the OpenStreetMap attribution and the statement that the
  arrangement inside the footprint is representative and not a drawing of record

#### Scenario: A footprint with no stated source is refused

- **WHEN** a package's footprint carries no source identifiers
- **THEN** validation fails and names the missing provenance

### Requirement: A package ships its generated massing as a file a third party can open

A package SHALL carry its massing as binary glTF with one node per block and one node per
floor, named by the same block and floor identifiers the rest of the package uses, and
regenerating the package from unchanged inputs SHALL produce the same bytes.

The presenter will say that the massing was generated from the footprint, and an evaluator
who takes the file away and opens it in their own viewer should find the same blocks and
floors the screen showed, under the same names. A file nobody can open is a folder entry; a
file that opens is evidence. Deterministic bytes are also what allow the manifest digest to
mean anything.

#### Scenario: An external viewer finds the same structure as the screen

- **WHEN** a package's massing file is opened in a glTF viewer outside this application
- **THEN** it holds one node per block and one node per floor, with identifiers matching
  the package's floor data

#### Scenario: Regeneration is byte stable

- **WHEN** a package is regenerated from unchanged inputs
- **THEN** the massing file's sha256 digest is unchanged and the manifest does not move
