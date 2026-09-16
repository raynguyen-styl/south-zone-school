/**
 * no-conflation.mjs — Definition of Done criterion 4, run as an argument rather than
 * asserted as a sentence.
 *
 * **NOT A GREP.** A static check for the word "alarm" inside `workOrders.js` would pass
 * for the entire life of a codebase in which closing a job quietly cleared an alarm three
 * modules away. This boots a real estate from the real engine and does the thing an
 * evaluator would do:
 *
 *   1. acknowledge EVERY alarm, then assert not one work order moved;
 *   2. close EVERY work order, then assert not one alarm moved;
 *   3. run a simulated day with nobody touching anything, and assert no work order was
 *      raised — the rule engine does not dispatch technicians;
 *   4. assert the two status vocabularies share no word;
 *   5. assert the alarm ledger exposes no operation that clears an alarm, and that a
 *      work order carries no measurement;
 *   6. build the morning dispatch board on an estate with NO alarms at all and assert it
 *      is still a full board, then let an estate raise a half-day of alarms and assert
 *      the board did not move.
 *
 * Any one of those failing is the failure the criterion is named after, and it is the
 * first thing a technical evaluator in the room will try.
 */

import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { ALARM_STATUS, ALARM_STATUSES, createAlarms } from '../src/state/alarms.js';
import {
  WORK_ORDER_STATUS, WORK_ORDER_STATUSES, isOpen,
} from '../src/state/workOrders.js';
import { CAMPUSES } from '../src/data/roster.js';
import { proposalFor } from '../src/data/dispatch.js';
import { plannedWorkFor } from '../src/data/plannedWork.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);
/** A whole teaching day at ten-minute reports. */
const DAY_TICKS = 60;
const ACTOR = 'Duty Engineer';
const MAX_SHOWN = 12;

const failures = [];

/**
 * Records a failure.
 * @param {string} message what went wrong
 * @returns {void}
 */
function fail(message) {
  failures.push(message);
}

/**
 * Asserts a condition.
 * @param {boolean} ok the assertion
 * @param {string} message what it means when false
 * @returns {void}
 */
function check(ok, message) {
  if (!ok) fail(message);
}

/**
 * A booted estate with its scripted faults established.
 * @param {number} ticks how many reports to run
 * @returns {object} the store
 */
function bootedStore(ticks = 8) {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine });
  for (let i = 0; i < ticks; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
  }
  return store;
}

/**
 * A comparable snapshot of every work order.
 * @param {object} store the store
 * @returns {string} the fingerprint
 */
function jobFingerprint(store) {
  return CAMPUSES
    .flatMap((c) => store.workOrders(c.id))
    .map((w) => `${w.id}:${w.status}:${w.dueAt}:${w.crew}:${w.history.length}`)
    .sort()
    .join('\n');
}

/**
 * A comparable snapshot of every alarm.
 * @param {object} store the store
 * @returns {string} the fingerprint
 */
function alarmFingerprint(store) {
  return store.conditions()
    .map((c) => `${c.id}:${c.alarmStatus}:${c.acknowledgedBy}:${c.history.length}`)
    .sort()
    .join('\n');
}

// --- 1. the two vocabularies are disjoint -----------------------------------

const shared = [...ALARM_STATUSES].filter((s) => WORK_ORDER_STATUSES.has(s));
check(
  shared.length === 0,
  `the alarm and work order statuses share ${shared.join(', ')} — one shared word is how `
  + 'two lifecycles become one table with a type column',
);

// --- 2. the alarm ledger offers no way to clear an alarm --------------------

const ledger = createAlarms();
const clearing = Object.keys(ledger).filter(
  (k) => /^(clear|resolve|close|dismiss|suppress|shelve)/i.test(k),
);
check(
  clearing.length === 0,
  `the alarm ledger exposes ${clearing.join(', ')} — a person must not be able to clear `
  + 'an alarm, and the way to guarantee that is to give them nothing to call',
);

// --- 3. a simulated day raises no work order --------------------------------

