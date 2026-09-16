/**
 * securityAccess.test.js — the eighth domain, and the check that would have caught it
 * three changes earlier.
 *
 * `security-access` was declared in the taxonomy and permanently silent on screen, because
 * `conditionsFrom` returned early for every discrete type and `door-contact` is the only
 * type in that domain. Nothing failed. Every count was correct. The domain filter was
 * simply always empty, at all 48 campuses, on every seed.
 *
 * So the test that matters most in this file is not any of the door rules — it is
 * `every declared domain can raise a condition`, which fails the build the next time a
 * domain is declared without a rule behind it.
 *
 * The second is `cubicle occupancy raises nothing`. That is not a gap left for later: a
 * long-engagement rule is a surveillance feature pointed at children in a school toilet,
 * and this test is what stops somebody adding it as an obvious symmetry.
 *
 * Task group 5.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { DOMAINS, SENSOR_TYPES, sensorTypeById } from '../src/data/taxonomy.js';
import { SUSTAIN_MS } from '../src/data/thresholds.js';
import { CAMPUSES, SCENARIO_HOSTS } from '../src/data/roster.js';
import { registryFor } from '../src/data/registry.js';
import { conditionsFrom, createEngine, stateOf } from '../src/sim/engine.js';
import { allDeviations, plantRoomDoor } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';

const SEED = 7;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);
const INTERVAL_MS = 600_000;

/** A door contact in a room of the given kind. Shaped as the registry shapes one. */
const doorIn = (kind) => ({
  type: 'door-contact', kind, topic: `t/${kind}/door`, roomId: `r-${kind}`,
});

// --- open is not held open ----------------------------------------------------

test('an open door raises nothing, however long it stays open', () => {
  const door = doorIn('staircase');
  for (let i = 0; i < 20; i += 1) {
    const out = conditionsFrom(door, { open: 1, held_open: 0 }, MORNING);
    assert.deepEqual(out, [], 'a door being open is a person walking through it');
  }
});

test('a closed door raises nothing', () => {
  assert.deepEqual(conditionsFrom(doorIn('staircase'), { open: 0, held_open: 0 }, MORNING), []);
});

test('a held-open door raises one security condition with no threshold', () => {
  const out = conditionsFrom(doorIn('staircase'), { open: 1, held_open: 1 }, MORNING);
  assert.equal(out.length, 1);
  assert.equal(out[0].metric, 'held-open');
  assert.equal(out[0].state, 'held-open');
  // A door is held open or it is not. There is no scalar and no limit, and every view
  // already handles a condition with no threshold because a stale device has none either.
  assert.equal(out[0].threshold, undefined);
});

// --- severity comes from the room --------------------------------------------

test('a plant room or laboratory door is critical', () => {
  for (const kind of ['plant-room', 'laboratory']) {
    const [c] = conditionsFrom(doorIn(kind), { open: 1, held_open: 1 }, MORNING);
    assert.equal(c.severity, 'CRITICAL', `${kind} holds something kept behind a door`);
  }
});

test('any other room kind is a warning', () => {
  for (const kind of ['staircase', 'corridor', 'hall', 'classroom']) {
    const [c] = conditionsFrom(doorIn(kind), { open: 1, held_open: 1 }, MORNING);
    assert.equal(c.severity, 'WARNING', `${kind} must not outrank an ammonia reading`);
  }
});

test('the basis names an operational rule and cites no standard', () => {
  for (const kind of ['plant-room', 'staircase']) {
    const [c] = conditionsFrom(doorIn(kind), { open: 1, held_open: 1 }, MORNING);
    assert.match(c.basis, /operational rule/i);
    // There is no published Singapore limit on how long a door may stand open. A
    // fabricated citation would devalue the WSH citation on the ammonia condition.
    assert.doesNotMatch(c.basis, /WSH|SS 5|ACGIH|regulation|statutory|First Schedule/i);
  }
});

// --- the sustain rule actually applies ---------------------------------------

test('the sustain period is more than one report at the demo interval', () => {
  // The old figure was the SENSOR's five-minute held-open timer, written into the
  // PLATFORM's sustain table. At a ten-minute interval it rounded to one report, so the
  // sustain rule did not apply to this type at all.
  const ms = SUSTAIN_MS['door-contact:held-open'];
  assert.ok(ms !== undefined, 'the type has no declared sustain period');
  assert.ok(
    Math.ceil(ms / INTERVAL_MS) >= 2,
    `${ms} ms is ${Math.ceil(ms / INTERVAL_MS)} report(s) — a debounce of one is no debounce`,
  );
});

test('a held-open door does not alarm on its first report', () => {
  const host = SCENARIO_HOSTS['plant-room-door'];
  const engine = createEngine({
    campusIds: [host], seed: SEED, deviations: plantRoomDoor(SEED), intervalMs: INTERVAL_MS,
  });
  const security = (at) => engine.tick(at).filter((c) => c.kind === 'security');

  assert.equal(security(MORNING).length, 0, 'one report is noise, not a propped door');
  assert.equal(
    security(new Date(MORNING.getTime() + INTERVAL_MS)).length, 1,
    'the second consecutive report is the condition',
  );
});

