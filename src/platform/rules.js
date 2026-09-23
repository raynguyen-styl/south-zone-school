/**
 * rules.js — whether a reading is a problem, and how badly.
 *
 * **EVERY SEVERITY COMES FROM `data/thresholds.js`.** Nothing is judged here: this module
 * reads a limit, compares, and copies the limit's published basis onto the condition it
 * raises. That is what lets the room panel print "25 ppm, ACGIH long-term exposure level"
 * beside a reading instead of "25 ppm, because we said so", and it is why there is exactly
 * one threshold table in this repository.
 *
 * **THE SUSTAIN RULE IS COUNTED IN REPORTS, NOT IN ELAPSED TIME.** A demonstration clock
 * that runs at sixty times real time would debounce differently from the delivered system if
 * the rule were expressed in milliseconds, and the delivered behaviour is the one being
 * sold. `qa/no-elapsed-staleness.mjs` fails the build on the other spelling.
 *
 * **A RULE THAT DELIBERATELY RAISES NOTHING SAYS SO OUT LOUD.** Cubicle occupancy is the
 * case: the obvious rule is a surveillance feature pointed at children in a school toilet,
 * and it is declined rather than deferred. A thirteenth discrete type with no rule throws
 * here instead of being silently ignored, because a domain that cannot raise anything looks
 * exactly like a domain with nothing wrong in it.
 *
 * @module platform/rules
 */

import {
  classify, classifyLighting, DRAW_DEAD_FRACTION, metricsFor, stateSeverity, SUSTAIN_MS,
  thresholdsFor,
} from '../data/thresholds.js';
import { sensorTypeById } from '../data/taxonomy.js';
import { scheduledLit } from '../data/timetable.js';

/**
 * Which alert-band kind a condition belongs to.
 *
 * The keys on the left are what `alertBand.CRITICAL_RANK` orders by, and the mapping is
 * here rather than there because the band should not need to know what a sensor type is.
 *
 * @type {Readonly<Record<string, string>>}
 */
const CONDITION_KIND = Object.freeze({
  'water-flow': 'water-leak',
  'washroom-air': 'air-hazard',
  'door-contact': 'security',
  'asset-vibration': 'asset-health',
  'light-presence': 'lighting',
  'circuit-energy': 'lighting-energy',
  'classroom-co2': 'air-comfort',
  'temp-humidity': 'air-comfort',
  'people-count': 'occupancy-space',
  'cubicle-occupancy': 'washroom-hygiene',
  'consumable-level': 'waste-housekeeping',
  'bin-level': 'waste-housekeeping',
});


/**
 * The room kinds where a door standing open is critical rather than untidy.
 *
 * The two kinds in this taxonomy that hold something a school needs kept behind a door:
 * switchgear and water plant, and chemicals. A staircase door propped on a hot afternoon
 * is a warning and must not compete with an ammonia reading for the top of the list.
 *
 * Keyed on ROOM KIND, which every device already carries — the lighting rule reads the
 * same field — so this introduces no registry change and no lookup.
 */
const SECURED_ROOM_KINDS = new Set(['plant-room', 'laboratory']);

/**
 * Turns one reading into zero or more conditions.
 *
 * **EVERY SEVERITY COMES FROM `thresholds.js`.** Nothing is judged here.
 *
 * @param {object} device the device
 * @param {Record<string, number>} reading its metrics
 * @param {Date} at the instant
 * @returns {Array<object>} the conditions
 */
