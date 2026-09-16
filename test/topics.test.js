/**
 * topics.test.js — the topic contract. Task 3.4.
 *
 * The ordering rule is the commercial argument, so it is asserted rather than assumed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ROLLUP_WILDCARD,
  TOPIC_ROOT,
  alarmTopicFor,
  assertIdentifier,
  assetTopicFor,
  consumableTopicFor,
  occupancyTopicFor,
  parseTopic,
  topicFor,
  workOrderTopicFor,
} from '../src/data/taxonomy.js';

const SCHOOL = 'sz-ges';
const BUILDING = 'blk-a';
const ROOM = 'wr-a202';

/** Does a topic match an MQTT-style wildcard subscription? */
function matches(wildcard, topic) {
  const w = wildcard.split('/');
  const t = topic.split('/');
  for (let i = 0; i < w.length; i += 1) {
    if (w[i] === '#') return true;
    if (i >= t.length) return false;
    if (w[i] !== '+' && w[i] !== t[i]) return false;
  }
  return w.length === t.length;
}

test('every pattern round trips through build and parse', () => {
  const cases = [
    [topicFor({ schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM, type: 'washroom-air' }),
      'telemetry'],
    [occupancyTopicFor({ schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM }), 'occupancy'],
    [consumableTopicFor({ schoolId: SCHOOL, deviceId: 'disp-a202-soap' }), 'consumable'],
    [assetTopicFor({ schoolId: SCHOOL, assetId: 'pump-roof-01' }), 'asset'],
    [alarmTopicFor({ schoolId: SCHOOL }), 'alarm'],
    [workOrderTopicFor({ schoolId: SCHOOL }), 'workorder'],
  ];
  for (const [topic, expected] of cases) {
    const parsed = parseTopic(topic);
    assert.ok(parsed, `${topic} should parse`);
    assert.equal(parsed.pattern, expected);
    assert.equal(parsed.parts.schoolId, SCHOOL);
  }
});

test('the canonical telemetry topic names school and building before type', () => {
  const topic = topicFor({
    schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM, type: 'washroom-air',
  });
  assert.equal(topic, `${TOPIC_ROOT}/${SCHOOL}/${BUILDING}/${ROOM}/sensor/washroom-air`);

  const s = topic.split('/');
  assert.ok(s.indexOf(SCHOOL) < s.indexOf('washroom-air'), 'school precedes type');
  assert.ok(s.indexOf(BUILDING) < s.indexOf('washroom-air'), 'building precedes type');
});

test('the rollup wildcard reaches every pattern', () => {
  const topics = [
    topicFor({ schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM, type: 'water-flow' }),
    occupancyTopicFor({ schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM }),
    consumableTopicFor({ schoolId: SCHOOL, deviceId: 'disp-a202-soap' }),
    assetTopicFor({ schoolId: SCHOOL, assetId: 'pump-roof-01' }),
    alarmTopicFor({ schoolId: SCHOOL }),
    workOrderTopicFor({ schoolId: SCHOOL }),
  ];
  for (const t of topics) {
    assert.ok(matches(ROLLUP_WILDCARD, t), `${ROLLUP_WILDCARD} should reach ${t}`);
  }
});

test('adding a campus needs no new subscription', () => {
  // The whole of DoD 2, at the transport layer.
  for (const school of ['sz-ges', 'sz-amks', 'sz-rmps', 'sz-newly-onboarded']) {
    const t = topicFor({
      schoolId: school, buildingId: 'blk-b', roomId: 'rm-204', type: 'light-presence',
    });
    assert.ok(matches(ROLLUP_WILDCARD, t));
  }
});

test('room telemetry and room occupancy cannot be confused', () => {
  const telemetry = topicFor({
    schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM, type: 'washroom-air',
  });
  const occupancy = occupancyTopicFor({
    schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM,
  });
  assert.notEqual(telemetry, occupancy);
  assert.equal(parseTopic(telemetry).pattern, 'telemetry');
  assert.equal(parseTopic(occupancy).pattern, 'occupancy');
});

test('no generated topic matches two patterns', () => {
  const generated = [
    topicFor({ schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM, type: 'water-flow' }),
    occupancyTopicFor({ schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM }),
    consumableTopicFor({ schoolId: SCHOOL, deviceId: 'disp-01' }),
    assetTopicFor({ schoolId: SCHOOL, assetId: 'pump-01' }),
    alarmTopicFor({ schoolId: SCHOOL }),
    workOrderTopicFor({ schoolId: SCHOOL }),
  ];
  const patterns = generated.map((t) => parseTopic(t).pattern);
  assert.equal(new Set(patterns).size, generated.length, 'each topic has its own pattern');
});

test('a type-first topic does not parse as telemetry', () => {
  // The shape a hierarchy would have if someone "tidied" it into type-first order.
  assert.equal(parseTopic('styl/fm/washroom-air/sz-ges/blk-a/wr-a202'), null);
});

test('an identifier containing the separator throws', () => {
  assert.throws(
    () => topicFor({
      schoolId: 'sz-ges/extra', buildingId: BUILDING, roomId: ROOM, type: 'water-flow',
    }),
    /not a legal identifier/,
  );
});

test('an uppercase identifier throws rather than forking a history series', () => {
  assert.throws(() => assertIdentifier('SZ-GES', 'schoolId'), /not a legal identifier/);
});

test('a reserved segment cannot be used as an identifier', () => {
  // Without this, a building called "asset" makes its topics ambiguous.
  assert.throws(() => assertIdentifier('asset', 'buildingId'), /reserved topic segment/);
  assert.throws(() => assertIdentifier('sensor', 'roomId'), /reserved topic segment/);
});

test('an unknown sensor type throws at topic construction', () => {
  assert.throws(
    () => topicFor({
      schoolId: SCHOOL, buildingId: BUILDING, roomId: ROOM, type: 'cctv-camera',
    }),
    /no sensor type/,
  );
});

test('parse returns null for foreign traffic rather than throwing', () => {
  // A wildcard subscriber will legitimately see topics it does not own.
  assert.equal(parseTopic('styl/other/thing'), null);
  assert.equal(parseTopic('not/a/topic/at/all'), null);
  assert.equal(parseTopic(''), null);
  assert.equal(parseTopic(undefined), null);
});
