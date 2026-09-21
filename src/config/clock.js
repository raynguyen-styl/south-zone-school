/**
 * clock.js — demo time arithmetic, with no access to the clock.
 *
 * Every function here takes the instant as an argument. `src/main.js` is the only module
 * that reads `Date.now()`, and `qa/no-wall-clock.mjs` enforces it — which is what makes
 * this file testable in Node without a fake timer, and what lets `?speed=60` work at all.
 *
 * **NOTHING HERE DECIDES WHETHER A SENSOR IS STALE.** Staleness is counted in MISSED
 * REPORTS (`src/data/twin.js`, DoD 3). The demo clock can run six hundred times faster
 * than the wall clock; an elapsed-time rule would declare the entire estate dead within a
 * minute of a fast rehearsal, which is the opposite of the point.
 *
 * @module config/clock
 */

/**
 * Formats an instant as a 24-hour clock.
 *
 * Twenty-four hour, because this is Singapore and an operations surface. A 7:05 that
 * could be evening is a defect in a morning-routine narrative.
 *
 * @param {Date} d the instant
 * @returns {string} HH:MM:SS
 */
export function formatClock(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * Describes the reporting interval in the words a facilities manager uses.
 * @param {number} intervalMs the interval
 * @returns {string} the description
 */
export function formatInterval(intervalMs) {
  const min = Math.round(intervalMs / 60_000);
  return `every ${min} min`;
}

/**
 * Describes delivery latency: the commitment, and the one hop this page measures.
 *
 * **THIS IS NOT THE REPORTING INTERVAL AND MUST NEVER READ AS THOUGH IT WERE.** The
 * interval is how often a device speaks; this is how long after it speaks that the screen
 * shows what it said. A status bar stating only the first invites a reader to conclude
 * the platform runs ten minutes behind, which is the misreading DoD 1 is judged on.
 *
 * The measured figure is TAKEN, NOT STORED HERE — `src/main.js` measures the tick-to-
 * repaint hop and passes it in, because it is the only module permitted a clock. That is
 * also what makes this function testable without a timer.
 *
 * "this hop" is load-bearing wording. Without it a single-digit millisecond figure beside
 * a thirty-second ceiling reads as a claim to deliver in three milliseconds, which is not
 * the claim and is not true.
 *
 * @param {string} headline the commitment, as a bound
 * @param {number|null} measuredMs the measured hop, or null before the first tick
 * @returns {string} the label
 */
export function formatDelivery(headline, measuredMs) {
  if (measuredMs === null || !Number.isFinite(measuredMs)) return headline;
  const ms = measuredMs < 1 ? '<1' : String(Math.round(measuredMs));
  return `${headline} · ${ms} ms this hop`;
}

/**
 * Describes the demo clock, disclosing its multiplier.
 *
 * A MULTIPLIER THAT IS NOT STATED IS THE WHOLE PROBLEM. A room watching readings arrive
 * every two seconds will believe the delivered system reports every two seconds, and
 * nobody will ask, because the screen never gave them a reason to.
 *
 * @param {Date} at the demo instant
 * @param {number} speed the multiplier
 * @param {boolean} [paused] whether the clock is held
 * @returns {string} the label
 */
export function formatDemoClock(at, speed, paused = false) {
  if (paused) return `${formatClock(at)} · HELD`;
  return speed === 1 ? formatClock(at) : `${formatClock(at)} · ${speed}× real time`;
}

/**
 * Advances a demo instant.
 *
 * Pure, so the multiplier arithmetic is checkable without waiting for a timer.
 *
 * @param {number} startMs the demo epoch at boot
 * @param {number} elapsedRealMs real milliseconds since boot
 * @param {number} speed the multiplier
 * @returns {number} the demo epoch now
 */
export function demoNow(startMs, elapsedRealMs, speed) {
  return startMs + elapsedRealMs * speed;
}
