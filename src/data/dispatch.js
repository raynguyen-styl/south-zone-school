/**
 * dispatch.js — trades, parts, crews and response targets.
 *
 * **A PLAUSIBLE FM SCHEDULE WRITTEN FOR THIS DEMONSTRATION.** It is not the buyer's
 * catalogue, it is not priced, and no screen implies either. The shapes are right — a job
 * has a trade, a short parts list and a response target — because the shape is what is
 * being argued about; the contents are ours.
 *
 * **CREWS ARE ROLES, NEVER PEOPLE.** There is no sign-in in this prototype and no staff
 * roster behind it. A fabricated person's name sitting in an audit record would be the one
 * thing on screen that is untrue rather than simulated, and an FM contractor reading their
 * own operation back would notice. "Plumbing Crew A" is a role a contractor recognises and
 * a claim we can defend.
 *
 * @module data/dispatch
 */

/**
 * Stated wherever this data reaches a screen.
 *
 * Carried in the module rather than typed into a view, for the same reason the floor
 * plan's provenance is: a view cannot forget what the data brings with it.
 */
export const DISPATCH_PROVENANCE = 'Trades, parts and response targets are a '
  + 'representative maintenance schedule for this demonstration, not a priced catalogue.';

/**
 * The trades a job can be given to.
 *
 * Five, matching how a mid-sized FM contractor actually splits a mobile workforce. A
 * sixth for every sensor type would be a taxonomy of our sensors rather than of their
 * crews, which is the wrong way round.
 *
 * @type {ReadonlyArray<Readonly<{id: string, label: string}>>}
 */
export const TRADES = Object.freeze([
  Object.freeze({ id: 'electrical', label: 'Electrical' }),
  Object.freeze({ id: 'plumbing', label: 'Plumbing' }),
  Object.freeze({ id: 'cleaning', label: 'Cleaning' }),
  Object.freeze({ id: 'mechanical', label: 'Mechanical' }),
  Object.freeze({ id: 'general', label: 'General' }),
]);

/**
 * The crew a job is assigned to, by trade.
 *
 * One crew per trade in this build. The delivered system would hold a roster; here the
 * assignee exists to prove that a work order HAS one, which is the half of DoD 4 an alarm
 * must never grow.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const CREW_FOR_TRADE = Object.freeze({
  electrical: 'Electrical Crew A',
  plumbing: 'Plumbing Crew A',
  cleaning: 'Cleaning Crew A',
  mechanical: 'Mechanical Crew A',
  general: 'General Maintenance Crew',
});

/**
 * The roles an action can be recorded against.
 *
 * **ROLES, NOT NAMES.** The audit trail says "acknowledged by Duty Engineer", and the
 * screen says that the delivered system records the signed-in user.
 *
 * @type {ReadonlyArray<Readonly<{id: string, label: string}>>}
 */
export const ACTORS = Object.freeze([
  Object.freeze({ id: 'duty-engineer', label: 'Duty Engineer' }),
  Object.freeze({ id: 'night-duty-engineer', label: 'Night Duty Engineer' }),
  Object.freeze({ id: 'estates-manager', label: 'Estates Manager' }),
  Object.freeze({ id: 'cleaning-supervisor', label: 'Cleaning Supervisor' }),
]);

/** Who the demonstration's operator is, until there is a sign-in to ask. */
export const DEMO_ACTOR = 'Duty Engineer';

/** Who raised the overnight job, before anybody was at a desk. */
export const NIGHT_ACTOR = 'Night Duty Engineer';

/** Said on screen beside the actor, so nobody reads it as an identity claim. */
export const ACTOR_NOTE = 'Recorded against an operational role. The delivered system '
  + 'records the signed-in user.';

/**
 * How long a job of each priority has, in MINUTES.
 *
 * Minutes of DEMO time. The due time is computed from the demo instant a job was raised,
 * so it compresses with the clock and never disagrees with the status bar. Nothing here
 * reads a wall clock.
 *
 * @type {ReadonlyArray<Readonly<{id: string, label: string, targetMinutes: number}>>}
 */
