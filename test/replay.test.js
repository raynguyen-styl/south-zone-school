/**
 * replay.test.js — scrubbing moves readings, and moves nothing it cannot move honestly.
 *
 * Build Brief §13 lists Replay as one of the six elements of the school twin, and §15
 * predicts an estates director will ask for it live. The interesting tests here are not
 * that the slider works; they are the ones that pin down what it deliberately does NOT
 * do — the alert band, the work orders, and any reading it does not actually hold.
 *
 * `qa/smoke.mjs` checks the control renders. This checks the thing underneath it.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PILOT_CAMPUS_ID, SCENARIO_HOSTS } from '../src/data/roster.js';
import { createEngine, WINDOW } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { createAlertBand } from '../src/ui/alertBand.js';
import { createReplay, whereText } from '../src/ui/replay.js';
import { byClass, installDom, textOf } from './dom.js';

const SEED = 7;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);
const INTERVAL_MS = 600_000;

/** The campus whose sensor is scripted to fall silent. */
const SILENT_HOST = SCENARIO_HOSTS['silent-sensor'];

/**
 * A booted store.
 * @param {number} ticks how many reports to run
 * @returns {object} the store
 */
function bootedStore(ticks) {
  const engine = createEngine({
    campusIds: [PILOT_CAMPUS_ID, SILENT_HOST],
    seed: SEED,
    deviations: allDeviations(SEED),
    intervalMs: INTERVAL_MS,
  });
  const store = createStore({ engine });
  for (let i = 0; i < ticks; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * INTERVAL_MS));
  }
  return store;
}

/**
 * Every device value at a campus, as one comparable string.
 * @param {object} store the store
 * @param {string} campusId the campus
 * @param {number} offset reports back
 * @returns {string} the values
 */
function valuesAt(store, campusId, offset) {
  const out = [];
  for (const row of store.rooms(campusId, offset)) {
    if (!row.instrumented) continue;
    const room = store.room(campusId, row.room.id, offset);
    for (const d of room.devices) out.push(`${d.topic}=${d.reporting ? d.value : 'none'}`);
  }
  return out.join('|');
}

test('the retained depth is the tick window, and never more', () => {
  const store = bootedStore(WINDOW + 8);
  // The store keeps a matching window of instants, so the control can never offer a
  // position the readings cannot answer.
  assert.equal(store.retained(PILOT_CAMPUS_ID), WINDOW);
  assert.ok(store.tickAt(WINDOW - 1) !== null);
  assert.equal(store.tickAt(WINDOW), null, 'beyond the window there is no instant to name');
});

test('an instant is named for every position the control can reach', () => {
  const store = bootedStore(6);
  assert.equal(store.retained(PILOT_CAMPUS_ID), 6);
  // Positions are reports, evenly spaced, counted rather than timed.
  assert.equal(store.tickAt(0) - store.tickAt(5), 5 * INTERVAL_MS);
});

test('scrubbing moves the readings', () => {
  const store = bootedStore(8);
  const live = valuesAt(store, PILOT_CAMPUS_ID, 0);
  assert.notEqual(live, valuesAt(store, PILOT_CAMPUS_ID, 3), 'an earlier report differs');
  // And offset 0 is identical to the unscrubbed call, so nothing about the live screen
  // changed when the control arrived.
  assert.equal(live, valuesAt(store, PILOT_CAMPUS_ID, 0));
});

test('a silent sensor stays silent at every position, and never becomes a zero', () => {
  const store = bootedStore(12);
  for (let offset = 0; offset < 6; offset += 1) {
    let quiet = 0;
    for (const row of store.rooms(SILENT_HOST, offset)) {
      if (!row.instrumented) continue;
      for (const d of store.room(SILENT_HOST, row.room.id, offset).devices) {
        if (d.reporting) continue;
        quiet += 1;
        // DoD 3. There must be no key a template could print as a nominal reading.
        assert.equal(d.value, undefined);
        assert.equal(d.unit, undefined);
      }
    }
    assert.ok(quiet > 0, `the silenced device is still silent ${offset} reports back`);
  }
});

