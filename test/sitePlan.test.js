/**
 * sitePlan.test.js — the authored campus is a real footprint with synthetic rooms in it,
 * and it goes through the same machinery as every generated one.
 *
 * **THE POINT OF THESE TESTS IS THE SEAM.** One campus is now authored and forty-seven are
 * generated, and the way that arrangement fails is not a broken drawing — it is the
 * authored campus quietly becoming a special case: a registry that skips the device
 * budget, a room id that reads differently, a plan the store cannot locate a room in. So
 * most of what is checked here is that the authored campus behaves like the others.
 *
 * `qa/registry-validity.mjs` already walks every room of every campus for containment and
 * overlap. What it cannot say is whether the authored campus is still a campus.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  centroid, edgeDistance, floorRooms, inside, rayHit, roomsOverlap, sitePlanFor,
  sitePlanIds, UNAUTHORED_REASON,
} from '../src/data/sitePlans.js';
import { registryFor } from '../src/data/registry.js';
import { planFor } from '../src/data/floorplan.js';
import { CAMPUSES, PILOT_CAMPUS_ID, sitePlanIdFor } from '../src/data/roster.js';

const SEED = 7;

/** The one authored plan, and the campus the roster gives it to. */
const PLAN = sitePlanFor(sitePlanIdFor(PILOT_CAMPUS_ID));

// --- the geometry helpers ----------------------------------------------------

test('a ray reaches the nearest wall, not the furthest', () => {
  // A room extends to the first wall it meets. Taking the last crossing would run a room
  // through a courtyard and out the far side of the building.
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(rayHit([5, 5], 0, ring), 5);
  assert.equal(rayHit([5, 5], 90, ring), 5);
  assert.equal(rayHit([2, 5], 0, ring), 8);
});

test('a ray that misses returns no distance rather than zero', () => {
  // Zero would silently collapse a room to a point at the courtyard's edge.
  const ring = [[0, 0], [1, 0], [1, 1], [0, 1]];
  assert.equal(rayHit([5, 5], 0, ring), Infinity);
});

test('the centroid of a square is its middle', () => {
  const c = centroid([[0, 0], [10, 0], [10, 10], [0, 10]]);
  assert.equal(Math.round(c[0]), 5);
  assert.equal(Math.round(c[1]), 5);
});

test('distance to an edge is measured to the segment, not to a corner', () => {
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(edgeDistance([5, 3], ring), 3);
  assert.equal(edgeDistance([5, 5], ring), 5);
});

test('rooms that share a wall are neighbours; a room inside another is an overlap', () => {
  const left = { polygon: [[0, 0], [5, 0], [5, 10], [0, 10]] };
  const right = { polygon: [[5, 0], [10, 0], [10, 10], [5, 10]] };
  const inner = { polygon: [[2, 2], [4, 2], [4, 4], [2, 4]] };
  assert.equal(roomsOverlap(left, right, 0.5), false, 'a shared wall is not an overlap');
  assert.equal(roomsOverlap(left, inner, 0.5), true);
});

test('a room wrapping a courtyard does not overlap what sits in the courtyard', () => {
  const ring = {
    polygon: [[0, 0], [10, 0], [10, 10], [0, 10]],
    hole: [[3, 3], [7, 3], [7, 7], [3, 7]],
  };
  const inCourt = { polygon: [[4, 4], [6, 4], [6, 6], [4, 6]] };
  assert.equal(roomsOverlap(ring, inCourt, 0.2), false);
});

// --- the authored site -------------------------------------------------------

test('the site plan is keyed by a shape, and the roster says whose it is', () => {
  // A site plan that named its school would put a campus id outside the data layer's one
  // allowed file and make the next authored campus a code change. DoD 2.
  assert.deepEqual(sitePlanIds(), ['henderson-road']);
  assert.equal(sitePlanIdFor(PILOT_CAMPUS_ID), 'henderson-road');
  const others = CAMPUSES.filter((c) => c.id !== PILOT_CAMPUS_ID);
  for (const c of others) assert.equal(sitePlanIdFor(c.id), null, `${c.id} is generated`);
});

test('the footprint is attributed to its source, and the rooms are disclaimed', () => {
  assert.match(PLAN.source, /OpenStreetMap/);
  assert.match(PLAN.provenance, /Building footprint from OpenStreetMap/);
  assert.match(PLAN.provenance, /not a drawing of record/);
  // The campus identity is real and the plan still says so — the sentence the generated
  // plans carry has not been dropped in the move.
  assert.match(PLAN.provenance, /Campus name, address and location are real/);
});

test('every authored room is a kind the taxonomy knows', () => {
  // Checked at construction rather than at first paint: a typo in a floor's programme
  // would otherwise arrive as a blank room on stage.
  for (const block of PLAN.blocks) {
    for (let level = 1; level <= block.floors; level += 1) {
      const rooms = floorRooms(PLAN, block, level);
      assert.ok(rooms.length > 0, `${block.letter}${level} has rooms`);
      assert.equal(rooms[0].kind, 'corridor', 'the corridor is always the first room');
    }
  }
});

test('every authored room stays inside its own building', () => {
  const [main, hall] = PLAN.footprint.outlines;
  for (const block of PLAN.blocks) {
    const outline = block.letter === 'd' ? hall : main;
    for (let level = 1; level <= block.floors; level += 1) {
      for (const room of floorRooms(PLAN, block, level)) {
        for (const p of room.polygon) {
          assert.ok(inside(p, outline), `${block.letter}${level} ${room.kind} at ${p} is outside`);
        }
      }
    }
  }
});

