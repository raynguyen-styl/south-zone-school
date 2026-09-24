# Tasks — dashboard-2d-and-ui-cleanup

Ray's list of 24 September 2026, built. Specs in `specs/`, decisions in `design.md`.

## 1. Selection and naming

- [x] 1.1 `src/ui/tabs.js`: the first area is `dashboard` / *Dashboard*; hints and module
      notes lose the word "twin". Verify: `grep -rn -i twin src/ui src/app src/data/sources.js`
      returns only code identifiers, no UI copy.
- [x] 1.2 `src/app/router.js`: add `level` to the selection (dropped with no school),
      `ALTITUDE.BLOCK`, and `up()` for the new altitude. Verify: new `test/router.test.js`
      round-trips `?school&block&level&room` and drops `level` without a school.
- [x] 1.3 `src/main.js`: activating the Dashboard area resets the selection to the island;
      `placeOf` emits crumbs for school, block and *Level N*, and the place itself is the last
      crumb. Verify: `?tab=operations&school=x` then Dashboard → address has no `school`.
- [x] 1.4 Copy: *Open its twin* → *Open on the dashboard* (onboarding, operations),
      `ENGINE_SENTENCE` "twin" → "roll-up", README table and address table. Verify: grep as 1.1
      plus `grep -n twin README.md` shows only the brief's term for the model.

## 2. The frame

- [x] 2.1 `src/ui/navbar.js`: the breadcrumb renders ancestors then the place as the final
      crumb with `aria-current="page"` at title weight; the session menu loses the control-board
      item and gains the composed source sentence under the data-source switch (`setSource`) and
      a nested `<details class="menu__credits">` — *Sources and licences* — filled by
      `setCredits`. Verify: menu shows three things and no board; `.menu__credits` lists four
      sources at every altitude.
- [x] 2.2 `src/ui/shell.js`: remove the chip, the elaboration paragraph, the credits button and
      `setActions`; the footer is the clock line alone. `src/data/sources.js` gains
      `SOURCE_WORD`; `src/app/source.js` gains `sourceWord()` and loses `sourceChip()`.
      Verify: `npm run lint:modes` passes; the clock line reads `Demo · 07:00:00 · 60× real time
      · every 10 min` in Demo and `Live · <host> · …` in Live.
- [x] 2.3 `src/styles/layout.css` / `components.css`: strip rules become the clock-line rule;
      floating-panel collapse rules, `twin__reset`, `shell__chip`, `shell__credits*` and
      `sourcesPanel` rules removed; `menu__credits` and `menu__note` rules added. Verify:
      `npm run lint:colours` passes and no selector in the stylesheets is orphaned
      (`grep -c` each removed class in `src/` is 0).

## 3. Geometry (pure, under `src/platform/plan/`)

- [x] 3.1 `furniture.js`: `furnish(room, { corridor })` — door edge nearest the corridor (else
      the longest edge), oriented frame, per-kind furniture for all ten kinds, named anchors.
      Verify: `test/furniture.test.js` — every room of every package furnishes without throwing,
      every item's corners are inside the polygon and ≥ 0.3 m from a wall, the same input gives
      byte-identical output, and no two kinds produce the same item set.
- [x] 3.2 `devicePlacement.js`: `placeDevices(devices, furnished)` — anchor preference per
      sensor type, greedy minimum separation, wall-slot fallback. Verify: `test/placement.test.js`
      — for every instrumented room of every package, every device gets a point inside the room
      and no two points are closer than the separation; a door contact lands on the door edge;
      a cubicle sensor lands on a cubicle.
- [x] 3.3 `src/data/deviceIcons.js`: twelve stroke paths keyed by sensor type; the module
      throws at load if a type in the taxonomy has no icon or an icon names no type. Verify:
      `node -e "import('./src/data/deviceIcons.js')"` loads; a deliberately removed key throws.

## 4. The plans (`src/ui/plan/`)

- [x] 4.1 `svg.js`: element helper, ring→path, viewBox fit, text-in-metres, the stale hatch
      pattern, the icon `<defs>`. Verify: used by all four plans; no hex literal
      (`npm run lint:colours`).
- [x] 4.2 `estatePlan.js`: island from `PLANNING_AREAS` with the projector; estate areas
      tinted; catalogue markers small with no plate; onboarded markers with crest, status ring,
      plate, name, severity word or *NO REPORT YET*, and an inspect control; plates separated
      when they collide, ground points fixed; every marker a keyboard-reachable control. Verify:
      `.pin` count equals the roster, two `[data-onboarded="true"]`, both severity words in
      `innerText`, Tab reaches a marker and Enter opens it.
- [x] 4.3 `sitePlan.js`: grounds, outlines, courtyards, pitches from the package footprint;
      each block as its level-one room cells tinted by status with label and word at its
      centroid; a body gesture and an inspect gesture per block; provenance caption. Verify: the
      two onboarded schools draw different plans from one module; block words match the panel.
- [x] 4.4 `floorPlan.js`: outline and courtyard hole, the chosen level's rooms tinted and
      worded (NORMAL quiet, STALE hatched, uninstrumented dashed); floor picker with each
      level's word; body and inspect gestures per room. Verify: `?school&block&level=3` opens
      on level 3; picking a level writes the address; a critical room reddens its level.
- [x] 4.5 `roomPlan.js`: walls, door arc on the corridor side, furniture from 3.1, devices
      from 3.2 as icon badges with status ring and label (type · reading or STALE · word);
      the generated-layout caption. Verify: a washroom shows cubicles and basins with the
      cubicle sensor on a cubicle and the door contact at the door; a stale device shows no
      value; every icon is a focusable control that selects its device.
- [x] 4.6 Build-key discipline: each plan is built when the place changes and `update()`d when
      a report arrives. Verify: open a room, count DOM nodes across three reports — unchanged;
      focus on an icon survives a report.

