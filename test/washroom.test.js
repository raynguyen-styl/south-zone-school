/**
 * washroom.test.js — Build Brief §13, and DoD 3 asked of the densest room on the campus.
 *
 * A washroom carries six of the twelve pilot sensor types, which makes it the room where
 * a silent controller does the most damage: a cluster that renders a dead cubicle sensor
 * as six available cubicles tells a supervisor to send nobody. That is the failure this
 * platform exists to prevent, so it is the first thing asserted here.
 *
 * The second thing is the contract. The cubicle payload shape was chosen because per-
 * cubicle devices cannot be addressed — and if that constraint ever stops holding, this
 * file should be the thing that notices.
 *
 * Tasks 2.1, 2.2, 2.3, 2.6, 2.7 and 2.8.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CLUSTER_PROVENANCE, CUBICLE_SENSING_BASIS, CUBICLE_SEVERITY, CUBICLE_WORD,
  DISPENSER_BASIS, DISPENSER_KINDS, cubicleCount, cubicleStates, dispenserLevels,
  lockedOut, quietPhrase,
} from '../src/data/washroom.js';
import { registryFor, roomsOfKind } from '../src/data/registry.js';
import { PILOT_CAMPUS_ID } from '../src/data/roster.js';
import { sensorTypeById } from '../src/data/taxonomy.js';

const SEED = 7;
const registry = registryFor(PILOT_CAMPUS_ID, SEED);
const washrooms = roomsOfKind(registry, 'washroom').filter((r) => r.instrumented);
const cubicleDeviceFor = (room) => registry.devices.find(
  (d) => d.roomId === room.id && d.type === 'cubicle-occupancy',
);
const gaugeFor = (room) => registry.devices.find(
  (d) => d.roomId === room.id && d.type === 'consumable-level',
);

test('the pilot campus has washrooms to cluster, in more than one block', () => {
  assert.ok(washrooms.length >= 3, `only ${washrooms.length} instrumented washrooms`);
  const blocks = new Set(washrooms.map((r) => r.blockId));
  assert.ok(blocks.size >= 2, 'a block-scoped view needs more than one block to scope to');
});

test('one washroom has exactly one cubicle controller, and it is addressable', () => {
  // THE CONSTRAINT THAT CHOSE THE PAYLOAD SHAPE. Two devices of the same type in one room
  // would share a topic, and the contract would stop identifying them. If this ever
  // fails, the design decision behind this whole capability has been reversed.
  for (const room of washrooms) {
    const mine = registry.devices.filter(
      (d) => d.roomId === room.id && d.type === 'cubicle-occupancy',
    );
    assert.equal(mine.length, 1, `${room.id} has ${mine.length} cubicle controllers`);
  }
  const topics = new Set(registry.devices.map((d) => d.topic));
  assert.equal(topics.size, registry.devices.length, 'every device address is unique');
});

test('a washroom reports four to eight cubicles, from its own capacity', () => {
  // Not a new number. `ROOM_KINDS` has given a washroom `capacity: [4, 8]` since it was
  // written, and four to eight cubicles is what that range was always describing.
  for (const room of washrooms) {
    const n = cubicleCount(cubicleDeviceFor(room));
    assert.ok(n >= 4 && n <= 8, `${room.id} has ${n} cubicles, outside 4–8`);
  }
});

test('every cubicle in the block is represented, not just a count', () => {
  // Build Brief §13: every cubicle, at a glance. A summary count is not that.
  for (const room of washrooms) {
    const device = cubicleDeviceFor(room);
    const states = cubicleStates(device, { engaged: 1 });
    assert.equal(states.length, cubicleCount(device));
    assert.deepEqual(
      states.map((c) => c.index),
      states.map((_, i) => i + 1),
      'cubicles are numbered from one, with no gaps',
    );
  }
});

test('a silent controller makes every cubicle no-report, and never vacant', () => {
  // ---- DoD 3, in the room where it matters most ----------------------------
  // A washroom drawn as fully available because its controller is dead is worse than no
  // washroom view at all: a supervisor reads it and sends nobody.
  for (const room of washrooms) {
    const states = cubicleStates(cubicleDeviceFor(room), null);
    assert.ok(states.length > 0, 'the cubicles do not disappear when the sensor does');
    for (const c of states) {
      assert.equal(c.state, 'no-report');
      assert.equal(c.word, 'NO REPORT');
      assert.equal(c.severity, 'STALE');
    }
    assert.equal(states.filter((c) => c.state === 'vacant').length, 0);
  }
});

test('a silent gauge reports no level at all, rather than zero', () => {
  // The same rule, one device over. There is no `level` key, so there is nothing a
  // template could print as 0%.
  for (const room of washrooms) {
    for (const d of dispenserLevels(gaugeFor(room), null)) {
      assert.equal(d.level, undefined, 'a dead gauge has no level, not a zero one');
      assert.equal(d.word, 'NO REPORT');
      assert.equal(d.severity, 'STALE');
    }
  }
});

test('every cubicle and dispenser states its condition as a word', () => {
  // DoD 5. A reviewer may be colour-blind and the pitch room's projector is not ours.
  for (const room of washrooms) {
    for (const c of cubicleStates(cubicleDeviceFor(room), { engaged: 2 })) {
      assert.ok(c.word && c.word.length > 0, 'a cubicle with no word is a colour alone');
      assert.equal(c.word, CUBICLE_WORD[c.state]);
      assert.equal(c.severity, CUBICLE_SEVERITY[c.state]);
    }
    for (const d of dispenserLevels(gaugeFor(room), { level_pct: 8 })) {
      assert.ok(d.word && d.word.length > 0);
    }
  }
});

test('a dispenser below its limit is worded, and the limit is the published one', () => {
  const room = washrooms[0];
  const gauge = gaugeFor(room);
  // 25% warn / 10% alarm, from `thresholds.js`. Read through the same table the
  // conditions use — a second phrasing of a threshold is a second threshold waiting to
  // disagree with the first.
  const low = dispenserLevels(gauge, { level_pct: 20 });
  const empty = dispenserLevels(gauge, { level_pct: 5 });
  const full = dispenserLevels(gauge, { level_pct: 95 });
  assert.ok(low.some((d) => d.severity === 'WARNING'), 'nothing warned at 20 per cent');
  assert.ok(empty.every((d) => d.severity === 'CRITICAL'), 'not everything critical at 5');
  assert.ok(full.every((d) => d.severity === 'NORMAL'), 'something warned at 95 per cent');
});

test('a washroom has three dispensers, named as a cleaner would name them', () => {
  const kinds = dispenserLevels(gaugeFor(washrooms[0]), { level_pct: 50 }).map((d) => d.kind);
  assert.deepEqual(kinds, [...DISPENSER_KINDS]);
  assert.equal(kinds.length, 3);
});

test('a lockout holds still across repaints and across replays', () => {
  // A maintenance state, not a reading. A cubicle that came back into service by itself
  // every few seconds is not a facility, it is a bug a viewer can watch happening.
  const device = cubicleDeviceFor(washrooms[0]);
  const a = [...lockedOut(device)];
  const b = [...lockedOut(device)];
  assert.deepEqual(a, b);
  const busy = cubicleStates(device, { engaged: 3 }).filter((c) => c.state === 'out-of-service');
  const quiet = cubicleStates(device, { engaged: 0 }).filter((c) => c.state === 'out-of-service');
  assert.deepEqual(busy.map((c) => c.index), quiet.map((c) => c.index));
});

test('a locked-out cubicle is never also counted as engaged', () => {
  // The count in the payload and the cubicles drawn can never disagree: an engaged total
  // that overran the available cubicles would silently overwrite a lockout.
  for (const room of washrooms) {
    const device = cubicleDeviceFor(room);
    const total = cubicleCount(device);
    const states = cubicleStates(device, { engaged: total + 5 });
    const locked = lockedOut(device);
    for (const c of states) {
      if (locked.has(c.index - 1)) assert.equal(c.state, 'out-of-service');
    }
    assert.equal(states.length, total, 'an overrun count cannot add cubicles either');
  }
});

test('the cluster states that it is generated, and says so in plain words', () => {
  // CLAUDE.md rule 1. This is the surface most likely to be read as a live operations
  // board, because it is modelled on one.
  assert.match(CLUSTER_PROVENANCE, /simulated/i);
  assert.match(CLUSTER_PROVENANCE, /no sensor is installed/i);
  assert.ok(CLUSTER_PROVENANCE.length > 60, 'a claim this short is a label, not a statement');
});

test('nothing in the washroom model uses a camera, and it says so', () => {
  assert.match(CUBICLE_SENSING_BASIS, /door contact/i);
  assert.match(CUBICLE_SENSING_BASIS, /passive infrared/i);
  assert.match(CUBICLE_SENSING_BASIS, /no camera/i);
  // And the taxonomy agrees, which is what stops the screen and the sensor model drifting.
  assert.doesNotMatch(sensorTypeById('cubicle-occupancy').measures, /camera|image|video/i);
  assert.match(DISPENSER_BASIS, /level/i);
});

test('the sensing basis declines duration, not merely omits it', () => {
  // The obvious rule — a cubicle engaged unusually long — is surveillance pointed at
  // children in a school toilet. The engine declines it explicitly; the basis on screen
  // says so, so a buyer who wants that feature is told no before they ask.
  assert.match(CUBICLE_SENSING_BASIS, /no rule keyed on how long/i);
});

test('a block with nothing wrong says so, rather than printing zeroes', () => {
  const one = quietPhrase(1);
  const many = quietPhrase(4);
  assert.match(one, /the washroom/);
  assert.match(many, /all 4 washrooms/);
  for (const phrase of [one, many]) {
    assert.doesNotMatch(phrase, /\b0\b/, 'zero is suppressed, not printed');
    assert.ok(phrase.length > 40, 'an empty state says what it means');
  }
});

test('the cluster derivation reaches a second campus with no code change', () => {
  // DoD 2, demonstrated rather than asserted: the same two functions, a different
  // registry, no branch anywhere on a campus id.
  const other = registryFor('gan-eng-seng-school', SEED);
  const rooms = roomsOfKind(other, 'washroom').filter((r) => r.instrumented);
  assert.ok(rooms.length > 0, 'the second campus has no washrooms to check');
  for (const room of rooms) {
    const device = other.devices.find(
      (d) => d.roomId === room.id && d.type === 'cubicle-occupancy',
    );
    assert.equal(cubicleStates(device, { engaged: 1 }).length, cubicleCount(device));
  }
});
