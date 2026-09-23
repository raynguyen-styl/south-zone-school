/**
 * assignment.js — who may be given a job, and why they may not.
 *
 * **A BOARD THAT ACCEPTS EVERY ASSIGNMENT HAS NO MODEL OF THE WORK.** The three refusals
 * below are the three questions a supervisor actually asks before handing a job over: do
 * they hold the trade, do they cover the school, are they on shift when it is due. Answering
 * them on screen is the difference between a task list and a dispatch system, and stating
 * WHICH rule refused is what lets the presenter override one deliberately in front of the
 * room rather than shrugging at a red box.
 *
 * **IT TOUCHES NO ALARM, AND IT CANNOT.** This module imports the work-order ledger and the
 * caretaker roster and nothing else. Working-agreement rule 4, made structural: the obvious
 * thing to build is an assign button on an alarm, and an alarm with an assignee makes
 * acknowledging it look like doing the work.
 *
 * @module platform/ledgers/assignment
 */

import { caretakerById, onShiftAt, shiftById } from '../../data/caretakers.js';
import { tradeLabel } from '../../data/dispatch.js';

/**
 * Why an assignment was refused.
 *
 * Closed, and each value names the rule rather than the outcome, so a screen can explain
 * itself without a second table mapping codes to sentences.
 */
export const REFUSAL = Object.freeze({
  NO_SUCH_CARETAKER: 'NO_SUCH_CARETAKER',
  WRONG_TRADE: 'WRONG_TRADE',
  NOT_COVERED: 'NOT_COVERED',
  OFF_SHIFT: 'OFF_SHIFT',
});

/**
 * @typedef {object} Verdict
 * @property {boolean} ok        whether the assignment may proceed
 * @property {string} [refusal]  a `REFUSAL` value
 * @property {string} [sentence] what to show the reader
 */

/** An assignment that may proceed. */
const ALLOWED = Object.freeze({ ok: true });

/**
 * Whether a caretaker may take a job.
 *
 * Pure, and takes the instant as an argument like everything else in the platform — the
 * shift test is the one rule here that needs a clock, and handing it in is what lets the
 * same function answer "may they take this now" and "may they take this when it falls due".
 *
 * **THE SHIFT TEST IS A WINDOW, NOT AN INSTANT.** Nobody dispatches by asking whether a
 * caretaker is at work at the moment a job falls due: a same-day job raised at 07:10 is due
 * at 15:10, and the caretaker who works 06:00 to 14:00 has seven hours in which to do it.
 * Asking about the deadline refused exactly the people who were free all morning, and the
 * refusal read as true because the sentence it produced was about the deadline.
 *
 * When `from` is given, the question is "are they on shift at any point between now and
 * then". Without it the question stays "are they on shift then", which is what a surface
 * asking about one instant still wants.
 *
 * @param {object} spec the question
 * @param {Readonly<object>} spec.workOrder the job
 * @param {string} spec.caretakerId who it would go to
 * @param {string} spec.cluster the cluster the job's school is in
 * @param {Date} spec.at the instant the job would be worked
 * @param {Date} [spec.from] the instant the work could start, if it is a window
 * @returns {Verdict} the verdict
 */
export function mayAssign({ workOrder, caretakerId, cluster, at, from = null }) {
  const c = caretakerById(caretakerId);
  if (!c) {
    return {
      ok: false,
      refusal: REFUSAL.NO_SUCH_CARETAKER,
      sentence: `No caretaker "${caretakerId}" is on the roster.`,
    };
  }
  if (c.trade !== workOrder.trade) {
    return {
      ok: false,
      refusal: REFUSAL.WRONG_TRADE,
      sentence: `${c.name} is ${tradeLabel(c.trade)}; this job needs `
        + `${tradeLabel(workOrder.trade)}.`,
    };
  }
  if (!c.clusters.includes(cluster)) {
    return {
      ok: false,
      refusal: REFUSAL.NOT_COVERED,
      sentence: `${c.name} covers ${c.clusters.join(', ')} and this school is in `
        + `${cluster}.`,
    };
  }
  if (!onShiftBetween(c, from, at)) {
    return {
      ok: false,
      refusal: REFUSAL.OFF_SHIFT,
      sentence: from
        ? `${c.name} works ${shiftById(c.shift).label} and is not on shift at any point `
          + 'before this is due.'
        : `${c.name} works ${shiftById(c.shift).label} and is not on shift then.`,
    };
  }
  return ALLOWED;
}

