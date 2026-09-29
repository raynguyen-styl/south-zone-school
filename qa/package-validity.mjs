/**
 * package-validity.mjs — every school package in the build is one somebody could onboard.
 *
 * **THE FILE THAT MATTERS MOST HERE IS THE ONE NOBODY HAS OPENED.** The two packages in the
 * build are installed at boot and would be seen on any rehearsal. The third school is a floor
 * plan file, `onboarding/radin-mas-primary.floorplan.json`, uploaded on stage in front of the
 * buyer — and until that moment nothing in the application has read a single line of it. A
 * fault in that file is a fault that surfaces for the first time in the room.
 *
 * So the file is read from disk and put through the same check the browser and the API run,
 * it must regenerate byte for byte from its source programme, and the build must carry no
 * package it does not install — the third school exists only through the upload. The packages
 * and the file are cut here, every block, every level, and checked for the four things that
 * are invisible on a floor plan at a hundredth scale and obvious at full size: a room
 * outside its building, a room in a courtyard, two rooms claiming the same corner, and a
 * room so small it draws as a sliver.
 *
 * It also checks the contract every device in the package will publish on, because a topic
 * that does not match is a device that silently never arrives anywhere.
 */

import process from 'node:process';
import { roomKind, ROOM_KINDS } from '../src/data/registry.js';
import { authoredPlans, INSTALLED_AT_BOOT, packageFor } from '../src/data/packages/index.js';
import { campusForPlan, campusById } from '../src/data/roster.js';
import { buildSite, siteProblems } from '../src/platform/plan/site.js';
import { buildRegistry, placedTypes } from '../src/platform/registry.js';
import { cutterNames, isCutter } from '../src/platform/plan/cutters.js';
import {
  matchesRollup, parseTopic, SENSOR_TYPES,
} from '../src/data/taxonomy.js';
import SOURCE from '../onboarding/source/bukit-purmei.js';
import { floorPlanText } from '../scripts/export-floor-plan.mjs';
import { checkStaged, stagedFloorPlan, stagedFloorPlanText } from './lib/stagedFloorPlan.mjs';

const SEED = 7;
/** A school with fewer rooms than this is a cut that collapsed, not a small school. */
const MIN_ROOMS = 40;
/** A wall of identical lines hides the one line that differs. The count printed is true. */
const MAX_SHOWN = 14;

const failures = [];

/**
 * Records a failure.
 * @param {string} rule which rule
 * @param {string} detail what was observed
 * @returns {void}
 */
function fail(rule, detail) {
  failures.push(`  ${rule}\n      ${detail}`);
}

const plans = authoredPlans();

if (plans.length < 2) {
  fail(
    'the build carries fewer than two packages',
    `found ${plans.length}. The brief asks for two schools onboarded and a third ready to `
    + 'onboard on stage.',
  );
}

// **NOTHING STAGED IN THE BUILD.** A package the build carries and does not install would be a
// third school onboardable without its file — the click the upload replaced.
for (const planId of plans) {
  if (!INSTALLED_AT_BOOT.includes(planId)) {
    fail(
      'the build carries a package it does not install',
      `"${planId}" is in the bundle and not installed at boot. The third school is onboarded `
      + 'from its floor plan file, not from the bundle.',
    );
  }
}

