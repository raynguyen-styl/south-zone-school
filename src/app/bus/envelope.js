/**
 * envelope.js — the shape of everything that crosses the seam, declared once.
 *
 * **THIS FILE IS THE CONTRACT BETWEEN TWO HOSTS.** The platform runs in the browser in
 * DEMO and in the `api` container in LIVE, and the only thing that changes between them is
 * which process constructs these objects. If the two hosts ever disagree about a field, the
 * demonstration and the delivered system have quietly become different products — so the
 * shapes live here, in one file, imported by both, rather than being written twice and kept
 * in step by discipline.
 *
 * **EVERY ENVELOPE CARRIES ITS CONTRACT TOPIC.** Build Brief Part 02 makes the topic the
 * thing that scopes a school before it names a sensor type, which is what lets a portfolio
 * subscribe once through `styl/fm/+/#` instead of integrating per school. That ordering is
 * only load-bearing if it is actually carried, so it is carried on the envelope itself and
 * `qa/topic-contract.mjs` fails the build on one that does not match. When a broker is
 * configured the same topic is what the envelope is published on; when none is, the topic is
 * still there and still checked.
 *
 * **EVERY TELEMETRY ENVELOPE STATES ITS QUALITY.** `measured` or `simulated`, per reading,
 * never per session. A screen that shows a simulated number beside a measured one without
 * saying which is which is the misrepresentation this whole prototype is built to avoid, and
 * the field is required rather than optional precisely so that forgetting it is impossible
 * instead of merely discouraged.
 *
 * NOTHING HERE READS A CLOCK. Every instant arrives as an argument, because this module is
 * imported by the platform and `qa/platform-purity.mjs` forbids a clock read there.
 *
 * @module app/bus/envelope
 */

/**
 * What an envelope is about. The kinds are closed: a new kind is a change to the contract
 * and to both hosts, which is exactly the friction it should have.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const KIND = Object.freeze({
  /** A sensor reported. The only kind that carries a measurement. */
  READING: 'reading',
  /** A room's headcount and booking state. */
  OCCUPANCY: 'occupancy',
  /** A dispenser's level. */
  CONSUMABLE: 'consumable',
  /** A plant asset's run hours and vibration. */
  ASSET: 'asset',
  /** The rule engine raised, acknowledged or cleared an alarm. */
  ALARM: 'alarm',
  /** Dispatch raised or advanced a work order. Never carries a measurement. */
  WORKORDER: 'workorder',
  /** The platform said something about itself: source, stream, onboarding, injection. */
  SYS: 'sys',
});

/** @type {ReadonlySet<string>} */
const KINDS = Object.freeze(new Set(Object.values(KIND)));

/**
 * Where a reading came from, and therefore how much it is worth.
 *
 * **`simulated` IS NOT AN INSULT AND `measured` IS NOT A BOAST.** They are the two things a
 * reader needs to tell apart, and the API refuses a telemetry payload that states neither
 * rather than guessing on the publisher's behalf.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const QUALITY = Object.freeze({
  MEASURED: 'measured',
  SIMULATED: 'simulated',
});

/** @type {ReadonlySet<string>} */
const QUALITIES = Object.freeze(new Set(Object.values(QUALITY)));

/**
 * @typedef {object} Envelope
 * @property {string} kind      one of KIND
 * @property {string} topic     the contract topic, school and building before type
 * @property {number} at        the instant the event is about, in epoch milliseconds
 * @property {string} schoolId  denormalised out of the topic so a subscriber need not parse
 * @property {object} body      the kind's own payload
 * @property {string} [quality] required on a telemetry kind, absent on the others
 * @property {string} [source]  which publisher produced it: gateway, mqtt, ingest, board
 * @property {number} [emittedAtMs] when the host emitted it, for the delivery measurement
 */

/** The kinds that carry a measurement and therefore must state a quality. */
const TELEMETRY_KINDS = Object.freeze(new Set([
  KIND.READING, KIND.OCCUPANCY, KIND.CONSUMABLE, KIND.ASSET,
]));

/**
 * Whether a kind is telemetry.
 * @param {string} kind the kind
 * @returns {boolean} true when it carries a measurement
 */
export function isTelemetry(kind) {
  return TELEMETRY_KINDS.has(kind);
}

/**
 * Builds an envelope, refusing anything the contract does not allow.
 *
 * **IT THROWS RATHER THAN COERCING.** A missing quality on a reading is not a field to
 * default; it is a publisher that has not decided whether its number is real, and the
 * cheapest moment to find that out is here rather than three screens later when somebody
 * asks what they are looking at.
 *
 * @param {Envelope} spec the envelope
 * @returns {Readonly<Envelope>} the frozen envelope
 * @throws {Error} on an unknown kind, a missing topic, or telemetry with no quality
 */