test('the room panel marks its conditions as live while the readings are not', () => {
  const store = bootedStore(8);
  const row = store.rooms(PILOT_CAMPUS_ID, 0).find((r) => r.instrumented);
  assert.equal(store.room(PILOT_CAMPUS_ID, row.room.id, 0).conditionsAreLive, false);
  // The flag is the whole honesty of the panel: the conditions listed under a replayed
  // reading are the conditions NOW, and the panel says so rather than reconstructing.
  assert.equal(store.room(PILOT_CAMPUS_ID, row.room.id, 3).conditionsAreLive, true);
});

test('the control says so when there is not enough history to scrub', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const replay = createReplay(mount, { onScrub: () => {} });
    const range = () => byClass(mount, 'replay__range')[0];

    replay.update({ offset: 0, depth: 0, at: null });
    assert.match(textOf(mount), /not reported/i, 'no reports and one report differ');
    assert.equal(range().disabled, true);

    replay.update({ offset: 0, depth: 1, at: MORNING.getTime() });
    assert.match(textOf(mount), /not enough history/i);
    assert.equal(range().disabled, true);

    replay.update({ offset: 0, depth: 6, at: MORNING.getTime() });
    assert.equal(range().disabled, false);
    // Said where somebody would otherwise assume a database query. Rule 1.
    assert.match(textOf(mount), /ClickHouse/);
    assert.match(textOf(mount), /no network request/i);
  } finally {
    dom.restore();
  }
});

/**
 * The readout's width, which is the geometry of the control and not its wording.
 *
 * **THE BUG THIS PINS WAS VISIBLE TO A PRESENTER AND INVISIBLE TO EVERY TEST.** Leaving
 * live swaps `LIVE · 06:50` for `REPLAY · 06:40 · 1 report back` — twenty characters wider.
 * The track is the flexible item in that row, so the track gave up the difference and the
 * thumb moved sideways under the hand holding it. Nothing about the values was wrong, so
 * nothing failed.
 *
 * The fix reserves the widest readout in a hidden twin built by this same function, which
 * is why the function is exported. These cases pin the two properties the reservation
 * depends on: the formatter is pure, and the widest string is the deepest offset.
 */
test('the readout is a pure function of the position, so a ruler can be built from it', () => {
  assert.equal(whereText(0, '06:50'), 'LIVE · 06:50');
  assert.equal(whereText(0, ''), 'LIVE', 'no instant yet, and no orphan separator');
  assert.equal(whereText(1, '06:40'), 'REPLAY · 06:40 · 1 report back');
  assert.equal(whereText(3, '06:20'), 'REPLAY · 06:20 · 3 reports back');
  assert.equal(whereText(1, ''), 'REPLAY · 1 report back');

  // Pure: same arguments, same answer, no clock read and no state kept. This is what lets
  // the control ask "how wide can I get?" without constructing a date — `main.js` is the
  // only module that reads a clock, and a width shim is not a reason to break that.
  assert.equal(whereText(3, '06:20'), whereText(3, '06:20'));
});

test('the deepest offset in the window is the widest the readout can ever be', () => {
  // Every hh:mm is the same width in a tabular row, so width is decided by the count alone
  // — and the count is longest at the far end of the window.
  const deepest = whereText(WINDOW - 1, '00:00');
  for (let offset = 0; offset < WINDOW; offset += 1) {
    assert.ok(
      whereText(offset, '12:34').length <= deepest.length,
      `offset ${offset} is wider than the reservation`,
    );
  }
});

