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
  demo: 'Readings are generated in this browser — no sensor is installed, and no server '
    + 'is involved.',
  live: 'Readings are read from the API’s store.',
});

/** Where the rule engine is running, in each mode. */
export const ENGINE_SENTENCE = Object.freeze({
  demo: 'Rule engine, ledgers and roll-up run here.',
  live: 'Rule engine, ledgers and roll-up run in the API container.',
});

/**
 * The one word for the data source, keyed by mode, for the clock line on every screen.
 *
 * **THE WORD IS WHAT SURVIVES A SCREENSHOT NOW.** The disclosure chip and the standing
 * paragraph came off the frame; the name of the source — and in live the host it is served
 * by — stays in the clock line, which is in every photograph of every tab. Keyed rather than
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
export const STREAM_STOPPED = 'The stream has stopped — no reading here is current.';

/** What a screen says while the first report is still on its way. */
export const AWAITING_FIRST_REPORT = 'Waiting for the first report.';

/** How the history depth is stated when the store holds only what the tab holds. */
export const IN_MEMORY_HISTORY = 'History is the reports held in this tab.';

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

/**
 * The compact statement of where the numbers came from, for the one chip that is always on
 * screen.
 *
 * **SHORT IS NOT THE SAME AS OPTIONAL.** Working-agreement rule 1 asks that the screen say
 * where its numbers came from without the reader opening anything. It does not ask for a
 * paragraph, and the paragraph was standing in the frame at every moment of a twenty-minute
 * demonstration, in the region a reader's eye returns to between questions.
 *
 * Two facts decide whether a figure can be trusted: who produced it, and — in live — which
 * host. Everything else in the full sentence is elaboration, and elaboration can be one
 * interaction away, because the clause that leads to it is the thing in the photograph.
 *
 * **THE PHRASE `no sensor is installed` IS HERE VERBATIM** for the same reason it is in
 * `PRODUCER_SENTENCE`: the gate greps for it, and the chip is now the part of the disclosure
 * a reader actually sees.
 *
 * @param {object} state what the application currently knows
 * @returns {string} the chip's text
 */
export function sourceStatement(state) {
  if (!state.connected) return 'The stream has stopped — nothing here is current.';
  if (!state.reported) return AWAITING_FIRST_REPORT;
  return COMPACT_PRODUCER[state.mode](state.host);
}

/**
 * The compact producer clause, keyed by mode exactly as `PRODUCER_SENTENCE` is.
 *
 * Keyed rather than branched, so that this module compares no mode against a literal — the
 * same discipline `qa/no-mode-literals.mjs` holds every module outside the seam to, and the
 * reason the long sentences above are a table too.
 */
const COMPACT_PRODUCER = Object.freeze({
  demo: () => `Generated in this browser — ${NO_SENSOR_INSTALLED}.`,
  live: (host) => `Read from the API — served by ${host ?? 'the API'}, ${NO_SENSOR_INSTALLED}.`,
});
