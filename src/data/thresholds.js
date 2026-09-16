/**
 * thresholds.js — what counts as normal, and on whose authority.
 *
 * EVERY THRESHOLD CARRIES A `basis`. That field is not documentation, it is the answer
 * to the question somebody in the room will ask: *"where does 25 come from?"* A figure
 * nobody can source is a figure that gets challenged, and one challenged figure puts
 * every other number on the screen in doubt.
 *
 * Three kinds of basis appear here, and they are labelled differently on purpose:
 *
 *   STATUTE    Singapore law. Ammonia is the one that matters to the demo.
 *   STANDARD   A published standard or code of practice. Cited with its number.
 *   OPERATIONAL A rule we chose. Stated as ours, with the reasoning, so nobody
 *              mistakes it for something it is not.
 *
 * Bands, not bare limits. Clearing requires the value to return past a band INSIDE the
 * warning level rather than merely to cross back over it — otherwise a value hovering
 * at its limit produces forty identical alarms and the log becomes unreadable.
 *
 * @module data/thresholds
 */

import { sensorTypeById } from './taxonomy.js';

/**
 * @typedef {object} Thresholds
 * @property {number} warn    the warning level
 * @property {number} alarm   the alarm level
 * @property {number} clear   the value that must be crossed back past to clear
 * @property {'high'|'low'} side  which direction is bad
 * @property {string} unit
 * @property {number} dp
 * @property {'statute'|'standard'|'operational'} authority
 * @property {string} basis   where the figures come from, in a sentence
 */

/**
 * Fixed thresholds, keyed `{typeId}:{metric}`.
 *
 * Types whose levels depend on the installed device — a circuit's rating, a room's
 * capacity — are computed in `thresholdsFor` instead, because a 6 A corridor way and a
 * 63 A chiller way cannot share a warning level any more than two schools can share a
 * floor plan.
 *
 * @type {Readonly<Record<string, Thresholds>>}
 */
const FIXED = Object.freeze({
  'washroom-air:nh3_ppm': Object.freeze({
    warn: 25,
    alarm: 35,
    clear: 20,
    side: 'high',
    unit: 'ppm',
    dp: 1,
    authority: 'statute',
    basis:
      'Workplace Safety and Health (General Provisions) Regulations, First Schedule: '
      + 'permissible exposure level 25 ppm long-term (TWA) and 35 ppm short-term (STEL). '
      + 'A reading above 35 ppm is a statutory exceedance, not a comfort judgement.',
  }),
  'washroom-air:voc_mgm3': Object.freeze({
    warn: 2.0,
    alarm: 3.0,
    clear: 1.5,
    side: 'high',
    unit: 'mg/m³',
    dp: 1,
    authority: 'operational',
    basis:
      'Operational rule. No statutory limit applies to mixed VOC in a washroom, so this '
      + 'band exists to corroborate the ammonia signal and trigger inspection, never to '
      + 'assert an exposure breach on its own.',
  }),
  'classroom-co2:co2_ppm': Object.freeze({
    warn: 1000,
    alarm: 1500,
    clear: 850,
    side: 'high',
    unit: 'ppm',
    dp: 0,
    authority: 'standard',
    basis:
      'SS 554 code of practice for indoor air quality in air-conditioned buildings '
      + 'treats 1,000 ppm CO₂ as the ventilation-adequacy threshold. 1,500 ppm is '
      + 'where Build Brief §5.3\'s question — is this room fit to teach in — '
      + 'answers no.',
  }),
  'temp-humidity:temp_c': Object.freeze({
    warn: 30,
    alarm: 32,
    clear: 29,
    side: 'high',
    unit: '°C',
    dp: 1,
    authority: 'operational',
    basis:
      'Operational rule for naturally-ventilated Singapore classrooms. Above 32 °C '
      + 'an AC fault or a ventilation failure is the likeliest explanation, which makes '
      + 'this a maintenance signal rather than a weather report.',
  }),
  'temp-humidity:rh_pct': Object.freeze({
    warn: 70,
    alarm: 80,
    clear: 65,
    side: 'high',
    unit: '%RH',
    dp: 1,
    authority: 'operational',
    basis:
      'Operational rule. Sustained relative humidity above 70 per cent is the mould-risk '
      + 'threshold used in tropical building maintenance; 80 per cent is where visible '
      + 'growth on porous surfaces becomes likely within a term.',
  }),
  'water-flow:flow_lpm': Object.freeze({
    warn: 2.0,
    alarm: 5.0,
    clear: 0.2,
    side: 'high',
    unit: 'L/min',
    dp: 1,
    authority: 'operational',
    basis:
      'Operational rule from Build Brief §4.2 #9. Bands taken from a normal cistern '
      + 'refill (about 2 L/min) and a failed dual-flush valve (about 5 L/min). It is the '
      + 'DURATION outside scheduled occupancy that makes this a leak rather than a flush '
      + '— see SUSTAIN_MS below.',
  }),
  'consumable-level:level_pct': Object.freeze({
    warn: 25,
    alarm: 10,
    clear: 40,
    side: 'low',
    unit: '%',
    dp: 0,
    authority: 'operational',
    basis:
      'Operational rule. 25 per cent is roughly one school day of consumption at a '
      + 'high-traffic block, which is the lead time a refill round needs to be routed '
      + 'rather than scrambled.',
  }),
  'bin-level:level_pct': Object.freeze({
    warn: 75,
    alarm: 90,
    clear: 60,
    side: 'high',
    unit: '%',
    dp: 0,
    authority: 'operational',
    basis:
      'Operational rule. 75 per cent is the fill at which a bin is worth routing into a '
      + 'collection round; 90 per cent is where overflow before the next round becomes '
      + 'likely.',
  }),
  'asset-vibration:vib_mms': Object.freeze({
    warn: 4.5,
    alarm: 7.1,
    clear: 3.5,
    side: 'high',
    unit: 'mm/s',
    dp: 2,
    authority: 'standard',
    basis:
      'ISO 10816-3 vibration severity, Group 2 medium machines (15–300 kW) on '
      + 'flexible support: Zone B/C boundary 4.5 mm/s RMS, Zone C/D boundary 7.1 mm/s '
      + 'RMS. Zone D is "vibration of sufficient severity to cause damage".',
  }),
});

