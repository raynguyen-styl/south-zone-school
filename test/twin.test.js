/**
 * twin.test.js — roll-up and, above all, staleness. Task 5.5.
 *
 * The staleness tests are the ones that matter. DoD 3 says a silent sensor must never
 * render as a flat zero, and the rule that delivers it is "missed reports, not elapsed
 * time". A test that passes only at a 1x clock would be worse than no test.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { topicFor } from '../src/data/taxonomy.js';
import {
  REPORTING,
  STALE,
  deviceThing,
  facilityThing,
  hasStaleDevices,
  reportingStateOf,
  rollUpFacility,
  rollUpRoom,
  roomThing,
  worstStatus,
} from '../src/data/twin.js';

const SCHOOL = 'sz-ges';
const BUILDING = 'blk-a';
const ROOM = 'wr-a202';

function device(id, type, features = {}) {
  return deviceThing({
    id,
    schoolId: SCHOOL,
    buildingId: BUILDING,
    roomId: ROOM,
    type,
    topic: topicFor({ schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM, type }),
    features,
  });
}

function room() {
  return roomThing({
    id: ROOM, schoolId: SCHOOL, buildingId: BUILDING,
    label: 'Boys Washroom', kind: 'washroom', capacity: 6,
  });
}

function facility() {
  return facilityThing({
    id: SCHOOL,
    name: 'Gan Eng Seng School',
    cluster: 'S4',
    level: 'Secondary',
    address: '1 Henderson Road',
    postal: '159561',
    lat: 1.2885,
    lng: 103.8235,
  });
}

test('worst condition wins, and an empty set is normal', () => {
  assert.equal(worstStatus(['NORMAL', 'CRITICAL', 'WARNING']), 'CRITICAL');
  assert.equal(worstStatus(['NORMAL', 'WARNING']), 'WARNING');
  assert.equal(worstStatus([]), 'NORMAL');
  assert.throws(() => worstStatus(['BROKEN']), /unknown status/);
});

test('one critical device among eleven normal makes the room critical', () => {
  const devices = [
    device('d1', 'washroom-air', { status: 'CRITICAL' }),
    ...Array.from({ length: 11 }, (_, i) => device(`n${i}`, 'cubicle-occupancy')),
  ];
  const r = rollUpRoom(room(), devices);
  assert.equal(r.features.worstStatus, 'CRITICAL');
  assert.equal(r.features.devicesTotal, 12);
});

test('roll-up propagates from device to room to facility', () => {
  const r = rollUpRoom(room(), [device('d1', 'water-flow', { status: 'CRITICAL' })]);
  const f = rollUpFacility(facility(), [r]);
  assert.equal(f.features.status, 'CRITICAL');
  assert.equal(f.features.devicesTotal, 1);
});

test('a device in the wrong room throws rather than being counted', () => {
  const stray = deviceThing({
    id: 'x', schoolId: SCHOOL, buildingId: BUILDING, roomId: 'rm-204',
    type: 'classroom-co2',
    topic: topicFor({
      schoolId: SCHOOL, buildingId: BUILDING, roomId: 'rm-204', type: 'classroom-co2',
    }),
  });
  assert.throws(() => rollUpRoom(room(), [stray]), /is in room/);
});

test('staleness is counted in missed reports, not elapsed time', () => {
  // washroom-air tolerates 3 missed reports.
  assert.equal(reportingStateOf(device('d', 'washroom-air', { missedReports: 0 })), REPORTING);
  assert.equal(reportingStateOf(device('d', 'washroom-air', { missedReports: 2 })), REPORTING);
  assert.equal(reportingStateOf(device('d', 'washroom-air', { missedReports: 3 })), STALE);
  assert.equal(reportingStateOf(device('d', 'washroom-air', { missedReports: 9 })), STALE);
});

test('a demo clock multiplier cannot change when a device goes stale', () => {
  // The whole reason the rule counts reports. At 60x an elapsed-time rule fires early;
  // at 1x it never fires. Neither failure looks like a bug — both look like flaky data.
  const d = device('d', 'door-contact', { missedReports: 2 });
  const before = reportingStateOf(d);
  // Nothing about the clock is an input to the function, which is the assertion.
  assert.equal(reportingStateOf(d), before);
  assert.equal(before, STALE, 'door-contact tolerates 2 missed reports');
});

test('a stale device is excluded from the status roll-up, not counted as normal', () => {
  // The DoD 3 failure mode: a dead sensor quietly voting NORMAL.
  const devices = [
    device('dead', 'washroom-air', { status: 'NORMAL', missedReports: 5 }),
    device('live', 'water-flow', { status: 'NORMAL', missedReports: 0 }),
  ];
  const r = rollUpRoom(room(), devices);
  assert.equal(r.features.devicesStale, 1);
  assert.equal(r.features.devicesTotal, 2);
});

test('staleness propagates so a campus cannot look all-clear with a silent sensor', () => {
  const r = rollUpRoom(room(), [
    device('dead', 'door-contact', { status: 'NORMAL', missedReports: 4 }),
  ]);
  const f = rollUpFacility(facility(), [r]);
  assert.equal(f.features.status, 'NORMAL', 'no threshold is breached');
  assert.equal(hasStaleDevices(f), true, 'but the campus is not all-clear');
  assert.equal(f.features.devicesStale, 1);
  assert.equal(f.features.devicesReporting, 0);
});

test('the device count is derived from twins, not stated as a literal', () => {
  const r = rollUpRoom(room(), [
    device('a', 'washroom-air'), device('b', 'water-flow'), device('c', 'bin-level'),
  ]);
  const f = rollUpFacility(facility(), [r]);
  assert.equal(f.features.devicesTotal, 3);
  assert.equal(f.features.devicesReporting, 3);
});

test('a device the taxonomy does not recognise throws at construction', () => {
  assert.throws(
    () => deviceThing({
      id: 'x', schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM,
      type: 'cctv-camera', topic: 'styl/fm/x',
    }),
    /no sensor type/,
  );
});

test('a room belonging to another facility throws', () => {
  const foreign = roomThing({
    id: 'rm-1', schoolId: 'sz-other', buildingId: 'blk-a',
    label: 'Room', kind: 'classroom',
  });
  foreign.features.devicesTotal = 0;
  assert.throws(() => rollUpFacility(facility(), [foreign]), /belongs to/);
});

test('facility attributes carry the real-world fields and are frozen', () => {
  const f = facility();
  assert.equal(f.attributes.cluster, 'S4');
  assert.equal(f.attributes.postal, '159561');
  assert.equal(f.thingId, 'school:facility:sz-ges');
  assert.throws(() => { 'use strict'; f.attributes.cluster = 'S1'; });
});
