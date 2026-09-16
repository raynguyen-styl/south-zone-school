/**
 * alarms.test.js — the two lifecycles, and the operations that deliberately do not exist.
 * Tasks 7.3, 7.4 and 7.5.
 *
 * `qa/no-conflation.mjs` runs the same argument against a whole 48-campus estate. These
 * are the unit-level versions: faster, and they name the individual rule that broke rather
 * than the property that stopped holding.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ALARM_STATUS, ALARM_STATUSES, createAlarms } from '../src/state/alarms.js';
import {
  WORK_ORDER_STATUS, WORK_ORDER_STATUSES, createWorkOrders, isOpen, isOverdue,
  statusWords,
} from '../src/state/workOrders.js';
import {
  ACTORS, CREW_FOR_TRADE, PRIORITIES, PROPOSAL_FOR, TRADES,
  proposalFor, responseTargetMs,
} from '../src/data/dispatch.js';
import { PILOT_CAMPUS_ID, SCENARIO_HOSTS } from '../src/data/roster.js';
import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { partsPhrase } from '../src/ui/workOrderPanel.js';

const ACTOR = 'Duty Engineer';
const T0 = 1_700_000_000_000;
const MINUTE = 60_000;
const SEED = 7;
const INTERVAL_MS = 600_000;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);

/**
 * One condition, shaped the way the engine shapes them.
 * @param {string} id the condition id
 * @param {object} [over] fields to override
 * @returns {object} the condition
 */
function condition(id, over = {}) {
  return {
    id,
    kind: 'water-leak',
    severity: 'CRITICAL',
    campusId: PILOT_CAMPUS_ID,
    roomId: 'a1-05-washroom',
    stale: false,
    ...over,
  };
}

// --- the alarm ledger -------------------------------------------------------

test('a condition seen for the first time raises an active alarm', () => {
  const alarms = createAlarms();
  alarms.sync([condition('x:flow_lpm')], T0);
  const a = alarms.byId('x:flow_lpm');
  assert.equal(a.status, ALARM_STATUS.ACTIVE);
  assert.equal(a.raisedAt, T0);
  assert.equal(a.history.length, 1);
});

test('an acknowledgement records a role, an instant and a status', () => {
  const alarms = createAlarms();
  alarms.sync([condition('x:flow_lpm')], T0);
  const a = alarms.acknowledge('x:flow_lpm', { actor: ACTOR, at: T0 + MINUTE });

  assert.equal(a.status, ALARM_STATUS.ACKNOWLEDGED);
  assert.equal(a.acknowledgedBy, ACTOR);
  assert.equal(a.acknowledgedAt, T0 + MINUTE);
  const last = a.history[a.history.length - 1];
  assert.deepEqual(last, {
    status: ALARM_STATUS.ACKNOWLEDGED, actor: ACTOR, at: T0 + MINUTE,
  });
});

test('the actor is one of the operational roles, never a person', () => {
  // A fabricated person's name in an audit record is the one thing on these screens that
  // would be untrue rather than simulated.
  for (const a of ACTORS) {
    assert.match(a.label, /Engineer|Manager|Supervisor/);
    assert.doesNotMatch(a.id, /\d/, 'a role id must not look like a staff number');
  }
});

test('an acknowledgement survives a tick that rebuilt every condition', () => {
  const alarms = createAlarms();
  alarms.sync([condition('x:flow_lpm')], T0);
  alarms.acknowledge('x:flow_lpm', { actor: ACTOR, at: T0 });

  // The engine hands back a BRAND NEW object with the same id, as it does every interval.
  alarms.sync([condition('x:flow_lpm')], T0 + 10 * MINUTE);
  assert.equal(alarms.byId('x:flow_lpm').status, ALARM_STATUS.ACKNOWLEDGED);
});

test('acknowledging does not clear, and does not reduce the active count', () => {
  const alarms = createAlarms();
  alarms.sync([condition('a'), condition('b')], T0);
  alarms.acknowledge('a', { actor: ACTOR, at: T0 });

  const counts = alarms.counts();
  assert.equal(counts.active, 2, 'an acknowledged alarm is still the room’s problem');
  assert.equal(counts.unacknowledged, 1);
  assert.equal(counts.cleared, 0);
});

test('an alarm clears only when its condition stops being reported', () => {
  const alarms = createAlarms();
  alarms.sync([condition('a'), condition('b')], T0);
  alarms.sync([condition('b')], T0 + 10 * MINUTE);

  assert.equal(alarms.byId('a').status, ALARM_STATUS.CLEARED);
  assert.equal(alarms.byId('a').clearedAt, T0 + 10 * MINUTE);
  assert.equal(alarms.byId('b').status, ALARM_STATUS.ACTIVE);
});

