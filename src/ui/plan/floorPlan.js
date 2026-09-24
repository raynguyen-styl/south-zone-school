/**
 * floorPlan.js — one level of one block.
 *
 * **ONE FLOOR AT A TIME, EVERY ROOM ON IT, EACH WITH ITS WORD.** The block's outline with
 * its courtyard cut out, and the level's rooms from the cutter, tinted by the store's roll-up:
 * NORMAL quiet on the slab, CRITICAL and WARNING in their tint, STALE hatched, a room with no
 * device drawn sunken with a dashed edge and told as not instrumented. Every room is a
 * control with two gestures — its body opens it, its mark inspects it — and every status is
 * a word in document text as well as a colour.
 *
 * The floor picker is not here: it is HTML, above the drawing, so it is a real set of buttons.
 *
 * @module ui/plan/floorPlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import {
  control, el, extent, inspect, ringPath, root, text, viewBoxFor,
} from './svg.js';

/** Below this floor area the room shows its code only; below half of it, nothing but a title. */
const LABEL_AREA = 20;
/** The longest severity word a room can carry, in characters, so the label is sized once. */
const LONGEST_WORD = Math.max(...Object.values(STATUS_WORDS).map((w) => w.length));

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
 * @param {string|null} spec.selectedRoom which room is selected, if any
 * @param {string|null} spec.inspected which room's detail is open, if any
 * @param {(roomId: string) => void} spec.onOpen a room was activated
 * @param {(roomId: string) => void} spec.onInspect a room's inspect control was activated
 * @returns {{element: SVGSVGElement, update: (ctx: {statusOf: (roomId: string) => object|null}) => void}} the plan
 */
