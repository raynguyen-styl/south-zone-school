/**
 * engine.js — the tick loop that gives the estate a pulse.
 *
 * **THE ENGINE NEVER READS A CLOCK.** `tick(instant)` takes the instant as an argument,
 * which is what lets `?speed=60` work at all and what makes a 200-tick determinism check
 * run in milliseconds instead of a day. `qa/no-wall-clock.mjs` enforces it.
 *
 * **A SILENCED DEVICE PRODUCES NOTHING.** Not a zero, not a null, not its last value with
 * a flag beside it. The tick simply does not produce a reading for it, and
 * `missedReports` goes up. That is the whole of DoD 3 and it is three lines long, because
 * the discipline is in the shape of the code rather than in a special case: there is no
 * code path that could emit a value for a device that did not report.
 *
 * **THERE IS NO SECOND THRESHOLD TABLE.** Every severity comes from `thresholds.js`,
 * which carries the statutory and standards citations. A number invented here would be a
 * number nobody could defend in the room.
 *
 * @module sim/engine
 */

import {
  classify, classifyLighting, DRAW_DEAD_FRACTION, metricsFor, SUSTAIN_MS, thresholdsFor,
} from '../data/thresholds.js';
import { campusById } from '../data/roster.js';
import { registryFor } from '../data/registry.js';
import { sensorTypeById } from '../data/taxonomy.js';
import { hash32, streamFor } from './random.js';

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
 * How long ago a dispenser was refilled or a bin emptied, in whole days.
 *
 * **THE MODEL USED TO ASSUME A PERFECT ROUND, WHICH IS THE PRACTICE WE ARE SELLING
 * AGAINST.** Both levels were computed from the time of day alone, so at the 07:00 start of
 * every demonstration every dispenser in the zone was full and every bin was empty — a
 * world in which a fixed overnight walk reaches all 48 campuses and never misses one.
 * `waste-housekeeping` was consequently a declared domain that never raised anything, and
 * the Housekeeping screen would have opened on 48 campuses with nothing to do.
 *
 * So a device carries a service history. It is derived from the device's own topic, which
 * makes it stable for that device, independent between devices, and — because the topic
 * contains the campus id — untouched by onboarding a campus.
 *
 * **THE DISTRIBUTION IS SKEWED, AND THE SKEW IS A MODELLING CHOICE RATHER THAN A
 * CONVENIENCE.** Most were done yesterday; a few were missed; very few were missed twice. A
 * uniform draw would put a quarter of the estate past its alarm level and produce something
 * like thirty critical conditions, burying the four scripted faults the meeting is about.
 * That failure has happened twice in this repository already — the CO2 rise at full
 * occupancy and the instantaneous-versus-mean water flow — and the comments left by both say
 * the same thing.
 *
 * @param {string} topic the device's topic
 * @returns {number} whole days since it was last serviced
 */
export function daysSinceService(topic) {
  const r = hash32(`service:${topic}`) / 4294967296;
  if (r < 0.58) return 0;
  if (r < 0.84) return 1;
  if (r < 0.95) return 2;
  if (r < 0.99) return 3;
  return 4;
}

/**
 * How much of a dispenser one school day consumes, as a percentage of its capacity.
 *
 * About four school days to empty, which is what a high-traffic block's soap or paper
 * dispenser is specified for. The old figure was 70 per cent a day — a dispenser that
 * MUST be refilled nightly, which is the assumption rather than the finding.
 */
const CONSUMABLE_PER_DAY_PCT = 26;

/** How much of a bin one school day fills, as a percentage. About four days to overflow. */
const BIN_PER_DAY_PCT = 27;

/** Ambient outdoor CO2, ppm. Nothing indoors reads below it. */
const OUTDOOR_CO2_PPM = 420;

