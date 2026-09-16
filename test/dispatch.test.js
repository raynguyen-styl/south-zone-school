/**
 * dispatch.test.js — the morning plan is arithmetic, and arithmetic can be checked.
 *
 * The plan is the most attackable screen in the build: it ends in a number the buyer is
 * going to quote back at us. So the grouping, the ordering, the distances, the manifest
 * and the counterfactual are all asserted here rather than looked at in a picture.
 *
 * Two of these tests exist for DoD 4 rather than for correctness. One asserts that the
 * board contains work with NO alarm behind it, because a dispatch board that could only
 * be built from threshold crossings would be an alarm list with a van drawn on it. The
 * other asserts that no price, cost or rate reaches the plan — we do not know their crew
 * rates, and a wrong one on a pre-award screen is worse than none.
 *
 * Task group 6.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CAMPUSES } from '../src/data/roster.js';
import { registryFor } from '../src/data/registry.js';
import { plannedWorkFor, ROUNDS } from '../src/data/plannedWork.js';
import { metresBetween } from '../src/data/geo.js';
import { WALK_MINUTES_PER_CAMPUS } from '../src/data/dispatch.js';
import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { buildPlan, manifestFor, orderStops } from '../src/state/dispatchPlan.js';
import { WORK_ORDER_STATUS } from '../src/state/workOrders.js';

const SEED = 7;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);
const INTERVAL_MS = 600_000;
const CAMPUS_IDS = CAMPUSES.map((c) => c.id);

/**
 * A booted store with the morning's planned work raised.
 * @param {object} [options] options
 * @param {boolean} [options.planned] whether to raise the planned round
 * @returns {{store: object, at: Date}} the store and the demo instant
 */
function bootedStore({ planned = true } = {}) {
  const engine = createEngine({
    campusIds: CAMPUS_IDS,
    seed: SEED,
    deviations: allDeviations(SEED),
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine });
  for (let i = 0; i < 8; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
  }
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  if (planned) {
    for (const spec of plannedWorkFor(CAMPUS_IDS, SEED)) {
      store.raiseWorkOrder({ ...spec, at });
    }
  }
  return { store, at };
}

// --- planned work ------------------------------------------------------------

test('planned work is deterministic under a seed', () => {
  const a = plannedWorkFor(CAMPUS_IDS, SEED);
  const b = plannedWorkFor(CAMPUS_IDS, SEED);
  assert.deepEqual(a, b, 'the same seed must produce the same morning');
  assert.ok(a.length > 0, 'a morning with no planned work would prove nothing');
});

test('a different seed produces a different morning', () => {
  const a = plannedWorkFor(CAMPUS_IDS, SEED);
  const b = plannedWorkFor(CAMPUS_IDS, SEED + 1);
  assert.notDeepEqual(a, b);
});

test('planned work lands in rooms that exist, of the round\'s own kind', () => {
  for (const job of plannedWorkFor(CAMPUS_IDS, SEED)) {
    const registry = registryFor(job.campusId, SEED);
    const room = registry.rooms.find((r) => r.id === job.roomId);
    assert.ok(room, `${job.roomId} is not a room at ${job.campusId}`);
    const round = ROUNDS.find((r) => r.id === job.round);
    assert.equal(room.kind, round.kind, 'a filter change belongs in a classroom');
  }
});

test('planned work spans several campuses and at least two trades', () => {
  const jobs = plannedWorkFor(CAMPUS_IDS, SEED);
  assert.ok(new Set(jobs.map((j) => j.campusId)).size >= 3, 'one campus is not a board');
  assert.ok(new Set(jobs.map((j) => j.trade)).size >= 2, 'one trade is not a board');
  // AND WELL SHORT OF THE WHOLE ESTATE. A plan that visited every campus anyway would
  // make the argument for the other side.
  assert.ok(new Set(jobs.map((j) => j.campusId)).size < CAMPUS_IDS.length / 2);
});

test('every planned job carries no alarm behind it — DoD 4', () => {
  for (const job of plannedWorkFor(CAMPUS_IDS, SEED)) {
    assert.equal(job.raisedFrom, null);
    assert.equal(job.planned, true);
  }
});

// --- the manifest ------------------------------------------------------------

test('the manifest sums by part number, not by job', () => {
  const manifest = manifestFor([
    { parts: [{ sku: 'ELE-LED-T8', label: 'LED tube', quantity: 3 }] },
    { parts: [{ sku: 'ELE-LED-T8', label: 'LED tube', quantity: 6 }] },
    { parts: [{ sku: 'ELE-DRV-18', label: 'Driver', quantity: 1 }] },
  ]);
  assert.equal(manifest.length, 2, 'the same tube twice is one line on the van');
  assert.equal(manifest.find((m) => m.sku === 'ELE-LED-T8').quantity, 9);
});

