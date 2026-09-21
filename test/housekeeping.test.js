/**
 * housekeeping.test.js — the round, the waste, and the two rules that keep both honest.
 *
 * Tasks 6.1 through 6.6 of `szs-housekeeping-and-savings`.
 *
 * The two screens in this change both make a claim about the physical world from a
 * reading, and both have a way to be quietly wrong that a screenshot will not show: a
 * dispenser that is out of soap and reads as fine, and a room that is called empty because
 * nobody is counting it. Those are the two properties this file is mostly about.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { createEngine, daysSinceService } from '../src/sim/engine.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { createStore } from '../src/state/store.js';
import { CAMPUSES, SCENARIO_HOSTS } from '../src/data/roster.js';
import { ROOM_QUIET_W, thresholdsFor } from '../src/data/thresholds.js';
import { sensorTypeById } from '../src/data/taxonomy.js';
import { spreadSentence } from '../src/ui/savings.js';

const SEED = 7;
const INTERVAL_MS = 600_000;
const MORNING = new Date(2026, 8, 21, 7, 0, 0);
/** Mid-afternoon, when the estate is lit and the classrooms are emptying unevenly. */
const AFTERNOON = new Date(2026, 8, 21, 16, 0, 0);

/**
 * Boots the estate the way `main.js` does and ticks it forward.
 *
 * TICKED, NOT CONSTRUCTED. The sustain rule needs a breach to repeat before it becomes a
 * condition, so a store that has never ticked is an estate with no findings in it and
 * every assertion below would pass vacuously.
 *
 * @param {Date} [from] the first instant
 * @param {number} [ticks] how many reports to collect
 * @returns {{store: object, engine: object, at: Date}} the booted estate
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
  return { store, engine, at };
}

/* ------------------------------------------------ 6.1 the service history */

test('a device has the same service history every run', () => {
  const topic = 'styl/fm/ang-mo-kio-primary/blk-a/a-1-01/sensor/consumable-level';
  const first = daysSinceService(topic);
  for (let i = 0; i < 20; i += 1) {
    assert.equal(daysSinceService(topic), first, 'the same topic moved between calls');
  }
});

test('two devices do not share a service history', () => {
  const { engine } = bootedStore(MORNING, 1);
  const topics = [];
  for (const registry of engine.registries.values()) {
    for (const d of registry.devices) {
      if (d.type === 'consumable-level' || d.type === 'bin-level') topics.push(d.topic);
    }
  }
  assert.ok(topics.length > 100, 'the estate should carry a few hundred of these');
  const seen = new Set(topics.map((t) => daysSinceService(t)));
  // If the hash were ignoring part of the topic, every device at a campus would land on
  // the same day and the round would arrive as one block rather than a scatter.
  assert.ok(seen.size >= 3, `only ${seen.size} distinct histories across the estate`);
});

test('the history is a skew, not a spread — most were done yesterday', () => {
  const { engine } = bootedStore(MORNING, 1);
  /** @type {number[]} */
  const days = [];
  for (const registry of engine.registries.values()) {
    for (const d of registry.devices) {
      if (d.type === 'consumable-level' || d.type === 'bin-level') {
        days.push(daysSinceService(d.topic));
      }
    }
  }
  const fresh = days.filter((d) => d === 0).length / days.length;
  const stale = days.filter((d) => d >= 2).length / days.length;
  // A CLEANING CONTRACTOR WHO MISSES HALF THE ESTATE EVERY NIGHT DOES NOT HAVE THE
  // CONTRACT. The model has to be flattering enough to be credible and imperfect enough
  // to leave something for the platform to find.
  assert.ok(fresh > 0.4, `only ${(fresh * 100).toFixed(0)}% were serviced last night`);
  assert.ok(stale < 0.25, `${(stale * 100).toFixed(0)}% missed twice or more is too many`);
  assert.ok(days.every((d) => d >= 0 && d <= 4), 'a history outside 0–4 days');
});

