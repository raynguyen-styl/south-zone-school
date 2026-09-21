/**
 * portfolio.test.js — the projection is arithmetic, and the view derives nothing.
 * Tasks 6.1 and 6.2.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createProjection, padBounds, scaleBar } from '../src/ui/projection.js';
import { metresBetween } from '../src/data/geo.js';
import { CAMPUSES, campusById, rosterBounds } from '../src/data/roster.js';
import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { markerLabel, markerState } from '../src/ui/campusMap.js';
import { leadConditionAt } from '../src/data/thresholds.js';
import { rowSummary } from '../src/ui/portfolio.js';

const BOX = { width: 1000, height: 660, padding: 30 };
const SEED = 7;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);

// --- the projection ---------------------------------------------------------

test('the corners of the bounds land inside the box', () => {
  const bounds = padBounds(rosterBounds());
  const p = createProjection(bounds, BOX);
  const corners = [
    { lat: bounds.minLat, lng: bounds.minLng },
    { lat: bounds.maxLat, lng: bounds.maxLng },
    { lat: bounds.minLat, lng: bounds.maxLng },
    { lat: bounds.maxLat, lng: bounds.minLng },
  ];
  for (const corner of corners) {
    const { x, y } = p.project(corner);
    assert.ok(x >= 0 && x <= BOX.width, `x ${x} outside the box`);
    assert.ok(y >= 0 && y <= BOX.height, `y ${y} outside the box`);
  }
});

test('north is up and east is right', () => {
  const p = createProjection(padBounds(rosterBounds()), BOX);
  const south = p.project({ lat: 1.28, lng: 103.83 });
  const north = p.project({ lat: 1.38, lng: 103.83 });
  const west = p.project({ lat: 1.33, lng: 103.78 });
  const east = p.project({ lat: 1.33, lng: 103.88 });
  // SVG counts downwards; latitude counts north. Getting this the wrong way round puts
  // Ang Mo Kio in the sea and is the kind of thing nobody in the room fails to notice.
  assert.ok(north.y < south.y, 'a northerly campus is higher on the screen');
  assert.ok(east.x > west.x, 'an easterly campus is further right');
});

test('the scale is uniform, so the map does not lie about distance', () => {
  const p = createProjection(padBounds(rosterBounds()), BOX);
  const a = { lat: 1.30, lng: 103.80 };
  const b = { lat: 1.32, lng: 103.80 };
  const c = { lat: 1.30, lng: 103.82 };

  const pa = p.project(a);
  const pb = p.project(b);
  const pc = p.project(c);

  const drawnNS = Math.hypot(pb.x - pa.x, pb.y - pa.y);
  const drawnEW = Math.hypot(pc.x - pa.x, pc.y - pa.y);
  const realNS = metresBetween(a, b);
  const realEW = metresBetween(a, c);

  // Same metres per user unit in both directions, within a fraction of a per cent.
  const ratio = (drawnNS / realNS) / (drawnEW / realEW);
  assert.ok(Math.abs(ratio - 1) < 0.005, `axes differ in scale by ${((ratio - 1) * 100).toFixed(2)}%`);
});

test('a campus outside the current span rescales the map rather than escaping it', () => {
  const base = rosterBounds();
  // A campus well north of anything in the roster today.
  const widened = padBounds({
    ...base,
    maxLat: base.maxLat + 0.08,
  });
  const p = createProjection(widened, BOX);
  const { x, y } = p.project({ lat: base.maxLat + 0.08, lng: base.minLng });
  assert.ok(x >= 0 && x <= BOX.width);
  assert.ok(y >= 0 && y <= BOX.height);
});

test('every campus in the roster is inside the box', () => {
  const p = createProjection(padBounds(rosterBounds()), BOX);
  for (const campus of CAMPUSES) {
    const { x, y } = p.project(campus);
    assert.ok(x > 0 && x < BOX.width, `${campus.id} x=${x}`);
    assert.ok(y > 0 && y < BOX.height, `${campus.id} y=${y}`);
  }
});

test('the scale bar is a round distance that fits', () => {
  const p = createProjection(padBounds(rosterBounds()), BOX);
  const bar = scaleBar(p, 220);
  assert.ok(bar.units <= 220, `${bar.units} user units is wider than allowed`);
  assert.ok(bar.metres > 0);
  assert.match(bar.label, /^\d+(\.\d+)? (m|km)$/);
  // Computed, not stated: the label and the drawn length agree.
  assert.ok(Math.abs(bar.units * p.metresPerUnit - bar.metres) < 1);
});

test('the projection measures a real distance plausibly', () => {
  // Two campuses that are genuinely at opposite ends of the zone. The figure is not
  // asserted precisely — the claim is that the zone is tens of kilometres across, which
  // is the claim the map is making visually.
  const bounds = rosterBounds();
  const km = metresBetween(
    { lat: bounds.minLat, lng: bounds.minLng },
    { lat: bounds.maxLat, lng: bounds.maxLng },
  ) / 1000;
  assert.ok(km > 5 && km < 40, `${km.toFixed(1)} km across the zone`);
});

// --- the view derives nothing ------------------------------------------------

/**
 * A store with the estate running.
 * @param {number} ticks how many intervals
 * @returns {object} the store
 */
