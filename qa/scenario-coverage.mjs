/**
 * scenario-coverage.mjs — the control board does what its tiles say it will.
 *
 * **THIS IS THE GATE THAT MAKES "ALL POSSIBILITIES" CHECKABLE RATHER THAN CLAIMED.** The
 * board advertises that every condition this platform can raise is one button away. Two
 * halves prove it, and both are executable:
 *
 *   1. COVERAGE — every one of the 12 sensor types, every one of the 8 domains and every
 *      declared discrete state is reachable from some tile. A type the taxonomy sheet
 *      promises and the board cannot reach is a type the demonstration can never show, which
 *      is worse than a type the product does not claim.
 *
 *   2. TRUTH — every tile is fired at a real device on a real estate, the platform is ticked
 *      the number of reports the tile promised, and the condition that comes out is compared
 *      against the severity the tile said it expected. A tile that over-promises is a
 *      presenter reading a sentence aloud that the screen then contradicts, in front of the
 *      buyer, with nothing to say.
 *
 * **IT BOOTS THE REAL PLATFORM.** Not a stub, not a table of expected values: the same
 * module the browser and the API host, at the same thresholds, from the same packages.
 */

import process from 'node:process';

import {
  catalogue, coverage, deviationFor, expectsFor, firesAt, INTENT,
} from '../src/platform/scenarios.js';
import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { campusForPlan } from '../src/data/roster.js';
import { DOMAINS, SENSOR_TYPES } from '../src/data/taxonomy.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const START = Date.UTC(2026, 8, 22, 23, 0, 0);
/** How many reports past a tile's promise to allow before calling it a failure. */
const GRACE_REPORTS = 4;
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

// --- 1. coverage ---------------------------------------------------------------

const cover = coverage(INTERVAL_MS);

for (const id of cover.missingTypes) {
  fail(
    'a sensor type is unreachable from the control board',
    `"${id}" has no tile, so a presenter asked to show it has nothing to press. The `
    + 'taxonomy sheet promises this type to an integrator.',
  );
}
for (const id of cover.missingDomains) {
  fail(
    'a domain is unreachable from the control board',
    `"${id}" is one of the brief's eight and the board cannot raise anything in it.`,
  );
}
for (const id of cover.missingStates) {
  fail(
    'a declared discrete state is unreachable from the control board',
    `"${id}" is declared by its sensor type and no tile produces it. A declared state that `
    + 'cannot be reached is a specification disagreeing with its own implementation.',
  );
}

// Absence has to be demonstrable on demand: it is the scenario a buyer is most likely to
// ask for unprompted, and it is Definition of Done criterion 3.
const all = catalogue(INTERVAL_MS);
if (!all.some((s) => s.intent === INTENT.SILENCE)) {
  fail(
    'the board cannot stop a device reporting',
    'criterion 3 is the one a technical evaluator asks to see, and it must be a button.',
  );
}
if (!all.some((s) => s.intent === INTENT.RESTORE)) {
  fail(
    'the board cannot put a device back',
    'a board that can only break things is a board a presenter cannot rehearse with.',
  );
}

// --- 2. truth -------------------------------------------------------------------

/**
 * A booted estate.
 * @returns {object} the platform
 */
function boot() {
  const p = createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs: START });
  for (const planId of installedPlans()) {
    p.install(campusForPlan(planId), packageFor(planId));
  }
  // Settle, so the scenario is fired at an estate that has been reporting rather than at
  // one that has never reported — which is a different and easier case.
  for (let i = 0; i < 4; i += 1) p.tick(START + i * INTERVAL_MS);
  return p;
}

/**
 * Every device on the estate, by sensor type.
 * @param {object} p the platform
 * @returns {Map<string, Array<object>>} devices by type
 */
function devicesByType(p) {
  const out = new Map();
  for (const state of p.devices().values()) {
    const { device } = state;
    if (!out.has(device.type)) out.set(device.type, []);
    out.get(device.type).push(device);
  }
  return out;
}

let fired = 0;

