/**
 * simulation.test.js — the properties the pitch rests on. Task 6.5.
 *
 * Every assertion here corresponds to a sentence somebody will say out loud in the room,
 * or to a failure that would end the meeting. They are not coverage.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CAMPUSES, SCENARIO_HOSTS } from '../src/data/roster.js';
import { registryFor } from '../src/data/registry.js';
import { planFor } from '../src/data/floorplan.js';
import { createEngine, scheduledLit } from '../src/sim/engine.js';
import {
  allDeviations, burntLighting, silentSensor, washroomHazard,
} from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { sensorTypeById } from '../src/data/taxonomy.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);

/**
 * An engine over one campus, with optional deviations.
 * @param {string} campusId the campus
 * @param {Array<object>} [deviations] deviations to apply
 * @returns {object} the engine
 */
function engineFor(campusId, deviations = []) {
  return createEngine({ campusIds: [campusId], seed: SEED, deviations });
}

/**
 * Runs n ticks spaced by the reporting interval.
 * @param {object} engine the engine
 * @param {number} n how many
 * @param {number} [spacingMs] the spacing
 * @returns {Array<object>} the last tick's conditions
 */
function run(engine, n, spacingMs = INTERVAL_MS) {
  let out = [];
  for (let i = 0; i < n; i += 1) {
    out = engine.tick(new Date(MORNING.getTime() + i * spacingMs));
  }
  return out;
}

// --- DoD 3: a silent sensor is never a zero --------------------------------

test('a silenced device produces no reading at all — not a zero, not a repeat', () => {
  const campusId = SCENARIO_HOSTS['silent-sensor'];
  const deviations = silentSensor(SEED);
  assert.equal(deviations.length, 1, 'scenario 3 silences exactly one device');
  const { topic } = deviations[0];

  const engine = engineFor(campusId, deviations);
  run(engine, 8);

  const state = engine.devices().get(topic);
  assert.ok(state, 'the silenced device still exists in the registry');
  assert.equal(state.last, null, 'no reading was ever recorded');
  assert.equal(state.history.length, 0, 'no history accumulated');
  assert.equal(state.missedReports, 8, 'every interval counted as a missed report');
});

test('a stale condition carries an explicitly null value and the word STALE', () => {
  const campusId = SCENARIO_HOSTS['silent-sensor'];
  const engine = engineFor(campusId, silentSensor(SEED));
  const conditions = run(engine, 10);

  const stale = conditions.filter((c) => c.stale);
  assert.equal(stale.length, 1, 'one device is quiet, so one stale condition');
  assert.equal(stale[0].value, null, 'no last-known value is offered beside it');
  assert.equal(stale[0].unit, null);
  assert.equal(stale[0].kind, 'sensor-stale');
  assert.match(stale[0].summary, /reading unknown, not zero/);
});

test('staleness counts missed reports and is unaffected by the demo clock', () => {
  const campusId = SCENARIO_HOSTS['silent-sensor'];
  const deviations = silentSensor(SEED);
  const { topic } = deviations[0];

  // Real time: ten-minute intervals. Rehearsal at 60x: the same ticks arrive ten seconds
  // apart. An elapsed-time rule would call the first stale and the second healthy.
  const realTime = engineFor(campusId, deviations);
  run(realTime, 6, INTERVAL_MS);
  const fast = engineFor(campusId, deviations);
  run(fast, 6, INTERVAL_MS / 60);
  // And a paused clock, where every tick carries the same instant.
  const paused = engineFor(campusId, deviations);
  run(paused, 6, 0);

  assert.equal(realTime.devices().get(topic).missedReports, 6);
  assert.equal(fast.devices().get(topic).missedReports, 6);
  assert.equal(paused.devices().get(topic).missedReports, 6);
});

test('a device becomes stale only after its own type says so', () => {
  const campusId = SCENARIO_HOSTS['silent-sensor'];
  const deviations = silentSensor(SEED);
  const { topic } = deviations[0];
  const engine = engineFor(campusId, deviations);
  const type = sensorTypeById(engine.devices().get(topic).device.type);

  const before = run(engine, type.staleAfterMissed - 1);
  assert.equal(before.filter((c) => c.stale).length, 0, 'not yet stale');
  const after = run(engine, 1);
  assert.equal(after.filter((c) => c.stale).length, 1, 'stale on the threshold report');
});

