/**
 * campusMap.js — 48 real coordinates, drawn offline.
 *
 * **NO TILE SERVICE, NO BASEMAP, NO NETWORK.** This prototype makes no outbound request
 * at all, and a map is the one component that would normally break that. A slippy map
 * from a tile provider is a dependency on somebody else's uptime and on the pitch room's
 * wifi, and the failure mode is a grey rectangle at the moment of highest attention.
 *
 * What is real here is the POSITIONS: every coordinate in `roster.js` was resolved
 * against OneMap and is accurate to five decimal places. What is absent is the coastline,
 * and the map says so rather than hoping nobody notices.
 *
 * **SEVERITY IS A SHAPE BEFORE IT IS A COLOUR.** A ring for critical, a filled disc for
 * warning, a small hollow disc for normal, a dashed edge for stale — so the screen
 * survives a washed-out projector, a grayscale screenshot and a colour-blind reader.
 * DoD 5.
 *
 * @module ui/campusMap
 */

import { createProjection, padBounds, scaleBar } from './projection.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** The SVG user-space box. The element scales; these numbers never change. */
const BOX = Object.freeze({ width: 1000, height: 660, padding: 34 });

/**
 * The pointer target around every marker, whatever it is drawn at.
 *
 * Eleven units, against a typical near-neighbour spacing of about ten. Four pairs in the
 * roster are closer than that and two of them are genuinely CO-LOCATED — a primary and a
 * secondary sharing one address — so their targets necessarily overlap. That is
 * geography, not a defect, and it is why the ranked list is not optional.
 */
const HIT_RADIUS = 11;

/**
 * How far in the map will go.
 *
 * Eight is not arbitrary: the roster spans about 11 km, so at eight times the zone the
 * closest distinguishable pair of campuses is a comfortable distance apart. The two pairs
 * that share an address stay one mark at any zoom, because that is geography rather than
 * a resolution problem.
 */
const MAX_ZOOM = 8;

/** How much one wheel notch or one key press changes the zoom. */
const ZOOM_STEP = 1.25;

/** How far one arrow key pans, as a fraction of the visible width. */
const PAN_STEP = 0.12;

/** Marker radii, in user units, by state. */
const RADIUS = Object.freeze({
  CRITICAL: 13,
  WARNING: 11,
  STALE: 10,
  NORMAL: 6,
});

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
 * What a row's marker state is.
 *
 * **STALE IS NOT A SEVERITY AND DOES NOT OUTRANK ONE.** A campus with a leak and a dead
 * battery is drawn as critical with a stale mark beside it; a campus whose only problem
 * is silence is drawn as stale, because the platform has stopped knowing and that is its
 * own kind of reason to go and look.
 *
 * @param {object} row a store ranked row
 * @returns {string} the marker state
 */
export function markerState(row) {
  if (row.status !== 'NORMAL') return row.status;
  return row.stale > 0 ? 'STALE' : 'NORMAL';
}

/**
 * The words a screen reader and a presenter both get.
 * @param {object} row a store ranked row
 * @returns {string} the label
 */
export function markerLabel(row) {
  const state = markerState(row);
  const parts = [`${row.campus.name}. Cluster ${row.campus.cluster}. ${state}.`];
  if (row.critical > 0) parts.push(`${row.critical} critical.`);
  if (row.warning > 0) parts.push(`${row.warning} warning.`);
  // PLURALISED, BECAUSE THIS SENTENCE IS NOW READ ALOUD AND READ ON SCREEN. It was the
  // marker's accessible name only, and "3 sensor not reporting" went unnoticed for as
  // long as nobody could see it. The caption slot displays the same string.
  if (row.stale > 0) {
    parts.push(`${row.stale} sensor${row.stale === 1 ? '' : 's'} not reporting.`);
  }
  if (row.critical === 0 && row.warning === 0 && row.stale === 0) {
    parts.push('Within thresholds.');
  }
  return parts.join(' ');
}

/**
 * Creates the map.
 *
 * Markers are built ONCE and updated in place. Rebuilding them on the tick would throw a
 * presenter out of the map every ten seconds, because replacing a focused element takes
 * the focus ring with it.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {object} options.bounds the roster's geographic bounds
 * @param {Array<object>} options.rows the initial ranked rows
 * @param {(campusId: string|null) => void} [options.onHighlight] hover or focus
 * @param {(campusId: string) => void} [options.onActivate] click or Enter
 * @returns {{update: (rows: Array<object>) => void, highlight: (id: string|null) => void}}
 *   the map
 */
