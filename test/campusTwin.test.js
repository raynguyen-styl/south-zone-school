/**
 * campusTwin.test.js — the store answers the twin's three questions, and the view
 * renders those answers without inventing any of its own. Tasks 6.1 and 6.2.
 *
 * The test that matters most here is the stale one. `qa/smoke.mjs` checks that the word
 * STALE appears on screen; this checks the thing underneath it — that the store hands the
 * view an object with NO value, unit or threshold keys, so there is nothing a template
 * could print as a zero even by accident. DoD 3.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { PILOT_CAMPUS_ID, SCENARIO_HOSTS } from '../src/data/roster.js';
import { planFor } from '../src/data/floorplan.js';
import { createEngine } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { drawable, pointsFor } from '../src/ui/sparkline.js';
import { roomLabel, roomState } from '../src/ui/floorPlan.js';
import { limitPhrase, reportingPhrase } from '../src/ui/roomPanel.js';

const SEED = 7;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);
const INTERVAL_MS = 600_000;

/** The campus whose sensor is scripted to fall silent. */
const SILENT_HOST = SCENARIO_HOSTS['silent-sensor'];

/**
 * A booted store, ticked far enough for the silent sensor to have gone stale.
 * @param {number} ticks how many reports to run
 * @returns {object} the store
 */
