/**
 * rollup.js — the same status, at four altitudes.
 *
 * **THE ESTATE, THE SCHOOL, THE SECTION AND THE ROOM ARE ONE MODEL SEEN FROM FOUR
 * DISTANCES.** A school's status is the worst status among its sections; a section's is the
 * worst among its rooms; a room's is the worst among its devices. Nothing is recomputed at
 * any altitude — the crest on the map and the pill on the device row are the same judgement,
 * carried upward. That is why clicking through the twin never shows a school that is red on
 * the map and green when opened, which is the single most trust-destroying thing a
 * monitoring product can do.
 *
 * **SIX STATUSES, AND TWO OF THEM ARE NOT SEVERITIES.** `NO_DATA` and `NOT_INSTRUMENTED` are
 * statements about what the platform knows, not about the building. Collapsing either into
 * `NORMAL` would draw a school we have no telemetry from in exactly the same green as a
 * school we have checked — which is the failure the whole disclosure discipline exists to
 * prevent, arriving through the back door of a convenience default.
 *
 * **`STALE` OUTRANKS `WARNING`.** A sensor that has stopped reporting is not a small
 * problem: the platform is blind in that room, and a caretaker needs to know that before
 * they need to know about a humidity reading two per cent over its limit.
 *
 * @module platform/rollup
 */

/**
 * Every status a thing in the twin can have.
 *
 * Words, not colours. Working-agreement rule: traffic-light colour is never the only
 * signal, and the way to guarantee that is for the model itself to carry a word that a
 * screen reader reads and a projector cannot flatten.
 */
export const STATUS = Object.freeze({
  CRITICAL: 'CRITICAL',
  STALE: 'STALE',
  WARNING: 'WARNING',
  NORMAL: 'NORMAL',
  NO_DATA: 'NO_DATA',
  NOT_INSTRUMENTED: 'NOT_INSTRUMENTED',
});

/**
 * How the statuses order, worst first.
 *
 * The one place the ordering exists. Every ranked list — the estate, the attention board,
 * the device table — sorts by this, so a school cannot be third on one screen and first on
 * another.
 */
export const STATUS_RANK = Object.freeze({
  [STATUS.CRITICAL]: 5,
  [STATUS.STALE]: 4,
  [STATUS.WARNING]: 3,
  [STATUS.NORMAL]: 2,
  [STATUS.NO_DATA]: 1,
  [STATUS.NOT_INSTRUMENTED]: 0,
});

/** What a reader is told each status means. Data, so two screens cannot word it two ways. */
export const STATUS_WORDS = Object.freeze({
  [STATUS.CRITICAL]: 'Critical',
  [STATUS.STALE]: 'Not reporting',
  [STATUS.WARNING]: 'Warning',
  [STATUS.NORMAL]: 'Normal',
  [STATUS.NO_DATA]: 'No report yet',
  [STATUS.NOT_INSTRUMENTED]: 'Not instrumented',
});

/**
 * Whether a status represents something somebody has to do.
 *
 * `NO_DATA` and `NOT_INSTRUMENTED` are deliberately NOT attention: a school that was
 * onboarded ninety seconds ago has not reported yet, and putting it at the top of the
 * attention board would teach the room that the ranking means nothing.
 *
 * @param {string} status the status
 * @returns {boolean} true when it needs attention
 */
export function needsAttention(status) {
  return status === STATUS.CRITICAL || status === STATUS.STALE
    || status === STATUS.WARNING;
}

/**
 * The worst of several statuses.
 *
 * An empty list is `NOT_INSTRUMENTED` rather than `NORMAL`, which is the whole discipline of
 * this module in one line: nothing to report is not the same as nothing wrong.
 *
 * @param {Iterable<string>} statuses the statuses
 * @returns {string} the worst
 */
export function worst(statuses) {
  let best = null;
  for (const s of statuses) {
    if (best === null || STATUS_RANK[s] > STATUS_RANK[best]) best = s;
  }
  return best ?? STATUS.NOT_INSTRUMENTED;
}

