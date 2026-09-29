# Design — floor-plan-upload-onboarding

## Context

The third school, Radin Mas Primary School, is staged today as `src/data/packages/bukit-purmei.js`:
a footprint, a per-level room programme and a cutter name, compiled into the bundle and installed
by one click that also derives its devices from its rooms (`src/platform/registry.js`). Ray's
direction of 29 September 2026 separates the two halves of `brief.md` Part 02, *Only the floor
plan changes from school to school*. The floor plan arrives as a file the presenter uploads, the
school is created empty, and the devices are fitted room by room by dragging.

Most of what that needs already exists and is shared by both hosts: the `onboard` command already
carries a package in its arguments (`platform.apply({name: 'onboard', args: {campusId, pkg}})`),
`validatePackage` already runs in the browser and in the API, and `addDevice` already enforces
one type per room, the label limit and the settings bounds. This change adds the file, the upload,
the empty install and the drag. It does not add a second path through any of them.

## Goals / Non-Goals

**Goals**

- A floor plan file for Radin Mas Primary School that a person can open, read, and hand over, which
  describes every block, level and room, and which the build does not carry.
- Upload → validate → evidence card → create, in both modes, through the one `onboard` command.
- The created school holds blocks, levels and rooms and no device, and says *Not instrumented*.
- A sensor type dragged onto a room is fitted to that room through `addDevice`.

**Non-Goals**

- A three-dimensional renderer or glTF/IFC output (stack rule: inline SVG, no WebGL).
- Drop position as device position. `src/platform/plan/devicePlacement.js` places devices from the
  room's furniture, and a dropped device is placed the same way.
- Persisting an uploaded school across a reload (Demo) or an API restart (Live).

## Decisions

### 1. The file: `szs-floor-plan/1`, JSON, with every room stated level by level

```json
{
  "format": "szs-floor-plan/1",
  "schoolId": "radin-mas-primary",
  "manifest": {
    "files": [{ "name": "plan", "sha256": "<64 hex>" }],
    "counts": { "blocks": 6, "levels": 24, "rooms": 0, "devices": 0 }
  },
  "plan": {
    "id": "bukit-purmei",
    "source": "OpenStreetMap relation …, ways … (ODbL), converted to metres",
    "provenance": "… Synthetic layout inside it — rooms, their use and their sensors are a representative arrangement …",
    "centre": { "lng": 103.82, "lat": 1.27 }, "northDeg": 270,
    "footprint": { "grounds": [], "outlines": {}, "courtyards": [], "pitches": [] },
    "blocks": [{
      "letter": "a", "label": "Block A · Five-storey block", "outline": "tower",
      "floors": 5, "floorHeightM": 3.6,
      "storeys": [
        { "level": 1, "elevationM": 0,
          "rooms": [{ "kind": "corridor", "polygon": [[x, y]], "anchor": [x, y] }] }
      ]
    }]
  }
}
```

It is **3D as data**. Plan polygons are in metres on the footprint's frame, and each storey has an
elevation, so the file describes the extruded building. The screens draw it flat, one level at a
time, as they draw every school. `floorHeightM` and `elevationM` are validated (finite, rising by
level) and carried on the registry's blocks. **Nothing draws them yet**, and this is said here so
a later change does not assume a massing view exists.

**Rooms are stated, not programmed.** A block in the file carries `storeys` and no `cut`. The
file is what a contractor would export from its own drawings. A programme plus a cutter name only
makes sense to this codebase. `scripts/export-floor-plan.mjs` produces the file by running the
existing cutters over the source programme (`onboarding/source/bukit-purmei.js`, moved out of
`src/`), so Radin Mas draws exactly as it did when it was staged. Rooms are listed in id order —
corridor, staircases, the rest — and the platform numbers them `{letter}{level}-{nn}-{kind}` in
file order, so room ids, topics and anything that names a room are unchanged from the staged
package.

**The manifest restores the digest requirement** in the words `school-package` recorded before it
was retired. Now that there is an upload, "somebody edited a folder between rehearsals" is again a
failure a digest can turn into a refusal. The file has one part, `plan`, so the manifest lists one
entry. The digest is sha256 over a canonical serialisation of `plan` (keys sorted, no whitespace),
so re-indenting the file does not break it and changing any value does. The declared counts are
checked against what the storeys hold.

