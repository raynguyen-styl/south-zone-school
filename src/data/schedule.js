/**
 * schedule.js — the planned year, as dated visits.
 *
 * **MOST OF A FACILITIES CONTRACTOR'S BOOK IS PLANNED WORK**, and a platform that only
 * shows what is wrong right now is arguing against half of what the buyer does. Quarterly
 * tank inspections, termly lamp sweeps, monthly drain flushes: they are on a calendar
 * before any sensor says anything, and the argument this product makes is that both come
 * off one board.
 *
 * **A VISIT IS NOT A WORK ORDER UNTIL IT FALLS DUE.** Writing every future visit into the
 * work board would open the board with a year of jobs in it and bury the six real faults
 * the meeting is about. The platform raises one work order when the instant reaches a
 * visit's due date, carries the visit's id onto it, and raises nothing before then — which
 * is also what the delivered system would do.
 *
 * **VISITS ARE DERIVED, NOT AUTHORED.** A programme states an interval and a room kind; the
 * dates fall out of the interval and a per-school phase drawn from the school's own
 * identifier. So a school onboarded on stage arrives with a plausible maintenance year
 * already on it, and no two schools have every inspection on the same Tuesday.
 *
 * @module data/schedule
 */

import { hash32 } from '../platform/random.js';
import { ROUNDS } from './plannedWork.js';

/** Stated wherever a planned visit reaches a screen. */
export const SCHEDULE_PROVENANCE = 'A generated maintenance programme, derived from the '
  + 'intervals below and each school’s own identifier. Not a real maintenance contract.';

/** One day, in milliseconds. The calendar counts in days; everything else counts in reports. */
const DAY_MS = 86_400_000;

/**
 * How often each round comes round, in days, and how long it takes.
 *
 * **INTERVALS A CONTRACTOR WOULD RECOGNISE.** A lamp sweep termly, filters quarterly, drains
 * monthly, consumables weekly, pumps and tanks half-yearly. They are stated here rather than
 * spread through the generator so that a facilities manager can be handed this table and
 * disagree with it usefully.
 *
 * @type {ReadonlyArray<Readonly<object>>}
 */
export const PROGRAMMES = Object.freeze([
  Object.freeze({ round: 'lamp-round', everyDays: 120, minutes: 180, label: 'Termly luminaire sweep' }),
  Object.freeze({ round: 'filter-round', everyDays: 90, minutes: 120, label: 'Quarterly filter change' }),
  Object.freeze({ round: 'drain-round', everyDays: 30, minutes: 90, label: 'Monthly drain flush' }),
  Object.freeze({ round: 'consumable-round', everyDays: 7, minutes: 45, label: 'Weekly consumable round' }),
]);

/** @type {ReadonlyMap<string, object>} */
const ROUND_BY_ID = new Map(ROUNDS.map((r) => [r.id, r]));

/**
 * Construction-time validation.
 *
 * A programme naming a round that does not exist would produce visits with no trade and no
 * parts — a calendar entry nobody could act on, which on screen is indistinguishable from
 * one they could.
 */
for (const p of PROGRAMMES) {
  if (!ROUND_BY_ID.has(p.round)) {
    throw new Error(`programme "${p.label}" names round "${p.round}", which does not exist`);
  }
}

/**
 * The start of the day a millisecond instant falls in, local time.
 *
 * A visit is due on a DAY, not at an instant. Scheduling a quarterly inspection for 09:47
 * because that happened to be when the interval landed is the kind of detail that makes a
 * calendar read as generated.
 *
 * @param {number} ms the instant
 * @returns {number} midnight at the start of that day
 */
