/**
 * registry.js — where a campus gets its blocks, rooms and devices.
 *
 * **NOTHING IN THIS FILE KNOWS THE NAME OF A SCHOOL.** `registryFor(campusId, seed)` is a
 * pure function of a campus identifier, and that is the whole argument for DoD 2: if
 * onboarding a campus meant authoring its registry, then onboarding a campus would be new
 * work, whatever file extension that work arrived in. Adding a line to `roster.js` gives
 * campus 49 a complete estate, and the demonstration of that is on stage rather than on a
 * slide.
 *
 * **THE STRUCTURE IS SYNTHETIC AND SAYS SO.** Blocks, rooms and device placement are
 * generated. Only the campus identity — name, address, postal code, coordinates, cluster
 * — is real, and it comes from `roster.js`. A caretaker will recognise the shape of a
 * Singapore school here without recognising their own, which is what Build Brief §2 asks
 * for: a convincing estate, not a surveyed one.
 *
 * **A ROOM'S KIND DECIDES WHAT IS IN IT.** A cubicle-occupancy sensor in a library is the
 * detail a facilities manager spots in the first ten seconds, so devices are placed from
 * `ROOM_KINDS` rather than sprinkled at random.
 *
 * @module data/registry
 */

import {
  assertIdentifier, sensorTypeById, SENSOR_TYPES, topicFor,
} from './taxonomy.js';
import { campusById, sitePlanIdFor } from './roster.js';
import { floorRooms, sitePlanFor } from './sitePlans.js';
import { streamFor } from '../platform/random.js';

/**
 * The room kinds a campus is built from, and what lives in each.
 *
 * `types` is what a room of this kind reports. `count` is how many devices, before the
 * room's own size is taken into account. `share` is the relative frequency of this kind
 * on a floor.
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
export function roomKind(kind) {
  const found = KIND_BY_ID.get(kind);
  if (!found) throw new Error(`unknown room kind "${kind}"`);
  return found;
}

/**
 * How big a campus is, by level.
 *
 * Blocks and floors, not device counts — the device count falls out of the rooms. A
 * junior college is larger than a primary school, and the portfolio looking uniform under
 * a scroll is the thing this prevents.
 *
 * @type {Readonly<Record<string, {blocks: [number, number], floors: [number, number], rooms: [number, number]}>>}
 */
const SIZE_BY_LEVEL = Object.freeze({
  Primary: Object.freeze({ blocks: [2, 3], floors: [3, 4], rooms: [4, 6] }),
  Secondary: Object.freeze({ blocks: [3, 4], floors: [3, 5], rooms: [5, 7] }),
  'Junior College': Object.freeze({ blocks: [3, 5], floors: [4, 5], rooms: [5, 8] }),
});

/** Block names, in the order a Singapore school actually uses them. */
const BLOCK_LETTERS = Object.freeze(['a', 'b', 'c', 'd', 'e']);

/**
 * How many devices a campus gets, by level.
 *
 * **NOT EVERY ROOM IS INSTRUMENTED, AND THAT IS THE HONEST SHAPE OF A PILOT.** Putting a
 * sensor in all 77 rooms of a secondary school produces about 300 devices per campus and
 * 15,000 across the zone, which is neither what the contractor is buying nor what anyone
 * deploys first. A phase-one rollout instruments the spaces that drive the morning
 * walk — washrooms, corridors, plant and refuse — and leaves the classroom estate for
 * later.
 *
 * So the building is generated in full and the devices are placed against a budget, in
 * the priority order below. The campus twin can then show instrumented and
 * uninstrumented rooms distinctly, which is a better answer to "what does phase two look
 * like" than a hand-wave.
 *
 * @type {Readonly<Record<string, [number, number]>>}
 */
export const DEVICE_BUDGET = Object.freeze({
  Primary: Object.freeze([40, 58]),
  Secondary: Object.freeze([52, 74]),
  'Junior College': Object.freeze([60, 82]),
});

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
});

/**
 * @typedef {object} Registry
 * @property {string} campusId
 * @property {ReadonlyArray<object>} blocks
 * @property {ReadonlyArray<object>} rooms
 * @property {ReadonlyArray<object>} devices
 */

/**
 * Builds a campus's blocks, rooms and devices.
 *
 * Pure. Same arguments, same registry, byte for byte — which is what
 * `qa/determinism.mjs` checks by appending a synthetic campus and asserting that nothing
 * else moved.
 *
 * @param {string} campusId a campus in the roster
 * @param {number} seed the run seed
 * @returns {Readonly<Registry>} the registry
 */