/**
 * Whether a caretaker is on shift at any point in a window.
 *
 * **SAMPLED HOURLY, BECAUSE A SHIFT IS DECLARED IN HOURS.** A shift boundary is on the hour
 * and a working day is never shorter than one, so an hourly sample cannot miss a shift it
 * would have found. The window is capped at a fortnight: past that the answer is always yes
 * for anybody who works at all, and the cap is what stops a job with a distant due date
 * walking three hundred thousand samples.
 *
 * @param {Readonly<object>} c the caretaker
 * @param {Date|null} from when the work could start, or null for a single instant
 * @param {Date} at when it is due
 * @returns {boolean} true when they are on shift at some point in the window
 */
function onShiftBetween(c, from, at) {
  if (!from) return onShiftAt(c, at);
  const HOUR = 3_600_000;
  const FORTNIGHT = 14 * 24 * HOUR;
  const start = from.getTime();
  const end = Math.min(at.getTime(), start + FORTNIGHT);
  if (end < start) return onShiftAt(c, at);
  for (let t = start; t <= end; t += HOUR) {
    if (onShiftAt(c, new Date(t))) return true;
  }
  // The deadline itself, in case the window is shorter than an hour and the sample missed it.
  return onShiftAt(c, new Date(Math.min(at.getTime(), end)));
}

/**
 * Every caretaker who may take a job, and every one who may not with the reason.
 *
 * Both halves, because an assignment control that lists only the eligible people cannot
 * answer the question the supervisor is actually asking — *why is my plumber not in this
 * list* — and that question, unanswered, is what makes an operations screen feel arbitrary.
 *
 * @param {object} spec the question
 * @param {Readonly<object>} spec.workOrder the job
 * @param {ReadonlyArray<Readonly<object>>} spec.caretakers the roster
 * @param {string} spec.cluster the cluster the job's school is in
 * @param {Date} spec.at the instant the job would be worked
 * @param {Date} [spec.from] the instant the work could start, if it is a window
 * @returns {{eligible: Array<object>, ineligible: Array<object>}} the split
 */
export function candidatesFor({
  workOrder, caretakers, cluster, at, from = null,
}) {
  const eligible = [];
  const ineligible = [];
  for (const c of caretakers) {
    const verdict = mayAssign({
      workOrder, caretakerId: c.id, cluster, at, from,
    });
    if (verdict.ok) eligible.push({ caretaker: c });
    else ineligible.push({ caretaker: c, ...verdict });
  }
  return { eligible, ineligible };
}

/**
 * How much work a caretaker is holding.
 *
 * **COUNTS, NEVER A SCORE.** Counting open jobs is operations; scoring people is a claim
 * about their performance derived from simulated data and shown to their employer. The
 * dispatch decision needs to know who is loaded, not who is best.
 *
 * @param {ReadonlyArray<object>} workOrders every job
 * @param {string} caretakerId the caretaker
 * @param {number} now the instant, for lateness
 * @param {(wo: object) => boolean} isOpen the ledger's own open test
 * @param {(wo: object, now: number) => boolean} isOverdue the ledger's own lateness test
 * @returns {{open: number, overdue: number, schools: string[]}} the load
 */
export function loadOf(workOrders, caretakerId, now, isOpen, isOverdue) {
  const mine = workOrders.filter((w) => w.assignee === caretakerId);
  const open = mine.filter(isOpen);
  return {
    open: open.length,
    overdue: mine.filter((w) => isOverdue(w, now)).length,
    schools: [...new Set(open.map((w) => w.campusId))],
  };
}