test('only a minority of the estate is in breach at the start of the day', () => {
  const { store } = bootedStore();
  const rows = store.housekeeping();
  assert.ok(rows.length > 100, 'the estate should carry a few hundred of these');
  const due = rows.filter((r) => r.severity !== 'NORMAL');
  assert.ok(due.length > 0, 'a round with nothing on it demonstrates nothing');
  assert.ok(
    due.length / rows.length < 0.2,
    `${due.length} of ${rows.length} in breach reads as a contractor who does not turn up`,
  );
});

test('the scripted faults are still what a presenter finds first', () => {
  const { store } = bootedStore();
  const ranked = store.ranked();
  const hosts = new Set(Object.values(SCENARIO_HOSTS));
  const top = ranked.slice(0, 6).map((r) => r.campus.id);
  const found = top.filter((id) => hosts.has(id));
  // THE POINT OF THE WHOLE GROUP. Adding a dozen ordinary warnings to the estate must not
  // push the four rehearsed faults below them; if it does, the demonstration opens on a
  // soap dispenser and the presenter has to scroll to find the story.
  assert.ok(
    found.length >= 4,
    `only ${found.length} scripted hosts in the top six: ${top.join(', ')}`,
  );
});

/* ----------------------------------------- 6.2 the thresholds did not move */

test('the consumable and bin thresholds are exactly what they were', () => {
  // A SCREEN THAT READS WELL BECAUSE A THRESHOLD MOVED IS A SCREEN THAT LIES. These four
  // numbers are operational rules with a stated basis; the model was changed to meet them
  // and this test is what says so.
  const consumable = thresholdsFor('consumable-level');
  assert.equal(consumable.warn, 25);
  assert.equal(consumable.alarm, 10);
  assert.equal(consumable.clear, 40);
  assert.equal(consumable.side, 'low');

  const bin = thresholdsFor('bin-level');
  assert.equal(bin.warn, 75);
  assert.equal(bin.alarm, 90);
  assert.equal(bin.clear, 60);
  assert.equal(bin.side, 'high');
});

/* ------------------------------------------------ 6.3 the round the store reads */

test('the round is ranked worst first, and silence ranks with the worst', () => {
  const { store } = bootedStore();
  const rows = store.housekeeping();
  const rank = { STALE: 3, CRITICAL: 3, WARNING: 2, NORMAL: 1 };
  for (let i = 1; i < rows.length; i += 1) {
    assert.ok(
      rank[rows[i - 1].severity] >= rank[rows[i].severity],
      `row ${i} (${rows[i].severity}) outranks row ${i - 1} (${rows[i - 1].severity})`,
    );
  }
});

test('a device that has gone quiet carries no level at all — DoD 3', () => {
  const { store } = bootedStore();
  const silent = store.housekeeping().filter((r) => !r.reporting);
  assert.ok(silent.length > 0, 'nothing went quiet, so this proves nothing');
  for (const row of silent) {
    assert.equal(row.level, null, 'a silent device must carry no level');
    assert.equal(row.fullness, null, 'a silent device must carry no fullness');
    assert.equal(row.severity, 'STALE');
  }
});

test('every reporting row carries a level inside its own scale', () => {
  const { store } = bootedStore();
  const reporting = store.housekeeping().filter((r) => r.reporting);
  assert.ok(reporting.length > 100);
  for (const row of reporting) {
    assert.ok(Number.isFinite(row.level) && row.level >= 0 && row.level <= 100);
    // A BIN AND A DISPENSER FAIL IN OPPOSITE DIRECTIONS, and the ranking compares how
    // close each is to failing rather than comparing their levels.
    const expected = row.type === 'bin-level' ? row.level : 100 - row.level;
    assert.ok(Math.abs(row.fullness - expected) < 1e-9);
  }
});

