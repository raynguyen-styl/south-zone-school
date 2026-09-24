/**
 * furniture.js — what a room of a given kind has in it, drawn from its own polygon.
 *
 * **A ROOM DRAWN AS AN EMPTY BOX IS A ROOM NOBODY RECOGNISES.** A classroom with desks and a
 * board, a washroom with cubicles and basins, a plant room with its pumps and its switchboard
 * is the plan a caretaker already carries in their head — and it gives every sensor a place
 * to be, which is what lets an engineer say *the ammonia sensor on the wall by the third
 * cubicle* and be understood.
 *
 * **EVERY LAYOUT HERE IS GENERATED AND THE SURFACE THAT DRAWS IT SAYS SO.** No MOE school
 * publishes its room layouts. The furniture is a representative arrangement derived from the
 * room's kind and the polygon the cutter gave it, not a drawing of record; rule 1 applies at
 * this altitude as at every other.
 *
 * **NO CLOCK, NO DOM, NO RANDOMNESS.** The same room furnishes the same way on every visit
 * and on every machine, so a plan rehearsed is the plan shown. Every item is kept only if it
 * lies inside the room and clear of the walls, and every anchor a device can be placed at is
 * checked the same way — because on an irregular polygon (a ring block's sector, a wing's end
 * bay) a grid laid out blind strays through the wall, and on a plan at a hundredth scale a
 * desk in the corridor looks like a plan.
 *
 * Coordinates are metres, x east and y south, as the packages carry them. Each room is
 * furnished in its own frame: `u` along the wall the door is in, `v` into the room. The far
 * wall is found by casting a ray from the door wall, not assumed to be parallel to it.
 *
 * @module platform/plan/furniture
 */

import { centroid, edgeDistance, inside } from './cutters.js';

/** How far an item stands off a wall it does not touch, metres. */
const WALL_CLEAR = 0.3;
/** How far an item that stands AGAINST a wall is kept off it, so its stroke stays inside. */
const TOUCH = 0.12;
/** The width of a door and of the swing drawn for it. */
const DOOR_WIDTH = 0.9;
/** How far apart wall slots for devices are sampled. */
const WALL_SLOT_STEP = 1.8;
/** How far a wall slot stands inside the wall. */
const WALL_SLOT_INSET = 0.4;

/**
 * @typedef {object} Item
 * @property {string} kind  what it is — desk, board, cubicle, basin, pump, bin, flight …
 * @property {'poly'|'circle'|'line'} shape how it is drawn
 * @property {ReadonlyArray<[number, number]>} [points] the outline or the line, metres
 * @property {[number, number]} [c] a circle's centre
 * @property {number} [r] a circle's radius
 */

/**
 * @typedef {object} Furnished
 * @property {object} room the room that was furnished
 * @property {{a: [number, number], b: [number, number], mid: [number, number], u: number}} door
 *   the edge the door is in, and where along it the door sits
 * @property {{origin: [number, number], ux: [number, number], uy: [number, number],
 *   uMin: number, uMax: number, vMax: number}} frame the room's own axes
 * @property {ReadonlyArray<Item>} items what is drawn
 * @property {object} anchors where a device of each placement goes, in metres
 */

/**
 * Furnishes one room.
 *
 * @param {object} room a registry room: `polygon`, optional `hole`, `kind`
 * @param {object} [context] what is around it
 * @param {object|null} [context.corridor] the corridor on the same level, so the door faces it
 * @returns {Furnished} the furniture, the frame and the anchors
 */