/**
 * How far CO2 rises above ambient when a space is fully occupied, by room kind.
 *
 * **THESE ARE NATURALLY VENTILATED ROOMS.** MOE classrooms are fan-cooled with louvred
 * windows, not sealed and air-conditioned, and that is the single biggest determinant of
 * where CO2 settles. Modelled at the sealed-office figure — a rise of 700 ppm — an
 * ordinary full classroom sits at 1050 ppm, every classroom in the zone crosses the
 * 1000 ppm ventilation threshold the moment school opens, and 45 of 48 campuses turn
 * amber at 08:00. That is not a demonstration of anything; it buries the three faults the
 * meeting is about under 200 conditions nobody can act on.
 *
 * So these are the figures for a ventilated tropical classroom: a full room runs in the
 * 800s, close to the threshold and below it, and a room whose louvres are shut crosses.
 * **They are a modelling assumption, not a measurement** — the threshold they are
 * compared against is the sourced number (SS 554, `thresholds.js`), and it has not moved.
 *
 * @type {Readonly<Record<string, number>>}
 */
const CO2_RISE_AT_FULL = Object.freeze({
  classroom: 480,
  laboratory: 430,
  'staff-room': 380,
  library: 240,
  hall: 200,
});

/**
 * A timetabled roster as a fraction of a room's rated capacity.
 *
 * Rated capacity is an occupant-load figure from the fire code; the timetable books fewer
 * than that. The gap between the two is the headroom that stops ordinary attendance from
 * reading as an over-occupancy condition.
 */
const NOMINAL_LOAD = 0.82;