/**
 * How long an abnormal value must persist before it is a condition rather than an event.
 *
 * A single high flow reading is a toilet being flushed. Fifty minutes of it is a failed
 * valve. Expressed in milliseconds of SIMULATED time, applied by the alarm engine.
 *
 * @type {Readonly<Record<string, number>>}
 */
export const SUSTAIN_MS = Object.freeze({
  'water-flow:flow_lpm': 600_000,
  // TWENTY MINUTES, AND IT USED TO BE FIVE FOR THE WRONG REASON.
  //
  // Five minutes is the SENSOR's own held-open timer — what a magnetic contact ships
  // with — and it had been written into the PLATFORM's sustain table, which answers a
  // different question: how long a condition must persist before the platform raises it.
  // At this build's ten-minute reporting interval, `sustainReports` turned 300,000 into
  // one report, so the sustain rule did not apply to this type at all and a held-open
  // door would have alarmed on its first sample.
  //
  // Twenty minutes is two reports at the demo interval, and it is the better operational
  // figure besides: five minutes is a delivery, twenty minutes is a propped door. The
  // sensor's own timer stays in `taxonomy.js`, where it belongs.
  'door-contact:held-open': 1_200_000,
  'classroom-co2:co2_ppm': 900_000,
  'washroom-air:nh3_ppm': 600_000,
});

/**
 * Fraction of expected illuminance below which a fitting is considered not lit.
 *
 * Wide enough to absorb a dirty sensor or a partly-blocked fitting, narrow enough to
 * catch a failed one. Build Brief §4.2 #1.
 */
export const LUX_FAULT_FRACTION = 0.2;

/** Fraction of expected circuit draw below which the circuit is considered dead. */
export const DRAW_DEAD_FRACTION = 0.1;

/**
 * Draw below which a room is treated as electrically quiet, in watts.
 *
 * **NOT `DRAW_DEAD_FRACTION`, WHICH ANSWERS A DIFFERENT QUESTION.** That fraction compares
 * a CIRCUIT against its own rating and exists to tell a failed driver from a lit one. This
 * figure compares a ROOM against nothing at all: is anything on in here?
 *
 * Using the fraction for both put the bar at a tenth of the room's circuit rating — 240 W
 * in an ordinary classroom — while a lit classroom's luminaires draw under a hundred. Every
 * lit and empty room in the estate therefore read as quiet, and the energy finding came back
 * empty at every hour of the day.
 *
 * Operational rule. Twenty watts is standby: a clock, a projector asleep, a socket with a
 * charger in it. Anything above it is something switched on.
 */
export const ROOM_QUIET_W = 20;