export function envelope(spec) {
  const {
    kind, topic, at, schoolId, body, quality, source, emittedAtMs,
  } = spec;

  if (!KINDS.has(kind)) {
    throw new Error(`unknown envelope kind "${kind}" — the kinds are ${[...KINDS].join(', ')}`);
  }
  if (typeof topic !== 'string' || topic.length === 0) {
    throw new Error(`envelope of kind "${kind}" has no topic; every envelope carries its contract topic`);
  }
  if (!Number.isFinite(at)) {
    throw new Error(`envelope on "${topic}" has no instant; time enters as an argument, never from a clock in here`);
  }
  if (typeof schoolId !== 'string' || schoolId.length === 0) {
    throw new Error(`envelope on "${topic}" has no schoolId`);
  }
  if (isTelemetry(kind) && !QUALITIES.has(quality)) {
    throw new Error(
      `telemetry envelope on "${topic}" states no quality. Every reading is either `
      + `"${QUALITY.MEASURED}" or "${QUALITY.SIMULATED}", and a reader is entitled to know which.`,
    );
  }
  if (!isTelemetry(kind) && quality !== undefined) {
    throw new Error(`envelope of kind "${kind}" carries a quality; only telemetry does`);
  }

  return Object.freeze({
    kind,
    topic,
    at,
    schoolId,
    body: Object.freeze({ ...body }),
    ...(quality === undefined ? {} : { quality }),
    ...(source === undefined ? {} : { source }),
    ...(emittedAtMs === undefined ? {} : { emittedAtMs }),
  });
}

/**
 * Whether a value is an envelope this contract would accept.
 *
 * Used by the API to refuse a payload at the edge and by the store to refuse one that
 * arrived over a stream, so a malformed event is dropped and counted rather than rendered.
 *
 * @param {unknown} value the candidate
 * @returns {boolean} true when it is well formed
 */
export function isEnvelope(value) {
  if (!value || typeof value !== 'object') return false;
  const e = /** @type {Envelope} */ (value);
  if (!KINDS.has(e.kind)) return false;
  if (typeof e.topic !== 'string' || e.topic.length === 0) return false;
  if (!Number.isFinite(e.at)) return false;
  if (typeof e.schoolId !== 'string' || e.schoolId.length === 0) return false;
  if (isTelemetry(e.kind) && !QUALITIES.has(/** @type {string} */(e.quality))) return false;
  return true;
}

/**
 * @typedef {object} Command
 * @property {string} name   what to do
 * @property {object} [args] its arguments
 * @property {string} actor  who asked, as a ROLE and never a person's name
 * @property {number} at     when, in epoch milliseconds
 */

/**
 * The commands a view may send through a transport.
 *
 * **CLOSED, AND THE SAME IN BOTH MODES.** A command that exists in only one mode is refused
 * with a sentence naming why rather than being hidden, because a control that disappears
 * between modes contradicts the claim that the two are one system.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const COMMAND = Object.freeze({
  /** Acknowledge an alarm. It records who and when; it does not clear it. */
  ACKNOWLEDGE: 'acknowledge',
  /** Raise a work order against a condition, or as planned work with no alarm behind it. */
  RAISE_WORK_ORDER: 'raiseWorkOrder',
  /** Move a work order along its own lifecycle. */
  ADVANCE_WORK_ORDER: 'advanceWorkOrder',
  /** Give a work order to a caretaker. Refused unless trade, coverage and shift all hold. */
  ASSIGN_WORK_ORDER: 'assignWorkOrder',
  /** Move a planned maintenance visit to another date. */
  MOVE_VISIT: 'moveVisit',
  /** Arm a control-board scenario at a device. */
  FIRE_SCENARIO: 'fireScenario',
  /** Remove a scenario's deviation. The alarm still clears only through the rule engine. */
  RESOLVE_SCENARIO: 'resolveScenario',
  /** Stop a device publishing, so staleness is reached by counting missed reports. */
  SILENCE_DEVICE: 'silenceDevice',
  /** Resume a silenced device. */
  RESUME_DEVICE: 'resumeDevice',
  /** Advance the demonstration clock by one report. Refused in LIVE. */
  STEP: 'step',
  /** Onboard a validated school package. */
  ONBOARD: 'onboard',
  /** Fit a device of a type the room does not yet hold. */
  ADD_DEVICE: 'addDevice',
  /** Change a device's label or settings. Its type and room are its identity. */
  EDIT_DEVICE: 'editDevice',
  /** Take a device out. Its alarm clears through the rule engine on the next report. */
  REMOVE_DEVICE: 'removeDevice',
});

/** @type {ReadonlySet<string>} */
const COMMANDS = Object.freeze(new Set(Object.values(COMMAND)));

/**
 * Builds a command, refusing an unknown name or a missing actor.
 *
 * @param {Command} spec the command
 * @returns {Readonly<Command>} the frozen command
 * @throws {Error} on an unknown name or a missing actor
 */
export function command(spec) {
  const { name, args = {}, actor, at } = spec;
  if (!COMMANDS.has(name)) {
    throw new Error(`unknown command "${name}" — the commands are ${[...COMMANDS].join(', ')}`);
  }
  if (typeof actor !== 'string' || actor.length === 0) {
    throw new Error(`command "${name}" has no actor; an actor is a ROLE and is always recorded`);
  }
  if (!Number.isFinite(at)) {
    throw new Error(`command "${name}" has no instant`);
  }
  return Object.freeze({ name, args: Object.freeze({ ...args }), actor, at });
}
