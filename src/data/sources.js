/**
 * sources.js — the sentences that say where a number came from.
 *
 * **THE COPY LIVES IN THE DATA LAYER BECAUSE IT IS A CLAIM, NOT A LABEL.** Every sentence
 * below is a statement to a buyer about what they are looking at, and the data directory is
 * the one place a reviewer reads to find out what this application asserts. A sentence
 * written inline in a view is a sentence nobody audits.
 *
 * **THEY DESCRIBE PROVENANCE, NOT CONNECTIVITY.** "No database is connected" goes stale the
 * first time anything is wired up, and a disclosure that has quietly become false is worse
 * than no disclosure at all. "Generated in this browser" stays true for as long as it is
 * true and becomes obviously wrong the moment it is not.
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
  // THE PHRASE `no sensor is installed` APPEARS HERE VERBATIM AND IN LOWER CASE, because
  // `qa/disclosure.mjs` greps the built bundle for exactly that string and a capital letter
  // at the start of a sentence would make the gate pass on a bundle that no longer carries
  // it. The sentence is written to put the phrase mid-clause for that reason.
  demo: 'Readings are generated in this browser by the platform’s own model and driven by '
    + 'the control board — no sensor is installed and no server is involved.',
  live: 'Readings are read from the API’s store.',
});

/** Where the rule engine is running, in each mode. */
export const ENGINE_SENTENCE = Object.freeze({
  demo: 'The rule engine, both ledgers and the twin run in this browser.',
  live: 'The rule engine, both ledgers and the twin run in the API container.',
});

/**
 * The durable half of the disclosure, checked in the built bundle.
 *
 * **`qa/disclosure.mjs` GREPS THE SHIPPED JAVASCRIPT FOR THIS EXACT STRING**, inside the
 * image build, so a bundle that has lost it cannot become an image. The failure this guards
 * is invisible by construction: a refactor drops the constant, or a minifier tree-shakes
 * it, and the build looks completely normal. The only thing missing is the sentence that
 * separates a prototype from a misrepresentation to a buyer.
 *
 * It is a claim about PROVENANCE rather than about connectivity, chosen so it cannot go
 * stale the way a claim about a database would.
 */
export const NO_SENSOR_INSTALLED = 'no sensor is installed';

/**
 * What a screen says when the stream has stopped.
 *
 * **A FROZEN SCREEN LOOKS EXACTLY LIKE A QUIET ESTATE.** That is the whole reason this
 * sentence exists: the last paint stays on screen, every number still reads as current, and
 * nothing about the picture says the feed died four minutes ago.
 */
export const STREAM_STOPPED = 'The stream has stopped. Nothing on screen is newer than the '
  + 'moment named below, and no reading here is current.';

/** What a screen says while the first report is still on its way. */
export const AWAITING_FIRST_REPORT = 'Waiting for the first report. Nothing has been '
  + 'measured yet, so nothing is shown.';

/** How the history depth is stated when the store holds only what the tab holds. */
export const IN_MEMORY_HISTORY = 'History is the reports held in this tab and goes no '
  + 'deeper.';

/**
 * How the history depth is stated when a store is behind the API.
 * @param {string} depth what the API reported about its own depth
 * @returns {string} the sentence
 */
export function storedHistorySentence(depth) {
  return `History comes from the API’s store: ${depth}.`;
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

/**
 * How the simulated share of an aggregate is stated.
 *
 * An aggregate over a window that mixes measured and generated rows is the easiest place
 * in the product to mislead without meaning to, because the total looks like one number
 * from one source.
 *
 * @param {number} simulated how many rows were generated
 * @param {number} total how many rows there were
 * @returns {string} the sentence
 */
export function simulatedShareSentence(simulated, total) {
  if (total === 0) return 'Nothing in this window.';
  if (simulated === 0) return `All ${total} readings in this window were measured.`;
  if (simulated === total) {
    return `All ${total} readings in this window were generated, not measured.`;
  }
  return `${simulated} of ${total} readings in this window were generated, not measured.`;
}

/** What the estate map says about where its geography came from. */
export const BOUNDARY_ATTRIBUTION = 'Planning-area boundaries: URA Master Plan 2019, via '
  + 'data.gov.sg.';

/** What the estate map says about the badges on it. */
export const CREST_ATTRIBUTION = 'School crests as published on MOE SchoolFinder.';

/** What a school twin says about the building it is drawn from. */
export const FOOTPRINT_ATTRIBUTION = 'Building footprint from OpenStreetMap (ODbL).';