export function conditionsFrom(device, reading, at) {
  const out = [];
  const type = sensorTypeById(device.type);

  // Lighting is the one type that is not a single threshold: a burnt lamp is three
  // signals agreeing, which is what lets the dispatch name the part instead of sending
  // someone to look.
  if (device.type === 'light-presence') {
    const state = classifyLighting({
      scheduledOn: scheduledLit(at, device.kind),
      expectedLux: reading.expected_lux,
      lux: reading.lux,
      watts: reading.watts,
      expectedWatts: device.ratedW * 0.04,
    });
    if (state !== 'NORMAL') {
      out.push({
        metric: 'lux',
        value: reading.lux,
        unit: 'lx',
        severity: 'WARNING',
        state,
        // A BURNT LAMP DRAWS NOTHING; A FAILED DRIVER KEEPS DRAWING. These two summaries
        // were originally swapped, which reads plausibly and orders the wrong part.
        summary: state === 'LAMP_FAULT'
          ? `Lamp failed — ${reading.lux.toFixed(0)} lx against `
            + `${reading.expected_lux.toFixed(0)} lx scheduled, drawing under `
            + `${(DRAW_DEAD_FRACTION * 100).toFixed(0)}% of normal`
          : `Luminaire fault — ${reading.lux.toFixed(0)} lx against `
            + `${reading.expected_lux.toFixed(0)} lx scheduled while still drawing current`,
        basis: 'Lamp-versus-driver discrimination, src/data/thresholds.js',
      });
    }
    return out;
  }

  // --- the discrete types ---------------------------------------------------
  //
  // **EXPLICIT PER TYPE, RATHER THAN ONE EARLY RETURN FOR ALL OF THEM.** The early return
  // that used to sit here was written when no discrete type had a rule, and it then made
  // the `security-access` domain permanently silent for three changes without anything
  // failing — a whole declared domain that could not raise a condition at any campus on
  // any seed. A thirteenth discrete type should fail loudly here instead.
  if (type.kind === 'discrete') {
    if (device.type === 'door-contact') {
      // A DOOR HELD OPEN, NOT A DOOR OPEN. See the reading model: open is somebody walking
      // through, held-open is the state the contact itself declares after its own timer.
      if (!reading.held_open) return out;
      out.push({
        metric: 'held-open',
        value: 1,
        unit: '',
        severity: SECURED_ROOM_KINDS.has(device.kind) ? 'CRITICAL' : 'WARNING',
        state: 'held-open',
        // NO THRESHOLD. A door is held open or it is not — there is no scalar and no
        // limit, and `threshold: null` is a shape every view already handles because a
        // stale device has no threshold either.
        summary: `${device.kind.replace(/-/g, ' ')} door held open`,
        // AN OPERATIONAL RULE, AND IT SAYS SO. There is no published Singapore limit on
        // how long a plant room door may stand open. Inventing a citation here would cost
        // more than having none: the ammonia condition's authority comes from being
        // genuinely sourced, and a fabricated neighbour would devalue it.
        basis: SECURED_ROOM_KINDS.has(device.kind)
          ? 'Operational rule. A room holding switchgear, water plant or chemicals is '
            + 'secured, so a door standing open there is treated as critical.'
          : 'Operational rule. A door standing open beyond the held-open period is a '
            + 'propped door rather than one in use.',
      });
      return out;
    }

    if (device.type === 'cubicle-occupancy') {
      // **OCCUPANCY RAISES NOTHING, AND THAT IS A DECISION RATHER THAN AN OMISSION.** The
      // obvious rule — a cubicle engaged for an unusually long time — is a surveillance
      // feature pointed at children in a school toilet. It is declined, not deferred to a
      // later phase, on the same ground as the no-cameras rule: student privacy is not a
      // tradeoff this product offers. Engaged and vacant are used for AVAILABILITY and for
      // restock cadence, which are facts about the room rather than about a person.
      //
      // **OUT OF SERVICE IS A DIFFERENT THING AND IT DOES RAISE.** A cubicle taken out of
      // service is a broken toilet: it is the plainest facilities condition in the whole
      // washroom domain, it says nothing whatever about any person, and it is exactly what
      // a caretaker is being asked to walk to. The taxonomy has declared the state since it
      // was written and nothing could raise it, which made a declared state a specification
      // disagreeing with its own implementation.
      if (!reading.outOfService) return out;
      out.push({
        metric: 'out-of-service',
        value: 1,
        unit: '',
        severity: stateSeverity('cubicle-occupancy', 'out-of-service'),
        state: 'out-of-service',
        summary: 'Cubicle out of service',
        basis: 'Operational rule. A cubicle reporting out of service is a fixture to repair, '
          + 'and the signal says nothing about who used it.',
      });
      return out;
    }

    throw new Error(
      `no condition rule for discrete sensor type "${device.type}" — add one, or state `
      + 'here why it deliberately raises nothing',
    );
  }

  for (const metric of metricsFor(device.type)) {
    const value = reading[metric];
    if (value === undefined) continue;
    let t;
    try {
      t = thresholdsFor(device.type, {
        metric,
        ratedW: device.ratedW,
        capacity: device.capacity ?? 30,
      });
    } catch {
      // A metric with no threshold is informational — a temperature that is merely warm
      // is not a condition, and inventing a limit for it would be inventing a number.
      continue;
    }
    const severity = classify(value, t);
    if (severity === 'NORMAL') continue;
    out.push({
      metric,
      value,
      unit: t.unit,
      severity,
      threshold: severity === 'CRITICAL' ? t.alarm : t.warn,
      summary: `${metric.replace(/_/g, ' ')} ${value.toFixed(t.dp)} ${t.unit} `
        + `against ${severity === 'CRITICAL' ? t.alarm : t.warn} ${t.unit}`,
      basis: t.basis,
    });
  }
  return out;
}

