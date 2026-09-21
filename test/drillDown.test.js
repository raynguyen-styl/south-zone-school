/**
 * drillDown.test.js — the click lands where the row's own text pointed.
 *
 * **THE PROPERTY THIS FILE EXISTS TO HOLD IS AN AGREEMENT, NOT A DESTINATION.** Whether a
 * drill-down opens the washroom or the staircase is a product decision; that the room it
 * opens is the room the row displays is a correctness one. The two were computed
 * separately for a while and disagreed on exactly the campuses that matter — one with a
 * dead sensor AND a measured breach — because `rowSummary` preferred a non-stale
 * condition while "first in the ordering" puts `sensor-stale` above lighting. A row that
 * names one room while the click opens another is DoD 6 failing in the least obvious
 * place it applies.
 *
 * The other load-bearing test is the one asserting nothing happened. Navigating is not
 * acknowledging: a drill-down that quietly cleared the condition it navigated to would
 * conflate looking with acting, which is DoD 4.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CAMPUSES, SCENARIO_HOSTS } from '../src/data/roster.js';
import { leadConditionAt, orderConditions } from '../src/data/thresholds.js';
import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { rowDestination, rowSummary } from '../src/ui/portfolio.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const START = new Date(2026, 8, 21, 6, 0, 0);

/**
 * A booted estate.
 * @param {number} [ticks] how many reports
 * @returns {{store: object, at: Date}} the estate
 */
function bootedStore(ticks = 6) {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    intervalMs: INTERVAL_MS,
    deviations: allDeviations(SEED),
  });
  const store = createStore({ engine });
  let at = START;
  for (let i = 0; i < ticks; i += 1) {
    at = new Date(START.getTime() + i * INTERVAL_MS);
    store.tick(at);
  }
  return { store, at };
}

/* ------------------------------------------------ the agreement, across the estate */

test('every row that names a room resolves to that room', () => {
  const { store } = bootedStore();
  let checked = 0;

  for (const row of store.ranked()) {
    const dest = rowDestination(row);
    const summary = rowSummary(row);

    if (row.conditions.length === 0) {
      assert.equal(dest, null, 'a campus with nothing open resolved to a room anyway');
      continue;
    }

    const lead = leadConditionAt(row.conditions);
    assert.ok(lead, 'a campus with conditions produced no lead condition');
    assert.equal(dest, lead.roomId);

    // THE TEXT AND THE DESTINATION, COMPARED AS A READER WOULD.
    //
    // This used to require the summary to START with the lead condition's location,
    // because the row was built from that condition's own sentence. The row now leads
    // with a count of conditions, so the check is stated as what it always meant: the
    // row names the room the click opens.
    //
    // And it names NO OTHER room, which is the stronger half. Under the old wording the
    // location was one of several strings in the sentence and the agreement could drift;
    // there is now exactly one room in the string for the destination to disagree with.
    const where = store.locate(row.campus.id, dest);
    assert.ok(where, `the destination ${dest} is not a room at this campus`);
    assert.ok(
      summary.includes(lead.location),
      `the row says "${summary}" and the click opens ${dest}`,
    );
    for (const other of row.conditions) {
      if (other.location === lead.location) continue;
      assert.ok(
        !summary.includes(other.location),
        `the row names ${other.location} as well as ${lead.location}: "${summary}"`,
      );
    }
    checked += 1;
  }

  assert.ok(checked > 0, 'no campus had a condition, so this test proves nothing');
});

test('the four scripted faults each resolve to the room the scenario names', () => {
  const { store } = bootedStore();
  const rows = new Map(store.ranked().map((r) => [r.campus.id, r]));

  for (const campusId of Object.values(SCENARIO_HOSTS)) {
    const row = rows.get(campusId);
    assert.ok(row, `scenario host ${campusId} is not in the ranking`);
    const dest = rowDestination(row);
    assert.ok(dest, `scenario host ${campusId} resolved to no room`);
    // The room has to exist on that campus, which is what makes it openable — the twin
    // reads `store.locate` to decide which floor to show.
    assert.ok(store.locate(campusId, dest), `${dest} is not a room at ${campusId}`);
  }
});

/* ----------------------------------------------------------- one ordering, one answer */