/**
 * Thresholds for a sensor type and metric.
 *
 * @param {string} typeId a sensor type id
 * @param {object} [context] installed-device context
 * @param {string} [context.metric] which metric, for multi-metric types
 * @param {number} [context.ratedW] circuit rating, for `circuit-energy`
 * @param {number} [context.capacity] room capacity, for `people-count`
 * @returns {Thresholds} the thresholds
 * @throws {Error} for an unknown type, or a type with no thresholds
 */
export function thresholdsFor(typeId, context = {}) {
  const type = sensorTypeById(typeId);

  if (type.kind === 'discrete') {
    throw new Error(
      `sensor type "${typeId}" is discrete and has states, not thresholds `
      + '— classify it with stateSeverity()',
    );
  }

  const metric = context.metric ?? defaultMetricFor(typeId);
  const key = `${typeId}:${metric}`;

  // Device-dependent types. A 6 A corridor way and a 63 A chiller way cannot share a
  // warning level, and pretending they can is the difference between a plausible demo
  // and a misleading one.
  if (typeId === 'circuit-energy') {
    const ratedW = requireNumber(context.ratedW, 'ratedW', typeId);
    return Object.freeze({
      warn: round(ratedW * 0.85, 0),
      alarm: round(ratedW * 1.0, 0),
      clear: round(ratedW * 0.75, 0),
      side: 'high',
      unit: type.unit,
      dp: type.dp,
      authority: 'operational',
      basis:
        `Operational rule, derived from this circuit's own rating of ${ratedW} W. `
        + 'Warning at 85 per cent of rating, alarm at rating. A global multiplier across '
        + 'circuits would have been a third of the code and indefensible in the room.',
    });
  }

  if (typeId === 'people-count') {
    const capacity = requireNumber(context.capacity, 'capacity', typeId);
    return Object.freeze({
      warn: Math.ceil(capacity * 1.0),
      alarm: Math.ceil(capacity * 1.15),
      clear: Math.floor(capacity * 0.9),
      side: 'high',
      unit: type.unit,
      dp: type.dp,
      authority: 'operational',
      basis:
        `Operational rule, derived from this room's stated capacity of ${capacity}. `
        + 'Occupancy is compared against the timetable rather than policed; the alarm '
        + 'level exists to catch a room being used for something it was not booked for.',
    });
  }

  if (typeId === 'light-presence') {
    throw new Error(
      'light-presence is not classified by a single threshold — a burnt lamp is three '
      + 'signals agreeing. Use classifyLighting().',
    );
  }

  const fixed = FIXED[key];
  if (!fixed) {
    throw new Error(
      `no thresholds for "${key}" — known metrics for "${typeId}": `
      + `${metricsFor(typeId).join(', ')}`,
    );
  }
  return fixed;
}

/**
 * The metrics a sensor type reports.
 * @param {string} typeId the type
 * @returns {string[]} its metric names
 */
export function metricsFor(typeId) {
  sensorTypeById(typeId);
  if (typeId === 'circuit-energy') return ['watts'];
  if (typeId === 'people-count') return ['headcount'];
  if (typeId === 'light-presence') return ['lux', 'watts', 'expected_lux'];
  const prefix = `${typeId}:`;
  return Object.keys(FIXED)
    .filter((k) => k.startsWith(prefix))
    .map((k) => k.slice(prefix.length));
}

/**
 * The metric assumed when a caller does not name one.
 * @param {string} typeId the type
 * @returns {string} the metric
 */
function defaultMetricFor(typeId) {
  const m = metricsFor(typeId);
  if (m.length === 0) throw new Error(`sensor type "${typeId}" reports no metrics`);
  return m[0];
}

/**
 * Classifies a reading against its thresholds.
 *
 * @param {number} value the reading
 * @param {Thresholds} t its thresholds
 * @returns {'NORMAL'|'WARNING'|'CRITICAL'} the severity
 */
export function classify(value, t) {
  if (t.side === 'high') {
    if (value >= t.alarm) return 'CRITICAL';
    if (value >= t.warn) return 'WARNING';
    return 'NORMAL';
  }
  if (value <= t.alarm) return 'CRITICAL';
  if (value <= t.warn) return 'WARNING';
  return 'NORMAL';
}

/**
 * Whether a value has returned far enough to clear an active condition.
 *
 * Deliberately not `!classify(...)`. Clearing on the threshold itself is what produces
 * a log of forty identical alarms from one flickering value.
 *
 * @param {number} value the reading
 * @param {Thresholds} t its thresholds
 * @returns {boolean} true if the condition may clear
 */