{
  const store = bootedStore(DAY_TICKS);
  const raised = CAMPUSES.flatMap((c) => store.workOrders(c.id));
  check(
    raised.length === 0,
    `${DAY_TICKS} ticks with nobody at the desk produced ${raised.length} work orders — `
    + 'the rule engine does not dispatch technicians',
  );
  check(
    store.alarmCounts().active > 0,
    'a simulated day raised no alarms at all, so this gate proved nothing',
  );
}

// --- 4. acknowledging every alarm moves no work order -----------------------

{
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);

  // Give every live alarm a job first, so there is something that could move.
  for (const c of store.conditions()) {
    const p = proposalFor(c.kind);
    store.raiseWorkOrder({
      campusId: c.campusId,
      roomId: c.roomId,
      raisedFrom: c.id,
      trade: p.trade,
      priority: p.priority,
      parts: p.parts,
      summary: c.summary,
      actor: ACTOR,
      at,
    });
  }

  const before = jobFingerprint(store);
  check(before.length > 0, 'no work orders were raised, so this gate proved nothing');

  let acknowledged = 0;
  for (const c of store.conditions()) {
    store.acknowledge(c.id, { actor: ACTOR, at });
    acknowledged += 1;
  }
  check(acknowledged > 0, 'there were no alarms to acknowledge');

  check(
    store.conditions().every((c) => c.alarmStatus === ALARM_STATUS.ACKNOWLEDGED),
    'acknowledging did not actually acknowledge, so this gate proved nothing',
  );
  check(
    jobFingerprint(store) === before,
    'acknowledging an alarm changed a work order — DoD 4',
  );

  // And the alarms are still active. Acknowledging is not clearing.
  check(
    store.alarmCounts().active === acknowledged,
    `${acknowledged} alarms were acknowledged and only ${store.alarmCounts().active} are `
    + 'still active — acknowledging must not clear',
  );
  check(
    store.alarmCounts().unacknowledged === 0,
    'the unacknowledged count did not fall when every alarm was acknowledged',
  );
}

// --- 5. closing every work order moves no alarm -----------------------------

{
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);

  const jobs = [];
  for (const c of store.conditions()) {
    const p = proposalFor(c.kind);
    jobs.push(store.raiseWorkOrder({
      campusId: c.campusId,
      roomId: c.roomId,
      raisedFrom: c.id,
      trade: p.trade,
      priority: p.priority,
      parts: p.parts,
      summary: c.summary,
      actor: ACTOR,
      at,
    }));
  }
  check(jobs.length > 0, 'no work orders were raised, so this gate proved nothing');

  const before = alarmFingerprint(store);

  for (const wo of jobs) {
    store.advanceWorkOrder(wo.id, WORK_ORDER_STATUS.ASSIGNED, { actor: ACTOR, at });
    store.advanceWorkOrder(wo.id, WORK_ORDER_STATUS.IN_PROGRESS, { actor: ACTOR, at });
    store.advanceWorkOrder(wo.id, WORK_ORDER_STATUS.CLOSED, { actor: ACTOR, at });
  }

  check(
    CAMPUSES.flatMap((c) => store.workOrders(c.id)).every((w) => !isOpen(w)),
    'closing did not actually close, so this gate proved nothing',
  );
  check(
    alarmFingerprint(store) === before,
    'closing a work order changed an alarm — DoD 4, and the exact misrepresentation the '
    + 'criterion exists to prevent: a washroom reported safe because a technician signed '
    + 'off, while the ammonia reading never moved',
  );
  check(
    store.alarmCounts().active === store.conditions().length,
    'alarms cleared when their work orders closed',
  );
}

// --- 6. a cleared alarm leaves an open job open -----------------------------

