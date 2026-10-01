/**
 * devices.test.js — adding, editing and removing a device in a school that is online.
 *
 * Against the real platform with the installed schools online, because what matters is not
 * that a function returns a new list but that the rule engine, the held state, the roll-up and
 * the alarm ledger all follow — and that the platform refuses, in words, everything the topic
 * contract and the data layer say it must.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { stagedPackage, stagedSchool } from '../qa/lib/stagedFloorPlan.mjs';
import { campusForPlan } from '../src/data/roster.js';
import { DEVICE_LABEL_MAX } from '../src/data/registry.js';
import { STATUS } from '../src/platform/rollup.js';
import { ALARM_STATUS } from '../src/platform/ledgers/alarms.js';
import { WORK_ORDER_STATUS } from '../src/platform/ledgers/workOrders.js';
import { sensorTypeById } from '../src/data/taxonomy.js';

const START = Date.UTC(2026, 8, 22, 23, 0, 0);
const INTERVAL = 600_000;

/** @returns {object} a platform with the installed schools online */
function boot() {
  const p = createPlatform({ seed: 7, intervalMs: INTERVAL, startMs: START });
  for (const planId of installedPlans()) p.install(campusForPlan(planId), packageFor(planId));
  return p;
}

const SCHOOL = campusForPlan(installedPlans()[0]);
/** @param {object} p the platform @param {string} name the command @param {object} args its arguments @returns {object} the verdict */
const run = (p, name, args, at = START) => p.apply({
  name, args: { campusId: SCHOOL, ...args }, actor: 'Duty Engineer', at,
});

/** @param {object} p the platform @returns {object} a room with no device */
const bareRoom = (p) => p.registryOf(SCHOOL).rooms.find((r) => !r.instrumented && r.kind !== 'corridor');

test('a device added to a bare room reports nothing until it reports', () => {
  const p = boot();
  const room = bareRoom(p);
  const before = p.registryOf(SCHOOL).devices.length;
  const verdict = run(p, 'addDevice', { roomId: room.id, type: 'temp-humidity', label: '  North   wall ' });
  assert.equal(verdict.ok, true, verdict.sentence);
  assert.equal(verdict.device.label, 'North wall', 'the label is tidied');
  const registry = p.registryOf(SCHOOL);
  assert.equal(registry.devices.length, before + 1);
  assert.equal(registry.rooms.find((r) => r.id === room.id).instrumented, true);
  assert.equal(verdict.registry, registry, 'the verdict carries the structure now held');
  // NO REPORT YET, never a zero.
  assert.equal(p.statusOfTopic(verdict.device.topic), STATUS.NO_DATA);
  p.tick(START + INTERVAL);
  assert.notEqual(p.devices().get(verdict.device.topic).last, null, 'it reported on the next interval');
  assert.equal(p.rollUp(SCHOOL).rooms.get(room.id).devices, 1);
});

test('one device per type per room: the topic contract, refused in words', () => {
  const p = boot();
  const existing = p.registryOf(SCHOOL).devices[0];
  const before = p.registryOf(SCHOOL);
  const verdict = run(p, 'addDevice', { roomId: existing.roomId, type: existing.type });
  assert.equal(verdict.ok, false);
  assert.match(verdict.sentence, /already has a/);
  assert.equal(p.registryOf(SCHOOL), before, 'nothing changed');
});

test('a room, a type and a school the platform does not know are each refused', () => {
  const p = boot();
  const room = bareRoom(p);
  assert.match(run(p, 'addDevice', { roomId: 'no-such-room', type: 'temp-humidity' }).sentence, /not in this school/);
  assert.match(run(p, 'addDevice', { roomId: room.id, type: 'thermal-camera' }).sentence, /not a sensor type/);
  const catalogue = stagedSchool();
  const refused = p.apply({
    name: 'addDevice', args: { campusId: catalogue, roomId: 'x', type: 'temp-humidity' }, actor: 'x', at: START,
  });
  assert.equal(refused.ok, false);
  assert.match(refused.sentence, /not onboarded/);
  assert.equal(p.registryOf(catalogue), null, 'the school under contract still carries nothing');
});

