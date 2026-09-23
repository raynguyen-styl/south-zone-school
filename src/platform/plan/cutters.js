/**
 * cutters.js — the rules that turn a building outline into rooms.
 *
 * **A SCHOOL PACKAGE IS DATA, AND THIS IS WHY IT CAN BE.** A package names a cutter and
 * hands it a few coordinates and a list of room kinds per level; the geometry follows. If
 * the cutters lived inside the packages as functions, onboarding a school would be a code
 * change wearing a data change's clothes, and Definition of Done criterion 2 would be a
 * claim rather than something the machine can check.
 *
 * Five cutters, because five shapes cover every MOE campus footprint we have looked at:
 *
 *   `wingBlock`    a single-loaded wing — corridor along one side, rooms reaching the far
 *                  wall. The commonest bar block in the estate.
 *   `doubleWing`   a double-loaded wing — corridor down the middle, rooms both sides.
 *   `ringBlock`    a block wrapped round a courtyard, cut into radial sectors.
 *   `wellBlock`    a rectangle with a light-well, corridor in a U round the well.
 *   `hallBlock`    one hall plus a service arm, because a hall is one room and does not
 *                  tile.
 *
 * Coordinates are metres, x east and y SOUTH — screen convention, so a plan drawn straight
 * from these numbers is the right way up without a flip. The origin is the centre of the
 * grounds' bounding box.
 *
 * **NO CLOCK, NO DOM, NO RANDOMNESS.** Same package in, same polygons out, in the browser
 * and in Node. `qa/platform-purity.mjs` enforces the first two; the third is why a floor
 * plan does not shuffle when the demonstration is re-run in front of the buyer.
 *
 * @module platform/plan/cutters
 */

/** Degrees to radians. @param {number} d degrees @returns {number} radians */
const rad = (d) => (d * Math.PI) / 180;

/** Rounds to a tenth of a metre — the precision the outlines themselves carry. */
const t10 = (n) => Math.round(n * 10) / 10;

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
 * How far a ray travels from an origin before it FIRST crosses a ring.
 *
 * The first crossing, not the nearest or the last: a room reaches the nearest wall,
 * whatever the building does beyond it.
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
  return [t10(o[0] + Math.cos(rad(deg)) * t), t10(o[1] + Math.sin(rad(deg)) * t)];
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
 * The area of a ring, in the ring's own units squared.
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @returns {number} the area, always positive
 */
export function ringArea(ring) {
  let a = 0;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    a += ring[k][0] * ring[i][1] - ring[i][0] * ring[k][1];
  }
  return Math.abs(a / 2);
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
 * because every room here is cut from a footprint, and a cut that lands inside a neighbour
 * always leaves a vertex there.
 *
 * @param {{polygon: ReadonlyArray<[number, number]>, hole?: ReadonlyArray<[number, number]>}} a a room
 * @param {{polygon: ReadonlyArray<[number, number]>, hole?: ReadonlyArray<[number, number]>}} b a room
 * @param {number} margin how far inside counts, metres
 * @returns {boolean} true if they overlap
 */
export function roomsOverlap(a, b, margin) {
  const within = (p, room) => inside(p, room.polygon)
    && edgeDistance(p, room.polygon) > margin
    && !(room.hole && (inside(p, room.hole) || edgeDistance(p, room.hole) <= margin));
  return a.polygon.some((p) => within(p, b)) || b.polygon.some((p) => within(p, a));
}

/**
 * A point a fraction of the way between two others.
 * @param {[number, number]} a the start
 * @param {[number, number]} b the end
 * @param {number} t the fraction
 * @returns {[number, number]} the point, to a tenth of a metre
 */
const lerp = (a, b, t) => [t10(a[0] + (b[0] - a[0]) * t), t10(a[1] + (b[1] - a[1]) * t)];

/** How finely a curved wall is sampled, in degrees. */
const ARC_STEP = 3;

/**
 * How far inside a wall a room stops, metres.
 *
 * The outlines are rounded to a tenth of a metre, and a room that reaches the wall exactly
 * lands a hair outside it as often as not. A room whose vertices are all strictly inside
 * the outline is a room the containment check can prove, which matters because that check
 * is the only thing standing between a package and a floor plan with a classroom in the
 * car park.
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
 * @typedef {object} FloorCut
 * @property {RoomSpec} corridor the floor's circulation
 * @property {RoomSpec[]} rooms  everything else, in programme order
 */

/* ------------------------------------------------------------------ wing */

/**
 * Cuts a wing into bays across its length, with a corridor along one long side.
 *
 * @param {object} spec the wing
 * @param {[[number, number], [number, number]]} spec.far the wall away from the corridor
 * @param {[[number, number], [number, number]]} spec.near the wall the corridor runs along
 * @param {number} spec.corridorDepth the corridor's depth, metres
 * @param {Array<[string, number]>} spec.programme kinds with their length weight
 * @returns {FloorCut} the cut
 */
