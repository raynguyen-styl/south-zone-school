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
 * How wide one character of a room name is, and how tall a line is, in plan units.
 *
 * Estimates, used only to decide which labels collide — see `hideCollidingLabels`. They
 * track `--text-xs` and `--text-2xs` in the sans stack at the one scale an authored plan
 * is ever drawn at.
 */
const LABEL_CHAR_W = 6.6;
const LABEL_LINE = 12;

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
 * SVG path data for a polygon, with an optional hole. Even-odd fill makes the hole.
 *
 * @param {ReadonlyArray<[number, number]>} points the outline
 * @param {ReadonlyArray<[number, number]>|null} [hole] a courtyard inside it
 * @returns {string} the `d` attribute
 */
export function pathOf(points, hole = null) {
  const ring = (r) => `M ${r.map((p) => `${p[0]} ${p[1]}`).join(' L ')} Z`;
  return hole ? `${ring(points)} ${ring(hole)}` : ring(points);
}

/**
 * The kind half of a room label — "Washroom" from "Washroom A1-05".
 * @param {string} label the label
 * @returns {string} the kind
 */
export function kindOf(label) {
  return label.replace(/\s+\S+$/, '');
}

/**
 * The number half of a room label — "A1-05" from "Washroom A1-05".
 * @param {string} label the label
 * @returns {string} the code
 */
export function codeOf(label) {
  return label.slice(label.lastIndexOf(' ') + 1);
}

/**
 * The site context of an authored plan: grounds, outlines, courtyards, north, scale.
 *
 * Under the rooms, never interactive, and stated rather than decorative: the north arrow
 * exists because the site is rotated to fit the box, and the scale bar because the
 * footprint is real and a reader is entitled to measure it.
 *
 * @param {object} site the plan's site record
 * @returns {SVGElement} the layer
 */
function buildSite(site) {
  const g = el('g', { class: 'floor-plan__site', 'aria-hidden': 'true' });
  g.append(el('path', { class: 'floor-plan__grounds', d: pathOf(site.grounds) }));
  for (const outline of site.outlines) {
    g.append(el('path', { class: 'floor-plan__outline', d: pathOf(outline) }));
  }
  for (const court of site.courtyards) {
    g.append(el('path', { class: 'floor-plan__courtyard', d: pathOf(court) }));
    const xs = court.map((p) => p[0]);
    const ys = court.map((p) => p[1]);
    const label = el('text', {
      class: 'floor-plan__site-label',
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
      y: (Math.min(...ys) + Math.max(...ys)) / 2,
    });
    label.textContent = 'open to sky';
    g.append(label);
  }
  return g;
}

/**
 * The north arrow and the scale bar, as a layer that is moved to the corner of whichever
 * window is on screen.
 *
 * **BOTH ARE THERE BECAUSE THE PLAN IS REAL ENOUGH TO INVITE THE QUESTION.** The site is
 * rotated to fit a landscape box, so north is not up and the plan has to say which way it
 * is; the footprint is a real building, so a reader is entitled to measure it.
 *
 * @param {object} site the plan's site record
 * @returns {{layer: SVGElement, place: (view: object) => void}} the chrome
 */
