/**
 * thresholds.test.js — sourced figures and working clear bands. Task 4.6.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { SENSOR_TYPES } from '../src/data/taxonomy.js';
import {
  classify,
  classifyLighting,
  hasCleared,
  metricsFor,
  stateSeverity,
  thresholdsFor,
} from '../src/data/thresholds.js';

test('every continuous type has thresholds for every metric it reports', () => {
  for (const t of SENSOR_TYPES.filter((x) => x.kind !== 'discrete')) {
    if (t.id === 'light-presence') continue; // three-signal rule, not a threshold
    for (const metric of metricsFor(t.id)) {
      const context = { metric, ratedW: 1200, capacity: 40 };
      assert.doesNotThrow(
        () => thresholdsFor(t.id, context),
        `${t.id}:${metric} has thresholds`,
      );
    }
  }
});

test('every threshold states a non-empty basis and an authority', () => {
  const checks = [
    ['washroom-air', 'nh3_ppm'], ['washroom-air', 'voc_mgm3'],
    ['classroom-co2', 'co2_ppm'], ['temp-humidity', 'temp_c'],
    ['temp-humidity', 'rh_pct'], ['water-flow', 'flow_lpm'],
    ['consumable-level', 'level_pct'], ['bin-level', 'level_pct'],
    ['asset-vibration', 'vib_mms'],
  ];
  for (const [type, metric] of checks) {
    const t = thresholdsFor(type, { metric });
    assert.ok(t.basis.trim().length > 20, `${type}:${metric} states a real basis`);
    assert.ok(['statute', 'standard', 'operational'].includes(t.authority));
  }
});

test('ammonia thresholds are the Singapore statutory exposure levels', () => {
  // The figure that carries the washroom story. If this is wrong, the pitch is wrong.
  const t = thresholdsFor('washroom-air', { metric: 'nh3_ppm' });
  assert.equal(t.warn, 25, 'PEL long-term (TWA)');
  assert.equal(t.alarm, 35, 'PEL short-term (STEL)');
  assert.equal(t.authority, 'statute');
  assert.match(t.basis, /General Provisions/);
  assert.match(t.basis, /First Schedule/);
});

test('the demo scenario value exceeds the statutory short-term limit', () => {
  // 38.4 ppm is what the Gan Eng Seng washroom scenario reports.
  const t = thresholdsFor('washroom-air', { metric: 'nh3_ppm' });
  assert.equal(classify(38.4, t), 'CRITICAL');
  assert.ok(38.4 > t.alarm, 'above STEL, so a legal exceedance rather than a preference');
});

test('every clear band sits strictly inside its alarm level', () => {
  const checks = [
    ['washroom-air', 'nh3_ppm'], ['classroom-co2', 'co2_ppm'],
    ['water-flow', 'flow_lpm'], ['consumable-level', 'level_pct'],
    ['bin-level', 'level_pct'], ['asset-vibration', 'vib_mms'],
  ];
  for (const [type, metric] of checks) {
    const t = thresholdsFor(type, { metric });
    if (t.side === 'high') {
      assert.ok(t.clear < t.warn && t.warn < t.alarm, `${type}:${metric} bands ascend`);
    } else {
      assert.ok(t.clear > t.warn && t.warn > t.alarm, `${type}:${metric} bands descend`);
    }
  }
});

test('a value hovering at its limit does not reach the clear level', () => {
  // The reason a clear band exists: forty identical alarms is a log nobody reads.
  const t = thresholdsFor('washroom-air', { metric: 'nh3_ppm' });
  for (const v of [24.9, 25.0, 25.1, 24.8, 25.2]) {
    assert.equal(hasCleared(v, t), false, `${v} ppm must not clear`);
  }
  assert.equal(hasCleared(19.5, t), true, 'a genuine return clears');
});

test('a low-side threshold classifies and clears in the right direction', () => {
  const t = thresholdsFor('consumable-level', { metric: 'level_pct' });
  assert.equal(t.side, 'low');
  assert.equal(classify(80, t), 'NORMAL');
  assert.equal(classify(20, t), 'WARNING');
  assert.equal(classify(5, t), 'CRITICAL');
  assert.equal(hasCleared(30, t), false);
  assert.equal(hasCleared(45, t), true);
});

test('device-dependent types derive their levels from the installed device', () => {
  // A 600 W corridor way and a 6000 W chiller way cannot share a warning level.
  const small = thresholdsFor('circuit-energy', { ratedW: 600 });
  const large = thresholdsFor('circuit-energy', { ratedW: 6000 });
  assert.ok(large.warn > small.warn * 5, 'levels scale with the device');
  assert.match(small.basis, /600 W/);
  assert.throws(() => thresholdsFor('circuit-energy', {}), /needs a positive "ratedW"/);
});

test('a burnt lamp is three signals agreeing', () => {
  const lit = {
    scheduledOn: true, expectedLux: 180, lux: 176, watts: 28, expectedWatts: 28,
  };
  assert.equal(classifyLighting(lit), 'NORMAL');

  // Scenario 1: scheduled on, dark, drawing nothing. An LED tube fails open.
  assert.equal(classifyLighting({ ...lit, lux: 1.2, watts: 0 }), 'LAMP_FAULT');

  // Drawing normally and producing no light: a driver, or an obstructed sensor.
  // Distinct because the parts a technician packs differ.
  assert.equal(classifyLighting({ ...lit, lux: 1.2, watts: 28 }), 'LUMINAIRE_FAULT');
});

test('a dark room outside scheduled hours is not a fault', () => {
  // Alerting on this would train the caretaker to ignore the system.
  assert.equal(
    classifyLighting({
      scheduledOn: false, expectedLux: 180, lux: 0, watts: 0, expectedWatts: 28,
    }),
    'NORMAL',
  );
});

test('discrete types are classified by state, not by threshold', () => {
  assert.throws(() => thresholdsFor('door-contact'), /is discrete/);
  assert.equal(stateSeverity('door-contact', 'closed'), 'NORMAL');
  assert.equal(stateSeverity('door-contact', 'open'), 'WARNING');
  assert.equal(stateSeverity('door-contact', 'held-open'), 'CRITICAL');
  assert.equal(stateSeverity('cubicle-occupancy', 'out-of-service'), 'WARNING');
  assert.throws(() => stateSeverity('door-contact', 'ajar'), /not declared/);
});