test('no authored room is labelled in a courtyard', () => {
  for (const block of PLAN.blocks) {
    for (let level = 1; level <= block.floors; level += 1) {
      for (const room of floorRooms(PLAN, block, level)) {
        for (const court of PLAN.footprint.courtyards) {
          assert.ok(
            !inside(room.anchor, court),
            `${block.letter}${level} ${room.kind} is labelled over open sky`,
          );
        }
      }
    }
  }
});

// --- the seam: an authored campus is still a campus ---------------------------

test('the authored registry is built by the same rules as a generated one', () => {
  const r = registryFor(PILOT_CAMPUS_ID, SEED);
  assert.equal(r.sitePlanId, 'henderson-road');
  assert.equal(r.blocks.length, PLAN.blocks.length);
  // The device budget, the priority order and the never-part-instrument rule are the
  // generated estate's, unchanged: the authored campus decides which rooms EXIST and
  // nothing about which of them phase one reached.
  assert.ok(r.devices.length >= 35 && r.devices.length <= 85, `${r.devices.length} devices`);
  const instrumented = r.rooms.filter((x) => x.instrumented);
  assert.ok(instrumented.length > 0);
  assert.ok(
    instrumented.some((x) => x.kind === 'washroom'),
    'a washroom is instrumented, or scenario 2 has nowhere to happen',
  );
});

test('an authored room id is indistinguishable from a generated one', () => {
  // A topic, a condition and a work order all carry a room id. If the authored campus
  // numbered its rooms differently, every one of those would need to know which kind of
  // campus it came from.
  const r = registryFor(PILOT_CAMPUS_ID, SEED);
  for (const room of r.rooms) {
    assert.match(room.id, /^[a-e]\d-\d{2}-[a-z-]+$/, `${room.id} is not in the room-id shape`);
    assert.match(room.blockId, /^block-[a-e]$/);
  }
});

test('the authored plan draws every room the registry holds, and no others', () => {
  const r = registryFor(PILOT_CAMPUS_ID, SEED);
  const plan = planFor(PILOT_CAMPUS_ID, SEED);
  const drawn = plan.floors.flatMap((f) => f.rooms.map((x) => x.roomId));
  assert.equal(drawn.length, r.rooms.length, 'no room is missing from the plan');
  assert.deepEqual(new Set(drawn).size, drawn.length, 'no room is drawn twice');
  const known = new Set(r.rooms.map((x) => x.id));
  for (const id of drawn) assert.ok(known.has(id), `${id} is drawn but not in the registry`);
});

test('an authored room carries a polygon AND the rectangle every consumer already reads', () => {
  // The polygon is what is drawn. The bounding rectangle is what the determinism
  // fingerprint, the validity gate and the floor selector were all written against, so it
  // travels alongside rather than replacing it.
  const plan = planFor(PILOT_CAMPUS_ID, SEED);
  for (const floor of plan.floors) {
    for (const rect of floor.rooms) {
      assert.ok(Array.isArray(rect.points) && rect.points.length >= 3, `${rect.roomId} has no polygon`);
      assert.ok(rect.width > 0 && rect.height > 0, `${rect.roomId} has no box`);
      const xs = rect.points.map((p) => p[0]);
      const ys = rect.points.map((p) => p[1]);
      assert.ok(Math.abs(Math.min(...xs) - rect.x) < 0.2, `${rect.roomId}'s box does not fit its polygon`);
      assert.ok(Math.abs(Math.min(...ys) - rect.y) < 0.2, `${rect.roomId}'s box does not fit its polygon`);
    }
  }
});

test('the site is drawn once and every floor looks at it through the same window', () => {
  // A window sized per floor would set the room names at a different size on every level.
  const plan = planFor(PILOT_CAMPUS_ID, SEED);
  assert.ok(plan.site, 'an authored plan carries its site');
  assert.ok(plan.site.outlines.length >= 1 && plan.site.courtyards.length >= 1);
  assert.ok(plan.site.scaleBar.metres > 0 && plan.site.scaleBar.units > 0);
  const widths = new Set(plan.floors.map((f) => f.view.width));
  const heights = new Set(plan.floors.map((f) => f.view.height));
  assert.equal(widths.size, 1, 'every floor uses one window width');
  assert.equal(heights.size, 1, 'every floor uses one window height');
  // And they are not all in the same place, or the window is not following the block.
  assert.ok(new Set(plan.floors.map((f) => `${f.view.x},${f.view.y}`)).size > 1);
});

test('a generated campus carries no site and no window, and still draws', () => {
  const other = CAMPUSES.find((c) => c.id !== PILOT_CAMPUS_ID);
  const plan = planFor(other.id, SEED);
  assert.equal(plan.site, undefined, 'a generated plan has no footprint to show');
  for (const floor of plan.floors) {
    assert.equal(floor.view, undefined, 'a generated floor fills the plan box');
    for (const rect of floor.rooms) assert.equal(rect.points, undefined);
  }
});

test('a campus with no authored plan says where it can be opened instead', () => {
  assert.match(UNAUTHORED_REASON, /No authored site plan/);
  assert.match(UNAUTHORED_REASON, /Portfolio/, 'a refusal with no way forward reads as a fault');
});
