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
import { OVERLAY_PROVENANCE, coveragePhrase, energyBand } from '../data/energy.js';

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
 * The band a room is drawn in when the overlay is energy rather than condition.
 *
 * **THE VIEW STILL CLASSIFIES NOTHING.** The band comes from `src/data/energy.js`, which
 * is where a reviewer reads to find out what is synthetic; this only decides which of
 * that module's answers is the one to paint.
 *
 * `NONE` — the hatch the plan already uses for rooms phase one has not reached — is the
 * answer for a room with no circuit sensor AND for a room whose sensor has gone quiet.
 * Both are the platform not knowing. **Neither is the bottom of the scale:** a room with
 * no meter is not a room drawing no power, and painting it `LOW` would be the DoD 3
 * defect in a new place.
 *
 * @param {object} row a store room row
 * @returns {string} the state
 */
export function energyState(row) {
  if (!row.instrumented) return 'NONE';
  // A quiet circuit is a circuit the platform cannot place, not an idle one.
  if (row.circuitStale) return 'STALE';
  const band = energyBand(row.watts, row.ratedW);
  return band ? band.id : 'NONE';
}

/**
 * What a room is drawn as, in whichever mode the plan is in.
 *
 * Build Brief §13 asks for the energy view "switchable over the same plan". One
 * classifier per mode, one renderer for both — the geometry, the corner wedge and the
 * word are the plan's, and only the answer they carry changes.
 *
 * @param {object} row a store room row
 * @param {string} [overlay] `severity` or `energy`
 * @returns {string} the state
 */
export function stateFor(row, overlay = 'severity') {
  return overlay === 'energy' ? energyState(row) : roomState(row);
}

/**
 * What a screen reader is told about a room under the energy overlay.
 *
 * The band as a word, and — when there is one — the load that produced it. A room with
 * no sensor says so rather than being read out as a room with no load.
 *
 * @param {object} row a store room row
 * @param {string} state the band
 * @returns {string} the label
 */
export function energyLabel(row, state) {
  if (state === 'NONE') return `${row.room.label}. No circuit-energy sensor.`;
  if (state === 'STALE') return `${row.room.label}. Circuit not reporting.`;
  return `${row.room.label}. ${state} load, ${Math.round(row.watts)} watts of a `
    + `${row.ratedW} watt circuit.`;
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

  // **WHAT THE ENERGY OVERLAY IS, SAID ON THE PLAN AND NOT IN A DISCLOSURE.**
  //
  // Two sentences, both required and neither optional. The first is coverage: only
  // corridors, halls and plant rooms carry a circuit sensor, so most of a floor is
  // hatched, and without the count that reads as a broken feature rather than as an
  // honest one. The second is rule 1 — a coloured floor plan is the most
  // credible-looking surface in this prototype and the likeliest to be photographed.
  //
  // Hidden while the plan is encoding severity, because a caveat about an inactive
  // overlay is noise a reader has to step over on the screen they are actually using.
  const overlayNote = document.createElement('div');
  overlayNote.className = 'floor-plan__overlay-note';
  overlayNote.hidden = true;

  const coverage = document.createElement('p');
  coverage.className = 'floor-plan__coverage';
  overlayNote.append(coverage);

  const provenance = document.createElement('p');
  provenance.className = 'floor-plan__note floor-plan__provenance';
  overlayNote.append(provenance);

  mount.append(overlayNote);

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
     * @param {string} [options.overlay] what the plan encodes: `severity` or `energy`
     * @returns {void}
     */
    show({
      floorId: wantFloor, rows, selectedRoom = null, domain = null, overlay = 'severity',
    }) {
      const floor = plan.floors.find((f) => f.id === wantFloor) ?? plan.floors[0];
      if (!floor) return;
      if (floor.id !== floorId) {
        floorId = floor.id;
        build(floor);
      }
      selected = selectedRoom;

      const byRoom = new Map(rows.map((r) => [r.room.id, r]));
      const energy = overlay === 'energy';
      svg.dataset.overlay = overlay;
      let banded = 0;
      let onFloor = 0;

      for (const [roomId, cell] of cells) {
        const row = byRoom.get(roomId);
        if (!row) continue;
        onFloor += 1;
        const state = stateFor(row, overlay);
        if (energy && state !== 'NONE' && state !== 'STALE') banded += 1;

        cell.group.dataset.state = state;
        cell.group.dataset.overlay = overlay;
        cell.group.setAttribute(
          'aria-label',
          energy ? energyLabel(row, state) : roomLabel(row),
        );
        if (roomId === selected) cell.group.dataset.selected = 'true';
        else delete cell.group.dataset.selected;

        // THE WORD, NOT ONLY THE FILL. Blank when normal, so 40 rooms do not each shout
        // "NORMAL" at a reader looking for the one that is not.
        //
        // **THE ENERGY OVERLAY WORDS EVERY BAND, INCLUDING ITS MIDDLE ONE.** There is no
        // "nothing to report" band in an energy scale: TYPICAL is a reading, not the
        // absence of one, and leaving it blank would make a banded room and an unbanded
        // room look the same.
        if (energy) {
          cell.word.textContent = state === 'NONE' ? 'no circuit sensor' : state;
        } else {
          cell.word.textContent = state === 'NORMAL' ? ''
            : (state === 'NONE' ? 'not instrumented' : state);
        }

        // The domain filter DIMS. A plan that loses rooms when a filter is applied is a
        // plan whose shape changes under the reader, and the shape is how they navigate.
        const inDomain = !domain || (row.domains ?? []).includes(domain);
        if (inDomain) delete cell.group.dataset.dim;
        else cell.group.dataset.dim = 'true';
      }

      // **THE OVERLAY ADMITS HOW MUCH OF THE FLOOR IT CAN SEE.** Only corridors, halls
      // and plant rooms carry a circuit-energy sensor, so most of a floor is hatched —
      // and a viewer looking at a mostly hatched plan deserves the count rather than the
      // impression that the feature is broken.
      //
      // Beside it, rule 1: what these colours are, stated on the plan itself with
      // nothing to expand. A coloured floor plan is the most credible-looking surface
      // here and the one most likely to be photographed.
      overlayNote.hidden = !energy;
      if (energy) {
        // Which OTHER floors have a metered circuit, so a reader who has landed on a
        // wholly hatched one is pointed somewhere rather than left with it. Worked out
        // from the rows the store already handed over for the whole campus, so this
        // costs no second query and cannot disagree with what is drawn.
        const elsewhere = banded > 0 ? [] : plan.floors
          .filter((f) => f.id !== floor.id && f.rooms.some((r) => {
            const other = byRoom.get(r.roomId);
            return other && other.ratedW !== null && other.ratedW !== undefined;
          }))
          .map((f) => f.label);
        coverage.textContent = coveragePhrase(banded, onFloor, elsewhere);
        provenance.textContent = OVERLAY_PROVENANCE;
      }
    },

    /** @returns {string|null} the floor on screen */
    floorId: () => floorId,
  };
}
