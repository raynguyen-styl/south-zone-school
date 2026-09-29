# Tasks — floor-plan-upload-onboarding

## 1. The floor plan file

- [x] 1.1 Move `src/data/packages/bukit-purmei.js` to `onboarding/source/bukit-purmei.js`, with a
      `floorHeightM` stated in it; drop it from `src/data/packages/index.js` and remove `STAGED`
- [x] 1.2 `src/platform/package/sha256.js`: pure sha256 over UTF-8, plus a canonical JSON
      serialiser (sorted keys, no whitespace)
- [x] 1.3 `scripts/export-floor-plan.mjs` and `npm run floor-plan`: cut every block and level of
      the source programme and write `onboarding/radin-mas-primary.floorplan.json` in format
      `szs-floor-plan/1` with manifest digest and counts, numbers arrays kept on one line
- [x] 1.4 Generate the file and commit it; confirm it is under the size limit

## 2. The platform

- [x] 2.1 `src/platform/plan/site.js`: a block with `storeys` returns its stated rooms;
      `siteProblems` checks every stated storey and that storeys are exactly 1…floors
- [x] 2.2 `src/platform/package/schema.js`: a block needs a known cutter or stated storeys
- [x] 2.3 `src/platform/package/floorPlan.js`: `checkFloorPlan(file, deps)` — shape, bounds and
      whitelist copy, identity, digest, counts, then `validatePackage`; returns verdict + package
- [x] 2.4 `buildRegistry({ fitted })` and `platform.install(campusId, pkg, { fitted })`; the
      `onboard` command installs with `fitted: false`
- [x] 2.5 Blocks carry `floorHeightM` through the site to the registry when stated

## 3. The hosts

- [x] 3.1 `src/data/packages/index.js`: `installPlan` records any plan id; `installedPlans()`
      still lists only authored ones
- [x] 3.2 `src/app/transport/demoTransport.js`: `onboard {campusId, floorPlan}` — refuse a
      school already online, run `checkFloorPlan`, install empty
- [x] 3.3 `api/index.js`: the same on the command route; body cap raised to the file limit
      after the write check; `bringUp` skips an install-log plan the build does not carry
- [x] 3.4 `src/data/roster.js`: the staged line's comment says it names a prepared file

## 4. The screens

- [x] 4.1 `src/ui/onboarding.js`: file control, size check, read, `checkFloorPlan`, computed
      evidence card (blocks, levels, rooms, devices in words, digest verified), *Create*, the done
      card and the persistence sentence
- [x] 4.2 `src/ui/views/dashboard.js`: catalogue *Staged* follows the roster's prepared line
- [x] 4.3 `src/ui/devicePalette.js`: the twelve types with marks; draggable; at room altitude
      buttons, suited types first, held types *Fitted*
- [x] 4.4 `src/ui/views/dashboard.js`: palette at block and room altitude; `dragover`/`drop` on
      the plan host resolving the room with `elementsFromPoint`; `addDevice`; the status line
- [x] 4.5 `src/styles/components.css`: palette and drop outline, from tokens only, both themes

## 5. Gates, tests, docs

- [x] 5.1 `qa/lib/stagedFloorPlan.mjs`: read the prepared file and build its package for Node
- [x] 5.2 `qa/package-validity.mjs`: validate the file; fail on any staged package in the build;
      fail if the file does not regenerate byte for byte
- [x] 5.3 `qa/catalogue-silence.mjs`: onboard from the file — zero devices and NOT_INSTRUMENTED;
      then fit one device — NO_DATA, and only that room instrumented
- [x] 5.4 `qa/determinism.mjs`, `test/platform.test.js`, `test/devices.test.js`,
      `test/furniture.test.js`, `test/placement.test.js`: use the file where they used `STAGED`
- [x] 5.5 `test/floorPlan.test.js`: sha256 against `node:crypto`; refusals for format, school,
      digest, counts, an upper-level room outside its outline, bounds; re-indented file passes;
      worst-case file timed
- [x] 5.6 `qa/smoke.mjs`: upload the file from the catalogue, create, open a room, drag a type
      onto it, and fit one by click
- [x] 5.7 `docs/demo-run-of-show.md` and `README.md`: where the file is and the new moves

## 6. Verification

- [x] 6.1 `npm run verify` — 18 source gates and the test suite green
- [x] 6.2 `npm run lint:undef` clean
- [x] 6.3 `npm run build` then `npm run verify:served` — 3 browser gates green against the bundle
- [x] 6.4 `npx openspec validate floor-plan-upload-onboarding --strict`
- [x] 6.5 Rule 7 walk: `docker compose up -d --build` on this machine; `verify:served` against
      :8300 (186 smoke checks, both themes, both sources, upload + drag + click fit); the API's
      onboard route exercised directly (no token 403, wrong school, edited file, create, twice,
      fit, fit twice). **Not done: a person walking it.** Uploading through the browser in Live
      mode against the deployed API was not walked; Ray to walk it before the pitch

## Found while building

- The overlap check could not see a room stated twice (identical polygons share every vertex),
  and the worst file the first bounds allowed took 21 s to check. Fixed in `site.js` (label
  point inside another room, a bounding-box prefilter, a 60-problem cap). The bounds came down to
  12 floors and 60 rooms per level, and the worst case now takes about 0.25 s.
- Recorded in design.md, decisions 2 and 3.

## Carried forward

- The evidence card's "names which side validated and how long it took" scenario was unmet
  before this change and is still unmet: the screen's only clock is `src/main.js`, and timing the
  validator needs a clock passed down to it.
- The glTF massing requirement in `school-package` remains unmet.
- Persisting an uploaded school across an API restart: a decision for Ray.
