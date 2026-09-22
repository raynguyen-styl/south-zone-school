/**
 * sitePlans.js — the campuses whose plan is authored around a real footprint.
 *
 * **THE FOOTPRINT IS REAL. THE ROOMS ARE NOT, AND THE PLAN SAYS SO.** No MOE school
 * publishes its floor plans, and none was found for the pilot after a search of the
 * school's own site, MOE SchoolFinder and Wikimedia Commons. What IS public is the shape
 * of the buildings: OpenStreetMap carries the school grounds and every building outline at
 * 1 Henderson Road (way 172245188, relation 2297289, way 172245203, ODbL). The outlines
 * below are those, converted to metres about the grounds' centre and rounded to a tenth.
 * Everything inside an outline — which wall is where, what each room is for, which room
 * has a sensor — is a representative arrangement, and the plan's `provenance` says exactly
 * that on the screen it is drawn on.
 *
 * **NO CAMPUS IS NAMED HERE.** A site plan is keyed by a neutral id and the roster says
 * which campus carries it (`SITE_PLAN_OF` in `roster.js`). That is what keeps this module
 * on the right side of `qa/no-campus-literals.mjs`: the plan knows a shape, not a school.
 *
 * **ROOMS ARE CUT FROM THE FOOTPRINT BY A RULE, NOT PLACED BY HAND.** A ring-shaped block
 * is cut into radial sectors between its courtyard and its outer wall; a wing is cut into
 * bays across its length; a block with a light-well gets a corridor loop around the well
 * and rooms on both bars. Each floor's programme — which room kinds, in what order — is
 * data a few lines long, and the geometry follows from it. Authoring is therefore a list
 * of kinds per level, which is the same shape of work a facilities manager would give a
 * surveyor, and it keeps the number of hand-typed coordinates to the outlines themselves.
 *
 * Coordinates are metres, x east and y SOUTH (screen convention), origin at the centre of
 * the grounds' bounding box. `data/floorplan.js` maps them into the plan box.
 *
 * @module data/sitePlans
 */

import { roomKind } from './registry.js';

/* ------------------------------------------------------------- footprints */

/**
 * The school grounds. OpenStreetMap way 172245188.
 * @type {ReadonlyArray<[number, number]>}
 */
const GROUNDS = Object.freeze([
  [-36.1, 112.2], [22, 129.3], [24.4, 127.5], [75, -4], [69, -101], [-2.5, -123.7],
  [-34.8, -129.3], [-75, 8.8], [-13.8, 24],
]);

/**
 * The main building: a ring around an oval courtyard, a wing running south-west from it,
 * a link, and a southern block with a light-well. OpenStreetMap relation 2297289, outer way
 * 172245220.
 * @type {ReadonlyArray<[number, number]>}
 */
const MAIN_OUTER = Object.freeze([
  [0.5, 7.5], [52.4, 7.6], [52.4, 10], [60, 9.8], [52, 33.4], [46.6, 33.4], [46.9, 48.4],
  [43, 48.4], [43, 50.5], [1.4, 50.8], [1.4, 43.2], [-2.9, 43.2], [-2.9, 40.7], [-4.6, 40.7],
  [-6.2, 45.4], [-10.7, 43.9], [-9.1, 36.7], [-3.2, 38], [-3.5, -0.8], [-5.3, 4.6],
  [-9.8, 3.2], [-7.7, -4.8], [-3.7, -3.9], [-4, -28.6], [-13.7, 7.5], [-50.4, -1.6],
  [-39.7, -40.7], [-37.1, -40.6], [-34.1, -45.5], [-30.6, -48], [-24.7, -49.3],
  [-19.5, -49.5], [-18.5, -51.8], [-22.5, -52.6], [-16.4, -76], [-22.2, -80.7],
  [-22.8, -84.6], [-20.3, -86.2], [-16.1, -84], [-14.7, -81.5], [-11.6, -92.3], [-8, -87.9],
  [1.5, -92.5], [0.9, -96.9], [36, -97.3], [35.1, -88.8], [37.5, -92.3], [39.4, -92.8],
  [41.7, -90.8], [41.7, -89.3], [40.5, -87], [48, -95.9], [51.7, -87.9], [55.7, -84.2],
  [63.9, -80.3], [57.7, -74.2], [60.6, -67.7], [66, -68.1], [66, -33.6], [61.8, -33.6],
  [58.1, -26.9], [64.4, -21.3], [54.8, -15.8], [53.5, -14.3], [49, -4.4], [38.7, -16.2],
  [42, -9], [40.5, -7.5], [37.8, -7.8], [34.1, -13.1], [34.4, -3.4], [0.6, -2.8],
]);

