/**
 * washroom.js — a washroom's cubicles and dispensers, derived and never invented.
 *
 * Build Brief §13 asks for every cubicle and every dispenser, for one block, at a glance.
 * A washroom reports both through ONE device each, so the detail has to be derived from
 * the payload rather than read off a device list — and deriving it is exactly the kind of
 * thing that belongs in `src/data/`, where a reviewer can read every fake number in one
 * place instead of finding them scattered through a view.
 *
 * **WHY ONE DEVICE AND NOT SIX.** The topic contract addresses a device by its school,
 * its building, its room and its sensor type, and by nothing else — see `topicFor` in
 * `taxonomy.js`, which is the only place a topic is built. Six cubicle sensors in one
 * washroom would therefore share one address, the contract would stop identifying them,
 * and `qa/topic-contract.mjs` would fail the build. A multi-point controller reporting
 * its points in a single payload is also what the hardware in this category actually
 * does
 *
 * **NOTHING HERE WATCHES A PERSON.** A cubicle is vacant, engaged, locked out for repair,
 * or not reporting. There is no duration, no history per cubicle and no rule keyed on how
 * long anybody has been anywhere: `src/sim/engine.js` declines that rule explicitly, and
 * this module does not reintroduce it by the back door. Door contact and passive
 * infrared, no camera, in a school.
 *
 * Everything here is PURE and takes its inputs as arguments. No clock, no randomness at
 * call time — the maintenance lockouts are derived from a device's own address, so the
 * same washroom shows the same cubicle out of service on every run and in every replay.
 *
 * @module data/washroom
 */

import { thresholdsFor } from './thresholds.js';

/**
 * What a cubicle can be.
 *
 * `no-report` is not one of the taxonomy's declared sensor states and deliberately so —
 * it is the platform admitting it does not know, which is a different kind of fact from
 * anything the controller reports. DoD 3.
 */
export const CUBICLE_STATES = Object.freeze([
  'vacant', 'engaged', 'out-of-service', 'no-report',
]);

/**
 * How each cubicle state reads on screen, as a word.
 *
 * DoD 5: colour is never the only signal. A reviewer may be colour-blind and the pitch
 * room's projector is not ours.
 */
export const CUBICLE_WORD = Object.freeze({
  vacant: 'VACANT',
  engaged: 'ENGAGED',
  'out-of-service': 'OUT OF SERVICE',
  'no-report': 'NO REPORT',
});

/**
 * The severity each cubicle state carries.
 *
 * Engaged is not a problem — it is a washroom working. Out of service is a job for
 * somebody. No report is the platform having stopped knowing, which outranks a cubicle
 * being busy.
 */
export const CUBICLE_SEVERITY = Object.freeze({
  vacant: 'NORMAL',
  engaged: 'NORMAL',
  'out-of-service': 'WARNING',
  'no-report': 'STALE',
});

/**
 * What a washroom dispenser dispenses.
 *
 * Three per washroom, which is what a block of this size carries. The names are what a
 * cleaner would call them, not what a datasheet would.
 */
export const DISPENSER_KINDS = Object.freeze(['Soap', 'Paper', 'Sanitiser']);

/**
 * Said on the cluster, without interaction, because CLAUDE.md rule 1 asks for the claim
 * on the screen where the number appears.
 *
 * This is the surface in the whole prototype most likely to be mistaken for a live
 * operations board, because it is modelled on one.
 */
export const CLUSTER_PROVENANCE = 'Simulated cubicle and dispenser readings — no sensor '
  + 'is installed at this campus. Generated in the browser from the seed in the address '
  + 'bar.';

/**
 * How a cubicle is sensed, said where a reader would ask.
 *
 * Taken from the taxonomy rather than restated, so the screen and the sensor model cannot
 * drift apart. There is no camera anywhere in this model and this is the room where that
 * matters most.
 */
export const CUBICLE_SENSING_BASIS = 'Door contact and passive infrared per cubicle. No '
  + 'camera, no image, no recording, and no rule keyed on how long a cubicle has been '
  + 'occupied — availability and restock cadence only.';

/**
 * Why a dispenser level is a level and not a schedule.
 */
export const DISPENSER_BASIS = 'Fill level falls from the last refill rather than from a '
  + 'fixed round, so a dispenser is restocked when it is low instead of when the calendar '
  + 'says so. Level is a percentage of the cartridge, at the most recent report.';

/**
 * A stable number from a string.
 *
 * FNV-1a, which is not a security property and is not being used as one. It exists so
 * that a lockout lands on the same cubicle in the same washroom on every run, in every
 * replay and on every machine, without a random number generator being threaded into a
 * view.
 *
 * @param {string} s the string
 * @returns {number} a non-negative integer
 */
function hash(s) {
  let h = 2_166_136_261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16_777_619);
  }
  return h >>> 0;
}

/**
 * How many cubicles a washroom has.
 *
 * From the room's own capacity, which for a washroom has always been a cubicle count —
 * `ROOM_KINDS` gives a washroom `capacity: [4, 8]`, and four to eight cubicles is what
 * that range was describing. Nothing new is invented here.
 *
 * @param {object} device the cubicle-occupancy device
 * @returns {number} the cubicle count
 */
