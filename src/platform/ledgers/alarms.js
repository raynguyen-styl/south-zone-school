/**
 * alarms.js — the alarm lifecycle, and the operation it deliberately does not have.
 *
 * **AN ALARM IS A THRESHOLD CROSSING. IT CLEARS WHEN THE READING COMES BACK.** Nothing a
 * person can press clears one. That is Definition of Done criterion 4, and the way to make
 * it true is not to document it: it is to give the interface nothing to call. There is no
 * `clear` on the surface this module returns. The only writer of `CLEARED` is `sync`, and
 * `sync` decides by asking the rule engine what it is still reporting.
 *
 * **WHY A LEDGER AT ALL.** `engine.tick()` is pure and rebuilds every condition from
 * device state on every interval, which is what makes the simulation replayable and
 * testable. An acknowledgement written onto that array would be erased ten simulated
 * minutes later. So acknowledgement lives here, keyed on the condition's stable id, and
 * the ledger is reconciled against each tick's conditions rather than replaced by them.
 *
 * **NO CLOCK.** Every instant arrives as an argument, like everywhere below `main.js`.
 *
 * @module platform/ledgers/alarms
 */

/**
 * The three states an alarm can be in.
 *
 * **DISJOINT FROM THE WORK ORDER STATUSES ON PURPOSE.** `qa/no-conflation.mjs` asserts the
 * two sets share no value. The first time a word appears in both, the two lifecycles have
 * started merging, and the failure DoD 4 names is a refactor away.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const ALARM_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  ACKNOWLEDGED: 'ACKNOWLEDGED',
  CLEARED: 'CLEARED',
});

/** @type {ReadonlySet<string>} */
export const ALARM_STATUSES = Object.freeze(new Set(Object.values(ALARM_STATUS)));

/** An alarm that is still the room's problem, whether or not anybody has read it. */
const LIVE = Object.freeze([ALARM_STATUS.ACTIVE, ALARM_STATUS.ACKNOWLEDGED]);

/**
 * @typedef {object} Alarm
 * @property {string} id            the condition id that raised it
 * @property {string} summary       what the condition said, copied at raise
 * @property {string} basis         the published basis of the limit it crossed
 * @property {string|null} metric   which metric crossed, null for a no-report alarm
 * @property {number|null} value    the reading, null for a no-report alarm
 * @property {number|null} threshold the limit it was judged against
 * @property {string} status        one of ALARM_STATUS
 * @property {string} campusId      where
 * @property {string} roomId        where
 * @property {string} kind          the condition kind, for a work order proposal
 * @property {string} severity      as the engine classified it
 * @property {boolean} stale        whether this is a no-report alarm
 * @property {number} raisedAt      demo instant, milliseconds
 * @property {number|null} acknowledgedAt
 * @property {string|null} acknowledgedBy   a ROLE, never a person
 * @property {number|null} clearedAt
 * @property {ReadonlyArray<{status: string, actor: string|null, at: number}>} history
 */

/**
 * Creates the alarm ledger.
 *
 * @returns {object} the ledger
 */