/**
 * The oval courtyard the ring block surrounds. Relation 2297289, inner way 172245208.
 * @type {ReadonlyArray<[number, number]>}
 */
const ARENA_COURT = Object.freeze([
  [-0.3, -59], [0.3, -31.8], [6.9, -25.9], [13.6, -23.8], [24.5, -24.4], [33.8, -28.7],
  [40.8, -35.8], [43.9, -43.2], [43.8, -54.1], [41.5, -61], [35.9, -67.4], [30.2, -71.7],
  [22.3, -73.9], [13.2, -73.6], [7.5, -71.4], [9.3, -67.8], [8.4, -63.8], [6.3, -60.5],
  [3.2, -59.1],
]);

/**
 * The light-well through the southern block. Relation 2297289, inner way 172245187.
 * @type {ReadonlyArray<[number, number]>}
 */
const SOUTH_WELL = Object.freeze([[1.1, 24.9], [1.1, 34.1], [42.9, 33.9], [42.9, 24.7]]);

/**
 * The free-standing building at the south of the grounds. OpenStreetMap way 172245203.
 * @type {ReadonlyArray<[number, number]>}
 */
const SOUTH_HALL = Object.freeze([
  [-10.7, 62.8], [-10.9, 67.2], [-17.3, 66.2], [-22.5, 95.1], [-3.1, 98.1], [-2.9, 102.7],
  [-6.1, 102.8], [-8, 117.8], [0.3, 117.4], [7.7, 117], [26.2, 122.8], [41.4, 81.9],
  [19, 73.9], [11.4, 93.8], [9.6, 92.7], [8.8, 61.7], [-1.3, 63.2],
]);

/* ------------------------------------------------------------ geometry */

/** Degrees to radians. @param {number} d degrees @returns {number} radians */
const rad = (d) => (d * Math.PI) / 180;

/**
 * Whether a point is inside a ring. Even-odd.
 * @param {[number, number]} p the point
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @returns {boolean} true if inside
 */
export function inside(p, ring) {
  let c = false;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xk, yk] = ring[k];
    if ((yi > p[1]) !== (yk > p[1]) && p[0] < ((xk - xi) * (p[1] - yi)) / (yk - yi) + xi) {
      c = !c;
    }
  }
  return c;
}

/**
 * How far a ray travels from an origin before it first crosses a ring.
 *
 * The FIRST crossing, not the last: a room reaches the nearest wall, whatever the
 * building does beyond it.
 *
 * @param {[number, number]} o the origin
 * @param {number} deg the direction, degrees, 0 east and 90 south
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @returns {number} the distance, or Infinity if the ray misses
 */
export function rayHit(o, deg, ring) {
  const dx = Math.cos(rad(deg));
  const dy = Math.sin(rad(deg));
  let best = Infinity;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    const [ax, ay] = ring[k];
    const [bx, by] = ring[i];
    const ex = bx - ax;
    const ey = by - ay;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((ax - o[0]) * ey - (ay - o[1]) * ex) / den;
    const u = ((ax - o[0]) * dy - (ay - o[1]) * dx) / den;
    if (t > 1e-6 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return best;
}

/**
 * The point a distance along a ray.
 * @param {[number, number]} o the origin
 * @param {number} deg the direction
 * @param {number} t the distance
 * @returns {[number, number]} the point, to a tenth of a metre
 */
function along(o, deg, t) {
  return [
    Math.round((o[0] + Math.cos(rad(deg)) * t) * 10) / 10,
    Math.round((o[1] + Math.sin(rad(deg)) * t) * 10) / 10,
  ];
}

/**
 * The centroid of a ring.
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @returns {[number, number]} the centroid
 */
export function centroid(ring) {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    const f = ring[k][0] * ring[i][1] - ring[i][0] * ring[k][1];
    a += f;
    cx += (ring[k][0] + ring[i][0]) * f;
    cy += (ring[k][1] + ring[i][1]) * f;
  }
  a /= 2;
  return [cx / (6 * a), cy / (6 * a)];
}

