/**
 * furniture.test.js — every room of every package furnishes, deterministically, inside its
 * own walls.
 *
 * A desk in the corridor looks like a plan at a hundredth scale, which is why containment is
 * asserted for every corner of every item in every room the build carries rather than for a
 * hand-picked classroom.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { authoredPlans, packageFor } from '../src/data/packages/index.js';
import { stagedPackage } from '../qa/lib/stagedFloorPlan.mjs';
import { roomKind, ROOM_KINDS } from '../src/data/registry.js';
import { buildSite } from '../src/platform/plan/site.js';
import { edgeDistance, inside } from '../src/platform/plan/cutters.js';
import { furnish } from '../src/platform/plan/furniture.js';

/** Every room in every authored package, with the corridor on its level beside it. */
function everyRoom() {
  const out = [];
  // The packages in the build, and the floor plan file the presenter uploads.
  for (const pkg of [...authoredPlans().map(packageFor), stagedPackage()]) {
    const site = buildSite(pkg, { roomKind });
    for (const room of site.rooms) {
      const corridor = site.rooms.find((r) => r.blockId === room.blockId && r.level === room.level
        && r.kind === 'corridor' && r.id !== room.id) ?? null;
      out.push({ planId: pkg.id, room, corridor });
    }
  }
  return out;
}

/** Every point an item is drawn through. */
function pointsOf(item) {
  if (item.shape === 'circle') {
    return [item.c];
  }
  return item.points;
}

test('every room of every package furnishes without throwing', () => {
  const rooms = everyRoom();
  assert.ok(rooms.length > 200, `only ${rooms.length} rooms across the packages`);
  for (const { room, corridor } of rooms) {
    const f = furnish(room, { corridor });
    assert.ok(Array.isArray(f.items), `${room.id} produced no item list`);
    assert.ok(f.anchors.door, `${room.id} has no door anchor`);
    assert.ok(f.anchors.centre, `${room.id} has no centre anchor`);
  }
});

test('every drawn item lies inside its room and clear of the walls', () => {
  for (const { room, corridor } of everyRoom()) {
    const f = furnish(room, { corridor });
    for (const item of f.items) {
      // Lines are decoration drawn on things already placed: the door leaf sits ON the wall.
      if (item.shape === 'line') continue;
      for (const p of pointsOf(item)) {
        assert.ok(inside(p, room.polygon), `${room.id}: a ${item.kind} corner is outside the room`);
        const clear = item.shape === 'circle' ? item.r : 0.1;
        assert.ok(
          edgeDistance(p, room.polygon) >= clear - 1e-6,
          `${room.id}: a ${item.kind} sits through the wall`,
        );
        if (room.hole) {
          assert.ok(!inside(p, room.hole), `${room.id}: a ${item.kind} is in the courtyard`);
        }
      }
    }
  }
});

test('the same room furnishes identically every time', () => {
  for (const { room, corridor } of everyRoom().slice(0, 60)) {
    const a = JSON.stringify(furnish(room, { corridor }));
    const b = JSON.stringify(furnish(room, { corridor }));
    assert.equal(a, b, `${room.id} furnished differently on a second call`);
  }
});

test('the door faces the corridor', () => {
  let checked = 0;
  for (const { room, corridor } of everyRoom()) {
    if (!corridor || room.kind === 'corridor') continue;
    const f = furnish(room, { corridor });
    // The door edge's midpoint is nearer the corridor than the room's own centre is.
    const centre = f.anchors.centre;
    assert.ok(
      edgeDistance(f.door.mid, corridor.polygon) <= edgeDistance(centre, corridor.polygon) + 1e-6,
      `${room.id}: the door is on a wall that does not face the corridor`,
    );
    checked += 1;
  }
  assert.ok(checked > 100, `only ${checked} rooms had a corridor to face`);
});

test('every kind draws its own furniture, and no two kinds draw the same set', () => {
  const byKind = new Map();
  for (const { room, corridor } of everyRoom()) {
    if (byKind.has(room.kind)) continue;
    const kinds = [...new Set(furnish(room, { corridor }).items.map((i) => i.kind))].sort();
    byKind.set(room.kind, kinds.join(','));
  }
  // Every kind the registry declares was seen in some package.
  for (const k of ROOM_KINDS) {
    assert.ok(byKind.has(k.kind), `no package carries a ${k.kind}, so its furniture was never drawn`);
  }
  const seen = new Set();
  for (const [kind, set] of byKind) {
    if (kind === 'corridor') continue; // circulation is deliberately unfurnished
    assert.ok(!seen.has(set), `${kind} draws the same furniture as another kind: ${set}`);
    seen.add(set);
  }
});

test('washrooms have cubicles and basins, plant rooms have plant and a switchboard', () => {
  // Generated geometry on real footprints: a wedge-shaped washroom at the tip of a ring block
  // may fit a row of cubicles and no basin, or the reverse. Every washroom fits at least one of
  // the two, and the great majority fit both.
  const washrooms = everyRoom().filter((r) => r.room.kind === 'washroom');
  let both = 0;
  for (const { room, corridor } of washrooms) {
    const f = furnish(room, { corridor });
    assert.ok(
      f.anchors.cubicles.length + f.anchors.basins.length >= 1,
      `${room.id}: a washroom with neither cubicle nor basin`,
    );
    if (f.anchors.cubicles.length >= 1 && f.anchors.basins.length >= 1) both += 1;
  }
  assert.ok(
    both >= washrooms.length * 0.8,
    `only ${both} of ${washrooms.length} washrooms fit both cubicles and basins`,
  );

  const plants = everyRoom().filter((r) => r.room.kind === 'plant-room');
  for (const { room, corridor } of plants) {
    const g = furnish(room, { corridor });
    assert.ok(g.anchors.plant.length >= 1, `${room.id}: a plant room with no plant`);
    assert.ok(g.anchors.switchboard, `${room.id}: a plant room with no switchboard`);
  }
});