function wingBlock({ far, near, corridorDepth, programme }) {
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
    rooms.push({
      kind,
      polygon: Object.freeze([
        lerp(far[0], far[1], t0), lerp(far[0], far[1], t1),
        lerp(inner[0], inner[1], t1), lerp(inner[0], inner[1], t0),
      ]),
      anchor: lerp(
        lerp(far[0], far[1], (t0 + t1) / 2),
        lerp(inner[0], inner[1], (t0 + t1) / 2),
        0.5,
      ),
    });
    t0 = t1;
  }
  return { corridor, rooms };
}

/* ----------------------------------------------------------- double wing */

/**
 * Cuts a wide wing into a central corridor with rooms on both sides.
 *
 * `west` and `east` are simply the two long walls, start to end; the names are positional
 * shorthand and carry no compass claim, because a wing that runs north-east has two long
 * walls and neither of them faces west.
 *
 * @param {object} spec the wing
 * @param {[[number, number], [number, number]]} spec.west one long wall, start to end
 * @param {[[number, number], [number, number]]} spec.east the other, start to end
 * @param {number} spec.corridorDepth the corridor's depth, metres
 * @param {Array<[string, number]>} spec.westSide kinds along the first side
 * @param {Array<[string, number]>} spec.eastSide kinds along the second side
 * @returns {FloorCut} the cut
 */
function doubleWing({ west, east, corridorDepth, westSide, eastSide }) {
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

/* ------------------------------------------------------------------ ring */

/**
 * Cuts a ring-shaped block into a corridor around its courtyard and radial rooms.
 *
 * @param {object} spec the block
 * @param {ReadonlyArray<[number, number]>} spec.courtyard the hole
 * @param {ReadonlyArray<[number, number]>} spec.outer the wall the rooms reach
 * @param {number} spec.corridorDepth how deep the corridor band is, metres
 * @param {[number, number]} spec.gap degrees, from and to, where the block is too thin for
 *   rooms and the corridor runs to the outer wall
 * @param {number} spec.start the angle the first room begins at, degrees
 * @param {Array<[string, number]>} spec.programme kinds with their angular weight
 * @returns {FloorCut} the cut
 */
function ringBlock({ courtyard, outer, corridorDepth, gap, start, programme }) {
  const c = centroid(courtyard);
  const rIn = (deg) => rayHit(c, deg, courtyard);
  const rOut = (deg) => rayHit(c, deg, outer) - WALL_INSET;
  const inGap = (deg) => {
    const d = ((deg % 360) + 360) % 360;
    // Strict at both ends. A cut landing exactly on the gap's edge belongs to the room
    // beside it, so the room's inner edge and the corridor's outer edge are one polyline.
    return gap[0] <= gap[1] ? d > gap[0] && d < gap[1] : d > gap[0] || d < gap[1];
  };
  const rCorr = (deg) => (inGap(deg) ? rOut(deg) : rIn(deg) + corridorDepth);

  const gapSpan = gap[0] <= gap[1] ? gap[1] - gap[0] : 360 - gap[0] + gap[1];
  const usable = 360 - gapSpan;
  const total = programme.reduce((n, [, w]) => n + w, 0);
  const cuts = [start];
  for (const [, weight] of programme) {
    cuts.push(Math.round((cuts[cuts.length - 1] + (usable * weight) / total) * 1000) / 1000);
  }

  // ONE SET OF ANGLES FOR EVERY EDGE ON THE FLOOR. The corridor's outer edge and each
  // room's inner edge are the same curve; sampling them at different angles makes them two
  // slightly different polylines that cross each other by centimetres, which the overlap
  // check rightly calls an overlap. This cost an afternoon once.
  const norm = (d) => ((d % 360) + 360) % 360;
  const angles = new Set();
  for (let d = 0; d < 360; d += ARC_STEP) angles.add(d);
  for (const d of cuts) angles.add(Math.round(norm(d) * 1000) / 1000);
  const ring = [...angles].sort((a, b) => a - b);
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
    const arc = between(cuts[i], cuts[i + 1]);
    const wall = arc.map((d) => along(c, d, rOut(d)));
    const edge = arc.map((d) => along(c, d, rCorr(d))).reverse();
    const mid = (cuts[i] + cuts[i + 1]) / 2;
    rooms.push({
      kind,
      polygon: Object.freeze([...wall, ...edge]),
      anchor: along(c, mid, (rCorr(mid) + rOut(mid)) / 2),
    });
  });
  return { corridor, rooms };
}

/* ------------------------------------------------------------------ well */

/**
 * Cuts a rectangular block with a light-well into a corridor and rooms on both bars.
 *
 * The well is open to one side, so the corridor is a U round its other three sides rather
 * than a loop.
 *
 * @param {object} spec the block
 * @param {ReadonlyArray<[number, number]>} spec.well the light-well
 * @param {number} spec.corridorDepth the corridor's depth
 * @param {{x0: number, y0: number, rooms: Array<[string, number]>}} spec.north the north bar
 * @param {{x1: number, y1: number, rooms: Array<[string, number]>}} spec.south the south bar
 * @param {{x1: number, y1: number, rooms: Array<[string, number]>}} spec.east the east column
 * @returns {FloorCut} the cut
 */
