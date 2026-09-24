/**
 * tally.test.js — the list behind each figure in the band holds exactly what the figure
 * counts, and each item goes to its room.
 *
 * Built against a store stub with the store's own partition, so a list and its figure are
 * proved to agree rather than assumed to.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { TALLY, tallyLists } from '../src/ui/tallyLists.js';
import { STATUS } from '../src/platform/rollup.js';
import { campusById } from '../src/data/roster.js';
import { WORK_ORDER_STATUS } from '../src/platform/ledgers/workOrders.js';

const SCHOOL = 'gan-eng-seng-school';

/** A store with two rooms, four live alarms and three open jobs, one of them late. */
function stub() {
  const registry = {
    campusId: SCHOOL,
    rooms: [
      { id: 'r1', label: 'Washroom 2-01', blockId: 'b1', level: 2 },
      { id: 'r2', label: 'Plant 1-01', blockId: 'b2', level: 1 },
    ],
  };
  const alarm = (id, severity, stale, raisedAt) => ({
    id, severity, stale, raisedAt, campusId: SCHOOL, roomId: 'r1', deviceId: `d-${id}`, summary: `${id} summary`, kind: 'k',
  });
  return {
    registryOf: (id) => (id === SCHOOL ? registry : null),
    liveAlarms: () => [
      alarm('a1', STATUS.CRITICAL, false, 10),
      alarm('a2', STATUS.CRITICAL, false, 20),
      alarm('a3', STATUS.WARNING, false, 5),
      alarm('a4', STATUS.CRITICAL, true, 1),
    ],
    workOrders: () => [
      {
        id: 'w1', status: WORK_ORDER_STATUS.OPEN, campusId: SCHOOL, roomId: 'r2', trade: 'plumbing', summary: '', dueAt: 50,
      },
      {
        id: 'w2', status: WORK_ORDER_STATUS.OPEN, campusId: SCHOOL, roomId: 'r1', trade: 'cleaning', summary: 'Mop', dueAt: 500,
      },
      {
        id: 'w3', status: WORK_ORDER_STATUS.CLOSED, campusId: SCHOOL, roomId: 'r1', trade: 'cleaning', summary: 'Done', dueAt: 1,
      },
    ],
  };
}

test('every cell has a list, and the band declares its cells once', () => {
  const lists = tallyLists({ store: stub(), now: 100, go: () => {} });
  assert.deepEqual(Object.keys(lists).sort(), TALLY.map((c) => c.kind).sort());
});

test('a stale alarm is listed only as not reporting, newest alarms first', () => {
  const lists = tallyLists({ store: stub(), now: 100, go: () => {} });
  assert.deepEqual(lists.alarm.map((i) => i.id), ['a2', 'a1']);
  assert.deepEqual(lists.stale.map((i) => i.id), ['a4']);
  assert.deepEqual(lists.warning.map((i) => i.id), ['a3']);
});

test('open work is listed by due time, and overdue is the late part of it', () => {
  const lists = tallyLists({ store: stub(), now: 100, go: () => {} });
  assert.deepEqual(lists.work.map((i) => i.id), ['w1', 'w2']);
  assert.deepEqual(lists.overdue.map((i) => i.id), ['w1']);
});

test('an item names its place in words and opens its room, resolving block and level', () => {
  const calls = [];
  const lists = tallyLists({ store: stub(), now: 100, go: (patch) => calls.push(patch) });
  const [first] = lists.alarm;
  assert.equal(first.where, `${campusById(SCHOOL).name} · Washroom 2-01`);
  first.onOpen();
  assert.equal(calls.length, 1);
  assert.deepEqual(
    {
      school: calls[0].school, block: calls[0].block, level: calls[0].level, room: calls[0].room, device: calls[0].device,
    },
    {
      school: SCHOOL, block: 'b1', level: '2', room: 'r1', device: 'd-a2',
    },
  );
  // A job with no summary is named by its trade rather than left blank.
  assert.match(lists.work[0].title, /job$/);
});
