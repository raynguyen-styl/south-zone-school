/**
 * timetable.js — the school day this demonstration runs against.
 *
 * **THE TIMETABLE WAS ALWAYS A MODEL; IT WAS JUST NEVER A MODULE.** These hours lived
 * inside the reading generator, where they read as incidental constants rather than as the
 * assumption they are. Build Brief §5, §8, §9, §13 and §14 all turn on comparing what a
 * room was booked for against who was actually in it, and a comparison needs two named
 * things — so the booking side gets a name, a file and a provenance sentence, exactly as
 * the dispatch schedule and the floor plans already do.
 *
 * **NOTHING ABOUT THE MODEL CHANGED WHEN IT MOVED.** Same hours, same branches, same hash,
 * same arithmetic. The move was made on its own, and every figure in the rehearsal baseline
 * was re-measured afterwards and found identical. If a later change moves one of them, the
 * change is in this file's behaviour and not in the fact of its existence.
 *
 * **A REPRESENTATIVE SCHOOL DAY, NOT ANYBODY'S.** It is not the buyer's timetable and it is
 * not any named school's. The delivered platform reads the real timetable out of the
 * school's own system — that is the integration, and it is the reason the shape here is
 * deliberately plain: what is being argued about is the comparison, not our guess at when
 * assembly starts.
 *
 * @module data/timetable
 */

import { hash32 } from '../platform/random.js';

/**
 * Stated wherever this data reaches a screen.
 *
 * Carried in the module rather than typed into a view, for the same reason the dispatch
 * schedule's and the floor plan's are: a view cannot forget what the data brings with it.
 */
export const TIMETABLE_PROVENANCE = 'Bookings are a representative school day written for '
  + 'this demonstration — not the buyer\'s timetable and not any school\'s. The delivered '
  + 'platform reads the real timetable from the school\'s own system.';

/** School hours, local. Outside these the lighting schedule is off and rooms are empty. */
export const OPEN_HOUR = 7;
export const CLOSE_HOUR = 19;

/**
 * A timetabled roster as a fraction of a room's rated capacity.
 *
 * Rated capacity is an occupant-load figure from the fire code; the timetable books fewer
 * than that. The gap between the two is the headroom that stops ordinary attendance from
 * reading as an over-occupancy condition.
 */
export const NOMINAL_LOAD = 0.82;

/**
 * The hours a draw seen now is priced over, for the analysis's potential saving.
 *
 * **A SCHOOL DAY, NOT A YEAR.** Annualising a snapshot is the single easiest way to produce a
 * number that is off by an order of magnitude, and the room will ask how it was got. Ten hours
 * is the lit part of a school day; the figure says it is a snapshot wherever it is shown.
 */
export const SAVING_HOURS = 10;

/**
 * Whether a space is scheduled lit at this instant.
 *
 * Corridors and staircases stay lit an hour either side, because they are circulation and
 * because a dark staircase is the hazard the morning walk exists to catch.
 *
 * @param {Date} at the instant
 * @param {string} kind the room kind
 * @returns {boolean} true if the schedule says lit
 */
export function scheduledLit(at, kind) {
  const h = at.getHours();
  const circulation = kind === 'corridor' || kind === 'staircase';
  return circulation ? h >= OPEN_HOUR - 1 && h < CLOSE_HOUR + 1 : h >= OPEN_HOUR && h < CLOSE_HOUR;
}

/**
 * Roughly how busy a space is, 0 to 1.
 * @param {Date} at the instant
 * @param {string} kind the room kind
 * @returns {number} the fraction
 */
export function occupancyFactor(at, kind) {
  const h = at.getHours();
  if (h < OPEN_HOUR || h >= CLOSE_HOUR) return 0;
  if (kind === 'plant-room' || kind === 'refuse-point') return 0;
  // A rough school day: fills by 08:00, dips at lunch, empties after 15:00.
  if (h < 8) return 0.3;
  if (h < 12) return 0.9;
  if (h < 13) return 0.5;
  if (h < 15) return 0.85;
  return 0.25;
}

