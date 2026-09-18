/**
 * onboarding.test.js — Definition of Done criterion 2, asserted rather than asserted on a
 * slide.
 *
 * Two kinds of check live here, and they answer different objections.
 *
 * The first kind is about the FORM: a campus record is refused for one stated reason before
 * anything is created. These matter because the rejection path runs on stage, under
 * pressure, in front of the person whose school was just refused.
 *
 * The second kind is about the ESTATE: onboarding a campus changes nothing about any other
 * campus. That is the property `streamFor` was written for and it has never been asserted —
 * it has only been true.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  allCampuses, CAMPUSES, campusById, campusExists, CLUSTERS, COVERAGE, hasPosition,
  onboardedCampuses, resetOnboarded,
} from '../src/data/roster.js';
import { parseCampusDraft, slugFor } from '../src/data/onboarding.js';
import { matchesRollup, ROLLUP_WILDCARD } from '../src/data/taxonomy.js';
import { registryFor } from '../src/data/registry.js';
import { planFor } from '../src/data/floorplan.js';
import { createEngine } from '../src/sim/engine.js';
import { createStore } from '../src/state/store.js';
import { DEMO_ACTOR } from '../src/data/dispatch.js';
import { allDeviations } from '../src/sim/scenarios.js';
import { SCENARIO_HOSTS } from '../src/data/roster.js';

const SEED = 20260916;
const AT = new Date('2026-09-16T07:00:00');

/**
 * A draft that passes, so each test can spoil exactly one field.
 *
 * **NOT A REAL SCHOOL, AND THAT IS DELIBERATE.** The repository's accuracy rule is that a
 * school's identity is real wherever it appears on a screen; a test fixture is not a screen,
 * and inventing an address for a real school here would put an unverified fact in the one
 * file a reviewer reads to learn what is fake.
 *
 * @param {object} [over] fields to override
 * @returns {object} the draft
 */
function draft(over = {}) {
  return {
    name: 'Onboarding Fixture Campus',
    level: 'Secondary',
    cluster: 'S3',
    street: '1 Fixture Road',
    postalCode: '123456',
    lat: '',
    lng: '',
    ...over,
  };
}

/**
 * A store on a small estate, so a test does not simulate 48 campuses to check one.
 * @param {number} [campuses] how many contract campuses to include
 * @returns {{store: object, engine: object, ids: string[]}} the fixture
 */
function fixture(campuses = 4) {
  // THE SCRIPTED HOSTS ARE ALWAYS IN THE FIXTURE. A four-campus estate with no deviations
  // raises nothing at all — correctly, because nothing is wrong with it — so a test that
  // needs an alarm to acknowledge has to include a campus that has one.
  const ids = [...new Set([
    ...Object.values(SCENARIO_HOSTS),
    ...CAMPUSES.slice(0, campuses).map((c) => c.id),
  ])];
  const engine = createEngine({
    campusIds: ids, seed: SEED, deviations: allDeviations(SEED),
  });
  const store = createStore({ engine });
  store.tick(AT);
  return { store, engine, ids };
}

test.afterEach(() => resetOnboarded());

/* ------------------------------------------------------------- the identifier */

test('a name becomes the identifier grammar the topic contract enforces', () => {
  assert.equal(slugFor('Onboarding Fixture Campus'), 'onboarding-fixture-campus');
  assert.equal(slugFor("St. Fixture's School (Primary)"), 'st-fixture-s-school-primary');
  assert.equal(slugFor('  spaced   out  '), 'spaced-out');
  // Accents are stripped rather than transliterated — a transliteration table is a guess
  // about somebody's name, and an identifier is never displayed.
  assert.equal(slugFor('Café Fixture'), 'cafe-fixture');
  assert.equal(slugFor('---'), '');
  assert.equal(slugFor(null), '');
});

