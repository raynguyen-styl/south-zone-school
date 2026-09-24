/**
 * devicePlacement.js — where in a room each device is installed.
 *
 * **A SENSOR IS DRAWN WHERE A SENSOR IS FITTED.** A door contact is on the door, a people
 * counter is over the doorway, a cubicle sensor is on the cubicle, a dispenser sensor is at
 * the basins, a vibration sensor is on the pump, a light sensor is on the ceiling in the
 * middle of the room and everything else is on a wall. A plan that scatters markers at
 * random is a plan the conversation *which sensor is that* cannot happen on.
 *
 * **NO TWO DEVICES SHARE A POINT.** Placement is greedy in a stable order with a minimum
 * separation, and a device whose preferred anchor is taken moves to the next kind of anchor
 * rather than onto its neighbour. Falling back to a wall slot is fine; falling back to the
 * same point as another device is a defect, because two icons drawn on top of each other
 * read as one device.
 *
 * Pure: the same devices in the same furnished room place identically every time.
 *
 * @module platform/plan/devicePlacement
 */

import { SENSOR_TYPES } from '../../data/taxonomy.js';
import { dist, toWorld } from './furniture.js';

/**
 * Where a device of each type prefers to be, in order. The last resort for every type is
 * a wall slot, then the middle of the room.
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
export const PLACEMENT = Object.freeze({
  'light-presence': Object.freeze(['centre', 'wall']),
  'circuit-energy': Object.freeze(['switchboard', 'wall']),
  'people-count': Object.freeze(['inside', 'wall']),
  'cubicle-occupancy': Object.freeze(['cubicles', 'wall']),
  'consumable-level': Object.freeze(['basins', 'wall']),
  'washroom-air': Object.freeze(['wall']),
  'classroom-co2': Object.freeze(['wall']),
  'temp-humidity': Object.freeze(['wall']),
  'water-flow': Object.freeze(['basins', 'plant', 'wall']),
  'door-contact': Object.freeze(['door', 'wall']),
  'asset-vibration': Object.freeze(['plant', 'wall']),
  'bin-level': Object.freeze(['bins', 'wall']),
});

/** How close two devices may be drawn, metres. An icon and its two-line label need this much. */
const SEPARATION = 1.4;

/**
 * Places every device in a furnished room.
 *
 * @param {ReadonlyArray<{id: string, type: string}>} devices the registered devices
 * @param {import('./furniture.js').Furnished} furnished the room, furnished
 * @param {object} [options] options
 * @param {number} [options.separation] how close two devices may be, metres
 * @returns {Map<string, [number, number]>} device id → point, metres
 */
export function placeDevices(devices, furnished, { separation = SEPARATION } = {}) {
  const { anchors, frame } = furnished;
  const used = [];
  const out = new Map();
  const free = (p) => used.every((q) => dist(p, q) >= separation);

  /** The candidate points of one anchor kind, always as a list. */
  const candidates = (kind) => {
    const value = anchors[kind];
    if (!value) return [];
    return Array.isArray(value[0]) ? value : [value];
  };

  // **THE MOST PARTICULAR DEVICE PLACES FIRST.** A door contact has one place to be; an
  // air-quality sensor has any wall. Placing the one-place devices before the any-wall ones
  // is what stops a wall slot beside the door taking the door away from the contact. Ties
  // break on id, so the order is stable.
  const particularity = (device) => (PLACEMENT[device.type] ?? ['wall']).indexOf('wall');
  const ordered = [...devices].sort((a, b) => (
    particularity(a) - particularity(b) || a.id.localeCompare(b.id)
  ));
  ordered.forEach((device, index) => {
    const preference = PLACEMENT[device.type] ?? ['wall'];
    let chosen = null;
    for (const kind of [...preference, 'wall', 'centre']) {
      chosen = candidates(kind).find(free) ?? null;
      if (chosen) break;
    }
    if (!chosen) {
      // Every anchor is taken. Walk into the room from the door in device order, so the
      // last two devices in a crowded cupboard still do not share a point.
      chosen = toWorld(frame, furnished.door.u + (index % 2 === 0 ? 0.6 : -0.6), 1.4 + Math.floor(index / 2) * separation);
    }
    used.push(chosen);
    out.set(device.id, chosen);
  });
  return out;
}

/**
 * Construction-time validation: every sensor type has a placement, and every placement
 * names a type. A type with no placement would fall through to a wall slot silently, which
 * is a defect nobody would notice until the wrong sensor was on the wrong wall in the room.
 */
{
  const typeIds = new Set(SENSOR_TYPES.map((t) => t.id));
  for (const id of typeIds) {
    if (!PLACEMENT[id]) throw new Error(`sensor type "${id}" has no placement rule`);
  }
  for (const id of Object.keys(PLACEMENT)) {
    if (!typeIds.has(id)) throw new Error(`placement names "${id}", which is not a sensor type`);
  }
}
