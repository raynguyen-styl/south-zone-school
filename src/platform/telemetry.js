/**
 * telemetry.js — what a device would report, if it reported now.
 *
 * **EXTRACTED FROM THE PROTOTYPE'S SIMULATION ENGINE, ARITHMETIC UNCHANGED.** Every figure
 * below was calibrated against the whole estate and several of them were calibrated twice,
 * because the first version of each produced a screen where most of Singapore was amber. The
 * comments record which ones and why; they are the most valuable part of this file and they
 * are why it was moved rather than rewritten.
 *
 * **IT NEVER READS A CLOCK.** `readingFor(device, at, rng, deviation)` takes the instant as
 * an argument. That is what lets a demonstration run at sixty times real time, what makes a
 * 200-tick determinism check finish in milliseconds instead of a day, and what lets the same
 * module produce a reading in the browser and on the server. `qa/platform-purity.mjs`
 * enforces it.
 *
 * **IT DECIDES NOTHING.** A reading is a number; whether that number is a problem is
 * `rules.js`, which reads `data/thresholds.js` and its published citations. A severity
 * invented here would be a severity nobody could defend in the room.
 *
 * @module platform/telemetry
 */

import { sensorTypeById } from '../data/taxonomy.js';
import { hash32 } from './random.js';
import {
  NOMINAL_LOAD, occupancyFactor, roomInUse, scheduledLit, throughDay,
} from '../data/timetable.js';

/**
 * How many samples of history each device keeps in memory. Enough for a sparkline.
 *
 * **IT IS ALSO HOW FAR BACK A PRESENTER CAN SCRUB.** The store keeps a matching window of
 * instants and states this number on screen; a second copy of it anywhere would be a defect
 * waiting for the day somebody changes one of them.
 */
export const WINDOW = 24;

// The reading model is where a reader looks for "when is this room lit", so the timetable's
// name stays reachable from here even though the timetable itself lives in the data layer.
export { scheduledLit } from '../data/timetable.js';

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
 * Produces one device's nominal reading, with the type-specific deviations applied.
 *
 * Plausible rather than elaborate — a sparkline's worth of shape. Each value jitters
 * around a mean with `gaussian` rather than bouncing uniformly, because a uniform series
 * looks like noise and a facilities manager reads noise as a broken sensor.
 *
 * Some types take a SHAPED deviation rather than a value: a burnt lamp is a fraction of
 * expected illuminance together with a fraction of expected draw, because that pairing is
 * what distinguishes a dead tube from a dead driver. Those are handled inside the cases
 * below; a plain metric override is handled once, in `readingFor`.
 *
 * @param {object} device the device
 * @param {Date} at the instant
 * @param {object} rng the campus stream
 * @param {object} [deviation] a scenario's override for this device
 * @returns {Record<string, number>} metric to value
 */
function nominalFor(device, at, rng, deviation) {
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

    case 'cubicle-occupancy': {
      // Discrete. `stateSeverity` handles it; the value is the state itself.
      //
      // **A MULTI-POINT CONTROLLER, REPORTING ITS POINTS IN ONE PAYLOAD.** Build Brief
      // §13 asks for every cubicle at a glance, and the obvious way to give it — one
      // device per cubicle — cannot be addressed: the topic contract identifies a device
      // by room and type, so six cubicle sensors in one washroom would share one address
      // and `qa/topic-contract.mjs` would fail the build. One device with a count in its
      // payload is both contract-conformant and what the hardware in this category
      // actually does.
      //
      // `occupied` is kept beside the count and is not redundant: it is what `stateOf`
      // reads to give the room its single rolled-up state, and it is what the scenarios
      // already deviate.
      const cubicles = Math.max(1, Math.round(Number(device.capacity) || 1));
      const occupied = deviation?.occupied ?? (rng.chance(busy * 0.4) ? 1 : 0);
      // **DRAWN FROM A HASH, NOT FROM THE SHARED STREAM, AND THAT IS NOT A STYLE
      // CHOICE.**
      //
      // `rng` is ONE stream per campus, consumed device by device in order. The first
      // version of this took a gaussian from it, which re-phased every device drawn
      // after a washroom — and the estate's derived figures moved with it: wasted
      // rooms 20 to 28, wasted load 14.5 to 20.2 kW, headcount 498 to 420. Nothing was
      // wrong with the readings; the whole sequence had simply shifted. The baseline
      // check caught it.
      //
      // That is a coupling worth removing rather than re-baselining around: adding
      // detail to one sensor type must not be able to move the money screen. Hashing
      // the device address with the reporting window gives a value that varies over
      // time, reproduces exactly from the seed, and consumes nothing.
      const window = Math.floor(at.getTime() / 900_000);
      const spread = (hash32(`${device.topic}:${window}`) % 1000) / 1000;
      // Busier rooms have more cubicles in use, but never all of them at once — a
      // washroom drawn as entirely engaged reads as a fault rather than as a recess.
      const engaged = deviation?.engaged
        ?? Math.round(spread * busy * (cubicles - 1));
      return {
        occupied,
        engaged: Math.max(occupied, Math.max(0, engaged)),
        // **THE THIRD DECLARED STATE HAS TO BE A METRIC BEFORE IT CAN BE REPORTED.** The
        // taxonomy has declared `out-of-service` since it was written; the reading model
        // never emitted anything a rule could read it from, so the state was unreachable
        // and the control-board tile for it did nothing. Zero is the ordinary case and
        // costs one field on a payload that already carries two.
        outOfService: deviation?.outOfService ?? 0,
      };
    }

    case 'consumable-level': {
      // Falls monotonically from the last refill — through today, and through however many
      // days ago that refill was. A monotone decline reads as a real consumable; a random
      // walk reads as a broken gauge.
      const through = throughDay(at);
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
      const through = throughDay(at);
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
 * Produces one device's reading.
 *
 * **A DEVIATION NAMING A METRIC OVERRIDES THAT METRIC, WHATEVER THE TYPE.** The reading
 * model was written when four scenarios were hard-wired, so each case honoured only the
 * deviation keys its own scenario used — and every other type quietly ignored what it was
 * handed. With the control board deriving a tile for every metric in the threshold table,
 * that meant most tiles did nothing at all when pressed: no error, no warning, a presenter
 * reading a promise aloud that the screen then failed to keep.
 *
 * `qa/scenario-coverage.mjs` found it by firing all 32 tiles at real devices and comparing
 * what came out against what each one promised. Eighteen of them were lying.
 *
 * The override is applied AFTER the model, and only to metrics the reading already has, so
 * a deviation cannot invent a metric a sensor does not report.
 *
 * @param {object} device the device
 * @param {Date} at the instant
 * @param {object} rng the campus stream
 * @param {object} [deviation] a scenario's override for this device
 * @returns {Record<string, number>} metric to value
 */
export function readingFor(device, at, rng, deviation) {
  const reading = nominalFor(device, at, rng, deviation);
  if (!deviation) return reading;
  for (const [metric, value] of Object.entries(deviation)) {
    if (typeof value !== 'number') continue;
    if (!Object.prototype.hasOwnProperty.call(reading, metric)) continue;
    reading[metric] = value;
  }
  return reading;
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
  if (device.type === 'cubicle-occupancy') {
    // THE THIRD DECLARED STATE. `out-of-service` is declared by the taxonomy and nothing
    // could produce it, so a board tile offering it did nothing — which is a specification
    // disagreeing with its own implementation, in the document the buyer is asked to trust.
    if (reading.outOfService) return 'out-of-service';
    return reading.occupied ? 'engaged' : 'vacant';
  }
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
