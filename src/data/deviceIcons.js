/**
 * deviceIcons.js — one mark per sensor type, for the room plan.
 *
 * **THE ICON IS THE TYPE; THE RING AND THE WORD ARE THE SEVERITY.** Twelve strokes on a
 * 24-unit square, drawn in the current text colour, so the same mark reads on a plan, in a
 * list and on a projector, and the two vocabularies — what a device is and how it is doing —
 * never borrow from each other.
 *
 * Authored data, in the data directory, with the same discipline the room kinds have: a type
 * with no icon fails the module at load rather than drawing as a blank badge, because a blank
 * badge looks exactly like a healthy quiet one.
 *
 * No camera is drawn here, because no camera exists in the model — `qa/no-camera-types.mjs`
 * holds the taxonomy to that and the icon set follows it.
 *
 * @module data/deviceIcons
 */

import { SENSOR_TYPES } from './taxonomy.js';

/**
 * Stroke paths on a 24 × 24 box, keyed by sensor type.
 * @type {Readonly<Record<string, string>>}
 */
export const DEVICE_ICONS = Object.freeze({
  // A bulb: the occupancy-linked light.
  'light-presence': 'M12 3a6 6 0 0 1 3.5 10.9V17h-7v-3.1A6 6 0 0 1 12 3z M9.5 20h5',
  // A bolt: the circuit clamp.
  'circuit-energy': 'M13 2 5 14h6l-1 8 8-12h-6l1-8z',
  // A doorway with a passage through it: the doorway counter.
  'people-count': 'M4 3h16v18H4z M8 12h8 M13 9l3 3-3 3',
  // A cubicle door with its indicator.
  'cubicle-occupancy': 'M6 3h12v18H6z M14 12h.01 M4 21h2 M18 21h2',
  // A dispenser on its bracket.
  'consumable-level': 'M9 3h6v4H9z M7 7h10v13H7z M7 14h10',
  // Air moving: the washroom air-quality sensor.
  'washroom-air': 'M3 8c3-3 6 3 9 0s6-3 9 0 M3 14c3-3 6 3 9 0s6-3 9 0 M3 20c3-3 6 3 9 0s6-3 9 0',
  // A cloud: carbon dioxide.
  'classroom-co2': 'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a3.5 3.5 0 0 1 0 9z',
  // A thermometer.
  'temp-humidity': 'M10 4a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z M12 9v6',
  // A drop: leak and flow.
  'water-flow': 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  // A door ajar beside its frame: the contact.
  'door-contact': 'M5 3h9v18H5z M14 5l5-2v18l-5-2 M9 12h.01',
  // A waveform: vibration.
  'asset-vibration': 'M3 12h3l2-6 3 12 3-9 2 3h5',
  // A bin with its lid.
  'bin-level': 'M5 6h14 M8 6V4h8v2 M7 6l1 14h8l1-14 M12 10v7',
});

/**
 * The id the plan's symbol for a type is drawn under.
 * @param {string} type the sensor type
 * @returns {string} the symbol id
 */
export function iconId(type) {
  return `icon-${type}`;
}

/**
 * Construction-time validation. Fails the MODULE, not the first draw.
 */
{
  const typeIds = new Set(SENSOR_TYPES.map((t) => t.id));
  for (const id of typeIds) {
    if (!DEVICE_ICONS[id]) throw new Error(`sensor type "${id}" has no icon`);
  }
  for (const id of Object.keys(DEVICE_ICONS)) {
    if (!typeIds.has(id)) throw new Error(`an icon is drawn for "${id}", which is not a sensor type`);
  }
}
