/**
 * no-conflation.mjs — Definition of Done criterion 4, run as an argument rather than
 * asserted as a sentence.
 *
 * **NOT A GREP.** A static check for the word "alarm" inside the work-order ledger would
 * pass for the entire life of a codebase in which closing a job quietly cleared an alarm
 * three modules away. This boots the real platform and does what an evaluator would do:
 *
 *   1. acknowledge EVERY alarm, then assert not one work order moved;
 *   2. assign and close EVERY work order, then assert not one alarm moved;
 *   3. run a simulated day with nobody touching anything, and assert the rule engine
 *      dispatched nobody — every job on the board came from the maintenance calendar;
 *   4. assert the two status vocabularies share no word;
 *   5. assert an alarm carries no assignee, trade, parts or due time, and a work order
 *      carries no reading, threshold, metric or severity;
 *   6. assert the ledger exposes no operation that clears an alarm by hand — an alarm
 *      clears when the rule engine stops reporting the condition, and only then.
 *
 * Any one of those failing is the failure the criterion is named after, and it is the first
 * thing a technical evaluator in the room will try.
 */

import process from 'node:process';
import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { campusForPlan, campusById } from '../src/data/roster.js';
import { proposeAssignments } from '../src/platform/ledgers/proposal.js';
import { CARETAKERS } from '../src/data/caretakers.js';
import { ALARM_STATUS, ALARM_STATUSES, createAlarms } from '../src/platform/ledgers/alarms.js';
import {
  isOpen, isOverdue, WORK_ORDER_STATUS, WORK_ORDER_STATUSES,
} from '../src/platform/ledgers/workOrders.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const START = Date.UTC(2026, 8, 22, 23, 0, 0);
/** A whole teaching day at ten-minute reports. */
const DAY_TICKS = 60;
const ACTOR = 'Duty Engineer';
const MAX_SHOWN = 12;

const failures = [];

/**
 * Records a failure.
 * @param {string} rule which rule
 * @param {string} detail what was observed
 * @returns {void}
 */
function fail(rule, detail) {
  failures.push(`  ${rule}\n      ${detail}`);
}

/**
 * Asserts.
 * @param {boolean} ok the assertion
 * @param {string} rule which rule
 * @param {string} detail what it means when false
 * @returns {void}
 */
function check(ok, rule, detail) {
  if (!ok) fail(rule, detail);
}

/**
 * A booted platform, run for a while so both ledgers have something in them.
 * @param {number} ticks how many reports
 * @returns {object} the platform
 */
function booted(ticks = 24) {
  const p = createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs: START });
  for (const planId of installedPlans()) {
    p.install(campusForPlan(planId), packageFor(planId));
  }
  // A fired scenario, so there is at least one alarm that is not a no-report alarm and the
  // check is not trivially passing on an estate with nothing wrong in it.
  const air = [...p.devices().values()].find((s) => s.device.type === 'washroom-air');
  if (air) {
    p.apply({
      name: 'fireScenario',
      args: { scenarioId: 'conflation-probe', topic: air.device.topic, deviation: { nh3_ppm: 42 } },
      actor: 'Presenter',
      at: START,
    });
  }
  for (let i = 0; i < ticks; i += 1) p.tick(START + i * INTERVAL_MS);
  return p;
}

// --- 4. the vocabularies ------------------------------------------------------

{
  const shared = [...ALARM_STATUSES].filter((s) => WORK_ORDER_STATUSES.has(s));
  check(
    shared.length === 0,
    'the two status vocabularies share a word',
    `"${shared.join('", "')}" means one thing on an alarm and another on a work order. A `
    + 'reader cannot be expected to know which, and neither can a filter.',
  );
}

// --- 6. the alarm ledger offers no way to clear an alarm ----------------------

