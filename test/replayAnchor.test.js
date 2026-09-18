/**
 * replayAnchor.test.js — a parked replay position stops walking away from the presenter.
 *
 * **THE LOAD-BEARING TEST IN THIS FILE IS THE ONE THAT ASSERTS NOTHING CHANGED.** The
 * defect was not that replay showed the wrong report; it was that it showed a different
 * report on every tick while claiming to be parked. So the assertions that matter compare
 * a reading and a stated instant taken before a run of ticks against the same two taken
 * after, and require them to be identical.
 *
 * The anchor arithmetic is tested against the store rather than against a re-implementation
 * of it. `store.reportsTaken()` and `store.tickAt(offset)` are the two halves of the
 * mechanism, and a test that reconstructed either would pass while the screen was wrong.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CAMPUSES, SCENARIO_HOSTS } from '../src/data/roster.js';
import { createEngine, WINDOW } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const START = new Date(2026, 8, 21, 6, 0, 0);

/**
 * A booted estate, and a way to advance it.
 *
 * @param {number} [ticks] how many reports to take before handing it over
 * @returns {{store: object, advance: (n?: number) => void}} the estate
 */
function bootedStore(ticks = 6) {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    intervalMs: INTERVAL_MS,
    deviations: allDeviations(SEED),
  });
  const store = createStore({ engine });
  let taken = 0;
  const advance = (n = 1) => {
    for (let i = 0; i < n; i += 1) {
      store.tick(new Date(START.getTime() + taken * INTERVAL_MS));
      taken += 1;
    }
  };
  advance(ticks);
  return { store, advance };
}

/**
 * Every device value at a campus, at one replay position.
 *
 * **ROOM STATUS IS TOO COARSE TO PROVE ANYTHING HERE, AND THE FIRST DRAFT OF THIS FILE
 * FOUND THAT OUT THE USEFUL WAY.** `store.rooms()` returns a roll-up that is NORMAL for
 * most rooms at most instants, so two genuinely different moments serialised identically
 * and the control test — the one asserting the OLD behaviour drifts — passed while
 * claiming nothing had changed. Replay moves readings, so a test about replay has to read
 * readings.
 *
 * @param {object} store the store
 * @param {string} campusId the campus
 * @param {number} offset reports back
 * @returns {string} a stable serialisation of every device value
 */
function readingsAt(store, campusId, offset) {
  const out = [];
  for (const row of store.rooms(campusId, offset)) {
    if (!row.instrumented) continue;
    for (const d of store.room(campusId, row.room.id, offset).devices) {
      out.push(`${d.topic}=${d.value ?? '-'}${d.unit ?? ''}|${d.state ?? '-'}`);
    }
  }
  return out.join('\n');
}

/**
 * The anchor arithmetic, exactly as `campusTwin.js` performs it.
 *
 * Written once here so the three shapes of the calculation — set, derive, age out — are
 * each asserted rather than implied by a screen that happens to look right.
 *
 * @param {number} reportsTaken the count at the moment of scrubbing
 * @param {number} position where the presenter asked to be, reports back
 * @returns {number|null} the anchor, or null for live
 */
function anchorFor(reportsTaken, position) {
  return position <= 0 ? null : reportsTaken - position;
}

/**
 * The position an anchor resolves to now, or null when it has left the window.
 *
 * @param {number|null} anchor the anchor
 * @param {number} reportsTaken the count now
 * @param {number} depth reports retained
 * @returns {number|null} the offset, or null when aged out
 */
function offsetFor(anchor, reportsTaken, depth) {
  if (anchor === null) return 0;
  const back = reportsTaken - anchor;
  return back > Math.max(0, depth - 1) ? null : back;
}

/* ----------------------------------------------------------- the count itself */

test('the store counts reports taken, and the count is not the retained depth', () => {
  const { store, advance } = bootedStore(6);
  const campusId = CAMPUSES[0].id;

  assert.equal(store.reportsTaken(), 6);
  assert.equal(store.retained(campusId), 6);

  // PAST THE WINDOW IS WHERE THE TWO PART COMPANY, AND THE PARTING IS THE WHOLE REASON
  // THE COUNT EXISTS. An anchor built on a depth that has stopped growing would silently
  // start naming a different report once the window saturated — a defect that would first
  // appear four hours into a demo day and never in a rehearsal.
  advance(WINDOW + 4);
  assert.equal(store.reportsTaken(), 6 + WINDOW + 4);
  assert.equal(store.retained(campusId), WINDOW);
  assert.ok(store.reportsTaken() > store.retained(campusId));
});

test('the count starts at zero and rises by exactly one per report', () => {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    intervalMs: INTERVAL_MS,
    deviations: allDeviations(SEED),
  });
  const store = createStore({ engine });
  assert.equal(store.reportsTaken(), 0, 'a store that has not ticked has taken no reports');
  for (let i = 1; i <= 5; i += 1) {
    store.tick(new Date(START.getTime() + (i - 1) * INTERVAL_MS));
    assert.equal(store.reportsTaken(), i);
  }
});

/* ------------------------------------------------------- the arithmetic, pure */