export const PRIORITIES = Object.freeze([
  Object.freeze({ id: 'immediate', label: 'Immediate', targetMinutes: 60 }),
  Object.freeze({ id: 'same-day', label: 'Same day', targetMinutes: 480 }),
  Object.freeze({ id: 'scheduled', label: 'Scheduled', targetMinutes: 2880 }),
]);

/**
 * The response target for a priority, in milliseconds.
 * @param {string} priorityId the priority
 * @returns {number} the target
 */
export function responseTargetMs(priorityId) {
  const p = PRIORITIES.find((x) => x.id === priorityId);
  if (!p) throw new Error(`unknown priority "${priorityId}"`);
  return p.targetMinutes * 60_000;
}

/**
 * How long one morning walk of one campus takes, in MINUTES.
 *
 * **AN ASSUMPTION, NOT A MEASUREMENT, AND EVERY SCREEN THAT USES IT SAYS SO.** This is the
 * one figure in the product that is an argument rather than a reading, and the project's
 * first rule applies to it hardest: it appears on screen with the sentence below beside it,
 * so nobody can quote the saving back at us without also quoting what it rests on.
 *
 * Twenty-five minutes is a plausible round of a mid-sized campus — corridors, washrooms,
 * plant, refuse — and it is deliberately a round number so that it reads as the estimate it
 * is rather than as something we measured.
 */
export const WALK_MINUTES_PER_CAMPUS = 25;

/** Said wherever the saving is shown. Bounded on purpose. */
export const WALK_ASSUMPTION_NOTE = `An illustration using ${WALK_MINUTES_PER_CAMPUS} `
  + 'minutes per campus — an assumption for this demonstration, not a measurement. '
  + 'Replace it with your own figure and the arithmetic holds. This does not remove a '
  + 'contractual inspection round; it removes the search.';

/**
 * The same claim, cut to a line, for the header the figure is in.
 *
 * **AN HOURS-AVOIDED FIGURE IS A NUMBER A CONTRACTOR COULD BANK**, and the second half is
 * a promise about the scope of their own contract. Neither belongs behind a control a
 * reader has to think to open: the full paragraph goes into the basis disclosure, and what
 * stays has to carry the assumption, its size, and the scope promise on one line.
 */
export const WALK_ASSUMPTION_BRIEF = `${WALK_MINUTES_PER_CAMPUS} minutes per campus — an `
  + 'assumption for this demonstration, not a measurement. Does not remove a '
  + 'contractual inspection round.';

/** The order in which a route's stops are chosen, stated wherever a route is drawn. */
export const ROUTE_BASIS = 'Stops ordered by straight-line distance from the most urgent '
  + 'campus. Not a road route — the delivered system would call a routing service, and '
  + 'this build makes no network request.';

/**
 * The same claim, cut to a line, for the panel that draws the stops.
 *
 * A contractor who dispatches vans in Singapore every day would read an ordered list of
 * stops as a drive time we cannot produce. That misreading has to be prevented on sight,
 * not on request, so this stays visible and the reasoning behind it folds away.
 */
export const ROUTE_BASIS_BRIEF = 'Ordered by straight-line distance — not a road route.';

/**
 * What a condition of each kind proposes.
 *
 * **A PROPOSAL, NOT A DISPATCH.** The rule engine does not send anybody anywhere. This
 * table fills in a form that a human then confirms, which is the difference between a
 * platform that helps a supervisor and one that assigns work off a threshold crossing.
 *
 * Keyed on the engine's condition `kind` rather than on a sensor type, so a thirteenth
 * sensor type in the same domain inherits a proposal instead of needing a new branch
 * inside a view.
 *
 * @type {Readonly<Record<string, Readonly<object>>>}
 */