{
  const ledger = createAlarms();
  const offered = Object.keys(ledger);
  const clearers = offered.filter((k) => /clear|close|resolve|dismiss/i.test(k));
  check(
    clearers.length === 0,
    'the alarm ledger offers a way to clear an alarm by hand',
    `"${clearers.join('", "')}". An alarm clears when the rule engine stops reporting the `
    + 'condition. A button that clears one is a button that hides a leak.',
  );
}

// --- 1. acknowledging every alarm moves no work order -------------------------

{
  const p = booted();
  const before = JSON.stringify(p.workOrders.all());
  const live = p.alarms.live();
  check(live.length > 0, 'nothing to acknowledge', 'the estate raised no alarm to test with.');
  for (const a of live) {
    p.apply({ name: 'acknowledge', args: { id: a.id }, actor: ACTOR, at: START });
  }
  check(
    JSON.stringify(p.workOrders.all()) === before,
    'acknowledging an alarm moved a work order',
    'acknowledging says somebody has read it. It is not doing the work, and the board must '
    + 'not move.',
  );
  check(
    p.alarms.live().length === live.length,
    'acknowledging an alarm cleared it',
    'an acknowledged alarm is still the room\'s problem. It stops being unread, nothing more.',
  );
}

// --- 2. assigning and closing every work order moves no alarm -----------------

{
  const p = booted();
  const before = JSON.stringify(p.alarms.all());
  const jobs = p.workOrders.all().filter(isOpen);
  check(jobs.length > 0, 'nothing to close', 'the board held no open work order to test with.');

  let closed = 0;
  for (const wo of jobs) {
    const candidate = p.candidates(wo.id).eligible[0];
    if (!candidate) continue;
    p.apply({
      name: 'assignWorkOrder',
      args: { id: wo.id, caretakerId: candidate.caretaker.id },
      actor: ACTOR,
      at: START,
    });
    p.apply({
      name: 'advanceWorkOrder',
      args: { id: wo.id, status: WORK_ORDER_STATUS.IN_PROGRESS },
      actor: ACTOR,
      at: START,
    });
    p.apply({
      name: 'advanceWorkOrder',
      args: { id: wo.id, status: WORK_ORDER_STATUS.CLOSED },
      actor: ACTOR,
      at: START,
    });
    closed += 1;
  }
  check(closed > 0, 'no work order could be assigned', 'every job was refused by the roster.');
  check(
    JSON.stringify(p.alarms.all()) === before,
    'closing a work order moved an alarm',
    'the job is done; whether the condition has gone is the rule engine\'s to say on the '
    + 'next report.',
  );
}

// --- 3. the rule engine dispatches nobody -------------------------------------

{
  const p = booted(DAY_TICKS);
  const dispatched = p.workOrders.all().filter((w) => !w.planned);
  check(
    dispatched.length === 0,
    'the rule engine raised a work order',
    `${dispatched.length} job(s) appeared over a simulated day with nobody touching `
    + 'anything. A platform that dispatches technicians on a threshold crossing is a '
    + 'different and much worse product than the one being sold.',
  );
  const fromCalendar = p.workOrders.all().filter((w) => w.visitId !== null);
  check(
    fromCalendar.length === p.workOrders.all().length,
    'a work order appeared from nowhere',
    'every job on an untouched board should trace to a planned visit.',
  );
}

// --- 4. filling the whole board in one press moves no alarm --------------------
//
// **THIS IS THE SHARPEST EDGE OF RULE 4 IN THE PRODUCT.** A control that assigns thirty
// jobs on one click is exactly where an alarm gets swept along: the obvious implementation
// walks "everything open", and "everything open" is a phrase that describes both ledgers.
// So the gate presses it against a board holding both and reads the alarms afterwards.