export function createCampusMap(mount, { bounds, rows, onHighlight, onActivate }) {
  const projection = createProjection(padBounds(bounds), BOX);

  const svg = el('svg', {
    viewBox: `0 0 ${BOX.width} ${BOX.height}`,
    class: 'campus-map__svg',
    role: 'group',
    'aria-label': 'South Zone campuses by location',
    preserveAspectRatio: 'xMidYMid meet',
  });

  // A faint graticule, so the field reads as a map rather than as a scatter plot. Two
  // hundredths of a degree, which is about 2.2 km — a real spacing rather than a
  // decorative one, and roughly the distance between two neighbouring campuses.
  const grid = el('g', { class: 'campus-map__grid', 'aria-hidden': 'true' });
  const step = 0.02;
  const padded = padBounds(bounds);
  for (let lat = Math.ceil(padded.minLat / step) * step; lat <= padded.maxLat; lat += step) {
    const a = projection.project({ lat, lng: padded.minLng });
    const b = projection.project({ lat, lng: padded.maxLng });
    grid.append(el('line', {
      x1: a.x.toFixed(1), y1: a.y.toFixed(1), x2: b.x.toFixed(1), y2: b.y.toFixed(1),
    }));
  }
  for (let lng = Math.ceil(padded.minLng / step) * step; lng <= padded.maxLng; lng += step) {
    const a = projection.project({ lat: padded.minLat, lng });
    const b = projection.project({ lat: padded.maxLat, lng });
    grid.append(el('line', {
      x1: a.x.toFixed(1), y1: a.y.toFixed(1), x2: b.x.toFixed(1), y2: b.y.toFixed(1),
    }));
  }
  svg.append(grid);

  // THE ROUTE GOES UNDERNEATH. A morning's run is context for the pins, not a thing that
  // should cover them: a leg drawn over a critical marker would hide the one mark the
  // room is looking at. Appended before the markers, so painting order does the work and
  // nothing has to restack on every tick.
  const routeLayer = el('g', { class: 'campus-map__route', 'aria-hidden': 'true' });
  svg.append(routeLayer);

  const markerLayer = el('g', { class: 'campus-map__markers' });
  svg.append(markerLayer);

  // The stop numbers go ON TOP, because a number that is half-covered is worse than no
  // number: the list beside the map says "3" and the presenter has to be able to point at
  // the same 3 on the map without qualifying it.
  const badgeLayer = el('g', { class: 'campus-map__badges', 'aria-hidden': 'true' });
  svg.append(badgeLayer);

  /** @type {Map<string, {group: SVGElement, dot: SVGElement, ring: SVGElement}>} */
  const markers = new Map();

  /** Where each campus sits in user space, kept so a route can be drawn without reprojecting. */
  /** @type {Map<string, {x: number, y: number}>} */
  const positions = new Map();

  for (const row of rows) {
    const { x, y } = projection.project(row.campus);
    const group = el('g', {
      class: 'campus-map__marker',
      transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`,
      tabindex: '0',
      role: 'button',
    });
    group.dataset.campus = row.campus.id;

    // The ring is the CRITICAL shape and the STALE shape — solid in one case, dashed in
    // the other. It is present in the DOM at all times and hidden by the stylesheet, so
    // a state change is an attribute change rather than a rebuild.
    // NON-SCALING STROKE, BECAUSE THE GROUP THIS SITS IN IS COUNTER-SCALED. Without it
    // a 2-unit stroke becomes a quarter of a unit at four times the zoom, and the STALE
    // marker's dashes close up into a solid ring — the one mark on the map whose whole
    // job is to look different from a solid one. DoD 3 and DoD 5 both live in this line.
    const ring = el('circle', {
      class: 'campus-map__ring', r: RADIUS.CRITICAL + 6, 'vector-effect': 'non-scaling-stroke',
    });
    const dot = el('circle', {
      class: 'campus-map__dot', r: RADIUS.NORMAL, 'vector-effect': 'non-scaling-stroke',
    });

    // AN INVISIBLE TARGET, LARGER THAN THE MARK. A campus within thresholds is drawn at
    // six user units — about six pixels on a projector — and a presenter reaching for it
    // with a trackpad in front of the room will miss. The pointer target is the same size
    // for every campus regardless of how small its mark is, which is also why the quiet
    // campuses can be drawn as small as they are.
    const hit = el('circle', { class: 'campus-map__hit', r: HIT_RADIUS });

    group.append(ring, dot, hit);

    // THE CAPTION IS NOT ROUTED THROUGH `onHighlight`. It has to say something on every
    // map, and the dispatch screen passes no highlight callback at all — a caption that
    // depended on the host wiring one up would have been present on one rail and silent
    // on the other, which is how this defect existed in two different shapes at once.
    group.addEventListener('pointerenter', () => {
      say(row.campus.id);
      onHighlight?.(row.campus.id);
    });
    group.addEventListener('pointerleave', () => {
      say(null);
      onHighlight?.(null);
    });
    group.addEventListener('focus', () => {
      say(row.campus.id);
      onHighlight?.(row.campus.id);
    });
    group.addEventListener('blur', () => {
      say(null);
      onHighlight?.(null);
    });
    group.addEventListener('click', () => onActivate?.(row.campus.id));
    group.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      onActivate?.(row.campus.id);
    });

    markerLayer.append(group);
    markers.set(row.campus.id, { group, dot, ring });
    positions.set(row.campus.id, { x, y });
  }

  // The scale bar, computed from the projection rather than drawn and captioned. Redrawn
  // at every zoom level, because the projection is unchanged by zooming but the number of
  // metres that fits across 22% of the picture is not — a bar that kept its caption while
  // the picture grew would be the only wrong measurement on the screen.
  const scale = el('g', { class: 'campus-map__scale', 'aria-hidden': 'true' });
  svg.append(scale);

  mount.replaceChildren();
  mount.classList.add('campus-map');
  mount.append(svg);

  /**
   * What is under the pointer, in words.
   *
   * **THE SENTENCE ALREADY EXISTED AND ONLY THE SIGHTED READER WAS MISSING IT.** Every
   * marker has carried `markerLabel(row)` as its accessible name since the map was built
   * — the campus, its cluster, its severity as a word and its counts. A screen reader got
   * all of it; a presenter standing in front of the room got a coloured dot. This puts
   * the same string on screen, so the two audiences receive literally the same words.
   *
   * **A SLOT, NOT A TOOLTIP, AND THE ROSTER IS WHY.** Four pairs of campuses sit closer
   * together than a marker's eleven-unit pointer target and two pairs are genuinely
   * co-located — a primary and a secondary sharing one address. A label pinned to a
   * marker would overlap its twin or clip off the edge of the map in exactly the places
   * the estate is densest. A fixed slot has no collision and no clipping, and it has room
   * for the whole sentence rather than just a name.
   *
   * **ARIA-HIDDEN, DELIBERATELY.** The words are already announced as the marker's own
   * accessible name. Announcing them again from here would read every campus twice.
   */
  const caption = document.createElement('p');
  caption.className = 'campus-map__caption';
  caption.setAttribute('aria-hidden', 'true');
  // A non-breaking space, so the line has height before it has anything to say. The slot
  // must not grow when the pointer enters the map — everything below it would jump, which
  // is the defect the persistent alert band exists to avoid, reintroduced one rail down.
  caption.textContent = ' ';
  caption.dataset.saying = 'false';
  mount.append(caption);

  // WHAT THIS MAP IS, ON THE MAP. Positions are real; the absence of a coastline is not
  // an oversight and the viewer should not have to wonder.
  const note = document.createElement('p');
  note.className = 'campus-map__note';
  // ONE LINE, NOT THREE. Both halves of the claim survive the cut — the coordinates are
  // real, and nothing is fetched — and it was costing 47px on the two rails that hold a
  // map, directly under a picture that had already said it had no basemap by not having one.
  note.textContent = 'Real coordinates, no basemap, no network request.';
  mount.append(note);

  /** @type {Map<string, object>} the latest row for each campus, for the caption */
  const rowFor = new Map(rows.map((r) => [r.campus.id, r]));

  /**
   * Which campus the caption is currently describing, or null when it is silent.
   *
   * Tracked here rather than read back off a marker attribute, because the highlight
   * attribute is only set when the host passes `onHighlight` — and the dispatch screen
   * does not. State that exists on one rail and not the other is how the caption would
   * have gone stale on exactly one of them.
   *
   * @type {string|null}
   */
  let saying = null;

  /**
   * Says what is hovered or focused, or falls silent.
   *
   * @param {string|null} campusId the campus, or null for nothing
   * @returns {void}
   */
  function say(campusId) {
    const row = campusId === null ? null : rowFor.get(campusId);
    saying = row ? campusId : null;
    // SILENT IS A NON-BREAKING SPACE, NOT A PLACEHOLDER. "Hover a campus" would be an
    // instruction occupying the line the answer goes on, and a reader who has already
    // hovered one does not need telling.
    caption.textContent = row ? markerLabel(row) : ' ';
    caption.dataset.saying = String(Boolean(row));
  }

  /* ---------------------------------------------------------------- zoom and pan */

  /**
   * The rectangle of user space currently on screen.
   *
   * **HELD OUTSIDE THE DATA PATH, DELIBERATELY.** `update(rows)` runs on every arriving
   * report, and a zoom stored anywhere that path could touch would be thrown away under
   * a presenter's hand every interval. Nothing in `paint`, `restack` or `showRoute` reads
   * or writes this, which is the whole reason a zoom survives a tick.
   *
   * @type {{x: number, y: number, w: number, h: number}}
   */
  const view = {
    x: 0, y: 0, w: BOX.width, h: BOX.height,
  };

  /**
   * How much of the full zone the visible rectangle is.
   *
   * Every mark that must keep its apparent size is multiplied by this: at the whole zone
   * it is 1, and at four times the zoom it is 0.25, so a thirteen-unit marker is drawn at
   * 3.25 units and lands on the glass at thirteen again.
   *
   * @returns {number} the factor
   */
  function markScale() {
    return view.w / BOX.width;
  }

  /**
   * Holds the visible rectangle inside the estate.
   *
   * Zooming out stops at the whole zone rather than continuing into empty space, and
   * panning stops at its edges. A map a presenter can lose is a map they will lose, in
   * front of the room, and the way back is never the thing they find quickly.
   *
   * @returns {void}
   */
  function clampView() {
    view.w = Math.min(BOX.width, Math.max(BOX.width / MAX_ZOOM, view.w));
    view.h = view.w * (BOX.height / BOX.width);
    view.x = Math.min(BOX.width - view.w, Math.max(0, view.x));
    view.y = Math.min(BOX.height - view.h, Math.max(0, view.y));
  }

  /**
   * Redraws the scale bar for the current zoom.
   *
   * **THE PROJECTION DOES NOT CHANGE AND THE BAR DOES.** A given distance is always the
   * same number of user units; what zooming changes is how many of those units fit across
   * the picture. A bar drawn once would keep its caption while the ground it measured
   * grew, which would make it the only wrong measurement on the screen.
   *
   * @returns {void}
   */
  function paintScale() {
    const k = markScale();
    const bar = scaleBar(projection, view.w * 0.22);
    scale.replaceChildren();
    // The group is counter-scaled so its ticks and caption stay the size they were drawn
    // at, so the bar's own length is divided by k to survive being multiplied back by it
    // — what is drawn still spans exactly `bar.metres` of Singapore.
    const len = bar.units / k;
    scale.setAttribute('transform', `translate(${(view.x + BOX.padding * k).toFixed(2)} `
      + `${(view.y + view.h - 18 * k).toFixed(2)}) scale(${k.toFixed(5)})`);
    scale.append(el('line', { x1: 0, y1: 0, x2: len.toFixed(2), y2: 0 }));
    scale.append(el('line', { x1: 0, y1: -5, x2: 0, y2: 5 }));
    scale.append(el('line', { x1: len.toFixed(2), y1: -5, x2: len.toFixed(2), y2: 5 }));
    const barText = el('text', { x: (len + 8).toFixed(2), y: 4 });
    barText.textContent = bar.label;
    scale.append(barText);
  }

  /**
   * Writes the current view to the SVG, and to everything that must not scale with it.
   *
   * @returns {void}
   */
  function applyView() {
    clampView();
    const k = markScale();
    svg.setAttribute('viewBox', `${view.x.toFixed(2)} ${view.y.toFixed(2)} `
      + `${view.w.toFixed(2)} ${view.h.toFixed(2)}`);
    // SEVERITY IS A SHAPE BEFORE IT IS A COLOUR, AND A SHAPE THAT INFLATES INTO A BLOB AT
    // EIGHT TIMES THE ZOOM HAS STOPPED BEING ONE. The ring, the dot and the invisible
    // pointer target all sit inside the marker's own group, so one transform holds all
    // three at the size they were drawn at — including the target, which is the half of
    // this a presenter reaching for a campus actually notices.
    for (const [id, marker] of markers) {
      const p = positions.get(id);
      if (!p) continue;
      marker.group.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) `
        + `scale(${k.toFixed(5)})`);
    }
    for (const badge of badgeLayer.children) {
      const at = badge.dataset.at;
      if (!at) continue;
      badge.setAttribute('transform', `translate(${at}) scale(${k.toFixed(5)})`);
    }
    paintScale();
    mount.dataset.zoomed = String(view.w < BOX.width - 0.5);
  }

  /**
   * Zooms about a point in user space.
   *
   * Anchored rather than centred, because a gesture over a campus should keep that campus
   * under the pointer. A map that zooms to its own middle makes a presenter chase the
   * thing they were already pointing at.
   *
   * @param {number} factor above one zooms in
   * @param {number} ux the anchor, in user space
   * @param {number} uy the anchor, in user space
   * @returns {void}
   */
  function zoomAbout(factor, ux, uy) {
    const before = view.w;
    view.w = Math.min(BOX.width, Math.max(BOX.width / MAX_ZOOM, view.w / factor));
    view.h = view.w * (BOX.height / BOX.width);
    // The ratio actually achieved, not the one asked for, so the anchor still holds on
    // the step that hits the clamp.
    const actual = view.w / before;
    view.x = ux - (ux - view.x) * actual;
    view.y = uy - (uy - view.y) * actual;
  }

  /**
   * The shape of the drawn area inside the element, in client pixels.
   *
   * `preserveAspectRatio` centres the drawing and letterboxes the remainder, so the drawn
   * area is usually narrower or shorter than the element itself. Computing that inset
   * rather than assuming it away is what keeps an anchored zoom anchored when the pane is
   * a different shape from the map — which it is on every rail and every viewport.
   *
   * @returns {{ox: number, oy: number, w: number, h: number}} the drawn rectangle
   */
  function drawnRect() {
    const r = svg.getBoundingClientRect();
    const boxAspect = BOX.width / BOX.height;
    const wide = r.width / r.height > boxAspect;
    const w = wide ? r.height * boxAspect : r.width;
    const h = wide ? r.height : r.width / boxAspect;
    return {
      ox: r.left + (r.width - w) / 2,
      oy: r.top + (r.height - h) / 2,
      w,
      h,
    };
  }

  /**
   * Turns a client position into user space, for the current view.
   *
   * @param {number} clientX the pointer
   * @param {number} clientY the pointer
   * @returns {{ux: number, uy: number}} the point
   */
  function toUser(clientX, clientY) {
    const d = drawnRect();
    return {
      ux: view.x + ((clientX - d.ox) / d.w) * view.w,
      uy: view.y + ((clientY - d.oy) / d.h) * view.h,
    };
  }

  /**
   * Returns to the whole zone.
   * @returns {void}
   */
  function resetView() {
    view.x = 0;
    view.y = 0;
    view.w = BOX.width;
    view.h = BOX.height;
    applyView();
  }

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const { ux, uy } = toUser(e.clientX, e.clientY);
    zoomAbout(e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP, ux, uy);
    applyView();
  }, { passive: false });

  /** @type {{cx: number, cy: number, x: number, y: number, moved: boolean}|null} */
  let drag = null;
  /** Whether the gesture that just ended was a pan, so its click is not an activation. */
  let panned = false;

  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = {
      cx: e.clientX, cy: e.clientY, x: view.x, y: view.y, moved: false,
    };
  });

  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.cx;
    const dy = e.clientY - drag.cy;
    // FOUR PIXELS OF SLACK, because a trackpad click is never perfectly still and a
    // campus that refused to open because the hand moved two pixels would be a worse
    // defect than no pan at all.
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.moved = true;
    mount.dataset.panning = 'true';
    const d = drawnRect();
    view.x = drag.x - (dx / d.w) * view.w;
    view.y = drag.y - (dy / d.h) * view.h;
    applyView();
  });

  /**
   * Ends a drag, remembering whether it moved.
   * @returns {void}
   */
  function endDrag() {
    panned = Boolean(drag && drag.moved);
    drag = null;
    delete mount.dataset.panning;
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('pointerleave', endDrag);

  // A PAN THAT ENDS OVER A CAMPUS MUST NOT OPEN IT. The pointer target is eleven units
  // wide and the estate is dense, so a drag almost always finishes on top of some school
  // — and landing on a campus twin the presenter did not ask for, mid sentence, is the
  // kind of thing that ends a demo.
  svg.addEventListener('click', (e) => {
    if (!panned) return;
    panned = false;
    e.stopPropagation();
    e.preventDefault();
  }, { capture: true });

  // Keyboard zoom and pan, listened for on the mount rather than on a focusable SVG, so
  // the map does not add a forty-ninth tab stop in front of the forty-eight campuses.
  // Arrows are free here: `main.js` routes them to the replay slider only when the
  // mounted section exposes `scrub`, which is the campus twin and never a map.
  mount.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const cx = view.x + view.w / 2;
    const cy = view.y + view.h / 2;
    if (e.key === 'ArrowLeft') view.x -= PAN_STEP * view.w;
    else if (e.key === 'ArrowRight') view.x += PAN_STEP * view.w;
    else if (e.key === 'ArrowUp') view.y -= PAN_STEP * view.h;
    else if (e.key === 'ArrowDown') view.y += PAN_STEP * view.h;
    else if (e.key === '+' || e.key === '=') zoomAbout(ZOOM_STEP, cx, cy);
    else if (e.key === '-' || e.key === '_') zoomAbout(1 / ZOOM_STEP, cx, cy);
    else if (e.key === '0') resetView();
    else return;
    e.preventDefault();
    applyView();
  });

  /**
   * The zoom controls.
   *
   * **APPENDED AFTER THE MARKERS AND POSITIONED OVER THEM.** Reading order is the estate
   * first and the instrument second, which is the order a reviewer wants; a control group
   * placed first would put three buttons in front of the data on every tab through.
   *
   * There is a wheel and there is a drag, and neither of them is discoverable. A buyer
   * watching a demo will not try a gesture nobody told them about, and a presenter on a
   * borrowed laptop may not have the trackpad they rehearsed on.
   */
  const zoomBar = document.createElement('div');
  zoomBar.className = 'campus-map__zoom';

  /**
   * Adds one control.
   *
   * @param {string} glyph what it shows
   * @param {string} label what it is called
   * @param {() => void} run what it does
   * @returns {HTMLButtonElement} the button
   */
  function zoomButton(glyph, label, run) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'campus-map__zoom-button';
    b.textContent = glyph;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.addEventListener('click', run);
    zoomBar.append(b);
    return b;
  }

  zoomButton('−', 'Zoom out', () => {
    zoomAbout(1 / ZOOM_STEP, view.x + view.w / 2, view.y + view.h / 2);
    applyView();
  });
  zoomButton('+', 'Zoom in', () => {
    zoomAbout(ZOOM_STEP, view.x + view.w / 2, view.y + view.h / 2);
    applyView();
  });
  // THE WAY BACK IS ALWAYS THERE, not only once it is needed. A reset that appeared on
  // first zoom would be a control that moved, and the hand reaching for it in front of
  // the room would reach for where it used to be.
  zoomButton('⌂', 'Show the whole zone', resetView);
  mount.append(zoomBar);

  /**
   * How near the top of the stack a state belongs.
   *
   * **THE WORST CAMPUS MUST NOT BE UNDERNEATH A QUIET ONE.** Markers are built in ranked
   * order, so without this the 45 campuses within thresholds are painted last and a
   * neighbour eleven units away covers the one pin the room is looking for — and takes
   * its click. Cheap to redo for 48 elements, so it is redone whenever a state changes.
   *
   * @param {string} state the marker state
   * @returns {number} the layer
   */
  function layer(state) {
    if (state === 'CRITICAL') return 3;
    if (state === 'WARNING') return 2;
    if (state === 'STALE') return 1;
    return 0;
  }

  /**
   * Re-appends markers worst-last.
   * @param {Array<object>} ordered the ranked rows
   * @returns {void}
   */
  function restack(ordered) {
    const byLayer = [...ordered]
      .sort((a, b) => layer(markerState(a)) - layer(markerState(b)));
    for (const row of byLayer) {
      const marker = markers.get(row.campus.id);
      if (marker) markerLayer.append(marker.group);
    }
  }

  /**
   * Applies a row's state to its marker.
   * @param {object} row the row
   * @returns {void}
   */
  function paint(row) {
    const marker = markers.get(row.campus.id);
    if (!marker) return;
    const state = markerState(row);
    marker.group.dataset.state = state;
    if (row.stale > 0) marker.group.dataset.stale = 'true';
    else delete marker.group.dataset.stale;
    marker.dot.setAttribute('r', String(RADIUS[state] ?? RADIUS.NORMAL));
    marker.group.setAttribute('aria-label', markerLabel(row));
  }

  for (const row of rows) paint(row);
  restack(rows);
  // The whole zone, with the scale bar and the marker counter-scale computed rather than
  // assumed — so the first frame goes through exactly the path every later frame does.
  applyView();

  return {
    /**
     * Repaints every marker from the current ranking.
     * @param {Array<object>} next the ranked rows
     * @returns {void}
     */
    update(next) {
      for (const row of next) paint(row);
      restack(next);
      // THE CAPTION HAS TO AGE WITH THE MARKERS. It states a severity word and counts,
      // so a caption held from before a tick would be describing a campus that has since
      // changed — the marker's own accessible name is repainted above, and the words on
      // screen have to be the same words.
      for (const row of next) rowFor.set(row.campus.id, row);
      if (saying !== null) say(saying);
    },

    /**
     * Highlights one campus, or none.
     * @param {string|null} campusId the campus
     * @returns {void}
     */
    highlight(campusId) {
      for (const [id, marker] of markers) {
        if (id === campusId) marker.group.dataset.highlight = 'true';
        else delete marker.group.dataset.highlight;
      }
      // The highlighted marker is drawn last so it is not overlapped by its neighbours —
      // campuses in the same cluster sit close enough together to occlude one another.
      const marker = campusId ? markers.get(campusId) : null;
      if (marker) markerLayer.append(marker.group);
    },

    /**
     * Draws one route over the map, in visiting order.
     *
     * **APPENDS, IT DOES NOT REBUILD.** The markers are untouched — they were built once
     * and a presenter may have one of them focused. Switching trades replaces the contents
     * of two small layers and nothing else, which is also why this can be called on every
     * tick without the map flickering.
     *
     * An empty list clears the route. It does not draw an empty one.
     *
     * @param {ReadonlyArray<string>} campusIds the stops, in visiting order
     * @returns {void}
     */
    showRoute(campusIds) {
      routeLayer.replaceChildren();
      badgeLayer.replaceChildren();
      for (const [id, marker] of markers) {
        if (campusIds.includes(id)) marker.group.dataset.onRoute = 'true';
        else delete marker.group.dataset.onRoute;
      }
      if (!campusIds || campusIds.length === 0) return;

      const points = campusIds
        .map((id) => positions.get(id))
        .filter((p) => p !== undefined);
      if (points.length === 0) return;

      if (points.length > 1) {
        routeLayer.append(el('polyline', {
          class: 'campus-map__leg',
          points: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
          fill: 'none',
          // The leg is drawn in user space, so zooming in would thicken it and close up
          // its dashes until the route read as a solid border rather than a journey.
          'vector-effect': 'non-scaling-stroke',
        }));
      }

      points.forEach((p, i) => {
        // OFFSET UP AND RIGHT of the marker, clear of the critical ring at 19 units, so a
        // badge never sits on top of the severity shape it is annotating.
        const bx = p.x + 18;
        const by = p.y - 18;
        const badge = el('g', {
          class: 'campus-map__badge',
          transform: `translate(${bx.toFixed(1)} ${by.toFixed(1)}) scale(${markScale().toFixed(5)})`,
        });
        // ITS ANCHOR, KEPT ON THE ELEMENT. A route is redrawn on every tick and a zoom can
        // change between two of them, so `applyView` has to be able to re-place a badge it
        // did not create without reprojecting the campus underneath it.
        badge.dataset.at = `${bx.toFixed(1)} ${by.toFixed(1)}`;
        // THIRTEEN UNITS, the same as a critical marker. A stop number is read from the
        // back of a room across a projector, and the first draft at eleven was legible on
        // a laptop and not much else.
        badge.append(el('circle', {
          class: 'campus-map__badge-disc', r: 13, 'vector-effect': 'non-scaling-stroke',
        }));
        const text = el('text', {
          class: 'campus-map__badge-text',
          x: 0,
          y: 6,
          'text-anchor': 'middle',
        });
        text.textContent = String(i + 1);
        badge.append(text);
        badgeLayer.append(badge);
      });
    },
  };
}
