/**
 * estateStore.test.js — a school written to the store and read back is the same school.
 *
 * The API builds every school from its stored plan and devices at start, so a round trip that
 * lost a device, reordered them or changed a setting would change the estate on every restart —
 * and, because readings are drawn in device order, change every reading too.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { CAMPUSES, campusForPlan } from '../src/data/roster.js';
import {
  createEstateStore, deviceRecordsBySchool, deviceRow, planRow, rosterRows, roomRows,
} from '../api/estateStore.js';

const START = Date.UTC(2026, 8, 22, 23, 0, 0);
const opts = { seed: 7, intervalMs: 600_000, startMs: START };

test('a school rebuilt from its stored rows is the school that was stored', () => {
  for (const planId of installedPlans()) {
    const campusId = campusForPlan(planId);
    const original = createPlatform(opts);
    const registry = original.install(campusId, packageFor(planId));

    // Through the store: plan and devices as rows, JSON on the wire, back as records.
    const plan = JSON.parse(JSON.stringify(planRow(campusId, packageFor(planId), 'build', 1)));
    const rows = JSON.parse(JSON.stringify(registry.devices.map((d, i) => deviceRow(d, registry, i, 1))));
    const records = deviceRecordsBySchool(rows).get(campusId);

    const rebuilt = createPlatform(opts);
    const refused = [];
    const again = rebuilt.install(campusId, JSON.parse(plan.package), {
      devices: records, onRefused: (r, why) => refused.push(`${r.roomId}/${r.type}: ${why}`),
    });

    assert.deepEqual(refused, [], 'a stored device was refused on the way back');
    assert.deepEqual(again.devices.map((d) => d.id), registry.devices.map((d) => d.id));
    assert.deepEqual(again.devices, registry.devices, `${campusId}: a device changed in the round trip`);
    assert.deepEqual(again.rooms.map((r) => [r.id, r.instrumented, r.capacity]),
      registry.rooms.map((r) => [r.id, r.instrumented, r.capacity]));
    // Same devices in the same order, so the same readings.
    assert.deepEqual(rebuilt.produce(START), original.produce(START));
    assert.equal(rebuilt.visits(campusId).length, original.visits(campusId).length);
  }
});

test('the rows carry what the store and the agent need', () => {
  const planId = installedPlans()[0];
  const campusId = campusForPlan(planId);
  const registry = createPlatform(opts).install(campusId, packageFor(planId));
  const rooms = roomRows(registry, 5);
  assert.equal(rooms.length, registry.rooms.length);
  assert.ok(rooms.every((r) => r.school_id === campusId && r.label && r.block_id && r.version === 5));
  const roster = rosterRows(CAMPUSES, 5);
  assert.equal(roster.length, CAMPUSES.length);
  assert.ok(roster.every((r) => /^\d{6}$/.test(r.postal_code) && Number.isFinite(r.lat)));
  const removal = deviceRow(registry.devices[0], registry, 0, 6, true);
  assert.equal(removal.deleted, 1);
  assert.equal(deviceRecordsBySchool([]).size, 0);
});

test('a room is written in two inserts, with the rows one write per device would make', async () => {
  const [planId] = installedPlans();
  const campusId = campusForPlan(planId);
  const registry = createPlatform(opts).install(campusId, packageFor(planId));
  const roomId = registry.devices[0].roomId;
  const inserts = [];
  const estate = createEstateStore({ insert: async (table, rows) => { inserts.push({ table, rows }); } });

  await estate.writeRoom(registry, roomId, 9);

  // ONE ROUND TRIP PER TABLE (store-required): the change is applied only once these are written,
  // so each insert is time the reader waits for the device to appear.
  assert.deepEqual(inserts.map((i) => i.table), ['devices', 'rooms']);
  const expected = registry.devices
    .map((d, i) => [d, i])
    .filter(([d]) => d.roomId === roomId)
    .map(([d, i]) => deviceRow(d, registry, i, 9, false));
  assert.deepEqual(inserts[0].rows, expected);
  assert.deepEqual(inserts[1].rows, roomRows(registry, 9).filter((r) => r.room_id === roomId));
});