export function createAlarms() {
  /** @type {Map<string, Alarm>} */
  const byId = new Map();

  /**
   * Whether an alarm is still the room's problem.
   * @param {Alarm} a the alarm
   * @returns {boolean} true if active or acknowledged
   */
  const isLive = (a) => LIVE.includes(a.status);

  return {
    /**
     * Reconciles the ledger against the conditions the engine reported for this tick.
     *
     * **THE ONLY WRITER OF `ACTIVE` AND `CLEARED`.** Three cases, and the third is the one
     * that matters: an id present in both is left alone, so an acknowledgement survives
     * every subsequent tick without the engine having to know it happened.
     *
     * @param {ReadonlyArray<object>} conditions this tick's conditions
     * @param {number} at the demo instant, in milliseconds
     * @returns {void}
     */
    sync(conditions, at) {
      const reported = new Set();

      for (const c of conditions) {
        reported.add(c.id);
        const existing = byId.get(c.id);
        if (existing && isLive(existing)) continue;

        // A condition that comes back after clearing is a NEW alarm with a new raised
        // instant, not the old one reopened. An intermittent leak that is dismissed as
        // "the same alarm again" is the leak nobody fixes.
        byId.set(c.id, {
          id: c.id,
          status: ALARM_STATUS.ACTIVE,
          campusId: c.campusId,
          schoolName: c.schoolName ?? null,
          blockId: c.blockId ?? null,
          roomId: c.roomId,
          location: c.location ?? c.roomId,
          deviceId: c.deviceId ?? null,
          topic: c.topic ?? null,
          kind: c.kind,
          severity: c.severity,
          stale: Boolean(c.stale),
          // THE CONDITION'S OWN DETAIL, COPIED ONTO THE ALARM RATHER THAN LOOKED UP.
          // An alarm has to be readable from the ledger alone: the API serves alarms to a
          // client that holds no conditions, a restarted API rebuilds them from recorded
          // events, and a cleared alarm's reading no longer exists anywhere else. A
          // reference back into live state would work in the browser and nowhere else.
          summary: c.summary ?? '',
          metric: c.metric ?? null,
          value: c.value ?? null,
          unit: c.unit ?? null,
          threshold: c.threshold ?? null,
          basis: c.basis ?? '',
          raisedAt: at,
          acknowledgedAt: null,
          acknowledgedBy: null,
          clearedAt: null,
          history: [{ status: ALARM_STATUS.ACTIVE, actor: null, at }],
        });
      }

      for (const alarm of byId.values()) {
        if (!isLive(alarm)) continue;
        if (reported.has(alarm.id)) continue;
        // THE RULE ENGINE HAS STOPPED REPORTING IT. That — and only that — is what
        // clearing means here.
        alarm.status = ALARM_STATUS.CLEARED;
        alarm.clearedAt = at;
        alarm.history = [
          ...alarm.history,
          { status: ALARM_STATUS.CLEARED, actor: null, at },
        ];
      }
    },

    /**
     * Records that an operator has seen an alarm.
     *
     * **CHANGES NOTHING ELSE.** The alarm stays live, stays on the band and stays counted
     * among the active conditions. What it stops being is unread.
     *
     * @param {string} id the alarm
     * @param {object} options options
     * @param {string} options.actor an operational ROLE, never a person's name
     * @param {number} options.at the demo instant
     * @returns {Alarm|null} the alarm, or null if there is none or it has cleared
     */
    acknowledge(id, { actor, at }) {
      const alarm = byId.get(id);
      if (!alarm) return null;
      // A cleared alarm cannot be acknowledged. Acknowledging history would put a record
      // on screen of somebody attending to something that had already stopped.
      if (alarm.status === ALARM_STATUS.CLEARED) return null;
      // Acknowledging twice is a no-op rather than an error: a presenter pressing a button
      // twice in front of a room must not produce a stack trace.
      if (alarm.status === ALARM_STATUS.ACKNOWLEDGED) return alarm;

      alarm.status = ALARM_STATUS.ACKNOWLEDGED;
      alarm.acknowledgedAt = at;
      alarm.acknowledgedBy = actor;
      alarm.history = [
        ...alarm.history,
        { status: ALARM_STATUS.ACKNOWLEDGED, actor, at },
      ];
      return alarm;
    },

    /**
     * One alarm.
     * @param {string} id the alarm
     * @returns {Alarm|null} the alarm
     */
    byId: (id) => byId.get(id) ?? null,

    /** @returns {ReadonlyArray<Alarm>} every alarm the page has seen, cleared included */
    all: () => [...byId.values()],

    /** @returns {ReadonlyArray<Alarm>} the alarms that are still the estate's problem */
    live: () => [...byId.values()].filter(isLive),

    /**
     * How many alarms are in each state.
     *
     * `active` counts EVERY live alarm, acknowledged or not. Acknowledging does not reduce
     * it, and the interface shows the two figures side by side rather than one.
     *
     * @returns {{active: number, unacknowledged: number, cleared: number}} the counts
     */
    counts() {
      const all = [...byId.values()];
      return {
        active: all.filter(isLive).length,
        unacknowledged: all.filter((a) => a.status === ALARM_STATUS.ACTIVE).length,
        cleared: all.filter((a) => a.status === ALARM_STATUS.CLEARED).length,
      };
    },
  };
}