/**
 * The distance from a point to the nearest edge of a ring.
 * @param {[number, number]} p the point
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @returns {number} the distance
 */
export function edgeDistance(p, ring) {
  let best = Infinity;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    const [ax, ay] = ring[k];
    const [bx, by] = ring[i];
    const ex = bx - ax;
    const ey = by - ay;
    const len2 = ex * ex + ey * ey || 1e-12;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * ex + (p[1] - ay) * ey) / len2));
    best = Math.min(best, Math.hypot(p[0] - (ax + ex * t), p[1] - (ay + ey * t)));
  }
  return best;
}

/**
 * Whether two rooms overlap, allowing for a shared wall.
 *
 * Two rooms that share an edge are neighbours, not an overlap; two rooms one of which has
 * a vertex a clear margin inside the other are. Vertices are tested rather than areas
 * because every room here is a polygon cut from a footprint, and a cut that lands inside
 * a neighbour always leaves a vertex there.
 *
 * @param {{polygon: ReadonlyArray<[number, number]>, hole?: ReadonlyArray<[number, number]>}} a a room
 * @param {{polygon: ReadonlyArray<[number, number]>, hole?: ReadonlyArray<[number, number]>}} b a room
 * @param {number} margin how far inside counts, in the rooms' own units
 * @returns {boolean} true if they overlap
 */
export function roomsOverlap(a, b, margin) {
  const within = (p, room) => inside(p, room.polygon)
    && edgeDistance(p, room.polygon) > margin
    && !(room.hole && (inside(p, room.hole) || edgeDistance(p, room.hole) <= margin));
  return a.polygon.some((p) => within(p, b)) || b.polygon.some((p) => within(p, a));
}

/** @param {[number, number]} a @param {[number, number]} b @param {number} t @returns {[number, number]} */
const lerp = (a, b, t) => [
  Math.round((a[0] + (b[0] - a[0]) * t) * 10) / 10,
  Math.round((a[1] + (b[1] - a[1]) * t) * 10) / 10,
];

/** How finely a curved wall is sampled, in degrees. */
const ARC_STEP = 3;

/**
 * How far inside a wall a room stops, metres. The outlines are rounded to a tenth of a
 * metre and a room that reaches the wall exactly lands a hair outside it as often as not;
 * a room whose vertices are all strictly inside the outline is a room a check can prove.
 */
const WALL_INSET = 0.4;

/**
 * @typedef {object} RoomSpec
 * @property {string} kind      a `ROOM_KINDS` kind
 * @property {ReadonlyArray<[number, number]>} polygon the room's outline, metres
 * @property {ReadonlyArray<[number, number]>} [hole] a courtyard the room wraps around
 * @property {[number, number]} anchor where its label sits
 */

/**
 * Cuts a ring-shaped block into a corridor around its courtyard and radial rooms.
 *
 * @param {object} spec the block
 * @param {ReadonlyArray<[number, number]>} spec.courtyard the hole
 * @param {ReadonlyArray<[number, number]>} spec.outer the wall the rooms reach
 * @param {number} spec.corridorDepth how deep the corridor band is, metres
 * @param {[number, number]} spec.gap degrees, from and to, where the block is too thin
 *   for rooms and the corridor runs to the outer wall
 * @param {number} spec.start the angle the first room begins at, degrees
 * @param {Array<[string, number]>} spec.programme kinds with their angular weight, in
 *   order round the ring; `staircase` is included here as a room
 * @returns {{corridor: RoomSpec, rooms: RoomSpec[]}} the cut
 */
