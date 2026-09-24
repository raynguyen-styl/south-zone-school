/**
 * sitePlan.js — one school, as its site plan.
 *
 * **THE FOOTPRINT IS OPENSTREETMAP'S AND IS ATTRIBUTED ON THE LICENCE ROW.** The grounds,
 * every building outline, the courtyards and the pitches come from the package, converted to
 * metres. Each block is drawn as its level-one rooms — the cutter's polygons — tinted by the
 * block's worst status, with what is open inside it as badges at its centre and its name one
 * hover away, so a reader sees where the trouble is before opening anything.
 *
 * Two blocks can share one outline (a wing and a well block in one main building), which is
 * why a block is drawn as its rooms rather than as its outline: the rooms are what tell the
 * two apart.
 *
 * @module ui/plan/sitePlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import {
  control, el, extent, ringPath, root, viewBoxFor,
} from './svg.js';
import {
  areaBadges, countsInWords, createOverlay, quietLine,
} from './markers.js';

/**
 * Builds a school's site plan.
 *
 * @param {object} spec what to draw
 * @param {Document} spec.doc the document
 * @param {object} spec.registry the school's registry: footprint, blocks, rooms
 * @param {(blockId: string) => object|null} spec.statusOf a block's roll-up node
 * @param {(blockId: string) => void} spec.onOpen a block was activated
 * @returns {object} the plan
 */
export function buildSitePlan({
  doc, registry, statusOf, onOpen,
}) {
  const { footprint } = registry;
  const viewBox = viewBoxFor(extent(footprint.grounds), 10);
  const svg = root(doc, viewBox, 'The school site plan');
  const overlay = createOverlay(doc, { viewBox });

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

  /** @type {Map<string, {g: SVGElement, badges: object, block: object, rooms: number}>} */
  const blocks = new Map();
  let latest = statusOf;
  for (const block of registry.blocks) {
    const rooms = registry.rooms.filter((r) => r.blockId === block.id && r.level === 1);
    if (rooms.length === 0) continue;
    const g = el(doc, 'g', { class: 'plan__block', 'data-block': block.id });
    const cells = el(doc, 'g', { class: 'plan__cells' });
    for (const room of rooms) {
      cells.appendChild(el(doc, 'path', {
        class: 'plan__cell', 'data-kind': room.kind, d: ringPath(room.polygon, room.hole ?? null),
        'fill-rule': 'evenodd',
      }));
    }
    g.appendChild(cells);
    control(g, '', () => onOpen(block.id));
    svg.appendChild(g);

    // The badges at the middle of the block's rooms, not of its outline: two blocks in one
    // building would otherwise print on the same spot.
    const anchor = [
      rooms.reduce((n, r) => n + r.anchor[0], 0) / rooms.length,
      rooms.reduce((n, r) => n + r.anchor[1], 0) / rooms.length,
    ];
    const badges = areaBadges(doc);
    overlay.add(badges.element, anchor);
    const allRooms = registry.rooms.filter((r) => r.blockId === block.id).length;
    overlay.describe(g, anchor, () => {
      const node = latest(block.id);
      const status = node?.status ?? STATUS.NO_DATA;
      return {
        name: block.label,
        meta: `${block.floors} levels · ${node?.rooms ?? allRooms} rooms`
          + (node?.devices ? ` · ${node.devices} devices` : ''),
        status,
        counts: node,
        quiet: quietLine(status),
      };
    });
    blocks.set(block.id, {
      g, badges, block, rooms: allRooms,
    });
  }

  const element = doc.createElement('div');
  element.className = 'planView';
  element.append(svg, overlay.element);

  /**
   * Writes every block's status onto it.
   * @param {{statusOf: (blockId: string) => object|null}} ctx the roll-up
   * @returns {void}
   */
  function update(ctx) {
    latest = ctx.statusOf;
    for (const [id, entry] of blocks) {
      const node = ctx.statusOf(id);
      const status = node?.status ?? STATUS.NO_DATA;
      entry.g.dataset.status = status;
      entry.badges.update(node);
      const open = countsInWords(node);
      entry.g.setAttribute('aria-label', `${entry.block.label}. ${STATUS_WORDS[status]}`
        + `${open ? `: ${open}` : ''}. ${entry.block.floors} levels. Open its floor plan.`);
    }
  }
  update({ statusOf });

  return {
    element,
    update,
    mount: () => overlay.mount(),
    destroy: () => overlay.destroy(),
    /**
     * A block's drawing, for the zoom.
     * @param {string} id the block
     * @returns {Element|null} its group
     */
    targetOf: (id) => blocks.get(id)?.g ?? null,
  };
}