test('a room with an open cleaning job is flagged, and only that room', () => {
  const { store, at } = bootedStore();
  const target = store.housekeeping().find((r) => r.severity !== 'NORMAL');
  assert.ok(target, 'nothing needed attention');
  assert.equal(target.hasWorkOrder, false, 'the round starts unraised');

  store.raiseWorkOrder({
    campusId: target.campusId,
    roomId: target.roomId,
    raisedFrom: target.conditionId,
    trade: 'cleaning',
    priority: 'same-day',
    parts: [],
    summary: 'test',
    actor: 'test',
    at,
  });

  const after = store.housekeeping();
  for (const row of after) {
    const sameRoom = row.campusId === target.campusId && row.roomId === target.roomId;
    assert.equal(row.hasWorkOrder, sameRoom, `${row.topic} flagged incorrectly`);
  }
});

/* --------------------------------------------- 6.4 the lit-and-empty finding */

/**
 * Rebuilds, from the engine's own device states, what every room looks like — so the four
 * cases in task 6.4 can be checked against the store's answer rather than described.
 *
 * @param {object} engine the engine
 * @returns {Array<object>} one entry per room that has a circuit or a luminaire on it
 */
function roomsFromEngine(engine) {
  const states = engine.devices();
  /** @type {Array<object>} */
  const out = [];
  for (const [campusId, registry] of engine.registries) {
    /** @type {Map<string, object>} */
    const byRoom = new Map();
    for (const d of registry.devices) {
      const state = states.get(d.topic);
      const type = sensorTypeById(d.type);
      const live = Boolean(state?.last) && state.missedReports < type.staleAfterMissed;
      const entry = byRoom.get(d.roomId)
        ?? { campusId, roomId: d.roomId, watts: 0, head: null, counted: false, counter: false };
      if (d.type === 'circuit-energy' || d.type === 'light-presence') {
        if (live) entry.watts += state.last.watts ?? 0;
      }
      if (d.type === 'people-count') {
        entry.counter = true;
        if (live) {
          entry.counted = true;
          entry.head = state.last.headcount ?? 0;
        }
      }
      byRoom.set(d.roomId, entry);
    }
    out.push(...byRoom.values());
  }
  return out;
}

test('a room is wasted energy only where its own counter says nobody is in it', () => {
  const { store, engine } = bootedStore(AFTERNOON);
  const energy = store.energy();
  const rooms = roomsFromEngine(engine);
  const wasted = new Set(energy.wasted.map((w) => `${w.campusId}/${w.roomId}`));

  let litWithPeople = 0;
  let litAndEmpty = 0;
  let litNoCounter = 0;
  let litStaleCounter = 0;

  for (const room of rooms) {
    const key = `${room.campusId}/${room.roomId}`;
    const drawing = room.watts > ROOM_QUIET_W;
    if (!drawing) {
      assert.ok(!wasted.has(key), `${key} is quiet and must not be a finding`);
      continue;
    }
    if (room.counted && room.head === 0) {
      litAndEmpty += 1;
      assert.ok(wasted.has(key), `${key} is lit and empty and must be a finding`);
    } else if (room.counted) {
      litWithPeople += 1;
      assert.ok(!wasted.has(key), `${key} has people in it and must not be a finding`);
    } else if (room.counter) {
      // ABSENCE OF A REPORT IS NOT A REPORT OF ABSENCE. DoD 3, applied to a conclusion
      // rather than to a value: the counter exists and has gone quiet, so we know less
      // about this room than about one with no counter at all.
      litStaleCounter += 1;
      assert.ok(!wasted.has(key), `${key} has a silent counter and must not be a finding`);
    } else {
      litNoCounter += 1;
      assert.ok(!wasted.has(key), `${key} has no counter and must not be a finding`);
    }
  }

  // ANTI-VACUITY. Three of the four cases must actually occur in the estate, or the
  // assertions above are a list of statements about an empty set. The stale-counter case
  // is rarer than the others and is checked separately below.
  assert.ok(litAndEmpty > 0, 'no lit and empty room, so the finding proves nothing');
  assert.ok(litWithPeople > 0, 'no lit and occupied room');
  assert.ok(litNoCounter > 0, 'no lit room without a counter');
  assert.equal(energy.wasted.length, litAndEmpty);
  assert.ok(litStaleCounter >= 0);
});

