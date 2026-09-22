/**
 * record.mjs — records a real session of envelopes, so the scenes can be built before the
 * API exists.
 *
 * **THE WORST DEPENDENCY IN THE BUILD ORDER IS THE CHEAPEST ONE TO REMOVE.** The estate
 * scene, the school twin, the control board and the device tables all need a stream of
 * events to render against, and all of them would otherwise wait for the API and its
 * database to land first. One recorded session removes that wait entirely: they build
 * against real envelopes, in the real shapes, and the day the API arrives it replaces the
 * fixture with nothing above it changing.
 *
 * **IT IS RECORDED, NOT HAND-TYPED.** The readings come from the repository's own generator
 * at the repository's own thresholds, so the conditions in the file are conditions the rule
 * engine actually raised rather than a developer's idea of what one looks like. A hand-typed
 * fixture is a second opinion about the product, and it is always the more flattering one.
 *
 * Run: `node api/fixtures/record.mjs > api/fixtures/stream.ndjson`
 *
 * @module api/fixtures/record
 */

import process from 'node:process';
import { CAMPUSES } from '../../src/data/roster.js';
import { createEngine } from '../../src/sim/engine.js';
import { allDeviations } from '../../src/sim/scenarios.js';
import { envelope, KIND, QUALITY } from '../../src/app/bus/envelope.js';

/** The demonstration morning, fixed so a re-record reproduces. */
const START_MS = Date.UTC(2026, 8, 22, 23, 0, 0); // 07:00 Singapore
const INTERVAL_MS = 600_000;
const TICKS = 24;
const SEED = 7;

/** The two schools that are onboarded. Everything else is catalogue and publishes nothing. */
const ONBOARDED = ['gan-eng-seng-school', 'gan-eng-seng-primary'];

const campusIds = CAMPUSES.filter((c) => ONBOARDED.includes(c.id)).map((c) => c.id);
if (campusIds.length === 0) throw new Error('no onboarded school found in the roster');

const engine = createEngine({
  campusIds,
  seed: SEED,
  deviations: allDeviations(SEED),
  intervalMs: INTERVAL_MS,
});

const out = [];
for (let i = 0; i < TICKS; i += 1) {
  const at = START_MS + i * INTERVAL_MS;
  const conditions = engine.tick(new Date(at));

  for (const [topic, state] of engine.devices()) {
    // A SILENCED DEVICE IS ABSENT FROM THE BATCH. There is no row it could occupy, which is
    // DoD 3 expressed at the wire rather than in a renderer: a consumer cannot draw a zero
    // for something that was never sent.
    if (state.last === null || state.last === undefined) continue;
    const parts = topic.split('/');
    out.push(envelope({
      kind: KIND.READING,
      topic,
      at,
      schoolId: parts[2],
      body: { values: state.last, missedReports: state.missedReports ?? 0 },
      quality: QUALITY.SIMULATED,
      source: 'gateway',
      emittedAtMs: at,
    }));
  }

  for (const c of conditions) {
    out.push(envelope({
      kind: KIND.ALARM,
      topic: `styl/fm/${c.campusId}/alarm`,
      at,
      schoolId: c.campusId,
      body: {
        id: c.id,
        event: 'ACTIVE',
        severity: c.severity,
        kind: c.kind,
        roomId: c.roomId,
        location: c.location,
        summary: c.summary,
        stale: Boolean(c.stale),
      },
      source: 'rules',
      emittedAtMs: at,
    }));
  }
}

for (const e of out) process.stdout.write(`${JSON.stringify(e)}\n`);
process.stderr.write(
  `recorded ${out.length} envelopes over ${TICKS} reports at ${campusIds.length} schools\n`,
);