function wellBlock({ well, corridorDepth, north, south, east }) {
  const wx1 = Math.max(...well.map((p) => p[0]));
  const wy0 = Math.min(...well.map((p) => p[1]));
  const wy1 = Math.max(...well.map((p) => p[1]));
  const { x0 } = north;
  const cy0 = t10(wy0 - corridorDepth);
  const cy1 = t10(wy1 + corridorDepth);
  const cx1 = t10(wx1 + corridorDepth);
  const corridor = {
    kind: 'corridor',
    polygon: Object.freeze([
      [x0, cy0], [cx1, cy0], [cx1, cy1], [x0, cy1],
      [x0, wy1], [wx1, wy1], [wx1, wy0], [x0, wy0],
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
      const xe = i === programme.length - 1 ? xb : t10(x + w);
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
    const ye = i === east.rooms.length - 1 ? east.y1 : t10(y + h);
    rooms.push({
      kind,
      polygon: Object.freeze([[cx1, y], [east.x1, y], [east.x1, ye], [cx1, ye]]),
      anchor: [(cx1 + east.x1) / 2, (y + ye) / 2],
    });
    y = ye;
  });
  return { corridor, rooms };
}

/* ------------------------------------------------------------------ hall */

/**
 * A hall with a service arm: one large room, plus a wing cut along an attached arm.
 *
 * The hall polygon is a coordinate list in the package rather than something derived,
 * because a sports hall is one room and there is nothing to derive. Its service arm is an
 * ordinary single-loaded wing and is cut as one.
 *
 * @param {object} spec the block
 * @param {[[number, number], [number, number]]} spec.far the arm's far wall
 * @param {[[number, number], [number, number]]} spec.near the arm's corridor wall
 * @param {number} spec.corridorDepth the arm's corridor depth
 * @param {Array<[string, number]>} spec.programme the arm's rooms
 * @param {ReadonlyArray<[number, number]>} spec.hall the hall's own outline
 * @param {[number, number]} spec.hallAnchor where the hall's label sits
 * @param {string} [spec.hallKind] the hall's room kind; defaults to `hall`
 * @returns {FloorCut} the cut
 */
function hallBlock({ far, near, corridorDepth, programme, hall, hallAnchor, hallKind }) {
  const arm = wingBlock({ far, near, corridorDepth, programme });
  return {
    corridor: arm.corridor,
    rooms: [
      ...arm.rooms,
      { kind: hallKind ?? 'hall', polygon: Object.freeze(hall), anchor: hallAnchor },
    ],
  };
}

/* -------------------------------------------------------------- the seam */

/**
 * Every cutter a package may name.
 *
 * **CLOSED ON PURPOSE.** A package naming a cutter that is not here is refused at
 * validation with the list of the ones that are, rather than producing a block with no
 * rooms — which would draw as an empty floor and look exactly like a floor with nothing
 * wrong on it.
 */
const CUTTERS = Object.freeze({
  wingBlock, doubleWing, ringBlock, wellBlock, hallBlock,
});

/** The cutter names a package may use. @returns {string[]} the names */
export function cutterNames() {
  return Object.keys(CUTTERS);
}

/** Whether a name resolves to a cutter. @param {string} n the name @returns {boolean} yes */
export function isCutter(n) {
  return Object.prototype.hasOwnProperty.call(CUTTERS, n);
}

/**
 * Cuts one level of one block of a package.
 *
 * The block's `levels` map is read by level number with a `default` fallback, so a
 * four-storey block whose upper three floors are identical is three lines rather than
 * twelve. A level programme may be an array (for the cutters that take one list) or an
 * object of named lists (for the cutters that take several); it is merged into the block's
 * `geometry` and handed to the cutter, which is why a package never mentions geometry and
 * programme in the same place.
 *
 * @param {object} block the package block
 * @param {number} level the level, from 1
 * @returns {FloorCut} the cut
 * @throws {Error} if the cutter is unknown or the level has no programme
 */
export function cutFloor(block, level) {
  const cutter = CUTTERS[block.cut];
  if (!cutter) {
    throw new Error(
      `block "${block.letter}" names cutter "${block.cut}", which does not exist. `
      + `The cutters are: ${cutterNames().join(', ')}.`,
    );
  }
  const programme = block.levels[level] ?? block.levels.default;
  if (!programme) {
    throw new Error(
      `block "${block.letter}" has no programme for level ${level} and no default. `
      + 'A level with no programme would draw as an empty floor, which looks exactly like '
      + 'a floor with nothing wrong on it.',
    );
  }
  const spec = Array.isArray(programme)
    ? { ...block.geometry, programme }
    : { ...block.geometry, ...programme };
  return cutter(spec);
}