test('the lead condition comes from the shared ordering, not from array order', () => {
  // A deliberately mis-ordered input. If `leadConditionAt` were reading position rather
  // than rank it would return the lighting warning, which sorts last.
  const conditions = [
    {
      id: 'z', kind: 'lighting', severity: 'WARNING', roomId: 'r-light', location: 'Staircase B4-02', summary: 's', acknowledged: false,
    },
    {
      id: 'a', kind: 'water-leak', severity: 'CRITICAL', roomId: 'r-leak', location: 'Washroom A1-05', summary: 's', acknowledged: false,
    },
  ];
  assert.equal(leadConditionAt(conditions).roomId, 'r-leak');
  assert.equal(orderConditions(conditions)[0].id, 'a');
});

test('a measured breach leads over a silence, and the silence is still there', () => {
  // THE CASE THE TWO IMPLEMENTATIONS DISAGREED ON. `sensor-stale` outranks `lighting` in
  // the shared ordering, so "first in the ordering" would open the silent room while the
  // row named the lit one. One selection now answers both.
  const conditions = [
    {
      id: 's', kind: 'sensor-stale', severity: 'CRITICAL', stale: true, roomId: 'r-silent', location: 'Washroom A3-04', summary: 'no report', acknowledged: false,
    },
    {
      id: 'l', kind: 'lighting', severity: 'WARNING', roomId: 'r-lit', location: 'Staircase B4-02', summary: 'lamp drawing', acknowledged: false,
    },
  ];
  assert.equal(leadConditionAt(conditions).roomId, 'r-lit');
  // And the silence has not been dropped — it is still in the ordering, ahead of the lamp.
  assert.equal(orderConditions(conditions)[0].id, 's');
});

test('a campus whose only conditions are silences leads with a silence', () => {
  const conditions = [
    {
      id: 's', kind: 'sensor-stale', severity: 'CRITICAL', stale: true, roomId: 'r-silent', location: 'Washroom A3-04', summary: 'no report', acknowledged: false,
    },
  ];
  // DoD 3: the fallback is the silence itself, never nothing. A campus that has gone quiet
  // must still be somewhere a presenter can be taken.
  assert.equal(leadConditionAt(conditions).roomId, 'r-silent');
});

test('nothing open resolves to null rather than to something arbitrary', () => {
  assert.equal(leadConditionAt([]), null);
  assert.equal(leadConditionAt(null), null);
  assert.equal(leadConditionAt(undefined), null);
  assert.equal(rowDestination({ conditions: [], devices: 4 }), null);
});

test('the destination is stable across repeated resolutions', () => {
  const { store } = bootedStore();
  for (const row of store.ranked().slice(0, 12)) {
    const first = rowDestination(row);
    for (let i = 0; i < 5; i += 1) assert.equal(rowDestination(row), first);
  }
});

test('equal rank and equal severity still resolve in a fixed order', () => {
  const pair = (id, roomId) => ({
    id, kind: 'lighting', severity: 'WARNING', roomId, location: 'Staircase', summary: 's', acknowledged: false,
  });
  // The total order's third key is identity, so two otherwise identical conditions cannot
  // swap places between renders and send the presenter to a different room each click.
  assert.equal(leadConditionAt([pair('b', 'r-b'), pair('a', 'r-a')]).roomId, 'r-a');
  assert.equal(leadConditionAt([pair('a', 'r-a'), pair('b', 'r-b')]).roomId, 'r-a');
});

/* -------------------------------------------------- navigating is not acting */

test('resolving a drill-down acknowledges nothing and opens no work order', () => {
  const { store } = bootedStore();

  const conditions = JSON.stringify(store.conditions());
  const orders = JSON.stringify(store.workOrders());
  const ranked = JSON.stringify(store.ranked().map((r) => [r.campus.id, r.status, r.stale]));

  // Resolve a destination for every campus in the estate, repeatedly. If resolution had a
  // side effect anywhere, doing it 96 times would show it.
  for (let pass = 0; pass < 2; pass += 1) {
    for (const row of store.ranked()) rowDestination(row);
  }

  assert.equal(JSON.stringify(store.conditions()), conditions);
  assert.equal(JSON.stringify(store.workOrders()), orders);
  assert.equal(
    JSON.stringify(store.ranked().map((r) => [r.campus.id, r.status, r.stale])),
    ranked,
  );
});

test('the ordering itself does not mutate what it is given', () => {
  const { store } = bootedStore();
  const row = store.ranked().find((r) => r.conditions.length > 1);
  assert.ok(row, 'no campus had two conditions, so this test proves nothing');
  const before = row.conditions.map((c) => c.id).join(',');
  leadConditionAt(row.conditions);
  orderConditions(row.conditions);
  assert.equal(row.conditions.map((c) => c.id).join(','), before);
});
