/**
 * floorPlan.js — one floor, drawn from generated geometry.
 *
 * **EVERY ROOM ON THE FLOOR IS DRAWN, INSTRUMENTED OR NOT.** Phase one reaches about a
 * fifth of the rooms. A plan that omitted the rest would be a lie about the building; a
 * plan that drew them identically would be a lie about the coverage. They are hatched and
 * unlabelled, which is also the clearest answer anyone has to "what does phase two look
 * like".
 *
 * **NO PAN, NO ZOOM.** A floor here is a corridor and eight rooms and it fits. Pan/zoom
 * would let a presenter arrive at a moment in the demonstration with the plan scrolled
 * somewhere unexpected, and recovering from that in front of the room costs more than the
 * feature is worth.
 *
 * The plan states that it is synthetic, from the `provenance` carried inside the plan
 * data rather than from a caption a view has to remember.
 *
 * @module ui/floorPlan
 */

import { planFor } from '../data/floorplan.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * One SVG element.
 * @param {string} name the tag
 * @param {Record<string, string|number>} [attrs] attributes
 * @returns {SVGElement} the element
 */
function el(name, attrs = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/**
 * The state a room is drawn in.
 *
 * Read from the store's row. **The view classifies nothing** — this only decides which of
 * the store's own answers is the one to paint.
 *
 * @param {object} row a store room row
 * @returns {string} the state
 */
export function roomState(row) {
  if (!row.instrumented) return 'NONE';
  if (row.status !== 'NORMAL') return row.status;
  // Every device in the room has gone quiet. That is not "within thresholds"; it is the
  // platform having stopped knowing.
  if (row.silent) return 'STALE';
  return 'NORMAL';
}

/**
 * What a screen reader is told about a room.
 * @param {object} row a store room row
 * @returns {string} the label
 */
export function roomLabel(row) {
  const state = roomState(row);
  if (state === 'NONE') {
    return `${row.room.label}. Not instrumented in this phase.`;
  }
  const n = row.devices === 1 ? '1 device' : `${row.devices} devices`;
  const tail = row.stale > 0 ? ` ${row.stale} not reporting.` : '';
  return `${row.room.label}. ${state}. ${n}.${tail}`;
}

/**
 * Creates a floor plan.
 *
 * Rooms are built ONCE per floor and repainted in place, so a tick does not take the
 * focus ring off a room a presenter has tabbed to.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {string} options.campusId the campus
 * @param {number} options.seed the run seed
 * @param {(roomId: string) => void} [options.onSelect] when a room is chosen
 * @returns {object} the plan view
 */
export function createFloorPlan(mount, { campusId, seed, onSelect }) {
  const plan = planFor(campusId, seed);

  mount.replaceChildren();
  mount.classList.add('floor-plan');

  const svg = el('svg', {
    viewBox: `0 0 ${plan.width} ${plan.height}`,
    class: 'floor-plan__svg',
    preserveAspectRatio: 'xMidYMid meet',
    role: 'group',
    'aria-label': 'Floor plan',
  });

  // The hatch that marks a room phase one has not reached. A PATTERN, not a tint: it has
  // to survive a projector that has flattened every fill to the same grey.
  const defs = el('defs');
  const hatch = el('pattern', {
    id: 'floor-plan-hatch',
    width: 8,
    height: 8,
    patternUnits: 'userSpaceOnUse',
    patternTransform: 'rotate(45)',
  });
  // AT x = 4, NOT x = 0. A stroked line on the tile boundary has half its width clipped
  // by the tile, which halves an already-faint mark for no reason.
  hatch.append(el('line', {
    x1: 4, y1: 0, x2: 4, y2: 8, class: 'floor-plan__hatch-line',
  }));
  defs.append(hatch);
  svg.append(defs);

  const layer = el('g', { class: 'floor-plan__rooms' });
  svg.append(layer);

  mount.append(svg);

  const note = document.createElement('p');
  note.className = 'floor-plan__note';
  // CARRIED IN THE DATA. `floorplan.js` puts the provenance inside the plan so that no
  // view can render the drawing without it.
  note.textContent = plan.provenance;
  mount.append(note);

  /** @type {Map<string, {group: SVGElement, rect: SVGElement, name: SVGElement, word: SVGElement}>} */
  let cells = new Map();
  /** @type {string|null} */
  let floorId = null;
  /** @type {string|null} */
  let selected = null;

  /**
   * Builds the rooms of one floor.
   * @param {object} floor the floor
   * @returns {void}
   */
  function build(floor) {
    layer.replaceChildren();
    cells = new Map();

    for (const rect of floor.rooms) {
      const group = el('g', {
        class: 'floor-plan__room',
        tabindex: '0',
        role: 'button',
      });
      group.dataset.room = rect.roomId;
      group.dataset.kind = rect.kind;

      const shape = el('rect', {
        class: 'floor-plan__rect',
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        rx: 3,
      });

      // The severity mark: a wedge in the top-left corner. SHAPE, so the plan reads in
      // grayscale and on a washed-out projector. DoD 5.
      const mark = el('path', {
        class: 'floor-plan__mark',
        d: `M ${rect.x} ${rect.y} L ${rect.x + 22} ${rect.y} L ${rect.x} ${rect.y + 22} Z`,
      });

      const name = el('text', {
        class: 'floor-plan__name',
        x: rect.x + 8,
        y: rect.y + rect.height - 16,
      });
      name.textContent = rect.label;

      const word = el('text', {
        class: 'floor-plan__word',
        x: rect.x + 8,
        y: rect.y + rect.height - 4,
      });

      group.append(shape, mark, name, word);
      group.addEventListener('click', () => onSelect?.(rect.roomId));
      group.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        onSelect?.(rect.roomId);
      });

      layer.append(group);
      cells.set(rect.roomId, {
        group, rect: shape, name, word,
      });
    }
  }

  return {
    /** @returns {ReadonlyArray<object>} every floor, for a selector */
    floors: () => plan.floors,

    /**
     * Shows one floor and paints it from the store's rows.
     *
     * @param {object} options options
     * @param {string} options.floorId which floor
     * @param {Array<object>} options.rows the store's room rows for this campus
     * @param {string|null} [options.selectedRoom] the selected room
     * @param {string|null} [options.domain] dim rooms outside this domain
     * @returns {void}
     */
    show({
      floorId: wantFloor, rows, selectedRoom = null, domain = null,
    }) {
      const floor = plan.floors.find((f) => f.id === wantFloor) ?? plan.floors[0];
      if (!floor) return;
      if (floor.id !== floorId) {
        floorId = floor.id;
        build(floor);
      }
      selected = selectedRoom;

      const byRoom = new Map(rows.map((r) => [r.room.id, r]));

      for (const [roomId, cell] of cells) {
        const row = byRoom.get(roomId);
        if (!row) continue;
        const state = roomState(row);

        cell.group.dataset.state = state;
        cell.group.setAttribute('aria-label', roomLabel(row));
        if (roomId === selected) cell.group.dataset.selected = 'true';
        else delete cell.group.dataset.selected;

        // THE WORD, NOT ONLY THE FILL. Blank when normal, so 40 rooms do not each shout
        // "NORMAL" at a reader looking for the one that is not.
        cell.word.textContent = state === 'NORMAL' ? ''
          : (state === 'NONE' ? 'not instrumented' : state);

        // The domain filter DIMS. A plan that loses rooms when a filter is applied is a
        // plan whose shape changes under the reader, and the shape is how they navigate.
        const inDomain = !domain || (row.domains ?? []).includes(domain);
        if (inDomain) delete cell.group.dataset.dim;
        else cell.group.dataset.dim = 'true';
      }
    },

    /** @returns {string|null} the floor on screen */
    floorId: () => floorId,
  };
}
