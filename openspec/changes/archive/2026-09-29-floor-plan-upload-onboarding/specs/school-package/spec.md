## MODIFIED Requirements

### Requirement: A school is onboarded from a data package, never from a code change

The platform SHALL build a school's blocks, floors, rooms and devices only from data — a package
installed at boot, or a floor plan file uploaded on stage followed by devices fitted room by room —
and onboarding a school SHALL NOT require an edit to any module under `src/` outside the roster.

This is Definition of Done criterion 2, and it is the criterion the whole commercial
argument rests on. A buyer being asked to fund campuses three through forty-eight is
asking whether each one is configuration or a project, and a demonstration that answers by
opening an editor has answered that it is a project.

#### Scenario: A package present at boot becomes a school

- **WHEN** a valid package is present and the application starts
- **THEN** that school has blocks, floors, rooms and instrumented devices built from the
  package alone, and no module under `src/` outside the roster was edited

#### Scenario: An uploaded floor plan becomes a school

- **WHEN** a valid floor plan file is uploaded for a catalogue school and the creation is
  confirmed
- **THEN** that school has the blocks, levels and rooms the file states, and no module under
  `src/` was edited or rebuilt

#### Scenario: The build fails if a school identifier reaches a module

- **WHEN** `qa/no-campus-literals.mjs` runs
- **THEN** it fails if any school identifier appears anywhere in `src/` outside the roster
  module

#### Scenario: A school with no package is not a school

- **WHEN** a package is removed and the application is started
- **THEN** that school appears only in the catalogue, with no blocks, rooms or devices

### Requirement: The evidence card is computed from the package, never typed

Once a floor plan file has been read and validated, and before the school is created, the
onboarding sequence SHALL present an evidence card whose block, level, room and device figures are
derived from the file, whose footprint provenance is read from the file, and which states that the
file's digest was verified. The card SHALL NOT display a figure that was written by hand.

Definition of Done criterion 2 is a claim, and a claim typed onto a card is a slide with a
border. A card the machine computes is the difference between telling the room that
onboarding added no code and showing them the count of everything it did add.

#### Scenario: The card's counts are the counts the registry holds

- **WHEN** a floor plan file is uploaded and the school is created
- **THEN** the block and room figures on the card equal the numbers of blocks and rooms the
  store then holds for that school, and the device figure is zero stated in words

#### Scenario: The card names which side validated and how long it took

- **WHEN** a package is onboarded in DEMO and the same package is onboarded in LIVE
- **THEN** each card names the side that validated and states an elapsed time measured by
  that side

#### Scenario: A changed package changes the card

- **WHEN** a floor plan file with one room fewer, and a manifest updated to match, is uploaded
- **THEN** the room figure on the card falls by one

#### Scenario: The card states what was added

- **WHEN** an evidence card is on screen after an import
- **THEN** it states that no code and no integrations were added

### Requirement: A school onboarded seconds ago reports NO REPORT YET, never a zero

A school created from a floor plan file SHALL be stated as *Not instrumented* on every surface
until a device is fitted in it. A device fitted in it SHALL be stated as *No report yet* until its
first report. Neither SHALL show a severity word, a status ring or a numeric reading before then.

This is Definition of Done criterion 3 at the moment it is most likely to be broken. A
school that is thirty seconds old has no data by definition, and a marker reading NORMAL or
a row reading zero would be the platform inventing an all-clear in front of the person who
has just handed it the file.

#### Scenario: A school with no reports yet says so

- **WHEN** a school has been created from a floor plan file and no device has been fitted
- **THEN** its marker, its portfolio row and each of its rooms read *Not instrumented* and
  print no reading, no severity and no zero

#### Scenario: A device that has never reported shows the words, not a number

- **WHEN** a device has been fitted in that school and no reporting interval has elapsed
- **THEN** the device, its room and the school read NO REPORT YET and print no reading

#### Scenario: The first interval replaces the words with a status

- **WHEN** the first reporting interval for a fitted device lands
- **THEN** its status is derived from that reading and NO REPORT YET is no longer shown for it

## ADDED Requirements

### Requirement: A school's floor plan is uploaded as a file and validated before anything is created

The platform SHALL accept a school's floor plan as a file, chosen in the onboarding sequence, of
format `szs-floor-plan/1`. The file SHALL name the school it is for and SHALL state, for every
block, its footprint outline, its floor count and its floor-to-floor height, and, for every level,
its elevation and every room's kind and polygon. The build SHALL NOT carry a staged package, so a
third school can only be onboarded from a file. The platform SHALL validate the file before it
creates a single room, and on any failure SHALL refuse it, list every problem found, and create
nothing. The file SHALL be refused when:

- it is larger than the stated size limit, or is not JSON;
- its format is not `szs-floor-plan/1`;
- it names a school other than the one being onboarded, or one not in the roster;
- its plan identifier belongs to a different school in the roster;
- a field falls outside the stated bounds: a block count, a floor count, rooms per level,
  vertices per polygon, a label's length, or a non-finite number;