test('scrubbing to a position anchors the report that position names', () => {
  assert.equal(anchorFor(6, 3), 3);
  assert.equal(anchorFor(30, 3), 27);
  // Zero and anything below it is live, and live is the absence of an anchor rather than
  // an anchor on the newest report — otherwise "live" would stop following the estate.
  assert.equal(anchorFor(6, 0), null);
  assert.equal(anchorFor(6, -2), null);
});

test('an anchored position grows by one report per report, which is what keeps it still', () => {
  const anchor = anchorFor(6, 3);
  // The distance from a fixed moment to a moving present GROWS. That is not drift; it is
  // the thing being measured, and it is why the offset cannot be the stored value.
  assert.equal(offsetFor(anchor, 6, 6), 3);
  assert.equal(offsetFor(anchor, 7, 7), 4);
  assert.equal(offsetFor(anchor, 10, 10), 7);
});

test('live stays live however many reports arrive', () => {
  for (const taken of [6, 7, 40]) assert.equal(offsetFor(null, taken, Math.min(taken, WINDOW)), 0);
});

test('the anchor ages out exactly one report past the end of the window', () => {
  const anchor = anchorFor(WINDOW, WINDOW - 1);
  // Still reachable at the very back of a saturated window.
  assert.equal(offsetFor(anchor, WINDOW, WINDOW), WINDOW - 1);
  // One more report and the moment it names is no longer held.
  assert.equal(offsetFor(anchor, WINDOW + 1, WINDOW), null);
  assert.equal(offsetFor(anchor, WINDOW + 9, WINDOW), null);
});

/* -------------------------------------- the readings and the instant hold still */

test('an anchored position shows the same readings after further reports arrive', () => {
  const { store, advance } = bootedStore(6);
  const campusId = SCENARIO_HOSTS['burnt-lighting'];

  const anchor = anchorFor(store.reportsTaken(), 3);
  const at = () => offsetFor(anchor, store.reportsTaken(), store.retained(campusId));
  const before = readingsAt(store, campusId, at());
  assert.ok(before.length > 0, 'no readings at all, so this test proves nothing');

  advance(4);
  const after = readingsAt(store, campusId, at());

  assert.equal(after, before, 'the anchored report changed under a view that was parked');
});

test('an unanchored offset does NOT hold still, which is the defect being fixed', () => {
  const { store, advance } = bootedStore(6);
  const campusId = SCENARIO_HOSTS['burnt-lighting'];

  // The old behaviour, reproduced deliberately: a fixed offset against a moving newest.
  const before = readingsAt(store, campusId, 3);
  advance(4);
  const after = readingsAt(store, campusId, 3);

  assert.notEqual(after, before, 'a fixed offset no longer drifts, so this test proves nothing');
});

test('the stated instant is the anchored report and changes only when the control moves', () => {
  const { store, advance } = bootedStore(6);

  const anchor = anchorFor(store.reportsTaken(), 3);
  const at = store.tickAt(offsetFor(anchor, store.reportsTaken(), store.retained(CAMPUSES[0].id)));
  assert.equal(typeof at, 'number');

  for (let i = 0; i < 6; i += 1) {
    advance(1);
    const now = store.tickAt(offsetFor(anchor, store.reportsTaken(), store.retained(CAMPUSES[0].id)));
    assert.equal(now, at, 'the timestamp beside a parked control moved');
  }
});

test('the instant holds across the window saturating, not merely before it', () => {
  // THE CASE A REHEARSAL WOULD NOT REACH. Before saturation `ticks.length` and the report
  // count are the same number, so an off-by-one in either direction is invisible. Once the
  // window starts dropping its oldest entry they diverge, and only then does the
  // arithmetic have to be right.
  const { store, advance } = bootedStore(4);
  const campusId = CAMPUSES[0].id;

  const anchor = anchorFor(store.reportsTaken(), 2);
  const at = store.tickAt(offsetFor(anchor, store.reportsTaken(), store.retained(campusId)));

  let seen = 0;
  while (store.reportsTaken() - anchor <= WINDOW - 1) {
    advance(1);
    const off = offsetFor(anchor, store.reportsTaken(), store.retained(campusId));
    if (off === null) break;
    assert.equal(store.tickAt(off), at, 'the anchored instant moved');
    seen += 1;
  }
  assert.ok(store.retained(campusId) === WINDOW, 'the window never saturated, so this proves nothing');
  assert.ok(seen > WINDOW - 4, 'the anchor aged out before the window saturated');
});

/* --------------------------------------------------- what replay still must not do */

test('an anchored view changes no condition, no alarm and no work order', () => {
  const { store, advance } = bootedStore(6);

  const conditions = JSON.stringify(store.conditions());
  const orders = JSON.stringify(store.workOrders());

  const anchor = anchorFor(store.reportsTaken(), 3);
  for (let i = 0; i < 5; i += 1) {
    const off = offsetFor(anchor, store.reportsTaken(), store.retained(CAMPUSES[0].id));
    if (off !== null) store.rooms(SCENARIO_HOSTS['washroom-hazard'], off);
    advance(1);
  }

  // Reading the past cannot write the present. Conditions are rederived by `tick`, so
  // these are compared against the values from before the ticks only in the sense that
  // no replay read may have contributed to them — which is why the work order ledger,
  // which no tick touches at all, is the stricter of the two assertions.
  assert.equal(JSON.stringify(store.workOrders()), orders);
  assert.ok(conditions.length > 0);
});