function estate(ticks = 6) {
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: SEED,
    deviations: allDeviations(SEED),
  });
  const store = createStore({ engine });
  for (let i = 0; i < ticks; i += 1) {
    store.tick(new Date(MORNING.getTime() + i * 600_000));
  }
  return store;
}

test('the marker state is read from the row, and stale is not a severity', () => {
  assert.equal(markerState({ status: 'CRITICAL', stale: 0 }), 'CRITICAL');
  assert.equal(markerState({ status: 'WARNING', stale: 0 }), 'WARNING');
  assert.equal(markerState({ status: 'NORMAL', stale: 0 }), 'NORMAL');
  // Silence on an otherwise quiet campus is its own mark.
  assert.equal(markerState({ status: 'NORMAL', stale: 2 }), 'STALE');
  // Silence does NOT downgrade a threshold crossing that has actually happened.
  assert.equal(markerState({ status: 'CRITICAL', stale: 2 }), 'CRITICAL');
});

test('a marker label states the severity as a word', () => {
  const store = estate();
  for (const row of store.ranked()) {
    const label = markerLabel(row);
    assert.match(label, /(CRITICAL|WARNING|NORMAL|STALE)\./, label);
    assert.ok(label.includes(row.campus.name));
    assert.ok(label.includes(row.campus.cluster));
  }
});

/**
 * **A CAMPUS ROW SAYS HOW MANY AND WHERE. A CONDITION ROW SAYS WHAT.**
 *
 * This test used to be called "names a place and a reading", and the reading is exactly
 * what had to go. The row was built from `${worst.location} — ${worst.summary}`, which is
 * the condition's own sentence, so the ranked list of 48 campuses read identically to the
 * drawer's list of 21 conditions sitting beside it. A reviewer walking the demo asked why
 * one thing was being shown in three places, and this was the third.
 */
test('a row summary states a count and a place, and never quotes a reading', () => {
  const store = estate();
  const rows = store.ranked();
  const worst = rows[0];
  const summary = rowSummary(worst);
  assert.ok(worst.conditions.length > 0, 'the first row has something wrong');

  const lead = leadConditionAt(worst.conditions);
  assert.ok(summary.includes(lead.location), summary);
  assert.doesNotMatch(summary, /\d+ devices/);

  // The count leads, so a narrow column or an overlay cannot clip away the one token
  // that distinguishes this row from a condition row.
  assert.match(summary, /^\d+ conditions? · /, summary);

  // And the condition's own sentence is not in it. `against` is how every threshold
  // breach in this application phrases itself — "9.4 L/min against 5 L/min".
  assert.ok(!summary.includes(lead.summary), `the row quoted the condition: ${summary}`);
  assert.doesNotMatch(summary, /against/, summary);

  const quiet = rows.find((r) => r.conditions.length === 0);
  assert.ok(quiet, 'some campus is quiet');
  assert.match(rowSummary(quiet), /reporting|instrumented/);
});

