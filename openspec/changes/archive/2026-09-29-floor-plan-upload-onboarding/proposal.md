# Proposal — floor-plan-upload-onboarding

## Why

Ray's direction of 29 September 2026: preparing a school to onboard means **producing its floor
plan as a file**. On stage the presenter clicks Radin Mas Primary School, uploads that file,
which creates Radin Mas Primary School **with no devices**, and then goes room by room
**dragging devices onto rooms**.

Today the third school is not prepared that way. Its package is a module compiled into the
bundle, and onboarding it is one click that installs the school with its devices already
derived from its rooms. The room sees a button do something they cannot inspect. `brief.md`
Part 02, *Only the floor plan changes from school to school*: "A new school onboards by
registering its devices and its floor plan — no new code." The upload is the floor plan half
and the dragging is the devices half, each done separately where the buyer can see it, and
neither needs a line of code.

## What Changes

- **A floor plan file for Radin Mas Primary School**, `onboarding/radin-mas-primary.floorplan.json`,
  outside the bundle. It describes the school in three dimensions as data: the OpenStreetMap
  footprint, every block with its floor count and floor-to-floor height, and every level with
  its elevation and every room's kind and polygon. It carries the school identifier it is for, a
  manifest with the sha256 of its plan body, and the block, level, room and device counts it
  declares. `npm run floor-plan` regenerates it byte for byte from its source programme.
- **BREAKING: the staged package leaves the bundle.** `src/data/packages/bukit-purmei.js` moves
  out of `src/` to become the file's source programme. The build carries two installed packages
  and no staged one, so onboarding a third school now needs the file.
- **Onboarding is an upload.** Activating a catalogue school opens the onboarding sequence with
  a file control. The file is read in the browser, checked by the shared validator (its format,
  its school, its digest, its declared counts, its geometry on every level), and the evidence
  card is computed from it before the confirm button is offered. Radin Mas Primary School is
  listed first in the catalogue as *Staged*, and any catalogue school accepts a floor plan file
  that names it.
- **An uploaded school starts empty.** Onboarding from a floor plan creates the school's blocks,
  levels and rooms with **no devices**. Every surface says *Not instrumented*, never *Normal* and
  never a zero.
- **Devices are dragged onto rooms.** At block and room altitude the side panel carries a palette
  of the twelve sensor types. Dropping one onto a room on the floor plan, or onto the room plan,
  fits that type to that room through the existing `addDevice` command, so the one-type-per-room
  rule and every other device check still apply, and a refusal is said in the panel. At room
  altitude, activating a palette entry with a click or a key does the same without dragging.
- **Both modes, one path.** The `onboard` command carries the uploaded package. In Demo the
  browser's platform validates and installs it. In Live the API runs the same validator on the
  body before it installs anything, and the command is a write that fails closed without the
  write token.

## What the buyer concludes

A school is a file and an afternoon. The building arrives from a floor plan the contractor
could export from its own drawings. The platform checks it before it creates anything and
refuses it with reasons if it is wrong. The school is honestly empty until the sensors are
fitted, and fitting a sensor is dragging it onto the room it goes in. It reports on its next
interval, with no report shown until then. Nobody opened an editor.

## What is real and what is simulated

- **Real:** the school's name, address, postal code, cluster and coordinates (from the roster,
  never from the file), and the building footprint (OpenStreetMap, ODbL, attributed in the file
  and on the session menu's licence row).
- **Authored:** everything inside the footprint — the blocks' floor counts, level heights, room
  kinds and room polygons. The file's `provenance` says so, and the validator refuses a file
  that does not.
- **Generated:** every reading a fitted device produces, in Demo by the in-browser generator and
  in Live by the API's producer.

## Out of scope

- Any three-dimensional renderer, or glTF/IFC output. The file is 3D as data. The screens still
  draw it flat, one level at a time, as the stack rules require. The school-package spec's glTF
  massing requirement stays unmet and is carried forward rather than claimed.
- Choosing a device's position inside a room by where it was dropped. Placement stays computed
  from the room's furniture, as it is for every other device.
- Persisting an uploaded school. In Demo it lives in the browser tab. In Live it lives in the
  API process, like device changes already do, and an API restart returns the estate to two
  schools. Storing uploaded packages in ClickHouse is a later change.
- Uploading a file to a school that is already onboarded, or editing blocks and rooms after
  onboarding.
- Converting CAD, DWG or IFC drawings into the file format.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `school-package`: a package reaches the platform as an uploaded floor plan file rather than a
  module in the bundle. The per-file digest requirement comes back in its original words. The
  file may state rooms level by level. A school onboarded from a file starts with no devices.
- `workspace-navigation`: activating a catalogue school opens an onboarding sequence that asks
  for the school's floor plan file.
- `device-management`: a sensor type can be dragged from the side panel onto a room to fit it.

## Impact

- New: `onboarding/radin-mas-primary.floorplan.json`, `onboarding/source/bukit-purmei.js` (moved
  from `src/data/packages/`), `scripts/export-floor-plan.mjs`, `src/platform/package/floorPlan.js`
  (parse, digest, convert), `src/platform/package/sha256.js`, `src/ui/devicePalette.js`,
  `qa/lib/stagedFloorPlan.mjs`.
- Changed: `src/data/packages/index.js` (no staged package), `src/data/roster.js` (the staged
  line's meaning), `src/platform/package/schema.js`, `src/platform/plan/site.js` (stated levels),
  `src/platform/registry.js` and `src/platform/platform.js` (install empty),
  `src/app/transport/demoTransport.js`, `api/index.js`, `src/ui/onboarding.js`,
  `src/ui/views/dashboard.js`, `src/styles/components.css`.
- Gates and tests that onboarded the staged package read the file instead: `package-validity`,
  `catalogue-silence`, `determinism`, `smoke`, `platform.test`, `devices.test`,
  `furniture.test`, `placement.test`. `smoke` uploads the file and drags a device.
- Docs: `docs/demo-run-of-show.md`, `README.md`.
