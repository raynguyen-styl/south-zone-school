/**
 * devicePalette.js — the twelve sensor types, to be dragged onto a room.
 *
 * **FITTING A SCHOOL IS DRAGGING A SENSOR ONTO THE ROOM IT GOES IN.** A school onboarded from its
 * floor plan file has rooms and no device; the presenter opens a level or a room and drags types
 * from here onto the plan. The drop is the room panel's own add — the same `addDevice` command,
 * the same checks in whichever host applies it — so this module decides nothing: it offers the
 * types and names the one being dragged.
 *
 * **NOT ONLY BY DRAGGING** (WCAG 2.2 SC 2.5.7). At a room every entry is also a button that
 * fits its type to the room on screen. At a level the entries are drag handles, and the panel
 * says that opening a room fits a device without dragging.
 *
 * Shown for any school that is online, because a view that asked which school had just been
 * uploaded would be exactly the special case rule 3 forbids.
 *
 * @module ui/devicePalette
 */

import { roomKind } from '../data/registry.js';
import { SENSOR_TYPES } from '../data/taxonomy.js';
import { STATUS } from '../platform/rollup.js';
import { deviceMark } from './deviceMark.js';

/** The drag carries a sensor type id under this media type, and nothing else accepts it. */
export const DRAG_TYPE = 'application/x-szs-sensor-type';

/**
 * Whether a drag carries a sensor type. During `dragover` only the media types are readable.
 * @param {DataTransfer|null} transfer the drag
 * @returns {boolean} yes
 */
export function carriesType(transfer) {
  return Boolean(transfer && [...transfer.types].includes(DRAG_TYPE));
}

/**
 * The sensor type a drop carries, or null.
 * @param {DataTransfer|null} transfer the drop
 * @returns {string|null} the type id
 */
export function typeOfDrop(transfer) {
  if (!carriesType(transfer)) return null;
  const id = transfer.getData(DRAG_TYPE);
  return SENSOR_TYPES.some((t) => t.id === id) ? id : null;
}

/**
 * Builds the palette.
 *
 * @param {Document} doc the document
 * @param {object} spec what it offers
 * @param {object|null} spec.room the room on screen, or null at a level
 * @param {ReadonlyArray<string>} spec.installed the types that room already holds
 * @param {(typeId: string) => void} spec.onFit fits a type to the room on screen
 * @param {{text: string, refused: boolean}|null} spec.note what the last fit said
 * @returns {HTMLElement} the palette
 */
export function devicePalette(doc, {
  room, installed, onFit, note,
}) {
  const box = doc.createElement('section');
  box.className = 'palette';
  box.setAttribute('aria-label', 'Fit a device');

  const head = doc.createElement('h3');
  head.className = 'palette__title';
  head.textContent = 'Fit a device';
  const hint = doc.createElement('p');
  hint.className = 'palette__hint';
  hint.textContent = room
    ? `Drag a type onto the room plan, or choose one, to fit it to ${room.label}.`
    : 'Drag a type onto a room on the plan. Opening a room fits one without dragging.';
  box.append(head, hint);

  // At a room, the types its kind reports come first; at a level, the taxonomy's order.
  const suited = room ? roomKind(room.kind).types : [];
  const types = [
    ...SENSOR_TYPES.filter((t) => suited.includes(t.id)),
    ...SENSOR_TYPES.filter((t) => !suited.includes(t.id)),
  ];

  const list = doc.createElement('ul');
  list.className = 'palette__list';
  for (const type of types) {
    const fitted = Boolean(room) && installed.includes(type.id);
    const li = doc.createElement('li');
    const item = doc.createElement(room ? 'button' : 'span');
    item.className = 'palette__item';
    item.dataset.type = type.id;
    item.dataset.fitted = String(fitted);
    item.dataset.suited = String(suited.includes(type.id));
    if (room) {
      item.type = 'button';
      item.disabled = fitted;
      item.setAttribute('aria-label', fitted
        ? `${type.label}: already fitted to ${room.label}`
        : `Fit a ${type.label.toLowerCase()} to ${room.label}`);
      item.addEventListener('click', () => onFit(type.id));
    } else {
      item.title = `Drag onto a room to fit a ${type.label.toLowerCase()}`;
    }
    if (!fitted) {
      item.draggable = true;
      item.addEventListener('dragstart', (event) => {
        event.dataTransfer.setData(DRAG_TYPE, type.id);
        event.dataTransfer.setData('text/plain', type.label);
        event.dataTransfer.effectAllowed = 'copy';
        item.dataset.dragging = 'true';
      });
      item.addEventListener('dragend', () => {
        delete item.dataset.dragging;
      });
    }
    item.append(
      deviceMark(doc, { typeId: type.id, status: STATUS.NOT_INSTRUMENTED, counts: null }),
      text(doc, 'palette__name', type.label),
    );
    if (fitted) item.append(text(doc, 'palette__word', 'Fitted'));
    li.appendChild(item);
    list.appendChild(li);
  }
  box.appendChild(list);

  // THE LAST FIT, IN WORDS — which room it went to, or the platform's own reason it did not.
  const status = doc.createElement('p');
  status.className = 'palette__status';
  status.setAttribute('role', 'status');
  if (note) {
    status.textContent = note.text;
    status.dataset.refused = String(note.refused);
  }
  box.appendChild(status);
  return box;
}

/**
 * A span of text.
 * @param {Document} doc the document
 * @param {string} className its class
 * @param {string} content its text
 * @returns {HTMLElement} the span
 */
function text(doc, className, content) {
  const span = doc.createElement('span');
  span.className = className;
  span.textContent = content;
  return span;
}