*Alternatives rejected.* **Upload the existing module shape (programme + cutter name).** It is
cheaper, since there is no stated-room path. But it asks a buyer to believe a file that names a
function in our source is "their floor plan", and it only validates level one's geometry. **glTF.**
The platform cannot read it without a 3D renderer, which the stack rules forbid, and a plan with no
room kinds is no use to the rule engine. **A byte digest of the whole file.** Any editor that
re-saves the file would break it, which would be a refusal on stage for no fault.

### 2. One pure module turns the file into a package: `src/platform/package/floorPlan.js`

`checkFloorPlan(file, deps)` returns the same `Verdict` shape `validatePackage` does, plus the
package it built:

1. **Shape first, from a whitelist.** It checks the format string, then `schoolId`, `manifest` and
   `plan`. Only known fields are copied into the package, every number must be finite, and
   polygons are arrays of 3–64 `[x, y]` pairs. Bounds: at most 26 blocks, 12 floors per block and
   60 rooms per storey; letters `a`–`z`; labels at most 60 characters with no control characters.
   An uploaded file is untrusted input, and nothing from it reaches a registry without passing
   through this copy.
2. **Identity.** `schoolId` must be in the roster and must be the school being onboarded. The
   plan id must be a well-formed identifier and must not be one that the roster gives to a
   different school. A plan id that no school carries is taken as this school's, so any catalogue
   school can accept a file that names it. Name, address, cluster and coordinates are never read
   from the file.
3. **Digest and counts** (decision 1).
4. **Everything else is `validatePackage`**: provenance, attribution, outlines, and `siteProblems`.

`sha256` is a small pure-JS implementation in `src/platform/package/sha256.js`, not
`crypto.subtle`. That keeps the check synchronous and identical in both hosts. It also avoids a
refusal on a deployment served over plain HTTP, where `crypto.subtle` does not exist. A test
checks it against `node:crypto` on the file and on known vectors.

The limit on the file's size, 1 MiB (the nginx default body limit, and far above the 37 KB this
file weighs), is a named constant in that module. The browser checks `File.size`
before reading, and the API reads `/api/command` bodies up to that size instead of 64 KB. The
route still refuses before reading a body that lacks the write token.

### 3. `site.js` understands stated storeys

`floorRooms(block, level)` returns a stated storey's rooms when the block has `storeys`, and cuts
otherwise. `siteProblems` checks containment, courtyards, minimum area and overlap on **every**
stated storey rather than only level one, because stated storeys can differ where cut ones cannot.
It also requires the storeys to be exactly levels 1…floors, each once. The cutter path is
unchanged, so the two installed schools cut byte-identically.

Found while testing: the cut overlap test (a vertex strictly inside a neighbour) cannot see a
room a file states twice, because identical polygons share every vertex. So on a stated storey
a room whose label point lies inside another non-corridor room also overlaps it. Every pair is
first compared by bounding box, and the check stops at 60 problems with a sentence saying so.
Without those two, the worst file the first bounds allowed took 21 seconds to check. That is 21
seconds of a blocked API event loop for anyone holding the write token.

### 4. Onboarding from a file installs rooms and no devices

`platform.install(campusId, pkg, { fitted })` passes `fitted` to `buildRegistry`. Boot installs
use the default, `fitted: true`, so the two installed schools are unchanged. The `onboard` command
installs with `fitted: false`: blocks and rooms, with capacity drawn per room from the school's
own stream, and no devices. The roll-up of a school with no devices is already `NOT_INSTRUMENTED`
(`src/platform/rollup.js`), so the school reads *Not instrumented*, never *Normal* and never a
zero. It gets no maintenance rounds until a room of a round's kind is instrumented, because
`src/data/schedule.js` already draws rounds only for instrumented rooms. The first device dragged
in makes its room instrumented through the existing `rebuild` in `src/platform/devices.js`, and
the school reads *No report yet* until that device's first report.

*Alternative rejected.* **Keep derived devices and let the presenter remove the unwanted ones.**
That is the opposite of what was asked, and it would put a hundred-odd devices on screen that
nobody fitted.

### 5. The command carries the file; both hosts check it the same way

