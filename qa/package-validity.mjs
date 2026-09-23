/**
 * package-validity.mjs — every school package in the build is one somebody could onboard.
 *
 * **THE PACKAGE THAT MATTERS MOST HERE IS THE ONE NOBODY HAS OPENED.** Two of the three are
 * installed at boot and would be seen on any rehearsal. The third is installed on stage, in
 * front of the buyer, at the climax of the demonstration — and until that moment nothing in
 * the application has read a single line of it. A geometry fault in that file is a fault
 * that surfaces for the first time in the room.
 *
 * So all three are cut here, every block, every level, and checked for the four things that
 * are invisible on a floor plan at a hundredth scale and obvious at full size: a room
 * outside its building, a room in a courtyard, two rooms claiming the same corner, and a
 * room so small it draws as a sliver.
 *
 * It also checks the contract every device in the package will publish on, because a topic
 * that does not match is a device that silently never arrives anywhere.
 */

import process from 'node:process';
import { roomKind, ROOM_KINDS } from '../src/data/registry.js';
import { authoredPlans, INSTALLED_AT_BOOT, packageFor, STAGED } from '../src/data/packages/index.js';
import { campusForPlan, campusById } from '../src/data/roster.js';
import { buildSite, siteProblems } from '../src/platform/plan/site.js';
import { buildRegistry, placedTypes } from '../src/platform/registry.js';
import { cutterNames, isCutter } from '../src/platform/plan/cutters.js';
import {
  matchesRollup, parseTopic, SENSOR_TYPES,
} from '../src/data/taxonomy.js';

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

if (plans.length < 3) {
  fail(
    'the build carries fewer than three packages',
    `found ${plans.length}. The brief asks for two schools onboarded and a third ready to `
    + 'onboard on stage.',
  );
}

if (STAGED.length === 0) {
  fail(
    'no package is staged',
    'every authored package is installed at boot, so the onboarding demonstration has '
    + 'nothing to onboard.',
  );
}

for (const planId of STAGED) {
  if (INSTALLED_AT_BOOT.includes(planId)) {
    fail(
      'a staged package is also installed at boot',
      `"${planId}" is in both lists. It would already be on screen when the presenter `
      + 'offers to add it.',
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
    + 'car park, and the staged package is opened for the first time in front of the '
    + 'buyer.\n',
  );
  process.exit(1);
}

console.log(
  `\npackage-validity OK — ${plans.length} packages cut cleanly, every device reachable `
  + 'through the roll-up wildcard, every declared sensor type placeable.',
);
