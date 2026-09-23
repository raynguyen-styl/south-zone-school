/**
 * seam.test.js — the two transports are one interface, and the store cannot tell them apart.
 *
 * **THE FAILURE THIS GUARDS IS SLOW.** Nothing breaks the day one transport grows an
 * operation the other lacks; a view starts calling it, works in the mode it was developed
 * in, and does nothing in the other. By the time anybody notices, the two modes are two
 * products. So the interface is asserted rather than assumed.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createBus } from '../src/app/bus/bus.js';
import { createStore } from '../src/app/store.js';
import { createDemoTransport } from '../src/app/transport/demoTransport.js';
import { createLiveTransport } from '../src/app/transport/liveTransport.js';
import { missingOperations, TRANSPORT_OPERATIONS } from '../src/app/transport/Transport.js';
import { MODE, MODE_CHOICES, isMode, modeChoice } from '../src/app/transport/modes.js';
import {
  sourceSentence, sourceChip, carriesDisclosure, NO_SENSOR_INSTALLED,
} from '../src/app/source.js';
import { STATUS } from '../src/platform/rollup.js';
import { TABS, isTab, DEFAULT_TAB } from '../src/ui/tabs.js';
import * as router from '../src/app/router.js';

const START = Date.UTC(2026, 8, 22, 23, 0, 0);
const INTERVAL = 600_000;

/**
 * A demonstration transport wired to a fresh bus and store.
 * @returns {object} the pieces
 */
function wired() {
  const bus = createBus();
  const store = createStore({ bus });
  const transport = createDemoTransport({
    bus, seed: 7, intervalMs: INTERVAL, startMs: START, emittedAt: () => START,
  });
  return { bus, store, transport };
}