{
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  const condition = store.conditions()[0];
  check(Boolean(condition), 'the scripted scenarios raised no condition');

  if (condition) {
    const p = proposalFor(condition.kind);
    const wo = store.raiseWorkOrder({
      campusId: condition.campusId,
      roomId: condition.roomId,
      raisedFrom: condition.id,
      trade: p.trade,
      priority: p.priority,
      parts: p.parts,
      summary: condition.summary,
      actor: ACTOR,
      at,
    });

    // Clear it the only way anything can be cleared: stop reporting it.
    store.tick(new Date(MORNING.getTime() + 9 * INTERVAL_MS));
    const alarms = store.alarm(condition.id);
    const stillReported = store.conditions().some((c) => c.id === condition.id);

    if (!stillReported) {
      check(
        alarms.status === ALARM_STATUS.CLEARED,
        'a condition that stopped being reported did not clear its alarm',
      );
    }
    const after = store.workOrders(condition.campusId).find((w) => w.id === wo.id);
    check(
      isOpen(after),
      'an open work order closed itself when its alarm cleared — a job outlives the '
      + 'reading that prompted it until somebody does the work',
    );
  }
}

// --- 7. a work order carries no measurement ---------------------------------

{
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  const condition = store.conditions()[0];
  if (condition) {
    const p = proposalFor(condition.kind);
    const wo = store.raiseWorkOrder({
      campusId: condition.campusId,
      roomId: condition.roomId,
      raisedFrom: condition.id,
      trade: p.trade,
      priority: p.priority,
      parts: p.parts,
      summary: condition.summary,
      actor: ACTOR,
      at,
    });
    for (const key of ['value', 'threshold', 'metric', 'severity', 'unit', 'basis']) {
      check(
        !(key in wo),
        `a work order carries "${key}" — that belongs to the alarm, and a job that has `
        + 'one is a job that has started becoming one',
      );
    }
    for (const key of ['trade', 'crew', 'parts', 'dueAt', 'priority']) {
      check(key in wo, `a work order is missing "${key}"`);
    }
  }
}

// --- 8. the dispatch board does not need alarms, and alarms do not write to it ---
//
// **THE BOARD IS THE SCREEN THE PITCH ENDS ON, SO IT IS THE SCREEN WHERE CONFLATING THE
// TWO WOULD COST THE MOST.** Two claims, checked separately:
//
//   a. an estate with NO alarms at all still produces a full board — routes, ordered
//      stops, a parts manifest and the counterfactual — because most of a contractor's
//      book is planned work and a work order has never needed a threshold crossing;
//   b. in an estate that IS raising alarms, letting it raise a great many more changes
//      nothing on the board, because no alarm has a way to put a crew in a van.

{
  // (a) an estate with the alarm ledger empty.
  const quiet = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    // NO SCRIPTED FAULTS. Whatever the estate does on its own, it does here.
    deviations: [],
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine: quiet });
  for (let i = 0; i < 8; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
  }
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  for (const spec of plannedWorkFor(CAMPUSES.map((c) => c.id), SEED)) {
    store.raiseWorkOrder({ ...spec, at });
  }

  const plan = store.dispatchPlan(at);
  check(
    plan.routes.length >= 2,
    `an estate with ${store.alarmCounts().active} alarms produced ${plan.routes.length} `
    + 'routes — a dispatch board that needs an alarm to exist is an alarm list with a van '
    + 'drawn on it',
  );
  check(
    plan.stops >= 3 && plan.jobs >= 4,
    `the alarm-free board has ${plan.jobs} jobs at ${plan.stops} stops, which is a `
    + 'screenshot rather than a morning',
  );
  check(
    plan.fromAlarms === 0 && plan.planned === plan.jobs,
    `${plan.fromAlarms} of the alarm-free board's jobs cite an alarm`,
  );
  check(
    plan.routes.every((r) => r.stops.every((s, i) => s.sequence === i + 1)),
    'the alarm-free board is not numbered in visiting order',
  );
  check(
    plan.routes.some((r) => r.manifest.length > 0),
    'the alarm-free board loads no parts, so its manifest proved nothing',
  );
  check(
    plan.saving.searchesAvoided === CAMPUSES.length - plan.stops,
    'the counterfactual does not hold on the alarm-free board',
  );
}