test('the manifest is stable, so it does not reshuffle between ticks', () => {
  const jobs = [
    { parts: [{ sku: 'ZZZ-1', label: 'Z', quantity: 1 }] },
    { parts: [{ sku: 'AAA-1', label: 'A', quantity: 1 }] },
  ];
  assert.deepEqual(manifestFor(jobs).map((m) => m.sku), ['AAA-1', 'ZZZ-1']);
  assert.deepEqual(manifestFor([...jobs].reverse()).map((m) => m.sku), ['AAA-1', 'ZZZ-1']);
});

test('a job with no parts contributes no manifest line', () => {
  assert.deepEqual(manifestFor([{ parts: [] }, {}]), []);
});

// --- the ordering ------------------------------------------------------------

test('stops are ordered nearest-neighbour from the seed', () => {
  // A deliberately unambiguous line of three, entered out of order.
  const stops = [
    { id: 'far', campus: { lat: 1.30, lng: 103.90 } },
    { id: 'near', campus: { lat: 1.30, lng: 103.81 } },
    { id: 'start', campus: { lat: 1.30, lng: 103.80 } },
  ];
  const ordered = orderStops(stops, 2);
  assert.deepEqual(ordered.map((s) => s.id), ['start', 'near', 'far']);
  assert.equal(ordered[0].legMetres, 0, 'the first stop has no leg before it');
  assert.ok(ordered[1].legMetres < ordered[2].legMetres);
});

test('each leg is the straight-line distance from the previous stop', () => {
  const stops = [
    { id: 'a', campus: { lat: 1.30, lng: 103.80 } },
    { id: 'b', campus: { lat: 1.31, lng: 103.82 } },
  ];
  const ordered = orderStops(stops, 0);
  const expected = metresBetween(stops[0].campus, stops[1].campus);
  assert.ok(Math.abs(ordered[1].legMetres - expected) < 1e-6);
});

test('ordering an empty list produces no route', () => {
  assert.deepEqual(orderStops([]), []);
});

// --- the plan ----------------------------------------------------------------

test('jobs group into one route per trade, and stops group by campus', () => {
  const { store, at } = bootedStore();
  const plan = store.dispatchPlan(at);

  const trades = plan.routes.map((r) => r.trade);
  assert.equal(new Set(trades).size, trades.length, 'a trade gets exactly one route');
  assert.ok(plan.routes.length >= 2, 'the board should show more than one crew');

  for (const route of plan.routes) {
    const campuses = route.stops.map((s) => s.campus.id);
    assert.equal(new Set(campuses).size, campuses.length,
      'two jobs at one campus are one stop, not two');
    assert.equal(
      route.stops.reduce((n, s) => n + s.jobs.length, 0),
      route.jobs,
      'every job on the route belongs to one of its stops',
    );
    for (const job of route.stops.flatMap((s) => s.jobs)) {
      assert.equal(job.trade, route.trade, 'a route carries only its own trade');
    }
  }
});

test('stop numbers run 1..n in visiting order', () => {
  const { store, at } = bootedStore();
  for (const route of store.dispatchPlan(at).routes) {
    assert.deepEqual(
      route.stops.map((s) => s.sequence),
      route.stops.map((_, i) => i + 1),
    );
  }
});

test('the first stop is the highest-ranked campus with work of that trade — DoD 6', () => {
  const { store, at } = bootedStore();
  const order = new Map(store.ranked().map((r, i) => [r.campus.id, i]));

  for (const route of store.dispatchPlan(at).routes) {
    const best = Math.min(...route.stops.map((s) => order.get(s.campus.id)));
    assert.equal(
      order.get(route.stops[0].campus.id),
      best,
      'the route must start where the portfolio says the trouble is',
    );
  }
});

test('the route total is the sum of its legs', () => {
  const { store, at } = bootedStore();
  for (const route of store.dispatchPlan(at).routes) {
    const sum = route.stops.reduce((n, s) => n + s.legMetres, 0);
    assert.ok(Math.abs(route.totalMetres - sum) < 1e-6);
  }
});

