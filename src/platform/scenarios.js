/**
 * scenarios.js — every condition the platform can raise, derived rather than written down.
 *
 * **THE PROTOTYPE THIS REPLACES HAD FOUR HARD-WIRED FAULTS.** A presenter could show those
 * four and nothing else. The brief specifies 8 domains and 12 sensor types; the
 * demonstration exercised four of them, and there was no way to show a bin filling, a pump
 * about to fail, a classroom unfit to teach in or a door held open, because nobody had
 * written a script for them. Worse: a scripted demonstration cannot answer the only question
 * the room actually has — *what happens when my school does something you did not rehearse*.
 *
 * **SO THE CATALOGUE IS DERIVED FROM THE TAXONOMY AND THE THRESHOLD TABLE.** Add a
 * thirteenth sensor type and its scenarios appear here without anybody editing this file.
 * Move a threshold and the tile's promise moves with it. Two build gates make "all
 * possibilities" checkable rather than claimed: one fails if any type, any domain or any
 * declared discrete state is unreachable from the board, and the other boots the platform
 * headlessly and fails unless every tile produces exactly the severity it promises.
 *
 * **A TILE STATES WHAT IT WILL DO BEFORE IT IS PRESSED.** The threshold it will cross, the
 * published basis of that threshold, the severity it expects and how many reports it will
 * take. A presenter should be able to read a tile aloud and then have the screen agree with
 * them, which is a much stronger demonstration than a surprise.
 *
 * @module platform/scenarios
 */

import { DOMAINS, SENSOR_TYPES, sensorTypeById } from '../data/taxonomy.js';
import {
  metricsFor, stateSeverity, SUSTAIN_MS, thresholdsFor,
} from '../data/thresholds.js';

/** What a scenario is trying to demonstrate. */
export const INTENT = Object.freeze({
  /** Push a reading across a limit. */
  BREACH: 'breach',
  /** Put a discrete device into one of its declared states. */
  STATE: 'state',
  /** Stop a device reporting, so staleness is reached by counting missed reports. */
  SILENCE: 'silence',
  /** Put everything back. */
  RESTORE: 'restore',
});

/**
 * How far past a limit a breach scenario pushes.
 *
 * **A MARGIN, NOT A MULTIPLE.** Twenty per cent past a 25 ppm ammonia limit is 30 ppm, which
 * is a real reading a real washroom produces. A multiple would have produced 250 ppm — a
 * figure that would get the demonstration laughed at by anybody who knows the gas.
 */
const PAST_LIMIT = 0.2;

/**
 * Builds the value a breach scenario sets.
 *
 * @param {object} t the thresholds
 * @param {string} severity which level to reach
 * @returns {number} the value
 */
function valueFor(t, severity) {
  const limit = severity === 'CRITICAL' ? t.alarm : t.warn;
  const span = Math.abs(t.alarm - t.clear) || Math.abs(limit) * PAST_LIMIT || 1;
  return t.side === 'high' ? limit + span * PAST_LIMIT : limit - span * PAST_LIMIT;
}

/**
 * How many reports a scenario takes to become a condition.
 * @param {string} typeId the sensor type
 * @param {string} metric the metric
 * @param {number} intervalMs the reporting interval
 * @returns {number} the report count
 */
function reportsToRaise(typeId, metric, intervalMs) {
  const ms = SUSTAIN_MS[`${typeId}:${metric}`];
  return ms === undefined ? 2 : Math.max(1, Math.ceil(ms / intervalMs));
}

/**
 * A count with its noun, pluralised.
 *
 * On a tile a presenter reads aloud, "1 reports" is the kind of thing a room notices and
 * quietly downgrades everything else by.
 *
 * @param {number} n the count
 * @param {string} noun the singular noun
 * @returns {string} the phrase
 */
function plural(n, noun) {
  return `${n} ${noun}${n === 1 ? '' : 's'}`;
}

/**
 * Every scenario the board can fire.
 *
 * Deterministic in `(intervalMs)` and nothing else, so the catalogue a gate checks is the
 * catalogue a presenter sees.
 *
 * @param {number} intervalMs the reporting interval
 * @returns {ReadonlyArray<object>} the scenarios
 */
