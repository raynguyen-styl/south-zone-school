/**
 * estateMap.js — Singapore, raised off the page, with a crest standing on every campus.
 *
 * **THE ONLY THREE-DIMENSIONAL THING HERE IS THE DRAWING.** There is no WebGL, no tile
 * service, no library and no network request. The 55 planning areas of the island are
 * projected once with the same equirectangular projection the portfolio uses, then tilted
 * and extruded in SVG: each area is a top face and a run of side faces, painted back to
 * front. It reads as a relief model of the island because that is what it is, and it
 * costs one module rather than a dependency the pitch laptop has to be able to run.
 *
 * **WHAT IS REAL.** The coastline and every boundary are URA's, simplified. Every pin
 * stands on a coordinate resolved against OneMap. Every crest is the school's own, as MOE
 * publishes it. The map states all three on the screen where they are drawn.
 *
 * **ONE CAMPUS OPENS; THE REST SAY WHY THEY DO NOT.** A pin is enabled when the roster says
 * the campus carries an authored site plan, and disabled otherwise — the decision is made
 * from data handed in, never from a name in this file. A disabled pin is drawn greyed, is
 * skipped by the keyboard, and says in the caption what it is waiting for.
 *
 * Severity is not drawn here. This screen answers "where is the contract" and "which
 * school shall we open"; the portfolio answers "what is wrong", and putting both on one
 * map would put a red ring round a crest, which is a school badge with an alarm on it.
 *
 * @module ui/estateMap
 */

import { createProjection, padBounds } from './projection.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

/** The SVG user-space box, before the tilt. The same box as the portfolio's map. */
const BOX = Object.freeze({ width: 1000, height: 660, padding: 24 });

/**
 * The tilt: how much a unit of north-south distance is foreshortened on screen. One is a
 * plan view, zero is a horizon; 0.6 is the angle at which the extrusion reads as depth
 * without the north of the island collapsing into a strip.
 */
const TILT = 0.6;

/** How tall a planning area stands, in user units, and how much taller a contract area is. */
const RELIEF = Object.freeze({ land: 9, estate: 22 });

/** How far below the land its shadow falls, in user units. */
const SHADOW_DROP = 16;

/** The crest disc's radius and the stem beneath it, in screen-scaled user units. */
const PIN = Object.freeze({ radius: 17, stem: 22, gap: 3 });

/** Zoom limits, as fractions of the whole box: eight times in, like the portfolio's map. */
const MAX_ZOOM = 8;
const ZOOM_STEP = 1.25;
const PAN_STEP = 0.12;

/** Below this fraction of the whole box a pin is drawn as a crest; above it, as a dot. */
const CREST_VISIBLE_BELOW = 0.5;

/** The clearance a settled disc keeps, in user units. See `liftDiscs`. */
const SETTLE_EPSILON = 0.01;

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
 * Tilts a projected point and lifts it by a height.
 *
 * The tilt is a scale of y about the box's middle, so the island stays centred; the lift
 * is straight up the screen, which is what a vertical edge is under an oblique view.
 *
 * @param {{x: number, y: number}} p the projected point
 * @param {number} z the height, in user units
 * @returns {{x: number, y: number}} the screen point
 */
export function oblique(p, z) {
  return {
    x: p.x,
    y: BOX.height / 2 + (p.y - BOX.height / 2) * TILT - z,
  };
}

/**
 * The side faces of an extruded ring: one quad per edge, ground to top.
 *
 * Only the faces that face the viewer are worth drawing — the ones on the ring's southern
 * edges — but which edges those are depends on the ring's winding, and URA's data does
 * not promise one. All of them are drawn and the top face covers the ones that face away,
 * which is what a painter's algorithm buys.
 *
 * @param {Array<{x: number, y: number}>} ring the projected ring
 * @param {number} z the height
 * @returns {string} one path with a subpath per face
 */
export function sideFaces(ring, z) {
  const parts = [];
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const at = oblique(a, z);
    const bt = oblique(b, z);
    const ab = oblique(a, 0);
    const bb = oblique(b, 0);
    parts.push(`M ${at.x} ${at.y} L ${bt.x} ${bt.y} L ${bb.x} ${bb.y} L ${ab.x} ${ab.y} Z`);
  }
  return parts.join(' ');
}

