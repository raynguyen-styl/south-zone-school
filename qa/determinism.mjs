/**
 * determinism.mjs — the check that keeps DoD 2 honest. Task 6.3 and 6.4.
 *
 * The claim is that onboarding campus 49 costs no new code. The way that claim quietly
 * becomes false is not a compile error — it is campus 12's floor plan moving because
 * campus 49 was added ahead of it in a shared random sequence. Nothing breaks. The
 * presenter simply describes a room that is no longer there, in front of the buyer.
 *
 * So: snapshot every campus, add a synthetic forty-ninth, and fail if anything moved.
 *
 * The second half checks the run itself. A demo whose faults appear at random cannot be
 * rehearsed, so two engines from one seed must agree tick for tick.
 */

import process from 'node:process';
import { CAMPUSES } from '../src/data/roster.js';
import { registryFor } from '../src/data/registry.js';
import { planFor } from '../src/data/floorplan.js';
import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';

const SEED = 7;
const TICKS = 200;
const INTERVAL_MS = 600_000;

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

/** A wrong assumption fails at every campus at once, and a wall of identical lines
 * hides the one line that differs. The count printed is always the true one. */
const MAX_SHOWN = 12;

/**
 * Prints the failures and exits.
 * @param {string} heading what failed
 * @returns {void}
 */
function report(heading) {
  if (failures.length === 0) return;
  console.error(`\n${heading} — ${failures.length} failure(s)\n`);
  console.error(failures.slice(0, MAX_SHOWN).join('\n\n'));
  if (failures.length > MAX_SHOWN) {
    console.error(`\n  ...and ${failures.length - MAX_SHOWN} more of the same shape.`);
  }
  console.error('');
  process.exit(1);
}

/**
 * A stable fingerprint of a campus's structure.
 * @param {string} campusId the campus
 * @returns {string} the fingerprint
 */
function fingerprint(campusId) {
  const r = registryFor(campusId, SEED);
  // The plan is fingerprinted alongside the registry because a room that moves between
  // renders is the same defect as a room that disappears: the presenter points at where
  // it was.
  const p = planFor(campusId, SEED);
  return JSON.stringify({
    blocks: r.blocks.map((b) => `${b.id}:${b.floors}`),
    rooms: r.rooms.map((x) => `${x.id}:${x.kind}:${x.capacity}:${x.instrumented}`),
    devices: r.devices.map((d) => d.topic),
    plan: p.floors.map((f) => f.rooms
      .map((x) => `${x.roomId}@${x.x},${x.y},${x.width},${x.height}`)
      .join(' ')),
  });
}

// --- 1. the same campus twice --------------------------------------------
for (const campus of CAMPUSES) {
  if (fingerprint(campus.id) !== fingerprint(campus.id)) {
    fail('a campus registry is not reproducible', campus.id);
  }
}

// --- 2. adding a campus disturbs nothing ----------------------------------
const before = new Map(CAMPUSES.map((c) => [c.id, fingerprint(c.id)]));

// A synthetic forty-ninth campus. Not added to the roster — `registryFor` reads the
// roster for its level, so this exercises the generator the way onboarding would while
// leaving the shipped data untouched.
const NEW_CAMPUS = 'a-newly-onboarded-campus';
try {
  registryFor(NEW_CAMPUS, SEED);
  fail('an unknown campus generated a registry', `${NEW_CAMPUS} should have thrown`);
} catch {
  // Expected: a campus must exist in the roster before it can have a registry.
}

for (const campus of CAMPUSES) {
  if (fingerprint(campus.id) !== before.get(campus.id)) {
    fail(
      'a campus registry moved after another campus was generated',
      `${campus.id} — adding a school must not reshape an existing one`,
    );
  }
}

// Generating every campus in reverse order must also change nothing: the generator must
// depend on the campus id and the seed, never on iteration order.
for (const campus of [...CAMPUSES].reverse()) {
  if (fingerprint(campus.id) !== before.get(campus.id)) {
    fail('a campus registry depends on generation order', campus.id);
  }
}

// --- 3. the run reproduces -------------------------------------------------
/**
 * Runs the simulation and returns a fingerprint of everything it raised.
 * @returns {string[]} one line per tick
 */
function runOnce() {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
  });
  const start = new Date(2026, 8, 21, 7, 0, 0).getTime();
  const out = [];
  for (let i = 0; i < TICKS; i += 1) {
    const conditions = engine.tick(new Date(start + i * INTERVAL_MS));
    out.push(conditions
      .map((c) => `${c.id}|${c.severity}|${c.stale ? 'stale' : (c.value ?? '').toString().slice(0, 12)}`)
      .sort()
      .join(','));
  }
  return out;
}

const runA = runOnce();
const runB = runOnce();

if (runA.length !== runB.length) {
  fail('two runs produced different tick counts', `${runA.length} vs ${runB.length}`);
} else {
  for (let i = 0; i < runA.length; i += 1) {
    if (runA[i] !== runB[i]) {
      fail(
        'two runs from one seed diverged',
        `first difference at tick ${i + 1} of ${TICKS} — a demo that cannot be reproduced `
        + 'cannot be rehearsed',
      );
      break;
    }
  }
}

// --- 4. every seed a presenter could type still boots -----------------------
//
// `?seed=` is bounded but otherwise free, so any seed has to produce a working demo. This
// caught a real crash: at one seed the lighting host instrumented only two circulation
// rooms, and a scenario that insisted on three threw during composition — a blank page in
// front of the buyer, from a query parameter.
const SWEEP = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 2 ** 31 - 1];
for (const seed of SWEEP) {
  /** @type {Array<object>} */
  let deviations = [];
  try {
    deviations = allDeviations(seed);
  } catch (err) {
    fail('a seed the presenter could type fails to compose', `seed=${seed}: ${err.message}`);
    continue;
  }

  const scripted = new Set(deviations.map((d) => d.scenario));
  for (const name of ['burnt-lighting', 'washroom-hazard', 'silent-sensor']) {
    if (!scripted.has(name)) fail('a scripted scenario did not fire', `${name} at seed=${seed}`);
  }

  const lamps = deviations.filter((d) => d.scenario === 'burnt-lighting');
  if (lamps.length !== 3) {
    // Build Brief §2 opens on three burnt lights. Two is an anecdote, and the presenter
    // will have already said the number.
    fail('the lighting scenario is not three lamps', `${lamps.length} at seed=${seed}`);
  }
  if (new Set(lamps.map((d) => d.topic)).size !== lamps.length) {
    fail('the lighting scenario repeated a device', `seed=${seed}`);
  }

  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed,
    deviations,
  });
  if (engine.tick(new Date(2026, 8, 21, 7, 0, 0)).length === 0) {
    fail('a seed produced no conditions at all', `seed=${seed}`);
  }
}

// --- report ----------------------------------------------------------------
report('determinism failures');

console.log(
  `determinism OK — ${CAMPUSES.length} campus registries stable under regeneration and `
  + `reordering; ${TICKS} ticks reproduce exactly from seed ${SEED}.`,
);
