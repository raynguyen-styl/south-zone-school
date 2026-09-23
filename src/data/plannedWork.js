/**
 * plannedWork.js — the preventive maintenance that was scheduled weeks ago.
 *
 * **MOST OF A FACILITIES CONTRACTOR'S BOOK IS PLANNED WORK.** Filter changes, lamp
 * replacements, consumable restocks, drain flushes. A dispatch board that only ever showed
 * alarm-driven jobs would describe a purely reactive operation, which is not who is buying
 * this, and it would leave the morning route looking like three emergencies rather than
 * like a working day.
 *
 * It is also the clearest statement this product can make about Definition of Done
 * criterion 4. **A work order raised from no alarm at all**, sitting in the same list as
 * one raised from a reading, carrying the same trade and crew and due time and behaving
 * identically — that is what a work order is. An alarm is the other thing.
 *
 * **ITS OWN RNG STREAM**, like the floor plan. Drawing from the telemetry stream would mean
 * that adding a planned job silently changed every reading in the estate, and a rehearsal
 * would stop reproducing.
 *
 * Synthetic and labelled, like everything else under `src/data/`.
 *
 * @module data/plannedWork
 */

import { registryFor, roomsOfKind } from './registry.js';
import { streamFor } from '../platform/random.js';

/** Stated wherever a planned job reaches a screen. */
export const PLANNED_PROVENANCE = 'Scheduled maintenance generated for this demonstration '
  + 'from the run seed. Not a real maintenance programme.';

/**
 * The rounds a contractor actually runs, and what each one needs.
 *
 * Keyed to a room kind so a job lands somewhere it makes sense: you do not change a
 * classroom's air filter in a staircase. `perCampus` is how many of that round a campus
 * gets when it is chosen for one.
 *
 * @type {ReadonlyArray<Readonly<object>>}
 */
export const ROUNDS = Object.freeze([
  Object.freeze({
    id: 'lamp-round',
    kind: 'corridor',
    trade: 'electrical',
    priority: 'scheduled',
    summary: 'Scheduled luminaire replacement — end of rated life',
    parts: Object.freeze([
      Object.freeze({ sku: 'ELE-LED-T8', label: 'LED tube, T8 18 W', quantity: 6 }),
    ]),
  }),
  Object.freeze({
    id: 'filter-round',
    kind: 'classroom',
    trade: 'mechanical',
    priority: 'scheduled',
    summary: 'Quarterly air filter change',
    parts: Object.freeze([
      Object.freeze({ sku: 'MEC-FILT-G4', label: 'Air filter, G4', quantity: 4 }),
    ]),
  }),
  Object.freeze({
    id: 'drain-round',
    kind: 'washroom',
    trade: 'plumbing',
    priority: 'scheduled',
    summary: 'Scheduled drain flush and trap top-up',
    parts: Object.freeze([
      Object.freeze({ sku: 'PLB-TRAP-50', label: 'Floor waste trap seal, 50 mm', quantity: 2 }),
      Object.freeze({ sku: 'CLN-DEGREASE', label: 'Drain treatment, 1 L', quantity: 1 }),
    ]),
  }),
  Object.freeze({
    id: 'consumable-round',
    kind: 'washroom',
    trade: 'cleaning',
    priority: 'same-day',
    summary: 'Consumable restock — scheduled round',
    parts: Object.freeze([
      Object.freeze({ sku: 'CLN-CONSUM', label: 'Consumable refill pack', quantity: 3 }),
    ]),
  }),
  Object.freeze({
    id: 'refuse-round',
    kind: 'refuse-point',
    trade: 'cleaning',
    priority: 'same-day',
    summary: 'Refuse point wash-down — scheduled round',
    parts: Object.freeze([]),
  }),
]);

/**
 * How many campuses get planned work on a given morning.
 *
 * ENOUGH THAT THE BOARD IS A BOARD. Five stops across two or three trades is a morning a
 * dispatcher recognises; one job is a screenshot. It is also well short of forty-eight,
 * which is the number the counterfactual is arguing against — a plan that visited every
 * campus anyway would make the argument for the other side.
 */
const CAMPUSES_WITH_WORK = 5;

/** The role that scheduled it, before anybody was at a desk. Roles, never people. */
export const PLANNER_ACTOR = 'Estates Manager';

/**
 * This morning's planned maintenance.
 *
 * Deterministic in `(campusIds, seed)`: the same seed produces the same jobs, in the same
 * rooms, at the same campuses, in the same order.
 *
 * @param {ReadonlyArray<string>} campusIds every campus under contract
 * @param {number} seed the run seed
 * @returns {ReadonlyArray<object>} job specifications, ready for `raise`
 */
export function plannedWorkFor(campusIds, seed) {
  const rng = streamFor('planned-work', seed);

  // CHOSEN BY SHUFFLING A COPY, not by picking at random with rejection: picking until
  // five distinct campuses appear takes an unbounded number of draws and makes the stream
  // position depend on the roster's contents, which is how a "deterministic" generator
  // stops being deterministic when somebody adds a school.
  const pool = [...campusIds];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const chosen = pool.slice(0, Math.min(CAMPUSES_WITH_WORK, pool.length));

  /** @type {Array<object>} */
  const jobs = [];

  for (const campusId of chosen) {
    const registry = registryFor(campusId, seed);
    // One or two rounds per campus. A campus with six scheduled jobs on one morning is a
    // campus in the middle of a refurbishment, not a campus on a maintenance programme.
    const howMany = rng.int(1, 2);
    const rounds = [...ROUNDS];
    for (let i = rounds.length - 1; i > 0; i -= 1) {
      const j = rng.int(0, i);
      [rounds[i], rounds[j]] = [rounds[j], rounds[i]];
    }

    let taken = 0;
    for (const round of rounds) {
      if (taken >= howMany) break;
      // INSTRUMENTED ROOMS FIRST, so activating the job opens the twin on a room that has
      // something to show. A planned job in a room with no sensors is realistic and makes
      // a poor demonstration of the link between the board and the evidence.
      const rooms = roomsOfKind(registry, round.kind);
      const instrumented = rooms.filter((r) => r.instrumented);
      const candidates = instrumented.length > 0 ? instrumented : rooms;
      if (candidates.length === 0) continue;

      const room = candidates[rng.int(0, candidates.length - 1)];
      jobs.push({
        campusId,
        roomId: room.id,
        // NO ALARM BEHIND IT. This is the field that makes the point. DoD 4.
        raisedFrom: null,
        planned: true,
        round: round.id,
        trade: round.trade,
        priority: round.priority,
        parts: round.parts,
        summary: `${room.label} — ${round.summary}`,
        actor: PLANNER_ACTOR,
      });
      taken += 1;
    }
  }

  return jobs;
}