function buildChrome(site) {
  const layer = el('g', { class: 'floor-plan__chrome', 'aria-hidden': 'true' });

  // THE ARROW TURNS; THE LETTER DOES NOT. A rotated `N` is not a letter any more, and the
  // one thing this mark exists to say is which way north is.
  const north = el('g', { class: 'floor-plan__north' });
  const needle = el('g', { class: 'floor-plan__north-needle' });
  needle.append(el('path', { class: 'floor-plan__north-arrow', d: 'M 0 -16 L 7 8 L 0 3 L -7 8 Z' }));
  const n = el('text', { class: 'floor-plan__site-label floor-plan__north-letter', x: 0, y: 26 });
  n.textContent = 'N';
  north.append(needle, n);

  const bar = el('g', { class: 'floor-plan__scale' });
  const line = el('line', { x1: 0, y1: 0, x2: 0, y2: 0 });
  const capA = el('line', { x1: 0, y1: -5, x2: 0, y2: 5 });
  const capB = el('line', { x1: 0, y1: -5, x2: 0, y2: 5 });
  const measure = el('text', { class: 'floor-plan__site-label', x: 0, y: -9 });
  measure.textContent = `${site.scaleBar.metres} m`;
  bar.append(line, capA, capB, measure);

  layer.append(north, bar);

  return {
    layer,
    /**
     * Moves the chrome into the corners of one window.
     * @param {{x: number, y: number, width: number, height: number}} view the window
     * @returns {void}
     */
    place(view) {
      const inset = Math.min(view.width, view.height) * 0.08;
      north.setAttribute(
        'transform',
        `translate(${(view.x + view.width - inset).toFixed(1)} ${(view.y + inset).toFixed(1)})`,
      );
      needle.setAttribute('transform', `rotate(${site.northDeg + 90})`);
      // The bar is a fixed length in PLAN UNITS, which are a fixed length in metres — the
      // site is drawn at one scale whatever window is over it, so the bar means the same
      // thing on every floor.
      const sx = view.x + inset;
      const sy = view.y + view.height - inset;
      const len = site.scaleBar.units;
      line.setAttribute('x1', String(sx));
      line.setAttribute('y1', String(sy));
      line.setAttribute('x2', String(sx + len));
      line.setAttribute('y2', String(sy));
      capA.setAttribute('x1', String(sx));
      capA.setAttribute('x2', String(sx));
      capA.setAttribute('y1', String(sy - 5));
      capA.setAttribute('y2', String(sy + 5));
      capB.setAttribute('x1', String(sx + len));
      capB.setAttribute('x2', String(sx + len));
      capB.setAttribute('y1', String(sy - 5));
      capB.setAttribute('y2', String(sy + 5));
      measure.setAttribute('x', String(sx + len / 2));
      measure.setAttribute('y', String(sy - 9));
    },
  };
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

  // **THE BUILDING THE FLOOR BELONGS TO, WHEN THE PLAN KNOWS IT.** An authored plan
  // carries the real footprint — grounds, every block's outline, the courtyards — and the
  // floor on screen is drawn inside it, so a reader sees which building they are looking
  // at and where the other blocks are. Built once; it does not change with the floor.
  if (plan.site) svg.append(buildSite(plan.site));

  const layer = el('g', { class: 'floor-plan__rooms' });
  svg.append(layer);

  // After the rooms, so the arrow and the bar are never behind a wall.
  const chrome = plan.site ? buildChrome(plan.site) : null;
  if (chrome) svg.append(chrome.layer);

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

      // A GENERATED ROOM IS A RECTANGLE; AN AUTHORED ROOM IS THE POLYGON IT WAS CUT AS.
      // Same group, same classes, same states — only the outline differs, so every rule
      // below and every stylesheet rule applies to both.
      const polygon = Boolean(rect.points);
      const shape = polygon
        ? el('path', {
          class: 'floor-plan__rect',
          d: pathOf(rect.points, rect.hole),
          'fill-rule': 'evenodd',
        })
        : el('rect', {
          class: 'floor-plan__rect',
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          rx: 3,
        });

      // The severity mark: a wedge in the top-left corner of a rectangle, or a pennant
      // above the label of a polygon, which has no corner a reader would call top-left.
      // SHAPE, so the plan reads in grayscale and on a washed-out projector. DoD 5.
      const [ax, ay] = polygon ? rect.anchor : [rect.x + 8, rect.y + rect.height - 16];
      const mark = el('path', {
        class: 'floor-plan__mark',
        d: polygon
          ? `M ${ax - 7} ${ay - 30} L ${ax + 7} ${ay - 30} L ${ax} ${ay - 19} Z`
          : `M ${rect.x} ${rect.y} L ${rect.x + 22} ${rect.y} L ${rect.x} ${rect.y + 22} Z`,
      });

      const name = el('text', {
        class: polygon ? 'floor-plan__name floor-plan__name--centred' : 'floor-plan__name',
        x: ax,
        y: ay,
      });
      // A sector of a ring is a third the width of a generated room, so a polygon room
      // shows its kind and keeps its number for the line below; the full label is the
      // room's accessible name and the panel's heading.
      name.textContent = polygon ? kindOf(rect.label) : rect.label;

      const word = el('text', {
        class: polygon ? 'floor-plan__word floor-plan__word--centred' : 'floor-plan__word',
        x: ax,
        y: polygon ? ay + 13 : rect.y + rect.height - 4,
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
        group, rect: shape, name, word, code: polygon ? codeOf(rect.label) : null,
      });
    }
    if (floor.view) hideCollidingLabels(floor);
  }

  /**
   * Suppresses the labels that would sit on top of one another.
   *
   * **A PLAN WHOSE NAMES OVERLAP IS A PLAN A PRESENTER CANNOT POINT AT.** Rooms cut from a
   * real footprint are not a grid, so two anchors can land a few units apart however
   * carefully the cut is made. Bigger rooms keep their names — they are the ones a reader
   * is navigating by — and a suppressed label costs nothing that matters: the room is
   * still drawn, still selectable, still named in full to a screen reader, and still names
   * itself in the panel when it is chosen.
   *
   * Widths are estimated from the character count rather than measured. Measuring means
   * `getComputedTextLength`, which forces a layout per label on a plan that is rebuilt
   * whenever the floor changes, to decide something an estimate settles.
   *
   * @param {object} floor the floor being built
   * @returns {void}
   */
  function hideCollidingLabels(floor) {
    const byArea = [...floor.rooms]
      .filter((r) => cells.has(r.roomId))
      .sort((a, b) => b.width * b.height - a.width * a.height);
    /** @type {Array<{x0: number, y0: number, x1: number, y1: number}>} */
    const taken = [];
    const overlaps = (b) => taken.some(
      (t) => b.x0 < t.x1 && t.x0 < b.x1 && b.y0 < t.y1 && t.y0 < b.y1,
    );
    for (const rect of byArea) {
      const cell = cells.get(rect.roomId);
      const text = kindOf(rect.label);
      const half = (text.length * LABEL_CHAR_W) / 2;
      const [ax, ay] = rect.anchor;
      const box = {
        x0: ax - half, x1: ax + half, y0: ay - LABEL_LINE, y1: ay + LABEL_LINE * 1.6,
      };
      if (overlaps(box)) cell.group.dataset.label = 'hidden';
      else {
        delete cell.group.dataset.label;
        taken.push(box);
      }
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
        // THE WINDOW MOVES WITH THE FLOOR, AND ONLY WITH THE FLOOR. An authored campus is
        // a whole site at one scale, so each floor names the part of it to look through;
        // a generated campus is one block filling the box and keeps it.
        if (floor.view) {
          const v = floor.view;
          svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.width} ${v.height}`);
          chrome?.place(v);
        }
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
        // A polygon room's second line is its number when there is nothing to say —
        // "A1-05" is how the alert band and the panel name it, and the plan should too.
        if (cell.code && cell.word.textContent === '') cell.word.textContent = cell.code;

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
