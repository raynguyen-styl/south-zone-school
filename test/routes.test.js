/**
 * routes.test.js — a round's stops carry their own jobs, and a job's parts sum like a round's.
 *
 * The Operations view opens a stop to list the jobs behind it, so the grouping has to put
 * each job under exactly one stop of exactly its own trade, and the per-job parts line has to
 * be the round's manifest rule applied to one job rather than a second rule.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { manifestOf, routesFor } from '../src/platform/ledgers/routes.js';

/** Two schools, a short way apart. Identifiers are synthetic; nothing here is the roster. */
const SCHOOLS = {
  a: { name: 'School A', lat: 1.28, lng: 103.82 },
  b: { name: 'School B', lat: 1.29, lng: 103.83 },
};

const job = (id, campusId, trade, extra = {}) => ({
  id, campusId, trade, status: 'open', roomId: `room-${id}`, dueAt: 100, parts: [], ...extra,
});

const JOBS = [
  job('e1', 'a', 'electrical', { dueAt: 300 }),
  job('e2', 'a', 'electrical', { dueAt: 200 }),
  job('p1', 'a', 'plumbing', { parts: [{ part: 'washer', quantity: 2 }] }),
  job('e3', 'b', 'electrical'),
  job('x1', 'b', 'electrical', { status: 'closed' }),
];

const rounds = () => routesFor({
  workOrders: JOBS,
  isOpen: (w) => w.status !== 'closed',
  schoolOf: (id) => SCHOOLS[id],
});

test('each stop holds only its own trade and school, and no closed job', () => {
  for (const route of rounds()) {
    for (const stop of route.stops) {
      for (const w of stop.jobs) {
        assert.equal(w.trade, route.trade);
        assert.equal(w.campusId, stop.campusId);
        assert.notEqual(w.status, 'closed');
      }
    }
  }
  const electrical = rounds().find((r) => r.trade === 'electrical');
  const atA = electrical.stops.find((s) => s.campusId === 'a');
  assert.deepEqual(atA.jobs.map((w) => w.id).sort(), ['e1', 'e2']);
});

test('one job’s parts are summed by the same rule as a round’s', () => {
  assert.deepEqual(manifestOf([JOBS[2]]), [{ part: 'washer', quantity: 2 }]);
  assert.deepEqual(manifestOf([JOBS[0]]), []);
  assert.deepEqual(
    manifestOf([{ parts: ['fuse', 'fuse', { label: 'lamp' }] }]),
    [{ part: 'fuse', quantity: 2 }, { part: 'lamp', quantity: 1 }],
  );
});