for (const scenario of all) {
  const p = boot();
  const byType = devicesByType(p);

  // Pick a device the tile can actually fire at, the way the board does.
  const candidates = scenario.typeId
    ? (byType.get(scenario.typeId) ?? [])
    : (byType.get('washroom-air') ?? [...p.devices().values()].map((s) => s.device));
  const device = candidates.find((d) => firesAt(scenario, d));

  if (!device) {
    fail(
      'a tile can never be fired',
      `"${scenario.id}" needs a ${scenario.typeId} and no school in this build has one. `
      + 'A tile that is permanently disabled is a capability the product claims and cannot '
      + 'show.',
    );
    continue;
  }

  const at = START + 4 * INTERVAL_MS;
  if (scenario.intent === INTENT.SILENCE) {
    p.apply({ name: 'silenceDevice', args: { topic: device.topic }, actor: 'gate', at });
  } else if (scenario.intent === INTENT.RESTORE) {
    // Restore is checked from the other direction: silence first, then put it back.
    p.apply({ name: 'silenceDevice', args: { topic: device.topic }, actor: 'gate', at });
    for (let i = 5; i < 10; i += 1) p.tick(START + i * INTERVAL_MS);
    p.apply({ name: 'resumeDevice', args: { topic: device.topic }, actor: 'gate', at });
    const out = p.tick(START + 10 * INTERVAL_MS);
    if (!out.readings.some((r) => r.topic === device.topic)) {
      fail(
        'a restored device did not start reporting again',
        `"${scenario.id}" at ${device.topic}. The board promises it can put a device back.`,
      );
    }
    fired += 1;
    continue;
  } else {
    // FIRED EXACTLY AS THE BOARD FIRES IT, resolved against this device. A gate that
    // fired differently from the product would be checking something nobody ships.
    p.apply({
      name: 'fireScenario',
      args: {
        scenarioId: scenario.id,
        topic: device.topic,
        deviation: deviationFor(scenario, device),
      },
      actor: 'gate',
      at,
    });
  }

  // Tick for as long as the tile promised, plus a little grace: a sustain rule counts
  // breaching reports, and the first one after arming may land mid-interval.
  let observed = null;
  const budget = scenario.reports + GRACE_REPORTS;
  for (let i = 5; i <= 5 + budget && observed === null; i += 1) {
    const out = p.tick(START + i * INTERVAL_MS);
    observed = out.conditions.find((c) => c.topic === device.topic) ?? null;
  }

  // RESOLVED AGAINST THE DEVICE, the way the board resolves it. A door held open is a
  // warning on a staircase and critical on a plant room.
  const expects = expectsFor(scenario, device);

  // A tile that expects nothing is promising that nothing happens — a door closing, a
  // cubicle going vacant. Nothing happening is the correct outcome and is checked as one.
  if (expects === 'NORMAL') {
    if (observed) {
      fail(
        'a tile promising nothing raised something',
        `"${scenario.id}" at ${device.topic} produced ${observed.severity}: `
        + `${observed.summary}`,
      );
    }
    fired += 1;
    continue;
  }

  if (!observed) {
    fail(
      'a tile promised a condition and produced none',
      `"${scenario.id}" at ${device.topic} was fired and ${budget} reports later the rule `
      + `engine had raised nothing. The tile says: ${scenario.promise}`,
    );
    continue;
  }

  const actual = observed.stale ? 'CRITICAL' : observed.severity;
  if (actual !== expects) {
    fail(
      'a tile produced a different severity from the one it promised',
      `"${scenario.id}" at ${device.topic} promised ${expects} and produced `
      + `${actual}: ${observed.summary}`,
    );
  }

  // EVERY CONDITION CARRIES ITS PUBLISHED BASIS. A presenter asked where a limit comes from
  // should be reading the answer off the screen, not remembering it.
  if (!observed.basis || observed.basis.length < 10) {
    fail(
      'a condition arrived with no published basis',
      `"${scenario.id}" at ${device.topic}. A limit nobody can source is a limit that gets `
      + 'challenged.',
    );
  }

  fired += 1;
}

// --- report ----------------------------------------------------------------------

if (failures.length > 0) {
  console.error(`\n${failures.length} control-board problem(s)\n`);
  console.error(failures.slice(0, MAX_SHOWN).join('\n\n'));
  if (failures.length > MAX_SHOWN) {
    console.error(`\n  ... and ${failures.length - MAX_SHOWN} more`);
  }
  console.error(
    '\nThe board advertises that every condition this platform can raise is one button '
    + 'away, and that each button does what it says. Both halves are promises made to a '
    + 'presenter who will read a tile aloud in front of the buyer.\n',
  );
  process.exit(1);
}

console.log(
  `scenario-coverage OK — ${fired} tiles fired at real devices, every one produced the `
  + `severity it promised with a published basis. All ${SENSOR_TYPES.length} sensor types, `
  + `all ${DOMAINS.length} domains and every declared discrete state are reachable.`,
);