function ringBlock({
  courtyard, outer, corridorDepth, gap, start, programme,
}) {
  const c = centroid(courtyard);
  const rIn = (deg) => rayHit(c, deg, courtyard);
  const rOut = (deg) => rayHit(c, deg, outer) - WALL_INSET;
  const inGap = (deg) => {
    const d = ((deg % 360) + 360) % 360;
    // STRICT AT BOTH ENDS. A cut that lands exactly on the gap's edge belongs to the room
    // beside it, so the room's inner edge and the corridor's outer edge are one polyline.
    return gap[0] <= gap[1] ? d > gap[0] && d < gap[1] : d > gap[0] || d < gap[1];
  };
  // The corridor's outer edge: a band round the courtyard, widening to the wall where
  // the block is too thin to hold a room.
  const rCorr = (deg) => (inGap(deg) ? rOut(deg) : rIn(deg) + corridorDepth);

  // Rooms take the angle the gap leaves, in proportion to their weight.
  const gapSpan = gap[0] <= gap[1] ? gap[1] - gap[0] : 360 - gap[0] + gap[1];
  const usable = 360 - gapSpan;
  const total = programme.reduce((n, [, w]) => n + w, 0);
  const cuts = [start];
  for (const [, weight] of programme) {
    cuts.push(Math.round((cuts[cuts.length - 1] + (usable * weight) / total) * 1000) / 1000);
  }

  // ONE SET OF ANGLES FOR EVERY EDGE ON THE FLOOR. The corridor's outer edge and each
  // room's inner edge are the same curve; sampling them at different angles would make
  // them two slightly different polylines that cross each other by centimetres, which
  // the overlap check would rightly call an overlap.
  const norm = (d) => ((d % 360) + 360) % 360;
  const angles = new Set();
  for (let d = 0; d < 360; d += ARC_STEP) angles.add(d);
  for (const d of cuts) angles.add(Math.round(norm(d) * 1000) / 1000);
  const ring = [...angles].sort((a, b) => a - b);
  /** The sampled angles from one cut to the next, inclusive, walking clockwise. */
  const between = (from, to) => {
    const f = norm(from);
    const span = norm(to - from) || 360;
    return ring
      .map((d) => ({ d, rel: norm(d - f) }))
      .filter((x) => x.rel <= span + 1e-9)
      .sort((a, b) => a.rel - b.rel)
      .map((x) => x.d);
  };

  const corridor = {
    kind: 'corridor',
    polygon: Object.freeze(ring.map((d) => along(c, d, rCorr(d)))),
    hole: courtyard,
    anchor: along(c, 270, rIn(270) + corridorDepth / 2),
  };

  const rooms = [];
  programme.forEach(([kind], i) => {
    const from = cuts[i];
    const to = cuts[i + 1];
    const arc = between(from, to);
    const wall = arc.map((d) => along(c, d, rOut(d)));
    const edge = arc.map((d) => along(c, d, rCorr(d))).reverse();
    const mid = (from + to) / 2;
    rooms.push({
      kind,
      polygon: Object.freeze([...wall, ...edge]),
      anchor: along(c, mid, (rCorr(mid) + rOut(mid)) / 2),
    });
  });
  return { corridor, rooms };
}

/**
 * Cuts a wing into bays across its length, with a corridor along one long side.
 *
 * @param {object} spec the wing
 * @param {[[number, number], [number, number]]} spec.far the wall away from the corridor,
 *   start to end
 * @param {[[number, number], [number, number]]} spec.near the wall the corridor runs
 *   along, start to end
 * @param {number} spec.corridorDepth the corridor's depth, metres
 * @param {Array<[string, number]>} spec.programme kinds with their length weight, start to
 *   end
 * @returns {{corridor: RoomSpec, rooms: RoomSpec[]}} the cut
 */
function wingBlock({
  far, near, corridorDepth, programme,
}) {
  // The corridor's inner edge is the near wall moved towards the far wall.
  const inner = /** @type {[[number, number], [number, number]]} */ ([0, 1].map((i) => {
    const len = Math.hypot(far[i][0] - near[i][0], far[i][1] - near[i][1]);
    return lerp(near[i], far[i], corridorDepth / len);
  }));
  const corridor = {
    kind: 'corridor',
    polygon: Object.freeze([near[0], near[1], inner[1], inner[0]]),
    anchor: lerp(lerp(near[0], near[1], 0.5), lerp(inner[0], inner[1], 0.5), 0.5),
  };
  const total = programme.reduce((n, [, w]) => n + w, 0);
  const rooms = [];
  let t0 = 0;
  for (const [kind, weight] of programme) {
    const t1 = t0 + weight / total;
    const polygon = [lerp(far[0], far[1], t0), lerp(far[0], far[1], t1),
      lerp(inner[0], inner[1], t1), lerp(inner[0], inner[1], t0)];
    rooms.push({
      kind,
      polygon: Object.freeze(polygon),
      anchor: lerp(lerp(far[0], far[1], (t0 + t1) / 2), lerp(inner[0], inner[1], (t0 + t1) / 2), 0.5),
    });
    t0 = t1;
  }
  return { corridor, rooms };
}

