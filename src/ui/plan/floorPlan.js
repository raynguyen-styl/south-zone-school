/**
 * floorPlan.js — one level of one block.
 *
 * **ONE FLOOR AT A TIME, EVERY ROOM ON IT.** The block's outline with its courtyard cut out,
 * and the level's rooms from the cutter, tinted by the store's roll-up: NORMAL quiet on the
 * slab, CRITICAL and WARNING in their tint, STALE hatched, a room with no device drawn sunken
 * with a dashed edge. What is open in a room is badges at its centre; its name, its kind and
 * what is open in words are one hover away. Every room is a control, and activating it opens
 * it.
 *
 * The floor picker is not here: it is HTML, above the drawing, so it is a real set of buttons.
 *
 * @module ui/plan/floorPlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import {
  control, el, extent, ringPath, root, viewBoxFor,
} from './svg.js';
import {
  areaBadges, countsInWords, createOverlay, quietLine,
} from './markers.js';

/**
 * Builds one floor.
 *
 * @param {object} spec what to draw
 * @param {Document} spec.doc the document
 * @param {object} spec.block the block
 * @param {ReadonlyArray<[number, number]>} spec.outline the block's outline, metres
 * @param {ReadonlyArray<[number, number]>|null} spec.courtyard a courtyard it wraps, if any
 * @param {ReadonlyArray<object>} spec.rooms this level's rooms
 * @param {(roomId: string) => object|null} spec.statusOf a room's roll-up node
 * @param {(roomId: string) => void} spec.onOpen a room was activated
 * @returns {object} the plan
 */
export function buildFloorPlan({
  doc, block, outline, courtyard, rooms, statusOf, onOpen,
}) {
  // **FRAMED TO THE BLOCK'S ROOMS, NOT TO THE BUILDING.** Two blocks can share one outline
  // — a wing along the top of a main building that also holds a well block — and a floor
  // plan fitted to the whole outline draws the wing's rooms as a strip too small to see.
  // The outline is still drawn, as context, and whatever of it lies outside the frame is
  // simply not seen.
  const roomPoints = rooms.flatMap((r) => r.polygon);
  const viewBox = viewBoxFor(extent(roomPoints.length > 0 ? roomPoints : outline), 4);
  const svg = root(doc, viewBox, `${block.label}, floor plan`);
  const overlay = createOverlay(doc, { viewBox });
  svg.appendChild(el(doc, 'path', {
    class: 'plan__outline', d: ringPath(outline, courtyard ?? null), 'fill-rule': 'evenodd',
  }));

  /** @type {Map<string, {g: SVGElement, hatch: SVGElement, badges: object, room: object}>} */
  const cells = new Map();
  let latest = statusOf;
  // Circulation first, so a corridor never paints over a room.
  const ordered = [...rooms].sort((a, b) => Number(b.kind === 'corridor') - Number(a.kind === 'corridor'));
  for (const room of ordered) {
    const g = el(doc, 'g', {
      class: 'plan__room', 'data-room': room.id, 'data-kind': room.kind,
    });
    const d = ringPath(room.polygon, room.hole ?? null);
    g.appendChild(el(doc, 'path', { class: 'plan__roomFill', d, 'fill-rule': 'evenodd' }));
    const hatch = el(doc, 'path', { class: 'plan__roomHatch', d, 'fill-rule': 'evenodd' });
    g.appendChild(hatch);
    control(g, '', () => onOpen(room.id));
    svg.appendChild(g);

    const badges = areaBadges(doc);
    overlay.add(badges.element, room.anchor);
    overlay.describe(g, room.anchor, () => {
      const node = latest(room.id);
      const status = statusFor(room, node);
      return {
        name: room.label,
        meta: `Level ${room.level} · ${room.kind.replace(/-/g, ' ')} · ${room.area} m²`,
        status,
        counts: node,
        quiet: status === STATUS.NOT_INSTRUMENTED ? 'Not instrumented' : quietLine(status),
      };
    });
    cells.set(room.id, {
      g, hatch, badges, room,
    });
  }

  const element = doc.createElement('div');
  element.className = 'planView';
  element.append(svg, overlay.element);

  /**
   * Writes every room's status onto it.
   * @param {{statusOf: (roomId: string) => object|null}} ctx the roll-up
   * @returns {void}
   */
  function update(ctx) {
    latest = ctx.statusOf;
    for (const cell of cells.values()) {
      const node = ctx.statusOf(cell.room.id);
      const status = statusFor(cell.room, node);
      cell.g.dataset.status = status;
      cell.hatch.style.display = status === STATUS.STALE ? '' : 'none';
      cell.badges.update(node);
      const open = countsInWords(node);
      cell.g.setAttribute('aria-label', `${cell.room.label}. ${STATUS_WORDS[status]}`
        + `${open ? `: ${open}` : ''}. Open it.`);
    }
  }
  update({ statusOf });

  return {
    element,
    update,
    mount: () => overlay.mount(),
    destroy: () => overlay.destroy(),
    /**
     * A room's drawing, for the zoom.
     * @param {string} id the room
     * @returns {Element|null} its group
     */
    targetOf: (id) => cells.get(id)?.g ?? null,
  };
}

/**
 * A room's status: the roll-up's, or what the platform knows when there is none.
 * @param {object} room the room
 * @param {object|null} node its roll-up node
 * @returns {string} the status
 */
function statusFor(room, node) {
  return node?.status ?? (room.instrumented === false ? STATUS.NOT_INSTRUMENTED : STATUS.NO_DATA);
}

/**
 * The state of each level of a block, for the picker.
 * @param {object} block the block
 * @param {ReadonlyArray<object>} rooms every room in the block
 * @param {(roomId: string) => object|null} statusOf a room's roll-up node
 * @param {(statuses: string[]) => string} worst the roll-up's own ordering
 * @returns {Array<{level: number, status: string, rooms: number, critical: number, warning: number, stale: number}>} one entry per level
 */
export function levelsOf(block, rooms, statusOf, worst) {
  const out = [];
  for (let level = 1; level <= block.floors; level += 1) {
    const mine = rooms.filter((r) => r.blockId === block.id && r.level === level);
    const nodes = mine.map((r) => statusOf(r.id)).filter(Boolean);
    const statuses = nodes.map((n) => n.status);
    out.push({
      level,
      status: statuses.length > 0 ? worst(statuses) : STATUS.NO_DATA,
      rooms: mine.length,
      critical: nodes.reduce((n, x) => n + (x.critical ?? 0), 0),
      warning: nodes.reduce((n, x) => n + (x.warning ?? 0), 0),
      stale: nodes.reduce((n, x) => n + (x.stale ?? 0), 0),
    });
  }
  return out;
}
