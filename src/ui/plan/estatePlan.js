/**
 * estatePlan.js — the island, flat, with every school under contract on it.
 *
 * **THE ESTABLISHING SHOT.** Fifty-five planning areas from URA's Master Plan, the ones that
 * hold a school under contract tinted, and forty-eight markers at their real coordinates.
 * An onboarded school is its crest in a status ring with its open counts as badges; the
 * catalogue is a small dot. Every name is one hover away, and none is printed: forty-eight
 * plates over one island is a wall of text with the two that matter buried in it.
 *
 * **GROUND POINTS NEVER MOVE.** An FM contractor knows where these campuses are. Where two
 * onboarded markers would overlap, they lift onto a stem and separate; the stem ends where
 * the school actually is.
 *
 * Built once per set of onboarded schools and updated in place on every report, so the
 * markers do not flicker and a focused one keeps its focus.
 *
 * @module ui/plan/estatePlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import { PLANNING_AREAS, islandBounds, ringContains } from '../../data/singapore.js';
import {
  el, extent, ringPath, root, viewBoxFor,
} from './svg.js';
import {
  countsInWords, createOverlay, dotMarker, pointMarker, quietLine,
} from './markers.js';

/** The island's width in drawing units. About a unit a pixel on a wide stage. */
const ISLAND_WIDTH = 1000;

/**
 * Projects longitude and latitude into drawing units.
 *
 * **EQUIRECTANGULAR, CORRECTED FOR LATITUDE, AND THAT IS ENOUGH HERE.** Singapore spans
 * about half a degree; at this scale the difference between this and a proper projection is
 * under a pixel. What would NOT be acceptable is skipping the cosine correction, which
 * stretches the island east–west by about a fifth and makes a shape every person in the room
 * recognises look subtly wrong.
 *
 * @param {object} bounds the island's extent
 * @returns {(lng: number, lat: number) => [number, number]} the projection
 */
export function projector(bounds) {
  const midLat = (bounds.minLat + bounds.maxLat) / 2;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const spanX = (bounds.maxLng - bounds.minLng) * kx;
  const scale = ISLAND_WIDTH / spanX;
  const cx = (bounds.minLng + bounds.maxLng) / 2;
  // NEGATED, so north is up, the way every map of the island is drawn.
  return (lng, lat) => [(lng - cx) * kx * scale, -(lat - midLat) * scale];
}

/**
 * Builds the island.
 *
 * @param {object} spec what to draw
 * @param {Document} spec.doc the document
 * @param {ReadonlyArray<object>} spec.schools every school in the roster
 * @param {(id: string) => boolean} spec.isOnboarded whether a school has a package
 * @param {(id: string) => object|null} spec.rollUpOf a school's roll-up, or null before it reports
 * @param {(id: string) => string|null} spec.crestUrl a school's crest, or null
 * @param {(name: string) => string} spec.monogram the letters for a school with no crest
 * @param {(id: string) => void} spec.onOpen a school was activated
 * @returns {object} the plan
 */
export function buildEstatePlan({
  doc, schools, isOnboarded, rollUpOf, crestUrl, monogram, onOpen,
}) {
  const project = projector(islandBounds());
  const all = [];
  for (const pa of PLANNING_AREAS) {
    for (const ring of pa.rings) for (const [lng, lat] of ring) all.push(project(lng, lat));
  }
  const viewBox = viewBoxFor(extent(all), 24);
  const svg = root(doc, viewBox, 'The South Zone estate on the island');

  // Which planning areas hold a school under contract, so the land is tinted under them.
  const estateAreas = new Set();
  for (const school of schools) {
    for (const pa of PLANNING_AREAS) {
      if (pa.rings.some((ring) => ringContains({ lng: school.lng, lat: school.lat }, ring))) {
        estateAreas.add(pa.code);
      }
    }
  }

  const land = el(doc, 'g', { class: 'estate__land' });
  for (const pa of PLANNING_AREAS) {
    for (const ring of pa.rings) {
      const path = el(doc, 'path', {
        class: 'plan__land',
        d: ringPath(ring.map(([lng, lat]) => project(lng, lat))),
        'data-estate': String(estateAreas.has(pa.code)),
      });
      const title = el(doc, 'title');
      title.textContent = pa.name;
      path.appendChild(title);
      land.appendChild(path);
    }
  }
  svg.appendChild(land);

  const overlay = createOverlay(doc, { viewBox, fan: true });

  // --- the catalogue: a dot each, its name on hover, and something to do about it -----
  for (const school of schools) {
    if (isOnboarded(school.id)) continue;
    const dot = dotMarker(doc, {
      data: { school: school.id, onboarded: 'false' },
      name: school.name,
      meta: `Cluster ${school.cluster} · under contract, not instrumented`,
      label: `${school.name}, cluster ${school.cluster}. Under contract, not instrumented. Start onboarding.`,
      onOpen: () => onOpen(school.id),
    });
    overlay.add(dot.element, project(school.lng, school.lat), { card: dot.card });
  }

  // --- the onboarded schools: crest, ring, badges -----------------------------------
  /** @type {Map<string, {marker: object, school: object}>} */
  const pins = new Map();
  for (const school of schools.filter((s) => isOnboarded(s.id))) {
    const url = crestUrl(school.id);
    let face;
    if (url) {
      face = doc.createElement('img');
      face.className = 'marker__crest';
      face.src = url;
      face.alt = '';
    } else {
      face = doc.createElement('span');
      face.className = 'marker__mono';
      face.textContent = monogram(school.name);
    }
    const marker = pointMarker(doc, {
      kind: 'school',
      data: { school: school.id, onboarded: 'true' },
      face,
      onOpen: () => onOpen(school.id),
    });
    overlay.add(marker.element, project(school.lng, school.lat), { head: true, card: marker.card });
    pins.set(school.id, { marker, school });
  }

  const element = doc.createElement('div');
  element.className = 'planView';
  element.append(svg, overlay.element);

  /**
   * Writes every onboarded school's status onto its marker.
   * @param {{rollUpOf: (id: string) => object|null}} ctx the store's roll-ups
   * @returns {void}
   */
  function update(ctx) {
    for (const { marker, school } of pins.values()) {
      const rolled = ctx.rollUpOf(school.id);
      const node = rolled?.school ?? null;
      const status = node?.status ?? STATUS.NO_DATA;
      const open = countsInWords(node);
      marker.update({
        status,
        counts: node,
        card: {
          name: school.name,
          meta: `Cluster ${school.cluster}`,
          quiet: quietLine(status),
        },
        label: `${school.name}, cluster ${school.cluster}. ${STATUS_WORDS[status]}`
          + `${open ? `: ${open}` : ''}. Open its site plan.`,
      });
    }
  }
  update({ rollUpOf });

  return {
    element,
    update,
    mount: () => overlay.mount(),
    destroy: () => overlay.destroy(),
    /**
     * Where a school's marker is on screen, for the zoom.
     * @param {string} id the school
     * @returns {Element|null} its marker
     */
    targetOf: (id) => pins.get(id)?.marker.element ?? null,
  };
}

/**
 * What is open at a school, in the fewest words. Zero is suppressed, never printed.
 * @param {{critical: number, stale: number, warning: number}} node the counts
 * @returns {string} the figure
 */
export function openCounts(node) {
  return [
    node.critical ? `${node.critical} crit` : null,
    node.stale ? `${node.stale} stale` : null,
    node.warning ? `${node.warning} warning` : null,
  ].filter(Boolean).join(' · ');
}