/**
 * Cuts a wide wing into a central corridor with rooms on both sides.
 *
 * @param {object} spec the wing
 * @param {[[number, number], [number, number]]} spec.west the west wall, start to end
 * @param {[[number, number], [number, number]]} spec.east the east wall, start to end
 * @param {number} spec.corridorDepth the corridor's depth, metres
 * @param {Array<[string, number]>} spec.westSide kinds along the west side, start to end
 * @param {Array<[string, number]>} spec.eastSide kinds along the east side, start to end
 * @returns {{corridor: RoomSpec, rooms: RoomSpec[]}} the cut
 */
function doubleWing({
  west, east, corridorDepth, westSide, eastSide,
}) {
  // The corridor's two edges, at each end of the wing, as fractions across it.
  const edges = [0, 1].map((i) => {
    const across = Math.hypot(east[i][0] - west[i][0], east[i][1] - west[i][1]);
    const half = corridorDepth / 2 / across;
    return [lerp(west[i], east[i], 0.5 - half), lerp(west[i], east[i], 0.5 + half)];
  });
  const cw = /** @type {[[number, number], [number, number]]} */ ([edges[0][0], edges[1][0]]);
  const ce = /** @type {[[number, number], [number, number]]} */ ([edges[0][1], edges[1][1]]);
  const corridor = {
    kind: 'corridor',
    polygon: Object.freeze([cw[0], cw[1], ce[1], ce[0]]),
    anchor: lerp(lerp(cw[0], cw[1], 0.5), lerp(ce[0], ce[1], 0.5), 0.5),
  };
  const rooms = [];
  const side = (programme, outerWall, innerEdge) => {
    const total = programme.reduce((n, [, w]) => n + w, 0);
    let t0 = 0;
    for (const [kind, weight] of programme) {
      const t1 = t0 + weight / total;
      rooms.push({
        kind,
        polygon: Object.freeze([
          lerp(outerWall[0], outerWall[1], t0), lerp(outerWall[0], outerWall[1], t1),
          lerp(innerEdge[0], innerEdge[1], t1), lerp(innerEdge[0], innerEdge[1], t0),
        ]),
        anchor: lerp(
          lerp(outerWall[0], outerWall[1], (t0 + t1) / 2),
          lerp(innerEdge[0], innerEdge[1], (t0 + t1) / 2),
          0.5,
        ),
      });
      t0 = t1;
    }
  };
  side(westSide, west, cw);
  side(eastSide, east, ce);
  return { corridor, rooms };
}

/**
 * Cuts a rectangular block with a light-well into a corridor and rooms on both bars.
 *
 * The well is open to the west wall, so the corridor is a U round its other three sides
 * rather than a loop. The east wall of the real outline steps in twice towards the south,
 * so each bar carries its own extent.
 *
 * @param {object} spec the block
 * @param {ReadonlyArray<[number, number]>} spec.well the light-well
 * @param {number} spec.corridorDepth the corridor's depth
 * @param {{x0: number, y0: number, rooms: Array<[string, number]>}} spec.north the north
 *   bar: its west edge, its north wall and its kinds west to east
 * @param {{x1: number, y1: number, rooms: Array<[string, number]>}} spec.south the south
 *   bar: its east edge, its south wall and its kinds west to east
 * @param {{x1: number, y1: number, rooms: Array<[string, number]>}} spec.east the east
 *   column: its east wall, where it stops, and its kinds north to south
 * @returns {{corridor: RoomSpec, rooms: RoomSpec[]}} the cut
 */
