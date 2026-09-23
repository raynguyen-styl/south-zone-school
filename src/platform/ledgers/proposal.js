/**
 * proposal.js — who each unassigned job would go to, and why.
 *
 * **IT PROPOSES. A PERSON COMMITS.** A supervisor's morning is thirty jobs and eleven
 * people, and doing that by hand in front of a buyer is an argument against the product
 * rather than for it. But a control that assigns thirty jobs the instant it is pressed has
 * made thirty decisions nobody saw, and the first question in the room will be what rule it
 * used. Proposing shows the rule working; accepting is one further click and the click
 * belongs to the operator.
 *
 * **IT RELAXES NOTHING.** Eligibility is `mayAssign`, unchanged: the right trade, coverage
 * of the school's cluster, on shift before it is due. A rule that bends when it is
 * inconvenient is not a rule, and those refusals are the part of the dispatch surface that
 * proves there is one.
 *
 * **A JOB WITH NOBODY ELIGIBLE IS LEFT ALONE AND EXPLAINED.** That is the case this exists
 * to surface. An auto-assign that always succeeds has either assigned somebody unqualified
 * or hidden the finding the supervisor most needed — that this cluster has no plumber on
 * nights — and a gap in the roster is exactly the shape of thing a contractor recognises
 * their own operation in.
 *
 * **IT IS DETERMINISTIC.** Same board, same proposal, every time: most remaining capacity,
 * then fewest overdue, then identifier. A dispatch suggestion that moves between two presses
 * of the same button is a suggestion nobody will trust, and `qa/determinism.mjs` can hold it
 * to that.
 *
 * **IT TOUCHES NO ALARM.** This module imports the assignment rule and the roster. Working-
 * agreement rule 4 at the surface that most invites breaking it: a control that fills a
 * whole board in one press is precisely where an alarm would get swept along.
 *
 * @module platform/ledgers/proposal
 */

import { CARETAKERS, caretakerById } from '../../data/caretakers.js';
import { tradeLabel } from '../../data/dispatch.js';
import { mayAssign, REFUSAL } from './assignment.js';

/**
 * Why no proposal could be made for a job.
 *
 * Named after the rule that ran out rather than after the outcome, so the screen can say
 * what is missing from the roster instead of reporting a failure.
 */
export const UNASSIGNABLE = Object.freeze({
  NO_TRADE: 'NO_TRADE',
  NOT_COVERED: 'NOT_COVERED',
  OFF_SHIFT: 'OFF_SHIFT',
  AT_CAPACITY: 'AT_CAPACITY',
});

/**
 * @typedef {object} Proposal
 * @property {string} workOrderId    the job
 * @property {string|null} caretakerId who it would go to, or null
 * @property {string} reason         what to show the reader, either way
 * @property {string} [unassignable] an `UNASSIGNABLE` value when nobody could take it
 */

/**
 * Proposes an assignee for every unassigned job on the board.
 *
 * @param {object} spec the question
 * @param {ReadonlyArray<object>} spec.workOrders every job
 * @param {(campusId: string) => string} spec.clusterOf the cluster a school is in
 * @param {(wo: object) => boolean} spec.isOpen the ledger's own open test
 * @param {(wo: object, now: number) => boolean} spec.isOverdue the ledger's own lateness test
 * @param {number} spec.now the instant, for lateness
 * @param {ReadonlyArray<object>} [spec.caretakers] the roster
 * @returns {Array<Proposal>} one entry per unassigned open job
 */
