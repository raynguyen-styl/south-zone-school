/**
 * deviceMark.js — a sensor type, marked the way the room plan marks its devices.
 *
 * **ONE MARK FOR A TYPE, WHEREVER IT APPEARS.** The room plan draws a device as its type's
 * icon in a ring coloured by its status, with its state at a badge's corner. The Devices tab
 * draws a type — a group of those devices — as the same icon in the same ring, coloured by the
 * worst status among them, with the same count badges. A reader who has seen a washroom's air
 * sensor on its wall recognises its group in the list without reading its name.
 *
 * The icon is drawn inline from the taxonomy's paths rather than through a `<use>`, because
 * the Devices tab has no plan on screen to carry the symbols.
 *
 * @module ui/deviceMark
 */

import { DEVICE_ICONS } from '../data/deviceIcons.js';
import { badgeNodes } from './plan/markers.js';

const NS = 'http://www.w3.org/2000/svg';

/**
 * A sensor type's icon, as the room plan draws it.
 * @param {Document} doc the document
 * @param {string} typeId the sensor type
 * @returns {SVGSVGElement} the icon
 */
export function typeIcon(doc, typeId) {
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'marker__icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS(NS, 'path');
  path.setAttribute('class', 'plan__iconPath');
  path.setAttribute('d', DEVICE_ICONS[typeId]);
  svg.appendChild(path);
  return svg;
}

/**
 * A type's mark: its icon in a status ring, with the counts of what is open as badges.
 * @param {Document} doc the document
 * @param {object} spec what it marks
 * @param {string} spec.typeId the sensor type
 * @param {string} spec.status the worst status among the devices counted
 * @param {{critical?: number, stale?: number, warning?: number}|null} spec.counts what is open
 * @returns {HTMLElement} the mark
 */
export function deviceMark(doc, { typeId, status, counts }) {
  const mark = doc.createElement('span');
  mark.className = 'deviceMark';
  mark.dataset.status = status;
  mark.setAttribute('aria-hidden', 'true');
  const disc = doc.createElement('span');
  disc.className = 'marker__disc';
  disc.appendChild(typeIcon(doc, typeId));
  const badges = doc.createElement('span');
  badges.className = 'marker__badges';
  badges.append(...badgeNodes(doc, counts));
  mark.append(disc, badges);
  return mark;
}
