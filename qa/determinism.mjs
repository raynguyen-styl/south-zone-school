/**
 * determinism.mjs — the check that keeps Definition of Done criterion 2 honest.
 *
 * The claim is that onboarding the third school costs no new code. The way that claim
 * quietly becomes false is not a compile error — it is the first school's floor plan moving
 * because the third was admitted ahead of it in a shared random sequence. Nothing breaks.
 * The presenter simply describes a room that is no longer there, in front of the buyer.
 *
 * So: fingerprint every school, onboard the staged one, and fail if anything moved.
 *
 * The second half checks the run itself. A demonstration whose faults appear at random
 * cannot be rehearsed, a screenshot cannot be retaken, and a fault seen once in front of the
 * room cannot be reproduced afterwards. Two platforms from one seed must agree report for
 * report — and two from different seeds must not, because a generator that ignores its seed
 * passes the first half of this check trivially.
 */

import process from 'node:process';
import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { stagedPackage, stagedSchool } from './lib/stagedFloorPlan.mjs';
import { campusForPlan } from '../src/data/roster.js';

const SEED = 7;
const OTHER_SEED = 11;
const TICKS = 200;
const INTERVAL_MS = 600_000;
const START = Date.UTC(2026, 8, 22, 23, 0, 0);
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

/**
 * Boots a platform with the schools that ship installed.
 * @param {number} seed the seed
 * @returns {object} the platform
 */
function boot(seed) {
  const p = createPlatform({ seed, intervalMs: INTERVAL_MS, startMs: START });
  for (const planId of installedPlans()) {
    p.install(campusForPlan(planId), packageFor(planId));
  }
  return p;
}

/**
 * A comparable fingerprint of one school's structure: every room, every device.
 *
 * The STRUCTURE, not the readings. A reading moving between two platforms is a seeding bug
 * in the telemetry stream; a room moving is the bug this gate is named after, and the two
 * have different causes and different fixes.
 *
 * @param {object} p the platform
 * @param {string} campusId the school
 * @returns {string} the fingerprint
 */
function structureOf(p, campusId) {
  const r = p.registryOf(campusId);
  const rooms = r.rooms.map((x) => (
    `${x.id}|${x.kind}|${x.capacity}|${x.instrumented}|${x.area}|`
    + x.polygon.map((pt) => pt.join(',')).join(';')
  ));
  const devices = r.devices.map((d) => `${d.id}|${d.topic}|${d.ratedW}|${d.expectedLux}`);
  return [...rooms, ...devices].join('\n');
}

/**
 * Every alarm event a platform produced, in order.
 * @param {object} p the platform
 * @param {number} ticks how many reports
 * @returns {string} the trace
 */
function trace(p, ticks) {
  const lines = [];
  for (let i = 0; i < ticks; i += 1) {
    const out = p.tick(START + i * INTERVAL_MS);
    for (const e of out.alarmEvents) lines.push(`${i}\t${e.status}\t${e.id}`);
  }
  return lines.join('\n');
}

// --- 1. onboarding moves nothing ---------------------------------------------

{
  const p = boot(SEED);
  const before = new Map();
  for (const campusId of p.installed()) before.set(campusId, structureOf(p, campusId));

  const campus = stagedSchool();
  p.apply({
    name: 'onboard',
    args: { campusId: campus, pkg: stagedPackage() },
    actor: 'Estates Manager',
    at: START,
  });

  for (const [campusId, fingerprint] of before) {
    if (structureOf(p, campusId) !== fingerprint) {
      fail(
        'onboarding a school moved another school',
        `${campusId} is not the same estate it was before the third school was added. `
        + 'Its random stream is being shared rather than seeded from its own identifier.',
      );
    }
  }

  if (!p.installed().includes(campus)) {
    fail('onboarding did not take', `${campus} is still not online after onboard.`);
  }
}

// --- 2. a school is the same estate whenever it is built ----------------------

{
  const early = boot(SEED);
  const late = createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs: START });
  // Installed in the OPPOSITE ORDER, which is what a presenter does by accident and what
  // an API does when it replays its install log after a restart.
  for (const planId of [...installedPlans()].reverse()) {
    late.install(campusForPlan(planId), packageFor(planId));
  }
  for (const campusId of early.installed()) {
    if (structureOf(early, campusId) !== structureOf(late, campusId)) {
      fail(
        'install order changed a school',
        `${campusId} came out differently when the schools were installed in the other `
        + 'order, so something is drawing from a stream shared between them.',
      );
    }
  }
}

// --- 3. one seed, one day -----------------------------------------------------

{
  const a = trace(boot(SEED), TICKS);
  const b = trace(boot(SEED), TICKS);
  if (a !== b) {
    const lines = a.split('\n');
    const other = b.split('\n');
    const at = lines.findIndex((l, i) => l !== other[i]);
    fail(
      'two runs from one seed disagreed',
      `first difference at line ${at + 1}: "${lines[at]}" against "${other[at]}". A `
      + 'demonstration that cannot be rehearsed is a demonstration nobody can rehearse.',
    );
  }
  if (a.length === 0) {
    fail(
      `${TICKS} reports raised no alarm at all`,
      'either the estate is silent or the trace is not reading what it thinks it is.',
    );
  }
}

// --- 4. the seed actually does something --------------------------------------

{
  if (trace(boot(SEED), 48) === trace(boot(OTHER_SEED), 48)) {
    fail(
      'the seed changes nothing',
      'two different seeds produced the same day. A generator that ignores its seed passes '
      + 'every reproducibility check trivially and reproduces nothing.',
    );
  }
}

// --- 5. the same reading, whoever asks for it ---------------------------------

{
  const a = boot(SEED);
  const b = boot(SEED);
  // Ticked at the same instants but INTERLEAVED, the way two hosts would run them.
  for (let i = 0; i < 24; i += 1) {
    a.tick(START + i * INTERVAL_MS);
    b.tick(START + i * INTERVAL_MS);
  }
  const fa = JSON.stringify(a.snapshot().devices);
  const fb = JSON.stringify(b.snapshot().devices);
  if (fa !== fb) {
    fail(
      'two hosts holding the same estate disagreed about its readings',
      'the telemetry stream is being consumed in an order that depends on something other '
      + 'than the seed and the device.',
    );
  }
}

if (failures.length > 0) {
  console.error(`\n${failures.length} determinism problem(s)\n`);
  console.error(failures.slice(0, MAX_SHOWN).join('\n\n'));
  if (failures.length > MAX_SHOWN) {
    console.error(`\n  ... and ${failures.length - MAX_SHOWN} more`);
  }
  console.error(
    '\nEvery one of these is invisible until the demonstration is being given.\n',
  );
  process.exit(1);
}

console.log(
  `determinism OK — onboarding moves nothing, install order is irrelevant, ${TICKS} `
  + 'reports reproduce exactly from the seed, and a different seed is a different day.',
);