export const PROPOSAL_FOR = Object.freeze({
  'water-leak': Object.freeze({
    trade: 'plumbing',
    priority: 'immediate',
    parts: Object.freeze([
      Object.freeze({ sku: 'PLB-FV-15', label: 'Flush valve service kit, 15 mm', quantity: 1 }),
      Object.freeze({ sku: 'PLB-TAP-SEAL', label: 'Tap seal set', quantity: 2 }),
    ]),
  }),
  'air-hazard': Object.freeze({
    trade: 'plumbing',
    priority: 'immediate',
    parts: Object.freeze([
      Object.freeze({ sku: 'PLB-TRAP-50', label: 'Floor waste trap seal, 50 mm', quantity: 2 }),
      Object.freeze({ sku: 'CLN-DEGREASE', label: 'Drain treatment, 1 L', quantity: 1 }),
    ]),
  }),
  lighting: Object.freeze({
    trade: 'electrical',
    priority: 'same-day',
    parts: Object.freeze([
      Object.freeze({ sku: 'ELE-LED-T8', label: 'LED tube, T8 18 W', quantity: 3 }),
    ]),
  }),
  'lighting-energy': Object.freeze({
    trade: 'electrical',
    priority: 'same-day',
    parts: Object.freeze([
      Object.freeze({ sku: 'ELE-DRV-18', label: 'LED driver, 18 W', quantity: 1 }),
    ]),
  }),
  'waste-housekeeping': Object.freeze({
    trade: 'cleaning',
    priority: 'same-day',
    parts: Object.freeze([
      Object.freeze({ sku: 'CLN-CONSUM', label: 'Consumable refill pack', quantity: 1 }),
    ]),
  }),
  'washroom-hygiene': Object.freeze({
    trade: 'cleaning',
    priority: 'same-day',
    parts: Object.freeze([
      Object.freeze({ sku: 'CLN-CONSUM', label: 'Consumable refill pack', quantity: 1 }),
    ]),
  }),
  'asset-health': Object.freeze({
    trade: 'mechanical',
    priority: 'same-day',
    parts: Object.freeze([
      Object.freeze({ sku: 'MEC-BRG-KIT', label: 'Bearing and mount kit', quantity: 1 }),
    ]),
  }),
  'air-comfort': Object.freeze({
    trade: 'mechanical',
    priority: 'scheduled',
    parts: Object.freeze([
      Object.freeze({ sku: 'MEC-FILT-G4', label: 'Air filter, G4', quantity: 2 }),
    ]),
  }),
  'occupancy-space': Object.freeze({
    trade: 'general',
    priority: 'scheduled',
    parts: Object.freeze([]),
  }),
  security: Object.freeze({
    trade: 'general',
    priority: 'immediate',
    parts: Object.freeze([
      Object.freeze({ sku: 'GEN-DOOR-CLS', label: 'Door closer, adjustable', quantity: 1 }),
    ]),
  }),
  // A SILENT SENSOR IS A JOB TOO, and it is an electrical one. This is the entry that
  // stops DoD 3 stopping at the screen: a device that has gone quiet gets a technician
  // sent to it, exactly like a burnt lamp does.
  'sensor-stale': Object.freeze({
    trade: 'electrical',
    priority: 'same-day',
    parts: Object.freeze([
      Object.freeze({ sku: 'ELE-BATT-CR2', label: 'Sensor battery, 3 V lithium', quantity: 1 }),
    ]),
  }),
});

/** Used when a condition kind has no entry. A job still gets a trade and a crew. */
const FALLBACK_PROPOSAL = Object.freeze({
  trade: 'general',
  priority: 'scheduled',
  parts: Object.freeze([]),
});

/**
 * What raising a job against this condition would propose.
 *
 * @param {string} kind the condition kind
 * @returns {Readonly<{trade: string, priority: string, parts: ReadonlyArray<object>}>} the proposal
 */
export function proposalFor(kind) {
  return PROPOSAL_FOR[kind] ?? FALLBACK_PROPOSAL;
}

/**
 * A trade's label.
 * @param {string} tradeId the trade
 * @returns {string} the label
 */
export function tradeLabel(tradeId) {
  return TRADES.find((t) => t.id === tradeId)?.label ?? tradeId;
}

/**
 * A priority's label.
 * @param {string} priorityId the priority
 * @returns {string} the label
 */
export function priorityLabel(priorityId) {
  return PRIORITIES.find((p) => p.id === priorityId)?.label ?? priorityId;
}

/**
 * The crew a trade is worked by.
 * @param {string} tradeId the trade
 * @returns {string} the crew
 */
export function crewFor(tradeId) {
  return CREW_FOR_TRADE[tradeId] ?? CREW_FOR_TRADE.general;
}