/**
 * Whether this particular room is in use at this hour.
 *
 * **EVERY ROOM FOLLOWED THE SAME CURVE, AND THAT MADE THE ESTATE UNIFORM IN A WAY NO
 * ESTATE IS.** `occupancyFactor` is a campus-wide shape — fills by 08:00, dips at lunch,
 * empties after 15:00 — and applying it to every room meant that whenever the average was
 * non-zero, NO room was empty. At 07:00, the hour the demonstration opens, every classroom
 * in the zone reported eight or nine early arrivals, so "lit and nobody in it" was
 * structurally impossible to observe and the energy finding came back empty at exactly the
 * moment the screen is looked at.
 *
 * Inside the timetabled day, a room genuinely is booked. Outside it — before assembly and
 * after the last period — only some rooms are, and which ones is what the platform is for.
 * The subset is deterministic per room and per hour, so a rehearsal is reproducible.
 *
 * @param {string} topic the device's topic
 * @param {Date} at the instant
 * @returns {boolean} true if anybody is timetabled to be in it
 */
export function roomInUse(topic, at) {
  const h = at.getHours();
  if (h < OPEN_HOUR || h >= CLOSE_HOUR) return false;
  // The core of the timetable: the room is booked, whoever is in it.
  if (h >= 8 && h < 15) return true;
  const r = hash32(`in-use:${topic}:${h}`) / 4294967296;
  return r < (h < 8 ? 0.32 : 0.24);
}

/**
 * How far through the school day an instant is, 0 to 1.
 *
 * Clamped at both ends, so a reading taken before the doors open or after they close sits
 * at the boundary rather than running off the end of a curve.
 *
 * @param {Date} at the instant
 * @returns {number} the fraction
 */
export function throughDay(at) {
  return Math.min(1, Math.max(0, (at.getHours() - OPEN_HOUR) / (CLOSE_HOUR - OPEN_HOUR)));
}

/**
 * The four states a counted room can be in, booked against occupied.
 *
 * **THIS COMPARISON IS THE PRODUCT'S WHOLE ARGUMENT FOR READING TWO DOMAINS TOGETHER.** A
 * booking tells you what was intended; a headcount tells you what happened; neither on its
 * own names a decision. Together they do — Build Brief §5, §8, §9, §13 and §14 all ask for
 * it, and every one of them asks for it in these four words.
 *
 * **IT RAISES NOTHING.** A room booked and empty is a timetabling observation, not a fault:
 * nobody is dispatched, no alarm is raised, and no severity is attached anywhere in this
 * file. An estate that opened a work order every time a class was cancelled would be
 * unusable by lunchtime, and it would fail DoD 4 by manufacturing an alarm out of an
 * absence of one.
 *
 * @type {Readonly<Record<string, Readonly<{id: string, label: string, note: string}>>>}
 */
export const BOOKING_STATES = Object.freeze({
  'booked-occupied': Object.freeze({
    id: 'booked-occupied',
    label: 'Booked and in use',
    note: 'The timetable booked this room and somebody is in it.',
  }),
  'booked-empty': Object.freeze({
    id: 'booked-empty',
    label: 'Booked, nobody in it',
    note: 'The timetable booked this room and its own counter reports nobody in it. A '
      + 'timetabling observation, not a fault — nothing is dispatched for it.',
  }),
  'unbooked-occupied': Object.freeze({
    id: 'unbooked-occupied',
    label: 'In use, not booked',
    note: 'In use outside booked hours — check before sending a contractor.',
  }),
  'unbooked-empty': Object.freeze({
    id: 'unbooked-empty',
    label: 'Not booked, nobody in it',
    note: 'Neither booked nor occupied — the expected state outside timetabled hours.',
  }),
});

/**
 * Classifies a counted room against its booking.
 *
 * **A ROOM WITHOUT A LIVE COUNTER IS OUTSIDE THE COMPARISON, NOT EMPTY.** Absence of a
 * report is not a report of absence — DoD 3, applied to a conclusion rather than to a value
 * — so an unknown headcount returns null and the caller says nothing rather than saying
 * "nobody in it". It is the same guard `store.energy()` already applies before it will call
 * a room wasted.
 *
 * @param {string} topic the counting device's topic
 * @param {Date} at the instant
 * @param {number|null|undefined} headcount the reported headcount, or null if unknown
 * @returns {Readonly<{id: string, label: string, note: string}>|null} the state, or null
 */
export function bookingStateOf(topic, at, headcount) {
  if (typeof headcount !== 'number' || !Number.isFinite(headcount)) return null;
  const booked = roomInUse(topic, at);
  const occupied = headcount > 0;
  if (booked) return BOOKING_STATES[occupied ? 'booked-occupied' : 'booked-empty'];
  return BOOKING_STATES[occupied ? 'unbooked-occupied' : 'unbooked-empty'];
}