test('the condition goes when the door closes', () => {
  const host = SCENARIO_HOSTS['plant-room-door'];
  const engine = createEngine({
    campusIds: [host], seed: SEED, deviations: plantRoomDoor(SEED), intervalMs: INTERVAL_MS,
  });
  let at = MORNING;
  for (let i = 0; i < 4; i += 1) {
    engine.tick(at);
    at = new Date(at.getTime() + INTERVAL_MS);
  }
  const [deviation] = plantRoomDoor(SEED);
  engine.apply([{ ...deviation, held_open: 0, open: 0 }]);

  const after = engine.tick(at).filter((c) => c.kind === 'security');
  assert.deepEqual(after, [], 'the reading returning is the only thing that clears it');
});

// --- the third declared state --------------------------------------------------

test('every state a discrete type declares is reachable', () => {
  // THE CHECK THAT WOULD HAVE CAUGHT THIS THREE CHANGES AGO. The taxonomy declared
  // closed | open | held-open and the reading model produced two of them — a declared
  // list disagreeing with its own implementation, in the document the buyer is asked to
  // trust as the structure of the product.
  const readings = {
    'door-contact': [
      { open: 0, held_open: 0 },
      { open: 1, held_open: 0 },
      { open: 1, held_open: 1 },
    ],
    'cubicle-occupancy': [{ occupied: 0 }, { occupied: 1 }],
  };

  for (const type of SENSOR_TYPES.filter((t) => t.kind === 'discrete')) {
    const samples = readings[type.id];
    assert.ok(samples, `no sample readings declared for discrete type ${type.id}`);
    const reached = new Set(
      samples.map((r) => stateOf({ type: type.id, kind: 'plant-room' }, r)),
    );
    for (const state of type.states) {
      // `out-of-service` is a maintenance state a device is put into, not one a reading
      // produces, so it is exempt — named explicitly rather than skipped silently.
      if (state === 'out-of-service') continue;
      assert.ok(reached.has(state), `${type.id} declares "${state}" and cannot produce it`);
    }
  }
});

// --- the decision not to watch cubicles ----------------------------------------

test('cubicle occupancy raises nothing, at any occupancy, for any run length', () => {
  // NOT A GAP. A long-engagement rule is a surveillance feature pointed at children in a
  // school toilet — declined, not deferred, on the same ground as the no-cameras rule.
  const cubicle = { type: 'cubicle-occupancy', kind: 'washroom', topic: 't/c', roomId: 'r' };
  for (let i = 0; i < 40; i += 1) {
    assert.deepEqual(conditionsFrom(cubicle, { occupied: 1 }, MORNING), []);
  }
  assert.deepEqual(conditionsFrom(cubicle, { occupied: 0 }, MORNING), []);
});

test('every discrete type has an explicit decision behind it', () => {
  // The early return that used to sit here covered every discrete type at once, so a
  // whole declared domain went silent for three changes without anything failing. Each
  // type now has either a rule or a written reason it raises nothing, and a thirteenth
  // discrete type with neither throws rather than joining them quietly.
  const samples = {
    'door-contact': { open: 1, held_open: 1 },
    'cubicle-occupancy': { occupied: 1 },
  };
  for (const type of SENSOR_TYPES.filter((t) => t.kind === 'discrete')) {
    assert.ok(samples[type.id], `no sample reading declared for ${type.id}`);
    assert.doesNotThrow(
      () => conditionsFrom({ type: type.id, kind: 'plant-room' }, samples[type.id], MORNING),
      `${type.id} has no condition rule and no stated reason for raising nothing`,
    );
  }
});

// --- the scenario ---------------------------------------------------------------

test('the door scenario is deterministic and targets a door contact', () => {
  const a = plantRoomDoor(SEED);
  const b = plantRoomDoor(SEED);
  assert.deepEqual(a, b);
  assert.equal(a.length, 1);
  assert.equal(a[0].held_open, 1);
  assert.match(a[0].topic, /\/sensor\/door-contact$/);

  const host = SCENARIO_HOSTS['plant-room-door'];
  const registry = registryFor(host, SEED);
  const device = registry.devices.find((d) => d.topic === a[0].topic);
  assert.ok(device, 'the scenario targets a device that is not in the registry');
  assert.equal(device.kind, 'plant-room', 'the preferred room kind should be found');
});

test('the scenario survives every seed a presenter might type', () => {
  // `burntLighting` crashed the application at boot on some seeds by insisting on three
  // instrumented corridors. A presenter reaching for `?seed=` must not be able to take
  // the demo down, so this walks a spread of seeds rather than trusting the fallback.
  for (const seed of [1, 2, 3, 7, 11, 42, 99, 2026]) {
    assert.doesNotThrow(() => plantRoomDoor(seed), `seed ${seed}`);
  }
});

