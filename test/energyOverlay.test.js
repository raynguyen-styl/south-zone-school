/**
 * energyOverlay.test.js — Build Brief §13, "switchable over the same plan".
 *
 * The load-bearing assertion in this file is not that the bands are right. It is that a
 * room the platform has no reading for is never painted at the BOTTOM of the scale. Only
 * a handful of circuits are metered in phase one, so most of a floor has no value — and
 * an overlay that drew those rooms as LOW would be claiming that most of a school draws
 * no power, on the most credible-looking surface in the prototype.
 *
 * That is DoD 3 wearing different clothes: absence rendered as a nominal reading.
 *
 * Tasks 3.1, 3.3, 3.5, 3.6 and 3.7.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ENERGY_BANDS, OVERLAY_PROVENANCE, coveragePhrase, energyBand,
} from '../src/data/energy.js';
import { energyState, roomState, stateFor } from '../src/ui/floorPlan.js';

/**
 * A store room row, with only the fields the classifier reads.
 * @param {object} over the fields to set
 * @returns {object} the row
 */
const row = (over = {}) => ({
  room: { id: 'r1', label: 'Corridor A2-01' },
  instrumented: true,
  status: 'NORMAL',
  silent: false,
  circuitStale: false,
  watts: null,
  ratedW: null,
  ...over,
});

test('the bands ascend and the top one is open', () => {
  // A load above every band's ceiling would fall through and leave a room unpainted,
  // which the overlay would render as no room at all.
  let last = 0;
  for (const b of ENERGY_BANDS) {
    assert.ok(b.upTo > last, `band "${b.id}" does not ascend`);
    last = b.upTo;
  }
  assert.equal(ENERGY_BANDS[ENERGY_BANDS.length - 1].upTo, Infinity);
});

test('a band is a fraction of the rating, never an absolute wattage', () => {
  // 2 kW is a fault in a 1.2 kW corridor way and an idle circuit in a 22 kW plant room.
  // Banding on absolute load would paint every plant room hot and tell nobody anything.
  const corridor = energyBand(2000, 1200);
  const plantRoom = energyBand(2000, 22_000);
  assert.equal(corridor.id, 'HIGH');
  assert.equal(plantRoom.id, 'LOW');
  assert.notEqual(corridor.id, plantRoom.id);
});

test('a room with no circuit sensor is unknown, and never the lowest band', () => {
  // ---- the assertion this file exists for ----------------------------------
  const noSensor = row({ watts: null, ratedW: null });
  assert.equal(energyState(noSensor), 'NONE');
  assert.notEqual(energyState(noSensor), 'LOW');
  assert.equal(energyBand(null, null), null);
  assert.equal(energyBand(undefined, 1200), null);
});

test('a room whose circuit has gone quiet is unknown, and never the lowest band', () => {
  const quiet = row({ circuitStale: true, watts: null, ratedW: 1200 });
  assert.equal(energyState(quiet), 'STALE');
  assert.notEqual(energyState(quiet), 'LOW');
});

test('a genuinely idle circuit is still allowed to read LOW', () => {
  // The rule is not "never say LOW" — it is "never say LOW about a room you cannot see".
  // A metered circuit reporting 60 watts of a 1200 watt way is genuinely idle.
  assert.equal(energyState(row({ watts: 60, ratedW: 1200 })), 'LOW');
});

test('an uninstrumented room is unknown in both encodings', () => {
  const bare = row({ instrumented: false });
  assert.equal(roomState(bare), 'NONE');
  assert.equal(energyState(bare), 'NONE');
});

test('switching the overlay changes the answer, not the room', () => {
  // Build Brief §13: the same plan. One classifier per mode, one renderer for both.
  const r = row({ status: 'WARNING', watts: 60, ratedW: 1200 });
  assert.equal(stateFor(r, 'severity'), 'WARNING');
  assert.equal(stateFor(r, 'energy'), 'LOW');
  assert.equal(stateFor(r), 'WARNING', 'severity is the default');
});

test('a warning room is not also a hot circuit, and the two do not leak', () => {
  // The encodings share no vocabulary, which is what stops a reader carrying a severity
  // reading over into the energy view or the reverse.
  const severityWords = ['NORMAL', 'WARNING', 'CRITICAL'];
  const energyWords = ENERGY_BANDS.map((b) => b.word);
  for (const w of energyWords) {
    assert.ok(!severityWords.includes(w), `"${w}" is both a band and a severity`);
  }
});

test('every band carries a word and a basis', () => {
  // DoD 5, and the reason the overlay words its middle band where severity leaves NORMAL
  // blank: TYPICAL is a reading, not the absence of one.
  for (const b of ENERGY_BANDS) {
    assert.ok(b.word && b.word.length > 0, `band "${b.id}" has no word`);
    assert.ok(b.note && b.note.length > 30, `band "${b.id}" states no basis`);
  }
  assert.ok(ENERGY_BANDS.some((b) => b.word === 'TYPICAL'));
});

test('the overlay states its coverage, and a bare floor is not left as a dead end', () => {
  const some = coveragePhrase(3, 9);
  assert.match(some, /3 of 9/);
  assert.match(some, /not as drawing no power/);

  const none = coveragePhrase(0, 7);
  assert.match(none, /rather than as idle/);
  assert.doesNotMatch(none, /Block/, 'nothing to point at, so nothing is claimed');

  // Phase one meters a handful of circuits per campus, so most floors have none. A
  // presenter who clicks Energy on one of them gets a direction, not a shrug.
  const pointed = coveragePhrase(0, 7, ['Block A · Level 2', 'Block B · Level 3']);
  assert.match(pointed, /Block A · Level 2 and Block B · Level 3/);
  const one = coveragePhrase(0, 7, ['Block A · Level 2']);
  assert.match(one, /on Block A · Level 2\./);
  assert.doesNotMatch(one, / and /);
});

test('the overlay says it is simulated, and mentions no money', () => {
  // CLAUDE.md rule 1, on the surface most likely to be photographed.
  assert.match(OVERLAY_PROVENANCE, /simulated/i);
  assert.match(OVERLAY_PROVENANCE, /not metered consumption/i);
  // `src/data/energy.js` has never held a tariff and this overlay does not introduce one:
  // a saving computed from a rate we guessed makes the meeting about the guess.
  assert.doesNotMatch(OVERLAY_PROVENANCE, /\$|SGD|cent|tariff|cost|saving/i);
  assert.match(OVERLAY_PROVENANCE, /load/i);
});
