/**
 * sitePlan.js — one school, as its site plan.
 *
 * **THE FOOTPRINT IS REAL; WHAT IS INSIDE IT IS NOT, AND THE SURFACE SAYS SO.** The grounds,
 * every building outline, the courtyards and the pitches are OpenStreetMap's, converted to
 * metres by the package. Each block is drawn as its level-one rooms — the cutter's polygons
 * — tinted by the block's worst status and labelled with the block's name and its severity
 * word, so a reader sees where the trouble is before opening anything.
 *
 * Two blocks can share one outline (a wing and a well block in one main building), which is
 * why a block is drawn as its rooms rather than as its outline: the rooms are what tell the
 * two apart.
 *
 * @module ui/plan/sitePlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import {
  control, el, extent, inspect, ringPath, root, round, text, viewBoxFor,
} from './svg.js';
import { openCounts } from './estatePlan.js';

/**
 * Builds a school's site plan.
 *
 * @param {object} spec what to draw
 * @param {Document} spec.doc the document
 * @param {object} spec.registry the school's registry: footprint, blocks, rooms
 * @param {(blockId: string) => object|null} spec.statusOf a block's roll-up node
 * @param {string|null} spec.selectedBlock which block is open, if any
 * @param {(blockId: string) => void} spec.onOpen a block was activated
 * @param {(blockId: string) => void} spec.onInspect a block's inspect control was activated
 * @returns {{element: SVGSVGElement, update: (ctx: {statusOf: (blockId: string) => object|null}) => void}} the plan
 */
export function buildSitePlan({
  doc, registry, statusOf, selectedBlock, onOpen, onInspect,
}) {
  const { footprint } = registry;
  const svg = root(doc, viewBoxFor(extent(footprint.grounds), 10), 'The school site plan');

  svg.appendChild(el(doc, 'path', { class: 'plan__grounds', d: ringPath(footprint.grounds) }));
  // A pitch is a ring with the sport it is marked for; the ring is what is drawn.
  for (const pitch of footprint.pitches ?? []) {
    svg.appendChild(el(doc, 'path', {
      class: 'plan__pitch', 'data-sport': pitch.sport ?? null, d: ringPath(pitch.ring ?? pitch),
    }));
  }
  for (const outline of Object.values(footprint.outlines)) {
    svg.appendChild(el(doc, 'path', { class: 'plan__outline', d: ringPath(outline) }));
  }
  for (const court of footprint.courtyards ?? []) {
    svg.appendChild(el(doc, 'path', { class: 'plan__court', d: ringPath(court) }));
  }

  /** @type {Map<string, {g: SVGElement, word: SVGElement, counts: SVGElement}>} */
  const blocks = new Map();
  for (const block of registry.blocks) {
    const rooms = registry.rooms.filter((r) => r.blockId === block.id && r.level === 1);
    if (rooms.length === 0) continue;
    const g = el(doc, 'g', {
      class: 'plan__block', 'data-block': block.id,
      'aria-selected': String(block.id === selectedBlock),
    });
    const cells = el(doc, 'g', { class: 'plan__cells' });
    for (const room of rooms) {
      cells.appendChild(el(doc, 'path', {
        class: 'plan__cell', 'data-kind': room.kind, d: ringPath(room.polygon, room.hole ?? null),
        'fill-rule': 'evenodd',
      }));
    }
    g.appendChild(cells);

    // The label at the middle of the block's rooms, not of its outline: two blocks in one
    // building would otherwise print their names on the same spot.
    const anchor = [
      rooms.reduce((n, r) => n + r.anchor[0], 0) / rooms.length,
      rooms.reduce((n, r) => n + r.anchor[1], 0) / rooms.length,
    ];
    const label = el(doc, 'g', { class: 'plan__label', transform: `translate(${round(anchor[0])} ${round(anchor[1])})` });
    label.appendChild(el(doc, 'rect', {
      class: 'plan__labelBg', x: -22, y: -6.5, width: 44, height: 12.5, rx: 1.2,
    }));
    label.appendChild(text(doc, 0, -1.4, block.label, { cls: 'plan__blockName', size: 3.2 }));
    const word = text(doc, 0, 3.0, '', { cls: 'plan__word', size: 2.4 });
    label.appendChild(word);
    const counts = text(doc, 0, 5.2, '', { cls: 'plan__counts', size: 1.9 });
    label.appendChild(counts);
    g.appendChild(label);
    control(g, `${block.label}. ${block.floors} levels, ${rooms.length} rooms on the ground floor. Open its floor plan.`, () => onOpen(block.id));
    label.appendChild(inspect(doc, 24.5, 0, 2.6, `What is in ${block.label}`, () => onInspect(block.id)));
    svg.appendChild(g);
    blocks.set(block.id, { g, word, counts });
  }

  /**
   * Writes every block's status onto it.
   * @param {{statusOf: (blockId: string) => object|null}} ctx the roll-up
   * @returns {void}
   */
  function update(ctx) {
    for (const [id, block] of blocks) {
      const node = ctx.statusOf(id);
      const status = node?.status ?? STATUS.NO_DATA;
      block.g.dataset.status = status;
      block.word.dataset.status = status;
      block.word.textContent = STATUS_WORDS[status].toUpperCase();
      block.counts.textContent = node ? openCounts(node) : '';
    }
  }
  update({ statusOf });

  return { element: svg, update };
}