function wellBlock({
  well, corridorDepth, north, south, east,
}) {
  const wx1 = Math.max(...well.map((p) => p[0]));
  const wy0 = Math.min(...well.map((p) => p[1]));
  const wy1 = Math.max(...well.map((p) => p[1]));
  const { x0 } = north;
  const cy0 = Math.round((wy0 - corridorDepth) * 10) / 10;
  const cy1 = Math.round((wy1 + corridorDepth) * 10) / 10;
  const cx1 = Math.round((wx1 + corridorDepth) * 10) / 10;
  const corridor = {
    kind: 'corridor',
    polygon: Object.freeze([
      [x0, cy0], [cx1, cy0], [cx1, cy1], [x0, cy1], [x0, wy1], [wx1, wy1], [wx1, wy0], [x0, wy0],
    ]),
    anchor: [(wx1 + cx1) / 2, (wy0 + wy1) / 2],
  };
  const rooms = [];
  const bar = (programme, ya, yb, xa, xb) => {
    const total = programme.reduce((n, [, w]) => n + w, 0);
    let x = xa;
    programme.forEach(([kind, weight], i) => {
      const w = ((xb - xa) * weight) / total;
      // The last room takes the remainder, so rounding cannot leave a sliver or push the
      // end wall a tenth of a metre into the next room.
      const xe = i === programme.length - 1 ? xb : Math.round((x + w) * 10) / 10;
      rooms.push({
        kind,
        polygon: Object.freeze([[x, ya], [xe, ya], [xe, yb], [x, yb]]),
        anchor: [(x + xe) / 2, (ya + yb) / 2],
      });
      x = xe;
    });
  };
  bar(north.rooms, north.y0, cy0, x0, cx1);
  bar(south.rooms, cy1, south.y1, x0, south.x1);
  const total = east.rooms.reduce((n, [, w]) => n + w, 0);
  let y = north.y0;
  east.rooms.forEach(([kind, weight], i) => {
    const h = ((east.y1 - north.y0) * weight) / total;
    const ye = i === east.rooms.length - 1 ? east.y1 : Math.round((y + h) * 10) / 10;
    rooms.push({
      kind,
      polygon: Object.freeze([[cx1, y], [east.x1, y], [east.x1, ye], [cx1, ye]]),
      anchor: [(cx1 + east.x1) / 2, (y + ye) / 2],
    });
    y = ye;
  });
  return { corridor, rooms };
}

/* --------------------------------------------------------- the one plan */

/**
 * The outer wall the ring block's rooms reach: the main outline where it bounds the
 * ring, closed along the ring's own south wall so a sector cannot run on into the link
 * and the southern block, which are other blocks.
 * @type {ReadonlyArray<[number, number]>}
 */
const ARENA_OUTER = Object.freeze([
  [-16.4, -76], [-22.2, -80.7], [-22.8, -84.6], [-20.3, -86.2], [-16.1, -84], [-14.7, -81.5],
  [-11.6, -92.3], [-8, -87.9], [1.5, -92.5], [0.9, -96.9], [36, -97.3], [35.1, -88.8],
  [37.5, -92.3], [39.4, -92.8], [41.7, -90.8], [41.7, -89.3], [40.5, -87], [48, -95.9],
  [51.7, -87.9], [55.7, -84.2], [63.9, -80.3], [57.7, -74.2], [60.6, -67.7], [66, -68.1],
  [66, -33.6], [61.8, -33.6], [58.1, -26.9], [64.4, -21.3], [54.8, -15.8], [53.5, -14.3],
  [49, -4.4], [38.7, -16.2], [42, -9], [40.5, -7.5], [37.8, -7.8], [34.1, -13.1], [34.4, -3.4],
  [0.6, -2.8], [-3.7, -3.9], [-4, -28.6], [-14, -44], [-16, -48],
  [-22.5, -52.6],
]);

/** Weights are angular shares round the ring; the staircase is deliberately narrow. */
const ARENA_LEVELS = Object.freeze({
  1: [['hall', 78], ['staff-room', 40], ['washroom', 30], ['plant-room', 30], ['refuse-point', 20], ['classroom', 46], ['classroom', 46], ['staircase', 18]],
  2: [['library', 70], ['laboratory', 46], ['washroom', 30], ['laboratory', 46], ['classroom', 46], ['staff-room', 34], ['classroom', 46], ['staircase', 18]],
  3: [['classroom', 46], ['classroom', 46], ['washroom', 30], ['laboratory', 46], ['classroom', 46], ['staff-room', 34], ['classroom', 46], ['staircase', 18]],
  4: [['classroom', 46], ['classroom', 46], ['washroom', 30], ['classroom', 46], ['classroom', 46], ['laboratory', 46], ['classroom', 46], ['staircase', 18]],
});