export function proposeAssignments({
  workOrders, clusterOf, isOpen, isOverdue, now, caretakers = CARETAKERS,
}) {
  const open = workOrders.filter((w) => isOpen(w) && !w.assignee);

  // **THE LOAD MOVES AS THE PROPOSAL IS BUILT.** Proposing every job to whoever is most free
  // right now would hand all six plumbing jobs to the same plumber, which is the opposite of
  // the argument. Each proposal counts against the person it names for the next one.
  const held = new Map(caretakers.map((c) => [
    c.id,
    workOrders.filter((w) => w.assignee === c.id && isOpen(w)).length,
  ]));
  const overdue = new Map(caretakers.map((c) => [
    c.id,
    workOrders.filter((w) => w.assignee === c.id && isOverdue(w, now)).length,
  ]));

  const out = [];
  // Ordered by due time so the morning's earliest work gets first claim on whoever is free.
  for (const wo of [...open].sort((a, b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id))) {
    const cluster = clusterOf(wo.campusId);
    const at = new Date(wo.dueAt);
    // THE WINDOW, NOT THE DEADLINE. Whether somebody can do a job by three is a question
    // about the hours between now and three, not about where they are standing at three.
    const from = new Date(Math.min(now, wo.dueAt));

    const refusals = [];
    const eligible = [];
    for (const c of caretakers) {
      const verdict = mayAssign({
        workOrder: wo, caretakerId: c.id, cluster, at, from,
      });
      if (verdict.ok) eligible.push(c);
      else refusals.push(verdict.refusal);
    }

    if (eligible.length === 0) {
      out.push({
        workOrderId: wo.id,
        caretakerId: null,
        unassignable: whyNone(refusals),
        reason: sentenceForNone(whyNone(refusals), wo.trade, cluster),
      });
      continue;
    }

    // MOST REMAINING CAPACITY, THEN FEWEST OVERDUE, THEN IDENTIFIER. The last is what makes
    // it deterministic rather than dependent on roster order.
    const best = [...eligible].sort((a, b) => {
      const spareA = a.capacity - held.get(a.id);
      const spareB = b.capacity - held.get(b.id);
      return spareB - spareA
        || overdue.get(a.id) - overdue.get(b.id)
        || a.id.localeCompare(b.id);
    })[0];

    const spare = best.capacity - held.get(best.id);
    held.set(best.id, held.get(best.id) + 1);
    out.push({
      workOrderId: wo.id,
      caretakerId: best.id,
      reason: `${best.name} — ${tradeLabel(best.trade)}, covers ${cluster}, on shift, `
        + (spare > 0
          ? `${held.get(best.id) - 1} of ${best.capacity} open`
          // **A ROSTER AT CAPACITY IS STATED, NOT HIDDEN.** The rule still proposes somebody
          // eligible, because refusing to propose would leave the job invisible; what it
          // must not do is imply there was room.
          : `already at their rostered capacity of ${best.capacity}`),
    });
  }
  return out;
}

/**
 * Which rule ran out, when every caretaker refused.
 *
 * The LAST rule to refuse is the informative one. A job whose trade nobody holds refuses at
 * the first gate for everybody; a job whose trade is covered but whose cluster is not gets
 * past that gate and fails the second, and that is the finding worth stating.
 *
 * @param {Array<string>} refusals every refusal, in roster order
 * @returns {string} an `UNASSIGNABLE` value
 */
function whyNone(refusals) {
  if (refusals.some((r) => r === REFUSAL.OFF_SHIFT)) return UNASSIGNABLE.OFF_SHIFT;
  if (refusals.some((r) => r === REFUSAL.NOT_COVERED)) return UNASSIGNABLE.NOT_COVERED;
  return UNASSIGNABLE.NO_TRADE;
}

/**
 * What to say when nobody could take a job.
 *
 * Names the gap in the roster rather than reporting a failure, because the gap is the useful
 * half: a contractor reading "no plumber covers S3 on nights" is reading their own rota.
 *
 * @param {string} why an `UNASSIGNABLE` value
 * @param {string} trade the job's trade
 * @param {string} cluster the school's cluster
 * @returns {string} the sentence
 */
function sentenceForNone(why, trade, cluster) {
  if (why === UNASSIGNABLE.OFF_SHIFT) {
    return `Every ${tradeLabel(trade)} caretaker covering ${cluster} is off shift `
      + 'between now and when this is due. Left unassigned rather than given to somebody '
      + 'who is not there.';
  }
  if (why === UNASSIGNABLE.NOT_COVERED) {
    return `No ${tradeLabel(trade)} caretaker covers ${cluster}. Left unassigned rather `
      + 'than given to somebody who does not work this cluster.';
  }
  return `No caretaker on the roster holds ${tradeLabel(trade)}. Left unassigned rather `
    + 'than given to the wrong trade.';
}

/**
 * The caretaker a proposal names, for a screen that wants to draw them.
 * @param {Proposal} proposal the proposal
 * @returns {Readonly<object>|null} the caretaker, or null
 */
export function proposedCaretaker(proposal) {
  return proposal.caretakerId ? caretakerById(proposal.caretakerId) : null;
}