export function furnish(room, { corridor = null } = {}) {
  const ring = room.polygon;
  const hole = room.hole ?? null;
  const door = doorEdge(ring, corridor);
  const frame = frameFrom(ring, door);
  const items = [];

  /** Whether a world point is on the room's floor and clear of every wall by `clear`. */
  const clearOf = (p, clear) => inside(p, ring)
    && edgeDistance(p, ring) >= clear - 1e-6
    && (!hole || (!inside(p, hole) && edgeDistance(p, hole) >= clear - 1e-6));

  /** A frame point, kept as an anchor only if it is on the floor. */
  const anchorAt = (u, v, clear = 0.1) => {
    const p = toWorld(frame, u, v);
    return clearOf(p, clear) ? p : null;
  };

  /**
   * Where the walls are along a line through the room.
   *
   * **THE ROOM'S EXTENT AT `u`, NOT THE RECTANGLE AROUND IT.** A ring block's sector is a
   * wedge whose door wall is its short edge, so most of the frame's width starts outside the
   * room; a wing's end bay has a slanted far wall. Intersecting the line with every edge and
   * taking the nearest and farthest crossing is what makes both furnish like the rooms they
   * are rather than like boxes.
   */
  const farAt = (u) => spanAlong(ring, toWorld(frame, u, 0), frame.uy)?.max ?? 0;
  const nearAt = (u) => spanAlong(ring, toWorld(frame, u, 0), frame.uy)?.min ?? 0;
  /** Where the left and right walls are at depth `v`. */
  const leftAt = (v) => spanAlong(ring, toWorld(frame, 0, v), frame.ux)?.min ?? frame.uMid;
  const rightAt = (v) => spanAlong(ring, toWorld(frame, 0, v), frame.ux)?.max ?? frame.uMid;

  /** A rectangle in the frame, kept only if it fits. */
  const rect = (kind, u, v, w, d, clear = WALL_CLEAR) => {
    const corners = [
      toWorld(frame, u, v), toWorld(frame, u + w, v),
      toWorld(frame, u + w, v + d), toWorld(frame, u, v + d),
    ];
    if (!corners.every((p) => clearOf(p, clear))) return null;
    const item = Object.freeze({ kind, shape: 'poly', points: Object.freeze(corners) });
    items.push(item);
    return item;
  };

  /** A circle in the frame, kept only if it fits. */
  const circle = (kind, u, v, r, clear = WALL_CLEAR) => {
    const c = toWorld(frame, u, v);
    if (!clearOf(c, r + clear)) return null;
    const item = Object.freeze({ kind, shape: 'circle', c, r });
    items.push(item);
    return item;
  };

  /** A line in the frame. Lines are decoration on things already placed, so no check. */
  const line = (kind, points) => {
    const item = Object.freeze({
      kind, shape: 'line', points: Object.freeze(points.map(([u, v]) => toWorld(frame, u, v))),
    });
    items.push(item);
    return item;
  };

  const anchors = {
    door: toWorld(frame, door.u, TOUCH),
    inside: null,
    centre: null,
    board: null,
    switchboard: null,
    cubicles: [],
    basins: [],
    plant: [],
    bins: [],
    wall: [],
  };

  // --- the door ------------------------------------------------------------------
  //
  // The leaf and its swing, hinged on the side nearer the room's first corner. Drawn on
  // every kind, including a corridor, because a room with no door is a room nobody entered.
  const hinge = door.u - DOOR_WIDTH / 2;
  line('door', [[hinge, 0], [hinge, DOOR_WIDTH]]);
  const swing = [];
  for (let i = 0; i <= 8; i += 1) {
    const t = (i / 8) * (Math.PI / 2);
    swing.push([hinge + DOOR_WIDTH * Math.sin(t), DOOR_WIDTH * Math.cos(t)]);
  }
  line('doorSwing', swing);

  const { uMin, uMax, uMid } = frame;
  const W = uMax - uMin;
  const D = farAt(door.u) || frame.vMax;
  const DMid = farAt(uMid) || D;
  // Which end of the door wall the door is nearer, so fittings on that wall go to the other.
  const doorNearLeft = door.u - uMin < uMax - door.u;

  // --- by kind -----------------------------------------------------------------------
  switch (room.kind) {
    case 'classroom': {
      board();
      const tu = doorNearLeft ? uMid + W * 0.15 : uMid - W * 0.15 - 1.4;
      rect('teacher', tu, farAt(tu + 0.7) - 1.9, 1.4, 0.7);
      grid('desk', 1.2, 0.6, 1.8, 1.5, 1.8, 2.8);
      break;
    }
    case 'laboratory': {
      board();
      const su = doorNearLeft ? rightAt(1.0) - 1.6 - WALL_CLEAR : leftAt(1.0) + WALL_CLEAR;
      const sink = rect('basin', su, 1.2, 1.6, 0.6, TOUCH);
      if (sink) {
        const a = anchorAt(su + 0.8, 1.2 + 0.6 + 0.3);
        if (a) anchors.basins.push(a);
      }
      grid('bench', 2.6, 0.9, 3.2, 2.3, 2.4, 2.4);
      break;
    }
    case 'library': {
      const shelfW = Math.min(W - 2.0, 5.0);
      for (let v = DMid - 1.0 - 0.6; v > DMid / 2 + 0.4; v -= 1.6) {
        rect('shelf', uMid - shelfW / 2, v, shelfW, 0.6);
      }
      grid('table', 1.6, 0.9, 2.6, 2.0, 1.6, DMid / 2 + 0.6);
      break;
    }
    case 'staff-room': {
      const cu = doorNearLeft ? rightAt(1.0) - 2.4 - WALL_CLEAR : leftAt(1.0) + WALL_CLEAR;
      rect('counter', cu, 1.0, 2.4, 0.6, TOUCH);
      grid('desk', 1.4, 0.7, 2.2, 2.0, 2.2, 1.6);
      break;
    }
    case 'hall': {
      const depth = Math.min(4, DMid * 0.25);
      rect('stage', leftAt(DMid - depth - 0.5) + 1.0, DMid - depth - WALL_CLEAR, W - 2.0, depth, TOUCH);
      for (let v = 2.0; v < DMid - depth - 1.8; v += 1.2) {
        rect('seatrow', leftAt(v) + 1.5, v, rightAt(v) - leftAt(v) - 3.0, 0.5);
      }
      break;
    }
    case 'washroom': {
      // Cubicles along the far wall, each set back from the wall AT ITS OWN POSITION so a
      // sector's slanted outer wall still gets a row; basins along the wall away from the door.
      const count = Math.max(1, Math.floor((W - 0.6) / 0.95));
      const start = uMin + 0.3 + (W - 0.6 - count * 0.95) / 2;
      for (let i = 0; i < count; i += 1) {
        const u = start + i * 0.95;
        // Set back by the general clearance, not the touching one: against a wall that is
        // slanted in the frame the perpendicular gap is smaller than the set-back.
        const vFront = Math.min(farAt(u + 0.05), farAt(u + 0.85)) - 1.5 - WALL_CLEAR;
        if (vFront < Math.max(nearAt(u + 0.45) + 1.4, 1.6)) continue;
        const cubicle = rect('cubicle', u, vFront, 0.9, 1.5, TOUCH);
        if (!cubicle) continue;
        line('cubicleDoor', [[u + 0.1, vFront], [u + 0.8, vFront]]);
        const a = anchorAt(u + 0.45, vFront - 0.25);
        if (a) anchors.cubicles.push(a);
      }
      for (let v = 1.4; v < DMid - 2.4; v += 0.75) {
        // Against the wall AT BOTH ENDS of the basin, so a slanted wall does not put one
        // corner through it.
        const wall = doorNearLeft
          ? Math.min(rightAt(v), rightAt(v + 0.5))
          : Math.max(leftAt(v), leftAt(v + 0.5));
        const u = doorNearLeft ? wall - 0.45 - WALL_CLEAR : wall + WALL_CLEAR;
        const basin = rect('basin', u, v, 0.45, 0.5, TOUCH);
        if (basin) {
          const a = anchorAt(doorNearLeft ? u - 0.35 : u + 0.8, v + 0.25);
          if (a) anchors.basins.push(a);
        }
      }
      break;
    }
    case 'plant-room': {
      for (const u of [uMid - 2.2, uMid - 0.4]) {
        const v = Math.min(farAt(u), farAt(u + 1.2)) - 1.7;
        const pump = rect('pump', u, v, 1.2, 0.8);
        if (!pump) continue;
        circle('motor', u + 0.85, v + 0.4, 0.26, 0);
        const a = anchorAt(u + 0.4, v + 0.4);
        if (a) anchors.plant.push(a);
      }
      const tank = circle('tank', rightAt(DMid - 1.6) - 1.4, DMid - 1.6, 0.9);
      if (tank) anchors.plant.push(tank.c);
      // The switchboard on the door wall, at the end away from the door — or, in a room too
      // narrow or too slanted for that, on the wall beside the door, or across from it.
      const far = doorNearLeft ? rightAt(0.35) - TOUCH : leftAt(0.35) + TOUCH;
      const tries = [
        [doorNearLeft ? far - 1.6 : far, TOUCH, 1.6, 0.3],
        [doorNearLeft ? far - 1.2 : far, TOUCH, 1.2, 0.3],
        [doorNearLeft ? far - 0.3 : far, 1.6, 0.3, 1.2],
        [leftAt(2.2) + WALL_CLEAR, 1.6, 0.3, 1.2],
        [rightAt(2.2) - 0.3 - WALL_CLEAR, 1.6, 0.3, 1.2],
        [uMid - 0.6, DMid - 0.3 - WALL_CLEAR, 1.2, 0.3],
        // Free-standing in the middle of the room: a room too awkward for every wall still
        // has a board somewhere, and a plant room with no switchboard is not a plant room.
        [uMid - 0.6, DMid / 2, 1.2, 0.3],
      ];
      for (const [su, sv, sw, sd] of tries) {
        const board = rect('switchboard', su, sv, sw, sd, TOUCH);
        if (!board) continue;
        anchors.switchboard = anchorAt(su + sw / 2, sv + sd / 2)
          ?? anchorAt(su + sw / 2, sv + sd + 0.4);
        break;
      }
      break;
    }
    case 'refuse-point': {
      for (let u = uMin + 0.8; u <= uMax - 0.8; u += 1.1) {
        const bin = circle('bin', u, farAt(u) - 0.45 - WALL_CLEAR, 0.45, TOUCH);
        if (bin) anchors.bins.push(bin.c);
      }
      break;
    }
    case 'staircase': {
      const flightW = (W - 0.9) / 2;
      if (flightW > 0.6) {
        const depth = Math.max(0.6, DMid - 2.2);
        for (const u of [uMin + 0.3, uMin + 0.6 + flightW]) {
          const flight = rect('flight', u, 0.6, flightW, depth, 0.05);
          if (!flight) continue;
          for (let v = 0.9; v < 0.6 + depth - 0.2; v += 0.3) {
            line('tread', [[u, v], [u + flightW, v]]);
          }
        }
        line('divider', [[uMid, 0.6], [uMid, 0.6 + depth]]);
        rect('landing', uMin + 0.3, DMid - 1.5, W - 0.6, 1.5 - WALL_CLEAR, TOUCH);
      }
      break;
    }
    default:
      // A corridor is circulation: nothing stands in it but the people walking through.
      break;
  }

  // --- the places a device can be ---------------------------------------------------
  anchors.inside = anchorAt(door.u, 1.0) ?? anchorAt(door.u, 0.5, 0.05) ?? anchors.door;
  const c = centroid(ring);
  anchors.centre = clearOf(c, WALL_CLEAR) ? c : anchors.inside;

  const taken = [
    anchors.door, anchors.inside, anchors.board, anchors.switchboard,
    ...anchors.cubicles, ...anchors.basins, ...anchors.plant, ...anchors.bins,
  ].filter(Boolean);
  for (const p of insetPerimeter(ring, WALL_SLOT_INSET, WALL_SLOT_STEP)) {
    if (!clearOf(p, WALL_SLOT_INSET - 0.05)) continue;
    if (dist(p, anchors.door) < 1.2) continue;
    if (taken.some((q) => dist(p, q) < 0.6)) continue;
    anchors.wall.push(p);
  }

  return Object.freeze({
    room,
    door,
    frame,
    items: Object.freeze(items),
    anchors: Object.freeze(anchors),
  });

  /** The board on the far wall opposite the door, and the anchor for whatever hangs beside it. */
  function board() {
    const w = Math.min(4.5, W * 0.6);
    const vFar = Math.min(farAt(uMid - w / 2 + 0.05), farAt(uMid), farAt(uMid + w / 2 - 0.05));
    const placed = rect('board', uMid - w / 2, vFar - 0.12 - WALL_CLEAR, w, 0.12, TOUCH);
    if (placed) anchors.board = anchorAt(uMid, vFar - 0.6);
  }

  /**
   * A grid of one item, clipped to the room, between the door wall and the far wall.
   * @param {string} kind the item
   * @param {number} w its width along the door wall
   * @param {number} d its depth into the room
   * @param {number} stepU the column pitch
   * @param {number} stepV the row pitch
   * @param {number} vFrom the first row's depth
   * @param {number} keepBack how much of the far wall to leave clear
   */
  function grid(kind, w, d, stepU, stepV, vFrom, keepBack) {
    for (let v = vFrom; v + d <= frame.vMax; v += stepV) {
      const left = leftAt(v + d / 2) + 0.8;
      const right = rightAt(v + d / 2) - 0.8;
      for (let u = left; u + w <= right; u += stepU) {
        if (v + d > Math.min(farAt(u), farAt(u + w)) - keepBack) continue;
        rect(kind, u, v, w, d);
      }
    }
  }
}

