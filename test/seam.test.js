/**
 * seam.test.js — one transport for both data sources, and the store cannot tell them apart.
 *
 * **BOTH SOURCES ARE THE API'S NOW** (broker-fed-both-modes). The store tests run the API's own
 * stream module (`api/sourceHub.js`) into the page's own bus and store, parsing the event-stream
 * frames exactly as the browser receives them — so what they prove about the store is what the
 * store does with what the API actually sends.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createBus } from '../src/app/bus/bus.js';
import { createStore } from '../src/app/store.js';
import { createApiTransport } from '../src/app/transport/apiTransport.js';
import { missingOperations, TRANSPORT_OPERATIONS } from '../src/app/transport/Transport.js';
import { MODE, MODE_CHOICES, isMode, modeChoice } from '../src/app/transport/modes.js';
import { sourceSentence, sourceWord } from '../src/app/source.js';
import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { campusForPlan } from '../src/data/roster.js';
import { STATUS } from '../src/platform/rollup.js';
import { TABS, isTab, DEFAULT_TAB } from '../src/ui/tabs.js';
import * as router from '../src/app/router.js';
import { createSourceHub } from '../api/sourceHub.js';

const START = Date.UTC(2026, 8, 22, 23, 0, 0);
const INTERVAL = 600_000;

/**
 * The API's Demo source, streaming into a page's bus and store.
 * @returns {object} the pieces, and `report(at)` — one reporting window through the hub
 */
function served() {
  const bus = createBus();
  const store = createStore({ bus });
  const platform = createPlatform({ seed: 7, intervalMs: INTERVAL, startMs: START });
  for (const planId of installedPlans()) platform.install(campusForPlan(planId), packageFor(planId));
  const hub = createSourceHub({
    name: 'demo', platform, store: null, producer: 'generator', log: () => {}, now: () => START,
  });
  // THE BROWSER'S SIDE OF THE STREAM: event-stream frames, parsed as EventSource would.
  hub.attach({ headers: {}, on: () => {} }, {
    writeHead() {},
    write(text) {
      for (const block of text.split('\n\n')) {
        const data = block.split('\n').find((l) => l.startsWith('data: '));
        if (data) bus.publish(JSON.parse(data.slice(6)));
      }
    },
  });
  for (const id of platform.installed()) store.describe({ ...platform.registryOf(id), visits: platform.visits(id) });

  /** One reporting window, as the API runs it: produce, ingest, sweep — all through the hub. */
  async function report(at) {
    for (const r of platform.produce(at)) {
      const judged = platform.ingest(r);
      if (judged) hub.ingested(judged, r.quality);
    }
    await hub.swept(platform.sweep(at));
    store.flush();
  }
  return {
    bus, store, platform, hub, report,
  };
}

/**
 * A fetch that records what the transport asked and answers like the API.
 * @returns {{calls: Array<object>, fetchImpl: Function}} the fake
 */
function fakeApi() {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    const body = url.includes('/api/config')
      ? { source: { sourceLine: 'x', clock: { nowMs: 1000, speed: 60 }, refusedCommands: [] }, schools: [] }
      : { ok: true };
    return { ok: true, status: 200, json: async () => body, text: async () => '' };
  };
  return { calls, fetchImpl };
}

test('one transport satisfies the interface, for either source', () => {
  for (const source of ['demo', 'live']) {
    const t = createApiTransport({
      bus: createBus(), base: '', source, schedule: () => 0, cancel: () => {}, nowMs: () => START,
    });
    assert.deepEqual(missingOperations(t), [], `the ${source} transport is incomplete`);
    for (const op of TRANSPORT_OPERATIONS) assert.equal(typeof t[op], 'function');
    assert.equal(t.describe().mode, source);
    assert.equal(typeof t.clock, 'function');
  }
});

test('every request names its source, and a write carries the reader\'s token', async () => {
  const { calls, fetchImpl } = fakeApi();
  const real = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    const t = createApiTransport({
      bus: createBus(), base: '', source: 'live', schedule: () => 0, cancel: () => {}, nowMs: () => START, bearer: async () => 'tok-1',
    });
    await t.command({ name: 'acknowledge', args: { alarmId: 'a-1' }, actor: 'Duty Engineer', at: 0 });
    await t.snapshot();
    await t.history({ schoolId: 's', fromMs: 0, toMs: 1 });
    assert.ok(calls.every((c) => /[?&]source=live(&|$)/.test(c.url)), calls.map((c) => c.url).join(' '));
    const command = calls.find((c) => c.url.startsWith('/api/command'));
    assert.equal(JSON.parse(command.init.body).source, 'live');
    assert.equal(command.init.headers.Authorization, 'Bearer tok-1');
  } finally {
    globalThis.fetch = real;
  }
});