`send('onboard', { campusId, floorPlan })`. In Demo, `demoTransport` refuses a school that is
already online and runs `checkFloorPlan`. It then marks the plan installed and applies
`onboard` with the built package. In Live, `api/index.js` does the same after `mayWrite`, so a
client that skipped its own check gets nothing past the API. The onboarding screen runs the same
function before it offers *Create*. The build carries no staged package, so
`src/data/packages/index.js` loses `STAGED`, and `installPlan` records an installed plan id
whether or not the build authored it. `installedPlans()` still lists only authored plans, which
is what boot installs.

Live restart: `bringUp` replays the `installs` log, and a plan id the build does not carry is now
skipped with a log line rather than thrown on. The onboarding screen's persistence sentence says
that an uploaded school lasts until the API restarts.

### 6. Dragging a sensor type onto a room: `src/ui/devicePalette.js`

At block and room altitude the side panel shows **Fit a device**, a palette of the twelve types,
each with its existing mark (`src/ui/deviceMark.js`) and its label. At room altitude the types the
room's kind reports come first, and a type the room already holds reads *Fitted* and is not
offered. Each entry is draggable and puts `application/x-szs-sensor-type` on the drag.

The dashboard listens on `planHost` once. On `dragover` it finds the room under the pointer with
`elementsFromPoint`, so the pixel-sized marker overlay above the SVG does not swallow the drop: a
`[data-room]` group at block altitude, and the room on screen at room altitude. It accepts the
drop only if there is one, and marks it `data-drop="true"`, which the stylesheet draws as a thick
solid accent edge from tokens, unlike the dashed edge of a room with no device. On `drop` it sends `addDevice {campusId, roomId, type}`. At room
altitude the new device is selected, so its detail (*No report yet*) is what the reader sees. At
block altitude the panel says which device was fitted to which room. A refusal is the platform's
own sentence, shown in the palette's `role="status"` line.

**Not only by dragging** (WCAG 2.2 SC 2.5.7, AA). At room altitude every palette entry is a button,
and a click or Enter/Space fits it to the room on screen. *Add a device* and its form remain. At
block altitude the entries are drag handles, and the panel says that opening a room fits a device
without dragging.

The palette is shown for any online school, because a view that asked "is this the uploaded
school" would be the rule-3 defect `qa/no-campus-literals.mjs` exists to catch.

## What is simulated or stubbed

- Everything inside the footprint in the file is authored, and the file's `provenance` says so.
- Readings from dragged-in devices are generated (Demo) or come from the API's producer (Live).
- `floorHeightM` / `elevationM` are carried and validated, and nothing draws them.
- The *Staged* word in the catalogue now means "a floor plan file is prepared for this school",
  from the roster line that names its plan id. The build cannot know whether the presenter has
  the file on their laptop.

## Definition of Done criteria served

- **2. Second-school onboarding with zero new code.** It is demonstrated by the upload itself. The
  file is outside the bundle, the build carries no staged package (`qa/package-validity.mjs`
  asserts it), and the evidence card's counts are computed from the file by the validator.
- **3. A silent sensor never renders as a zero.** The empty school reads *Not instrumented*. A
  dragged-in device reads *No report yet* until its first report. `qa/catalogue-silence.mjs`
  asserts both through the real platform.
- **5. WCAG AA, severity as a word.** The palette has a non-drag path, and the drop highlight is
  an outline plus the room's name in the status line, not a colour alone.

## Risks / Trade-offs

- **Untrusted input.** The upload is parsed by `JSON.parse` (no code execution) and copied
  through a whitelist with bounds, and the API requires the write token before reading a body.
  The larger body cap (1 MiB) applies only after that check. A malicious file can at worst be
  refused. *Uncertainty stated:* the bounds are judgements about a school, not a proof against
  every expensive geometry. The prepared file's six blocks each pushed to 12 floors × 60
  rooms are checked in about a quarter of a second, and `test/floorPlan.test.js` fails above two.
- **The presenter needs the file on the machine.** The file is in the repository at
  `onboarding/radin-mas-primary.floorplan.json`, and `docs/demo-run-of-show.md` says where to get
  it before the pitch.
- **HTML5 drag and drop does not work on touch.** On a tablet the room-altitude click path is the
  way in, and it is always there.

## Migration

None for data. The two installed schools are unchanged byte for byte (`qa/determinism.mjs`). An
old Live install-log row naming `bukit-purmei` is skipped on restart instead of reinstalled.

## Open Questions

None blocking. Whether an uploaded school should survive an API restart, by storing the file in
ClickHouse, is a later decision for Ray.