/** The wing: the west side and the east side of its corridor, south end to north end. */
const WING_LEVELS = Object.freeze({
  1: {
    westSide: [['staff-room', 1.1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
    eastSide: [['plant-room', 0.9], ['refuse-point', 0.6], ['classroom', 1], ['laboratory', 1.2]],
  },
  2: {
    westSide: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
    eastSide: [['laboratory', 1.2], ['laboratory', 1.2], ['classroom', 1], ['staff-room', 0.9]],
  },
  3: {
    westSide: [['classroom', 1], ['washroom', 0.8], ['classroom', 1], ['classroom', 1], ['staircase', 0.6]],
    eastSide: [['classroom', 1], ['laboratory', 1.2], ['classroom', 1], ['classroom', 1]],
  },
  4: {
    westSide: [['classroom', 1], ['washroom', 0.8], ['laboratory', 1.2], ['classroom', 1], ['staircase', 0.6]],
    eastSide: [['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1]],
  },
});

/**
 * The southern block: the north bar and the south bar, west to east, and the east column,
 * north to south. The east wall of the outline steps in twice towards the south, so the
 * bars and the column each carry their own edge.
 */
const SOUTH_BOX = Object.freeze({
  x0: 1.8, northY0: 8, eastX1: 52, eastY1: 33, southX1: 42.6, southY1: 50.4,
});
const SOUTH_LEVELS = Object.freeze({
  1: {
    north: [['classroom', 1], ['classroom', 1], ['staff-room', 1.1], ['classroom', 1]],
    south: [['laboratory', 1.3], ['laboratory', 1.3], ['classroom', 1], ['washroom', 0.8]],
    east: [['refuse-point', 0.6], ['staircase', 1], ['washroom', 0.8]],
  },
  2: {
    north: [['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1]],
    south: [['laboratory', 1.3], ['classroom', 1], ['classroom', 1], ['washroom', 0.8]],
    east: [['staff-room', 1], ['staircase', 1]],
  },
  3: {
    north: [['classroom', 1], ['classroom', 1], ['classroom', 1], ['classroom', 1]],
    south: [['classroom', 1], ['classroom', 1], ['laboratory', 1.3], ['washroom', 0.8]],
    east: [['staff-room', 1], ['staircase', 1]],
  },
});

/**
 * Builds the sports-hall block: one hall, with its service rooms in the building's
 * north-west arm. Hand-cut, because a hall is one room and does not tile.
 *
 * @param {number} level the level
 * @returns {{corridor: RoomSpec, rooms: RoomSpec[]}} the cut
 */
function hallBlock(level) {
  const arm = {
    far: /** @type {[[number, number], [number, number]]} */ ([[-16.6, 66.8], [-21.6, 94.4]]),
    near: /** @type {[[number, number], [number, number]]} */ ([[-1.8, 63.8], [-3.6, 97.4]]),
  };
  const armCut = wingBlock({
    ...arm,
    corridorDepth: 3.5,
    programme: level === 1
      ? [['staff-room', 1], ['washroom', 1], ['plant-room', 1], ['staircase', 0.8]]
      : [['classroom', 1.4], ['washroom', 1], ['staircase', 0.8]],
  });
  const hall = {
    kind: 'hall',
    polygon: Object.freeze(/** @type {[number, number][]} */ ([
      [-2.6, 103.2], [-5.7, 103.3], [-7.5, 117.3], [0.3, 117], [7.6, 116.6], [25.9, 122.2],
      [40.8, 81.9], [19.2, 74.4], [11.6, 93.4], [9.2, 92.3], [8.4, 66], [3, 66], [1.4, 98],
    ])),
    anchor: /** @type {[number, number]} */ ([14, 100]),
  };
  return { corridor: armCut.corridor, rooms: [...armCut.rooms, hall] };
}

/**
 * @typedef {object} SiteBlock
 * @property {string} letter    the block letter, which the room ids are built from
 * @property {string} label     what the floor list calls it
 * @property {number} floors    how many levels
 * @property {(level: number) => {corridor: RoomSpec, rooms: RoomSpec[]}} cut the floor
 *   builder; every level gets one corridor and the rooms in programme order
 */

/**
 * @typedef {object} SitePlan
 * @property {string} id
 * @property {string} source        where the footprint came from
 * @property {string} provenance    the sentence drawn on the plan
 * @property {object} footprint     grounds, outlines and courtyards, metres
 * @property {number} northDeg      which way north points in these coordinates (270 = up)
 * @property {ReadonlyArray<SiteBlock>} blocks
 */

/**
 * The pilot's site: four blocks read off the public footprint.
 * @type {Readonly<SitePlan>}
 */
const HENDERSON_ROAD = Object.freeze({
  id: 'henderson-road',
  source: 'OpenStreetMap way 172245188, relation 2297289 and way 172245203 (ODbL), '
    + 'converted to metres',
  provenance: 'Building footprint from OpenStreetMap (ODbL). Synthetic layout inside it — '
    + 'rooms, their use and their sensors are a representative arrangement, not a drawing of '
    + 'record. Campus name, address and location are real.',
  footprint: Object.freeze({
    grounds: GROUNDS,
    outlines: Object.freeze([MAIN_OUTER, SOUTH_HALL]),
    courtyards: Object.freeze([ARENA_COURT, SOUTH_WELL]),
  }),
  northDeg: 270,
  blocks: Object.freeze([
    Object.freeze({
      letter: 'a',
      label: 'Block A · Arena ring',
      floors: 4,
      cut: (level) => ringBlock({
        courtyard: ARENA_COURT,
        outer: ARENA_OUTER,
        corridorDepth: 4.5,
        // South-west, where the ring's outer wall runs within a few metres of the
        // courtyard: corridor only.
        gap: [118, 168],
        start: 168,
        programme: ARENA_LEVELS[level] ?? ARENA_LEVELS[4],
      }),
    }),
    Object.freeze({
      letter: 'b',
      label: 'Block B · West wing',
      floors: 4,
      cut: (level) => doubleWing({
        west: [[-49.4, -2.2], [-40.2, -38.8]],
        east: [[-14.6, 6.2], [-8.5, -38]],
        corridorDepth: 3.6,
        ...(WING_LEVELS[level] ?? WING_LEVELS[4]),
      }),
    }),
    Object.freeze({
      letter: 'c',
      label: 'Block C · South block',
      floors: 3,
      cut: (level) => {
        const programme = SOUTH_LEVELS[level] ?? SOUTH_LEVELS[3];
        return wellBlock({
          well: SOUTH_WELL,
          corridorDepth: 3.6,
          north: { x0: SOUTH_BOX.x0, y0: SOUTH_BOX.northY0, rooms: programme.north },
          south: { x1: SOUTH_BOX.southX1, y1: SOUTH_BOX.southY1, rooms: programme.south },
          east: { x1: SOUTH_BOX.eastX1, y1: SOUTH_BOX.eastY1, rooms: programme.east },
        });
      },
    }),
    Object.freeze({
      letter: 'd',
      label: 'Block D · Sports hall',
      floors: 2,
      cut: (level) => hallBlock(level),
    }),
  ]),
});

/** @type {ReadonlyMap<string, Readonly<SitePlan>>} */
const PLANS = new Map([[HENDERSON_ROAD.id, HENDERSON_ROAD]]);

/**
 * What the estate map says about a campus that has no authored plan.
 *
 * Copy as data, beside the thing it describes, so the map and the list cannot word the
 * same refusal two ways. It names where the campus CAN be opened, because a greyed crest
 * with no way forward reads as a broken product rather than as a scoped one.
 */
export const UNAUTHORED_REASON = 'No authored site plan in this build. Open it from the '
  + 'Portfolio, where every campus is live with a generated layout.';

/**
 * An authored site plan by id.
 * @param {string} planId the plan
 * @returns {Readonly<SitePlan>} the plan
 * @throws {Error} for an unknown id
 */
export function sitePlanFor(planId) {
  const plan = PLANS.get(planId);
  if (!plan) throw new Error(`unknown site plan "${planId}"`);
  return plan;
}

/** Every authored plan id. @returns {string[]} the ids */
export function sitePlanIds() {
  return [...PLANS.keys()];
}

/**
 * One floor of one authored block, as the registry and the plan both consume it.
 *
 * The corridor first and the staircase second, because that is the order the generated
 * registry numbers them in and a room id is `{letter}{level}-{nn}-{kind}` in both cases.
 * Every kind is checked against `ROOM_KINDS` here, so a typo in a programme fails at boot
 * rather than as a blank room in front of the buyer.
 *
 * @param {Readonly<SitePlan>} plan the site plan
 * @param {SiteBlock} block the block
 * @param {number} level the level
 * @returns {ReadonlyArray<RoomSpec>} the floor's rooms, in id order
 */
export function floorRooms(plan, block, level) {
  const { corridor, rooms } = block.cut(level);
  const stairs = rooms.filter((r) => r.kind === 'staircase');
  const rest = rooms.filter((r) => r.kind !== 'staircase');
  const ordered = [corridor, ...stairs, ...rest];
  for (const r of ordered) roomKind(r.kind);
  return Object.freeze(ordered);
}
