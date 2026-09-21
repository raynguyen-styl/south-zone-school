/**
 * mapLegibility.test.js — the sentence the map puts under the pointer.
 *
 * **THE POINT OF THESE ASSERTIONS IS THAT THERE IS ONE STRING, NOT TWO.** `markerLabel`
 * was already the marker's accessible name before this change; the caption slot displays
 * the same call. So what is worth pinning is not the caption's markup — that is a browser
 * concern the smoke check covers — but that the string itself always states the severity
 * as a word, names the campus and its cluster, and never reports an absence as a zero.
 *
 * DoD 5: a reviewer may be colour-blind and a projector may render green and amber
 * almost identically, so a map whose only output is a coloured disc has told them
 * nothing. DoD 3: a campus whose sensors have gone quiet must say so in words here too.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { markerLabel, markerState } from '../src/ui/campusMap.js';

/**
 * A ranked row, as `store.ranked()` shapes one.
 *
 * @param {object} over the fields under test
 * @returns {object} the row
 */
function row(over = {}) {
  return {
    campus: { id: 'c', name: 'A Campus', cluster: 'S4' },
    status: 'NORMAL',
    stale: 0,
    devices: 12,
    critical: 0,
    warning: 0,
    conditions: [],
    ...over,
  };
}

/* ----------------------------------------------------------- the severity word */

test('every marker state is stated as a word', () => {
  const states = [
    ['CRITICAL', row({ status: 'CRITICAL', critical: 1 })],
    ['WARNING', row({ status: 'WARNING', warning: 1 })],
    ['NORMAL', row()],
    ['STALE', row({ stale: 2 })],
  ];
  for (const [word, r] of states) {
    assert.equal(markerState(r), word, `${word} is not the state this row produces`);
    assert.ok(
      markerLabel(r).includes(word),
      `the label for a ${word} campus does not contain the word: ${markerLabel(r)}`,
    );
  }
});

test('a campus with a breach and a silence is drawn as the breach and says both', () => {
  // STALE IS NOT A SEVERITY AND DOES NOT OUTRANK ONE. A campus with a leak and a dead
  // battery is a critical campus with a silence beside it, and the sentence has to carry
  // both facts — the state word for the shape, the count for the thing gone quiet.
  const r = row({ status: 'CRITICAL', critical: 1, stale: 1 });
  assert.equal(markerState(r), 'CRITICAL');
  const label = markerLabel(r);
  assert.match(label, /CRITICAL/);
  assert.match(label, /1 sensor not reporting/);
});

test('a campus whose only problem is silence is drawn as stale', () => {
  const r = row({ stale: 3 });
  assert.equal(markerState(r), 'STALE');
  assert.match(markerLabel(r), /STALE/);
  assert.match(markerLabel(r), /3 sensors not reporting/);
});

/* ------------------------------------------------------- the campus and cluster */

test('the label names the campus and its cluster', () => {
  const label = markerLabel(row({ campus: { id: 'x', name: 'Some School', cluster: 'S7' } }));
  assert.match(label, /Some School/);
  assert.match(label, /Cluster S7/);
});

test('the label is a sentence a presenter could read aloud', () => {
  const label = markerLabel(row({ status: 'WARNING', warning: 2 }));
  // Ends each clause with a stop, so a screen reader pauses and a reader can scan it.
  assert.ok(label.trim().endsWith('.'), label);
  assert.ok(label.split('.').filter((s) => s.trim()).length >= 3, label);
});

/* ----------------------------------------------------------- zeros are suppressed */

test('a campus within thresholds says so in words and prints no zero', () => {
  const label = markerLabel(row());
  assert.match(label, /Within thresholds/);
  // "0 critical. 0 warning." is noise on 45 of 48 campuses, and a zero beside a severity
  // word reads as a measurement rather than as the absence of one.
  assert.doesNotMatch(label, /\b0\b/, label);
});

test('counts appear only when there is something to count', () => {
  assert.doesNotMatch(markerLabel(row({ status: 'CRITICAL', critical: 2 })), /warning/);
  assert.doesNotMatch(markerLabel(row({ status: 'WARNING', warning: 1 })), /critical/);
  assert.doesNotMatch(markerLabel(row({ stale: 1 })), /Within thresholds/);
});

test('one and many are counted in the singular and the plural', () => {
  assert.match(markerLabel(row({ stale: 1 })), /1 sensor not reporting/);
  assert.match(markerLabel(row({ stale: 2 })), /2 sensors not reporting/);
});

/* -------------------------------------------------------------- stability */

test('the label is a pure function of the row', () => {
  const r = row({ status: 'CRITICAL', critical: 1, stale: 1 });
  const first = markerLabel(r);
  for (let i = 0; i < 5; i += 1) assert.equal(markerLabel(r), first);
  // And reading it does not rewrite the row it was given.
  assert.equal(r.critical, 1);
  assert.equal(r.stale, 1);
});
