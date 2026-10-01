/**
 * ingest.test.js — a frame off either broker is a reading or a refusal, never a guess.
 *
 * `api/ingest.js` is the edge both brokers share (`broker-fed-both-modes`): Demo's frames from
 * Mosquitto and Live's from Solace are read by the same function, so a reading the platform judges
 * is one the contract allows, and anything else is counted as refused rather than coerced.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { readingFromFrame, tickMarkerAt, TICK_TOPIC } from '../api/ingest.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { campusForPlan } from '../src/data/roster.js';
import { createPlatform } from '../src/platform/platform.js';

/** A real device's telemetry topic, from the build's first school. */
function aTopic() {
  const platform = createPlatform({ seed: 7, intervalMs: 600_000, startMs: 0 });
  const [planId] = installedPlans();
  platform.install(campusForPlan(planId), packageFor(planId));
  return platform.registryOf(platform.installed()[0]).devices[0].topic;
}

const TOPIC = aTopic();
const RECEIVED = Date.UTC(2026, 9, 1, 0, 0, 0);

test('a contract frame is a reading, timed by its own instant or by its arrival', () => {
  const at = RECEIVED - 5_000;
  assert.deepEqual(readingFromFrame(TOPIC, { at, quality: 'measured', values: { level: 41.5, wet: false } }, RECEIVED), {
    ok: true, reading: { topic: TOPIC, at, values: { level: 41.5, wet: false }, quality: 'measured' },
  });
  const iso = readingFromFrame(TOPIC, { at: '2026-10-01T00:00:00.000Z', quality: 'simulated', values: { v: 1 } }, 0);
  assert.equal(iso.reading.at, RECEIVED);
  const untimed = readingFromFrame(TOPIC, { quality: 'measured', values: { v: 1 } }, RECEIVED);
  assert.equal(untimed.reading.at, RECEIVED, 'a frame with no instant is not given one other than its arrival');
});

test('anything off the contract, or without a quality and numbers, is refused with a reason', () => {
  const good = { quality: 'measured', values: { v: 1 } };
  const cases = [
    ['an unrelated topic', 'factory/line-3/temperature', good, /off-contract/],
    ['a ledger topic', 'styl/fm/some-school/alarm', good, /off-contract/],
    ['the platform channel', TICK_TOPIC, good, /off-contract/],
    ['no body', TOPIC, null, /no body/],
    ['a list for a body', TOPIC, [1, 2], /no body/],
    ['no quality', TOPIC, { values: { v: 1 } }, /no quality/],
    ['an invented quality', TOPIC, { quality: 'estimated', values: { v: 1 } }, /no quality/],
    ['no values', TOPIC, { quality: 'measured' }, /no values/],
    ['empty values', TOPIC, { quality: 'measured', values: {} }, /no values/],
    ['a string value', TOPIC, { quality: 'measured', values: { v: '12' } }, /not a number \(v\)/],
    ['a non-finite value', TOPIC, { quality: 'measured', values: { v: Number.NaN } }, /not a number/],
  ];
  for (const [what, topic, body, reason] of cases) {
    const verdict = readingFromFrame(topic, body, RECEIVED);
    assert.equal(verdict.ok, false, `${what} was taken as a reading`);
    assert.match(verdict.reason, reason, what);
  }
});

test('the tick marker closes a window only on its own topic and with an instant', () => {
  assert.equal(tickMarkerAt(TICK_TOPIC, { at: RECEIVED }), RECEIVED);
  assert.equal(tickMarkerAt(TICK_TOPIC, { at: '2026-10-01T00:00:00.000Z' }), RECEIVED);
  assert.equal(tickMarkerAt(TICK_TOPIC, {}), null);
  assert.equal(tickMarkerAt(TOPIC, { at: RECEIVED }), null, 'a reading was taken for the marker');
});
