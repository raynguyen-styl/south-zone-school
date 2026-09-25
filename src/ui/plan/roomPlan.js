/**
 * roomPlan.js — one room, furnished, with every device drawn where it is fitted.
 *
 * **THE PLAN AN ENGINEER CAN POINT AT.** Walls from the cutter's polygon, a door on the
 * corridor side, furniture by the room's kind, and one marker per registered device at the
 * place a device of that type is installed — the door contact on the door, the cubicle
 * sensor on the cubicle, the ammonia sensor on the wall. Each marker is its type's icon in a
 * ring of its status, with a dot at its state's corner; its reading, its word and — for a
 * device that has stopped reporting — its missed count are in its card, one hover away. A
 * silent device shows no number anywhere.
 *
 * @module ui/plan/roomPlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import { furnish } from '../../platform/plan/furniture.js';
import { placeDevices } from '../../platform/plan/devicePlacement.js';
import { sensorTypeById } from '../../data/taxonomy.js';
import { iconId } from '../../data/deviceIcons.js';
import {
  el, extent, ringPath, root, round, viewBoxFor,
} from './svg.js';
import { createOverlay, pointMarker } from './markers.js';

/**
 * Builds one room.
 *
 * @param {object} spec what to draw
 * @param {Document} spec.doc the document
 * @param {object} spec.room the room
 * @param {object|null} spec.corridor the corridor on the same level, so the door faces it
 * @param {ReadonlyArray<object>} spec.devices the devices registered in the room
 * @param {(topic: string) => object|null} spec.readingOf what the store holds for a device
 * @param {(topic: string, type: string) => string} spec.statusOf a device's status
 * @param {string|null} spec.selectedDevice which device is selected, if any
 * @param {(deviceId: string) => void} spec.onOpen a device was activated
 * @returns {object} the plan
 */