function bootedStore(ticks = 12) {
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
 * The first device the store reports as not reporting, anywhere at a campus.
 * @param {object} store the store
 * @param {string} campusId the campus
 * @returns {{roomId: string, device: object}} the find
 */
function findStaleDevice(store, campusId) {
  for (const row of store.rooms(campusId)) {
    if (!row.instrumented) continue;
    const room = store.room(campusId, row.room.id);
    const quiet = room.devices.find((d) => !d.reporting);
    if (quiet) return { roomId: row.room.id, device: quiet };
  }
  throw new Error(`no stale device at "${campusId}" — the scenario did not fire`);
}

// --- the store's three new answers ------------------------------------------

test('every room is returned, instrumented or not', () => {
  const store = bootedStore();
  const rows = store.rooms(PILOT_CAMPUS_ID);
  const plan = planFor(PILOT_CAMPUS_ID, SEED);
  const drawn = plan.floors.reduce((n, f) => n + f.rooms.length, 0);

  assert.equal(rows.length, drawn, 'the plan draws exactly the rooms the store returns');
  assert.ok(
    rows.some((r) => !r.instrumented),
    'phase one leaves rooms uninstrumented and the store must say so',
  );
  assert.ok(rows.some((r) => r.instrumented), 'and instruments others');
});

test('an uninstrumented room reports no devices and no domains', () => {
  const store = bootedStore();
  const row = store.rooms(PILOT_CAMPUS_ID).find((r) => !r.instrumented);
  assert.equal(row.devices, 0);
  assert.deepEqual(row.domains, []);
  assert.equal(row.status, 'NORMAL');
  assert.equal(row.silent, false, 'an empty room is not a silent one');
});

test('a stale device carries no reading — no value, no unit, no threshold', () => {
  const store = bootedStore();
  const { device } = findStaleDevice(store, SILENT_HOST);

  assert.equal(device.reporting, false);
  assert.ok(device.missed > 0, 'staleness is counted in missed reports');
  // ---- DoD 3 --------------------------------------------------------------
  // THE KEYS ARE ABSENT, not null. A null is something a template can render as 0; an
  // absent key is something a template cannot render at all.
  for (const key of ['value', 'unit', 'metric', 'dp', 'thresholds']) {
    assert.equal(key in device, false, `a stale device must not carry "${key}"`);
  }
  assert.deepEqual(device.window, [], 'and no history to draw a flat line from');
});

test('a reporting device carries its reading and the limits it is judged against', () => {
  const store = bootedStore();
  const row = store.rooms(PILOT_CAMPUS_ID).find((r) => r.instrumented);
  const room = store.room(PILOT_CAMPUS_ID, row.room.id);
  const live = room.devices.find((d) => d.reporting && d.value !== null && d.value !== undefined);
  assert.ok(live, 'at least one device in an instrumented room is reporting a number');
  assert.equal(typeof live.value, 'number');
  assert.equal(typeof live.dp, 'number');
  assert.ok(live.window.length > 0, 'and a rolling window behind it');
});

test('locate turns a condition into a block and a level', () => {
  const store = bootedStore();
  const condition = store.conditions()[0];
  assert.ok(condition, 'the scripted scenarios raise conditions');
  const where = store.locate(condition.campusId, condition.roomId);
  assert.ok(where, 'every condition names a room the plan can find');
  assert.equal(typeof where.blockId, 'string');
  assert.equal(typeof where.level, 'number');

  // The floor the plan would open is the floor that room is actually drawn on.
  const plan = planFor(condition.campusId, SEED);
  const floor = plan.floors.find((f) => f.id === `${where.blockId}-l${where.level}`);
  assert.ok(floor, `the plan has no floor "${where.blockId}-l${where.level}"`);
  assert.ok(
    floor.rooms.some((r) => r.roomId === condition.roomId),
    'and that floor draws the room the condition names',
  );
});

test('locate returns null for a room that is not there, rather than throwing', () => {
  const store = bootedStore();
  assert.equal(store.locate(PILOT_CAMPUS_ID, 'no-such-room'), null);
  assert.equal(store.locate('no-such-campus', 'no-such-room'), null);
  assert.equal(store.room('no-such-campus', 'x'), null);
});

// --- what the view makes of those answers -----------------------------------

test('the plan paints the store’s status and never derives one', () => {
  const store = bootedStore();
  for (const row of store.rooms(PILOT_CAMPUS_ID)) {
    const state = roomState(row);
    if (!row.instrumented) assert.equal(state, 'NONE');
    else if (row.status !== 'NORMAL') assert.equal(state, row.status);
    else assert.equal(state, row.silent ? 'STALE' : 'NORMAL');
  }
});

test('a room whose every device is silent is drawn STALE, not NORMAL', () => {
  const store = bootedStore();
  const { roomId } = findStaleDevice(store, SILENT_HOST);
  const row = store.rooms(SILENT_HOST).find((r) => r.room.id === roomId);
  const room = store.room(SILENT_HOST, roomId);
  if (room.stale === room.devices.length) {
    assert.equal(roomState(row), 'STALE');
    assert.match(roomLabel(row), /STALE/);
  }
  // Whether or not the whole room fell silent, the label must state the shortfall.
  assert.match(roomLabel(row), /not reporting/);
});

test('an uninstrumented room says so to a screen reader', () => {
  const store = bootedStore();
  const row = store.rooms(PILOT_CAMPUS_ID).find((r) => !r.instrumented);
  assert.match(roomLabel(row), /Not instrumented/);
});

test('reporting state is spoken in reports, never in elapsed time', () => {
  assert.equal(reportingPhrase({ reporting: true, missed: 0 }), 'reporting');
  assert.equal(reportingPhrase({ reporting: false, missed: 1 }), '1 report missed');
  assert.equal(reportingPhrase({ reporting: false, missed: 6 }), '6 reports missed');
  // A phrase that mentions minutes or a clock time would be wrong at 60x. DoD 3.
  for (const d of [{ reporting: false, missed: 4 }, { reporting: true, missed: 0 }]) {
    assert.doesNotMatch(reportingPhrase(d), /ago|minute|:|second/);
  }
});

test('a stale device is offered no limit phrase to print', () => {
  const store = bootedStore();
  const { device } = findStaleDevice(store, SILENT_HOST);
  assert.equal(limitPhrase(device), '');
});

test('the limit phrase cites the same table the condition did', () => {
  const t = {
    warn: 25, alarm: 35, unit: 'ppm', side: 'high', dp: 1,
  };
  assert.equal(
    limitPhrase({ reporting: true, thresholds: t }),
    'warn above 25 ppm · alarm above 35 ppm',
  );
  assert.equal(
    limitPhrase({ reporting: true, thresholds: { ...t, side: 'low' } }),
    'warn below 25 ppm · alarm below 35 ppm',
  );
});

test('a device’s severity is its own conditions, not a second classification', () => {
  const store = bootedStore();
  for (const campusId of [PILOT_CAMPUS_ID, SILENT_HOST]) {
    for (const row of store.rooms(campusId)) {
      if (!row.instrumented) continue;
      const room = store.room(campusId, row.room.id);
      for (const d of room.devices) {
        if (!d.reporting || d.state) continue;
        const worst = d.conditions
          .filter((c) => !c.stale)
          .reduce((acc, c) => (c.severity === 'CRITICAL' ? 'CRITICAL' : acc), 'NORMAL');
        if (worst === 'CRITICAL') assert.equal(d.severity, 'CRITICAL');
        if (d.conditions.filter((c) => !c.stale).length === 0) {
          // A reading sitting above its limit but still inside the sustain window has no
          // condition yet, and must not be coloured as though it had one.
          assert.equal(d.severity, 'NORMAL');
        }
      }
    }
  }
});

test('the room panel colours the device that raised the condition', () => {
  const store = bootedStore();
  const critical = store.conditions().find((c) => c.severity === 'CRITICAL' && !c.stale);
  assert.ok(critical, 'the scripted washroom scenario raises a critical condition');
  const room = store.room(critical.campusId, critical.roomId);
  const offender = room.devices.find((d) => d.severity === 'CRITICAL');
  assert.ok(offender, 'the panel can point at the device, not only at the room');
  assert.ok(offender.conditions.length > 0);
});

// --- the sparkline ----------------------------------------------------------

test('a sparkline refuses to draw a line from nothing', () => {
  assert.equal(drawable([]), false);
  assert.equal(drawable([4.2]), false, 'one point is a dot, and a dot reads as a failure');
  assert.equal(drawable([4.2, 4.3]), true);
});

test('a flat window is drawn on the centre line, not at zero', () => {
  const points = pointsFor([7, 7, 7]).split(' ').map((p) => Number(p.split(',')[1]));
  for (const y of points) assert.equal(y, 12, 'a steady reading must not look like zero');
});

test('a rising window rises up the screen', () => {
  const ys = pointsFor([1, 2, 3, 9]).split(' ').map((p) => Number(p.split(',')[1]));
  for (let i = 1; i < ys.length; i += 1) {
    assert.ok(ys[i] < ys[i - 1], 'SVG counts downwards; a rising value must climb');
  }
});

// --- DoD 2: no school is named in a view ------------------------------------

test('the twin’s views carry no campus identifier', async () => {
  const { readFileSync } = await import('node:fs');
  const files = [
    'src/ui/campusTwin.js', 'src/ui/floorPlan.js',
    'src/ui/roomPanel.js', 'src/ui/sparkline.js',
  ];
  for (const f of files) {
    const text = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(
      text,
      /gan-eng-seng|radin-mas|ang-mo-kio/,
      `${f} names a school — onboarding a campus must cost zero new code`,
    );
  }
});
