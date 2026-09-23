/**
 * modes.js — the two data sources, named in one place.
 *
 * **THIS FILE AND ITS TWO SIBLINGS ARE THE ONLY PLACES THE WORDS APPEAR.**
 * `qa/no-mode-literals.mjs` fails the build if any module outside the seam, the data layer
 * or the one function that reads the URL names a mode. That is not tidiness: the moment a
 * view can ask which mode it is in, the two modes stop being one system with two sources
 * and become two products that agree until they do not.
 *
 * What actually differs between them is small enough to list here in full:
 *
 *   - who runs the platform module — the browser, or the API container;
 *   - where readings come from — the in-browser generator driven by the control board, or
 *     the API's store;
 *   - whether the demonstration clock can be sped up — it can in one and must not in the
 *     other, because a live feed running at sixty times real time would be a lie about the
 *     delivered system;
 *   - how deep the history goes.
 *
 * Everything else — the rule engine, the thresholds, the twin, both ledgers, the
 * assignment rules, every view — is the same code reached the same way.
 *
 * @module app/transport/modes
 */

/**
 * The two data sources.
 *
 * Lower-case values because they travel in a URL. The screen shows the label, never the
 * value, so the two can differ without a view having to know.
 */
export const MODE = Object.freeze({
  DEMO: 'demo',
  LIVE: 'live',
});

/** @type {ReadonlySet<string>} */
const MODES = Object.freeze(new Set(Object.values(MODE)));

/**
 * What each mode is called on screen, and what it actually means.
 *
 * The description is shown beside the control, not hidden in a tooltip: a buyer deciding
 * whether to trust a number needs to know what the toggle did, and a tooltip is not
 * something that appears in a screenshot.
 *
 * @type {ReadonlyArray<Readonly<object>>}
 */
export const MODE_CHOICES = Object.freeze([
  Object.freeze({
    id: MODE.DEMO,
    label: 'Demo',
    description: 'Readings generated in this browser and driven by the control board. '
      + 'Nothing is installed and no server is involved.',
    /** The control board is offered, and the clock can be driven. */
    board: true,
    canSetSpeed: true,
  }),
  Object.freeze({
    id: MODE.LIVE,
    label: 'Live',
    description: 'Readings read from the API’s store, at real time. The screen names the '
      + 'host and states how deep the history behind it goes.',
    // NO CONTROL BOARD AND NO SPEED CONTROL IN LIVE, and the reasons are different. The
    // board injects deviations into a generator that Live does not run. The speed control
    // would make a real feed appear to run at sixty times real time, which is a false
    // statement about the delivered system rather than a presentation convenience.
    board: false,
    canSetSpeed: false,
  }),
]);

/**
 * Whether a string names a mode.
 * @param {unknown} value the candidate
 * @returns {boolean} true if it is a mode
 */
export function isMode(value) {
  return typeof value === 'string' && MODES.has(value);
}

/**
 * One mode's description.
 * @param {string} id the mode
 * @returns {Readonly<object>} the choice
 * @throws {Error} for a value that is not a mode
 */
export function modeChoice(id) {
  const found = MODE_CHOICES.find((m) => m.id === id);
  if (!found) {
    throw new Error(`"${id}" is not a data source. The sources are ${[...MODES].join(', ')}.`);
  }
  return found;
}

/** The mode the application opens in when the address says nothing. */
export const DEFAULT_MODE = MODE.DEMO;