test('the counterfactual counts a campus once, however many crews go there', () => {
  const { store, at } = bootedStore();
  const plan = store.dispatchPlan(at);
  const visited = new Set(plan.routes.flatMap((r) => r.stops.map((s) => s.campus.id)));

  assert.equal(plan.stops, visited.size);
  assert.equal(plan.saving.stops, visited.size);
  assert.equal(plan.saving.campusesUnderContract, CAMPUSES.length);
  assert.equal(plan.saving.searchesAvoided, CAMPUSES.length - visited.size);
  assert.equal(plan.saving.walkMinutes, WALK_MINUTES_PER_CAMPUS);
  assert.equal(plan.saving.walkHours, (CAMPUSES.length * WALK_MINUTES_PER_CAMPUS) / 60);
  assert.equal(plan.saving.visitHours, (visited.size * WALK_MINUTES_PER_CAMPUS) / 60);
  // THE ARGUMENT ONLY WORKS IF THE PLAN IS SMALLER THAN THE WALK.
  assert.ok(visited.size < CAMPUSES.length);
});

test('the plan contains work with no alarm behind it — DoD 4', () => {
  const { store, at } = bootedStore();
  const plan = store.dispatchPlan(at);
  const jobs = plan.routes.flatMap((r) => r.stops.flatMap((s) => s.jobs));

  assert.ok(plan.planned > 0, 'a board of only alarms describes a reactive operation');
  assert.ok(
    jobs.some((j) => j.raisedFrom === null),
    'a work order must be able to exist without a threshold crossing',
  );
});

test('a closed job leaves the board', () => {
  const { store, at } = bootedStore();
  const before = store.dispatchPlan(at);
  const job = before.routes[0].stops[0].jobs[0];

  for (const next of [
    WORK_ORDER_STATUS.ASSIGNED, WORK_ORDER_STATUS.IN_PROGRESS, WORK_ORDER_STATUS.CLOSED,
  ]) {
    store.advanceWorkOrder(job.id, next, { actor: 'Duty Engineer', at });
  }

  const after = store.dispatchPlan(at);
  assert.equal(after.jobs, before.jobs - 1);
  assert.ok(
    !after.routes.flatMap((r) => r.stops.flatMap((s) => s.jobs)).some((j) => j.id === job.id),
  );
});

test('an estate with no open work produces an empty board, not a zero', () => {
  const plan = buildPlan({
    workOrders: [],
    ranked: [],
    now: MORNING.getTime(),
    campusesUnderContract: CAMPUSES.length,
    walkMinutes: WALK_MINUTES_PER_CAMPUS,
  });
  assert.deepEqual(plan.routes, []);
  assert.equal(plan.jobs, 0);
  assert.equal(plan.stops, 0);
  assert.equal(plan.saving.searchesAvoided, CAMPUSES.length);
});

test('the plan survives being destructured off the store', () => {
  const { store, at } = bootedStore();
  // A view that does `const { dispatchPlan } = store` must not get a function that
  // throws. The ranking is a closure, not a `this` lookup, and this is what says so.
  const { dispatchPlan } = store;
  assert.equal(dispatchPlan(at).jobs, store.dispatchPlan(at).jobs);
});

test('no price, cost or rate reaches the plan — we do not know their rates', () => {
  const { store, at } = bootedStore();
  const plan = store.dispatchPlan(at);
  const serialised = JSON.stringify(plan);

  // WHOLE WORDS. "End of rated life" is how a lighting round is actually written up, and
  // a substring match would fail on it — a test that cries wolf gets deleted, and then
  // the thing it was guarding stops being guarded.
  //
  // THE BOUNDARY IS `\\b`, NOT `\b`. Inside a template literal `\b` is a backspace
  // character rather than a word boundary, so a pattern built from it can never match and
  // the guard passes on anything at all. It did, silently, from the day it was written
  // until this change needed the same protection on two more modules and read it again.
  for (const word of [
    'price', 'prices', 'cost', 'costs', 'rate', 'rates', 'dollar', 'dollars',
    'currency', 'sgd', 'usd', 'billing', 'invoice', 'charge',
  ]) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(serialised),
      `the plan must carry no "${word}"`,
    );
  }
  assert.ok(!/[$€£]/.test(serialised), 'no currency symbol anywhere in the plan');
  // ANTI-VACUITY: the plan is not empty, so the absences above mean something.
  assert.ok(plan.routes.length > 0 && serialised.length > 1000);
});

test('a job on the board carries no measurement — DoD 4', () => {
  const { store, at } = bootedStore();
  const jobs = store.dispatchPlan(at).routes.flatMap((r) => r.stops.flatMap((s) => s.jobs));
  assert.ok(jobs.length > 0);
  for (const job of jobs) {
    for (const key of ['value', 'unit', 'metric', 'threshold', 'thresholds', 'severity']) {
      assert.ok(!(key in job), `a work order must not carry "${key}"`);
    }
    assert.ok('trade' in job && 'crew' in job && 'dueAt' in job);
  }
});
