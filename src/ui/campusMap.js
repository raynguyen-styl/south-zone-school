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
  if (row.stale > 0) parts.push(`${row.stale} sensor not reporting.`);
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
    const ring = el('circle', { class: 'campus-map__ring', r: RADIUS.CRITICAL + 6 });
    const dot = el('circle', { class: 'campus-map__dot', r: RADIUS.NORMAL });

    // AN INVISIBLE TARGET, LARGER THAN THE MARK. A campus within thresholds is drawn at
    // six user units — about six pixels on a projector — and a presenter reaching for it
    // with a trackpad in front of the room will miss. The pointer target is the same size
    // for every campus regardless of how small its mark is, which is also why the quiet
    // campuses can be drawn as small as they are.
    const hit = el('circle', { class: 'campus-map__hit', r: HIT_RADIUS });

    group.append(ring, dot, hit);

    group.addEventListener('pointerenter', () => onHighlight?.(row.campus.id));
    group.addEventListener('pointerleave', () => onHighlight?.(null));
    group.addEventListener('focus', () => onHighlight?.(row.campus.id));
    group.addEventListener('blur', () => onHighlight?.(null));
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

  // The scale bar, computed from the projection rather than drawn and captioned.
  const bar = scaleBar(projection, BOX.width * 0.22);
  const scale = el('g', { class: 'campus-map__scale', 'aria-hidden': 'true' });
  const barY = BOX.height - 18;
  const barX = BOX.padding;
  scale.append(el('line', {
    x1: barX, y1: barY, x2: barX + bar.units, y2: barY,
  }));
  scale.append(el('line', {
    x1: barX, y1: barY - 5, x2: barX, y2: barY + 5,
  }));
  scale.append(el('line', {
    x1: barX + bar.units, y1: barY - 5, x2: barX + bar.units, y2: barY + 5,
  }));
  const barText = el('text', { x: barX + bar.units + 8, y: barY + 4 });
  barText.textContent = bar.label;
  scale.append(barText);
  svg.append(scale);

  mount.replaceChildren();
  mount.classList.add('campus-map');
  mount.append(svg);

  // WHAT THIS MAP IS, ON THE MAP. Positions are real; the absence of a coastline is not
  // an oversight and the viewer should not have to wonder.
  const note = document.createElement('p');
  note.className = 'campus-map__note';
  note.textContent = 'Real campus coordinates, plotted without a basemap — '
    + 'this build makes no network request.';
  mount.append(note);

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

  return {
    /**
     * Repaints every marker from the current ranking.
     * @param {Array<object>} next the ranked rows
     * @returns {void}
     */
    update(next) {
      for (const row of next) paint(row);
      restack(next);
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
        }));
      }

      points.forEach((p, i) => {
        // OFFSET UP AND RIGHT of the marker, clear of the critical ring at 19 units, so a
        // badge never sits on top of the severity shape it is annotating.
        const bx = p.x + 18;
        const by = p.y - 18;
        const badge = el('g', {
          class: 'campus-map__badge',
          transform: `translate(${bx.toFixed(1)} ${by.toFixed(1)})`,
        });
        // THIRTEEN UNITS, the same as a critical marker. A stop number is read from the
        // back of a room across a projector, and the first draft at eleven was legible on
        // a laptop and not much else.
        badge.append(el('circle', { class: 'campus-map__badge-disc', r: 13 }));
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
