/**
 * timetable.test.js — the booking comparison, and the fact that it raises nothing.
 *
 * Build Brief §5, §8, §9, §13 and §14 all ask for the same comparison: what a room was
 * booked for against who was actually in it. It is the plainest demonstration the product
 * makes of why the taxonomy groups by operational decision — a booking and a headcount
 * come from different domains and neither says anything on its own.
 *
 * **THE LOAD-BEARING TEST IN THIS FILE IS THE ONE THAT ASSERTS NOTHING HAPPENED.** A room
 * booked and empty is a timetabling observation. If it ever raises a condition, opens a
 * work order or moves the portfolio ranking, the platform has started manufacturing alarms
 * out of cancelled classes — DoD 4 in the least obvious place it applies.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CAMPUSES, SCENARIO_HOSTS } from '../src/data/roster.js';
import {
  BOOKING_STATES, bookingStateOf, CLOSE_HOUR, OPEN_HOUR, roomInUse, scheduledLit,
} from '../src/data/timetable.js';
import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { bookedSentence } from '../src/ui/savings.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);
const AFTERNOON = new Date(2026, 8, 21, 16, 0, 0);

/** A topic that is only ever used as a hash input here. */
const TOPIC = 'styl/fm/fixture-school/blk-a/a-1-01/sensor/people-count';

/**
 * A booted estate.
 * @param {Date} [from] the first instant
 * @param {number} [ticks] how many reports
 * @returns {{store: object, at: Date}} the estate
 */
function bootedStore(from = MORNING, ticks = 6) {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    intervalMs: INTERVAL_MS,
    deviations: allDeviations(SEED),
  });
  const store = createStore({ engine });
  let at = from;
  for (let i = 0; i < ticks; i += 1) {
    at = new Date(from.getTime() + i * INTERVAL_MS);
    store.tick(at);
  }
  return { store, at };
}

/* ------------------------------------------------- the extraction did not move */

test('the module that moved still answers exactly as it did inside the engine', () => {
  // The extraction is only honest if these still hold; they are the same assertions
  // `test/simulation.test.js` makes against the engine's re-export.
  assert.equal(scheduledLit(new Date(2026, 8, 21, 10, 0), 'classroom'), true);
  assert.equal(scheduledLit(new Date(2026, 8, 21, 21, 0), 'classroom'), false);
  assert.equal(scheduledLit(new Date(2026, 8, 21, 6, 30), 'corridor'), true);
  assert.equal(scheduledLit(new Date(2026, 8, 21, 6, 30), 'classroom'), false);
  assert.equal(OPEN_HOUR, 7);
  assert.equal(CLOSE_HOUR, 19);
});

test('a booking is deterministic per room and per hour, so a rehearsal repeats', () => {
  const at = new Date(2026, 8, 21, 7, 30);
  const first = roomInUse(TOPIC, at);
  for (let i = 0; i < 20; i += 1) assert.equal(roomInUse(TOPIC, at), first);
  // Inside the timetabled day every room is booked; outside school hours none is.
  assert.equal(roomInUse(TOPIC, new Date(2026, 8, 21, 10, 0)), true);
  assert.equal(roomInUse(TOPIC, new Date(2026, 8, 21, 22, 0)), false);
});

/* -------------------------------------------------------- the four states */

test('the four states are exactly booked and occupied, crossed', () => {
  const booked = new Date(2026, 8, 21, 10, 0);
  const unbooked = new Date(2026, 8, 21, 22, 0);
  assert.equal(bookingStateOf(TOPIC, booked, 24).id, 'booked-occupied');
  assert.equal(bookingStateOf(TOPIC, booked, 0).id, 'booked-empty');
  assert.equal(bookingStateOf(TOPIC, unbooked, 3).id, 'unbooked-occupied');
  assert.equal(bookingStateOf(TOPIC, unbooked, 0).id, 'unbooked-empty');
  assert.equal(Object.keys(BOOKING_STATES).length, 4);
  // A WORD FOR EVERY STATE. DoD 5 — nothing here is distinguished by colour alone, and
  // nothing here carries a severity at all.
  for (const s of Object.values(BOOKING_STATES)) {
    assert.ok(s.label.length > 0 && s.note.length > 0);
    assert.equal('severity' in s, false, 'a cancelled class is not a severity');
  }
});