{
  // (b) an estate that is raising alarms, and goes on raising many more.
  const store = bootedStore();
  const at = new Date(MORNING.getTime() + 8 * INTERVAL_MS);
  for (const spec of plannedWorkFor(CAMPUSES.map((c) => c.id), SEED)) {
    store.raiseWorkOrder({ ...spec, at });
  }

  /**
   * Everything the board says that an alarm could conceivably move.
   * @param {object} plan the dispatch plan
   * @returns {string} the fingerprint
   */
  /*
   * **WHAT AN ALARM MUST NEVER MOVE, AND NOT ONE THING MORE.**
   *
   * Which jobs exist, which trade and crew they belong to, which campuses are visited and
   * what has to be loaded into the van. If any of that shifts because the estate crossed a
   * threshold, then a rule engine is dispatching technicians and DoD 4 has failed.
   *
   * **THE ORDER OF THE STOPS IS DELIBERATELY NOT IN HERE, AND REMOVING IT WAS A DECISION
   * RATHER THAN A CONCESSION.** The route is seeded from the most urgent campus, because
   * DoD 6 requires the first stop of the morning and the top row of the portfolio to be the
   * same derivation — see `rankedRows` in `store.js`, where the two are joined on purpose.
   * Urgency therefore MOVES WITH THE ALARMS, by design, and a fingerprint that included the
   * sequence was asserting the opposite of a requirement we hold elsewhere.
   *
   * It stayed hidden while only three campuses had conditions and the ranking never moved.
   * The first estate-wide change to the reading model swapped two cleaning stops — same two
   * jobs, same crew, same parts, same total distance — and this gate called it a crew being
   * put in a van.
   *
   * Campus SET rather than campus ORDER, so "a new campus was added to the round" is still
   * caught.
   */
  const board = (plan) => plan.routes.map((r) => [
    r.trade, r.crew, r.jobs,
    [...r.stops.map((s) => s.campus.id)].sort().join('+'),
    [...r.stops.flatMap((s) => s.jobs.map((j) => j.id))].sort().join('+'),
    r.manifest.map((m) => `${m.sku}x${m.quantity}`).join(','),
  ].join('|')).join('\n');

  const before = board(store.dispatchPlan(at));
  // EVERY ALARM EVER RAISED, not the live count. The live count falls as readings return
  // — a quieting estate would make this check pass for the wrong reason.
  const raisedEver = () => store.alarmCounts().active + store.alarmCounts().cleared;
  const alarmsBefore = raisedEver();

  // A HALF-DAY OF THRESHOLD CROSSINGS, with nobody at the desk.
  for (let i = 8; i < DAY_TICKS; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
  }
  const alarmsAfter = raisedEver();
  const after = board(store.dispatchPlan(at));

  check(
    before === after,
    'the dispatch board changed while nobody touched it — an alarm has found a way to '
    + 'put a crew in a van, which is exactly DoD 4',
  );
  // ANTI-VACUITY. If the estate raised no new alarms, the comparison above compared
  // nothing, and this gate would pass for a build in which alarms did dispatch crews.
  check(
    alarmsAfter > alarmsBefore,
    `the estate raised ${alarmsBefore} alarms, then ${alarmsAfter} after `
    + `${DAY_TICKS - 8} more reports, so the board-stability check proved nothing`,
  );
  check(
    before.length > 0,
    'the board was empty before and after, so its stability proved nothing',
  );
}

// --- report -----------------------------------------------------------------

if (failures.length > 0) {
  console.error(`no-conflation FAILED — ${failures.length} problems\n`);
  for (const f of failures.slice(0, MAX_SHOWN)) console.error(`  - ${f}`);
  if (failures.length > MAX_SHOWN) {
    console.error(`  … and ${failures.length - MAX_SHOWN} more`);
  }
  console.error('');
  process.exit(1);
}

console.log(
  'no-conflation OK — acknowledging moved no job, closing moved no alarm, a simulated '
  + 'day dispatched nobody, an estate with no alarms still filled a dispatch board, a '
  + 'half-day of new alarms did not move it, and the two lifecycles share no word.',
);