/**
 * The top face of an extruded ring.
 * @param {Array<{x: number, y: number}>} ring the projected ring
 * @param {number} z the height
 * @returns {string} the path
 */
export function topFace(ring, z) {
  return `M ${ring.map((p) => { const t = oblique(p, z); return `${t.x} ${t.y}`; }).join(' L ')} Z`;
}

/**
 * Whether a point is inside a projected ring. Even-odd.
 * @param {{x: number, y: number}} p the point
 * @param {Array<{x: number, y: number}>} ring the ring
 * @returns {boolean} true if inside
 */
function contains(p, ring) {
  let c = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    const a = ring[i];
    const b = ring[k];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      c = !c;
    }
  }
  return c;
}

/**
 * Pushes overlapping discs apart, upward only.
 *
 * Every pin keeps its true ground point; what moves is how far up its stem the crest sits.
 * Pins are taken south to north, and a disc that would land on one already placed is
 * lifted until it clears every disc it touched. Upward only, so a crest is always above
 * the campus it names and a stem never crosses another pin's ground point.
 *
 * Pure, and in screen units, so it can be run for whatever zoom the map is at.
 *
 * @param {Array<{id: string, x: number, y: number}>} pins ground points, screen units
 * @param {number} radius the disc radius
 * @param {number} stem the shortest stem
 * @returns {Map<string, number>} pin id → the disc centre's y
 */
export function liftDiscs(pins, radius, stem) {
  const placed = [];
  const out = new Map();
  const minGap = radius * 2 + PIN.gap;
  for (const pin of [...pins].sort((a, b) => b.y - a.y || a.x - b.x)) {
    let cy = pin.y - stem - radius;
    let moved = true;
    // **THE SETTLE IS BOUNDED, AND THE EPSILON IS NOT OPTIONAL.** A disc that has just
    // been lifted to exactly clear another sits at `other.y - need`, and floating point
    // makes `other.y - (other.y - need)` come back a hair UNDER `need` often enough to
    // retrigger the same lift forever — which is a hung tab rather than a wrong pin. The
    // epsilon settles it; the counter means an input nobody anticipated costs a crooked
    // crest instead of the demonstration.
    for (let guard = 0; moved && guard <= placed.length + 2; guard += 1) {
      moved = false;
      for (const other of placed) {
        const dx = Math.abs(other.x - pin.x);
        if (dx >= minGap) continue;
        const need = Math.sqrt(minGap * minGap - dx * dx);
        if (Math.abs(other.y - cy) < need - SETTLE_EPSILON) {
          cy = other.y - need - SETTLE_EPSILON;
          moved = true;
        }
      }
    }
    placed.push({ x: pin.x, y: cy });
    out.set(pin.id, cy);
  }
  return out;
}

/**
 * Creates the map.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {ReadonlyArray<object>} options.areas the planning areas, with `rings` of [lng, lat]
 * @param {ReadonlyArray<object>} options.campuses the campuses, with `lat`, `lng`, `name`
 * @param {(campusId: string) => {enabled: boolean, reason?: string}} options.enabledFor
 *   whether a campus opens from here, and why not
 * @param {(campusId: string) => string|null} options.crestUrl a campus's crest, or null
 * @param {(name: string) => string} options.monogram letters for a campus without a crest
 * @param {{minLat: number, maxLat: number, minLng: number, maxLng: number}} options.island
 *   the island's bounds
 * @param {{minLat: number, maxLat: number, minLng: number, maxLng: number}} options.estate
 *   the contract estate's bounds, which the map opens on
 * @param {string} options.basis the provenance sentence drawn under the map
 * @param {(campusId: string|null) => void} [options.onHighlight] hover or focus
 * @param {(campusId: string) => void} [options.onActivate] an enabled campus was chosen
 * @returns {{highlight: (id: string|null) => void, frame: (mode: string) => void,
 *   caption: (text: string) => void}} the map
 */
