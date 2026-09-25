/**
 * devices.js — adding, editing and removing a device in a school that is online.
 *
 * **THE SAME CHECKS IN BOTH HOSTS.** The browser applies these in Demo and the API applies them
 * in Live, from this one file, so the two refuse the same things for the same reasons — and a
 * client that skipped its own checks gets nothing past the API.
 *
 * **ONE DEVICE PER TYPE PER ROOM IS THE TOPIC CONTRACT, NOT A FORM RULE.** A topic names the
 * school, the building, the room and the type; two devices of one type in one room would publish
 * on one topic and the estate could no longer tell them apart. So an addition of a type the room
 * already holds is refused, and a device's type and room are never edited — they are its name.
 *
 * **A REFUSAL IS A VERDICT, NOT A THROW.** A person choosing a rating that is out of bounds is a
 * normal afternoon, and the panel says why in a sentence.
 *
 * **NOTHING HERE MUTATES.** Every change returns a new frozen registry; the platform swaps it in.
 * Pure: no clock, no document, no view.
 *
 * @module platform/devices
 */

import { DEVICE_LABEL_MAX, DEVICE_SETTINGS } from '../data/registry.js';
import { sensorTypeById } from '../data/taxonomy.js';
import { deviceFor } from './registry.js';

/** Characters a label may not carry: the control range, which no screen can draw. */
const CONTROL = /[\u0000-\u001f\u007f]/;

/**
 * A refusal.
 * @param {string} sentence why
 * @returns {{ok: false, sentence: string}} the verdict
 */
function refuse(sentence) {
  return { ok: false, sentence };
}

/**
 * A label, tidied, or a refusal.
 * @param {unknown} raw what was sent
 * @returns {{ok: true, label: string|null}|{ok: false, sentence: string}} the label
 */
export function cleanLabel(raw) {
  if (raw === undefined || raw === null) return { ok: true, label: null };
  if (typeof raw !== 'string') return refuse('A label must be text.');
  const label = raw.trim().replace(/\s+/g, ' ');
  if (CONTROL.test(label)) return refuse('A label may not carry control characters.');
  if (label.length > DEVICE_LABEL_MAX) {
    return refuse(`A label may be at most ${DEVICE_LABEL_MAX} characters.`);
  }
  return { ok: true, label: label || null };
}

/**
 * A type's settings, checked against what the type declares, or a refusal.
 * @param {object} type the sensor type
 * @param {unknown} raw what was sent
 * @returns {{ok: true, device: Record<string, number>, room: Record<string, number>}|{ok: false, sentence: string}} the settings, split by scope
 */
export function cleanSettings(type, raw) {
  const out = { ok: true, device: {}, room: {} };
  if (raw === undefined || raw === null) return out;
  if (typeof raw !== 'object' || Array.isArray(raw)) return refuse('Settings must be named values.');
  const declared = DEVICE_SETTINGS[type.id] ?? [];
  for (const [key, value] of Object.entries(raw)) {
    const setting = declared.find((s) => s.key === key);
    if (!setting) return refuse(`A ${type.label.toLowerCase()} has no setting called "${String(key).slice(0, 24)}".`);
    const n = Number(value);
    if (!Number.isInteger(n)) return refuse(`${setting.label} must be a whole number of ${setting.unit}.`);
    if (n < setting.min || n > setting.max) {
      return refuse(`${setting.label} must be between ${setting.min} and ${setting.max} ${setting.unit}.`);
    }
    out[setting.scope][key] = n;
  }
  return out;
}

/**
 * A sensor type from a request, or null.
 * @param {unknown} id what was sent
 * @returns {object|null} the type
 */
function typeOf(id) {
  if (typeof id !== 'string') return null;
  try {
    return sensorTypeById(id);
  } catch {
    return null;
  }
}

/**
 * The registry with new rooms and devices, each room's `instrumented` following whether it
 * holds a device.
 * @param {Readonly<object>} registry the registry
 * @param {ReadonlyArray<object>} rooms the rooms
 * @param {ReadonlyArray<object>} devices the devices
 * @returns {Readonly<object>} the registry
 */