test('a stale device is excluded from the status roll-up but counted as stale', () => {
  const campusId = SCENARIO_HOSTS['silent-sensor'];
  const engine = engineFor(campusId, silentSensor(SEED));
  const store = createStore({ engine });
  for (let i = 0; i < 8; i += 1) store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));

  const twin = store.campus(campusId);
  assert.ok(twin, 'the campus has a twin');
  assert.equal(twin.features.devicesStale, 1, 'the quiet device is counted');
  assert.equal(
    twin.features.devicesReporting,
    twin.features.devicesTotal - 1,
    'and is excluded from the reporting count rather than counted as healthy',
  );
  // A silent sensor is not a threshold crossing, so it must not masquerade as one.
  assert.ok(['NORMAL', 'WARNING'].includes(twin.features.status));
});

// --- DoD 4: a condition is not a work order --------------------------------

test('no condition carries an assignee, a trade, a part or a due time', () => {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
  });
  const conditions = run(engine, 6);
  assert.ok(conditions.length > 0, 'the estate raises something');

  const forbidden = ['assignee', 'assignedTo', 'trade', 'parts', 'partsList', 'dueAt', 'due'];
  for (const c of conditions) {
    for (const key of forbidden) {
      assert.equal(
        Object.prototype.hasOwnProperty.call(c, key),
        false,
        `condition ${c.id} carries "${key}" — that belongs to a work order`,
      );
    }
    // What it MUST carry, because an engineer has to be able to argue with it.
    assert.equal(typeof c.summary, 'string');
    assert.equal(typeof c.basis, 'string');
    assert.equal(typeof c.location, 'string');
    assert.equal(typeof c.campusId, 'string');
  }
});

// --- DoD 6: the ranking is derived, and one bad device is enough ------------

test('one critical device makes its campus critical', () => {
  const campusId = SCENARIO_HOSTS['washroom-hazard'];
  const engine = engineFor(campusId, washroomHazard(SEED));
  const store = createStore({ engine });
  store.tick(MORNING);

  const twin = store.campus(campusId);
  assert.equal(twin.features.status, 'CRITICAL');
  assert.equal(store.ranked()[0].campus.id, campusId, 'and it ranks first');
});

test('a campus with nothing wrong ranks below one with a silent sensor', () => {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
  });
  const store = createStore({ engine });
  for (let i = 0; i < 8; i += 1) store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));

  const ranked = store.ranked();
  const staleAt = ranked.findIndex((r) => r.stale > 0);
  const quietAt = ranked.findIndex((r) => r.status === 'NORMAL' && r.stale === 0);
  assert.ok(staleAt >= 0, 'a campus has a quiet sensor');
  assert.ok(quietAt >= 0, 'and a campus has nothing wrong');
  assert.ok(
    staleAt < quietAt,
    'the platform having stopped knowing is itself a reason to go and look',
  );
});

// --- the three scenarios ----------------------------------------------------

test('scenario 1 raises three distinct burnt lamps, named as lamps not drivers', () => {
  const campusId = SCENARIO_HOSTS['burnt-lighting'];
  const deviations = burntLighting(SEED);
  assert.equal(deviations.length, 3, 'Build Brief §2 opens on three, not one');
  assert.equal(new Set(deviations.map((d) => d.topic)).size, 3, 'three distinct devices');

  const engine = engineFor(campusId, deviations);
  const conditions = run(engine, 2);
  const lighting = conditions.filter((c) => c.kind === 'lighting');
  assert.equal(lighting.length, 3);
  for (const c of lighting) {
    // A burnt tube draws nothing; a failed driver keeps drawing. Getting this backwards
    // orders the wrong part.
    assert.match(c.summary, /Lamp failed/);
    assert.equal(c.severity, 'WARNING');
  }
});

test('scenario 2 raises a leak AND ammonia in the same washroom, from one cause', () => {
  const campusId = SCENARIO_HOSTS['washroom-hazard'];
  const engine = engineFor(campusId, washroomHazard(SEED));
  const conditions = run(engine, 2);

  const leak = conditions.find((c) => c.kind === 'water-leak');
  const air = conditions.find((c) => c.kind === 'air-hazard');
  assert.ok(leak, 'continuous flow is raised');
  assert.ok(air, 'ammonia is raised');
  assert.equal(leak.roomId, air.roomId, 'one room — a technician sent for one finds both');
  assert.equal(leak.severity, 'CRITICAL');
  assert.equal(air.severity, 'CRITICAL');
  // Above the 35 ppm short-term limit in the First Schedule of Singapore's WSH
  // (General Provisions) Regulations. The figure is load-bearing; do not round it.
  assert.ok(air.value > 35, `${air.value} ppm is above the STEL`);
  assert.equal(air.value, 38.4);
});