export function createEstateMap(mount, {
  areas, campuses, enabledFor, crestUrl, monogram, island, estate, basis,
  onHighlight, onActivate,
}) {
  mount.classList.add('estate-map');
  const projection = createProjection(padBounds(island, 0.03), BOX);

  const svg = el('svg', {
    viewBox: `0 0 ${BOX.width} ${BOX.height}`,
    class: 'estate-map__svg',
    role: 'group',
    'aria-label': 'Singapore, with every campus under contract marked by its crest',
    preserveAspectRatio: 'xMidYMid meet',
  });

  // --- the land -----------------------------------------------------------
  //
  // Painted in the order a painter would: shadow, every side face north to south, then
  // every top face. A side that faces away from the viewer is covered by its own top; a
  // south-facing side that another area stands in front of is covered by that area's top,
  // because that area is painted later. Two passes and no depth sort beyond latitude.
  const projected = areas.map((a) => ({
    area: a,
    rings: a.rings.map((ring) => ring.map(([lng, lat]) => projection.project({ lat, lng }))),
    estate: false,
  }));
  for (const c of campuses) {
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) continue;
    const p = projection.project(c);
    const hit = projected.find((a) => a.rings.some((r) => contains(p, r)));
    if (hit) hit.estate = true;
  }
  // North first: the side faces of a northern area must be under the top of the area in
  // front of it.
  projected.sort((a, b) => {
    const ay = Math.max(...a.rings.flat().map((p) => p.y));
    const by = Math.max(...b.rings.flat().map((p) => p.y));
    return ay - by;
  });

  const shadow = el('g', { class: 'estate-map__shadow', 'aria-hidden': 'true' });
  const sides = el('g', { class: 'estate-map__sides', 'aria-hidden': 'true' });
  const tops = el('g', { class: 'estate-map__tops', 'aria-hidden': 'true' });
  const areaLabels = el('g', { class: 'estate-map__areas', 'aria-hidden': 'true' });
  for (const a of projected) {
    const z = a.estate ? RELIEF.estate : RELIEF.land;
    for (const ring of a.rings) {
      shadow.append(el('path', { d: topFace(ring, -SHADOW_DROP) }));
      const side = el('path', { class: 'estate-map__side', d: sideFaces(ring, z) });
      const top = el('path', { class: 'estate-map__top', d: topFace(ring, z) });
      if (a.estate) {
        side.dataset.estate = 'true';
        top.dataset.estate = 'true';
      }
      sides.append(side);
      tops.append(top);
    }
    // The area's name on its top face, for the planning areas the contract reaches. A
    // reader who knows Singapore places the estate from these before reading a crest.
    //
    // COUNTER-SCALED WITH THE ZOOM, like the pins. A font size inside an SVG is in the
    // viewBox's own units, so a name set once grows as the map is zoomed in and ends up
    // shouting across the estate at the very zoom the estate is read at.
    if (a.estate) {
      const biggest = a.rings.reduce((best, r) => (r.length > best.length ? r : best), a.rings[0]);
      const cx = biggest.reduce((n, p) => n + p.x, 0) / biggest.length;
      const cy = biggest.reduce((n, p) => n + p.y, 0) / biggest.length;
      const t = oblique({ x: cx, y: cy }, z);
      const label = el('text', { class: 'estate-map__area', x: 0, y: 0 });
      label.textContent = a.area.name;
      const holder = el('g', { class: 'estate-map__area-holder' });
      holder.dataset.at = `${t.x.toFixed(1)} ${t.y.toFixed(1)}`;
      holder.append(label);
      areaLabels.append(holder);
    }
  }
  svg.append(shadow, sides, tops, areaLabels);

  // --- the pins -------------------------------------------------------------
  const defs = el('defs');
  svg.append(defs);
  const pinLayer = el('g', { class: 'estate-map__pins' });
  svg.append(pinLayer);

  /** @type {Map<string, {group: SVGElement, stem: SVGElement, disc: SVGElement, dot: SVGElement, label: SVGElement|null, ground: {x: number, y: number}, enabled: boolean}>} */
  const pins = new Map();

  for (const c of campuses) {
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) continue;
    const p = projection.project(c);
    const area = projected.find((a) => a.rings.some((r) => contains(p, r)));
    const ground = oblique(p, area ? (area.estate ? RELIEF.estate : RELIEF.land) : 0);
    const state = enabledFor(c.id);

    const group = el('g', {
      class: 'estate-map__pin',
      role: 'button',
      // Disabled pins are skipped by Tab: the list beside the map reaches every campus,
      // and forty-seven stops that lead nowhere would put the one that opens out of reach.
      tabindex: state.enabled ? '0' : '-1',
      'aria-disabled': String(!state.enabled),
    });
    group.dataset.campus = c.id;
    group.dataset.enabled = String(state.enabled);
    group.setAttribute('aria-label', pinLabel(c, state));

    // The dot at the true ground point, shown when the map is too far out for crests.
    const dot = el('circle', { class: 'estate-map__dot', cx: 0, cy: 0, r: 4 });
    const stem = el('line', {
      class: 'estate-map__stem', x1: 0, y1: 0, x2: 0, y2: 0,
    });
    const foot = el('ellipse', {
      class: 'estate-map__foot', cx: 0, cy: 0, rx: 5, ry: 5 * TILT,
    });

    // The disc: a plate the crest sits on, so a crest with a white ground reads the same
    // on both themes, clipped to a circle, with a ring whose stroke says enabled or not.
    const disc = el('g', { class: 'estate-map__disc' });
    const plate = el('circle', { class: 'estate-map__plate', cx: 0, cy: 0, r: PIN.radius });
    disc.append(plate);
    const url = crestUrl(c.id);
    if (url) {
      const clipId = `estate-clip-${c.id}`;
      const clip = el('clipPath', { id: clipId });
      clip.append(el('circle', { cx: 0, cy: 0, r: PIN.radius - 2 }));
      defs.append(clip);
      const inset = PIN.radius - 3;
      const img = el('image', {
        class: 'estate-map__crest',
        x: -inset,
        y: -inset,
        width: inset * 2,
        height: inset * 2,
        'clip-path': `url(#${clipId})`,
        preserveAspectRatio: 'xMidYMid meet',
      });
      img.setAttribute('href', url);
      img.setAttributeNS(XLINK_NS, 'xlink:href', url);
      disc.append(img);
    } else {
      const letters = el('text', { class: 'estate-map__monogram', x: 0, y: 0 });
      letters.textContent = monogram(c.name);
      disc.append(letters);
    }
    disc.append(el('circle', { class: 'estate-map__ring', cx: 0, cy: 0, r: PIN.radius }));

    // The enabled campus carries its name on the map at all times; the others are named
    // in the caption on hover and in the list beside the map.
    let label = null;
    if (state.enabled) {
      label = el('g', { class: 'estate-map__label' });
      const text = el('text', { class: 'estate-map__label-text', x: PIN.radius + 8, y: 0 });
      text.textContent = c.name;
      const plateW = c.name.length * 7.2 + 14;
      label.append(el('rect', {
        class: 'estate-map__label-plate',
        x: PIN.radius + 2,
        y: -11,
        width: plateW,
        height: 22,
        rx: 4,
      }), text);
    }

    group.append(foot, stem, dot, disc);
    if (label) group.append(label);

    const activate = () => {
      if (!state.enabled) return;
      onActivate?.(c.id);
    };
    group.addEventListener('click', activate);
    group.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      activate();
    });
    group.addEventListener('pointerenter', () => onHighlight?.(c.id));
    group.addEventListener('pointerleave', () => onHighlight?.(null));
    group.addEventListener('focus', () => onHighlight?.(c.id));
    group.addEventListener('blur', () => onHighlight?.(null));

    pinLayer.append(group);
    pins.set(c.id, {
      group, stem, disc, dot, label, ground, enabled: state.enabled, foot,
    });
  }

  // --- the view: zoom and pan ---------------------------------------------
  const view = {
    x: 0, y: 0, w: BOX.width, h: BOX.height,
  };

  /** @returns {number} how much a pin must grow to keep its drawn size */
  const markScale = () => view.w / BOX.width;

  function clampView() {
    view.w = Math.min(BOX.width, Math.max(BOX.width / MAX_ZOOM, view.w));
    view.h = view.w * (BOX.height / BOX.width);
    // A margin of half a view, so a pin at the coast can be brought to the middle.
    const slackX = view.w / 2;
    const slackY = view.h / 2;
    view.x = Math.min(BOX.width - view.w + slackX, Math.max(-slackX, view.x));
    view.y = Math.min(BOX.height - view.h + slackY, Math.max(-slackY, view.y));
  }

  /**
   * Lays the pins out for the current zoom and writes the view.
   *
   * The discs are pushed apart in SCREEN units — so the same forty-eight campuses stack
   * into a tower over the estate when the whole island is on screen, and spread into a
   * field of separate crests when the estate is. Recomputed on every view change, which
   * for forty-eight pins is cheap.
   *
   * @returns {void}
   */
  function applyView() {
    clampView();
    const k = markScale();
    svg.setAttribute('viewBox', `${view.x.toFixed(2)} ${view.y.toFixed(2)} `
      + `${view.w.toFixed(2)} ${view.h.toFixed(2)}`);
    const crests = k <= CREST_VISIBLE_BELOW;
    mount.dataset.crests = String(crests);
    mount.dataset.zoomed = String(view.w < BOX.width - 0.5);

    for (const holder of areaLabels.children) {
      const at = holder.dataset.at;
      if (at) holder.setAttribute('transform', `translate(${at}) scale(${k.toFixed(5)})`);
    }

    // Only worth computing while the crests are on screen: zoomed out they are hidden and
    // every pin is a dot on its own true ground point, which is the honest drawing at a
    // zoom where forty-eight schools occupy a centimetre of island.
    const lifted = crests
      ? liftDiscs(
        [...pins].map(([id, pin]) => ({ id, x: pin.ground.x / k, y: pin.ground.y / k })),
        PIN.radius,
        PIN.stem,
      )
      : new Map();
    // Painted north to south, so a southern crest sits in front of a northern stem.
    const ordered = [...pins].sort((a, b) => a[1].ground.y - b[1].ground.y);
    for (const [id, pin] of ordered) {
      const gy = pin.ground.y / k;
      const cy = (lifted.get(id) ?? gy - PIN.stem - PIN.radius) - gy;
      pin.group.setAttribute(
        'transform',
        `translate(${pin.ground.x.toFixed(1)} ${pin.ground.y.toFixed(1)}) scale(${k.toFixed(5)})`,
      );
      pin.stem.setAttribute('y2', String(crests ? cy + PIN.radius : 0));
      pin.disc.setAttribute('transform', `translate(0 ${cy.toFixed(1)})`);
      pin.label?.setAttribute('transform', `translate(0 ${cy.toFixed(1)})`);
      pinLayer.append(pin.group);
    }
    // The enabled campus is painted last so nothing stands in front of the one pin that
    // opens.
    for (const [, pin] of pins) if (pin.enabled) pinLayer.append(pin.group);
  }

  /**
   * Frames a set of geographic bounds.
   * @param {{minLat: number, maxLat: number, minLng: number, maxLng: number}} bounds what to show
   * @param {number} pad how much air around it, as a fraction
   * @returns {void}
   */
  function frameBounds(bounds, pad) {
    const b = padBounds(bounds, pad);
    const corners = [
      projection.project({ lat: b.minLat, lng: b.minLng }),
      projection.project({ lat: b.maxLat, lng: b.maxLng }),
    ].map((p) => oblique(p, RELIEF.estate));
    const x0 = Math.min(corners[0].x, corners[1].x);
    const x1 = Math.max(corners[0].x, corners[1].x);
    const y0 = Math.min(corners[0].y, corners[1].y) - PIN.stem - PIN.radius * 2;
    const y1 = Math.max(corners[0].y, corners[1].y);
    const w = Math.max(x1 - x0, (y1 - y0) * (BOX.width / BOX.height));
    view.w = w;
    view.h = w * (BOX.height / BOX.width);
    view.x = (x0 + x1) / 2 - view.w / 2;
    view.y = (y0 + y1) / 2 - view.h / 2;
    applyView();
  }

  /**
   * Zooms about a point in user space, anchored so the point stays under the pointer.
   * @param {number} factor above one zooms in
   * @param {number} ux the anchor
   * @param {number} uy the anchor
   * @returns {void}
   */
  function zoomAbout(factor, ux, uy) {
    const before = view.w;
    view.w = Math.min(BOX.width, Math.max(BOX.width / MAX_ZOOM, view.w / factor));
    view.h = view.w * (BOX.height / BOX.width);
    const actual = view.w / before;
    view.x = ux - (ux - view.x) * actual;
    view.y = uy - (uy - view.y) * actual;
  }

  function drawnRect() {
    const r = svg.getBoundingClientRect();
    const boxAspect = BOX.width / BOX.height;
    const wide = r.width / r.height > boxAspect;
    const w = wide ? r.height * boxAspect : r.width;
    const h = wide ? r.height : r.width / boxAspect;
    return {
      ox: r.left + (r.width - w) / 2, oy: r.top + (r.height - h) / 2, w, h,
    };
  }

  function toUser(clientX, clientY) {
    const d = drawnRect();
    return {
      ux: view.x + ((clientX - d.ox) / d.w) * view.w,
      uy: view.y + ((clientY - d.oy) / d.h) * view.h,
    };
  }

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const { ux, uy } = toUser(e.clientX, e.clientY);
    zoomAbout(e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP, ux, uy);
    applyView();
  }, { passive: false });

  /** @type {{cx: number, cy: number, x: number, y: number, moved: boolean}|null} */
  let drag = null;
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
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.moved = true;
    mount.dataset.panning = 'true';
    const d = drawnRect();
    view.x = drag.x - (dx / d.w) * view.w;
    view.y = drag.y - (dy / d.h) * view.h;
    applyView();
  });
  function endDrag() {
    panned = Boolean(drag && drag.moved);
    drag = null;
    delete mount.dataset.panning;
  }
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('pointerleave', endDrag);
  // A pan that ends over a pin must not open the campus under it.
  svg.addEventListener('click', (e) => {
    if (!panned) return;
    panned = false;
    e.stopPropagation();
    e.preventDefault();
  }, { capture: true });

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
    else if (e.key === '0') frameBounds(estate, 0.25);
    else return;
    e.preventDefault();
    applyView();
  });

  mount.append(svg);

  // --- the caption, and the basis --------------------------------------------
  const caption = document.createElement('p');
  caption.className = 'estate-map__caption';
  caption.setAttribute('aria-hidden', 'true');
  caption.textContent = '';
  mount.append(caption);

  const note = document.createElement('p');
  note.className = 'estate-map__note';
  note.textContent = basis;
  mount.append(note);

  // --- the controls ------------------------------------------------------------
  const zoomBar = document.createElement('div');
  zoomBar.className = 'campus-map__zoom';
  const button = (glyph, label, run) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'campus-map__zoom-button';
    b.textContent = glyph;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.addEventListener('click', run);
    zoomBar.append(b);
    return b;
  };
  button('−', 'Zoom out', () => {
    zoomAbout(1 / ZOOM_STEP, view.x + view.w / 2, view.y + view.h / 2);
    applyView();
  });
  button('+', 'Zoom in', () => {
    zoomAbout(ZOOM_STEP, view.x + view.w / 2, view.y + view.h / 2);
    applyView();
  });
  button('⌂', 'Frame the contract estate', () => frameBounds(estate, 0.25));
  button('◌', 'Show the whole island', () => {
    view.x = 0;
    view.y = 0;
    view.w = BOX.width;
    view.h = BOX.height;
    applyView();
  });
  mount.append(zoomBar);

  frameBounds(estate, 0.25);

  return {
    /**
     * Marks one campus, or none.
     * @param {string|null} campusId the campus
     * @returns {void}
     */
    highlight(campusId) {
      for (const [id, pin] of pins) {
        if (id === campusId) pin.group.dataset.highlight = 'true';
        else delete pin.group.dataset.highlight;
      }
    },
    /**
     * Frames the estate or the island.
     * @param {'estate'|'island'} mode which
     * @returns {void}
     */
    frame(mode) {
      if (mode === 'island') {
        view.x = 0;
        view.y = 0;
        view.w = BOX.width;
        view.h = BOX.height;
        applyView();
      } else {
        frameBounds(estate, 0.25);
      }
    },
    /**
     * Writes the caption slot.
     * @param {string} text what to say, or empty
     * @returns {void}
     */
    caption(text) {
      caption.textContent = text;
      caption.dataset.saying = String(text.length > 0);
    },
  };
}

/**
 * What a pin is called, for a screen reader and for the caption.
 *
 * @param {object} campus the campus
 * @param {{enabled: boolean, reason?: string}} state whether it opens
 * @returns {string} the label
 */
export function pinLabel(campus, state) {
  const head = `${campus.name}. ${campus.level}, cluster ${campus.cluster}. ${campus.address}.`;
  return state.enabled
    ? `${head} Opens the campus twin.`
    : `${head} ${state.reason ?? 'Not available from this screen.'}`;
}