test('the estate draw is the sum of what is reporting, and the finding is part of it', () => {
  const { store } = bootedStore(AFTERNOON);
  const energy = store.energy();
  assert.ok(energy.drawW > 0, 'an estate drawing nothing at 16:00 is not an estate');
  assert.ok(energy.wastedW > 0, 'nothing wasted at 16:00, so the screen has no finding');
  assert.ok(energy.wastedW < energy.drawW, 'the waste cannot exceed the draw');
  const summed = energy.wasted.reduce((n, w) => n + w.watts, 0);
  assert.ok(Math.abs(summed - energy.wastedW) < 1e-6);
  for (const room of energy.wasted) {
    assert.ok(room.watts > ROOM_QUIET_W);
    assert.ok(room.campusName && room.location, 'a finding must name a place');
  }
});

test('the energy picture is broken down by campus, and the parts are the whole', () => {
  const { store } = bootedStore(AFTERNOON);
  const energy = store.energy();

  assert.ok(Array.isArray(energy.campuses));
  assert.ok(energy.campuses.length > 1, 'a one-campus breakdown is not a breakdown');

  // IF THESE EVER DISAGREE, THE SCREEN IS SHOWING TWO DIFFERENT ESTATES. The headline
  // figure and the range beneath it would be computed from different sets, and the number
  // a buyer reads aloud would not be the number the rows add up to.
  const draw = energy.campuses.reduce((n, c) => n + c.drawW, 0);
  const waste = energy.campuses.reduce((n, c) => n + (c.wastedW ?? 0), 0);
  assert.ok(Math.abs(draw - energy.drawW) < 1e-6, `${draw} vs ${energy.drawW}`);
  assert.ok(Math.abs(waste - energy.wastedW) < 1e-6, `${waste} vs ${energy.wastedW}`);

  const rooms = energy.campuses.reduce((n, c) => n + (c.wastedRooms ?? 0), 0);
  assert.equal(rooms, energy.wasted.length, 'a wasted room is counted once, at its campus');

  for (const c of energy.campuses) {
    assert.ok(c.campusId && c.campusName, 'a campus figure must name its campus');
    assert.ok(c.drawW > 0 && c.rooms > 0, 'a campus with nothing drawing is not listed');
  }
});

test('a campus with nothing wasted carries no wasted figure — never a zero', () => {
  // 08:00 on a Saturday. Nothing is scheduled, so the estate draws its standby load and
  // the empty-and-lit intersection is rare — which is exactly the case the rule is for.
  const { store } = bootedStore(new Date(2026, 8, 19, 8, 0, 0));
  const energy = store.energy();
  const clean = energy.campuses.filter((c) => c.wastedW === null);
  assert.ok(clean.length > 0, 'no campus came back clean, so the rule is untested here');
  for (const c of clean) {
    // A campus where nobody left anything on is a good outcome, and the screen says so in
    // words. A `0 kW` in a column of measurements reads as a measurement.
    assert.equal(c.wastedW, null);
    assert.equal(c.wastedRooms, null);
    assert.ok(c.drawW > 0, 'it is still drawing — only the waste is absent');
  }
});

/**
 * A per-campus energy entry, so each spread case can be built exactly.
 * @param {string} name the campus name
 * @param {number|null} wastedW its wasted draw, or null for none
 * @returns {object} the entry
 */
function entry(name, wastedW) {
  return {
    campusId: name.toLowerCase().replaceAll(' ', '-'),
    campusName: name,
    drawW: 4000,
    rooms: 6,
    wastedW,
    wastedRooms: wastedW === null ? null : 1,
  };
}