{
  const p = booted(DAY_TICKS);

  // A board with something in both ledgers. Without an open alarm this proves nothing.
  const before = p.alarms.all().map((a) => JSON.stringify(a));
  check(
    before.length > 0,
    'the simulated day raised no alarm',
    'auto-assign cannot be proved harmless against a board with nothing on it.',
  );

  const proposal = proposeAssignments({
    workOrders: p.workOrders.all(),
    clusterOf: (campusId) => campusById(campusId).cluster,
    isOpen,
    isOverdue,
    now: p.lastAt(),
  });

  check(
    proposal.every((x) => !('alarmId' in x) && !('severity' in x) && !('acknowledge' in x)),
    'a proposal carries an alarm\u2019s field',
    'a proposal is about a work order. An alarm has no assignee to propose.',
  );

  // **PROPOSING WRITES NOTHING AT ALL**, which is the other half of the claim: the operator
  // commits, not the control.
  check(
    p.workOrders.all().every((w) => !w.assignee),
    'proposing an assignment already assigned it',
    'the proposal is meant to be shown and then accepted. A control that writes on the '
    + 'way to being read has made a decision nobody saw.',
  );

  // Now accept every one of them, which is the act the operator takes.
  for (const x of proposal.filter((y) => y.caretakerId)) {
    p.apply({
      name: 'assignWorkOrder',
      args: { id: x.workOrderId, caretakerId: x.caretakerId },
      actor: 'Duty Engineer',
      at: p.lastAt(),
    });
  }

  const after = p.alarms.all().map((a) => JSON.stringify(a));
  check(
    before.length === after.length && before.every((a, i) => a === after[i]),
    'accepting a whole proposal changed an alarm',
    'assigning work is dispatch. Acknowledging a threshold crossing is a different act by '
    + 'a different person, and neither may move the other.',
  );

  // And every caretaker who received work is one the roster actually holds.
  const assigned = p.workOrders.all().filter((w) => w.assignee);
  check(
    assigned.every((w) => CARETAKERS.some((c) => c.id === w.assignee)),
    'a proposal invented an assignee',
    'every assignee must resolve to a caretaker on the roster.',
  );
}

// --- 5. neither entity grows the other's fields -------------------------------

{
  const p = booted();
  for (const a of p.alarms.all()) {
    for (const key of ['assignee', 'trade', 'parts', 'dueAt', 'crew', 'priority']) {
      check(
        !(key in a),
        `an alarm grew "${key}"`,
        `alarm ${a.id}. An alarm is a threshold crossing; it has no assignee and no due `
        + 'time, and giving it one makes acknowledging it look like doing the work.',
      );
    }
  }
  for (const w of p.workOrders.all()) {
    for (const key of ['value', 'threshold', 'metric', 'severity', 'unit', 'stale']) {
      check(
        !(key in w),
        `a work order grew "${key}"`,
        `work order ${w.id}. A job is a task. The reading lives on the alarm.`,
      );
    }
  }
  check(
    p.alarms.all().every((a) => ALARM_STATUSES.has(a.status)),
    'an alarm holds a status that is not an alarm status',
    'the vocabularies have started to leak into each other.',
  );
  check(
    p.workOrders.all().every((w) => WORK_ORDER_STATUSES.has(w.status)),
    'a work order holds a status that is not a work-order status',
    'the vocabularies have started to leak into each other.',
  );
  check(
    ALARM_STATUS.ACKNOWLEDGED !== WORK_ORDER_STATUS.ASSIGNED,
    'acknowledged and assigned are the same value',
    'they are different acts by different people with different consequences.',
  );
}

if (failures.length > 0) {
  console.error(`\n${failures.length} conflation problem(s)\n`);
  console.error(failures.slice(0, MAX_SHOWN).join('\n\n'));
  if (failures.length > MAX_SHOWN) {
    console.error(`\n  ... and ${failures.length - MAX_SHOWN} more`);
  }
  console.error(
    '\nDefinition of Done criterion 4. An alarm is a threshold crossing for engineers; a '
    + 'work order is an assignable human task. They have separate lifecycles and either can '
    + 'outlive the other.\n',
  );
  process.exit(1);
}

console.log(
  'no-conflation OK — alarms and work orders share no status word, no field and no '
  + 'lifecycle, a simulated day dispatched nobody, and filling the whole board in one press '
  + 'moved no alarm.',
);