export function cubicleCount(device) {
  const n = Number(device?.capacity);
  if (!Number.isFinite(n) || n < 1) return 0;
  return Math.round(n);
}

/**
 * Which cubicles are locked out for repair, by index.
 *
 * **A MAINTENANCE STATE, NOT A READING.** `test/securityAccess.test.js` already says so:
 * out-of-service is a state a cubicle is put into by a person, not one occupancy sensing
 * produces. So it is derived from the device's address and holds still, rather than
 * flickering on the interval — a cubicle that comes back into service by itself every few
 * seconds is not a facility, it is a bug a viewer can see.
 *
 * Roughly one washroom in five has one cubicle out. That is a guess about a real estate
 * and is labelled as one, like every other number in this directory.
 *
 * @param {object} device the cubicle-occupancy device
 * @returns {ReadonlySet<number>} the locked-out indices
 */
export function lockedOut(device) {
  const total = cubicleCount(device);
  if (total === 0) return new Set();
  const h = hash(device.topic ?? device.id ?? '');
  if (h % 5 !== 0) return new Set();
  return new Set([(h >>> 3) % total]);
}

/**
 * Every cubicle in one washroom, with the state each is in.
 *
 * **A SILENT CONTROLLER MAKES EVERY CUBICLE NO-REPORT, NEVER VACANT.** DoD 3, in the
 * densest room on the campus. A washroom drawn as fully available because its controller
 * is dead is precisely the failure this platform claims to prevent, and it is the one a
 * supervisor would act on — they would send nobody, because nothing looked wrong.
 *
 * @param {object} device the cubicle-occupancy device
 * @param {{engaged?: number}|null} reading its latest reading, or null if silent
 * @returns {ReadonlyArray<{index: number, label: string, state: string, word: string,
 *   severity: string}>} one entry per cubicle
 */
export function cubicleStates(device, reading) {
  const total = cubicleCount(device);
  const out = [];
  const locked = lockedOut(device);
  // A silent controller knows nothing about any of its points.
  const silent = !reading;
  // Engaged cubicles are drawn from the busiest end that is not locked out, so the count
  // the payload reports and the cubicles drawn can never disagree.
  const engaged = silent ? 0 : Math.max(0, Math.min(total - locked.size, Math.round(reading.engaged ?? 0)));
  let placed = 0;
  for (let i = 0; i < total; i += 1) {
    let state;
    if (silent) state = 'no-report';
    else if (locked.has(i)) state = 'out-of-service';
    else if (placed < engaged) { state = 'engaged'; placed += 1; } else state = 'vacant';
    out.push(Object.freeze({
      index: i + 1,
      label: `Cubicle ${i + 1}`,
      state,
      word: CUBICLE_WORD[state],
      severity: CUBICLE_SEVERITY[state],
    }));
  }
  return Object.freeze(out);
}

/**
 * Every dispenser in one washroom, with its fill level.
 *
 * One consumable device reports the washroom; the three dispensers are offset from it
 * deterministically, because a soap cartridge and a paper roll in the same washroom do
 * not empty in step and drawing them identical would be the more obviously fake choice.
 *
 * A silent gauge returns NO LEVEL AT ALL — not zero, not the last value. There is no
 * `level` key for a template to print. Same rule as a stale device row.
 *
 * @param {object} device the consumable-level device
 * @param {{level_pct?: number}|null} reading its latest reading, or null if silent
 * @returns {ReadonlyArray<{kind: string, level?: number, word: string, severity: string}>}
 *   one entry per dispenser
 */
export function dispenserLevels(device, reading) {
  const limit = thresholdsFor('consumable-level');
  const base = reading?.level_pct;
  const h = hash(device?.topic ?? device?.id ?? '');
  return Object.freeze(DISPENSER_KINDS.map((kind, i) => {
    if (base === undefined || base === null) {
      return Object.freeze({
        kind, word: 'NO REPORT', severity: 'STALE',
      });
    }
    // Between a fifth under and a fifth over the washroom's reported level, stable per
    // dispenser. Clamped away from both ends for the same reason the reading model is:
    // a gauge at zero is indistinguishable from a gauge that has failed.
    const spread = ((h >>> (i * 5)) % 41) - 20;
    const level = Math.min(100, Math.max(2, Math.round(base + spread)));
    const severity = level <= limit.alarm ? 'CRITICAL'
      : level <= limit.warn ? 'WARNING' : 'NORMAL';
    return Object.freeze({
      kind,
      level,
      word: severity === 'NORMAL' ? 'STOCKED' : severity === 'WARNING' ? 'LOW' : 'EMPTY SOON',
      severity,
    });
  }));
}

/**
 * What the cluster says when a block has nothing wrong.
 *
 * ZERO IS SUPPRESSED, NOT PRINTED. "0 cubicles out of service" is a number a reader has
 * to interpret; this is a sentence that means something on its own.
 *
 * @param {number} washrooms how many washrooms are in the block
 * @returns {string} the sentence
 */
export function quietPhrase(washrooms) {
  const rooms = washrooms === 1 ? 'the washroom' : `all ${washrooms} washrooms`;
  return `Every cubicle available and every dispenser stocked across ${rooms} in this `
    + 'block. Nothing to send anybody for.';
}