- a room kind is not in the taxonomy;
- a room is outside its outline, reaches into a courtyard, overlaps another room on its level,
  or is smaller than the minimum area — on every level, not only the first;
- the levels are not exactly one through the declared floor count.

This is the upload the retired requirement anticipated: *if packages later become uploadable,
the digest requirement comes back with them.* Rooms are stated rather than cut, because a file a
contractor hands over describes its building. A programme plus the name of a function in this
codebase does not.

#### Scenario: The prepared file validates

- **WHEN** `qa/package-validity.mjs` runs
- **THEN** `onboarding/radin-mas-primary.floorplan.json` is read from disk and validates for
  Radin Mas Primary School, and the gate fails if it does not

#### Scenario: The build carries no staged package

- **WHEN** `qa/package-validity.mjs` runs
- **THEN** it fails if any package the build carries is not installed at boot

#### Scenario: A file for another school is refused

- **WHEN** a floor plan file naming one school is uploaded while onboarding another
- **THEN** it is refused, both schools are named, and nothing is created

#### Scenario: A room outside its outline on an upper level is refused

- **WHEN** a file states a room on level three whose corner lies outside its block's outline
- **THEN** it is refused, the block, level and room are named, and nothing is created

#### Scenario: A file that is not a floor plan is refused in words

- **WHEN** a file that is not JSON, or is JSON of another format, is chosen
- **THEN** the onboarding sequence says so in a sentence and offers no create control

#### Scenario: The prepared file regenerates byte for byte

- **WHEN** `npm run floor-plan` is run from an unchanged source programme
- **THEN** the file it writes is byte-identical to the committed file

#### Scenario: Both modes reach the same verdict

- **WHEN** the same file is uploaded in DEMO and in LIVE
- **THEN** both accept or refuse it with the same problems, and in LIVE the API validates the
  file again itself before it installs anything

### Requirement: A package declares every file it contains and the digest of each one

A package SHALL carry a manifest listing each of its files with that file's sha256 digest,
together with its block, room and device counts, and validation SHALL reject the package
when a digest does not match the file it names or a declared count disagrees with the
geometry the package actually holds.

Without digests a package is a folder somebody can edit between rehearsals, and the first
anyone would know of it is an onboarding that produces a different school on stage from the
one that was tested. A digest turns that failure into a failed verification run on a
laptop.

Restored in its original words now that packages are uploadable. The floor plan file has one
part, `plan`, and its digest is taken over that part's canonical form (keys sorted, no
whitespace), so a file re-indented by an editor still verifies and a changed value does not.

#### Scenario: An edited file without an updated manifest is rejected

- **WHEN** one value in a floor plan file's plan is changed and the manifest is left alone
- **THEN** validation fails, names the part whose digest no longer matches, and creates
  nothing

#### Scenario: A re-indented file still verifies

- **WHEN** a valid floor plan file is re-saved with different indentation
- **THEN** its digest still matches and it validates

#### Scenario: A declared count that disagrees with the geometry is rejected

- **WHEN** a file's manifest declares a room count other than the number of rooms its
  levels hold
- **THEN** validation fails and states both figures

### Requirement: A school onboarded from a floor plan file starts with no devices

Onboarding from a floor plan file SHALL create the school's blocks, levels and rooms and SHALL NOT
create any device, alarm, work order or maintenance visit. Devices SHALL arrive only when they are
fitted, one at a time, through the same device command every other school uses. Onboarding SHALL
leave every already onboarded school's registry, readings, open alarms and open work orders
unchanged.

The floor plan describes a building; the devices are an installation. Deriving an installation
from a building would put a hundred-odd devices on screen that nobody fitted, and would make the
room-by-room fitting the presenter is about to show a pretence.

#### Scenario: The created school holds rooms and no device

- **WHEN** the prepared file is uploaded for Radin Mas Primary School and creation is
  confirmed
- **THEN** the store holds its blocks and rooms, and zero devices, alarms, work orders and
  visits for it

#### Scenario: The first dragged device instruments its room

- **WHEN** a sensor type is fitted to one room of the created school
- **THEN** that room is instrumented, holds exactly that device, and no other room changed

#### Scenario: Onboarding from a file moves nothing elsewhere

- **WHEN** `qa/determinism.mjs` uploads the prepared file into a running platform
- **THEN** every already onboarded school's registry hashes to what it hashed before

## REMOVED Requirements

### Requirement: A package ships inside the build and is validated before anything is created

**Reason**: Superseded by upload. The requirement existed because a package was a module compiled
into the bundle, and that stopped being true when the third school's floor plan became a file
uploaded on stage (Ray, 29 September 2026). Its checks survive in *A school's floor plan is
uploaded as a file and validated before anything is created*, and its note on the digest
requirement is honoured by restoring that requirement.

**Migration**: The staged package moves out of `src/data/packages/` to
`onboarding/source/bukit-purmei.js`, and `onboarding/radin-mas-primary.floorplan.json` is generated
from it. The two packages installed at boot stay in the build and keep their cutters.
