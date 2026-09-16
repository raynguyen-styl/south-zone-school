/**
 * taxonomy.test.js — the domains and the twelve types. Tasks 2.3, 2.4.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DOMAINS,
  SENSOR_TYPES,
  domainById,
  sensorTypeById,
  sensorTypesInDomain,
} from '../src/data/taxonomy.js';

test('there are exactly eight domains and twelve sensor types', () => {
  // Build Brief §4.1 and §4.2. These counts are load-bearing: a thirteenth type
  // invented to make a grid balance is a taxonomy nobody ratified.
  assert.equal(DOMAINS.length, 8);
  assert.equal(SENSOR_TYPES.length, 12);
});

test('every sensor type names exactly one real domain', () => {
  for (const t of SENSOR_TYPES) {
    assert.doesNotThrow(() => domainById(t.domain), `${t.id} names a real domain`);
  }
});

test('every domain has at least one sensor type', () => {
  for (const d of DOMAINS) {
    assert.ok(sensorTypesInDomain(d.id).length > 0, `${d.id} has types`);
  }
});

test('every domain states the operational question it answers', () => {
  for (const d of DOMAINS) {
    assert.ok(d.question && d.question.trim().length > 0, `${d.id} states its question`);
  }
});

test('every type carries what a reading needs to be rendered honestly', () => {
  for (const t of SENSOR_TYPES) {
    assert.equal(typeof t.dp, 'number', `${t.id} has decimal places`);
    assert.ok(t.expectedIntervalMs > 0, `${t.id} has a reporting interval`);
    assert.ok(t.staleAfterMissed >= 1, `${t.id} has a missed-report tolerance`);
    assert.ok(t.decision && t.decision.trim().length > 0, `${t.id} states its decision`);
  }
});

test('reporting intervals are minutes or slower, never seconds', () => {
  // A demo implying five-second telemetry sets an expectation the delivered system
  // misses. The demo clock runs fast and says so instead.
  for (const t of SENSOR_TYPES) {
    assert.ok(
      t.expectedIntervalMs >= 60_000,
      `${t.id} reports every ${t.expectedIntervalMs} ms — faster than real hardware`,
    );
  }
});

test('discrete types declare their states', () => {
  for (const t of SENSOR_TYPES.filter((x) => x.kind === 'discrete')) {
    assert.ok(Array.isArray(t.states) && t.states.length > 0, `${t.id} declares states`);
  }
});

test('an unknown type throws rather than rendering as a blank tile', () => {
  assert.throws(() => sensorTypeById('nope'), /no sensor type/);
  assert.throws(() => domainById('nope'), /no domain/);
});

test('no sensor type captures an image', () => {
  // These are schools. Student privacy is a constraint, not a tradeoff.
  const banned = /camera|cctv|image|video|photo|footage/i;
  for (const t of SENSOR_TYPES) {
    const blob = `${t.id} ${t.label} ${t.measures}`;
    assert.ok(!banned.test(blob), `${t.id} must not involve imaging`);
  }
});

test('people counting states its privacy basis where it will be read', () => {
  const t = sensorTypeById('people-count');
  assert.ok(t.privacyNote && /no camera/i.test(t.privacyNote));
});

test('sensor type ids are unique', () => {
  assert.equal(new Set(SENSOR_TYPES.map((t) => t.id)).size, SENSOR_TYPES.length);
});