function rebuild(registry, rooms, devices) {
  const holding = new Set(devices.map((d) => d.roomId));
  const nextRooms = rooms.map((r) => (r.instrumented === holding.has(r.id)
    ? r
    : Object.freeze({ ...r, instrumented: holding.has(r.id) })));
  return Object.freeze({
    ...registry,
    rooms: Object.freeze(nextRooms),
    devices: Object.freeze([...devices]),
  });
}

/**
 * Applies a room-scoped setting: the room and every device in it carry the new figure.
 * @param {Readonly<object>} registry the registry
 * @param {string} roomId the room
 * @param {Record<string, number>} roomSettings what changes on the room
 * @returns {{rooms: Array<object>, devices: Array<object>}} the rooms and devices
 */
function withRoomSettings(registry, roomId, roomSettings) {
  if (Object.keys(roomSettings).length === 0) {
    return { rooms: [...registry.rooms], devices: [...registry.devices] };
  }
  const rooms = registry.rooms.map((r) => (r.id === roomId ? Object.freeze({ ...r, ...roomSettings }) : r));
  const devices = registry.devices.map((d) => (d.roomId === roomId ? Object.freeze({ ...d, ...roomSettings }) : d));
  return { rooms, devices };
}

/**
 * Adds a device to a room.
 * @param {Readonly<object>} registry the school's registry
 * @param {object} args what was sent
 * @returns {object} the verdict, carrying the new registry and the device
 */
export function addDevice(registry, args = {}) {
  const room = registry.rooms.find((r) => r.id === args.roomId);
  if (!room) return refuse('That room is not in this school.');
  const type = typeOf(args.type);
  if (!type) return refuse('That is not a sensor type this platform knows.');
  if (registry.devices.some((d) => d.roomId === room.id && d.type === type.id)) {
    return refuse(`${room.label} already has a ${type.label.toLowerCase()}. A room holds one of `
      + 'each type, because the room and the type together name its topic.');
  }
  const label = cleanLabel(args.label);
  if (!label.ok) return label;
  const settings = cleanSettings(type, args.settings);
  if (!settings.ok) return settings;

  const { rooms, devices } = withRoomSettings(registry, room.id, settings.room);
  const fitted = rooms.find((r) => r.id === room.id);
  const device = deviceFor({
    campusId: registry.campusId, room: fitted, type: type.id, label: label.label, settings: settings.device,
  });
  return { ok: true, registry: rebuild(registry, rooms, [...devices, device]), device };
}

/**
 * Edits a device's label and settings. Its type and room are its identity and do not change.
 * @param {Readonly<object>} registry the school's registry
 * @param {object} args what was sent
 * @returns {object} the verdict, carrying the new registry and the device
 */
export function editDevice(registry, args = {}) {
  const device = registry.devices.find((d) => d.id === args.deviceId);
  if (!device) return refuse('That device is not in this school.');
  const type = sensorTypeById(device.type);
  const label = 'label' in args ? cleanLabel(args.label) : { ok: true, label: device.label ?? null };
  if (!label.ok) return label;
  const settings = cleanSettings(type, args.settings);
  if (!settings.ok) return settings;

  const { rooms, devices } = withRoomSettings(registry, device.roomId, settings.room);
  const current = devices.find((d) => d.id === device.id);
  const edited = Object.freeze({ ...current, ...settings.device, label: label.label });
  const next = devices.map((d) => (d.id === device.id ? edited : d));
  return { ok: true, registry: rebuild(registry, rooms, next), device: edited };
}

/**
 * Removes a device. Its alarm, if any, clears through the rule engine on the next report.
 * @param {Readonly<object>} registry the school's registry
 * @param {object} args what was sent
 * @returns {object} the verdict, carrying the new registry and the device removed
 */
export function removeDevice(registry, args = {}) {
  const device = registry.devices.find((d) => d.id === args.deviceId);
  if (!device) return refuse('That device is not in this school.');
  const devices = registry.devices.filter((d) => d.id !== device.id);
  return { ok: true, registry: rebuild(registry, [...registry.rooms], devices), device };
}