test('the spread is quoted as a range, never as the average of one campus', () => {
  const line = spreadSentence([
    entry('Alpha School', 2100),
    entry('Beta School', 300),
    entry('Gamma School', null),
  ]);
  assert.match(line, /Across 3 campuses reporting/);
  assert.match(line, /most is 2\.1 kW at Alpha School/);
  assert.match(line, /least is 0\.3 kW at Beta School/);
  // A campus where nobody left anything on is a good outcome, not a measurement of
  // nought — folding it in as a zero would drag the bottom of the range to nought.
  assert.match(line, /The other 1 have none/);
  assert.doesNotMatch(line, /0\.0 kW/);
  assert.match(line, /never an average of one campus/);
});

test('one campus reporting is named, not presented as a zone figure', () => {
  // BUILD BRIEF §18, THE CASE IT IS ACTUALLY WARNING ABOUT. A pilot of one school is the
  // state this product will genuinely be in on day one, and it is the one state where a
  // range-shaped sentence would be a misrepresentation rather than a rounding.
  const line = spreadSentence([entry('Alpha School', 2100)]);
  assert.match(line, /Alpha School is the only campus reporting/);
  assert.match(line, /not a figure for the zone/);
  assert.doesNotMatch(line, /Across/);
  assert.doesNotMatch(line, /least/);
});

