/**
 * registry.js — a package becomes rooms with devices in them.
 *
 * **THE DEVICE LIST IS DERIVED, NEVER AUTHORED.** A package says a room is a washroom; the
 * room kinds table says a washroom reports cubicle occupancy, air, flow, consumables,
 * lighting and a head count. So the six devices in that washroom exist because of what the
 * room is, and a package cannot forget one — which is the failure that would matter, because
 * a washroom with flow but no ammonia looks like a working sensor reporting nothing wrong.
 *
 * **NOT EVERY ROOM IS INSTRUMENTED, AND THAT IS THE HONEST SHAPE OF A PILOT.** A sensor in
 * all hundred rooms of a secondary school is neither what the contractor is buying nor what
 * anybody deploys first. Phase one instruments the spaces that drive the morning walk —
 * washrooms, corridors, plant and refuse — and leaves most of the classroom estate for
 * later. The twin then draws instrumented and uninstrumented rooms differently, which is a
 * better answer to "what does phase two look like" than a hand-wave.
 *
 * **ONE ROOM OF EVERY KIND IS INSTRUMENTED BEFORE THE BUDGET IS SPENT ON DEPTH.** Without
 * it, priority order starves the classroom estate completely and `classroom-co2` ends up
 * with no devices anywhere — a sensor type the taxonomy sheet promises and the demonstration
 * could never show. A type the product claims and never demonstrates is worse than a type it
 * does not claim.
 *
 * @module platform/registry
 */

import {
  EXPECTED_LUX, INSTRUMENT_PRIORITY, RATED_W, ROOM_KINDS, roomKind,
} from '../data/registry.js';
import { assertIdentifier, sensorTypeById, topicFor } from '../data/taxonomy.js';
import { streamFor } from './random.js';
import { buildSite } from './plan/site.js';

/**
 * The share of a school's rooms phase one reaches.
 *
 * A fraction rather than a device count, so a school with twice the rooms gets twice the
 * devices instead of the same budget spread thinner. The figure itself is a judgement about
 * what a first rollout funds; it is stated here rather than buried so that changing it is a
 * decision somebody makes on purpose.
 */
const INSTRUMENTED_SHARE = 0.55;

/**
 * @typedef {object} Device
 * @property {string} id        `{roomId}-{type}`
 * @property {string} campusId
 * @property {string} blockId
 * @property {string} roomId
 * @property {string} kind      the room's kind
 * @property {string} type      a sensor type id
 * @property {number|null} capacity  the room's capacity, for the types that need it
 * @property {number} ratedW    the circuit's rating, for the types that need it
 * @property {number} expectedLux  the scheduled illuminance
 * @property {string} topic     the contract topic it publishes on
 */

/**
 * Builds a school's blocks, rooms and devices from its package.
 *
 * Pure and deterministic: the same package and the same seed produce the same registry,
 * byte for byte, because a floor plan that reshuffles between rehearsal and pitch is a floor
 * plan nobody can rehearse against.
 *
 * The random stream is seeded from the SCHOOL'S OWN IDENTIFIER rather than from its position
 * in a list. That is what lets a school be onboarded on stage without moving a single room at
 * the schools already on screen.
 *
 * @param {object} spec what to build
 * @param {string} spec.campusId the school
 * @param {Readonly<object>} spec.pkg its package
 * @param {number} spec.seed the run seed
 * @param {boolean} [spec.fitted] whether to derive devices from the rooms. A school onboarded
 *   from a floor plan file is not: the file describes a building, not an installation, and its
 *   devices are fitted one at a time afterwards.
 * @returns {Readonly<object>} the registry
 */
