/**
 * analysis.test.js — the Analysis tab's arithmetic, without a browser.
 *
 * Built against a store stub, at an instant outside the timetabled day, so every room is
 * unbooked and every circuit's draw is avoidable by the timetable's own rule — and at an
 * instant inside it, where none is. The figures must follow the scope, count waste only in
 * rooms nobody is booked into, classify rooms by the timetable's own states, and never
 * invent a share of nothing.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { analysisFigures } from '../src/ui/analysisFigures.js';
import { SAVING_HOURS } from '../src/data/timetable.js';
import { STATUS } from '../src/platform/rollup.js';

/** An instant before the doors open: nothing is booked. */
const EARLY = new Date(2026, 8, 25, 5, 0, 0);
/** An instant in the core of the day: every room is booked. */
const MIDDAY = new Date(2026, 8, 25, 10, 0, 0);

/**
 * A store with two schools: a circuit, a counted room and a dispenser at each.
 * @param {object} [options] options
 * @param {number} [options.watts] the first school's circuit draw
 * @returns {object} the store
 */
function stub({ watts = 2000 } = {}) {
  const registry = (campusId) => ({
    campusId,
    blocks: [{ id: 'b', label: 'Block A' }],
    rooms: [
      { id: 'hall', label: 'Hall A1', capacity: 100 },
      { id: 'wc', label: 'Washroom A1' },
    ],
    devices: [
      { id: 'c', topic: `${campusId}/c`, type: 'circuit-energy', ratedW: 4000 },
      { id: 'p', topic: `${campusId}/p`, type: 'people-count' },
      { id: 's', topic: `${campusId}/s`, type: 'consumable-level' },
    ],
  });
  const registries = new Map([['one', registry('one')], ['two', registry('two')]]);
  const held = new Map();
  const put = (campusId, id, type, roomId, values) => held.set(`${campusId}/${id}`, {
    campusId, blockId: 'b', roomId, type, topic: `${campusId}/${id}`, values, at: 1000,
  });
  put('one', 'c', 'circuit-energy', 'hall', { watts });
  put('one', 'p', 'people-count', 'hall', { headcount: 12 });
  put('one', 's', 'consumable-level', 'wc', { level_pct: 8 });
  put('two', 'c', 'circuit-energy', 'hall', { watts: 500 });
  put('two', 'p', 'people-count', 'hall', { headcount: 0 });
  put('two', 's', 'consumable-level', 'wc', { level_pct: 90 });
  return {
    devices: () => held,
    registryOf: (id) => registries.get(id) ?? null,
    stream: () => ({ tick: 3 }),
    statusOf: (topic) => (topic === 'one/s' ? STATUS.WARNING : STATUS.NORMAL),
    workOrders: () => [],
  };
}

test('outside the timetabled day, every circuit draw is avoidable', () => {
  const f = analysisFigures({ store: stub(), schools: ['one', 'two'], at: EARLY });
  assert.equal(f.totals.drawW, 2500);
  assert.equal(f.totals.avoidableW, 2500);
  assert.equal(f.totals.share, 1);
  assert.equal(f.totals.kWh, (2500 / 1000) * SAVING_HOURS);
});

test('inside the timetabled day, nothing is avoidable', () => {
  const f = analysisFigures({ store: stub(), schools: ['one', 'two'], at: MIDDAY });
  assert.equal(f.totals.avoidableW, 0);
  assert.equal(f.totals.share, 0);
  assert.equal(f.totals.kWh, 0);
});

test('a share of nothing is not a share', () => {
  const f = analysisFigures({ store: stub({ watts: 0 }), schools: ['one'], at: EARLY });
  assert.equal(f.totals.share, null);
});

test('the figures follow the scope', () => {
  const f = analysisFigures({ store: stub(), schools: ['two'], at: EARLY });
  assert.equal(f.circuits.length, 1);
  assert.equal(f.totals.drawW, 500);
  assert.deepEqual(f.schools.map((s) => s.campusId), ['two']);
});

test('rooms are classified by the timetable’s own states', () => {
  // Early: nobody is booked, so a counted room is in use without a booking, and an empty one
  // is the expected state and not off its timetable.
  const early = analysisFigures({ store: stub(), schools: ['one', 'two'], at: EARLY });
  assert.equal(early.totals.busier, 1);
  assert.equal(early.totals.emptier, 0);
  assert.equal(early.totals.roomsOff, 1);
  // Midday: every room is booked, so the empty one is booked with nobody in it.
  const midday = analysisFigures({ store: stub(), schools: ['one', 'two'], at: MIDDAY });
  assert.equal(midday.totals.emptier, 1);
  assert.equal(midday.totals.busier, 0);
  const booked = midday.rooms.find((r) => r.campusId === 'one');
  assert.equal(booked.expected, 82, 'the timetabled figure is the room’s capacity at its nominal load');
});

test('a dispenser is due when its own status says so, and schools are counted apart', () => {
  const f = analysisFigures({ store: stub(), schools: ['one', 'two'], at: EARLY });
  assert.equal(f.totals.refills, 1);
  assert.equal(f.totals.bins, 0);
  const [one, two] = f.schools;
  assert.equal(one.refills, 1);
  assert.equal(two.refills, 0);
  assert.equal(one.status[STATUS.WARNING], 1);
  assert.equal(one.status[STATUS.NORMAL], 2);
  assert.equal(one.avoidableW, 2000);
  assert.equal(two.avoidableW, 500);
});