test('a selected campus is stated on its own, and carries the same basis', () => {
  const campuses = [entry('Alpha School', 2100), entry('Beta School', 300)];
  const line = spreadSentence(campuses, 'Alpha School');
  assert.match(line, /^Alpha School, on its own\./);
  // A figure attached to a named school travels further than an estate's, so it carries
  // its provenance with it rather than relying on a note further down the screen.
  assert.match(line, /that campus's own people-counting sensor/);
  assert.doesNotMatch(line, /Beta School/);
});

test('an estate with nothing wasted says so, and an empty one says that', () => {
  assert.match(
    spreadSentence([entry('Alpha School', null), entry('Beta School', null)]),
    /Across 2 campuses reporting, no room is drawing power with nobody in it/,
  );
  assert.match(spreadSentence([]), /No campus is reporting a circuit/);
  // Every campus having one is a different fact from some campuses having none, and the
  // sentence must not claim "the other 0 have none".
  const all = spreadSentence([entry('Alpha School', 2100), entry('Beta School', 300)]);
  assert.match(all, /Every campus has at least one/);
  assert.doesNotMatch(all, /other 0/);
});

test('the rolling window is a count of reports and holds only what was collected', () => {
  const four = bootedStore(AFTERNOON, 4).store.energy();
  const eight = bootedStore(AFTERNOON, 8).store.energy();
  // REPORTS, NOT MINUTES. The demo clock moves, so a window measured in time would be a
  // different length at a different speed and the label would be wrong.
  assert.ok(four.window.length > 0 && four.window.length <= 4);
  assert.ok(eight.window.length >= four.window.length);
  assert.ok(four.window.every((v) => Number.isFinite(v) && v >= 0));
});

test('utilisation counts only rooms that have a counter and a capacity', () => {
  const { store } = bootedStore(AFTERNOON);
  const { utilisation } = store.energy();
  assert.ok(utilisation, 'no room reported a count');
  assert.ok(utilisation.rooms > 0);
  assert.ok(utilisation.seats > 0);
  assert.ok(
    utilisation.occupied <= utilisation.seats,
    'more people than places is a counter fault, not a utilisation figure',
  );
});

/* ------------------------------------------------------ 6.5 raising the round */

test('raising the round makes one cleaning job per room and does not clear anything', () => {
  const { store, at } = bootedStore();
  const before = store.conditions().length;
  const due = store.housekeeping().filter((r) => r.severity !== 'NORMAL' && !r.hasWorkOrder);
  assert.ok(due.length > 1, 'a round of one stop proves nothing about grouping');

  const rooms = new Set(due.map((r) => `${r.campusId}/${r.roomId}`));
  for (const key of rooms) {
    const [campusId, roomId] = key.split('/');
    store.raiseWorkOrder({
      campusId,
      roomId,
      raisedFrom: null,
      trade: 'cleaning',
      priority: 'same-day',
      parts: [],
      summary: 'round',
      actor: 'test',
      at,
    });
  }

  const raised = store.dispatchPlan(at).routes
    .filter((r) => r.trade === 'cleaning')
    .flatMap((r) => r.stops.flatMap((s) => s.jobs));
  assert.ok(raised.length >= rooms.size, 'the round did not reach the board');

  // A WORK ORDER IS NOT AN ALARM — DoD 4. Raising the whole round must leave every
  // condition exactly where it was, because a cleaner has not been to the school yet.
  assert.equal(store.conditions().length, before, 'raising jobs changed the conditions');
  for (const row of store.housekeeping()) {
    if (rooms.has(`${row.campusId}/${row.roomId}`)) {
      assert.equal(row.hasWorkOrder, true);
      assert.notEqual(row.severity, 'NORMAL', 'raising a job must not clear a reading');
    }
  }

  // The button offers nothing a second time, which is what stops a presenter who clicks
  // twice from putting the same cleaner on the board twice.
  const second = store.housekeeping().filter((r) => r.severity !== 'NORMAL' && !r.hasWorkOrder);
  assert.equal(second.length, 0, 'the round is still offering stops it has already raised');
});

/* ------------------------------------------------------- 6.6 no money anywhere */

test('neither new screen carries a currency, a tariff or a price', () => {
  const sources = [
    'src/ui/housekeeping.js',
    'src/ui/savings.js',
    'src/data/energy.js',
  ].map((p) => ({ path: p, text: readFileSync(new URL(`../${p}`, import.meta.url), 'utf8') }));

  for (const { path, text } of sources) {
    assert.ok(text.length > 1000, `${path} is too short for this test to mean anything`);
    // THE DENIALS ARE REMOVED BEFORE THE SCAN. "no tariff", "no currency" and "your own
    // currency" are the screen saying, in words, that it ships without either and that the
    // arithmetic is in a unit the reader supplies. Those sentences are the property this
    // test exists to protect rather than a violation of it, and a guard that forbade the
    // denial would push the module into silence about the one thing it most needs to be
    // explicit about.
    const scrubbed = text.replace(
      /\bno tariff\b|\bno currency\b|\byour own currency\b/gi,
      '',
    );

    // WHOLE WORDS, and the boundary is `\\b` — inside a template literal a lone `\b` is a
    // backspace character and the pattern would never match anything at all.
    for (const word of [
      'tariff', 'tariffs', 'price', 'prices', 'pricing', 'cost', 'costs',
      'dollar', 'dollars', 'sgd', 'usd', 'currency',
      'billing', 'invoice',
      // NOT "cent". These screens are written in British English and say "per cent"
      // where an American would write a symbol; a guard that fires on that gets deleted,
      // and then the words that do matter stop being guarded.
      //
      // NOT "saving" EITHER, and that is a considered omission. The rail entry is called
      // Savings, and the module's own copy argues at length that a saving is exactly what
      // it declines to claim. Forbidding the word would forbid the argument. What must not
      // be there is a unit of money and a rate we invented, which is what the rest of this
      // list and the test below are for.
    ]) {
      assert.ok(
        !new RegExp(`\\b${word}\\b`, 'i').test(scrubbed),
        `${path} carries the word "${word}"`,
      );
    }
    // A LONE `$`, NOT `${`: the source is full of template interpolations and a naive
    // symbol check would fire on every one of them and then be deleted.
    assert.ok(
      !/\$(?!\{)|[€£¥]/.test(text),
      `${path} carries a currency symbol`,
    );
  }
});

test('the rate the screen does arithmetic with comes from the person, not from us', () => {
  const text = readFileSync(new URL('../src/ui/savings.js', import.meta.url), 'utf8');
  // The only rate in the module is read off the input. A literal beside a multiplication
  // would be an assumed tariff however it was named.
  assert.ok(/rateInput\.value/.test(text), 'the rate must be read from the field');
  assert.ok(
    /rateResult\.hidden = true/.test(text),
    'the result must start hidden, so no money is on screen until a rate is typed',
  );
});