export function catalogue(intervalMs = 600_000) {
  const out = [];

  for (const type of SENSOR_TYPES) {
    // --- discrete types: every declared state, including the harmless ones ------
    //
    // The harmless ones matter. A board that can only produce faults teaches the room that
    // the platform is a fault generator; being able to put a door back to `closed` on
    // demand is what shows that the state is being read rather than asserted.
    if (type.kind === 'discrete') {
      for (const state of type.states) {
        out.push(Object.freeze({
          id: `${type.id}:${state}`,
          intent: INTENT.STATE,
          typeId: type.id,
          domain: type.domain,
          label: `${type.label} → ${state.replace(/-/g, ' ')}`,
          promise: `Sets this device to "${state}".`,
          expects: stateSeverity(type.id, state),
          reports: 1,
          deviation: deviationForState(type.id, state),
          basis: 'The state is declared by the sensor type in the taxonomy, and its '
            + 'severity by the threshold table.',
        }));
      }
      continue;
    }

    // --- lighting: three signals agreeing, not one crossing a line ---------------
    if (type.id === 'light-presence') {
      out.push(Object.freeze({
        id: 'light-presence:lamp',
        intent: INTENT.BREACH,
        typeId: type.id,
        domain: type.domain,
        label: 'Lamp failed — dark, drawing nothing',
        promise: 'Drops illuminance to a tenth of its scheduled level with the circuit '
          + 'drawing nothing. An LED tube fails open: it stops lighting and stops drawing '
          + 'together, so the van needs a tube.',
        expects: 'WARNING',
        reports: 2,
        deviation: { luxFraction: 0.1, wattsFraction: 0.02 },
        basis: 'Lamp-versus-driver discrimination, src/data/thresholds.js.',
      }));
      out.push(Object.freeze({
        id: 'light-presence:luminaire',
        intent: INTENT.BREACH,
        typeId: type.id,
        domain: type.domain,
        label: 'Luminaire fault — dark, still drawing',
        promise: 'Drops illuminance while the circuit keeps drawing current. Power in, no '
          + 'light out: a driver or an obstructed sensor, so the van needs a driver and '
          + 'somebody has to look.',
        expects: 'WARNING',
        reports: 2,
        deviation: { luxFraction: 0.1, wattsFraction: 1 },
        basis: 'Lamp-versus-driver discrimination, src/data/thresholds.js.',
      }));
      continue;
    }

    // --- continuous types: each metric, at each level it can reach ---------------
    for (const metric of metricsFor(type.id)) {
      let t;
      try {
        t = thresholdsFor(type.id, {
          metric,
          // The board fires at whatever device the presenter has chosen, so the
          // device-dependent thresholds are resolved again at fire time against that
          // device's own rating and capacity. These are only for the tile's promise.
          ratedW: 2400,
          capacity: 30,
        });
      } catch {
        // A metric with no threshold is informational — a temperature that is merely warm
        // is not a condition, and inventing a limit for it would be inventing a number.
        continue;
      }
      for (const severity of ['WARNING', 'CRITICAL']) {
        out.push(Object.freeze({
          id: `${type.id}:${metric}:${severity.toLowerCase()}`,
          intent: INTENT.BREACH,
          typeId: type.id,
          domain: type.domain,
          metric,
          label: `${type.label} — ${metric.replace(/_/g, ' ')} ${severity.toLowerCase()}`,
          promise: `Holds ${metric.replace(/_/g, ' ')} past `
            + `${severity === 'CRITICAL' ? t.alarm : t.warn} ${t.unit} until it has `
            + `repeated ${plural(reportsToRaise(type.id, metric, intervalMs), 'report')}.`,
          expects: severity,
          reports: reportsToRaise(type.id, metric, intervalMs),
          deviation: { [metric]: valueFor(t, severity) },
          // THE PUBLISHED BASIS TRAVELS WITH THE TILE. A presenter who is asked "where does
          // 25 ppm come from" should be reading the answer off the button they just pressed.
          basis: t.basis,
          authority: t.authority,
          unit: t.unit,
          limit: severity === 'CRITICAL' ? t.alarm : t.warn,
        }));
      }
    }
  }

  // --- absence, which is not a reading ----------------------------------------
  //
  // Definition of Done criterion 3 has to be demonstrable on demand, and it is the one
  // scenario a buyer is most likely to ask for unprompted: *what happens when one of your
  // sensors dies*.
  out.push(Object.freeze({
    id: 'absence:silence',
    intent: INTENT.SILENCE,
    typeId: null,
    domain: null,
    label: 'Stop this device reporting',
    promise: 'The device publishes nothing at all — not a zero, not its last value. After '
      + 'its type’s tolerance in missed reports it raises a no-report condition and the '
      + 'room states that the platform is blind there.',
    expects: 'CRITICAL',
    reports: 3,
    deviation: { silenced: true },
    basis: 'Definition of Done criterion 3. Staleness is counted in missed reports, never '
      + 'in elapsed time, so it holds at any clock speed.',
  }));
  out.push(Object.freeze({
    id: 'absence:restore',
    intent: INTENT.RESTORE,
    typeId: null,
    domain: null,
    label: 'Put this device back',
    promise: 'Removes whatever the board armed and lets the device report normally. The '
      + 'alarm clears when the rule engine stops reporting the condition, not because this '
      + 'was pressed.',
    expects: 'NORMAL',
    reports: 1,
    deviation: null,
    basis: 'An alarm clears through the rule engine and through nothing else.',
  }));

  return Object.freeze(out);
}