test('there is no operation that clears an alarm', () => {
  // THE DESIGN IS THE ABSENCE. A person cannot clear an alarm in this platform, and the
  // way to make that true is to give the interface nothing to call.
  const alarms = createAlarms();
  const names = Object.keys(alarms);
  for (const n of names) {
    assert.doesNotMatch(n, /^(clear|resolve|close|dismiss|suppress|shelve)/i);
  }
});

test('a cleared alarm refuses acknowledgement', () => {
  const alarms = createAlarms();
  alarms.sync([condition('a')], T0);
  alarms.sync([], T0 + MINUTE);

  assert.equal(alarms.acknowledge('a', { actor: ACTOR, at: T0 + 2 * MINUTE }), null);
  assert.equal(alarms.byId('a').status, ALARM_STATUS.CLEARED);
});

test('acknowledging twice is a no-op rather than an error', () => {
  const alarms = createAlarms();
  alarms.sync([condition('a')], T0);
  alarms.acknowledge('a', { actor: ACTOR, at: T0 });
  const again = alarms.acknowledge('a', { actor: 'Estates Manager', at: T0 + MINUTE });
  assert.equal(again.acknowledgedBy, ACTOR, 'the first acknowledgement stands');
  assert.equal(again.history.length, 2);
});

test('a condition that returns after clearing is a new alarm, not the old one reopened', () => {
  const alarms = createAlarms();
  alarms.sync([condition('a')], T0);
  alarms.acknowledge('a', { actor: ACTOR, at: T0 });
  alarms.sync([], T0 + MINUTE);
  alarms.sync([condition('a')], T0 + 2 * MINUTE);

  const a = alarms.byId('a');
  assert.equal(a.status, ALARM_STATUS.ACTIVE, 'an intermittent fault is not pre-read');
  assert.equal(a.acknowledgedBy, null);
  assert.equal(a.raisedAt, T0 + 2 * MINUTE);
});

// --- the work order ledger --------------------------------------------------

test('a work order carries a task, and no measurement', () => {
  const jobs = createWorkOrders();
  const wo = jobs.raise({
    campusId: PILOT_CAMPUS_ID,
    roomId: 'a1-05-washroom',
    trade: 'plumbing',
    priority: 'immediate',
    parts: PROPOSAL_FOR['water-leak'].parts,
    raisedFrom: 'x:flow_lpm',
    actor: ACTOR,
    at: T0,
  });

  for (const key of ['trade', 'crew', 'parts', 'priority', 'dueAt', 'raisedBy']) {
    assert.ok(key in wo, `a work order must carry "${key}"`);
  }
  // ---- DoD 4 --------------------------------------------------------------
  for (const key of ['value', 'threshold', 'metric', 'severity', 'unit', 'basis']) {
    assert.equal(key in wo, false, `a work order must not carry "${key}"`);
  }
  assert.equal(wo.crew, CREW_FOR_TRADE.plumbing);
});

test('the due time comes from the demo instant, not from a wall clock', () => {
  const jobs = createWorkOrders();
  const wo = jobs.raise({
    campusId: PILOT_CAMPUS_ID,
    roomId: 'r',
    trade: 'plumbing',
    priority: 'immediate',
    actor: ACTOR,
    at: T0,
  });
  assert.equal(wo.dueAt, T0 + responseTargetMs('immediate'));
  assert.equal(isOverdue(wo, T0 + responseTargetMs('immediate') - 1), false);
  assert.equal(isOverdue(wo, T0 + responseTargetMs('immediate') + 1), true);
});

test('a closed job is never overdue, however late it is read', () => {
  const jobs = createWorkOrders();
  const wo = jobs.raise({
    campusId: 'c', roomId: 'r', trade: 'general', priority: 'immediate', actor: ACTOR, at: T0,
  });
  jobs.advance(wo.id, WORK_ORDER_STATUS.ASSIGNED, { actor: ACTOR, at: T0 });
  jobs.advance(wo.id, WORK_ORDER_STATUS.IN_PROGRESS, { actor: ACTOR, at: T0 });
  jobs.advance(wo.id, WORK_ORDER_STATUS.CLOSED, { actor: ACTOR, at: T0 });
  assert.equal(isOverdue(jobs.byId(wo.id), T0 + 10 ** 9), false);
});