export function registryFor(campusId, seed) {
  const campus = campusById(campusId);
  // Seeded from the campus's OWN id. Never from its index, never from a shared stream:
  // that is what lets campus 49 be added without moving campus 12's rooms.
  const rng = streamFor(campusId, seed);
  const size = SIZE_BY_LEVEL[campus.level] ?? SIZE_BY_LEVEL.Secondary;

  const blocks = [];
  const rooms = [];
  const devices = [];

  /**
   * Adds one room. The id and the label follow one scheme whether the room was drawn by
   * share or read off an authored floor, so a topic, a condition and a work order never
   * have to know which kind of campus they are at.
   *
   * @param {string} letter the block letter
   * @param {number} level the level
   * @param {number} i the room's position on its floor, from zero
   * @param {string} kind the room kind
   * @returns {void}
   */
  function addRoom(letter, level, i, kind) {
    const spec = roomKind(kind);
    const roomId = `${letter}${level}-${String(i + 1).padStart(2, '0')}-${kind}`;
    assertIdentifier(roomId, 'room id');
    const capacity = spec.capacity
      ? rng.int(spec.capacity[0], spec.capacity[1])
      : null;
    rooms.push({
      id: roomId,
      campusId,
      blockId: `block-${letter}`,
      level,
      kind,
      label: `${spec.label} ${letter.toUpperCase()}${level}-${String(i + 1).padStart(2, '0')}`,
      capacity,
      // Filled in below, once the budget has decided. A room is not instrumented
      // because of what it is; it is instrumented because phase one reached it.
      instrumented: false,
    });
  }

  const sitePlanId = sitePlanIdFor(campusId);
  if (sitePlanId) {
    // **AN AUTHORED SITE: THE BLOCKS AND ROOMS ARE READ OFF THE FOOTPRINT.** Which rooms
    // exist is decided by `data/sitePlans.js`; everything after this branch — capacity,
    // the device budget, placement priority, topics — is the same code the generated
    // estate runs, so an authored campus is instrumented exactly as a generated one is.
    const site = sitePlanFor(sitePlanId);
    for (const block of site.blocks) {
      const blockId = `block-${block.letter}`;
      assertIdentifier(blockId, 'building id');
      blocks.push(Object.freeze({
        id: blockId, campusId, label: block.label, floors: block.floors,
      }));
      for (let level = 1; level <= block.floors; level += 1) {
        floorRooms(site, block, level).forEach((spec, i) => addRoom(block.letter, level, i, spec.kind));
      }
    }
  } else {
    const blockCount = rng.int(size.blocks[0], size.blocks[1]);

    for (let b = 0; b < blockCount; b += 1) {
      const letter = BLOCK_LETTERS[b];
      const blockId = `block-${letter}`;
      assertIdentifier(blockId, 'building id');
      const floors = rng.int(size.floors[0], size.floors[1]);
      blocks.push(Object.freeze({
        id: blockId,
        campusId,
        label: `Block ${letter.toUpperCase()}`,
        floors,
      }));

      for (let level = 1; level <= floors; level += 1) {
        // Every floor has exactly one corridor and one staircase — they are circulation,
        // not a random draw — and then a handful of rooms by share.
        const fixed = ['corridor', 'staircase'];
        const drawn = [];
        const roomCount = rng.int(size.rooms[0], size.rooms[1]);
        const weights = ROOM_KINDS
          .filter((k) => !fixed.includes(k.kind))
          .map((k) => [k.kind, k.share]);
        for (let i = 0; i < roomCount; i += 1) drawn.push(rng.weighted(weights));

        [...fixed, ...drawn].forEach((kind, i) => addRoom(letter, level, i, kind));
      }
    }
  }

  // --- placement against the budget -----------------------------------------
  //
  // Rooms are sorted by the priority table, with a seeded tiebreak so two washrooms at
  // the same campus do not always resolve in block order. The sort is stable on a
  // deterministic key, so the same campus instruments the same rooms every run.
  const budget = DEVICE_BUDGET[campus.level] ?? DEVICE_BUDGET.Secondary;
  const target = rng.int(budget[0], budget[1]);

  const byPriority = rooms
    .map((room) => ({ room, tiebreak: rng.float() }))
    .sort((a, b) => (
      INSTRUMENT_PRIORITY.indexOf(a.room.kind) - INSTRUMENT_PRIORITY.indexOf(b.room.kind)
      || a.tiebreak - b.tiebreak
      || a.room.id.localeCompare(b.room.id)
    ))
    .map((x) => x.room);

  // ONE ROOM OF EVERY KIND IS INSTRUMENTED BEFORE THE BUDGET IS SPENT ON DEPTH.
  //
  // Without this, priority order starves the classroom estate completely and
  // `classroom-co2` ends up with zero devices across all 48 campuses — a sensor type the
  // taxonomy sheet hands to Trương at CP1 and that the demo could never show. A type the
  // product claims and never demonstrates is worse than a type it does not claim.
  const seenKinds = new Set();
  const firstOfEachKind = [];
  const remainder = [];
  for (const room of byPriority) {
    if (seenKinds.has(room.kind)) remainder.push(room);
    else {
      seenKinds.add(room.kind);
      firstOfEachKind.push(room);
    }
  }
  const ordered = [...firstOfEachKind, ...remainder];

  for (const room of ordered) {
    const spec = roomKind(room.kind);
    // Never part-instrument a room. Half a washroom — flow but no air — would produce a
    // leak with no ammonia reading, which is worse than an uninstrumented washroom
    // because it looks like a working sensor reporting nothing wrong.
    if (devices.length + spec.types.length > target && devices.length > 0) continue;
    room.instrumented = true;

    for (const type of spec.types) {
      // Throws for a type the taxonomy does not know, at construction rather than at
      // first publish — a device the taxonomy cannot place renders as a blank marker,
      // and a blank marker looks exactly like a healthy quiet one.
      sensorTypeById(type);
      const deviceId = `${room.id}-${type}`;
      assertIdentifier(deviceId, 'device id');
      devices.push(Object.freeze({
        id: deviceId,
        campusId,
        blockId: room.blockId,
        roomId: room.id,
        kind: room.kind,
        type,
        capacity: room.capacity,
        ratedW: RATED_W[room.kind] ?? RATED_W.default,
        expectedLux: EXPECTED_LUX[room.kind] ?? 200,
        topic: topicFor({
          schoolId: campusId, buildingId: room.blockId, roomId: room.id, type,
        }),
      }));
    }
  }

  for (const room of rooms) Object.freeze(room);

  return Object.freeze({
    campusId,
    blocks: Object.freeze(blocks),
    rooms: Object.freeze(rooms),
    devices: Object.freeze(devices),
    /**
     * Stated on every surface that draws this structure.
     *
     * The floor plan is the one place a viewer would otherwise assume a survey had
     * happened, so the label travels with the data rather than being a view's
     * responsibility to remember.
     */
    provenance: (() => {
      if (sitePlanId) return sitePlanFor(sitePlanId).provenance;
      return campus.onboarded
        ? 'Synthetic layout — blocks, rooms and devices are generated. Campus name, address '
          + 'and location are as entered when this campus was added.'
        : 'Synthetic layout — blocks, rooms and devices are generated. '
          + 'Campus name, address and location are real.';
    })(),
    /** The authored site plan this estate was read from, or null when it was generated. */
    sitePlanId,
  });
}

/**
 * The rooms of one kind at a campus.
 *
 * Used by the scenarios to find a corridor or a washroom **by kind rather than by name**,
 * which is what lets a scenario move to another campus by changing one line of the
 * roster.
 *
 * @param {Readonly<Registry>} registry the registry
 * @param {string} kind the room kind
 * @returns {Array<object>} the rooms
 */
export function roomsOfKind(registry, kind) {
  return registry.rooms.filter((r) => r.kind === kind);
}

/**
 * The devices in one room.
 * @param {Readonly<Registry>} registry the registry
 * @param {string} roomId the room
 * @returns {Array<object>} the devices
 */
export function devicesInRoom(registry, roomId) {
  return registry.devices.filter((d) => d.roomId === roomId);
}

/**
 * Every sensor type that appears in any room kind.
 *
 * Derived so that a type added to the taxonomy but never placed in a room shows up as a
 * gap rather than as a silent omission.
 *
 * @returns {string[]} the type ids
 */
export function placedTypes() {
  const placed = new Set(ROOM_KINDS.flatMap((k) => k.types));
  return SENSOR_TYPES.map((t) => t.id).filter((id) => placed.has(id));
}
