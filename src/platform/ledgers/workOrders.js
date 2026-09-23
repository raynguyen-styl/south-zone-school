/**
 * workOrders.js — the assignable half of the operation.
 *
 * **A WORK ORDER IS NOT AN ALARM.** It has a trade, a parts list, a crew and a due time; it
 * has none of a measurement, a threshold or a severity. It is raised by a person, it moves
 * because a person moves it, and it closes when the work is done — which may be long
 * before or long after the reading that prompted it comes back.
 *
 * **THIS MODULE DOES NOT IMPORT THE ALARM LEDGER, AND MUST NOT.** `raisedFrom` holds an
 * alarm id as provenance a human can follow. It is a string, not a dependency. The moment
 * this file can reach an alarm's status, somebody will make closing a job clear one, and
 * that is precisely the misrepresentation Definition of Done criterion 4 exists to
 * prevent: a washroom reported as safe because a technician signed off, while the ammonia
 * reading never moved.
 *
 * **NO CLOCK.** Every instant arrives as an argument. `dueAt` is computed from the demo
 * instant a job was raised, so it compresses with the demo clock rather than disagreeing
 * with the status bar above it.
 *
 * @module platform/ledgers/workOrders
 */

import { crewFor, responseTargetMs } from '../../data/dispatch.js';

/**
 * The five states a job can be in.
 *
 * **DISJOINT FROM `ALARM_STATUS` ON PURPOSE**, and `qa/no-conflation.mjs` asserts it. One
 * shared word is how two lifecycles become one table with a `type` column, which is the
 * shape that fails DoD 4.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const WORK_ORDER_STATUS = Object.freeze({
  OPEN: 'OPEN',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  CLOSED: 'CLOSED',
  CANCELLED: 'CANCELLED',
});

/** @type {ReadonlySet<string>} */
export const WORK_ORDER_STATUSES = Object.freeze(
  new Set(Object.values(WORK_ORDER_STATUS)),
);

/** What a job may become next. An empty list is a terminal state. */
const NEXT = Object.freeze({
  OPEN: Object.freeze([
    WORK_ORDER_STATUS.ASSIGNED,
    WORK_ORDER_STATUS.CANCELLED,
  ]),
  ASSIGNED: Object.freeze([
    WORK_ORDER_STATUS.IN_PROGRESS,
    WORK_ORDER_STATUS.CANCELLED,
  ]),
  IN_PROGRESS: Object.freeze([
    WORK_ORDER_STATUS.CLOSED,
    WORK_ORDER_STATUS.CANCELLED,
  ]),
  CLOSED: Object.freeze([]),
  CANCELLED: Object.freeze([]),
});

/** A job that still needs somebody. */
const OPEN_STATES = Object.freeze([
  WORK_ORDER_STATUS.OPEN,
  WORK_ORDER_STATUS.ASSIGNED,
  WORK_ORDER_STATUS.IN_PROGRESS,
]);

/** Where the ids start. Deterministic, so a seeded rehearsal reproduces exactly. */
const FIRST_ID = 1001;

/**
 * Whether a job is still somebody's to do.
 * @param {object} wo the work order
 * @returns {boolean} true if open, assigned or in progress
 */
export function isOpen(wo) {
  return OPEN_STATES.includes(wo.status);
}

/**
 * Whether a job has passed its due time.
 *
 * Takes `now` rather than reading one. The caller holds the demo clock.
 *
 * @param {object} wo the work order
 * @param {number} now the demo instant
 * @returns {boolean} true if open and past due
 */
export function isOverdue(wo, now) {
  return isOpen(wo) && wo.dueAt < now;
}

/**
 * What a status reads as on screen.
 * @param {string} status the status
 * @returns {string} the words
 */
export function statusWords(status) {
  return status.replace(/_/g, ' ');
}

/**
 * Creates the work order ledger.
 *
 * @returns {object} the ledger
 */
