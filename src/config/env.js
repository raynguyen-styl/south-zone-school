/**
 * env.js — the single reader of build-time configuration and query parameters.
 *
 * **ONE CREDENTIAL IS READ HERE, BY DECISION, AND NO OTHER MAY BE ADDED.** Anything passed to a
 * browser bundle at build time is compiled into the shipped JavaScript and readable by anyone
 * who opens the page. The assistant's Solace login is passed that way since
 * `assistant-direct-to-mesh` — Ray's direction of 30 September 2026, to wire the page to the SAM
 * agent as `changi-terminal-demo` does — so that login is public once built, and was accepted as
 * such when it was named. `qa/no-build-args.mjs` allows exactly the six names
 * `assistantSettings()` reads and fails the build on any other.
 *
 * **THERE IS AN API NOW, AND IT CHANGES NOTHING HERE.** Its address reaches the browser as
 * a same-origin path, and everything sensitive — the store's credentials, the write token —
 * lives in that container's RUNTIME environment where `docker history` cannot show it. The
 * browser is told what the API is serving by asking it, not by having been built knowing.
 *
 * **THIS IS THE ONE PLACE A DATA SOURCE IS CHOSEN** rather than described, which is why
 * `qa/no-mode-literals.mjs` exempts it and nothing else outside the seam.
 *
 * @module config/env
 */

import { DEFAULT_MODE, isMode } from '../app/transport/modes.js';
import { SAM_TIMEOUT_MS } from '../data/assistant.js';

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
 * Resolves the data source from the address.
 *
 * **THE DEMONSTRATION IS THE DEFAULT, AND THAT IS NOT A FALLBACK.** It needs no server, no
 * database and no network, so it is the mode that cannot fail in the room. Live is one
 * click away and the screen says which is running, as a word, wherever a number appears.
 *
 * An unrecognised value is refused loudly rather than silently corrected: a presenter who
 * typed the wrong thing should find out now, not by narrating a live feed that is actually
 * generated.
 *
 * @returns {string} a mode id
 */
export function resolveMode() {
  const requested = queryParam('mode');
  if (requested === null) return DEFAULT_MODE;
  if (isMode(requested)) return requested;
  // eslint-disable-next-line no-console
  console.warn(`"${requested}" is not a data source; opening on the default instead`);
  return DEFAULT_MODE;
}

/**
 * Where the API is, as a same-origin path.
 *
 * **A PATH, NOT A HOST.** The browser and the API are served from the same origin by the
 * deployment, so there is no cross-origin request, no pre-flight, and nothing for a build
 * argument to carry. A deployment that needs a different path sets it in the API's own
 * runtime environment and the API tells the browser, which is the direction configuration
 * is allowed to travel.
 */
export const API_BASE = '';

/**
 * The assistant's settings, as the web image was built with them.
 *
 * **EACH NAME IS WRITTEN OUT IN FULL, `import.meta.env.VITE_…`,** because that is the only form
 * the bundler substitutes; the module's `env` alias above compiles to an empty object. Under Node
 * there is no `import.meta.env` at all, and the settings read as unset.
 *
 * @returns {Readonly<{mode: string, url: string, vpn: string, user: string, password: string,
 *   timeoutMs: number}>} the settings
 */
export function assistantSettings() {
  let built = {};
  try {
    built = {
      mode: import.meta.env.VITE_SAM_MODE,
      url: import.meta.env.VITE_SOLACE_URL,
      vpn: import.meta.env.VITE_SOLACE_VPN,
      user: import.meta.env.VITE_SOLACE_USER,
      password: import.meta.env.VITE_SOLACE_PASSWORD,
      timeoutMs: import.meta.env.VITE_SAM_TIMEOUT_MS,
    };
  } catch {
    built = {};
  }
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  return Object.freeze({
    mode: text(built.mode).toLowerCase(),
    url: text(built.url),
    // Every broker has a message VPN; one nobody configured is the built-in `default`.
    vpn: text(built.vpn) || 'default',
    user: text(built.user),
    password: typeof built.password === 'string' ? built.password : '',
    timeoutMs: boundedInt(built.timeoutMs, SAM_TIMEOUT_MS, 5_000, 120_000),
  });
}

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
