/**
 * estatePlan.js — the island, flat, with every school under contract on it.
 *
 * **THE ESTABLISHING SHOT.** Fifty-five planning areas from URA's Master Plan, the ones that
 * hold a school under contract tinted, and forty-eight markers at their real coordinates.
 * The two onboarded schools carry a crest, a status ring, a plate with the school's name
 * and its severity as a word; the catalogue is drawn small, without a plate, because
 * forty-six plates over one island is a wall of text with the two that matter buried in it.
 *
 * **GROUND POINTS NEVER MOVE.** An FM contractor knows where these campuses are. Where two
 * onboarded plates would overlap, the plate moves and a leader runs back to the marker.
 *
 * Built once per set of onboarded schools and updated in place on every report, so the
 * markers do not flicker and a focused one keeps its focus.
 *
 * @module ui/plan/estatePlan
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import { PLANNING_AREAS, islandBounds, ringContains } from '../../data/singapore.js';
import {
  control, el, extent, inspect, ringPath, root, round, text, viewBoxFor,
} from './svg.js';

/** The island's width in drawing units. About a unit a pixel on a wide stage. */
const ISLAND_WIDTH = 1000;
const CATALOGUE_R = 4;
const ONBOARDED_R = 15;
const PLATE_H = 34;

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
 * @param {(id: string) => void} spec.onInspect a school's inspect control was activated
 * @returns {{element: SVGSVGElement, update: (ctx: {rollUpOf: (id: string) => object|null}) => void}} the plan
 */
export function buildEstatePlan({
  doc, schools, isOnboarded, rollUpOf, crestUrl, monogram, onOpen, onInspect,
}) {
  const project = projector(islandBounds());
  const all = [];
  for (const pa of PLANNING_AREAS) {
    for (const ring of pa.rings) for (const [lng, lat] of ring) all.push(project(lng, lat));
  }
  const svg = root(doc, viewBoxFor(extent(all), 24), 'The South Zone estate on the island');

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

  // --- the catalogue: small, plateless, and still a control -----------------------------
  const catalogue = el(doc, 'g', { class: 'estate__catalogue' });
  const onboarded = el(doc, 'g', { class: 'estate__onboarded' });
  svg.append(catalogue, onboarded);

  /** @type {Map<string, {ring: SVGElement, word: SVGElement, counts: SVGElement}>} */
  const pins = new Map();

  for (const school of schools) {
    if (isOnboarded(school.id)) continue;
    const [x, y] = project(school.lng, school.lat);
    const g = el(doc, 'g', {
      class: 'pin', 'data-school': school.id, 'data-onboarded': 'false',
      transform: `translate(${round(x)} ${round(y)})`,
    });
    g.appendChild(el(doc, 'circle', { class: 'pin__dot', r: CATALOGUE_R }));
    const title = el(doc, 'title');
    title.textContent = `${school.name} · Cluster ${school.cluster} · under contract, not instrumented`;
    g.appendChild(title);
    control(g, `${school.name}, cluster ${school.cluster}. Under contract, not instrumented. Start onboarding.`, () => onOpen(school.id));
    catalogue.appendChild(g);
  }

  // --- the onboarded schools: crest, ring, plate, word -----------------------------
  const plates = [];
  for (const school of schools.filter((s) => isOnboarded(s.id))) {
    const [x, y] = project(school.lng, school.lat);
    const g = el(doc, 'g', {
      class: 'pin', 'data-school': school.id, 'data-onboarded': 'true',
    });
    const marker = el(doc, 'g', { transform: `translate(${round(x)} ${round(y)})` });
    const ring = el(doc, 'circle', { class: 'pin__ring', r: ONBOARDED_R });
    marker.appendChild(ring);
    marker.appendChild(el(doc, 'circle', { class: 'pin__plateBg pin__crestBg', r: ONBOARDED_R - 3 }));
    const url = crestUrl(school.id);
    if (url) {
      const clipId = `crest-clip-${school.id}`;
      const clip = el(doc, 'clipPath', { id: clipId });
      clip.appendChild(el(doc, 'circle', { r: ONBOARDED_R - 3 }));
      marker.appendChild(clip);
      const size = (ONBOARDED_R - 3) * 2;
      marker.appendChild(el(doc, 'image', {
        href: url, x: -size / 2, y: -size / 2, width: size, height: size,
        'clip-path': `url(#${clipId})`, preserveAspectRatio: 'xMidYMid meet',
      }));
    } else {
      marker.appendChild(text(doc, 0, 4, monogram(school.name), { cls: 'pin__mono', size: 10 }));
    }
    g.appendChild(marker);

    // The plate: name, word and counts. Placed to the right of the marker; moved if it
    // would sit on another onboarded school's plate.
    const width = Math.max(school.name.length, 28) * 6.4 + 20;
    const plate = el(doc, 'g', { class: 'pin__plate' });
    plate.appendChild(el(doc, 'rect', {
      class: 'pin__plateBg', width, height: PLATE_H, rx: 6,
    }));
    plate.appendChild(text(doc, 9, 14, school.name, { cls: 'pin__name', size: 11, anchor: 'start' }));
    const word = text(doc, 9, 27, '', { cls: 'pin__word', size: 9, anchor: 'start' });
    plate.appendChild(word);
    const counts = text(doc, width - 30, 27, '', { cls: 'pin__counts', size: 9, anchor: 'end' });
    plate.appendChild(counts);
    g.appendChild(plate);

    const leader = el(doc, 'line', { class: 'pin__leader' });
    g.insertBefore(leader, marker);

    control(g, `${school.name}, cluster ${school.cluster}. Onboarded. Open its site plan.`, () => onOpen(school.id));
    plate.appendChild(inspect(doc, width - 12, PLATE_H / 2, 8, `What is at ${school.name}`, () => onInspect(school.id)));
    onboarded.appendChild(g);
    plates.push({
      x: x + ONBOARDED_R + 8, y: y - PLATE_H / 2, w: width, h: PLATE_H, plate, leader, mx: x, my: y,
    });
    pins.set(school.id, { ring, word, counts });
  }

  // **PLATES SEPARATE; GROUND POINTS DO NOT.** Two onboarded schools a kilometre apart are
  // a few units apart here, so their plates would print on top of each other. The later one
  // is dropped below the earlier and a leader runs back to where the school actually is.
  plates.sort((a, b) => a.y - b.y || a.x - b.x);
  const placed = [];
  for (const p of plates) {
    for (const q of placed) {
      const overlaps = p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;
      if (overlaps) p.y = q.y + q.h + 8;
    }
    placed.push(p);
    p.plate.setAttribute('transform', `translate(${round(p.x)} ${round(p.y)})`);
    p.leader.setAttribute('x1', round(p.mx));
    p.leader.setAttribute('y1', round(p.my));
    p.leader.setAttribute('x2', round(p.x));
    p.leader.setAttribute('y2', round(p.y + p.h / 2));
  }

  /**
   * Writes every onboarded school's status onto its marker.
   * @param {{rollUpOf: (id: string) => object|null}} ctx the store's roll-ups
   * @returns {void}
   */
  function update(ctx) {
    for (const [id, pin] of pins) {
      const rolled = ctx.rollUpOf(id);
      const status = rolled?.school.status ?? STATUS.NO_DATA;
      pin.ring.dataset.status = status;
      pin.word.dataset.status = status;
      pin.word.textContent = STATUS_WORDS[status].toUpperCase();
      pin.counts.textContent = rolled ? openCounts(rolled.school) : '';
    }
  }
  update({ rollUpOf });

  return { element: svg, update };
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
