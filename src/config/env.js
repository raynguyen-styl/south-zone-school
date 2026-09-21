/**
 * env.js — the single reader of build-time configuration and query parameters.
 *
 * **NO SECRET IS READ HERE AND NONE MAY BE ADDED.** Anything passed to a browser bundle
 * at build time is compiled into the shipped JavaScript and readable by anyone who opens
 * the page. Sibling demos in this estate pass broker and administrator credentials that
 * way, which means those values are not secrets once built.
 *
 * This prototype is easier than those: it has no backend, no broker and no identity
 * provider, so there is nothing to configure that could be sensitive. If that ever
 * changes, the credential belongs in a server-side container and not in this file.
 *
 * @module config/env
 */

/** @type {Record<string, string|undefined>} */
const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

/**
 * One query parameter from the current location.
 *
 * Guarded because this module is imported by Node unit tests, where there is no
 * `location`.
 *
 * @param {string} name the parameter
 * @returns {string|null} its value, or null
 */
export function queryParam(name) {
  if (typeof location === 'undefined') return null;
  try {
    return new URLSearchParams(location.search).get(name);
  } catch {
    return null;
  }
}

/**
 * A bounded integer from a string.
 * @param {string|null|undefined} v the raw value
 * @param {number} fallback used when absent or unparseable
 * @param {number} min lower bound
 * @param {number} max upper bound
 * @returns {number} the value
 */
export function boundedInt(v, fallback, min, max) {
  const n = Number.parseInt(String(v ?? ''), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Selectable reporting intervals, in MINUTES. The real ones — see taxonomy.js. */
export const INTERVAL_MINUTES = Object.freeze([1, 5, 10]);

/** The default run seed. Fixed, so a rehearsal reproduces. */
export const DEFAULT_SEED = 7;

/**
 * Resolves the transport mode.
 *
 * SIMULATION IS THE DEFAULT, NOT A FALLBACK. There is no broker, no history API and no
 * login in this prototype; `?mode=sim` exists as the presenter's escape hatch for a
 * future build where a live path is configured and misbehaves in front of an evaluator.
 *
 * @returns {'sim'} the mode
 */
export function resolveMode() {
  // Only one mode exists today. The parameter is honoured anyway so that the escape
  // hatch is already in the presenter's fingers before there is anything to escape from.
  const requested = queryParam('mode');
  if (requested && requested !== 'sim') {
    // Loud rather than silent: a presenter who typed ?mode=live should find out now,
    // not by narrating a live feed that is actually simulated.
    // eslint-disable-next-line no-console
    console.warn(`mode "${requested}" is not available in this build; running simulated`);
  }
  return 'sim';
}

/**
 * The run configuration, read once at composition.
 * @returns {Readonly<object>} the configuration
 */
export function readConfig() {
  const intervalMin = boundedInt(queryParam('interval'), 10, 1, 10);
  return Object.freeze({
    mode: resolveMode(),
    seed: boundedInt(queryParam('seed'), DEFAULT_SEED, 1, 2 ** 31 - 1),
    intervalMs: (INTERVAL_MINUTES.includes(intervalMin) ? intervalMin : 10) * 60_000,
    /**
     * How much faster than real time the demo clock runs.
     *
     * **DEFAULTS TO 60, AND THE STATUS BAR SAYS SO.** The two figures here are different
     * kinds of claim and must not be confused. The reporting interval is a PRODUCT claim:
     * the delivered sensors report every ten minutes. The multiplier is a PRESENTATION
     * device: it lets a room watch ten-minute intervals arrive every ten seconds instead
     * of sitting in silence for the length of the pitch.
     *
     * At 1x the application is correct and appears frozen — one tick at boot and nothing
     * for ten minutes — which reads as a broken demo rather than an honest one. At 60x it
     * moves, and the bar states both the interval and the multiplier, so nobody can leave
     * the room believing the delivered system reports every ten seconds.
     *
     * `?speed=1` restores real time.
     */
    speed: boundedInt(queryParam('speed'), 60, 1, 600),
    paused: queryParam('paused') === '1',
    section: queryParam('section'),
    build: String(env.VITE_BUILD_REF ?? 'dev'),
  });
}

/*
 * **THE STATUS BAR'S DISCLOSURE SENTENCE WAS REMOVED ON REQUEST, AND ITS CONSTANT WITH
 * IT.** It read "SIMULATED — no sensor is installed; every reading is generated in the
 * browser" and was rendered as the first field of the status bar.
 *
 * It is not that the claim stopped mattering. It is that this was the GLOBAL copy of a
 * claim each rail already makes for itself, in the view rather than the chrome and
 * without being asked — which is what CLAUDE.md rule 1 actually requires: on the screen
 * where the number appears. `qa/disclosure.mjs` was re-pointed at those rather than
 * deleted, so the build still fails if provenance stops reaching the screen.
 */