export function buildRoomPlan({
  doc, room, corridor, devices, readingOf, statusOf, selectedDevice, onOpen,
}) {
  const furnished = furnish(room, { corridor });
  const points = placeDevices(devices, furnished);
  const viewBox = viewBoxFor(extent(room.polygon), 1.4);
  const svg = root(doc, viewBox, `${room.label}, room plan`);
  const overlay = createOverlay(doc, { viewBox });

  const d = ringPath(room.polygon, room.hole ?? null);
  svg.appendChild(el(doc, 'path', { class: 'plan__floor', d, 'fill-rule': 'evenodd' }));

  // Furniture under the walls, so a stroke never crosses a wall line.
  const furniture = el(doc, 'g', { class: 'plan__furniture' });
  for (const item of furnished.items) {
    if (item.shape === 'poly') {
      furniture.appendChild(el(doc, 'path', {
        class: 'plan__furn', 'data-kind': item.kind, d: ringPath(item.points),
      }));
    } else if (item.shape === 'circle') {
      furniture.appendChild(el(doc, 'circle', {
        class: 'plan__furn', 'data-kind': item.kind, cx: round(item.c[0]), cy: round(item.c[1]), r: item.r,
      }));
    } else {
      furniture.appendChild(el(doc, 'polyline', {
        class: 'plan__furnLine', 'data-kind': item.kind,
        points: item.points.map((p) => `${round(p[0])},${round(p[1])}`).join(' '),
      }));
    }
  }
  svg.appendChild(furniture);

  svg.appendChild(el(doc, 'path', { class: 'plan__wall', d, 'fill-rule': 'evenodd' }));

  // The door: a gap in the wall where the leaf swings.
  const { door, frame } = furnished;
  const gapA = [frame.origin[0] + frame.ux[0] * (door.u - 0.45), frame.origin[1] + frame.ux[1] * (door.u - 0.45)];
  const gapB = [frame.origin[0] + frame.ux[0] * (door.u + 0.45), frame.origin[1] + frame.ux[1] * (door.u + 0.45)];
  svg.appendChild(el(doc, 'line', {
    class: 'plan__doorGap', x1: round(gapA[0]), y1: round(gapA[1]), x2: round(gapB[0]), y2: round(gapB[1]),
  }));

  // --- the devices ------------------------------------------------------------------
  /** @type {Map<string, {marker: object, device: object, type: object}>} */
  const pins = new Map();
  const ordered = [...devices].sort((a, b) => a.id.localeCompare(b.id));
  for (const device of ordered) {
    const type = sensorTypeById(device.type);
    const face = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    face.setAttribute('class', 'marker__icon');
    face.setAttribute('viewBox', '0 0 24 24');
    face.setAttribute('aria-hidden', 'true');
    const use = doc.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#${iconId(device.type)}`);
    face.appendChild(use);
    const marker = pointMarker(doc, {
      kind: 'device',
      data: { device: device.id, type: device.type },
      face,
      onOpen: () => onOpen(device.id),
    });
    overlay.add(marker.element, points.get(device.id), { card: marker.card });
    pins.set(device.id, { marker, device, type });
  }

  const element = doc.createElement('div');
  element.className = 'planView';
  element.append(svg, overlay.element);

  /**
   * Writes every device's reading and status onto its marker.
   * @param {object} ctx the store
   * @param {(topic: string) => object|null} ctx.readingOf what the store holds
   * @param {(topic: string, type: string) => string} ctx.statusOf a device's status
   * @param {string|null} [ctx.selectedDevice] which device is selected
   * @returns {void}
   */
  function update(ctx) {
    const selected = ctx.selectedDevice === undefined ? selectedDevice : ctx.selectedDevice;
    for (const pin of pins.values()) {
      const status = ctx.statusOf(pin.device.topic, pin.device.type);
      const held = ctx.readingOf(pin.device.topic);
      const shown = readingText(pin.type, status, held);
      const reading = status === STATUS.NO_DATA ? null : readingLine(status, held, shown, pin.type);
      pin.marker.update({
        status,
        dots: true,
        counts: {
          critical: status === STATUS.CRITICAL ? 1 : 0,
          warning: status === STATUS.WARNING ? 1 : 0,
          stale: status === STATUS.STALE ? 1 : 0,
        },
        selected: pin.device.id === selected,
        card: {
          name: pin.type.label,
          // THE OPERATOR'S NAME FOR IT, where it has one, before the room it is in.
          meta: [pin.device.label, room.label].filter(Boolean).join(' · '),
          lines: [reading],
        },
        label: `${pin.type.label}${pin.device.label ? `, ${pin.device.label}` : ''}. ${shown}. `
          + `${STATUS_WORDS[status]}. Select it.`,
      });
    }
  }
  update({ readingOf, statusOf, selectedDevice });

  return {
    element,
    update,
    mount: () => overlay.mount(),
    destroy: () => overlay.destroy(),
    targetOf: () => null,
  };
}

/**
 * What a device's card says about its reading.
 * @param {string} status the device's status
 * @param {object|null} held what the store holds
 * @param {string} shown the reading as text
 * @param {object} type the sensor type
 * @returns {string} the line
 */
function readingLine(status, held, shown, type) {
  if (status === STATUS.STALE) {
    const missed = held?.missedReports ?? 0;
    return `${missed} report${missed === 1 ? '' : 's'} missed — no reading`;
  }
  // EVERY VALUE A DEVICE REPORTS, as the panel lists them: a door contact is open and held
  // open, and a bare "0" says neither.
  const entries = Object.entries(held?.values ?? {});
  if (entries.length < 2) return shown;
  return entries
    .map(([k, v]) => `${k.replace(/_/g, ' ')} ${typeof v === 'number' ? v.toFixed(type.dp) : v}`)
    .join(' · ');
}

/**
 * A reading, as text.
 *
 * **NEVER A NUMBER FOR A SILENT DEVICE.** Not the last one in grey, not a zero, not a dash
 * that could be read as one: the count of missed reports, which is what the platform
 * actually knows.
 *
 * @param {object} type the sensor type
 * @param {string} status the device's status
 * @param {object|null} held what the store holds
 * @returns {string} the text
 */
export function readingText(type, status, held) {
  if (status === STATUS.STALE) return `${held?.missedReports ?? 0} missed`;
  if (!held || held.values === null) return 'no report yet';
  const entries = Object.entries(held.values);
  if (entries.length === 0) return 'no reading';
  if (type.kind === 'discrete') return String(entries[0][1]).replace(/-/g, ' ');
  const [, value] = entries[0];
  const unit = type.unit ? ` ${type.unit}` : '';
  return `${Number(value).toFixed(type.dp)}${unit}`;
}