function startOfDay(ms) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * The hour of the day a planned visit falls due.
 *
 * **NOBODY SCHEDULES A TERMLY LAMP SWEEP FOR MIDNIGHT.** A visit used to fall due at
 * `startOfDay`, which is a date rather than an appointment — and the moment auto-assign
 * started asking "is anybody on shift when this is due", every planned job in the estate
 * came back unassignable with a perfectly true reason: at 00:00 the only person on the
 * roster is the night cover.
 *
 * Nine in the morning, because that is inside both the early shift (06:00–14:00) and the
 * day shift (09:00–18:00), so a planned round can go to whichever trade covers the cluster
 * rather than only to whoever happens to overlap midnight. It is also when a school's
 * working day starts, which is the honest answer to "why nine".
 *
 * A visit that genuinely has to happen out of hours would carry its own hour. None of the
 * rounds in this schedule does.
 */
const VISIT_HOUR = 9;

/**
 * The instant a visit on a given day falls due.
 * @param {number} dayMs midnight at the start of the day
 * @returns {number} the instant
 */
function dueOn(dayMs) {
  const d = new Date(dayMs);
  d.setHours(VISIT_HOUR, 0, 0, 0);
  return d.getTime();
}

/**
 * The maintenance visits for one school over a window.
 *
 * Pure and deterministic. The phase is drawn from the school's identifier and the
 * programme's, so onboarding a school cannot move another school's dates — the same
 * property the floor plans and the telemetry streams have, for the same reason.
 *
 * @param {object} spec what to schedule
 * @param {string} spec.campusId the school
 * @param {Readonly<object>} spec.registry its registry, for the rooms
 * @param {number} spec.fromMs the window start
 * @param {number} spec.toMs the window end
 * @returns {Array<object>} the visits, in date order
 */
export function visitsFor({ campusId, registry, fromMs, toMs }) {
  const out = [];

  for (const programme of PROGRAMMES) {
    const round = ROUND_BY_ID.get(programme.round);
    // A school with no room of the round's kind simply does not get that round. It is not
    // an error and it is not a gap: a school with no plant room genuinely has no pump
    // service, and inventing one would be inventing maintenance.
    const rooms = registry.rooms.filter((r) => r.kind === round.kind && r.instrumented);
    if (rooms.length === 0) continue;

    // The phase spreads schools through the interval so the estate's visits are not all on
    // the same day — which would make the calendar look like a generator, because it would
    // be one.
    const phase = hash32(`${campusId}:${programme.round}`) % programme.everyDays;
    const period = programme.everyDays * DAY_MS;
    const anchor = startOfDay(fromMs) - (startOfDay(fromMs) % period) + phase * DAY_MS;

    let occurrence = 0;
    for (let due = anchor; due <= toMs; due += period) {
      occurrence += 1;
      if (due < fromMs) continue;
      // The room rotates through the school's rooms of that kind, so a termly lamp sweep
      // is not the same corridor four times a year.
      const room = rooms[occurrence % rooms.length];
      out.push(Object.freeze({
        id: `visit-${campusId}-${programme.round}-${due}`,
        campusId,
        roomId: room.id,
        blockId: room.blockId,
        location: room.label,
        round: programme.round,
        label: programme.label,
        summary: round.summary,
        trade: round.trade,
        priority: round.priority,
        parts: round.parts,
        minutes: programme.minutes,
        everyDays: programme.everyDays,
        dueAt: dueOn(due),
        // WHY THIS DATE, on the entry itself. A calendar whose entries cannot explain their
        // own recurrence is a wall planner.
        basis: `Every ${programme.everyDays} days, from this school's own schedule phase.`,
      }));
    }
  }

  return out.sort((a, b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id));
}

/**
 * A visit moved to another day.
 *
 * Returns a new record rather than mutating: the platform holds the override separately
 * from the generated series, so a rescheduled visit survives the series being regenerated
 * for a different window.
 *
 * @param {Readonly<object>} visit the visit
 * @param {number} toMs the new date
 * @returns {Readonly<object>} the moved visit
 */
export function movedTo(visit, toMs) {
  return Object.freeze({
    ...visit,
    dueAt: dueOn(startOfDay(toMs)),
    movedFrom: visit.movedFrom ?? visit.dueAt,
  });
}