// --- the floor plan file the presenter uploads ------------------------------------
{
  const file = stagedFloorPlan();
  const verdict = checkStaged(file);
  if (!verdict.ok) {
    for (const p of verdict.problems) fail('the prepared floor plan file is refused', `${p.where}: ${p.what}`);
  } else {
    if (floorPlanText() !== stagedFloorPlanText()) {
      fail(
        'the prepared floor plan file is stale',
        'it is not what npm run floor-plan writes from onboarding/source/. Run it and commit the result.',
      );
    }
    if (plans.includes(verdict.pkg.id)) {
      fail('the prepared floor plan is also in the build', `"${verdict.pkg.id}" is a package in the bundle.`);
    }
    // THE FILE DRAWS THE SCHOOL THE PROGRAMME CUT: the same rooms under the same ids, so a
    // room, a topic and a work order name the same place whichever way it was built.
    const site = buildSite(verdict.pkg, { roomKind });
    const cut = buildSite(SOURCE, { roomKind });
    const same = site.rooms.length === cut.rooms.length
      && site.rooms.every((r, i) => r.id === cut.rooms[i].id && r.area === cut.rooms[i].area);
    if (!same) {
      fail(
        'the prepared floor plan numbers its rooms differently from its programme',
        `the file builds ${site.rooms.length} rooms, the programme cuts ${cut.rooms.length}, `
        + 'and their ids or areas differ.',
      );
    }
    if (site.rooms.length < MIN_ROOMS) {
      fail('the prepared floor plan is too small', `${site.rooms.length} rooms, fewer than ${MIN_ROOMS}.`);
    }
    const empty = buildRegistry({
      campusId: file.schoolId, pkg: verdict.pkg, seed: SEED, fitted: false,
    });
    if (empty.devices.length !== 0 || empty.rooms.some((r) => r.instrumented)) {
      fail('a school onboarded from its floor plan is not empty', `${empty.devices.length} devices were derived.`);
    }
    console.log(
      `  ${file.schoolId} (floor plan file) → ${verdict.summary.cluster} · `
      + `${verdict.summary.blocks} blocks, ${verdict.summary.levels} levels, `
      + `${verdict.summary.rooms} rooms, no device`,
    );
  }
}

for (const planId of plans) {
  const pkg = packageFor(planId);

  // --- the school it belongs to ---------------------------------------------
  const campusId = campusForPlan(planId);
  if (!campusId) {
    fail(
      'a package belongs to no school',
      `"${planId}" is carried by no entry in the roster's package map, so nothing could `
      + 'ever install it.',
    );
    continue;
  }
  const campus = campusById(campusId);

  // --- the package's own shape ----------------------------------------------
  for (const field of ['id', 'source', 'provenance', 'centre', 'northDeg', 'footprint', 'blocks']) {
    if (pkg[field] === undefined) fail(`package "${planId}" has no ${field}`, 'required field');
  }
  if (!/OpenStreetMap|ODbL/i.test(pkg.source ?? '')) {
    fail(
      `package "${planId}" does not attribute its footprint`,
      'the outlines are somebody else\'s data and the screen has to say whose.',
    );
  }
  if (!/generated|representative|synthetic/i.test(pkg.provenance ?? '')) {
    fail(
      `package "${planId}" does not say its rooms are generated`,
      'a real footprint with no such sentence reads as a surveyed floor plan.',
    );
  }

  for (const block of pkg.blocks) {
    if (!isCutter(block.cut)) {
      fail(
        `package "${planId}" block ${block.letter} names an unknown cutter`,
        `"${block.cut}" — the cutters are ${cutterNames().join(', ')}`,
      );
    }
    if (!Number.isInteger(block.floors) || block.floors < 1) {
      fail(`package "${planId}" block ${block.letter} has no floors`, String(block.floors));
    }
  }

  // --- the geometry ----------------------------------------------------------
  for (const problem of siteProblems(pkg, { roomKind })) {
    fail(`package "${planId}" geometry`, problem);
  }

  const site = buildSite(pkg, { roomKind });
  if (site.rooms.length < MIN_ROOMS) {
    fail(
      `package "${planId}" produced ${site.rooms.length} rooms`,
      `fewer than ${MIN_ROOMS} means a cut collapsed rather than a school being small.`,
    );
  }

  const ids = new Set();
  for (const room of site.rooms) {
    if (ids.has(room.id)) {
      fail(`package "${planId}" has two rooms with one id`, room.id);
    }
    ids.add(room.id);
  }

  // --- the devices and their topics -----------------------------------------
  const registry = buildRegistry({ campusId, pkg, seed: SEED });
  if (registry.devices.length === 0) {
    fail(`package "${planId}" instruments nothing`, 'no device was placed at any room.');
  }

  for (const device of registry.devices) {
    const parsed = parseTopic(device.topic);
    if (parsed === null) {
      fail(
        `package "${planId}" built a topic that matches no pattern`,
        `${device.topic} — a publisher would send it and no subscriber would ever see it.`,
      );
      continue;
    }
    if (parsed.parts.schoolId !== campusId) {
      fail(
        `package "${planId}" published under another school`,
        `${device.topic} names "${parsed.parts.schoolId}", not "${campusId}"`,
      );
    }
    if (!matchesRollup(device.topic)) {
      fail(
        `package "${planId}" built a topic the portfolio cannot reach`,
        `${device.topic} is not matched by the roll-up wildcard, so this device would need `
        + 'its own integration.',
      );
    }
  }

  // --- what a room kind promises, the school delivers -------------------------
  for (const room of registry.rooms) {
    if (!room.instrumented) continue;
    const expected = roomKind(room.kind).types;
    const got = registry.devices.filter((d) => d.roomId === room.id).map((d) => d.type);
    for (const type of expected) {
      if (!got.includes(type)) {
        fail(
          `package "${planId}" part-instrumented a room`,
          `${room.id} is a ${room.kind} and has no ${type}. Half a washroom — flow but no `
          + 'ammonia — looks like a working sensor reporting nothing wrong.',
        );
      }
    }
  }

  const levels = new Set(registry.rooms.map((r) => `${r.blockId}:${r.level}`));
  const expectedLevels = registry.blocks.reduce((n, b) => n + b.floors, 0);
  if (levels.size !== expectedLevels) {
    fail(
      `package "${planId}" lost a floor`,
      `${levels.size} floors have rooms; the blocks declare ${expectedLevels}.`,
    );
  }

  console.log(
    `  ${planId} → ${campus.cluster} · ${registry.blocks.length} blocks, `
    + `${site.rooms.length} rooms, ${registry.devices.length} devices`,
  );
}