export function buildFloorPlan({
  doc, block, outline, courtyard, rooms, statusOf, selectedRoom, inspected, onOpen, onInspect,
}) {
  // **FRAMED TO THE BLOCK'S ROOMS, NOT TO THE BUILDING.** Two blocks can share one outline
  // — a wing along the top of a main building that also holds a well block — and a floor
  // plan fitted to the whole outline draws the wing's rooms as a strip too small to name.
  // The outline is still drawn, as context, and whatever of it lies outside the frame is
  // simply not seen.
  const roomPoints = rooms.flatMap((r) => r.polygon);
  const svg = root(doc, viewBoxFor(extent(roomPoints.length > 0 ? roomPoints : outline), 4), `${block.label}, floor plan`);
  svg.appendChild(el(doc, 'path', {
    class: 'plan__outline', d: ringPath(outline, courtyard ?? null), 'fill-rule': 'evenodd',
  }));

  /** @type {Map<string, {g: SVGElement, word: SVGElement|null, hatch: SVGElement}>} */
  const cells = new Map();
  // Circulation first, so a corridor never paints over a room's label.
  const ordered = [...rooms].sort((a, b) => Number(b.kind === 'corridor') - Number(a.kind === 'corridor'));
  for (const room of ordered) {
    const g = el(doc, 'g', {
      class: 'plan__room', 'data-room': room.id, 'data-kind': room.kind,
      'aria-selected': String(room.id === selectedRoom || room.id === inspected),
    });
    const d = ringPath(room.polygon, room.hole ?? null);
    g.appendChild(el(doc, 'path', { class: 'plan__roomFill', d, 'fill-rule': 'evenodd' }));
    const hatch = el(doc, 'path', { class: 'plan__roomHatch', d, 'fill-rule': 'evenodd' });
    g.appendChild(hatch);

    const title = el(doc, 'title');
    g.appendChild(title);

    let word = null;
    const [ax, ay] = room.anchor;
    const code = room.label.replace(/^.*\s/, '');
    const kindLabel = room.label.replace(/\s\S+$/, '');
    // Sized to the room: the label scales with the room's narrower side, so a 5 m bay and a
    // 25 m sector each carry a label that fits inside them. A large room carries its kind,
    // its code and its word; a small one its code and its word; a sliver only a title. The
    // inspect control sits beside the code, clear of the kind above it.
    const box = extent(room.polygon);
    const fit = Math.min(box.maxX - box.minX, box.maxY - box.minY);
    const scale = Math.min(1.4, Math.max(0.55, fit / 10));
    // No line wider than the room it names. The word is capped for its longest value, so it
    // does not jump in size when a room goes from NORMAL to NOT INSTRUMENTED.
    const within = (size, chars, factor = 0.62) => Math.min(size, (fit - 0.8) / (chars * factor));
    const wordSize = (size) => within(size, LONGEST_WORD, 0.72);
    if (room.area >= LABEL_AREA && fit >= 4.5) {
      g.appendChild(text(doc, ax, ay - 1.5 * scale, kindLabel, { cls: 'plan__roomKind', size: within(1.2 * scale, kindLabel.length) }));
      g.appendChild(text(doc, ax, ay + 0.35 * scale, code, { cls: 'plan__roomCode', size: within(1.8 * scale, code.length, 0.66) }));
      word = text(doc, ax, ay + 1.8 * scale, '', { cls: 'plan__word', size: wordSize(1.05 * scale) });
      g.appendChild(word);
    } else if (room.area >= LABEL_AREA / 2 && fit >= 3) {
      g.appendChild(text(doc, ax, ay + 0.3 * scale, code, { cls: 'plan__roomCode', size: within(1.3 * scale, code.length, 0.66) }));
      word = text(doc, ax, ay + 1.4 * scale, '', { cls: 'plan__word', size: wordSize(0.85 * scale) });
      g.appendChild(word);
    }

    control(g, '', () => onOpen(room.id));
    if (word && room.area >= LABEL_AREA && fit >= 4.5) {
      g.appendChild(inspect(doc, ax + 3.6 * scale, ay - 0.2 * scale, 0.85 * scale, `What is in ${room.label}`, () => onInspect(room.id)));
    } else if (word) {
      g.appendChild(inspect(doc, ax + 2.6 * scale, ay, 0.7 * scale, `What is in ${room.label}`, () => onInspect(room.id)));
    }
    svg.appendChild(g);
    cells.set(room.id, {
      g, word, hatch, title, label: room.label, instrumented: room.instrumented !== false,
    });
  }

  /**
   * Writes every room's status onto it.
   * @param {{statusOf: (roomId: string) => object|null}} ctx the roll-up
   * @returns {void}
   */
  function update(ctx) {
    for (const [id, cell] of cells) {
      const node = ctx.statusOf(id);
      const status = node?.status ?? (cell.instrumented ? STATUS.NO_DATA : STATUS.NOT_INSTRUMENTED);
      cell.g.dataset.status = status;
      const wordText = STATUS_WORDS[status].toUpperCase();
      if (cell.word) {
        cell.word.dataset.status = status;
        cell.word.textContent = wordText;
      }
      cell.hatch.style.display = status === STATUS.STALE ? '' : 'none';
      const devices = node?.devices ? ` · ${node.devices} devices` : '';
      cell.title.textContent = `${cell.label} · ${wordText}${devices}`;
      cell.g.setAttribute('aria-label', `${cell.label}. ${STATUS_WORDS[status]}${devices}. Open it.`);
    }
  }
  update({ statusOf });

  return { element: svg, update };
}

/**
 * The severity word of each level of a block, for the picker.
 * @param {object} block the block
 * @param {ReadonlyArray<object>} rooms every room in the block
 * @param {(roomId: string) => object|null} statusOf a room's roll-up node
 * @param {(statuses: string[]) => string} worst the roll-up's own ordering
 * @returns {Array<{level: number, status: string, rooms: number}>} one entry per level
 */
export function levelsOf(block, rooms, statusOf, worst) {
  const out = [];
  for (let level = 1; level <= block.floors; level += 1) {
    const mine = rooms.filter((r) => r.blockId === block.id && r.level === level);
    const statuses = mine.map((r) => statusOf(r.id)?.status).filter(Boolean);
    out.push({
      level,
      status: statuses.length > 0 ? worst(statuses) : STATUS.NO_DATA,
      rooms: mine.length,
    });
  }
  return out;
}