export function hasCleared(value, t) {
  return t.side === 'high' ? value <= t.clear : value >= t.clear;
}

/**
 * The lighting fault rule: three signals, and all three have to agree.
 *
 * A burnt lamp is not one reading being low. Each signal alone has an innocent
 * explanation — someone flipped a switch, the sensor is dirty, it is daytime — and
 * alerting on any one of them trains the caretaker to ignore the system, which is worse
 * than not having it.
 *
 *   scheduled OFF                      -> NORMAL. Darkness at night is correct.
 *   scheduled ON, lit                  -> NORMAL.
 *   scheduled ON, dark, no draw        -> LAMP_FAULT. An LED tube fails open: it stops
 *                                         drawing and stops lighting together. Pack a tube.
 *   scheduled ON, dark, drawing        -> LUMINAIRE_FAULT. Power is being consumed and
 *                                         no light is produced — a driver, or an
 *                                         obstructed sensor. Pack a driver, and look.
 *
 * The last two are separated because the parts a technician loads into the van differ,
 * and the whole morning-dispatch argument rests on the manifest being right.
 *
 * @param {object} reading the lighting point
 * @param {boolean} reading.scheduledOn whether the circuit should be energised
 * @param {number} reading.expectedLux the scheduled illuminance
 * @param {number} reading.lux measured illuminance
 * @param {number} reading.watts measured circuit draw
 * @param {number} reading.expectedWatts the circuit's normal draw when lit
 * @returns {'NORMAL'|'LAMP_FAULT'|'LUMINAIRE_FAULT'} the classification
 */
export function classifyLighting({
  scheduledOn, expectedLux, lux, watts, expectedWatts,
}) {
  if (!scheduledOn) return 'NORMAL';
  if (lux >= expectedLux * LUX_FAULT_FRACTION) return 'NORMAL';
  return watts <= expectedWatts * DRAW_DEAD_FRACTION ? 'LAMP_FAULT' : 'LUMINAIRE_FAULT';
}

/**
 * The severity of a discrete state.
 *
 * @param {string} typeId a discrete sensor type
 * @param {string} state one of its declared states
 * @returns {'NORMAL'|'WARNING'|'CRITICAL'} the severity
 * @throws {Error} if the state is not declared for the type
 */
export function stateSeverity(typeId, state) {
  const type = sensorTypeById(typeId);
  if (type.kind !== 'discrete') throw new Error(`sensor type "${typeId}" is not discrete`);
  if (!type.states.includes(state)) {
    throw new Error(`state "${state}" is not declared for "${typeId}"`);
  }
  if (typeId === 'door-contact') {
    if (state === 'held-open') return 'CRITICAL';
    if (state === 'open') return 'WARNING';
    return 'NORMAL';
  }
  if (typeId === 'cubicle-occupancy') {
    return state === 'out-of-service' ? 'WARNING' : 'NORMAL';
  }
  return 'NORMAL';
}

/**
 * Validation: every non-discrete type has thresholds for every metric it reports, every
 * basis is non-empty, and every clear band sits strictly inside its alarm level.
 *
 * Runs at module construction. A threshold whose clear band sits OUTSIDE its alarm level
 * cannot ever clear, which produces an alarm that stays on screen for the rest of the
 * demo and cannot be explained away.
 */
{
  for (const [key, t] of Object.entries(FIXED)) {
    if (!t.basis || t.basis.trim() === '') {
      throw new Error(`threshold "${key}" has no basis`);
    }
    if (!['statute', 'standard', 'operational'].includes(t.authority)) {
      throw new Error(`threshold "${key}" has no authority classification`);
    }
    const inside = t.side === 'high'
      ? t.clear < t.warn && t.warn < t.alarm
      : t.clear > t.warn && t.warn > t.alarm;
    if (!inside) {
      throw new Error(
        `threshold "${key}" has a clear band outside its alarm level — `
        + 'a condition that can never clear',
      );
    }
  }
}

/**
 * A required numeric context value.
 * @param {unknown} v the value
 * @param {string} name its name
 * @param {string} typeId the type needing it
 * @returns {number} the value
 */
function requireNumber(v, name, typeId) {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) {
    throw new Error(`sensor type "${typeId}" needs a positive "${name}" in context`);
  }
  return v;
}

/**
 * Rounds to a fixed number of decimal places.
 * @param {number} v the value
 * @param {number} dp decimal places
 * @returns {number} the rounded value
 */
function round(v, dp) {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
}