test('the reservation is sized from the window ceiling, not from the depth so far', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const replay = createReplay(mount, { onScrub: () => {} });
    const ruler = () => byClass(mount, 'replay__where-reserve')[0];

    // Six reports in, the same ceiling as when the window is full. A ruler sized from the
    // depth would read `5 reports back` here and `23 reports back` later, and the track
    // would surrender a character on the tick that crossed nine.
    replay.update({
      offset: 0, depth: 6, capacity: WINDOW, at: MORNING.getTime(),
    });
    const early = ruler().textContent;

    replay.update({
      offset: 4, depth: WINDOW, capacity: WINDOW, at: MORNING.getTime() - 4 * INTERVAL_MS,
    });
    assert.equal(ruler().textContent, early, 'the ruler moved as the window filled');
    assert.match(early, new RegExp(`${WINDOW - 1} reports back`));

    // A ruler is not a reading. A screen reader announcing it would report the stand-in
    // instant as though it were the one on screen.
    assert.equal(ruler().getAttribute('aria-hidden'), 'true');

    // And the readout itself still holds only the readout, because the smoke check and the
    // test above both read its textContent.
    assert.equal(
      byClass(mount, 'replay__where')[0].textContent,
      whereText(4, byClass(mount, 'replay__where')[0].textContent.slice(9, 14)),
    );
  } finally {
    dom.restore();
  }
});

test('the position is stated as a word and a count of reports, never a colour', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const replay = createReplay(mount, { onScrub: () => {} });
    const where = () => byClass(mount, 'replay__where')[0].textContent;

    replay.update({ offset: 0, depth: 6, at: MORNING.getTime() });
    assert.match(where(), /^LIVE/);

    replay.update({ offset: 1, depth: 6, at: MORNING.getTime() - INTERVAL_MS });
    assert.match(where(), /^REPLAY/);
    assert.match(where(), /1 report back/, 'singular, because a reader reads it');

    replay.update({ offset: 3, depth: 6, at: MORNING.getTime() - 3 * INTERVAL_MS });
    assert.match(where(), /3 reports back/);
  } finally {
    dom.restore();
  }
});

test('the control never offers a position the store cannot answer', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    /** @type {number[]} */
    const asked = [];
    const replay = createReplay(mount, { onScrub: (o) => asked.push(o) });
    replay.update({ offset: 0, depth: 4, at: MORNING.getTime() });

    replay.step(99, 0);
    replay.step(-99, 2);
    // Clamped to what is held, both ways. A position beyond the window would render a
    // reading the browser does not have.
    assert.deepEqual(asked, [3, 0]);
  } finally {
    dom.restore();
  }
});

test('the alert band says it is showing now, and repaints when told', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const band = createAlertBand(mount, {});

    // Quiet: the positive sentence is a claim about NOW too, so it carries the caveat.
    band.setReplaying(true);
    assert.match(textOf(mount), /SHOWING NOW/);
    band.setReplaying(false);
    assert.doesNotMatch(textOf(mount), /SHOWING NOW/);

    band.update([{
      id: 'a',
      kind: 'air-hazard',
      severity: 'CRITICAL',
      schoolName: 'A School',
      location: 'Washroom A1-05',
      summary: 'Ammonia above the short-term limit',
      acknowledged: false,
    }]);
    assert.doesNotMatch(textOf(mount), /SHOWING NOW/);

    // The band repaints only when what it would paint has changed — and the flag is part
    // of what it paints, or the caveat would be set and never said.
    band.setReplaying(true);
    assert.match(textOf(mount), /SHOWING NOW/);
    assert.equal(mount.dataset.replaying, 'true');
    // The caveat is added BESIDE the counts, not in place of them. A repaint that drops
    // what it was qualifying leaves a caveat about nothing.
    assert.equal(byClass(mount, 'alert-band__more').length, 1, 'the counts do not move');
    assert.match(textOf(mount), /1 ACTIVE/);

    band.setReplaying(false);
    assert.doesNotMatch(textOf(mount), /SHOWING NOW/);
  } finally {
    dom.restore();
  }
});

test('scrubbing changes no condition and no work order', () => {
  const store = bootedStore(8);
  const before = JSON.stringify(store.conditions());
  const orders = JSON.stringify(store.workOrders());

  for (const offset of [1, 3, 5, 0]) {
    valuesAt(store, PILOT_CAMPUS_ID, offset);
    store.rooms(SILENT_HOST, offset);
  }

  // DoD 4, from the other direction: reading an earlier report is not an event, and an
  // alarm and a work order are both events. Nothing the control does may touch either.
  assert.equal(JSON.stringify(store.conditions()), before);
  assert.equal(JSON.stringify(store.workOrders()), orders);
});