// --- every declared sensor type is reachable somewhere ------------------------
//
// A type the taxonomy sheet promises and no package can place is a type the demonstration
// can never show, which is worse than a type the product does not claim.
const placed = new Set(placedTypes());
for (const type of SENSOR_TYPES) {
  if (!placed.has(type.id)) {
    fail(
      'a declared sensor type is placed nowhere',
      `"${type.id}" appears in no room kind, so no package can ever install one.`,
    );
  }
}

const kinds = new Set(ROOM_KINDS.map((k) => k.kind));
for (const planId of plans) {
  const pkg = packageFor(planId);
  for (const block of pkg.blocks) {
    for (const level of Object.keys(block.levels)) {
      const programme = block.levels[level];
      const entries = Array.isArray(programme)
        ? programme
        : Object.values(programme).flat().filter((x) => Array.isArray(x));
      for (const [kind] of entries) {
        if (!kinds.has(kind)) {
          fail(
            `package "${planId}" names an unknown room kind`,
            `block ${block.letter} level ${level} asks for "${kind}"`,
          );
        }
      }
    }
  }
}

if (failures.length > 0) {
  console.error(`\n${failures.length} package problem(s)\n`);
  console.error(failures.slice(0, MAX_SHOWN).join('\n\n'));
  if (failures.length > MAX_SHOWN) {
    console.error(`\n  ... and ${failures.length - MAX_SHOWN} more`);
  }
  console.error(
    '\nA package is a school. One that cuts wrong is a floor plan with a classroom in the '
    + 'car park, and the floor plan file is opened for the first time in front of the '
    + 'buyer.\n',
  );
  process.exit(1);
}

console.log(
  `\npackage-validity OK — ${plans.length} packages and the prepared floor plan file cut cleanly, every device reachable `
  + 'through the roll-up wildcard, every declared sensor type placeable.',
);