test('both transports satisfy the one interface', () => {
  const { bus } = wired();
  const demo = createDemoTransport({
    bus, seed: 7, intervalMs: INTERVAL, startMs: START, emittedAt: () => START,
  });
  const live = createLiveTransport({
    bus, base: '', schedule: () => 0, cancel: () => {}, nowMs: () => START,
  });

  assert.deepEqual(missingOperations(demo), [], 'the demonstration transport is incomplete');
  assert.deepEqual(missingOperations(live), [], 'the live transport is incomplete');

  // NEITHER MAY GROW AN OPERATION THE OTHER LACKS. Extra members are allowed — the
  // demonstration transport has `step`, because only it decides when a report happens —
  // but everything in the contract has to be in both.
  for (const op of TRANSPORT_OPERATIONS) {
    assert.equal(typeof demo[op], 'function');
    assert.equal(typeof live[op], 'function');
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
  assert.ok(carriesDisclosure(demoLine), 'the demonstration sentence lost its disclosure');
  assert.match(demoLine, /generated in this browser/);
  assert.match(demoLine, /reports held in this tab/);

  const liveLine = sourceSentence({
    mode: MODE.LIVE, connected: true, reported: true, host: 'uat-host', depth: '30 days',
  });
  assert.match(liveLine, /API/);
  assert.match(liveLine, /uat-host/);
  assert.match(liveLine, /30 days/);
});

test('a stopped stream says so before it says anything else', () => {
  const line = sourceSentence({
    mode: MODE.LIVE, connected: false, reported: true, host: 'h', depth: 'd',
  });
  assert.ok(
    line.startsWith('The stream has stopped'),
    'the most important fact about a frozen screen was not the first thing it said',
  );
  assert.match(sourceChip({
    mode: MODE.LIVE, connected: false, reported: true, host: 'h', depth: 'd',
  }), /stream has stopped/);
});

/**
 * The chip IS the disclosure now, rather than a summary sitting above one.
 *
 * It used to name the mode and where it was connected — `Demo · in this browser` — while a
 * footer underneath carried the full sentence. That was one fact stated twice, in the two
 * regions that never leave the screen. The footer's sentence is now behind the chip, so the
 * chip has to carry what rule 1 requires on its own: who produced these numbers, and in live
 * which host served them.
 *
 * Which source is SELECTED is a different question, answered by the control in the rail
 * where a reader goes to change it. This test no longer asks the chip to answer it too.
 */
test('the chip carries the disclosure, not a summary of it', () => {
  for (const choice of MODE_CHOICES) {
    const chip = sourceChip({
      mode: choice.id, connected: true, reported: true, host: 'uat-host', depth: null,
    });
    assert.ok(
      chip.includes(NO_SENSOR_INSTALLED),
      `the ${choice.id} chip did not say that no sensor is installed`,
    );
  }
  assert.match(
    sourceChip({ mode: MODE.DEMO, connected: true, reported: true, host: null, depth: null }),
    /generated in this browser/i,
    'the demonstration chip did not name its producer',
  );
  assert.match(
    sourceChip({
      mode: MODE.LIVE, connected: true, reported: true, host: 'uat-host', depth: null,
    }),
    /uat-host/,
    'the live chip did not name the host that served the readings',
  );
});

test('the store holds nothing it was not told', async () => {
  const { store, transport } = wired();
  await transport.start({ onStatus: () => {}, onDescribe: (r) => store.describe(r) });

  // Described but never ticked: structure known, nothing reported.
  assert.ok(store.schools().length > 0);
  assert.equal(store.devices().size, 0);
  for (const campusId of store.schools()) {
    assert.equal(store.rollUp(campusId).school.status, STATUS.NO_DATA);
  }
});

test('one report through the seam reaches the store as envelopes', async () => {
  const { store, transport } = wired();
  await transport.start({ onStatus: () => {}, onDescribe: (r) => store.describe(r) });

  const out = transport.step(START);
  assert.ok(out.readings.length > 0);
  assert.equal(
    store.devices().size,
    out.readings.length,
    'the store did not receive one entry per reading',
  );

  for (const held of store.devices().values()) {
    assert.equal(held.quality, 'simulated', 'a reading arrived without stating its quality');
    assert.ok(held.values !== null);
  }
  assert.equal(store.stream().connected, true);
  assert.equal(store.stream().reported, true);
});

test('a silenced device reaches the store as silence, not as a reading', async () => {
  const { store, transport } = wired();
  await transport.start({ onStatus: () => {}, onDescribe: (r) => store.describe(r) });
  transport.step(START);

  const [topic] = [...store.devices().keys()];
  await transport.command({
    name: 'silenceDevice', args: { topic }, actor: 'Duty Engineer', at: START,
  });

  const before = store.deviceAt(topic).values;
  for (let i = 1; i <= 5; i += 1) transport.step(START + i * INTERVAL);

  const after = store.deviceAt(topic);
  assert.deepEqual(after.values, before, 'a silent device published a new reading');
  assert.ok(after.missedReports >= 5, 'the store did not count the missed reports');
});

test('the store never sums alarms and work orders', async () => {
  const { store, transport } = wired();
  await transport.start({ onStatus: () => {}, onDescribe: (r) => store.describe(r) });
  for (let i = 0; i < 24; i += 1) transport.step(START + i * INTERVAL);

  const c = store.counts(START + 24 * INTERVAL);
  assert.ok('alarmsActive' in c && 'workOpen' in c);
  assert.ok(!('total' in c), 'the store offered a figure that could only be a sum');
});

test('clearing the store leaves it holding nothing, not holding zeros', async () => {
  const { store, transport } = wired();
  await transport.start({ onStatus: () => {}, onDescribe: (r) => store.describe(r) });
  transport.step(START);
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

test('going up an altitude keeps the school and drops the room', () => {
  const room = {
    ...router.EMPTY, school: 's', block: 'block-a', room: 'r', device: 'd',
  };
  const school = router.up(room);
  assert.equal(school.school, 's');
  assert.equal(school.room, null);
  assert.equal(school.device, null);
  assert.equal(router.up(school).school, null);
});

test('onboarding through the seam is a command, and refuses a school with no package', async () => {
  const { store, transport } = wired();
  await transport.start({ onStatus: () => {}, onDescribe: (r) => store.describe(r) });

  const refused = await transport.command({
    name: 'onboard',
    args: { campusId: 'ang-mo-kio-primary' },
    actor: 'Estates Manager',
    at: START,
  });
  assert.equal(refused.ok, false);
  assert.match(refused.sentence, /data package/);
});
