/**
 * latency.js — the path a reading takes from a sensor to this screen, hop by hop.
 *
 * **DoD 1 COMMITS TO UNDER THIRTY SECONDS, AND THIS IS THE ONLY FILE THAT SAYS WHAT THAT
 * IS MADE OF.** A single end-to-end figure is a number a buyer can only accept or reject.
 * A decomposition is a number they can argue with, which is the more useful thing to put
 * in front of someone deciding whether to buy.
 *
 * **ONE HOP HERE IS REAL AND THE REST ARE INTENT.** This prototype has no radio, no
 * gateway and no broker; what it has is an interval tick and the repaint that follows it,
 * and the time between those two is genuinely measured in the running page. Every other
 * row is a design target. `measured` is the flag that keeps the two apart, and every
 * surface that renders this table has to render that flag — a budget shown as though it
 * were telemetry is precisely the misrepresentation CLAUDE.md rule 1 exists to prevent.
 *
 * THE MEASURED ROW CARRIES NO VALUE HERE. It cannot: a value in this file would be a
 * value this file invented. `src/main.js` measures it and passes it in, because that is
 * the only module allowed a clock.
 *
 * @module data/latency
 */

/**
 * The commitment, in milliseconds.
 *
 * Definition of Done criterion 1. Not a round number chosen for the demo — it is what the
 * Build Brief undertakes, and the budgets below are checked against it at module
 * construction rather than trusted.
 */
export const LATENCY_COMMITMENT_MS = 30_000;

/**
 * How the commitment reads on a surface.
 *
 * Phrased as a bound and not as an observation, because it is one. "< 30 s to screen"
 * says a ceiling; "30 s to screen" would say a measurement nobody took.
 */
export const DELIVERY_HEADLINE = '< 30 s to screen';

/**
 * Said wherever the delivery figure appears beside the reporting interval.
 *
 * **THESE TWO FIGURES ARE THE ONES A READER WILL CONFLATE.** A status bar that says only
 * "every 10 min" invites a buyer to conclude the screen runs ten minutes behind and that
 * the thirty-second commitment is therefore unmet. They are unrelated quantities: one is
 * how often a sensor chooses to speak, the other is how long the platform takes to show
 * what it said.
 */
export const INTERVAL_VS_DELIVERY = 'Reporting interval is how often a device sends. '
  + 'Delivery latency is how long after it sends that this screen shows the value. A '
  + 'device that reports every ten minutes is not a screen that is ten minutes behind.';

/**
 * The hops between a sensor and this screen.
 *
 * `budgetMs` is the time allowed for the hop. `measured` says whether anything here
 * observes it. Exactly one row is measured, and it is the one this prototype actually
 * runs.
 *
 * Deliberately a table rather than a sentence, so a reviewer can disagree with one line
 * without having to reject the whole claim.
 *
 * @type {ReadonlyArray<Readonly<{
 *   id: string, from: string, to: string, transport: string,
 *   budgetMs: number, measured: boolean, note: string
 * }>>}
 */
export const DELIVERY_HOPS = Object.freeze([
  Object.freeze({
    id: 'uplink',
    from: 'Sensor',
    to: 'Gateway',
    transport: 'LoRaWAN or BLE uplink',
    budgetMs: 8_000,
    measured: false,
    note: 'The slowest hop, and the one least under our control. Budgeted for a '
      + 'retransmission, because a first attempt that fails inside a concrete stairwell '
      + 'is the normal case rather than the exception.',
  }),
  Object.freeze({
    id: 'backhaul',
    from: 'Gateway',
    to: 'Broker',
    transport: 'Campus LAN, cellular fallback',
    budgetMs: 6_000,
    measured: false,
    note: 'Budgeted at the cellular figure, not the LAN figure. A campus that has not '
      + 'given us a network drop is the case that has to fit.',
  }),
  Object.freeze({
    id: 'fanout',
    from: 'Broker',
    to: 'Browser',
    transport: 'MQTT over WebSocket',
    budgetMs: 4_000,
    measured: false,
    note: 'Forty-eight campuses on one subscription tree. Budgeted for the fan-out, not '
      + 'for a single subscriber on an idle broker.',
  }),
  Object.freeze({
    id: 'render',
    from: 'Arrival',
    to: 'Pixels',
    transport: 'This prototype, in this browser',
    budgetMs: 2_000,
    measured: true,
    note: 'THE ONLY MEASURED ROW. Taken across the interval tick and the repaint that '
      + 'follows it, in the page you are looking at. It moves with the machine, which is '
      + 'what makes it evidence rather than a caption.',
  }),
]);

/**
 * The budgeted total, which is not the commitment.
 *
 * The gap between the two is headroom, and stating it is worth more than hiding it: a
 * path budgeted to exactly its limit has no answer to the first bad day.
 */
export const BUDGET_TOTAL_MS = DELIVERY_HOPS.reduce((n, h) => n + h.budgetMs, 0);

/**
 * How the headroom reads.
 * @returns {string} the sentence
 */
export function headroomNote() {
  const spare = (LATENCY_COMMITMENT_MS - BUDGET_TOTAL_MS) / 1000;
  return `Budgeted at ${BUDGET_TOTAL_MS / 1000} s against a ${LATENCY_COMMITMENT_MS / 1000} s `
    + `commitment, leaving ${spare} s of headroom. A path budgeted to its own limit has no `
    + 'answer to a retry.';
}

/**
 * Validation, at module construction.
 *
 * A budget that exceeded the commitment would be a table disproving the claim it was
 * written to support — the kind of defect that survives review precisely because nobody
 * adds the column up. Exactly one hop may be measured: two would mean the surface could
 * no longer say which figure the reader is looking at.
 */
{
  if (BUDGET_TOTAL_MS > LATENCY_COMMITMENT_MS) {
    throw new Error(
      `delivery budget ${BUDGET_TOTAL_MS}ms exceeds the ${LATENCY_COMMITMENT_MS}ms commitment`,
    );
  }
  const measured = DELIVERY_HOPS.filter((h) => h.measured);
  if (measured.length !== 1) {
    throw new Error(`exactly one hop may be measured, found ${measured.length}`);
  }
  for (const h of DELIVERY_HOPS) {
    if (!(h.budgetMs > 0)) throw new Error(`hop "${h.id}" has no budget`);
    if (!h.transport || !h.note) throw new Error(`hop "${h.id}" is missing its basis`);
  }
}
