/**
 * latency.test.js — DoD 1, which until now was the only criterion with no code behind it.
 *
 * The commitment is sensor-to-dashboard under thirty seconds. What makes that a claim
 * rather than a slogan is that it decomposes, that the decomposition adds up, and that
 * exactly one row of it is a measurement while the rest are labelled as intent. All three
 * are checked here, because all three are things a technical evaluator will check.
 *
 * Tasks 1.2 and 1.6.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  BUDGET_TOTAL_MS, DELIVERY_HEADLINE, DELIVERY_HOPS, INTERVAL_VS_DELIVERY,
  LATENCY_COMMITMENT_MS, headroomNote,
} from '../src/data/latency.js';
import { formatDelivery, formatInterval } from '../src/config/clock.js';

test('the budgeted hops fit inside the commitment, with headroom left over', () => {
  // The defect this catches is the one nobody finds by reading: a table written to
  // support a thirty-second claim whose own column adds up to more than thirty seconds.
  assert.ok(
    BUDGET_TOTAL_MS <= LATENCY_COMMITMENT_MS,
    `budget ${BUDGET_TOTAL_MS}ms exceeds the ${LATENCY_COMMITMENT_MS}ms commitment`,
  );
  // A path budgeted to exactly its limit has no answer to a retry, and the first bad day
  // makes the commitment false. Headroom is a design property, so it is asserted.
  assert.ok(
    BUDGET_TOTAL_MS < LATENCY_COMMITMENT_MS,
    'a path budgeted to its own limit leaves nothing for a retransmission',
  );
  const summed = DELIVERY_HOPS.reduce((n, h) => n + h.budgetMs, 0);
  assert.equal(summed, BUDGET_TOTAL_MS, 'the total is derived, not restated');
});

test('exactly one hop is measured, and it is the one this prototype runs', () => {
  const measured = DELIVERY_HOPS.filter((h) => h.measured);
  assert.equal(measured.length, 1, 'two measured hops would make the surface ambiguous');
  assert.match(
    measured[0].transport,
    /this prototype/i,
    'the measured hop must name itself as the one we actually run',
  );
});

test('every budgeted hop says it is a budget, and names what it is budgeted for', () => {
  // A hop with a number and no reasoning is a number a buyer cannot argue with, which
  // makes it a number they can only reject. Each one carries its basis.
  for (const hop of DELIVERY_HOPS) {
    assert.ok(hop.budgetMs > 0, `hop "${hop.id}" has no budget`);
    assert.ok(hop.transport.length > 0, `hop "${hop.id}" names no transport`);
    assert.ok(hop.note.length > 40, `hop "${hop.id}" states no basis worth reading`);
    assert.ok(hop.from && hop.to, `hop "${hop.id}" does not say what it connects`);
  }
});

test('the headline is a bound, not an observation', () => {
  // "30 s to screen" would claim a measurement nobody took. The angle bracket is the
  // whole difference between a commitment and a fabrication.
  assert.match(DELIVERY_HEADLINE, /^</, 'the headline must read as a ceiling');
  assert.match(DELIVERY_HEADLINE, /30 s/);
});

test('the delivery label names the hop it measured, so it cannot read as the whole path', () => {
  // A single-digit millisecond figure beside a thirty-second ceiling, with no qualifier,
  // reads as a claim to deliver in three milliseconds. It is not that claim.
  const label = formatDelivery(DELIVERY_HEADLINE, 3.2);
  assert.match(label, /this hop/, 'the measured figure must say it is one hop');
  assert.match(label, /3 ms/);
  assert.match(label, /< 30 s/, 'the commitment stays beside the measurement');
});

test('before the first tick the label is the commitment alone', () => {
  // Rendering a zero here would be the DoD 3 defect in a new place: absence drawn as a
  // nominal reading. There is no measurement yet, so there is no measurement shown.
  assert.equal(formatDelivery(DELIVERY_HEADLINE, null), DELIVERY_HEADLINE);
  assert.equal(formatDelivery(DELIVERY_HEADLINE, Number.NaN), DELIVERY_HEADLINE);
  assert.doesNotMatch(formatDelivery(DELIVERY_HEADLINE, null), /0 ms/);
});

test('a sub-millisecond hop is a bound, never a zero', () => {
  // The same rule again, at the other end. A hop that completed faster than the clock can
  // resolve did not take no time.
  assert.match(formatDelivery(DELIVERY_HEADLINE, 0.4), /<1 ms this hop/);
  assert.doesNotMatch(formatDelivery(DELIVERY_HEADLINE, 0.4), /\b0 ms/);
});

test('the delivery figure takes its measurement as an argument', () => {
  // `src/main.js` is the only module permitted a clock, and a latency readout is not a
  // reason to breach that. The proof is that this whole file runs in Node with no timer,
  // no fake clock and no DOM.
  assert.equal(typeof formatDelivery, 'function');
  assert.equal(formatDelivery.length, 2, 'both the bound and the measurement are passed in');
});

test('the interval and the delivery figure are different sentences about different things', () => {
  // This is the conflation the change exists to remove. If these two ever produce the
  // same words, the status bar has stopped answering two questions.
  const interval = formatInterval(600_000);
  const delivery = formatDelivery(DELIVERY_HEADLINE, 4);
  assert.notEqual(interval, delivery);
  assert.match(interval, /every 10 min/);
  assert.doesNotMatch(interval, /30 s/, 'the interval must not restate the commitment');
  assert.doesNotMatch(delivery, /every/, 'delivery is not a frequency');
});

test('the disclosure explains the difference a reader is about to get wrong', () => {
  assert.match(INTERVAL_VS_DELIVERY, /interval/i);
  assert.match(INTERVAL_VS_DELIVERY, /behind/i);
  assert.match(headroomNote(), /headroom/i);
  assert.match(headroomNote(), new RegExp(`${LATENCY_COMMITMENT_MS / 1000} s`));
});