// --- the domain reaches the platform ---------------------------------------------

/**
 * A reading that ought to breach, for each of the twelve pilot sensor types.
 *
 * Deliberately extreme. This is a test of REACHABILITY, not of the simulation's tuning —
 * whether the rule engine has a rule at all for each declared domain, which is the exact
 * property that was false for `security-access` across three changes.
 *
 * A type with no entry here fails the test below rather than being skipped, so a
 * thirteenth sensor type cannot join the taxonomy without somebody stating what a
 * breaching reading for it looks like.
 */
const BREACHING = Object.freeze({
  'light-presence': { kind: 'corridor', reading: { lux: 4, expected_lux: 150, watts: 0.1 } },
  'circuit-energy': { kind: 'plant-room', reading: { watts: 9_000 } },
  'people-count': { kind: 'classroom', reading: { headcount: 400 } },
  'cubicle-occupancy': { kind: 'washroom', reading: { occupied: 1 } },
  'consumable-level': { kind: 'washroom', reading: { level_pct: 4 } },
  'washroom-air': { kind: 'washroom', reading: { nh3_ppm: 44, voc_mgm3: 0.2 } },
  'classroom-co2': { kind: 'classroom', reading: { co2_ppm: 3_200 } },
  'temp-humidity': { kind: 'classroom', reading: { temp_c: 41, rh_pct: 94 } },
  'water-flow': { kind: 'washroom', reading: { flow_lpm: 22 } },
  'door-contact': { kind: 'plant-room', reading: { open: 1, held_open: 1 } },
  'bin-level': { kind: 'refuse-point', reading: { level_pct: 96 } },
  'asset-vibration': { kind: 'plant-room', reading: { vib_mms: 12.4 } },
});

test('every declared domain has at least one type that can raise a condition', () => {
  // **THE GATE THIS CHANGE EXISTS TO MAKE PASS.** `security-access` was declared on the
  // taxonomy sheet and could not raise anything, at any campus, on any seed, and nothing
  // failed for three changes. This fails the build the next time that is true of a domain.
  //
  // MIDDAY, so the lighting rule's schedule test is satisfied — a luminaire reporting no
  // lux at 03:00 is a luminaire that is correctly switched off.
  const midday = new Date(2026, 8, 21, 10, 0, 0);

  /** @type {Map<string, string[]>} domain to the types that can raise something */
  const able = new Map(DOMAINS.map((d) => [d.id, []]));

  for (const type of SENSOR_TYPES) {
    const sample = BREACHING[type.id];
    assert.ok(sample, `no breaching reading declared for sensor type ${type.id}`);
    const device = {
      type: type.id,
      kind: sample.kind,
      topic: `t/${type.id}`,
      roomId: 'r',
      ratedW: 4_000,
      capacity: 30,
    };
    const out = conditionsFrom(device, sample.reading, midday);
    if (out.length > 0) able.get(type.domain).push(type.id);
  }

  const silent = [...able.entries()].filter(([, types]) => types.length === 0);
  assert.deepEqual(
    silent.map(([d]) => d), [],
    `declared but unable to raise anything: ${silent.map(([d]) => d).join(', ')}`,
  );
});

test('the seeded demonstration run lights up the domains the pitch walks through', () => {
  // Weaker than the structural test above and about a different thing: whether the four
  // scripted faults actually reach the screen on the seed the rehearsal uses. Two domains
  // — waste-housekeeping and asset-health — are reachable but not populated on this run,
  // and that is recorded in the change's tasks rather than asserted away here.
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine });
  const seen = new Set();
  for (let i = 0; i < 12; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
    for (const c of store.conditions()) {
      const type = c.id.split('/sensor/')[1]?.split(':')[0];
      if (type) seen.add(sensorTypeById(type).domain);
    }
  }
  for (const domain of ['lighting-energy', 'washroom-hygiene', 'water-plumbing', 'security-access']) {
    assert.ok(seen.has(domain), `${domain} is empty on the rehearsal seed`);
  }
});

test('the held-open condition arrives as a security condition with a proposal', () => {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine });
  for (let i = 0; i < 8; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
  }

  const c = store.conditions().find((x) => x.kind === 'security');
  assert.ok(c, 'the scripted door raised nothing');
  assert.equal(c.severity, 'CRITICAL');
  assert.equal(c.campusId, SCENARIO_HOSTS['plant-room-door']);
  // It reaches the proposal path with no change to dispatch.js — the entry was already
  // there, waiting for a rule that could produce this kind.
  assert.equal(c.proposal.trade, 'general');
  assert.equal(c.proposal.priority, 'immediate');
  assert.ok(c.proposal.parts.some((p) => /door closer/i.test(p.label)));
  // A CONDITION IS NOT A JOB. DoD 4, asserted on the newest kind as well as the old ones.
  for (const key of ['trade', 'crew', 'dueAt', 'assignee']) {
    assert.ok(!(key in c), `a condition must not carry "${key}"`);
  }
});
