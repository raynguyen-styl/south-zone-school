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
 * **THE DATES MOVED OUT, THE ROUNDS STAYED.** `data/schedule.js` turns these rounds into a
 * maintenance year with intervals and due dates; this file remains the description of what
 * each round IS — its trade, its parts, its response target. A contractor can disagree with
 * this table usefully, which is the test a data file of this sort has to pass.
 *
 * Synthetic and labelled, like everything else under `src/data/`.
 *
 * @module data/plannedWork
 */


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


/** The role that scheduled it, before anybody was at a desk. Roles, never people. */
export const PLANNER_ACTOR = 'Estates Manager';