test('a label and a setting are checked against the data layer', () => {
  const p = boot();
  const room = bareRoom(p);
  assert.match(run(p, 'addDevice', {
    roomId: room.id, type: 'temp-humidity', label: 'x'.repeat(DEVICE_LABEL_MAX + 1),
  }).sentence, /at most/);
  assert.match(run(p, 'addDevice', { roomId: room.id, type: 'temp-humidity', label: 'bad\u0007' }).sentence, /control characters/);
  assert.match(run(p, 'addDevice', {
    roomId: room.id, type: 'circuit-energy', settings: { ratedW: 5 },
  }).sentence, /between/);
  assert.match(run(p, 'addDevice', {
    roomId: room.id, type: 'circuit-energy', settings: { ratedW: 2400.5 },
  }).sentence, /whole number/);
  assert.match(run(p, 'addDevice', {
    roomId: room.id, type: 'temp-humidity', settings: { ratedW: 2400 },
  }).sentence, /no setting called/);
});

test('editing a circuit keeps its identity and its history, and its rating moves its limit', () => {
  const p = boot();
  const circuit = p.registryOf(SCHOOL).devices.find((d) => d.type === 'circuit-energy');
  p.tick(START + INTERVAL);
  const history = p.devices().get(circuit.topic).history.length;
  const verdict = run(p, 'editDevice', { deviceId: circuit.id, label: 'DB-3 way 12', settings: { ratedW: 6000 } });
  assert.equal(verdict.ok, true, verdict.sentence);
  assert.equal(verdict.device.id, circuit.id);
  assert.equal(verdict.device.topic, circuit.topic);
  assert.equal(verdict.device.ratedW, 6000);
  assert.equal(verdict.device.type, circuit.type, 'the type is not editable');
  const held = p.devices().get(circuit.topic);
  assert.equal(held.history.length, history, 'the history is kept');
  assert.equal(held.device.ratedW, 6000, 'the rule engine reads the new rating');
});

test('a room’s capacity is the room’s, and every device in it carries the new figure', () => {
  const p = boot();
  const counter = p.registryOf(SCHOOL).devices.find((d) => d.type === 'people-count');
  const verdict = run(p, 'editDevice', { deviceId: counter.id, settings: { capacity: 77 } });
  assert.equal(verdict.ok, true, verdict.sentence);
  const registry = p.registryOf(SCHOOL);
  assert.equal(registry.rooms.find((r) => r.id === counter.roomId).capacity, 77);
  for (const d of registry.devices.filter((x) => x.roomId === counter.roomId)) assert.equal(d.capacity, 77);
});

test('a removed device’s alarm clears through the rule engine, and its work order does not move', () => {
  const p = boot();
  const device = p.registryOf(SCHOOL).devices.find((d) => d.type === 'washroom-air');
  // It reports once first: a device that has never reported reads "no report yet" and misses
  // nothing, so only one that STOPPED reporting goes stale.
  p.tick(START);
  run(p, 'silenceDevice', { topic: device.topic });
  const reports = sensorTypeById(device.type).staleAfterMissed + 1;
  let at = START;
  for (let i = 0; i < reports; i += 1) {
    at += INTERVAL;
    p.tick(at);
  }
  const alarm = p.alarms.all().find((a) => a.topic === device.topic && a.status !== ALARM_STATUS.CLEARED);
  assert.ok(alarm, 'the silent device raised its no-report alarm');
  const job = run(p, 'raiseWorkOrder', {
    roomId: device.roomId, trade: 'general', priority: 'same-day', raisedFrom: alarm.id, summary: 'check the sensor',
  }, at).workOrder;

  const removed = run(p, 'removeDevice', { deviceId: device.id }, at);
  assert.equal(removed.ok, true, removed.sentence);
  assert.equal(p.devices().has(device.topic), false, 'its held state is gone');
  assert.notEqual(p.alarms.byId(alarm.id).status, ALARM_STATUS.CLEARED, 'the command itself clears nothing');
  p.tick(at + INTERVAL);
  assert.equal(p.alarms.byId(alarm.id).status, ALARM_STATUS.CLEARED, 'the next report cleared it');
  assert.equal(p.workOrders.byId(job.id).status, WORK_ORDER_STATUS.OPEN, 'a work order is not an alarm');
});

test('both hosts refuse the same change with the same sentence', () => {
  const browser = boot();
  const api = boot();
  const existing = browser.registryOf(SCHOOL).devices[0];
  const a = run(browser, 'addDevice', { roomId: existing.roomId, type: existing.type });
  const b = run(api, 'addDevice', { roomId: existing.roomId, type: existing.type });
  assert.deepEqual(a, b);
});