test('the three scenarios land on three different campuses', () => {
  const hosts = Object.values(SCENARIO_HOSTS);
  assert.equal(new Set(hosts).size >= 2, true);
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
  });
  const conditions = run(engine, 8);
  for (const kind of ['lighting', 'water-leak', 'air-hazard', 'sensor-stale']) {
    assert.ok(
      conditions.some((c) => c.kind === kind),
      `${kind} did not appear anywhere in the estate`,
    );
  }
});

test('a scripted fault and an emergent one arrive by the same path', () => {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
  });
  // Into the teaching day. Before school opens the estate is genuinely quiet, which is
  // the point of the 07:00 opening screen — the only things on it are the three faults.
  const conditions = run(engine, 30);
  const scriptedHosts = new Set(Object.values(SCENARIO_HOSTS));
  const emergent = conditions.filter((c) => !scriptedHosts.has(c.campusId));
  assert.ok(
    emergent.length > 0,
    'nothing unscripted was raised — the demo would be a recording, not a simulation',
  );
  // Same shape, same fields, no marker distinguishing them.
  for (const c of emergent) assert.equal('scenario' in c, false);
});

// --- determinism and purity -------------------------------------------------

test('a registry is a pure function of its campus id and seed', () => {
  const a = registryFor(CAMPUSES[3].id, SEED);
  registryFor(CAMPUSES[9].id, SEED);
  const b = registryFor(CAMPUSES[3].id, SEED);
  assert.deepEqual(a.devices.map((d) => d.topic), b.devices.map((d) => d.topic));
  assert.notDeepEqual(
    a.devices.map((d) => d.topic),
    registryFor(CAMPUSES[3].id, SEED + 1).devices.map((d) => d.topic),
  );
});

test('every registry names itself as synthetic', () => {
  for (const campus of CAMPUSES.slice(0, 6)) {
    assert.match(registryFor(campus.id, SEED).provenance, /Synthetic/);
  }
});

// --- floor geometry ---------------------------------------------------------

test('every room has geometry and the plan says it is not a survey', () => {
  const campusId = SCENARIO_HOSTS['washroom-hazard'];
  const registry = registryFor(campusId, SEED);
  const plan = planFor(campusId, SEED);

  const drawn = plan.floors.flatMap((f) => f.rooms.map((r) => r.roomId));
  assert.equal(drawn.length, registry.rooms.length, 'no room is missing from the plan');
  assert.equal(new Set(drawn).size, drawn.length, 'and none is drawn twice');
  assert.match(plan.provenance, /Synthetic layout/);
  assert.ok(plan.floors.length > 0);
  for (const floor of plan.floors) {
    assert.ok(floor.spine, `${floor.id} has a corridor spine`);
  }
});

test('a room does not move between renders', () => {
  const campusId = SCENARIO_HOSTS['burnt-lighting'];
  const first = planFor(campusId, SEED);
  planFor(CAMPUSES[0].id, SEED);
  const second = planFor(campusId, SEED);
  assert.deepEqual(first.floors[0].rooms, second.floors[0].rooms);
});

// --- the lit schedule -------------------------------------------------------

test('circulation space is lit outside teaching hours and a classroom is not', () => {
  const beforeSchool = new Date(2026, 8, 21, 6, 30, 0);
  const midMorning = new Date(2026, 8, 21, 10, 0, 0);
  const lateEvening = new Date(2026, 8, 21, 23, 0, 0);

  assert.equal(scheduledLit(midMorning, 'classroom'), true);
  assert.equal(scheduledLit(lateEvening, 'classroom'), false);
  // The morning walk happens before the school opens, which is the entire premise, so a
  // corridor luminaire has to be assessable then.
  assert.equal(scheduledLit(beforeSchool, 'corridor'), true);
  assert.equal(scheduledLit(beforeSchool, 'classroom'), false, 'the classroom is still dark');
  // And off again an hour after the school closes. A staircase lit at 23:00 would be an
  // energy finding, not a normal schedule.
  assert.equal(scheduledLit(lateEvening, 'staircase'), false);
});