/* ------------------------------------------------------------------ geometry */

/**
 * Which edge the door is in.
 *
 * The edge whose midpoint is nearest the corridor, because that is where a door is; a room
 * with no corridor to face — a corridor itself, a hall's arm — takes its longest edge.
 *
 * @param {ReadonlyArray<[number, number]>} ring the room
 * @param {object|null} corridor the corridor room on the same level, or null
 * @returns {{a: [number, number], b: [number, number], mid: [number, number], u: number}} the edge and where the door sits along it
 */
export function doorEdge(ring, corridor) {
  let best = null;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const length = dist(a, b);
    if (length < DOOR_WIDTH + 0.4) continue;
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const score = corridor ? -edgeDistance(mid, corridor.polygon) : length;
    if (!best || score > best.score) {
      best = {
        a, b, mid, length, score,
      };
    }
  }
  if (!best) {
    // A sliver with no edge long enough for a door. Take the longest edge anyway.
    let longest = 0;
    for (let i = 0; i < ring.length; i += 1) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (dist(a, b) > longest) {
        longest = dist(a, b);
        best = {
          a, b, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], length: longest,
        };
      }
    }
  }
  // A quarter of the way along, clamped so the leaf fits: doors sit near a corner, not in
  // the middle of a wall, and a room drawn with its door dead centre reads as a diagram.
  const u = Math.min(
    Math.max(best.length * 0.25, DOOR_WIDTH / 2 + 0.2),
    Math.max(best.length - DOOR_WIDTH / 2 - 0.2, best.length / 2),
  );
  return {
    a: best.a, b: best.b, mid: best.mid, u,
  };
}