/** School hours, local. Outside these the lighting schedule is off and rooms are empty. */
const OPEN_HOUR = 7;
const CLOSE_HOUR = 19;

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
function occupancyFactor(at, kind) {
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
function roomInUse(topic, at) {
  const h = at.getHours();
  if (h < OPEN_HOUR || h >= CLOSE_HOUR) return false;
  // The core of the timetable: the room is booked, whoever is in it.
  if (h >= 8 && h < 15) return true;
  const r = hash32(`in-use:${topic}:${h}`) / 4294967296;
  return r < (h < 8 ? 0.32 : 0.24);
}

/**
 * Produces one device's reading.
 *
 * Plausible rather than elaborate — a sparkline's worth of shape. Each value jitters
 * around a mean with `gaussian` rather than bouncing uniformly, because a uniform series
 * looks like noise and a facilities manager reads noise as a broken sensor.
 *
 * @param {object} device the device
 * @param {Date} at the instant
 * @param {object} rng the campus stream
 * @param {object} [deviation] a scenario's override for this device
 * @returns {Record<string, number>} metric to value
 */
export function readingFor(device, at, rng, deviation) {
  const lit = scheduledLit(at, device.kind);
  // **THE SCHEDULE LIGHTS THE ROOM; THE TIMETABLE FILLS IT, AND THE TWO DISAGREE.** That
  // disagreement is the entire energy argument — a circuit drawing in a room nobody is
  // in — so `lit` deliberately does not consult `roomInUse`.
  //
  // A washroom is not timetabled: people pass through it all day, and gating it would
  // report an empty washroom as a saving opportunity rather than as a quiet minute.
  const inUse = device.kind === 'washroom' || roomInUse(device.topic, at);
  const busy = inUse ? occupancyFactor(at, device.kind) : 0;

  switch (device.type) {
    case 'light-presence': {
      const expected = lit ? device.expectedLux : 0;
      // A scenario's burnt lamp is a fraction of expected lux; everything else sits near
      // it with a little drift.
      const lux = deviation?.luxFraction !== undefined
        ? expected * deviation.luxFraction
        : Math.max(0, lit ? rng.gaussian(expected, expected * 0.06) : rng.gaussian(4, 2));
      const nominalW = device.ratedW * 0.04;
      const watts = deviation?.wattsFraction !== undefined
        ? nominalW * deviation.wattsFraction
        : (lit ? Math.max(0, rng.gaussian(nominalW, nominalW * 0.05)) : 0);
      return { lux, watts, expected_lux: expected };
    }

    case 'circuit-energy': {
      const base = device.ratedW * (lit ? 0.45 : 0.08) * (1 + busy * 0.4);
      return { watts: Math.max(0, rng.gaussian(base, base * 0.08)) };
    }

    case 'people-count': {
      // **A ROOM IS TIMETABLED TO A ROSTER, NOT FILLED TO ITS RATED CAPACITY.** A class of
      // 33 sits in a room rated for 40; the rating is a fire figure, not an attendance
      // figure.
      //
      // Modelling headcount as `capacity x busy` with noise of 8 per cent OF CAPACITY put
      // about one room in ten over its rated capacity on every single report, and the
      // occupancy threshold is the rated capacity — so 142 over-capacity conditions
      // appeared across the estate at 08:00 and stayed all day. The noise has to be
      // measured in PEOPLE, because that is what it is: a few absences and a latecomer.
      // A WASHROOM IS NOT TIMETABLED. Its `capacity` counts CUBICLES, because that is
      // what `cubicle-occupancy` needs, and treating that number as a roster produced
      // "6 people against 6" as a condition — a queue reported as a fault, which is the
      // single fastest way to teach a facilities manager to stop reading the screen.
      // People pass through a washroom; the headcount is traffic, not attendance.
      if (device.kind === 'washroom') {
        return { headcount: Math.max(0, Math.round(rng.gaussian(busy * 3, 1))) };
      }

      const cap = device.capacity ?? 30;
      const roster = Math.round(cap * NOMINAL_LOAD);
      const spread = Math.max(1, roster * 0.05);
      return { headcount: Math.max(0, Math.round(rng.gaussian(roster * busy, spread))) };
    }

    case 'cubicle-occupancy':
      // Discrete. `stateSeverity` handles it; the value is the state itself.
      return { occupied: deviation?.occupied ?? (rng.chance(busy * 0.4) ? 1 : 0) };

    case 'consumable-level': {
      // Falls monotonically from the last refill — through today, and through however many
      // days ago that refill was. A monotone decline reads as a real consumable; a random
      // walk reads as a broken gauge.
      const through = Math.min(1, Math.max(0, (at.getHours() - OPEN_HOUR) / (CLOSE_HOUR - OPEN_HOUR)));
      const elapsed = daysSinceService(device.topic) + through;
      const level = 95 - elapsed * CONSUMABLE_PER_DAY_PCT;
      // NEVER EXACTLY EMPTY. A gauge reading zero is indistinguishable from a gauge that
      // has failed, and DoD 3 says the platform must not render those the same way.
      // AND NEVER OVER FULL: the noise on a freshly serviced dispenser can otherwise put
      // it above 100 per cent, which is a gauge fault rather than a level.
      return { level_pct: Math.min(100, Math.max(2, rng.gaussian(level, 3))) };
    }

    case 'washroom-air': {
      const nh3 = deviation?.nh3_ppm ?? Math.max(0, rng.gaussian(2.5 + busy * 3, 1.2));
      return { nh3_ppm: nh3, voc_mgm3: Math.max(0, rng.gaussian(0.4 + busy * 0.5, 0.15)) };
    }

    case 'classroom-co2': {
      // CO2 tracks people per unit VOLUME, not headcount. Scaling by raw capacity made
      // every library warn — a 120-seat library at 30 per cent occupancy came out at
      // 1014 ppm — because a large room was treated as a crowded one. The rise at full
      // occupancy is a property of the space, so it is keyed on room kind.
      const riseAtFull = CO2_RISE_AT_FULL[device.kind] ?? 500;
      const base = OUTDOOR_CO2_PPM + busy * riseAtFull;
      return { co2_ppm: Math.max(OUTDOOR_CO2_PPM, rng.gaussian(base, 45)) };
    }

    case 'temp-humidity':
      // Singapore indoor humidity genuinely sits in the sixties, and the warning level is
      // 70 %RH. Centring the model at 68 put half the estate a coin-flip from a humidity
      // warning at all times, which buries the three faults the demonstration is about.
      return {
        temp_c: rng.gaussian(26.5 + busy * 1.5, 0.7),
        rh_pct: rng.gaussian(61 + busy * 4, 3),
      };

    case 'water-flow': {
      // **THE METER REPORTS MEAN FLOW ACROSS ITS REPORTING INTERVAL, NOT INSTANTANEOUS
      // FLOW.** That distinction is the whole condition. A running tap is about 6 L/min
      // while it runs, but a washroom used a dozen times in ten minutes still averages
      // well under the 2 L/min warning level — whereas a leak runs for the entire
      // interval and averages what it flows.
      //
      // Modelling the instantaneous value instead put 30 of 48 campuses into CRITICAL on
      // ordinary morning use, which is both wrong and the kind of wrong that would have
      // been read as the platform crying wolf.
      if (deviation?.flow_lpm !== undefined) return { flow_lpm: deviation.flow_lpm };
      const usesPerInterval = rng.gaussian(busy * 6, 1.5);
      const litresPerUse = 1.6;
      const intervalMinutes = 10;
      const mean = Math.max(0, usesPerInterval) * litresPerUse / intervalMinutes;
      return { flow_lpm: Math.max(0, mean) };
    }

    case 'door-contact': {
      // **A DOOR BEING OPEN IS A PERSON WALKING THROUGH IT**, roughly one report in seven
      // per door through a school day, and it is not a fact anybody should be told about.
      // A real magnetic contact does not report "open" and leave the platform to reason
      // about it: it runs its own held-open timer and declares a distinct state when the
      // door has not closed. That second signal is what raises a condition, which is why
      // ordinary traffic never sets it.
      //
      // Modelling it the other way round — condition on `open`, suppressed during school
      // hours — would have produced several hundred security alarms across the estate at
      // the moment the school day starts, and would have made the rule depend on a school
      // calendar this prototype does not have.
      const heldOpen = deviation?.held_open ?? 0;
      return {
        // HELD OPEN IMPLIES OPEN. Asserted rather than assumed, so a deviation that sets
        // one and not the other cannot describe a door that is closed and held open.
        open: heldOpen ? 1 : (deviation?.open ?? (busy > 0 && rng.chance(0.15) ? 1 : 0)),
        held_open: heldOpen ? 1 : 0,
      };
    }

    case 'bin-level': {
      // Fills from the last collection, across days. A refuse point is not emptied nightly
      // at every campus, and the whole argument for routing collection by fill level is
      // that some of them are not emptied for three days while others are collected empty.
      const through = Math.min(1, Math.max(0, (at.getHours() - OPEN_HOUR) / (CLOSE_HOUR - OPEN_HOUR)));
      const elapsed = daysSinceService(device.topic) + through;
      const level = 8 + elapsed * BIN_PER_DAY_PCT;
      return { level_pct: Math.min(99, Math.max(0, rng.gaussian(level, 4))) };
    }

    case 'asset-vibration':
      return { vib_mms: Math.max(0, rng.gaussian(deviation?.vib_mms ?? 1.8, 0.4)) };

    default:
      throw new Error(`no reading model for sensor type "${device.type}"`);
  }
}

/**
 * The declared state a discrete device's reading represents.
 *
 * A discrete sensor does not report a number, it reports a STATE — and the state names
 * are in the taxonomy, so the mapping from what the reading model emits to what the
 * taxonomy declares belongs here, beside the reading model, rather than in whichever view
 * happens to draw the device first.
 *
 * Returns null for a continuous type, which is how a caller tells the two apart without
 * having to know the list.
 *
 * @param {object} device the device
 * @param {Record<string, number>} reading its latest reading
 * @returns {string|null} the state, or null for a continuous type
 */
export function stateOf(device, reading) {
  const type = sensorTypeById(device.type);
  if (type.kind !== 'discrete') return null;
  if (device.type === 'cubicle-occupancy') return reading.occupied ? 'engaged' : 'vacant';
  if (device.type === 'door-contact') {
    // THE THIRD DECLARED STATE, REACHABLE AT LAST. The taxonomy has declared
    // closed | open | held-open since it was written and this function produced two of
    // them, which made the declared list a specification disagreeing with its own
    // implementation — in the document the buyer is asked to trust as the structure of
    // the product. `test/taxonomy.test.js` now asserts every declared state is reachable.
    if (reading.held_open) return 'held-open';
    return reading.open ? 'open' : 'closed';
  }
  // A discrete type the reading model does not name a state for would render as a blank
  // cell, and a blank cell beside eleven siblings showing values reads exactly like the
  // failure DoD 3 exists to prevent.
  throw new Error(`no state mapping for discrete sensor type "${device.type}"`);
}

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

    // **CUBICLE OCCUPANCY RAISES NOTHING, AND THAT IS A DECISION RATHER THAN AN
    // OMISSION.** The obvious rule — a cubicle engaged for an unusually long time — is a
    // surveillance feature pointed at children in a school toilet. It is declined, not
    // deferred to a later phase, on the same ground as the no-cameras rule in CLAUDE.md:
    // student privacy is not a tradeoff this product offers. The signal is used for
    // AVAILABILITY and for restock cadence, which are facts about the room.
    if (device.type === 'cubicle-occupancy') return out;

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

/** How many samples of history each device keeps. Enough for a sparkline; no more. */
const WINDOW = 24;

/**
 * Creates the simulation.
 *
 * @param {object} options options
 * @param {ReadonlyArray<string>} options.campusIds which campuses to simulate
 * @param {number} options.seed the run seed
 * @param {ReadonlyArray<object>} [options.deviations] scenario deviations, by device id
 * @param {number} [options.intervalMs] the reporting interval, for the sustain rule
 * @returns {object} the engine
 */
export function createEngine({
  campusIds, seed, deviations = [], intervalMs = 600_000,
}) {
  /** @type {Map<string, object>} */
  const byDevice = new Map();
  /** @type {Map<string, object>} */
  const registries = new Map();
  /** @type {Map<string, object>} */
  const streams = new Map();

  /**
   * Brings one campus into the simulation.
   *
   * **THE SAME FUNCTION FOR THE FIRST CAMPUS AND THE FORTY-NINTH.** There is deliberately
   * no onboarding-specific path: a campus added at boot and a campus added on stage go
   * through these lines, so a demonstration of the second is a demonstration of the first.
   *
   * @param {string} campusId the campus
   * @returns {object} its registry
   */
  function admit(campusId) {
    const registry = registryFor(campusId, seed);
    registries.set(campusId, registry);
    // Each campus draws from its OWN stream, so the order campuses are ticked in cannot
    // affect any campus's readings — and so campus 49 cannot move campus 12's numbers.
    streams.set(campusId, streamFor(`${campusId}:telemetry`, seed));
    for (const device of registry.devices) {
      // KEYED BY TOPIC, NOT BY DEVICE ID. A device id is unique within its school by
      // design — `b3-01-corridor-light-presence` exists at dozens of campuses — so a map
      // keyed by id silently merges them, and a scenario aimed at one washroom fires at
      // every school that happens to have a washroom in the same position. The topic is
      // the only globally unique identifier in this system, which is precisely what the
      // topic contract exists to guarantee.
      byDevice.set(device.topic, {
        device,
        missedReports: 0,
        history: [],
        last: null,
        // Consecutive breaching reports, per metric. See DEFAULT_SUSTAIN_REPORTS.
        breaches: new Map(),
      });
    }
    return registry;
  }

  for (const campusId of campusIds) admit(campusId);

  /** @type {Map<string, object>} */
  const deviationByDevice = new Map(deviations.map((d) => [d.topic, d]));

  let ticks = 0;

  return {
    registries,

    /** @returns {number} how many ticks have run */
    ticks: () => ticks,

    /** @returns {Map<string, object>} the device states */
    devices: () => byDevice,

    /**
     * Brings a campus into the simulation after it has started — DoD 2.
     *
     * **NOTHING IS TICKED HERE AND NO READING IS INVENTED.** The new campus's devices have
     * not reported yet, so they hold no value at all — the same shape DoD 3 requires of a
     * device that has gone quiet, arrived at from the other direction. They report on the
     * next interval like everything else.
     *
     * Throws on a campus already present rather than replacing it: silently rebuilding an
     * existing campus would discard its readings, its breach counts and its staleness, and
     * the symptom would be a school that mysteriously recovered.
     *
     * @param {string} campusId the campus, already in the roster
     * @returns {object} its generated registry
     * @throws {Error} if the engine already holds that campus
     */
    onboard(campusId) {
      if (registries.has(campusId)) {
        throw new Error(`campus "${campusId}" is already being simulated`);
      }
      return admit(campusId);
    },

    /**
     * Applies a scenario's deviations mid-run, so a presenter can re-fire one.
     * @param {ReadonlyArray<object>} next the deviations
     * @returns {void}
     */
    apply(next) {
      for (const d of next) deviationByDevice.set(d.topic, d);
    },

    /**
     * Advances the simulation by one reporting interval.
     *
     * @param {Date} at the demo instant
     * @returns {Array<object>} every condition currently raised
     */
    tick(at) {
      ticks += 1;
      /** @type {Array<object>} */
      const conditions = [];

      for (const [campusId, registry] of registries) {
        const rng = streams.get(campusId);
        const campus = campusById(campusId);

        for (const device of registry.devices) {
          const state = byDevice.get(device.topic);
          const deviation = deviationByDevice.get(device.topic);

          // ---- DoD 3 ----------------------------------------------------------
          // A silenced device produces NO READING. There is deliberately no `else`
          // branch here that could emit a placeholder value: the only way to get a
          // number out of this loop is to actually report one.
          if (deviation?.silenced) {
            state.missedReports += 1;
            continue;
          }

          state.missedReports = 0;
          const reading = readingFor(device, at, rng, deviation);
          state.last = reading;
          state.history.push(reading);
          if (state.history.length > WINDOW) state.history.shift();

          const breaching = new Set();
          for (const c of conditionsFrom(device, reading, at)) {
            // --- the sustain rule ------------------------------------------
            // A single report touching a limit is noise. The condition is raised when the
            // reading REPEATS, which is what separates a sensor twitching against a
            // threshold from a room that is actually in trouble.
            breaching.add(c.metric);
            const runs = (state.breaches.get(c.metric) ?? 0) + 1;
            state.breaches.set(c.metric, runs);
            if (runs < sustainReports(device.type, c.metric, intervalMs)) continue;

            const room = registry.rooms.find((r) => r.id === device.roomId);
            conditions.push({
              id: `${device.topic}:${c.metric}`,
              kind: CONDITION_KIND[device.type] ?? device.type,
              severity: c.severity,
              campusId,
              schoolName: campus.name,
              roomId: device.roomId,
              location: room ? room.label : device.roomId,
              summary: c.summary,
              metric: c.metric,
              value: c.value,
              unit: c.unit,
              threshold: c.threshold ?? null,
              basis: c.basis,
              stale: false,
              acknowledged: false,
              // NO ASSIGNEE, NO TRADE, NO PARTS, NO DUE TIME. DoD 4: a condition is a
              // threshold crossing. A work order is a different entity with a different
              // lifecycle, and it arrives in the next change.
            });
          }

          // One clean report and the count starts again. A metric that oscillates across
          // a limit never sustains, which is the behaviour being bought.
          for (const metric of state.breaches.keys()) {
            if (!breaching.has(metric)) state.breaches.delete(metric);
          }
        }

        // ---- staleness, counted in reports -------------------------------------
        for (const device of registry.devices) {
          const state = byDevice.get(device.topic);
          const type = sensorTypeById(device.type);
          if (state.missedReports < type.staleAfterMissed) continue;
          const room = registry.rooms.find((r) => r.id === device.roomId);
          conditions.push({
            id: `${device.topic}:stale`,
            kind: 'sensor-stale',
            severity: 'CRITICAL',
            campusId,
            schoolName: campus.name,
            roomId: device.roomId,
            location: room ? room.label : device.roomId,
            summary: `No report for ${state.missedReports} consecutive intervals — `
              + 'reading unknown, not zero',
            metric: null,
            // EXPLICITLY NULL. The last known value is not shown beside a stale sensor,
            // because a number on screen is read as a measurement however it is labelled.
            value: null,
            unit: null,
            threshold: null,
            basis: 'DoD 3 — staleness counted in missed reports, never elapsed time',
            stale: true,
            acknowledged: false,
          });
        }
      }

      return conditions;
    },
  };
}
