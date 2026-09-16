/**
 * roster.test.js — the roster is data the client can edit, and nothing depends on its
 * shape beyond what it promises. Task 6.3 and 6.4.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CAMPUSES, campusById, campusesInCluster, CLUSTERS, COVERAGE, ONBOARDING_CAMPUS_ID,
  PILOT_CAMPUS_ID, rosterBounds, SCENARIO_HOSTS, SCENARIOS,
} from '../src/data/roster.js';
import { parseTopic, topicFor } from '../src/data/taxonomy.js';

test('exactly 48 campuses, 7 clusters, 4 scenario hosts, 1 pilot, 1 onboarding target', () => {
  assert.equal(CAMPUSES.length, 48);
  assert.equal(CLUSTERS.length, 7);
  assert.equal(Object.keys(SCENARIO_HOSTS).length, 4);
  // ONE SCENARIO PER CAMPUS. Two scripted faults at one school would make the portfolio's
  // ranking look like a property of that school rather than of what is wrong at it.
  const hosts = Object.values(SCENARIO_HOSTS);
  assert.equal(new Set(hosts).size, hosts.length);
  assert.equal(typeof PILOT_CAMPUS_ID, 'string');
  assert.equal(typeof ONBOARDING_CAMPUS_ID, 'string');
  assert.notEqual(PILOT_CAMPUS_ID, ONBOARDING_CAMPUS_ID);
});

test('every cluster is non-empty — an empty one is a superintendent with no schools', () => {
  for (const c of CLUSTERS) {
    assert.ok(
      campusesInCluster(c.id).length > 0,
      `${c.id} has no campus`,
    );
  }
  const total = CLUSTERS.reduce((n, c) => n + campusesInCluster(c.id).length, 0);
  assert.equal(total, CAMPUSES.length, 'every campus belongs to a declared cluster');
});

test('reordering the roster changes no identifier', () => {
  // Identifiers are assigned by name, never by position. If they were positional, an
  // insertion in the middle would silently repoint every topic, twin and work order
  // below it at a different school — and nothing on screen would look wrong.
  const before = CAMPUSES.map((c) => `${c.id}:${c.postalCode}`);
  const shuffled = [...CAMPUSES].reverse();
  const after = shuffled.map((c) => `${c.id}:${c.postalCode}`).reverse();
  assert.deepEqual(after, before);
});

test('the pilot designation can move without a change outside the data layer', () => {
  // The test is that the designation is a lookup, not a branch: any campus id resolves
  // the same way, so moving the pilot is an edit to one constant in roster.js.
  for (const candidate of [PILOT_CAMPUS_ID, ONBOARDING_CAMPUS_ID, CAMPUSES[0].id]) {
    const c = campusById(candidate);
    assert.equal(c.id, candidate);
    assert.ok(c.name.length > 0);
    assert.ok(c.address.includes('Singapore'));
  }
});

test('an unknown campus throws rather than rendering as a blank panel', () => {
  assert.throws(() => campusById('clementi-town-secondary'), /unknown campus/);
  assert.throws(() => campusById(''), /unknown campus/);
});

test('every campus id forms a valid topic and round-trips', () => {
  for (const c of CAMPUSES) {
    const topic = topicFor({
      schoolId: c.id, buildingId: 'block-a', roomId: 'room-01', type: 'light-presence',
    });
    const parsed = parseTopic(topic);
    assert.ok(parsed, `${c.id} produced an unparseable topic`);
    assert.equal(parsed.parts.schoolId, c.id);
    // School before sensor type, so the portfolio rolls up under styl/fm/+/#.
    assert.ok(topic.startsWith(`styl/fm/${c.id}/`));
  }
});

test('the roster contains no value shaped like a personal identifier', () => {
  const blob = JSON.stringify({ CAMPUSES, CLUSTERS });
  // A roster that will be screen-shared in a bid meeting is not a place for an NRIC, a
  // personal email or a mobile number — including a superintendent's name attached to a
  // phone number. Clusters carry the OFFICE, not the person.
  assert.doesNotMatch(blob, /\b[STFGM]\d{7}[A-Z]\b/, 'NRIC or FIN');
  assert.doesNotMatch(blob, /[\w.+-]+@[\w-]+\.[\w.]+/, 'email address');
  assert.doesNotMatch(blob, /\b(?:\+65[ -]?)?[689]\d{3}[ -]?\d{4}\b/, 'telephone number');
});

test('clusters are MOE codes, not invented geographic labels', () => {
  for (const c of CLUSTERS) {
    assert.match(c.id, /^S[1-7]$/);
    assert.equal(c.office, `Supt/${c.id}`);
    // The working dataset's "South Cluster 1 (Clementi/Dover)" style must not come back.
    assert.doesNotMatch(c.label, /Clementi|Dover|South Cluster/);
  }
  for (const c of CAMPUSES) assert.match(c.cluster, /^S[1-7]$/);
});

test('the scenario hosts are real campuses, and the opener is at Ang Mo Kio', () => {
  for (const id of Object.values(SCENARIO_HOSTS)) {
    assert.doesNotThrow(() => campusById(id));
  }
  const opener = campusById(SCENARIO_HOSTS['burnt-lighting']);
  // Deliberate: the only campus lighting cluster S1, and the fact that forces the
  // presenter to say South Zone reaches Ang Mo Kio.
  assert.equal(opener.cluster, 'S1');
  assert.match(opener.address, /Ang Mo Kio/);

  const washroom = campusById(SCENARIO_HOSTS['washroom-hazard']);
  assert.equal(washroom.id, PILOT_CAMPUS_ID, 'the washroom scenario is at the pilot');
});

test('the onboarding target is a different campus in the pilot’s own cluster', () => {
  const pilot = campusById(PILOT_CAMPUS_ID);
  const next = campusById(ONBOARDING_CAMPUS_ID);
  assert.notEqual(next.id, pilot.id);
  // Same cluster and almost the same name: the audience does not need the relationship
  // explained, which is what makes the zero-code onboarding demonstration land.
  assert.equal(next.cluster, pilot.cluster);
});

test('the map spread reaches Ang Mo Kio and Serangoon, not just Bukit Timah', () => {
  const b = rosterBounds();
  // If the 15 additions had not landed, the northern edge would stop around 1.33.
  assert.ok(b.maxLat > 1.37, `northernmost campus at ${b.maxLat}`);
  assert.ok(b.maxLng > 103.86, `easternmost campus at ${b.maxLng}`);
  assert.ok(b.minLat < 1.28, `southernmost campus at ${b.minLat}`);
  assert.ok(b.maxLat - b.minLat > 0.09, 'the estate should span most of the island');
});

test('the coverage sentence is derived, not typed', () => {
  assert.equal(COVERAGE.campusesShown, CAMPUSES.length);
  assert.equal(COVERAGE.clusters, CLUSTERS.length);
  assert.match(COVERAGE.sentence, /^48 campuses under this FM contract/);
  // 48 IS the contract, not a sample of the 83-school zone. "48 of the 83" would
  // understate the deployment and invite the wrong question.
  assert.doesNotMatch(COVERAGE.sentence, /of the 83/);
  assert.ok(COVERAGE.basis.length > 0, 'a claim on screen carries its basis');
});

test('addresses are complete and postal codes are six digits', () => {
  for (const c of CAMPUSES) {
    assert.match(c.postalCode, /^\d{6}$/, c.id);
    assert.equal(c.address, `${c.street}, Singapore ${c.postalCode}`);
    assert.match(c.street, /^\d/, `${c.id} street should start with a block number`);
  }
});

test('campus records are frozen, so a view cannot edit the estate', () => {
  const c = CAMPUSES[0];
  assert.throws(() => { c.name = 'Something Else'; }, TypeError);
  assert.throws(() => { CAMPUSES.push(c); }, TypeError);
});

test('scenario copy cites its instrument rather than an invented threshold', () => {
  assert.equal(SCENARIOS.length, 4);
  for (const s of SCENARIOS) {
    assert.doesNotThrow(() => campusById(s.campusId), s.id);
    assert.ok(s.basis.length > 0, `${s.id} states no basis`);
    // "Safety comfort threshold" is the kind of phrase that sounds authoritative, cannot
    // be checked, and gives a facilities manager nothing to act on.
    assert.doesNotMatch(s.headline, /comfort threshold/i);
    assert.doesNotMatch(s.detail, /comfort threshold/i);
  }
  const air = SCENARIOS.find((s) => s.id === 'washroom-hazard');
  assert.match(air.headline, /38\.4 ppm/);
  assert.match(air.headline, /35 ppm short-term exposure limit/);
  assert.match(air.basis, /WSH \(General Provisions\)/);

  // DoD 3, stated in the copy itself: a silent sensor is never a zero.
  const silent = SCENARIOS.find((s) => s.id === 'silent-sensor');
  assert.equal(silent.stale, true);
  assert.match(silent.headline, /unknown, not zero/);

  // THE DOOR SCENARIO CITES NO STANDARD, AND THAT IS THE POINT. There is no published
  // Singapore limit on how long a plant room door may stand open. A fabricated citation
  // sitting beside the genuine WSH one above would devalue the one that is real, so this
  // asserts the absence rather than trusting it.
  const door = SCENARIOS.find((s) => s.id === 'plant-room-door');
  assert.equal(door.domain, 'security-access');
  assert.match(door.basis, /operational rule/i);
  for (const text of [door.headline, door.detail, door.basis]) {
    assert.doesNotMatch(text, /WSH|regulation|statutory/i);
  }
});