test('the demonstration\'s clock is the server\'s, advanced by the host between fetches', async () => {
  const { fetchImpl } = fakeApi();
  const real = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  // No EventSource under node: the start stops after the config it needs.
  const realES = globalThis.EventSource;
  globalThis.EventSource = class { addEventListener() {} close() {} };
  let host = 5000;
  try {
    const t = createApiTransport({
      bus: createBus(), base: '', source: 'demo', schedule: () => 0, cancel: () => {}, nowMs: () => host,
    });
    await t.start({});
    host += 1000; // one real second
    assert.deepEqual(t.clock(), { nowMs: 1000 + 60_000, speed: 60 });
  } finally {
    globalThis.fetch = real;
    globalThis.EventSource = realES;
  }
});

test('there are two data sources and both describe themselves', () => {
  assert.equal(MODE_CHOICES.length, 2);
  for (const choice of MODE_CHOICES) {
    assert.ok(isMode(choice.id));
    assert.ok(choice.label.length > 0, 'a mode with no label cannot be stated as a word');
    assert.ok(choice.description.length > 20, 'a mode that does not explain itself');
    assert.equal(modeChoice(choice.id), choice);
  }
  assert.throws(() => modeChoice('sim'), /not a data source/);
});

test('live offers no speed control and no control board', () => {
  const live = modeChoice(MODE.LIVE);
  assert.equal(live.canSetSpeed, false, 'a live feed at sixty times real time is a lie');
  assert.equal(live.board, false, 'the board injects into a generator live does not run');
  assert.equal(modeChoice(MODE.DEMO).canSetSpeed, true);
  assert.equal(modeChoice(MODE.DEMO).board, true);
});

test('the source sentence is composed once and says what it is', () => {
  const demoLine = sourceSentence({
    mode: MODE.DEMO, connected: true, reported: true, host: null, depth: null,
  });
  assert.match(demoLine, /driven by the control board/, 'the demonstration sentence lost its producer');
  assert.doesNotMatch(demoLine, /simulat|generated|no sensor/i, 'the sentence captions the product as simulated');
  assert.match(demoLine, /has not yet said how much history/);
  assert.doesNotMatch(demoLine, /no store|in memory/i, 'the sentence implies the API can run without its store');

  const liveLine = sourceSentence({
    mode: MODE.LIVE, connected: true, reported: true, host: 'uat-host', depth: '30 days',
  });
  assert.match(liveLine, /API/);
  assert.match(liveLine, /uat-host/);
  assert.match(liveLine, /30 days/);

  // WHEN THE API HAS SPOKEN, ITS SENTENCE IS THE BODY, VERBATIM, with the stream's state first.
  const served = 'Readings are read from the API, which takes them from devices.';
  assert.equal(sourceSentence({
    mode: MODE.LIVE, connected: true, reported: true, host: 'h', depth: null, served,
  }), served);
  assert.ok(sourceSentence({
    mode: MODE.LIVE, connected: false, reported: true, host: 'h', depth: null, served,
  }).startsWith('The stream has stopped'));
});

test('a stopped stream says so before it says anything else', () => {
  const line = sourceSentence({
    mode: MODE.LIVE, connected: false, reported: true, host: 'h', depth: 'd',
  });
  assert.ok(
    line.startsWith('The stream has stopped'),
    'the most important fact about a frozen screen was not the first thing it said',
  );
  assert.match(sourceWord({
    mode: MODE.LIVE, connected: false, reported: true, host: 'h', depth: 'd',
  }), /stream stopped/);
});