## 5. The Dashboard view and panel

- [x] 5.1 `src/ui/views/dashboard.js` replaces `twin.js`: mounts the stage and the fixed panel,
      chooses the plan by altitude, no collapse, no reset, no WebGL probe; panel header with
      *Places* / *Control board* tabs carried as `panel=board`. Verify: no `.dashboard__collapse`
      in the DOM; `?school=x&panel=board` opens the board beside the site plan.
- [x] 5.2 Places body: island → ranked onboarded rows and the catalogue with the staged school
      first; school → blocks worst first; block → every room on the chosen level worst first;
      room → devices worst first. Detail cards as today. Verify: a level with all-NORMAL rooms
      still lists every room; the staged school is the first catalogue row.
- [x] 5.3 Board in the panel: mounted once when the tab is chosen, kept across repaints,
      dropped when the tab changes; `onClose` returns to Places; inert in LIVE with its reason;
      `updateBoardButton` and the menu wiring in `main.js` removed. Verify: choose a target,
      wait three reports, target unchanged; switch to Live — tab still offered, tiles disabled.
- [x] 5.4 Delete `src/scene/*`; `npm uninstall three`; drop the chunk-size note in
      `vite.config.js`. Verify: `npm run build` succeeds and `dist/assets/*.js` total is under
      400 kB; `grep -rn "from 'three'" src` is empty.
- [x] 5.5 Reduced motion: any transition on altitude or level change is zero under
      `prefers-reduced-motion`. Verify: the existing `@media (prefers-reduced-motion)` block
      covers the new classes.

## 6. Devices, Analysis, device detail

- [x] 6.1 `src/ui/scope.js`: the school scope control, writing `selection.school`. Verify:
      options are *All schools* plus every onboarded school, named from the roster; `npm run
      lint:campus-literals` passes.
- [x] 6.2 `src/ui/views/devices.js`: scope control in the panel row; installed list, groupings
      and heading follow the scope; Health panel gains the closed *Topic contract* disclosure
      built from `TELEMETRY_PATTERN` and `ROLLUP_WILDCARD` (new export in `taxonomy.js`).
      Verify: `npm run lint:topic-literals` passes; with the disclosure closed no `styl/fm/` is
      in `innerText`; opened, the pattern shows school and building before type.
- [x] 6.3 `src/ui/views/analysis.js`: scope control in the energy heading; figures, charts,
      window note and export follow the scope. Verify: scoping to one school changes the
      device count in the window note and the export carries `Scope:`.
- [x] 6.4 `src/ui/deviceDetail.js`: remove the integration disclosure. Verify: no
      `.detail__integration` in any detail; `grep -n detail__topic src` is empty.

## 7. Documents

- [x] 7.1 `CLAUDE.md`: rule 1 restated (the word in the clock line, the sentence in the menu,
      each figure's own qualifier); stack rule (SVG plans, no three.js); the verification
      paragraph's description of `attribution`. Verify: `grep -n "three.js" CLAUDE.md` is empty.
- [x] 7.2 `README.md` and `openspec/config.yaml` context: tab name, `src/ui/plan/`, stack line.
      Verify: `grep -n "src/scene" README.md` is empty.

## 8. Verification

- [x] 8.1 `qa/disclosure.mjs`: drop the two compact-clause phrases; keep the other nine.
      Verify: `npm run verify:built` passes; deleting `no sensor is installed` from
      `sources.js` fails it.
- [x] 8.2 `qa/attribution.mjs`: open the session menu and the *Sources and licences* row at
      the island, a school, a block and a room; four sources named at four altitudes; the
      generated-interior caption present at school, block and room without interaction.
- [x] 8.3 `qa/no-rendered-topics.mjs`: surfaces are island, school, block, room, devices,
      health, operations, analysis and the board opened via `panel=board` — none prints a topic;
      the health disclosure, opened, prints the pattern with `{schoolId}` and `{buildingId}`
      before `sensor/{type}`.
- [x] 8.4 `qa/smoke.mjs` rewritten: four tabs each carrying the data-source word with nothing
      opened and the sentence once the menu is opened; four altitudes drilled by clicking the
      plan (island → school → block → level → room); a floor picked; a room's devices drawn as
      icons with words; inspect leaves the altitude; both themes; the board from the panel tab
      firing an ammonia scenario and the room icon turning CRITICAL; live without an API saying
      so; onboarding the staged school from the catalogue and drilling its plan; no printed
      zero; no console error. Target: ≥ 40 checks.
- [x] 8.5 `qa/wcag-contrast.mjs`: add the plan's text pairs — the severity words on
      `--scene-slab` and `--map-land`, `--text-primary`/`--text-tertiary` on `--scene-slab`,
      the STALE word on the stale tint. Verify: `npm run lint:contrast` passes in both themes.
- [x] 8.6 `npm run verify` — 18 gates and every test (target 112 + the new furniture,
      placement and router tests, ≥ 130). `npm run build && npm run verify:served` — 3 browser
      gates. Then rule 7: `docker compose up -d --build`, both modes, every board tile, onboard
      the third school, both themes, all four altitudes.

## 9. Carried forward, not built here

- The Severity / Energy / Occupancy lenses, replay, the fixed alert band and the washroom
  cluster remain requirements in `school-twin-3d` with no implementation, as they were before
  this change. **Blocked on Ray:** whether they are wanted on the 2D dashboard at all, or
  should be removed from the spec.
- The attribution row in the session menu (design D8) is an interpretation of *get rid of
  the Credit* that keeps the ODbL and Singapore Open Data Licence obligations met.
  **Blocked on Ray** for confirmation; if the row is to go, that decision needs someone who
  can sign for the compliance risk.
