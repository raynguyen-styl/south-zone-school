/**
 * registry.js — what each kind of room is, and what lives in it.
 *
 * **THE ONE PLACE A REVIEWER READS TO KNOW WHAT A SCHOOL IS MADE OF.** Ten room kinds, each
 * declaring the sensor types a room of that kind reports and roughly how common it is. A
 * facilities manager can be handed this table directly and disagree with it usefully, which
 * is the test a data file of this sort has to pass.
 *
 * **A ROOM'S KIND DECIDES WHAT IS IN IT.** A cubicle-occupancy sensor in a library is the
 * detail a facilities manager spots in the first ten seconds, so devices are placed from
 * this table rather than sprinkled at random. `platform/registry.js` does the placing; this
 * file only says what there is to place.
 *
 * **NOTHING HERE KNOWS THE NAME OF A SCHOOL.** A school's rooms come from its package and
 * its package knows a shape, not a school.
 *
 * @module data/registry
 */

import { SENSOR_TYPES } from './taxonomy.js';

/**
 * The room kinds a campus is built from, and what lives in each.
 *
 * `types` is what a room of this kind reports. `capacity` is the range a room of this kind
 * seats, or null where the idea does not apply. `share` is how common the kind is, used
 * only by the catalogue documentation — a school's actual rooms come from its package.
 *
 * Deliberately a table rather than logic. It is the one place a reviewer has to read to
 * know what the estate is made of, and a facilities manager can be handed it directly.
 *
 * @type {ReadonlyArray<Readonly<object>>}
 */
export const ROOM_KINDS = Object.freeze([
  Object.freeze({
    kind: 'classroom',
    label: 'Classroom',
    share: 34,
    capacity: [30, 40],
    types: ['light-presence', 'classroom-co2', 'temp-humidity', 'people-count'],
  }),
  Object.freeze({
    kind: 'washroom',
    label: 'Washroom',
    share: 10,
    capacity: [4, 8],
    // The Build Brief leads with washroom servicing, so these rooms are the densest on
    // the campus — and they are where scenario 2 lives.
    types: [
      'light-presence', 'cubicle-occupancy', 'washroom-air', 'water-flow',
      'consumable-level', 'people-count',
    ],
  }),
  Object.freeze({
    kind: 'corridor',
    label: 'Corridor',
    share: 14,
    capacity: null,
    // Corridors are where burnt lamps are found on the morning walk. Scenario 1's home.
    types: ['light-presence', 'circuit-energy'],
  }),
  Object.freeze({
    kind: 'staircase',
    label: 'Staircase',
    share: 8,
    capacity: null,
    types: ['light-presence', 'door-contact'],
  }),
  Object.freeze({
    kind: 'hall',
    label: 'Hall',
    share: 4,
    capacity: [200, 600],
    types: ['light-presence', 'circuit-energy', 'people-count', 'temp-humidity'],
  }),
  Object.freeze({
    kind: 'library',
    label: 'Library',
    share: 3,
    capacity: [60, 120],
    types: ['light-presence', 'classroom-co2', 'temp-humidity', 'people-count'],
  }),
  Object.freeze({
    kind: 'laboratory',
    label: 'Laboratory',
    share: 8,
    capacity: [20, 30],
    types: ['light-presence', 'temp-humidity', 'door-contact', 'classroom-co2'],
  }),
  Object.freeze({
    kind: 'staff-room',
    label: 'Staff room',
    share: 6,
    capacity: [12, 30],
    types: ['light-presence', 'temp-humidity', 'people-count'],
  }),
  Object.freeze({
    kind: 'plant-room',
    label: 'Plant room',
    share: 5,
    capacity: null,
    // The only rooms with rotating plant, so the only rooms with vibration.
    types: ['asset-vibration', 'circuit-energy', 'door-contact', 'temp-humidity'],
  }),
  Object.freeze({
    kind: 'refuse-point',
    label: 'Refuse point',
    share: 8,
    capacity: null,
    types: ['bin-level', 'door-contact'],
  }),
]);

/** @type {Map<string, object>} */
const KIND_BY_ID = new Map(ROOM_KINDS.map((k) => [k.kind, k]));

/**
 * One room kind by id.
 * @param {string} kind the kind
 * @returns {object} the kind record
 */
/**
 * One room kind by id.
 * @param {string} kind the kind
 * @returns {object} the kind record
 */
export function roomKind(kind) {
  const found = KIND_BY_ID.get(kind);
  if (!found) throw new Error(`unknown room kind "${kind}"`);
  return found;
}

/**
 * Which rooms get instrumented first.
 *
 * This is the Build Brief's own order of business — §2 leads with washroom servicing and
 * energy — expressed as data. A washroom with no ammonia sensor is a demo with no
 * scenario 2.
 *
 * @type {ReadonlyArray<string>}
 */
export const INSTRUMENT_PRIORITY = Object.freeze([
  'washroom', 'corridor', 'plant-room', 'refuse-point', 'staircase',
  'hall', 'library', 'laboratory', 'staff-room', 'classroom',
]);

