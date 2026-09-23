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
import { installedPlans, packageFor, STAGED } from '../src/data/packages/index.js';
import { campusForPlan, CAMPUSES, planIdFor } from '../src/data/roster.js';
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

// --- the staged school is silent until it is onboarded, and loud after ----------
const stagedSchool = campusForPlan(STAGED[0]);
if (!stagedSchool) {
  fail('no school carries the staged package', `"${STAGED[0]}" belongs to nobody.`);
} else {
  if (online.has(stagedSchool)) {
    fail(
      'the staged school is already onboarded',
      `${stagedSchool} would already be on screen when the presenter offers to add it.`,
    );
  }

  platform.apply({
    name: 'onboard',
    args: { campusId: stagedSchool, pkg: packageFor(STAGED[0]) },
    actor: 'gate',
    at: START,
  });

  const registry = platform.registryOf(stagedSchool);
  if (!registry || registry.devices.length === 0) {
    fail(
      'onboarding the staged school produced no devices',
      'the climax of the demonstration is a school appearing with an estate in it.',
    );
  }

  // **AND IT REPORTS NOTHING UNTIL IT HAS REPORTED.** A school onboarded ninety seconds ago
  // drawn as healthy is the exact failure criterion 3 exists to prevent, arriving at the
  // most visible moment in the demonstration.
  const rolled = platform.rollUp(stagedSchool);
  if (rolled.school.status !== STATUS.NO_DATA) {
    fail(
      'a school onboarded seconds ago is not NO_DATA',
      `${stagedSchool} rolled up as ${rolled.school.status} before reporting anything.`,
    );
  }
  for (const state of platform.devices().values()) {
    if (state.device.campusId !== stagedSchool) continue;
    if (state.last !== null) {
      fail(
        'a newly onboarded device holds a reading it never took',
        `${state.device.topic} has a value and has never reported.`,
      );
      break;
    }
  }
}

// --- a school with no package in the build cannot be onboarded at all ------------
const noPackage = CAMPUSES.find((c) => planIdFor(c.id) === null);
if (!noPackage) {
  fail(
    'every school in the roster has a package',
    'the onboarding screen can never show the refusal that explains what a package is.',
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
  + 'alarm, no work order and no status; the staged school is silent until it is onboarded '
  + 'and reports nothing until it reports.',
);