/**
 * One device's status, from what the platform holds about it.
 *
 * @param {object} state the device's held state
 * @param {boolean} state.stale whether it has missed enough reports
 * @param {Record<string, unknown>|null} state.last its latest reading, or null
 * @param {string|null} state.severity the worst severity its reading raised
 * @returns {string} the status
 */
export function deviceStatus({ stale, last, severity }) {
  if (stale) return STATUS.STALE;
  if (last === null || last === undefined) return STATUS.NO_DATA;
  if (severity === STATUS.CRITICAL || severity === STATUS.WARNING) return severity;
  return STATUS.NORMAL;
}

/**
 * @typedef {object} Node
 * @property {string} id
 * @property {string} status   a `STATUS` value
 * @property {number} critical how many CRITICAL descendants
 * @property {number} warning  how many WARNING descendants
 * @property {number} stale    how many STALE descendants
 * @property {number} devices  how many devices below it
 */

/**
 * Rolls a school up from its devices: rooms, then sections, then the school.
 *
 * Sections are blocks. The name changes at the boundary because a buyer says "block" and a
 * reader of a portfolio says "section"; the model calls them blocks throughout and the views
 * do the translating, so there is one structure rather than two that must agree.
 *
 * @param {object} spec what to roll up
 * @param {ReadonlyArray<object>} spec.blocks the school's blocks
 * @param {ReadonlyArray<object>} spec.rooms the school's rooms
 * @param {ReadonlyArray<object>} spec.devices the school's devices
 * @param {(deviceId: string) => string} spec.statusOf one device's status
 * @returns {{school: Node, blocks: Map<string, Node>, rooms: Map<string, Node>, devices: Map<string, string>}} the rolled-up tree
 */
export function rollUpSchool({ blocks, rooms, devices, statusOf }) {
  /** @type {Map<string, string>} */
  const deviceStatuses = new Map();
  for (const d of devices) deviceStatuses.set(d.id, statusOf(d.id));

  /** @type {Map<string, object[]>} */
  const byRoom = new Map();
  for (const d of devices) {
    if (!byRoom.has(d.roomId)) byRoom.set(d.roomId, []);
    byRoom.get(d.roomId).push(d);
  }

  /**
   * Counts and worst status over a set of device statuses.
   * @param {string[]} statuses the statuses
   * @returns {object} the tallies
   */
  const tally = (statuses) => ({
    status: worst(statuses),
    critical: statuses.filter((s) => s === STATUS.CRITICAL).length,
    warning: statuses.filter((s) => s === STATUS.WARNING).length,
    stale: statuses.filter((s) => s === STATUS.STALE).length,
    devices: statuses.length,
  });

  /** @type {Map<string, Node>} */
  const roomNodes = new Map();
  for (const room of rooms) {
    const mine = byRoom.get(room.id) ?? [];
    roomNodes.set(room.id, {
      id: room.id,
      blockId: room.blockId,
      level: room.level,
      ...tally(mine.map((d) => deviceStatuses.get(d.id))),
    });
  }

  /** @type {Map<string, Node>} */
  const blockNodes = new Map();
  for (const block of blocks) {
    const mine = [...roomNodes.values()].filter((r) => r.blockId === block.id);
    blockNodes.set(block.id, {
      id: block.id,
      status: worst(mine.map((r) => r.status)),
      critical: mine.reduce((n, r) => n + r.critical, 0),
      warning: mine.reduce((n, r) => n + r.warning, 0),
      stale: mine.reduce((n, r) => n + r.stale, 0),
      devices: mine.reduce((n, r) => n + r.devices, 0),
      rooms: mine.length,
    });
  }

  const all = [...blockNodes.values()];
  const school = {
    status: worst(all.map((b) => b.status)),
    critical: all.reduce((n, b) => n + b.critical, 0),
    warning: all.reduce((n, b) => n + b.warning, 0),
    stale: all.reduce((n, b) => n + b.stale, 0),
    devices: all.reduce((n, b) => n + b.devices, 0),
    rooms: all.reduce((n, b) => n + b.rooms, 0),
    blocks: all.length,
  };

  return { school, blocks: blockNodes, rooms: roomNodes, devices: deviceStatuses };
}