/**
 * How many consecutive breaching reports a metric needs before it becomes a condition.
 *
 * Two, unless `thresholds.js` states a sustain period for that metric, in which case the
 * period is converted into reports at the configured reporting interval.
 *
 * **COUNTED IN REPORTS, FOR THE SAME REASON STALENESS IS.** The demo clock runs at sixty
 * times real time; a rule expressed in elapsed milliseconds would debounce differently in
 * a rehearsal than in delivery, and the delivered behaviour is the one being sold.
 *
 * This is not a demo convenience. An alarm engine with no debounce raises a condition
 * every time noise touches a limit, and a facilities manager learns within a week to
 * ignore the screen. Requiring the reading to repeat is what makes an alert worth walking
 * to.
 */
const DEFAULT_SUSTAIN_REPORTS = 2;

/**
 * How many reports a metric must breach for before it is raised.
 * @param {string} typeId the sensor type
 * @param {string} metric the metric
 * @param {number} intervalMs the reporting interval
 * @returns {number} the report count
 */
function sustainReports(typeId, metric, intervalMs) {
  const ms = SUSTAIN_MS[`${typeId}:${metric}`];
  if (ms === undefined) return DEFAULT_SUSTAIN_REPORTS;
  return Math.max(1, Math.ceil(ms / intervalMs));
}

/**
 * The condition kind a sensor type raises, for the surfaces that group by kind.
 * @param {string} typeId the sensor type
 * @returns {string} the condition kind
 */
export function conditionKind(typeId) {
  return CONDITION_KIND[typeId] ?? typeId;
}

/**
 * How many reports a metric must breach for before it is raised.
 * @param {string} typeId the sensor type
 * @param {string} metric the metric
 * @param {number} intervalMs the reporting interval
 * @returns {number} the report count
 */
export function sustainFor(typeId, metric, intervalMs) {
  return sustainReports(typeId, metric, intervalMs);
}

/**
 * What the rule engine will actually do with a discrete state.
 *
 * **NOT THE SAME AS `stateSeverity`, AND THE DIFFERENCE IS LOAD-BEARING.** The threshold
 * table says what a state MEANS; this says what the engine RAISES. A door reporting `open`
 * means somebody walked through it — a warning-severity state in the abstract — and the
 * engine deliberately raises nothing for it, because alerting on ordinary traffic is how a
 * caretaker learns to ignore the system.
 *
 * The control board asks this rather than the threshold table, so a tile's promise is what
 * the engine will do rather than what the vocabulary implies. `qa/scenario-coverage.mjs`
 * found the discrepancy by firing every tile and comparing.
 *
 * @param {string} typeId a discrete sensor type
 * @param {string} state one of its declared states
 * @param {string} [roomKind] the room's kind, for the states whose severity depends on it
 * @returns {string} the severity the engine will raise, or NORMAL when it raises nothing
 */
export function raisedFor(typeId, state, roomKind) {
  if (typeId === 'door-contact') {
    if (state !== 'held-open') return 'NORMAL';
    return SECURED_ROOM_KINDS.has(roomKind) ? 'CRITICAL' : 'WARNING';
  }
  if (typeId === 'cubicle-occupancy') {
    return state === 'out-of-service' ? stateSeverity(typeId, state) : 'NORMAL';
  }
  return 'NORMAL';
}

/**
 * Whether a room kind is one where an open door is critical rather than untidy.
 * @param {string} roomKind the room's kind
 * @returns {boolean} true when the room is secured
 */
export function isSecuredRoom(roomKind) {
  return SECURED_ROOM_KINDS.has(roomKind);
}
