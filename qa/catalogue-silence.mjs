/**
 * catalogue-silence.mjs — a school with no package carries no telemetry at all.
 *
 * **ONE PIN CARRYING AN INVENTED STATUS IS ENOUGH TO DISCREDIT EVERY NUMBER BESIDE IT.**
 * Forty-six of the forty-eight schools on the estate map are under contract and are not
 * instrumented. They are real schools, at their real coordinates, under their real badges,
 * and no device exists at any of them. The moment one of them shows a reading, a severity, a
 * count or a trend, the product is claiming an installation that does not exist — and a
 * buyer who catches one such pin is entitled to distrust the other two.
 *
 * The rule is easy to hold and easy to break by accident: a default, a fallback, a
 * "helpful" zero in a renderer. So it is checked here against the real platform rather than
 * trusted to a convention.
 */

import process from 'node:process';

import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { campusForPlan, CAMPUSES } from '../src/data/roster.js';
import { checkStaged, stagedFloorPlan } from './lib/stagedFloorPlan.mjs';
import { STATUS } from '../src/platform/rollup.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const START = Date.UTC(2026, 8, 22, 23, 0, 0);
const TICKS = 24;
const MAX_SHOWN = 12;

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

const platform = createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs: START });
for (const planId of installedPlans()) {
  platform.install(campusForPlan(planId), packageFor(planId));
}
for (let i = 0; i < TICKS; i += 1) platform.tick(START + i * INTERVAL_MS);

const online = new Set(platform.installed());
const silent = CAMPUSES.filter((c) => !online.has(c.id));

if (silent.length === 0) {
  fail(
    'every school in the roster is instrumented',
    'the estate map has no catalogue left, so the demonstration cannot make the argument '
    + 'that the other forty-six are one package away.',
  );
}

// --- no device, anywhere, for a school with no package ------------------------
const byCampus = new Set();
for (const state of platform.devices().values()) byCampus.add(state.device.campusId);

for (const campus of silent) {
  if (byCampus.has(campus.id)) {
    fail(
      'a school with no package has devices',
      `${campus.id} is not onboarded and the platform holds devices for it. That is a claim `
      + 'that a school is instrumented when no device exists there.',
    );
  }
  if (platform.registryOf(campus.id) !== null) {
    fail(
      'a school with no package has a registry',
      `${campus.id} is not onboarded and has blocks and rooms.`,
    );
  }
  if (platform.rollUp(campus.id) !== null) {
    fail(
      'a school with no package rolls up to a status',
      `${campus.id} is not onboarded and the roll-up returned something. A view would draw `
      + 'that as a severity.',
    );
  }
}

// --- no alarm and no work order, either -----------------------------------------
for (const alarm of platform.alarms.all()) {
  if (!online.has(alarm.campusId)) {
    fail(
      'an alarm exists at a school with no package',
      `${alarm.id} names ${alarm.campusId}, which has no devices to raise it.`,
    );
  }
}
for (const wo of platform.workOrders.all()) {
  if (!online.has(wo.campusId)) {
    fail(
      'a work order exists at a school with no package',
      `${wo.id} names ${wo.campusId}, which has nothing to do work on.`,
    );
  }
}

// --- the staged school: silent, then empty, then one device with no report yet -------
//
// **ONBOARDED FROM ITS FLOOR PLAN FILE, IT HAS ROOMS AND NO DEVICE**, and says so: not
// instrumented, never normal and never a zero. The first device dragged in has no report and
// says that; only a report gives it a status.
const floorPlan = stagedFloorPlan();
const stagedSchool = floorPlan.schoolId;
if (online.has(stagedSchool)) {
  fail(
    'the staged school is already onboarded',
    `${stagedSchool} would already be on screen when the presenter offers to add it.`,
  );
} else {
  const checked = checkStaged(floorPlan);
  const verdict = checked.ok
    ? platform.apply({
      name: 'onboard', args: { campusId: stagedSchool, pkg: checked.pkg }, actor: 'gate', at: START,
    })
    : { ok: false, sentence: checked.problems.map((p) => p.what).join(' ') };
  const registry = platform.registryOf(stagedSchool);
  if (!verdict.ok || !registry) {
    fail('the staged school could not be onboarded from its file', verdict.sentence ?? 'no registry');
  } else {
    if (registry.devices.length !== 0) {
      fail(
        'a school onboarded from its floor plan came with devices',
        `${registry.devices.length} devices exist that nobody fitted.`,
      );
    }
    const end = START + TICKS * INTERVAL_MS;
    platform.tick(end);
    const empty = platform.rollUp(stagedSchool).school.status;
    if (empty !== STATUS.NOT_INSTRUMENTED) {
      fail('a school with no device is not NOT_INSTRUMENTED', `${stagedSchool} rolled up as ${empty}.`);
    }
    if (platform.alarms.all().some((x) => x.campusId === stagedSchool)
      || platform.workOrders.all().some((x) => x.campusId === stagedSchool)
      || platform.visits(stagedSchool).length > 0) {
      fail('a school with no device holds an alarm, a work order or a visit', stagedSchool);
    }

    // THE FIRST DEVICE, DROPPED ON ONE WASHROOM.
    const washroom = registry.rooms.find((r) => r.kind === 'washroom');
    const added = platform.apply({
      name: 'addDevice',
      args: { campusId: stagedSchool, roomId: washroom.id, type: 'washroom-air' },
      actor: 'gate',
      at: end,
    });
    const after = platform.registryOf(stagedSchool);
    if (!added.ok || after.devices.length !== 1) {
      fail('a device dropped on a room was not fitted', added.sentence ?? `${after.devices.length} devices`);
    } else {
      const instrumented = after.rooms.filter((r) => r.instrumented).map((r) => r.id);
      if (instrumented.length !== 1 || instrumented[0] !== washroom.id) {
        fail('fitting one device changed more than its room', instrumented.join(', '));
      }
      const waiting = platform.rollUp(stagedSchool).school.status;
      if (waiting !== STATUS.NO_DATA) {
        fail('a device that has never reported is not NO_DATA', `${stagedSchool} rolled up as ${waiting}.`);
      }
      const state = platform.devices().get(added.device.topic);
      if (state?.last !== null) {
        fail('a newly fitted device holds a reading it never took', added.device.topic);
      }
    }
  }
}

// --- a floor plan file cannot onboard a school it does not name -------------------
const other = CAMPUSES.find((c) => c.id !== stagedSchool && !online.has(c.id));
if (checkStaged(floorPlan, other.id).ok) {
  fail(
    'a floor plan file onboarded a school it does not name',
    `the file for ${stagedSchool} was accepted for ${other.id}.`,
  );
}

if (failures.length > 0) {
  console.error(`\n${failures.length} catalogue problem(s)\n`);
  console.error(failures.slice(0, MAX_SHOWN).join('\n\n'));
  if (failures.length > MAX_SHOWN) {
    console.error(`\n  ... and ${failures.length - MAX_SHOWN} more`);
  }
  console.error(
    '\nA pin carrying an invented status is a claim that a school is instrumented when no '
    + 'device exists there, and one such pin is enough to discredit every number beside '
    + 'it.\n',
  );
  process.exit(1);
}

console.log(
  `catalogue-silence OK — ${silent.length} schools under contract carry no device, no `
  + 'alarm, no work order and no status; the staged school is silent until its floor plan is '
  + 'uploaded, empty after, and reports nothing until a fitted device reports.',
);