/**
 * The deviation that puts a discrete device into a declared state.
 *
 * **EXPLICIT PER TYPE, WITH A THROW AT THE END.** A thirteenth discrete type would
 * otherwise get a silently empty deviation, the tile would do nothing when pressed, and the
 * failure would be discovered by a presenter in front of a room.
 *
 * @param {string} typeId the sensor type
 * @param {string} state the declared state
 * @returns {object} the deviation
 */
function deviationForState(typeId, state) {
  if (typeId === 'door-contact') {
    if (state === 'held-open') return { held_open: 1, open: 1 };
    if (state === 'open') return { open: 1, held_open: 0 };
    return { open: 0, held_open: 0 };
  }
  if (typeId === 'cubicle-occupancy') {
    if (state === 'engaged') return { occupied: 1 };
    if (state === 'out-of-service') return { occupied: 1, engaged: 0, outOfService: 1 };
    return { occupied: 0 };
  }
  throw new Error(
    `no board deviation for discrete sensor type "${typeId}" — add one, or the board will `
    + 'carry a tile that does nothing when a presenter presses it.',
  );
}

/**
 * The scenarios grouped by the brief's eight domains.
 *
 * Grouped by the operational decision each domain enables rather than by sensor wiring,
 * which is how the brief groups them and how a facilities manager thinks about them.
 *
 * @param {number} intervalMs the reporting interval
 * @returns {Array<object>} one group per domain, plus the absence group
 */
export function byDomain(intervalMs = 600_000) {
  const all = catalogue(intervalMs);
  const groups = DOMAINS.map((d) => ({
    id: d.id,
    label: d.label,
    question: d.question,
    scenarios: all.filter((s) => s.domain === d.id),
  }));
  groups.push({
    id: 'absence',
    label: 'Absence & recovery',
    question: 'What happens when a sensor stops reporting?',
    scenarios: all.filter((s) => s.domain === null),
  });
  return groups;
}

/**
 * Which sensor types a scenario can be fired at.
 *
 * The absence scenarios can be fired at anything; everything else needs a device of its own
 * type. A board that offered an ammonia scenario at a door contact would be a board whose
 * tiles do not mean what they say.
 *
 * @param {object} scenario the scenario
 * @param {object} device a candidate device
 * @returns {boolean} true when it can fire there
 */
export function firesAt(scenario, device) {
  if (scenario.typeId === null) return true;
  return device.type === scenario.typeId;
}

/**
 * What the catalogue covers, for the meter on the board and for the build gate.
 *
 * @param {number} intervalMs the reporting interval
 * @returns {object} the coverage
 */
export function coverage(intervalMs = 600_000) {
  const all = catalogue(intervalMs);
  const types = new Set(all.map((s) => s.typeId).filter(Boolean));
  const domains = new Set(all.map((s) => s.domain).filter(Boolean));
  const states = new Set(
    all.filter((s) => s.intent === INTENT.STATE).map((s) => s.id),
  );
  const declaredStates = SENSOR_TYPES
    .filter((t) => t.kind === 'discrete')
    .flatMap((t) => t.states.map((s) => `${t.id}:${s}`));

  return {
    scenarios: all.length,
    types: [...types],
    missingTypes: SENSOR_TYPES
      .map((t) => t.id)
      .filter((id) => !types.has(id)),
    domains: [...domains],
    missingDomains: DOMAINS.map((d) => d.id).filter((id) => !domains.has(id)),
    states: [...states],
    missingStates: declaredStates.filter((s) => !states.has(s)),
  };
}

/**
 * One scenario by id.
 * @param {string} id the scenario
 * @param {number} intervalMs the reporting interval
 * @returns {object|null} the scenario
 */
export function scenarioById(id, intervalMs = 600_000) {
  return catalogue(intervalMs).find((s) => s.id === id) ?? null;
}

/** Re-exported so a caller resolving a type for a tile needs one import. */
export { sensorTypeById };