/**
 * Circuit ratings in watts, by room kind.
 *
 * `circuit-energy` thresholds are derived from the circuit's own rating — a 6 A corridor
 * way and a 63 A chiller way cannot share a warning level — so the rating has to be a
 * property of the installed device rather than a constant.
 *
 * @type {Readonly<Record<string, number>>}
 */
export const RATED_W = Object.freeze({
  corridor: 1200,
  hall: 9000,
  'plant-room': 22000,
  default: 2400,
});


/**
 * Expected illuminance in lux when a space is scheduled lit, by room kind.
 *
 * Roughly SS 531 practice for each space type. These matter because `classifyLighting`
 * compares measured lux against expected lux to decide whether a lamp has failed — an
 * expected value that is wrong produces a burnt-lamp alarm on a healthy fitting.
 *
 * @type {Readonly<Record<string, number>>}
 */
export const EXPECTED_LUX = Object.freeze({
  classroom: 300,
  library: 500,
  laboratory: 500,
  'staff-room': 300,
  hall: 300,
  washroom: 200,
  corridor: 150,
  staircase: 150,
  'plant-room': 200,
  'refuse-point': 100,
  default: 200,
});

/** The longest label a device may carry, in characters. Enough for "East cubicle bank". */
export const DEVICE_LABEL_MAX = 40;

/**
 * What an operator can change about an installed device, per sensor type.
 *
 * **ONLY WHAT REACHES A READING OR A RULE.** A circuit's rating sets its limits and its draw; a
 * lighting circuit's rating and scheduled illuminance decide whether a lamp has failed; a room's
 * capacity sets a people counter's crowding limit and a washroom's cubicle count. A setting that
 * changed nothing downstream would be an editable field that is theatre. A device's TYPE and its
 * ROOM are not here: together they name its topic, so changing either is a removal and an
 * addition.
 *
 * **CAPACITY IS THE ROOM'S.** The room carries it for the analysis's timetable comparison and
 * every device in the room carries a copy for its thresholds, so a change to it is applied to
 * the room and to every device in it at once (`scope: 'room'`).
 *
 * Bounds are wide enough for any school's plant and narrow enough to refuse a typo that would
 * put a circuit's limit at a megawatt.
 *
 * @type {Readonly<Record<string, ReadonlyArray<Readonly<{key: string, label: string, unit: string, min: number, max: number, scope: 'device'|'room', fallback: number}>>>>}
 */
export const DEVICE_SETTINGS = Object.freeze({
  'circuit-energy': Object.freeze([
    Object.freeze({
      key: 'ratedW', label: 'Circuit rating', unit: 'W', min: 100, max: 100000, scope: 'device', fallback: RATED_W.default,
    }),
  ]),
  'light-presence': Object.freeze([
    Object.freeze({
      key: 'ratedW', label: 'Lighting circuit rating', unit: 'W', min: 100, max: 100000, scope: 'device', fallback: RATED_W.default,
    }),
    Object.freeze({
      key: 'expectedLux', label: 'Scheduled illuminance', unit: 'lx', min: 50, max: 2000, scope: 'device', fallback: EXPECTED_LUX.default,
    }),
  ]),
  'people-count': Object.freeze([
    Object.freeze({
      key: 'capacity', label: 'Room capacity', unit: 'people', min: 1, max: 2000, scope: 'room', fallback: 30,
    }),
  ]),
  'cubicle-occupancy': Object.freeze([
    Object.freeze({
      key: 'capacity', label: 'Cubicles', unit: 'cubicles', min: 1, max: 40, scope: 'room', fallback: 4,
    }),
  ]),
});

/**
 * Construction-time validation.
 *
 * Fails the MODULE, not the first lookup. A room kind naming a sensor type that does not
 * exist would place a device the taxonomy cannot draw, and an undrawable device renders as a
 * blank marker — which looks exactly like a healthy quiet one.
 */
{
  const typeIds = new Set(SENSOR_TYPES.map((t) => t.id));
  const seen = new Set();
  for (const k of ROOM_KINDS) {
    if (seen.has(k.kind)) throw new Error(`duplicate room kind "${k.kind}"`);
    seen.add(k.kind);
    if (k.types.length === 0) throw new Error(`room kind "${k.kind}" reports nothing`);
    for (const t of k.types) {
      if (!typeIds.has(t)) {
        throw new Error(`room kind "${k.kind}" places sensor type "${t}", which does not exist`);
      }
    }
  }
  for (const kind of INSTRUMENT_PRIORITY) {
    if (!seen.has(kind)) {
      throw new Error(`the instrumentation priority names room kind "${kind}", which does not exist`);
    }
  }
  for (const k of ROOM_KINDS) {
    if (!INSTRUMENT_PRIORITY.includes(k.kind)) {
      throw new Error(
        `room kind "${k.kind}" is not in the instrumentation priority, so no room of that `
        + 'kind would ever be instrumented at any school.',
      );
    }
  }
}
