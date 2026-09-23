/**
 * caretakers.js — the people the work is assigned to.
 *
 * **EVERY PERSON HERE IS INVENTED, AND THE SCREEN THAT LISTS THEM SAYS SO.** This is a
 * demonstration shown to a contractor who employs real caretakers, and a roster that looks
 * like exported staff data invites the question of whose data it is. The names below are
 * plainly illustrative and were chosen to be so.
 *
 * **THE RECORD IS NARROW ON PURPOSE.** A trade, a coverage list, a shift and a declared
 * capacity. No identity
 * number, no telephone number, no home address, no photograph, no date of birth — and that
 * is not only the safe shape, it is the correct one: those three fields are genuinely all a
 * dispatch decision needs. `qa/roster-validity.mjs` fails the build on a value shaped like a
 * national identity number or a telephone number appearing in this file.
 *
 * **COVERAGE IS BY CLUSTER, NOT BY SCHOOL.** Partly because `qa/no-campus-literals.mjs`
 * allows a school's name in exactly one file and this is not it — but mostly because it is
 * how the work is actually organised. A contractor rosters a plumber against a group of
 * campuses within reach of each other, and MOE has already drawn those groups: S1 to S7.
 *
 * @module data/caretakers
 */

import { CLUSTERS } from './roster.js';
import { TRADES } from './dispatch.js';

/**
 * What the caretaker list states about itself, on screen.
 *
 * Copy as data, beside the thing it describes, so the roster screen and any export cannot
 * word the same disclosure two ways.
 */
export const CARETAKER_PROVENANCE = 'Illustrative people, not employees — a trade, the '
  + 'clusters covered, a shift and a rostered capacity, and no personal identifier of any '
  + 'kind.';

/**
 * The days a shift can fall on, Monday first.
 *
 * Indexed 1-7 rather than 0-6 so that `getDay()` does not have to be remembered as
 * Sunday-first at every call site — a reversal that has produced a Monday roster shown on a
 * Sunday in more products than anybody admits.
 *
 * @type {ReadonlyArray<{id: number, short: string, label: string}>}
 */
export const WEEKDAYS = Object.freeze([
  Object.freeze({ id: 1, short: 'Mon', label: 'Monday' }),
  Object.freeze({ id: 2, short: 'Tue', label: 'Tuesday' }),
  Object.freeze({ id: 3, short: 'Wed', label: 'Wednesday' }),
  Object.freeze({ id: 4, short: 'Thu', label: 'Thursday' }),
  Object.freeze({ id: 5, short: 'Fri', label: 'Friday' }),
  Object.freeze({ id: 6, short: 'Sat', label: 'Saturday' }),
  Object.freeze({ id: 7, short: 'Sun', label: 'Sunday' }),
]);

/**
 * The named shifts.
 *
 * Three, because a school estate is worked in three: the morning crew who arrive before
 * the gates open, the day crew who cover teaching hours, and a night cover who is on call
 * for the things that cannot wait — which is the shift the burst-pipe argument depends on.
 *
 * @type {ReadonlyArray<{id: string, label: string, startHour: number, endHour: number}>}
 */
export const SHIFTS = Object.freeze([
  Object.freeze({ id: 'early', label: 'Early (06:00–14:00)', startHour: 6, endHour: 14 }),
  Object.freeze({ id: 'day', label: 'Day (09:00–18:00)', startHour: 9, endHour: 18 }),
  // Crosses midnight. `onShiftAt` handles the wrap rather than every caller remembering to.
  Object.freeze({ id: 'night', label: 'Night (22:00–06:00)', startHour: 22, endHour: 6 }),
]);

/** @type {ReadonlyMap<string, object>} */
const SHIFT_BY_ID = new Map(SHIFTS.map((s) => [s.id, s]));

/**
 * One shift by id.
 * @param {string} id the shift
 * @returns {object} the shift
 * @throws {Error} for an unknown shift
 */
export function shiftById(id) {
  const s = SHIFT_BY_ID.get(id);
  if (!s) throw new Error(`no shift "${id}"`);
  return s;
}

/**
 * Builds one caretaker record.
 *
 * Validates at construction rather than at first assignment: a caretaker with a trade the
 * dispatch table does not know would simply never be offered for any job, which looks
 * exactly like a caretaker with nothing to do.
 *
 * @param {string} id the identifier
 * @param {string} name the display name
 * @param {string} trade a `TRADES` id
 * @param {ReadonlyArray<string>} clusters the clusters covered
 * @param {string} shift a `SHIFTS` id
 * @param {ReadonlyArray<number>} days the weekdays worked
 * @param {number} capacity how many open jobs this person is rostered to carry
 * @returns {Readonly<object>} the caretaker
 */
function caretaker(id, name, trade, clusters, shift, days, capacity) {
  if (!TRADES.some((t) => t.id === trade)) {
    throw new Error(`caretaker "${id}" holds trade "${trade}", which is not a trade`);
  }
  for (const c of clusters) {
    if (!CLUSTERS.some((x) => x.id === c)) {
      throw new Error(`caretaker "${id}" covers "${c}", which is not a cluster`);
    }
  }
  shiftById(shift);
  for (const d of days) {
    if (!WEEKDAYS.some((w) => w.id === d)) {
      throw new Error(`caretaker "${id}" works day ${d}, which is not a weekday`);
    }
  }
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new Error(
      `caretaker "${id}" has capacity ${capacity}. A capacity is what "three open jobs" is `
      + 'three OUT OF, so it has to be a whole number of jobs and at least one.',
    );
  }
  return Object.freeze({
    id,
    name,
    trade,
    clusters: Object.freeze([...clusters]),
    shift,
    days: Object.freeze([...days]),
    capacity,
  });
}

