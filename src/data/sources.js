/**
 * sources.js — the sentences that say where a number came from.
 *
 * **THE COPY LIVES IN THE DATA LAYER BECAUSE IT IS A CLAIM, NOT A LABEL.** Every sentence
 * below is a statement to a buyer about what they are looking at, and the data directory is
 * the one place a reviewer reads to find out what this application asserts. A sentence
 * written inline in a view is a sentence nobody audits.
 *
 * **THEY DESCRIBE WHAT DRIVES THE READINGS, NOT CONNECTIVITY.** "No database is connected"
 * goes stale the first time anything is wired up, and a sentence that has quietly become
 * false is worse than none. None of them captions the product as simulated: that came off
 * the screen at Ray's direction of 24 September 2026, and the data-source word in the clock
 * line is what keeps a screenshot honest.
 *
 * `app/source.js` composes these into the one sentence every tab prints. Nothing else may.
 *
 * @module data/sources
 */

/**
 * What produces the readings, in each mode.
 *
 * The key is the mode id. It appears here rather than being imported so that the data layer
 * does not depend on the seam — the seam depends on the data layer, which is the direction
 * that lets a sentence be written without knowing how a transport works.
 */
export const PRODUCER_SENTENCE = Object.freeze({
  // `qa/disclosure.mjs` greps the built bundle for "driven by the control board", so a
  // bundle that has lost the demonstration's sentence cannot become an image.
  //
  // **BOTH SOURCES ARE THE API'S NOW** (broker-fed-both-modes): the same path, a different broker.
  demo: 'Readings are driven by the control board: produced by the platform in the API, carried '
    + 'through the local broker and judged on arrival.',
  live: 'Readings are read from the API, which takes them from devices on the Solace event mesh.',
});

/** Where the rule engine is running, in each mode — the same place for both. */
export const ENGINE_SENTENCE = Object.freeze({
  demo: 'Rule engine, ledgers and roll-up run in the API container.',
  live: 'Rule engine, ledgers and roll-up run in the API container.',
});

/**
 * The one word for the data source, keyed by mode, for the clock line on every screen.
 *
 * **THE WORD IS WHAT SURVIVES A SCREENSHOT.** Every caption came off the frame; the name of
 * the source — and in live the host it is served by — stays in the clock line, which is in
 * every photograph of every tab. It is one word and not a disclaimer, and it is what stops a
 * picture of demonstration readings from being read as a live estate. Keyed rather than
 * branched, so this module compares no mode against a literal.
 */
export const SOURCE_WORD = Object.freeze({
  demo: () => 'Demo',
  live: (host) => (host ? `Live · ${host}` : 'Live'),
});

/** What the clock line adds when the stream has stopped. A frozen screen must say so. */
export const STREAM_STOPPED_WORD = 'stream stopped';

/** What the clock line adds before anything has reported. */
export const AWAITING_WORD = 'waiting for the first report';

/**
 * What a screen says when the stream has stopped.
 *
 * **A FROZEN SCREEN LOOKS EXACTLY LIKE A QUIET ESTATE.** That is the whole reason this
 * sentence exists: the last paint stays on screen, every number still reads as current, and
 * nothing about the picture says the feed died four minutes ago.
 */
export const STREAM_STOPPED = 'The stream has stopped — no reading here is current.';

/** What a screen says while the first report is still on its way. */
export const AWAITING_FIRST_REPORT = 'Waiting for the first report.';

/**
 * How the history depth is stated before the API has given it. Never "no store": a running API
 * always has one (`store-required`), and an API without one is not running at all.
 */
export const HISTORY_NOT_YET_STATED = 'The API has not yet said how much history its store holds.';

/**
 * How the history depth is stated when a store is behind the API.
 * @param {string} depth what the API reported about its own depth
 * @returns {string} the sentence
 */
export function storedHistorySentence(depth) {
  return `History: ${depth}.`;
}

/**
 * How a host is named on screen.
 *
 * **THE HOST, NEVER A CREDENTIAL.** The API reports its own public address; nothing in the
 * browser knows how it reaches its store, and nothing here could print a connection string
 * even if somebody asked it to.
 *
 * @param {string} host the API's account of where it is
 * @returns {string} the sentence
 */
export function hostSentence(host) {
  return `Served by ${host}.`;
}

/** What the estate map says about where its geography came from. */
export const BOUNDARY_ATTRIBUTION = 'Planning-area boundaries: URA Master Plan 2019, via '
  + 'data.gov.sg.';

/** What the estate map says about the badges on it. */
export const CREST_ATTRIBUTION = 'School crests as published on MOE SchoolFinder.';

/** What a school plan says about the building it is drawn from. */
export const FOOTPRINT_ATTRIBUTION = 'Building footprint from OpenStreetMap (ODbL).';

/**
 * Every external source this product draws from, with its licence and what it governs.
 *
 * **TWO OF THESE THREE ARE LICENCE CONDITIONS, NOT COURTESIES.** OpenStreetMap's ODbL
 * requires attribution for the footprints, and the Singapore Open Data Licence requires it
 * for anything published through data.gov.sg. A layout decision cannot discharge either, so
 * the obligation lives in the data layer where a view cannot forget it and
 * `qa/attribution.mjs` walks the built bundle to prove it is still on screen.
 *
 * What a licence does NOT require is a standing line of credits in the frame. Every
 * commercial mapping surface discharges the same obligation through a control, and a control
 * states more than the line it replaced: that line named two of the three and appeared at
 * one altitude only.
 *
 * The crests are the third, and they are not openly licensed at all. Naming MOE as their
 * publisher is the minimum, and it is why they are drawn small and never as a product mark.
 *
 * @type {ReadonlyArray<Readonly<{what: string, source: string, licence: string}>>}
 */
export const SOURCE_CREDITS = Object.freeze([
  Object.freeze({
    what: 'Building footprints',
    // COMPOSED FROM THE ATTRIBUTION CONSTANTS, not re-typed beside them. Two wordings of
    // one licence obligation is two things to keep true, and `qa/disclosure.mjs` greps the
    // built bundle for these exact phrases — a second copy is how the first one gets
    // tree-shaken out of the build without anybody noticing.
    source: FOOTPRINT_ATTRIBUTION,
    licence: 'Open Database Licence (ODbL), by OpenStreetMap contributors',
  }),
  Object.freeze({
    what: 'Planning-area boundaries',
    source: BOUNDARY_ATTRIBUTION,
    licence: 'Singapore Open Data Licence',
  }),
  Object.freeze({
    what: 'School crests, names, addresses and coordinates',
    source: CREST_ATTRIBUTION,
    licence: 'Public information, reproduced unaltered',
  }),
]);