export function createWorkOrders() {
  /** @type {Map<string, object>} */
  const byId = new Map();
  let nextId = FIRST_ID;

  return {
    /**
     * Raises a job.
     *
     * **ONLY EVER CALLED FROM AN OPERATOR ACTION.** The tick does not call this, and
     * `qa/no-conflation.mjs` runs an estate for a simulated day to prove it: a rule engine
     * that dispatches technicians on a threshold crossing is a different and much worse
     * product than the one being sold.
     *
     * @param {object} options options
     * @param {string} options.campusId where
     * @param {string} options.roomId where
     * @param {string} options.trade which trade
     * @param {string} options.priority which response target
     * @param {ReadonlyArray<object>} [options.parts] the parts list
     * @param {string|null} [options.raisedFrom] the alarm id, as provenance
     * @param {string} options.actor the ROLE raising it
     * @param {number} options.at the demo instant
     * @param {string} [options.summary] what the job is, in words
     * @param {boolean} [options.scripted] part of the demonstration scenario
     * @param {boolean} [options.planned] preventive maintenance, from no alarm
     * @param {string|null} [options.visitId] the calendar visit this job came from
     * @returns {object} the work order
     */
    raise({
      campusId, roomId, trade, priority, parts = [], raisedFrom = null,
      actor, at, summary = '', scripted = false, planned = false, visitId = null,
    }) {
      const id = `wo-${nextId}`;
      nextId += 1;

      const wo = {
        id,
        campusId,
        roomId,
        // PROVENANCE, NOT A DEPENDENCY. A string a human can follow back to the reading.
        // Nothing in this module ever resolves it.
        raisedFrom,
        trade,
        crew: crewFor(trade),
        // WHO, RESOLVED TO A ROSTER RECORD RATHER THAN TYPED. Null until somebody is
        // given the job; `assign` is the only thing that sets it, and it refuses through
        // `ledgers/assignment.js` rather than accepting whatever it is handed.
        assignee: null,
        parts: [...parts],
        priority,
        summary,
        scripted,
        // PREVENTIVE MAINTENANCE, RAISED FROM NO ALARM. Not a different kind of entity —
        // the same work order with `raisedFrom` empty, which is the point: a job does not
        // need a threshold crossing to exist. DoD 4.
        planned,
        // THE PLANNED VISIT THIS JOB WAS RAISED FROM, so the board can say where a job
        // came from without a second list. Null for everything else.
        visitId,
        status: WORK_ORDER_STATUS.OPEN,
        raisedBy: actor,
        raisedAt: at,
        dueAt: at + responseTargetMs(priority),
        closedAt: null,
        history: [{
          status: WORK_ORDER_STATUS.OPEN, actor, at, note: 'Raised',
        }],
        // NO `value`, NO `threshold`, NO `metric`, NO `severity`. A job is a task. The
        // reading lives on the alarm, and the unit tests assert these keys stay absent.
      };
      byId.set(id, wo);
      return wo;
    },

    /**
     * Moves a job along its lifecycle.
     *
     * An illegal transition THROWS rather than quietly succeeding. Closing a cancelled job
     * is a bug in the caller, and a ledger that absorbs it is a ledger nobody can trust to
     * report what happened.
     *
     * @param {string} id the job
     * @param {string} status the next status
     * @param {object} options options
     * @param {string} options.actor the ROLE
     * @param {number} options.at the demo instant
     * @param {string} [options.note] why
     * @returns {object} the work order
     */
    advance(id, status, { actor, at, note = '' }) {
      const wo = byId.get(id);
      if (!wo) throw new Error(`no work order "${id}"`);
      if (!WORK_ORDER_STATUSES.has(status)) {
        throw new Error(`"${status}" is not a work order status`);
      }
      if (!NEXT[wo.status].includes(status)) {
        throw new Error(
          `a work order cannot go from ${wo.status} to ${status}`,
        );
      }

      wo.status = status;
      if (status === WORK_ORDER_STATUS.CLOSED) wo.closedAt = at;
      wo.history = [...wo.history, { status, actor, at, note }];
      // NOTHING ELSE HAPPENS. In particular no alarm is touched, because this module
      // cannot reach one.
      return wo;
    },

    /**
     * Gives a job to a caretaker.
     *
     * **THE REFUSAL IS THE CALLER'S TO MAKE, AND THIS METHOD INSISTS ON HAVING IT.** The
     * trade, coverage and shift rules live in `ledgers/assignment.js`, which knows the
     * roster; this ledger knows jobs. Passing the verdict in rather than reaching for the
     * rules keeps the ledger free of the roster — and makes it impossible to assign
     * without having asked.
     *
     * Re-assigning an already assigned job is allowed and is recorded as its own event: a
     * supervisor moving a job off a plumber who has gone home is an ordinary Tuesday, and a
     * ledger that refused it would be a ledger people worked around.
     *
     * @param {string} id the job
     * @param {object} options options
     * @param {string} options.caretakerId who it goes to
     * @param {{ok: boolean, sentence?: string}} options.verdict the assignment verdict
     * @param {string} options.actor the ROLE assigning it
     * @param {number} options.at the demo instant
     * @returns {object} the work order
     * @throws {Error} if the job is unknown, closed, or the verdict refuses it
     */
    assign(id, { caretakerId, verdict, actor, at }) {
      const wo = byId.get(id);
      if (!wo) throw new Error(`no work order "${id}"`);
      if (!isOpen(wo)) {
        throw new Error(`work order "${id}" is ${wo.status} and cannot be assigned`);
      }
      if (!verdict || verdict.ok !== true) {
        throw new Error(verdict?.sentence ?? 'the assignment was refused');
      }
      const reassigned = wo.assignee !== null && wo.assignee !== caretakerId;
      wo.assignee = caretakerId;
      if (wo.status === WORK_ORDER_STATUS.OPEN) wo.status = WORK_ORDER_STATUS.ASSIGNED;
      wo.history = [...wo.history, {
        status: wo.status,
        actor,
        at,
        note: reassigned ? `Reassigned to ${caretakerId}` : `Assigned to ${caretakerId}`,
      }];
      // NOTHING ELSE HAPPENS. In particular no alarm is touched, because this module
      // cannot reach one.
      return wo;
    },

    /**
     * Whether a planned visit has already raised a job.
     *
     * The calendar raises a work order when a visit falls due. Without this, every tick
     * after the due instant would raise another one, and by lunchtime the board would hold
     * forty copies of one quarterly inspection.
     *
     * @param {string} visitId the visit
     * @returns {boolean} true if a job already cites it
     */
    hasRaisedVisit(visitId) {
      return [...byId.values()].some((w) => w.visitId === visitId);
    },

    /**
     * What a job may become next, for an interface that must not offer the impossible.
     * @param {string} id the job
     * @returns {ReadonlyArray<string>} the allowed next statuses
     */
    nextFor(id) {
      const wo = byId.get(id);
      return wo ? NEXT[wo.status] : [];
    },

    /**
     * One job.
     * @param {string} id the job
     * @returns {object|null} the work order
     */
    byId: (id) => byId.get(id) ?? null,

    /** @returns {ReadonlyArray<object>} every job the page has seen */
    all: () => [...byId.values()],

    /**
     * The jobs at one room, newest first.
     * @param {string} campusId the campus
     * @param {string} roomId the room
     * @returns {ReadonlyArray<object>} the jobs
     */
    forRoom(campusId, roomId) {
      return [...byId.values()]
        .filter((w) => w.campusId === campusId && w.roomId === roomId)
        .sort((a, b) => b.raisedAt - a.raisedAt);
    },

    /**
     * The jobs at one campus.
     * @param {string} campusId the campus
     * @returns {ReadonlyArray<object>} the jobs
     */
    forCampus(campusId) {
      return [...byId.values()].filter((w) => w.campusId === campusId);
    },

    /**
     * Whether a job has already been raised from an alarm.
     *
     * Used so `r` re-firing the scripted scenarios does not produce a second copy of the
     * overnight job, and so the interface can say "already raised" rather than letting a
     * presenter stack five identical jobs against one leak.
     *
     * @param {string} alarmId the alarm
     * @returns {boolean} true if an open job already cites it
     */
    hasOpenFor(alarmId) {
      return [...byId.values()].some((w) => w.raisedFrom === alarmId && isOpen(w));
    },

    /**
     * How many jobs are open, and how many of those are late.
     *
     * Reported SEPARATELY from the alarm counts everywhere they appear. The two are never
     * summed: an estate with three alarms and two jobs does not have five of anything.
     *
     * @param {number} now the demo instant
     * @returns {{open: number, overdue: number, closed: number}} the counts
     */
    counts(now) {
      const all = [...byId.values()];
      return {
        open: all.filter(isOpen).length,
        overdue: all.filter((w) => isOverdue(w, now)).length,
        closed: all.filter((w) => w.status === WORK_ORDER_STATUS.CLOSED).length,
      };
    },
  };
}