test('ids are deterministic, so a seeded rehearsal reproduces', () => {
  const ids = [0, 1].map(() => {
    const jobs = createWorkOrders();
    return [0, 1, 2].map(() => jobs.raise({
      campusId: 'c', roomId: 'r', trade: 'general', priority: 'scheduled', actor: ACTOR, at: T0,
    }).id);
  });
  assert.deepEqual(ids[0], ids[1]);
  assert.deepEqual(ids[0], ['wo-1001', 'wo-1002', 'wo-1003']);
});

test('an illegal transition throws rather than quietly succeeding', () => {
  const jobs = createWorkOrders();
  const wo = jobs.raise({
    campusId: 'c', roomId: 'r', trade: 'general', priority: 'scheduled', actor: ACTOR, at: T0,
  });
  // A ledger that absorbs a bad transition is a ledger nobody can trust to report what
  // happened.
  assert.throws(
    () => jobs.advance(wo.id, WORK_ORDER_STATUS.CLOSED, { actor: ACTOR, at: T0 }),
    /cannot go from OPEN to CLOSED/,
  );
  jobs.advance(wo.id, WORK_ORDER_STATUS.CANCELLED, { actor: ACTOR, at: T0 });
  assert.throws(
    () => jobs.advance(wo.id, WORK_ORDER_STATUS.CLOSED, { actor: ACTOR, at: T0 }),
    /cannot go from CANCELLED to CLOSED/,
  );
});

test('the interface is never offered a transition the ledger would refuse', () => {
  const jobs = createWorkOrders();
  const wo = jobs.raise({
    campusId: 'c', roomId: 'r', trade: 'general', priority: 'scheduled', actor: ACTOR, at: T0,
  });
  for (const next of jobs.nextFor(wo.id)) {
    assert.ok(WORK_ORDER_STATUSES.has(next));
  }
  jobs.advance(wo.id, WORK_ORDER_STATUS.ASSIGNED, { actor: ACTOR, at: T0 });
  jobs.advance(wo.id, WORK_ORDER_STATUS.IN_PROGRESS, { actor: ACTOR, at: T0 });
  jobs.advance(wo.id, WORK_ORDER_STATUS.CLOSED, { actor: ACTOR, at: T0 });
  assert.deepEqual(jobs.nextFor(wo.id), [], 'a closed job offers nothing');
});

test('the two status vocabularies share no word', () => {
  // One shared word is how two lifecycles become one table with a type column, which is
  // the shape that fails DoD 4.
  const shared = [...ALARM_STATUSES].filter((s) => WORK_ORDER_STATUSES.has(s));
  assert.deepEqual(shared, []);
});

test('a work order module cannot reach an alarm', async () => {
  const { readFileSync } = await import('node:fs');
  const text = readFileSync(new URL('../src/state/workOrders.js', import.meta.url), 'utf8');
  const imports = [...text.matchAll(/^import .*?from '(.+?)';$/gm)].map((m) => m[1]);
  assert.equal(
    imports.some((i) => i.includes('alarms')),
    false,
    'workOrders.js imports the alarm ledger — the moment it can reach an alarm’s status, '
    + 'somebody will make closing a job clear one',
  );
});

// --- the dispatch data ------------------------------------------------------

test('every condition kind the engine can raise has a proposal', () => {
  const engine = createEngine({
    campusIds: [PILOT_CAMPUS_ID, SCENARIO_HOSTS['silent-sensor'], SCENARIO_HOSTS['burnt-lighting']],
    seed: SEED,
    deviations: allDeviations(SEED),
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine });
  for (let i = 0; i < 12; i += 1) store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));

  const kinds = new Set(store.conditions().map((c) => c.kind));
  assert.ok(kinds.size >= 3, 'the scripted scenarios raise several kinds');
  for (const kind of kinds) {
    assert.ok(PROPOSAL_FOR[kind], `no proposal for condition kind "${kind}"`);
  }
});

test('every proposal names a real trade and a real priority', () => {
  const trades = new Set(TRADES.map((t) => t.id));
  const priorities = new Set(PRIORITIES.map((p) => p.id));
  for (const [kind, p] of Object.entries(PROPOSAL_FOR)) {
    assert.ok(trades.has(p.trade), `"${kind}" proposes unknown trade "${p.trade}"`);
    assert.ok(priorities.has(p.priority), `"${kind}" proposes unknown priority`);
    for (const part of p.parts) {
      assert.equal(typeof part.sku, 'string');
      assert.ok(part.quantity > 0, 'a parts line with no quantity is not a parts line');
    }
  }
});

test('a silent sensor proposes a job too', () => {
  // DoD 3 does not stop at the screen. A device that has gone quiet gets a technician
  // sent to it, exactly as a burnt lamp does.
  const p = proposalFor('sensor-stale');
  assert.equal(p.trade, 'electrical');
  assert.ok(p.parts.length > 0);
});