/**
 * The room's own axes: `u` along the door edge from its first corner, `v` into the room.
 * @param {ReadonlyArray<[number, number]>} ring the room
 * @param {{a: [number, number], b: [number, number]}} door the door edge
 * @returns {object} the frame
 */
export function frameFrom(ring, door) {
  const length = dist(door.a, door.b) || 1;
  const ux = [(door.b[0] - door.a[0]) / length, (door.b[1] - door.a[1]) / length];
  let uy = [-ux[1], ux[0]];
  const probe = [
    door.a[0] + ux[0] * (length / 2) + uy[0] * 0.3,
    door.a[1] + ux[1] * (length / 2) + uy[1] * 0.3,
  ];
  if (!inside(probe, ring)) uy = [-uy[0], -uy[1]];
  let uMin = Infinity;
  let uMax = -Infinity;
  let vMax = 0;
  for (const p of ring) {
    const dx = p[0] - door.a[0];
    const dy = p[1] - door.a[1];
    const u = dx * ux[0] + dy * ux[1];
    const v = dx * uy[0] + dy * uy[1];
    uMin = Math.min(uMin, u);
    uMax = Math.max(uMax, u);
    vMax = Math.max(vMax, v);
  }
  return Object.freeze({
    origin: door.a,
    ux: Object.freeze(ux),
    uy: Object.freeze(uy),
    uMin,
    uMax,
    uMid: (uMin + uMax) / 2,
    vMax,
  });
}

