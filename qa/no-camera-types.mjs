/**
 * no-camera-types.mjs — no imaging in the sensor model, ever. Task 6.3.
 *
 * Build Brief §4.2 #3 specifies thermal or mmWave doorway counting and says, in the
 * requirement itself, NO CAMERAS. These are schools. Student privacy is a constraint
 * rather than a tradeoff we are offering, and the fastest way to lose this account is to
 * have someone find a camera in the device registry.
 *
 * This gate reads the taxonomy as data rather than grepping for words in prose, so a
 * comment explaining that we do not use cameras does not fail the build while an actual
 * camera type would.
 */

import process from 'node:process';

import { DOMAINS, SENSOR_TYPES } from '../src/data/taxonomy.js';

const BANNED = /camera|cctv|\bimage\b|\bvideo\b|photo|footage|facial|biometric/i;

const failures = [];

for (const t of SENSOR_TYPES) {
  for (const [field, value] of Object.entries(t)) {
    if (typeof value !== 'string') continue;
    if (field === 'privacyNote') continue; // states the absence; that is its job
    if (BANNED.test(value)) {
      failures.push(`  sensor type "${t.id}" field "${field}": ${value}`);
    }
  }
}

for (const d of DOMAINS) {
  for (const [field, value] of Object.entries(d)) {
    if (typeof value === 'string' && BANNED.test(value)) {
      failures.push(`  domain "${d.id}" field "${field}": ${value}`);
    }
  }
}

// The privacy note must exist and must state the absence, not merely avoid the words.
const counter = SENSOR_TYPES.find((t) => t.id === 'people-count');
if (!counter) {
  failures.push('  people-count sensor type is missing entirely');
} else if (!counter.privacyNote || !/no camera/i.test(counter.privacyNote)) {
  failures.push(
    '  people-count does not state its privacy basis. An estates manager who has to ASK '
    + 'whether we put cameras in a school already had the objection.',
  );
}

if (failures.length > 0) {
  console.error('\nimaging found in the sensor taxonomy\n');
  console.error(failures.join('\n'));
  console.error('\nThese are schools. No camera, no image, no recording.\n');
  process.exit(1);
}

console.log(
  `no-camera-types OK — ${SENSOR_TYPES.length} sensor types, none captures an image; `
  + 'people-count states its privacy basis.',
);