test('an unknown kind still gets a trade rather than throwing mid-demo', () => {
  const p = proposalFor('something-invented-later');
  assert.equal(p.trade, 'general');
});

test('an empty parts list says so rather than printing a zero', () => {
  assert.equal(partsPhrase([]), 'No parts required');
  assert.match(partsPhrase(PROPOSAL_FOR.lighting.parts), /3 × LED tube/);
});

test('a status reads as words, not as an identifier', () => {
  assert.equal(statusWords(WORK_ORDER_STATUS.IN_PROGRESS), 'IN PROGRESS');
});

// --- the store, with both ledgers under it ----------------------------------

/**
 * A booted estate with its scripted faults established.
 * @returns {object} the store
 */
function bootedStore() {
  const engine = createEngine({
    campusIds: [PILOT_CAMPUS_ID, SCENARIO_HOSTS['burnt-lighting']],
    seed: SEED,
    deviations: allDeviations(SEED),
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine });
  for (let i = 0; i < 8; i += 1) store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
  return store;
}

test('ticking alone raises no work order', () => {
  // The rule engine does not dispatch technicians on a threshold crossing.
  const store = bootedStore();
  assert.equal(store.workOrders(PILOT_CAMPUS_ID).length, 0);
  assert.equal(store.workOrderCounts(MORNING).open, 0);
  assert.ok(store.alarmCounts().active > 0, 'and it did raise alarms');
});

test('the store attaches the alarm lifecycle without mutating the condition', () => {
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  const first = store.conditions()[0];
  assert.equal(first.acknowledged, false);
  assert.equal(first.alarmStatus, 'ACTIVE');

  store.acknowledge(first.id, { actor: ACTOR, at });
  const again = store.conditions().find((c) => c.id === first.id);
  assert.equal(again.acknowledged, true);
  assert.equal(again.acknowledgedBy, ACTOR);
  // The object handed out before the acknowledgement is a copy and did not change under
  // the caller — the engine's conditions stay pure.
  assert.equal(first.acknowledged, false);
});

test('a room carries its jobs as a separate list from its conditions', () => {
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  const c = store.conditions()[0];
  store.raiseWorkOrder({
    campusId: c.campusId,
    roomId: c.roomId,
    raisedFrom: c.id,
    trade: 'plumbing',
    priority: 'immediate',
    parts: [],
    actor: ACTOR,
    at,
  });

  const room = store.room(c.campusId, c.roomId);
  assert.equal(room.workOrders.length, 1);
  assert.ok(room.conditions.length > 0);
  // Two lists, never merged.
  assert.equal(room.conditions.some((x) => 'trade' in x), false);
  assert.equal(room.workOrders.some((w) => 'severity' in w), false);
});

test('a campus states its open jobs beside its status, never inside it', () => {
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  const c = store.conditions()[0];
  const before = store.campus(c.campusId).features.status;

  store.raiseWorkOrder({
    campusId: c.campusId,
    roomId: c.roomId,
    trade: 'general',
    priority: 'scheduled',
    actor: ACTOR,
    at,
  });

  const twin = store.campus(c.campusId);
  assert.equal(twin.features.openWorkOrders, 1);
  assert.equal(twin.features.status, before, 'a job must not change a campus’s status');
});

test('the store offers no way to clear an alarm', () => {
  const store = bootedStore();
  for (const name of Object.keys(store)) {
    assert.doesNotMatch(name, /^(clearAlarm|resolveAlarm|closeAlarm|dismissAlarm)/i);
  }
});

test('a job already raised is not offered again', () => {
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  const c = store.conditions()[0];
  assert.equal(c.hasWorkOrder, false);

  store.raiseWorkOrder({
    campusId: c.campusId,
    roomId: c.roomId,
    raisedFrom: c.id,
    trade: 'plumbing',
    priority: 'immediate',
    actor: ACTOR,
    at,
  });
  const again = store.conditions().find((x) => x.id === c.id);
  assert.equal(again.hasWorkOrder, true);

  // Closing it frees the condition to have another raised — the fault is still there.
  const wo = store.workOrders(c.campusId)[0];
  store.advanceWorkOrder(wo.id, WORK_ORDER_STATUS.CANCELLED, { actor: ACTOR, at });
  assert.equal(
    store.conditions().find((x) => x.id === c.id).hasWorkOrder,
    false,
  );
  assert.equal(isOpen(store.workOrders(c.campusId)[0]), false);
});