/** Monday to Friday. */
const WEEK = Object.freeze([1, 2, 3, 4, 5]);
/** Monday to Saturday — the cleaning contract covers Saturday mornings. */
const WEEK_SAT = Object.freeze([1, 2, 3, 4, 5, 6]);
/** Every day — night cover does not stop at the weekend. */
const EVERY_DAY = Object.freeze([1, 2, 3, 4, 5, 6, 7]);

/**
 * The caretakers.
 *
 * Twelve people across five trades and seven clusters, sized so that every cluster has
 * cover for every trade and no cluster has so much cover that the assignment rules never
 * refuse anything. A roster that always says yes teaches the room nothing.
 *
 * @type {ReadonlyArray<Readonly<object>>}
 */
export const CARETAKERS = Object.freeze([
  caretaker('ct-01', 'A. Rahman', 'electrical', ['S2', 'S4'], 'early', WEEK, 5),
  caretaker('ct-02', 'B. Kumar', 'electrical', ['S1', 'S6', 'S7'], 'day', WEEK, 6),
  caretaker('ct-03', 'C. Tan', 'electrical', ['S3', 'S5'], 'day', WEEK, 5),
  caretaker('ct-04', 'D. Lim', 'plumbing', ['S2', 'S4'], 'early', WEEK, 5),
  caretaker('ct-05', 'E. Ng', 'plumbing', ['S1', 'S5', 'S6', 'S7'], 'day', WEEK, 6),
  caretaker('ct-06', 'F. Shah', 'plumbing', ['S3', 'S4'], 'night', EVERY_DAY, 3),
  caretaker('ct-07', 'G. Wong', 'cleaning', ['S2', 'S4'], 'early', WEEK_SAT, 6),
  caretaker('ct-08', 'H. Devi', 'cleaning', ['S1', 'S3', 'S5'], 'early', WEEK_SAT, 6),
  caretaker('ct-09', 'J. Chua', 'cleaning', ['S6', 'S7'], 'day', WEEK_SAT, 5),
  caretaker('ct-10', 'K. Osman', 'mechanical', ['S1', 'S2', 'S3', 'S4'], 'day', WEEK, 6),
  caretaker('ct-11', 'L. Foo', 'mechanical', ['S5', 'S6', 'S7'], 'day', WEEK, 6),
  caretaker('ct-12', 'M. Ibrahim', 'general', ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'], 'day', WEEK, 8),
]);

/**
 * Construction-time validation of the roster as a whole.
 *
 * Fails the module rather than the first assignment. A cluster with no cover for a trade
 * produces a job nobody can be assigned to, which on screen is a refusal the presenter
 * cannot explain — and the explanation would be "we forgot somebody", in front of the buyer.
 */
{
  const seen = new Set();
  for (const c of CARETAKERS) {
    if (seen.has(c.id)) throw new Error(`duplicate caretaker "${c.id}"`);
    seen.add(c.id);
  }
  for (const cluster of CLUSTERS) {
    for (const trade of TRADES) {
      const covered = CARETAKERS.some(
        (c) => c.trade === trade.id && c.clusters.includes(cluster.id),
      );
      if (!covered) {
        throw new Error(
          `cluster ${cluster.id} has no ${trade.label} cover. Every cluster needs one of `
          + 'every trade, or a job there can be raised and never assigned.',
        );
      }
    }
  }
}

/** @type {ReadonlyMap<string, object>} */
const BY_ID = new Map(CARETAKERS.map((c) => [c.id, c]));

/**
 * One caretaker.
 * @param {string} id the identifier
 * @returns {Readonly<object>|null} the caretaker, or null
 */
export function caretakerById(id) {
  return BY_ID.get(id) ?? null;
}

/**
 * Whether a caretaker is on shift at an instant.
 *
 * **THE NIGHT SHIFT CROSSES MIDNIGHT AND IS HANDLED HERE, ONCE.** A shift from 22:00 to
 * 06:00 fails every naive `start <= hour && hour < end` comparison, and the symptom is a
 * night duty plumber who is never available — which is precisely the person the burst-pipe
 * story needs.
 *
 * @param {Readonly<object>} c the caretaker
 * @param {Date} at the instant
 * @returns {boolean} true when on shift
 */
export function onShiftAt(c, at) {
  const shift = shiftById(c.shift);
  const hour = at.getHours() + at.getMinutes() / 60;
  // getDay() is Sunday-zero; WEEKDAYS is Monday-one.
  const weekday = at.getDay() === 0 ? 7 : at.getDay();
  const wraps = shift.endHour <= shift.startHour;
  const inHours = wraps
    ? hour >= shift.startHour || hour < shift.endHour
    : hour >= shift.startHour && hour < shift.endHour;
  if (!inHours) return false;
  // A shift that began before midnight belongs to the day it STARTED on, so a Friday night
  // shift covers Saturday's small hours without Saturday being in its day list.
  const day = wraps && hour < shift.endHour ? ((weekday + 5) % 7) + 1 : weekday;
  return c.days.includes(day);
}

/**
 * Every caretaker who could take a job of this trade in this cluster.
 * @param {string} trade the trade
 * @param {string} cluster the cluster
 * @returns {Array<Readonly<object>>} the caretakers
 */
export function caretakersFor(trade, cluster) {
  return CARETAKERS.filter((c) => c.trade === trade && c.clusters.includes(cluster));
}