test('a derived identifier always forms a valid topic', () => {
  for (const name of ['A B', "X's Y (Z)", 'Ångström Fixture', 'School 2026']) {
    const parsed = parseCampusDraft(draft({ name }), CLUSTERS);
    assert.equal(parsed.ok, true, name);
    assert.match(parsed.campus.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
});

/* --------------------------------------------------------------- the refusals */

test('every refusal names one field and says what is wrong with it', () => {
  const cases = [
    [{ name: '' }, 'name'],
    [{ name: '!!!' }, 'name'],
    [{ level: '' }, 'level'],
    [{ level: 'Kindergarten' }, 'level'],
    [{ cluster: '' }, 'cluster'],
    [{ cluster: 'S9' }, 'cluster'],
    [{ cluster: 'N1' }, 'cluster'],
    [{ street: '  ' }, 'street'],
    [{ postalCode: '12345' }, 'postalCode'],
    [{ postalCode: 'S123456' }, 'postalCode'],
    [{ lat: 'north', lng: '103.8' }, 'lat'],
    [{ lat: '51.5', lng: '-0.12' }, 'lat'],
    [{ lat: '1.3', lng: '-0.12' }, 'lng'],
    // One coordinate places nothing, and half a position invites a later reader to treat
    // it as a rounding problem.
    // The message points at the field that is EMPTY, which is the one the presenter has
    // to fill to recover.
    [{ lat: '1.3', lng: '' }, 'lng'],
    [{ lat: '', lng: '103.8' }, 'lat'],
  ];
  for (const [over, field] of cases) {
    const parsed = parseCampusDraft(draft(over), CLUSTERS);
    assert.equal(parsed.ok, false, JSON.stringify(over));
    assert.equal(parsed.field, field, JSON.stringify(over));
    assert.ok(parsed.message.length > 10, `${field} gave no usable message`);
    // A message a presenter can read aloud, not a stack trace or a regular expression.
    assert.doesNotMatch(parsed.message, /undefined|\[object|\/\^/);
  }
});

test('a campus already under contract is refused by name, not by identifier', () => {
  const existing = CAMPUSES[0];
  const parsed = parseCampusDraft(draft({ name: existing.name }), CLUSTERS);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.field, 'name');
  assert.match(parsed.message, new RegExp(existing.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('a campus onboarded a moment ago is refused the second time', () => {
  const { store } = fixture();
  const first = parseCampusDraft(draft(), CLUSTERS);
  store.onboard(first.campus);
  const second = parseCampusDraft(draft(), CLUSTERS);
  assert.equal(second.ok, false);
  assert.equal(second.field, 'name');
});

test('coordinates are optional and their absence is not a rejection', () => {
  const without = parseCampusDraft(draft(), CLUSTERS);
  assert.equal(without.ok, true);
  assert.equal(without.campus.lat, null);
  assert.equal(without.campus.lng, null);
  assert.equal(hasPosition(without.campus), false);

  const with_ = parseCampusDraft(draft({ lat: '1.3005', lng: '103.7854' }), CLUSTERS);
  assert.equal(with_.ok, true);
  assert.equal(hasPosition(with_.campus), true);
});

/* ------------------------------------------------------- the estate accepts it */

test('an onboarded campus appears in the energy breakdown on the same terms', () => {
  const { store } = fixture();
  const before = store.energy();
  const parsed = parseCampusDraft(draft(), CLUSTERS);
  store.onboard(parsed.campus);
  store.tick(new Date(AT.getTime() + 600_000));
  const after = store.energy();

  const mine = after.campuses.find((c) => c.campusId === parsed.campus.id);
  assert.ok(mine, 'the campus onboarded on stage is missing from the breakdown');
  // DoD 2 applies to every screen, not only to the one where the campus was typed. The
  // entry carries the same keys as a campus under contract — there is no onboarding
  // branch anywhere below `onboard` to give it a different shape.
  assert.deepEqual(Object.keys(mine).sort(), Object.keys(after.campuses[0]).sort());
  assert.ok(mine.drawW > 0 && mine.rooms > 0);

  assert.equal(after.campuses.length, before.campuses.length + 1);
  // And it is inside the estate total, not beside it.
  const summed = after.campuses.reduce((n, c) => n + c.drawW, 0);
  assert.ok(Math.abs(summed - after.drawW) < 1e-6);
});

test('an onboarded campus gets a complete estate from the same generator', () => {
  const { store } = fixture();
  const parsed = parseCampusDraft(draft(), CLUSTERS);
  const evidence = store.onboard(parsed.campus);

  assert.ok(evidence.blocks >= 2, 'no blocks generated');
  assert.ok(evidence.rooms >= 10, 'no rooms generated');
  assert.ok(evidence.devices >= 20, 'no devices generated');

  // THE SAME FUNCTION, NOT A PARALLEL PATH. If onboarding had its own generator, this is
  // where the two would be free to drift and nobody would notice until a campus onboarded
  // on stage looked subtly unlike the other 48.
  const direct = registryFor(parsed.campus.id, SEED);
  assert.equal(direct.devices.length, evidence.devices);
  assert.equal(direct.rooms.length, evidence.rooms);
});

test('every topic the new campus publishes is already reached by the one subscription', () => {
  const { store } = fixture();
  const parsed = parseCampusDraft(draft(), CLUSTERS);
  const evidence = store.onboard(parsed.campus);

  assert.equal(evidence.subscription, ROLLUP_WILDCARD);
  assert.equal(evidence.matched, evidence.tested, 'a topic escaped the estate subscription');
  assert.ok(evidence.tested > 0);
  assert.ok(matchesRollup(evidence.exampleTopic));
  assert.ok(evidence.exampleTopic.startsWith(`styl/fm/${parsed.campus.id}/`));
});

test('onboarding leaves every other campus byte-identical', () => {
  const { store, engine, ids } = fixture();
  const before = new Map(
    ids.map((id) => [id, JSON.stringify(engine.registries.get(id))]),
  );

  const parsed = parseCampusDraft(draft(), CLUSTERS);
  store.onboard(parsed.campus);
  store.tick(new Date(AT.getTime() + 600_000));

  for (const id of ids) {
    assert.equal(
      JSON.stringify(engine.registries.get(id)),
      before.get(id),
      `${id} moved when another campus was onboarded`,
    );
  }
});

test('open work orders and acknowledgements survive an onboarding', () => {
  const { store, ids } = fixture();
  // Several ticks: the sustain rule needs a breach to repeat before it is a condition, so
  // a one-tick estate has nothing to acknowledge by design.
  for (let i = 1; i <= 6; i += 1) store.tick(new Date(AT.getTime() + i * 600_000));
  const condition = store.conditions().find((c) => !c.stale);
  assert.ok(condition, 'the fixture estate raised no condition to acknowledge');

  store.acknowledge(condition.id, { actor: DEMO_ACTOR, at: AT });
  store.raiseWorkOrder({
    campusId: condition.campusId,
    roomId: condition.roomId,
    raisedFrom: condition.id,
    trade: 'general',
    priority: 'same-day',
    parts: [],
    summary: 'fixture job',
    actor: DEMO_ACTOR,
    at: AT,
  });
  const openBefore = store.workOrderCounts(AT).open;

  store.onboard(parseCampusDraft(draft(), CLUSTERS).campus);

  assert.equal(store.workOrderCounts(AT).open, openBefore);
  assert.equal(
    store.conditions().find((c) => c.id === condition.id)?.acknowledged,
    true,
    'an acknowledgement was lost',
  );
  assert.ok(ids.some((id) => store.workOrders(id).length > 0));
});

test('the engine refuses to onboard a campus it is already simulating', () => {
  const { store, engine, ids } = fixture();
  assert.throws(() => engine.onboard(ids[0]), /already being simulated/);
  // And the store's route in refuses first, at the roster.
  store.onboard(parseCampusDraft(draft(), CLUSTERS).campus);
  assert.throws(
    () => store.onboard(parseCampusDraft(draft({ name: 'Other Fixture' }), CLUSTERS).campus
      && { ...campusById('onboarding-fixture-campus') }),
    /already exists/,
  );
});

/* ------------------------------------------------------------- what stays true */

test('the contract roster and its coverage sentence do not move', () => {
  const { store } = fixture();
  const sentenceBefore = COVERAGE.sentence;

  store.onboard(parseCampusDraft(draft(), CLUSTERS).campus);

  // 48 IS A CLAIM ABOUT THE BUYER'S CONTRACT. Adding a school on stage must not restate it.
  assert.equal(CAMPUSES.length, 48);
  assert.equal(COVERAGE.campusesShown, 48);
  assert.equal(COVERAGE.sentence, sentenceBefore);
  assert.equal(onboardedCampuses().length, 1);
  assert.equal(allCampuses().length, 49);
  assert.equal(campusExists('onboarding-fixture-campus'), true);
});

test('an onboarded campus is ranked by the same rule, not floated to the top', () => {
  const { store } = fixture();
  store.onboard(parseCampusDraft(draft(), CLUSTERS).campus);
  store.tick(new Date(AT.getTime() + 600_000));

  const ranked = store.ranked();
  const at = ranked.findIndex((r) => r.campus.id === 'onboarding-fixture-campus');
  assert.ok(at >= 0, 'the onboarded campus is not ranked at all');

  // Criterion 6: worst first. Anything above it is at least as bad as it is.
  const order = ['NORMAL', 'WARNING', 'CRITICAL'];
  for (let i = 0; i < at; i += 1) {
    assert.ok(
      order.indexOf(ranked[i].status) >= order.indexOf(ranked[at].status),
      'the ranking is not worst-first around the onboarded campus',
    );
  }
  assert.equal(ranked[at].campus.onboarded, true);
});

test('a campus with no coordinates is monitored and simply not on the map', () => {
  const { store } = fixture();
  const { campus } = parseCampusDraft(draft(), CLUSTERS);
  store.onboard(campus);
  store.tick(new Date(AT.getTime() + 600_000));

  const row = store.ranked().find((r) => r.campus.id === campus.id);
  assert.ok(row.devices > 0, 'a campus without a pin must still be instrumented');
  assert.equal(hasPosition(row.campus), false);
  assert.ok(store.rooms(campus.id).length > 0);
  assert.ok(store.campus(campus.id), 'no facility twin was rolled up');
});

test('an onboarded campus does not claim its address is real', () => {
  const { store } = fixture();
  const { campus } = parseCampusDraft(draft(), CLUSTERS);
  const evidence = store.onboard(campus);

  // THE ROSTER'S CLAIM IS ABOUT THE ROSTER. Every one of the 48 was resolved against
  // OneMap; this one is whatever somebody typed into a form, and the provenance line —
  // the sentence on screen that exists to guarantee honesty — must not say otherwise.
  assert.match(evidence.provenance, /as entered/);
  assert.doesNotMatch(evidence.provenance, /are real/);
  assert.match(planFor(campus.id, SEED).provenance, /as entered/);

  // And the contract roster's own line is untouched.
  assert.match(registryFor(CAMPUSES[0].id, SEED).provenance, /are real/);
});

test('the rollup matcher is a real wildcard match, not a prefix test', () => {
  assert.equal(matchesRollup('styl/fm/a/block-a/room-01/sensor/water-flow'), true);
  assert.equal(matchesRollup('styl/fm/a/alarm'), true);
  assert.equal(matchesRollup('styl/fm/a/workorder'), true);
  // A prefix check would accept both of these, and neither is our traffic.
  assert.equal(matchesRollup('styl/fmx/a/alarm'), false);
  assert.equal(matchesRollup('stylx/fm/a/alarm'), false);
  // `+` is exactly one level, so the root alone is not reached by the estate filter.
  assert.equal(matchesRollup('styl/fm'), false);
  assert.equal(matchesRollup(''), false);
  assert.equal(matchesRollup(null), false);
});
