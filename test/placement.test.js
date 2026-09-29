/**
 * placement.test.js — every device in every instrumented room gets its own point, inside
 * the room, at the place its type is fitted.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { authoredPlans, packageFor } from '../src/data/packages/index.js';
import { stagedPackage, stagedSchool } from '../qa/lib/stagedFloorPlan.mjs';
import { campusForPlan } from '../src/data/roster.js';
import { SENSOR_TYPES } from '../src/data/taxonomy.js';
import { buildRegistry } from '../src/platform/registry.js';
import { inside } from '../src/platform/plan/cutters.js';
import { dist, furnish } from '../src/platform/plan/furniture.js';
import { PLACEMENT, placeDevices } from '../src/platform/plan/devicePlacement.js';

/** Every instrumented room in every package, with its devices and its corridor. */
function everyInstrumentedRoom() {
  const out = [];
  // The packages in the build, and the floor plan file the presenter uploads — derived here so
  // every room kind in it is placed, as a dragged device would be.
  const packages = [
    ...authoredPlans().map((planId) => ({ campusId: campusForPlan(planId), pkg: packageFor(planId) })),
    { campusId: stagedSchool(), pkg: stagedPackage() },
  ];
  for (const { campusId, pkg } of packages) {
    const registry = buildRegistry({ campusId, pkg, seed: 7 });
    for (const room of registry.rooms) {
      const devices = registry.devices.filter((d) => d.roomId === room.id);
      if (devices.length === 0) continue;
      const corridor = registry.rooms.find((r) => r.blockId === room.blockId && r.level === room.level
        && r.kind === 'corridor' && r.id !== room.id) ?? null;
      out.push({ room, devices, corridor });
    }
  }
  return out;
}

test('every sensor type has a placement rule and every rule names a type', () => {
  const ids = new Set(SENSOR_TYPES.map((t) => t.id));
  for (const id of ids) assert.ok(PLACEMENT[id], `${id} has no placement`);
  for (const id of Object.keys(PLACEMENT)) assert.ok(ids.has(id), `${id} is not a type`);
});

test('every device gets a point inside its room, and no two devices share one', () => {
  const rooms = everyInstrumentedRoom();
  assert.ok(rooms.length > 50, `only ${rooms.length} instrumented rooms`);
  for (const { room, devices, corridor } of rooms) {
    const f = furnish(room, { corridor });
    const points = placeDevices(devices, f);
    assert.equal(points.size, devices.length, `${room.id}: a device was not placed`);
    const placed = [...points.values()];
    for (const p of placed) {
      assert.ok(inside(p, room.polygon), `${room.id}: a device is outside the room`);
    }
    for (let i = 0; i < placed.length; i += 1) {
      for (let j = i + 1; j < placed.length; j += 1) {
        assert.ok(
          dist(placed[i], placed[j]) >= 0.5,
          `${room.id}: two devices are ${dist(placed[i], placed[j]).toFixed(2)} m apart`,
        );
      }
    }
  }
});

test('a door contact lands on the door and a cubicle sensor on a cubicle', () => {
  let doors = 0;
  let cubicles = 0;
  for (const { room, devices, corridor } of everyInstrumentedRoom()) {
    const f = furnish(room, { corridor });
    const points = placeDevices(devices, f);
    for (const device of devices) {
      if (device.type === 'door-contact') {
        assert.ok(dist(points.get(device.id), f.anchors.door) < 1e-6, `${room.id}: the door contact is not on the door`);
        doors += 1;
      }
      if (device.type === 'cubicle-occupancy' && f.anchors.cubicles.length > 0) {
        assert.ok(
          f.anchors.cubicles.some((c) => dist(points.get(device.id), c) < 1e-6),
          `${room.id}: the cubicle sensor is not on a cubicle`,
        );
        cubicles += 1;
      }
    }
  }
  assert.ok(doors > 0, 'no door contact was placed anywhere');
  assert.ok(cubicles > 0, 'no cubicle sensor was placed anywhere');
});

test('placement is deterministic', () => {
  const sample = everyInstrumentedRoom().slice(0, 40);
  for (const { room, devices, corridor } of sample) {
    const f = furnish(room, { corridor });
    const a = JSON.stringify([...placeDevices(devices, f)]);
    const b = JSON.stringify([...placeDevices(devices, f)]);
    assert.equal(a, b, `${room.id} placed differently on a second call`);
  }
});
