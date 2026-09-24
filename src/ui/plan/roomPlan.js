/**
 * roomPlan.js — one room, furnished, with every device drawn where it is fitted.
 *
 * **THE PLAN AN ENGINEER CAN POINT AT.** Walls from the cutter's polygon, a door on the
 * corridor side, furniture by the room's kind, and one icon per registered device at the
 * place a device of that type is installed — the door contact on the door, the cubicle
 * sensor on the cubicle, the ammonia sensor on the wall. Each icon carries its severity as a
 * ring and as a word, and a device that has stopped reporting carries STALE and its missed
 * count and no number at all.
 *
 * **THE LAYOUT IS GENERATED AND THE SURFACE SAYS SO** — the caption is the dashboard's, on
 * the stage above this drawing.
 *
 * @module ui/plan/roomPlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import { furnish } from '../../platform/plan/furniture.js';
import { placeDevices } from '../../platform/plan/devicePlacement.js';
import { sensorTypeById } from '../../data/taxonomy.js';
import { iconId } from '../../data/deviceIcons.js';
import {
  control, el, extent, inspect, ringPath, root, round, text, viewBoxFor,
} from './svg.js';

const PIN_R = 0.55;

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
 * @param {string|null} spec.inspected which device's detail is open, if any
 * @param {(deviceId: string) => void} spec.onOpen a device was activated
 * @param {(deviceId: string) => void} spec.onInspect a device's inspect control was activated
 * @returns {{element: SVGSVGElement, update: (ctx: {readingOf: Function, statusOf: Function}) => void}} the plan
 */
export function buildRoomPlan({
  doc, room, corridor, devices, readingOf, statusOf, selectedDevice, inspected, onOpen, onInspect,
}) {
  const furnished = furnish(room, { corridor });
  const points = placeDevices(devices, furnished);
  const svg = root(doc, viewBoxFor(extent(room.polygon), 1.4), `${room.label}, room plan`);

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
  /** @type {Map<string, {g: SVGElement, ring: SVGElement, word: SVGElement, reading: SVGElement, title: SVGElement, device: object}>} */
  const pins = new Map();
  const ordered = [...devices].sort((a, b) => a.id.localeCompare(b.id));
  for (const device of ordered) {
    const type = sensorTypeById(device.type);
    const [x, y] = points.get(device.id);
    const g = el(doc, 'g', {
      class: 'devicePin', 'data-device': device.id, 'data-type': device.type,
      transform: `translate(${round(x)} ${round(y)})`,
      'aria-selected': String(device.id === selectedDevice || device.id === inspected),
    });
    const ring = el(doc, 'circle', { class: 'devicePin__ring', r: PIN_R });
    g.appendChild(ring);
    g.appendChild(el(doc, 'use', {
      href: `#${iconId(device.type)}`, class: 'devicePin__icon',
      x: -PIN_R * 0.62, y: -PIN_R * 0.62, width: PIN_R * 1.24, height: PIN_R * 1.24,
    }));
    const word = text(doc, 0, PIN_R + 0.4, '', { cls: 'plan__word devicePin__word', size: 0.28 });
    g.appendChild(word);
    const reading = text(doc, 0, PIN_R + 0.72, '', { cls: 'devicePin__reading', size: 0.27 });
    g.appendChild(reading);
    const title = el(doc, 'title');
    g.appendChild(title);
    control(g, '', () => onOpen(device.id));
    g.appendChild(inspect(doc, PIN_R + 0.2, -PIN_R - 0.05, 0.26, `${type.label} — what it reads and what it is judged against`, () => onInspect(device.id)));
    svg.appendChild(g);
    pins.set(device.id, {
      g, ring, word, reading, title, device, type,
    });
  }

  /**
   * Writes every device's reading and status onto its icon.
   * @param {{readingOf: (topic: string) => object|null, statusOf: (topic: string, type: string) => string}} ctx the store
   * @returns {void}
   */
  function update(ctx) {
    for (const pin of pins.values()) {
      const status = ctx.statusOf(pin.device.topic, pin.device.type);
      const held = ctx.readingOf(pin.device.topic);
      pin.g.dataset.status = status;
      pin.ring.dataset.status = status;
      pin.word.dataset.status = status;
      pin.word.textContent = STATUS_WORDS[status].toUpperCase();
      const shown = readingText(pin.type, status, held);
      pin.reading.textContent = shown;
      pin.reading.dataset.absent = String(status === STATUS.STALE || !held || held.values === null);
      pin.title.textContent = `${pin.type.label} · ${shown} · ${STATUS_WORDS[status]}`;
      pin.g.setAttribute('aria-label', `${pin.type.label}. ${shown}. ${STATUS_WORDS[status]}. Select it.`);
    }
  }
  update({ readingOf, statusOf });

  return { element: svg, update };
}

/**
 * A reading, as the plan prints it under the icon.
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