test('the clock line names the data source, and the host in live', () => {
  for (const choice of MODE_CHOICES) {
    const word = sourceWord({
      mode: choice.id, connected: true, reported: true, host: 'uat-host', depth: null,
    });
    assert.ok(word.startsWith(choice.label), `the ${choice.id} word does not lead with the source's name: "${word}"`);
  }
  assert.match(sourceWord({
    mode: MODE.LIVE, connected: true, reported: true, host: 'uat-host', depth: null,
  }), /uat-host/);
  assert.doesNotMatch(
    sourceWord({ mode: MODE.DEMO, connected: true, reported: true, host: null, depth: null }),
    /·/,
    'a demonstration source that is delivering carries a state it does not have',
  );
  assert.match(
    sourceWord({ mode: MODE.DEMO, connected: true, reported: false, host: null, depth: null }),
    /waiting for the first report/,
  );
});

test('the store holds nothing it was not told', () => {
  const { store } = served();
  // Described but never reported: structure known, nothing reported.
  assert.ok(store.schools().length > 0);
  assert.equal(store.devices().size, 0);
  for (const campusId of store.schools()) {
    assert.equal(store.rollUp(campusId).school.status, STATUS.NO_DATA);
  }
});

test('one window from the API reaches the store as envelopes', async () => {
  const { store, platform, report } = served();
  await report(START);
  const expected = [...platform.devices().values()].filter((d) => d.last !== null).length;
  assert.ok(expected > 0);
  assert.equal(store.devices().size, expected, 'the store did not receive one entry per reading');
  for (const held of store.devices().values()) {
    assert.equal(held.quality, 'simulated', 'a reading arrived without stating its quality');
    assert.ok(held.values !== null);
  }
  assert.equal(store.stream().reported, true);
});

test('a silenced device reaches the store as silence, not as a reading', async () => {
  const { store, platform, report } = served();
  await report(START);
  const [topic] = [...store.devices().keys()];
  platform.apply({ name: 'silenceDevice', args: { topic }, actor: 'Duty Engineer', at: START });
  const before = store.deviceAt(topic).values;
  for (let i = 1; i <= 5; i += 1) await report(START + i * INTERVAL);
  const after = store.deviceAt(topic);
  assert.deepEqual(after.values, before, 'a silent device published a new reading');
  assert.ok(after.missedReports >= 5, 'the store did not count the missed reports');
});

test('the store never sums alarms and work orders', async () => {
  const { store, report } = served();
  for (let i = 0; i < 24; i += 1) await report(START + i * INTERVAL);
  const c = store.counts(START + 24 * INTERVAL);
  assert.ok('alarmsActive' in c && 'workOpen' in c);
  assert.ok(!('total' in c), 'the store offered a figure that could only be a sum');
});

/**
 * A second screen opening on a hub that has been running: its own bus and store, fed by the
 * frames `attach` writes, with the ids those frames carry.
 * @param {object} hub the source's hub
 * @param {object} platform its platform
 * @param {number} [lastEventId] the id a resuming EventSource would send
 * @returns {{store: object, ids: number[]}} what the screen holds
 */
function openScreen(hub, platform, lastEventId) {
  const bus = createBus();
  const store = createStore({ bus, receivedAt: () => START });
  for (const id of platform.installed()) store.describe({ ...platform.registryOf(id), visits: platform.visits(id) });
  const ids = [];
  hub.attach({ headers: lastEventId ? { 'last-event-id': String(lastEventId) } : {}, on: () => {} }, {
    writeHead() {},
    write(text) {
      for (const block of text.split('\n\n')) {
        const id = block.split('\n').find((l) => l.startsWith('id: '));
        if (id) ids.push(Number(id.slice(4)));
        const data = block.split('\n').find((l) => l.startsWith('data: '));
        if (data) bus.publish(JSON.parse(data.slice(6)));
      }
    },
  });
  store.flush();
  return { store, ids };
}

test('a screen opened between reports draws what the API holds, and times none of it', async () => {
  const { store, platform, hub, report } = served();
  await report(START);
  const [topic] = [...store.devices().keys()];
  platform.apply({ name: 'silenceDevice', args: { topic }, actor: 'Duty Engineer', at: START });
  for (let i = 1; i <= 4; i += 1) await report(START + i * INTERVAL);

  const later = openScreen(hub, platform).store;
  assert.equal(later.devices().size, store.devices().size, 'a screen opened late does not hold every device');
  assert.equal(later.deviceAt(topic).missedReports, store.deviceAt(topic).missedReports, 'a silent device came back as reporting');
  assert.equal(later.alarms().length, store.alarms().length, 'the ledger is not in the picture');
  assert.equal(later.stream().tick, store.stream().tick, 'the picture does not carry the tick');
  for (const held of later.devices().values()) {
    assert.equal(held.deliveredMs, null, 'a report released before the screen opened was timed as a delivery');
  }
});