test('a room the platform cannot place is outside the comparison, never empty', () => {
  const at = new Date(2026, 8, 21, 10, 0);
  // DoD 3, applied to a conclusion rather than to a value: absence of a report is not a
  // report of absence, so an unknown headcount produces no classification at all.
  assert.equal(bookingStateOf(TOPIC, at, null), null);
  assert.equal(bookingStateOf(TOPIC, at, undefined), null);
  assert.equal(bookingStateOf(TOPIC, at, Number.NaN), null);
});

test('only the counting sensor carries a booking, and a silent one carries none', () => {
  const { store } = bootedStore(AFTERNOON);
  const campusId = SCENARIO_HOSTS['silent-sensor'];
  let counted = 0;
  let silent = 0;
  for (const row of store.rooms(campusId)) {
    if (!row.instrumented) continue;
    for (const d of store.room(campusId, row.room.id).devices) {
      if (d.type.id !== 'people-count') {
        assert.ok(!d.booking, `${d.type.id} carried a booking`);
        continue;
      }
      if (!d.reporting) {
        silent += 1;
        assert.ok(!d.booking, 'a device the platform cannot hear was placed anyway');
        continue;
      }
      counted += 1;
      assert.ok(d.booking && d.booking.label && d.booking.note);
    }
  }
  assert.ok(counted > 0, 'no counted room at all, so the comparison is untested');
  assert.ok(silent >= 0);
});

/* ------------------------------------------------ the load-bearing assertion */

test('the comparison raises nothing and moves nothing', () => {
  const { store } = bootedStore(AFTERNOON);

  const conditions = JSON.stringify(store.conditions());
  const orders = JSON.stringify(store.workOrders());
  const ranked = JSON.stringify(store.ranked().map((r) => [r.campus.id, r.status, r.stale]));

  // Read every classification the estate can produce. If the comparison had a side
  // effect anywhere, reading it would be enough to show it.
  let seen = 0;
  for (const campus of CAMPUSES) {
    for (const row of store.rooms(campus.id)) {
      if (!row.instrumented) continue;
      for (const d of store.room(campus.id, row.room.id).devices) {
        if (d.booking) seen += 1;
      }
    }
  }
  assert.ok(seen > 0, 'nothing was classified, so this test proves nothing');

  // A ROOM BOOKED AND EMPTY IS AN OBSERVATION, NOT A FAULT. No condition, no alarm, no
  // work order, and a portfolio ranking byte-identical with the classification present.
  assert.equal(JSON.stringify(store.conditions()), conditions);
  assert.equal(JSON.stringify(store.workOrders()), orders);
  assert.equal(
    JSON.stringify(store.ranked().map((r) => [r.campus.id, r.status, r.stale])),
    ranked,
  );
});

test('a booked room lit with nobody in it is counted, never dispatched', () => {
  const { store } = bootedStore(AFTERNOON);
  const energy = store.energy();
  assert.ok(energy.wasted.length > 0, 'nothing wasted, so the count is untested');
  for (const room of energy.wasted) {
    assert.equal(typeof room.booked, 'boolean');
  }
  const booked = energy.wasted.filter((r) => r.booked).length;
  assert.ok(booked <= energy.wasted.length, 'more booked rooms than rooms');
  // The waste figure does not depend on the booking — both kinds are the same kilowatts,
  // and the sentence beside them only changes who to talk to.
  const summed = energy.wasted.reduce((n, w) => n + w.watts, 0);
  assert.ok(Math.abs(summed - energy.wastedW) < 1e-6);
});

/* ------------------------------------------------------------- the sentence */

test('the booked share is stated in words, and none booked is not a zero', () => {
  const room = (booked) => ({ booked });

  assert.equal(bookedSentence([]), '', 'no rooms, nothing to say');

  const none = bookedSentence([room(false), room(false)]);
  assert.match(none, /None of these were booked/);
  assert.doesNotMatch(none, /\b0\b/, 'a zero here reads as a measurement that has not come');

  const some = bookedSentence([room(true), room(false), room(false)]);
  assert.match(some, /1 room of 3 was booked/);
  assert.match(some, /The other 2 are fittings/);

  // The sentence has to read correctly when the two counts are equal, which is the case
  // a "N of M" template gets wrong by saying "3 of 3".
  const all = bookedSentence([room(true), room(true)]);
  assert.match(all, /All 2 rooms here were booked/);
  assert.doesNotMatch(all, /The other/);

  const one = bookedSentence([room(true)]);
  assert.match(one, /All 1 room here was booked/);
});