/**
 * A frame point in metres.
 * @param {object} frame the frame
 * @param {number} u along the door wall
 * @param {number} v into the room
 * @returns {[number, number]} the world point
 */
export function toWorld(frame, u, v) {
  return [
    frame.origin[0] + frame.ux[0] * u + frame.uy[0] * v,
    frame.origin[1] + frame.ux[1] * u + frame.uy[1] * v,
  ];
}

/**
 * Points along a ring, pulled in from the wall, one every `step` metres.
 *
 * Sampled along the perimeter rather than at the vertices, because a room cut from a
 * footprint can have two vertices a centimetre apart and six devices would then share a
 * corner.
 *
 * @param {ReadonlyArray<[number, number]>} ring the ring
 * @param {number} inset how far in, metres
 * @param {number} step how far apart, metres
 * @returns {Array<[number, number]>} the points
 */
export function insetPerimeter(ring, inset, step) {
  const out = [];
  const c = centroid(ring);
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const length = dist(a, b);
    const steps = Math.max(1, Math.round(length / step));
    for (let s = 0; s < steps; s += 1) {
      const t = (s + 0.5) / steps;
      const px = a[0] + (b[0] - a[0]) * t;
      const py = a[1] + (b[1] - a[1]) * t;
      // Pulled towards the room's middle, so a marker sits against the wall rather than
      // inside it.
      const d = Math.hypot(px - c[0], py - c[1]) || 1;
      out.push([px + ((c[0] - px) / d) * inset, py + ((c[1] - py) / d) * inset]);
    }
  }
  return out;
}

/**
 * Where a line crosses a ring: the nearest and farthest crossing along the line's direction.
 *
 * Every edge is tested and every crossing kept, so a concave room reports its full extent;
 * an item placed between `min` and `max` is then checked corner by corner, which is what
 * catches the notch in between.
 *
 * @param {ReadonlyArray<[number, number]>} ring the room
 * @param {[number, number]} o a point on the line
 * @param {[number, number]} d the line's unit direction
 * @returns {{min: number, max: number}|null} distances along `d` from `o`, or null if the line misses
 */
export function spanAlong(ring, o, d) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0, k = ring.length - 1; i < ring.length; k = i, i += 1) {
    const [ax, ay] = ring[k];
    const [bx, by] = ring[i];
    const ex = bx - ax;
    const ey = by - ay;
    const den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((ax - o[0]) * ey - (ay - o[1]) * ex) / den;
    const s = ((ax - o[0]) * d[1] - (ay - o[1]) * d[0]) / den;
    if (s < -1e-9 || s > 1 + 1e-9) continue;
    if (t < min) min = t;
    if (t > max) max = t;
  }
  return max > min ? { min, max } : null;
}

/** @param {[number, number]} a one point @param {[number, number]} b another @returns {number} metres */
export function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