export function buildRegistry({
  campusId, pkg, seed, fitted = true,
}) {
  const rng = streamFor(campusId, seed);
  const site = buildSite(pkg, { roomKind });

  const blocks = site.blocks.map((b) => Object.freeze({ ...b, campusId }));

  // Capacity is drawn per room, from the room's own kind, before anything is instrumented.
  // It is a property of the room and not of the sensor in it: an uninstrumented classroom
  // still seats thirty-six, and the analysis tab compares counted occupancy against it.
  const rooms = site.rooms.map((r) => {
    const spec = roomKind(r.kind);
    return {
      ...r,
      campusId,
      capacity: spec.capacity ? rng.int(spec.capacity[0], spec.capacity[1]) : null,
      instrumented: false,
    };
  });

  // Priority order, with a seeded tiebreak so two washrooms at one school do not always
  // resolve in block order, and a stable final key so the order cannot depend on sort
  // implementation.
  const byPriority = rooms
    .map((room) => ({ room, tiebreak: rng.float() }))
    .sort((a, b) => (
      INSTRUMENT_PRIORITY.indexOf(a.room.kind) - INSTRUMENT_PRIORITY.indexOf(b.room.kind)
      || a.tiebreak - b.tiebreak
      || a.room.id.localeCompare(b.room.id)
    ))
    .map((x) => x.room);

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
  const target = fitted
    ? Math.max(firstOfEachKind.length, Math.round(rooms.length * INSTRUMENTED_SHARE))
    : 0;

  const devices = [];
  let instrumented = 0;
  for (const room of ordered) {
    if (instrumented >= target) break;
    const spec = roomKind(room.kind);
    room.instrumented = true;
    instrumented += 1;
    for (const type of spec.types) devices.push(deviceFor({ campusId, room, type }));
  }

  for (const room of rooms) Object.freeze(room);

  return Object.freeze({
    campusId,
    planId: pkg.id,
    blocks: Object.freeze(blocks),
    rooms: Object.freeze(rooms),
    devices: Object.freeze(devices),
    footprint: pkg.footprint,
    centre: pkg.centre,
    northDeg: pkg.northDeg,
    source: pkg.source,
    /**
     * Drawn on every surface that shows this structure.
     *
     * It travels with the data rather than being a view's responsibility to remember,
     * because the floor plan is the one place a reader would otherwise assume a survey had
     * happened.
     */
    provenance: pkg.provenance,
  });
}

/**
 * One device, as the registry holds it — at install and when an operator adds one later.
 *
 * **ONE CONSTRUCTOR FOR BOTH**, so a device commissioned on the day of the demonstration is the
 * same shape as one derived from the package: the same identifier rule, the same topic, the same
 * defaults for the room's kind.
 *
 * @param {object} spec what to build
 * @param {string} spec.campusId the school
 * @param {object} spec.room the room it is fitted in
 * @param {string} spec.type its sensor type
 * @param {string|null} [spec.label] what the operator calls it, if anything
 * @param {Record<string, number>} [spec.settings] device-scoped settings overriding the kind's defaults
 * @returns {Readonly<Device>} the device
 */
export function deviceFor({
  campusId, room, type, label = null, settings = {},
}) {
  // Throws for a type the taxonomy does not know, at construction rather than at first
  // publish: a device the taxonomy cannot place renders as a blank marker, and a blank
  // marker looks exactly like a healthy quiet one.
  sensorTypeById(type);
  const id = `${room.id}-${type}`;
  assertIdentifier(id, 'device id');
  return Object.freeze({
    id,
    campusId,
    blockId: room.blockId,
    roomId: room.id,
    kind: room.kind,
    type,
    label: label || null,
    capacity: room.capacity,
    ratedW: settings.ratedW ?? RATED_W[room.kind] ?? RATED_W.default,
    expectedLux: settings.expectedLux ?? EXPECTED_LUX[room.kind] ?? EXPECTED_LUX.default,
    topic: topicFor({
      schoolId: campusId, buildingId: room.blockId, roomId: room.id, type,
    }),
  });
}

/**
 * Every sensor type that appears in any room kind.
 *
 * Derived, so a type added to the taxonomy but never placed in a room shows up as a gap
 * rather than as a silent omission.
 *
 * @returns {string[]} the type ids
 */
export function placedTypes() {
  return [...new Set(ROOM_KINDS.flatMap((k) => k.types))];
}