test('the summary says one, several or none, and counts them correctly', () => {
  const store = estate();
  const rows = store.ranked();

  const one = rows.find((r) => r.conditions.length === 1);
  if (one) {
    assert.match(rowSummary(one), /^1 condition · /, rowSummary(one));
    assert.doesNotMatch(rowSummary(one), /conditions/, 'singular, because a reader reads it');
  }

  const many = rows.find((r) => r.conditions.length > 1);
  assert.ok(many, 'no campus in this estate holds more than one condition');
  assert.match(
    rowSummary(many),
    new RegExp(`^${many.conditions.length} conditions · worst in `),
    rowSummary(many),
  );

  // Every row's stated count is the row's actual count. A summary that said "3" over a
  // campus holding four would be a figure this build invented, which is the one thing
  // the data rules in CLAUDE.md do not allow.
  for (const row of rows) {
    if (row.conditions.length === 0) continue;
    const stated = Number(rowSummary(row).match(/^(\d+) condition/)[1]);
    assert.equal(stated, row.conditions.length, rowSummary(row));
  }
});

test('the ranking the view renders is the store\'s, in the store\'s order', () => {
  const store = estate();
  const ranked = store.ranked();
  assert.equal(ranked.length, CAMPUSES.length, 'one row per campus, no filtering');

  // The view must be able to render this list as it arrives. If it had to sort, the
  // sort would be a second opinion about urgency.
  //
  // **A CAMPUS WITH A SILENT DEVICE RANKS AT LEAST AS HIGH AS ONE WITH A WARNING**, even
  // though its status is NORMAL, because a silent device crosses no threshold and the
  // roll-up is right to say so. This test used to read the status word alone, which was
  // indistinguishable from the correct rule while only three campuses had anything wrong —
  // and hid the DoD 3 campus in sixteenth place the moment the estate grew a dozen
  // ordinary warnings.
  const order = ['CRITICAL', 'WARNING', 'NORMAL'];
  const urgency = (row) => Math.min(
    order.indexOf(row.status),
    row.stale > 0 ? order.indexOf('WARNING') : order.length,
  );
  for (let i = 1; i < ranked.length; i += 1) {
    assert.ok(
      urgency(ranked[i - 1]) <= urgency(ranked[i]),
      `row ${i} (${ranked[i].status}, stale ${ranked[i].stale}) outranks row ${i - 1} `
      + `(${ranked[i - 1].status}, stale ${ranked[i - 1].stale})`,
    );
  }
});

test('a campus that has gone quiet is not ranked below a low soap dispenser', () => {
  // DoD 3 and DoD 6 together: the platform has stopped knowing anything about that room,
  // and that is a reason to walk there — ahead of a campus whose worst reading is a
  // measurement that is merely off.
  const store = estate();
  const ranked = store.ranked();
  const silent = ranked.findIndex((r) => r.stale > 0 && r.critical === 0);
  if (silent === -1) return;
  const firstWarningOnly = ranked.findIndex(
    (r) => r.status === 'WARNING' && r.stale === 0 && r.critical === 0,
  );
  if (firstWarningOnly === -1) return;
  assert.ok(
    silent < firstWarningOnly,
    `a campus with ${ranked[silent].stale} silent devices ranked below one with `
    + `${ranked[firstWarningOnly].warning} warnings`,
  );
});

test('every row carries a campus the roster knows, with its real identity', () => {
  const store = estate();
  for (const row of store.ranked()) {
    const campus = campusById(row.campus.id);
    assert.equal(row.campus.name, campus.name);
    assert.equal(row.campus.postalCode, campus.postalCode);
    assert.equal(typeof row.campus.lat, 'number');
    assert.equal(typeof row.campus.lng, 'number');
  }
});

test('the tally counts every campus, and stale is counted alongside not instead', () => {
  const store = estate(8);
  const tally = store.tally();
  assert.equal(
    tally.CRITICAL + tally.WARNING + tally.NORMAL,
    CAMPUSES.length,
    'every campus is in exactly one severity bucket',
  );
  assert.ok(tally.STALE >= 1, 'the silent sensor is counted');
  assert.ok(tally.STALE <= CAMPUSES.length);
});