test('a device removed since it reported is not brought back by the picture', async () => {
  const { platform, hub, report } = served();
  await report(START);
  const campusId = platform.installed()[0];
  const device = platform.registryOf(campusId).devices[0];
  const removed = platform.apply({
    name: 'removeDevice', args: { campusId, deviceId: device.id }, actor: 'Duty Engineer', at: START,
  });
  assert.equal(removed.ok, true, removed.sentence);
  assert.equal(openScreen(hub, platform).store.deviceAt(device.topic), null, 'the removed device was replayed');
});

test('a screen resuming inside the ring gets the gap; one from before a restart gets the picture', async () => {
  const { platform, hub, report } = served();
  await report(START);
  const first = openScreen(hub, platform);
  const resumeFrom = first.ids.at(-1);
  assert.ok(resumeFrom > 0, 'the picture does not say where the screen resumes from');
  await report(START + INTERVAL);

  const resumed = openScreen(hub, platform, resumeFrom);
  assert.ok(resumed.ids.length > 0 && resumed.ids.every((id) => id > resumeFrom), 'the resume replayed what the screen already had');

  const stranger = openScreen(hub, platform, 10 ** 9).store;
  assert.ok(stranger.devices().size > 0, 'a screen from before a restart was sent nothing');
});

test('clearing the store leaves it holding nothing, not holding zeros', async () => {
  const { store, report } = served();
  await report(START);
  assert.ok(store.devices().size > 0);
  store.clear();
  assert.equal(store.devices().size, 0);
  assert.equal(store.schools().length, 0);
  assert.equal(store.stream().reported, false);
  assert.equal(store.stream().at, null);
});

test('the workspace declares exactly four areas', () => {
  assert.equal(TABS.length, 4);
  assert.ok(isTab(DEFAULT_TAB));
  assert.equal(isTab('housekeeping'), false);
  for (const t of TABS) {
    assert.ok(t.question.endsWith('?'), `area "${t.id}" has no question`);
  }
});

test('the address round-trips a selection', () => {
  const selection = {
    ...router.EMPTY,
    tab: 'operations',
    mode: MODE.LIVE,
    school: 'some-school',
    block: 'block-a',
    room: 'a1-05-washroom',
    device: null,
    panel: 'calendar',
  };
  assert.deepEqual(router.parse(router.stringify(selection)), selection);
});

test('a room without a school is not a place', () => {
  const parsed = router.parse('?room=a1-05-washroom&block=block-a');
  assert.equal(parsed.room, null);
  assert.equal(parsed.block, null);
});

test('an address from a stranger cannot put arbitrary text on screen', () => {
  const parsed = router.parse('?school=<script>alert(1)</script>&tab=../../etc');
  assert.equal(parsed.school, null);
  assert.equal(parsed.tab, DEFAULT_TAB);
});

test('the altitude is derived from the selection, never stored beside it', () => {
  assert.equal(router.altitudeOf(router.EMPTY), router.ALTITUDE.ESTATE);
  assert.equal(
    router.altitudeOf({ ...router.EMPTY, school: 's' }),
    router.ALTITUDE.SCHOOL,
  );
  assert.equal(
    router.altitudeOf({ ...router.EMPTY, school: 's', room: 'r' }),
    router.ALTITUDE.ROOM,
  );
});

test('going up an altitude keeps the school and drops the room, then the block', () => {
  const room = {
    ...router.EMPTY, school: 's', block: 'block-a', level: '2', room: 'r', device: 'd',
  };
  // Room -> block: the floor is kept, so the reader lands where they were.
  const block = router.up(room);
  assert.equal(block.school, 's');
  assert.equal(block.block, 'block-a');
  assert.equal(block.level, '2');
  assert.equal(block.room, null);
  assert.equal(block.device, null);
  // Block -> school: the block and its floor go together.
  const school = router.up(block);
  assert.equal(school.school, 's');
  assert.equal(school.block, null);
  assert.equal(school.level, null);
  // School -> island.
  assert.equal(router.up(school).school, null);
});

