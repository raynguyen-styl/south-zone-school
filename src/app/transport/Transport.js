/**
 * Transport.js — the one interface that DEMO and LIVE both satisfy.
 *
 * **THIS FILE IS A CONTRACT, NOT AN IMPLEMENTATION.** It exists so that the two transports
 * are written against the same list of obligations and so a reviewer can see, in one screen,
 * exactly how much of the system changes between the mode a presenter demonstrates and the
 * mode a buyer would run. The answer is: this interface, and nothing above it.
 *
 * `src/app/transport/demoTransport.js` holds the platform in the browser and answers
 * synchronously. `src/app/transport/liveTransport.js` holds an event stream and a handful of
 * fetches, and takes its source line verbatim from the API. Every view, the store and both
 * scenes are written against the seven operations below and have no idea which one is
 * running — `qa/no-mode-literals.mjs` fails the build if the word DEMO or LIVE appears
 * outside this directory and the data layer.
 *
 * **A COMMAND THAT ONLY ONE MODE CAN HONOUR IS REFUSED IN WORDS, NEVER HIDDEN.** LIVE runs
 * at one times real time, so it cannot step the clock; it says so, on screen, with the
 * control still visible. A control that vanishes between modes contradicts the claim that
 * the two are one system more loudly than a disabled one ever could.
 *
 * @module app/transport/Transport
 */

/**
 * What the screen says about where its data comes from.
 *
 * **COMPOSED IN ONE PLACE AND PRINTED VERBATIM.** In LIVE the API composes `sourceLine` from
 * its own state — which source is running, whether a broker is attached, whether history is
 * a database or a window — and the browser prints exactly that string. A browser that
 * assembled its own sentence could word a claim the system is not actually doing, which is
 * the failure this whole disclosure layer exists to prevent.
 *
 * @typedef {object} SourceDescription
 * @property {string} mode        which mode is running; the only place the word appears
 * @property {string} sourceLine  the full sentence the chip, the legend and every footer print
 * @property {string} quality     `measured`, `simulated` or `mixed` across what is flowing
 * @property {boolean} connected  whether the stream is currently delivering
 * @property {number} missedHeartbeats how many heartbeats have been missed, zero in DEMO
 * @property {string} rulesHost   where the rule engine is evaluating, in words
 * @property {{kind: string, depth: string}} history what replay can reach, and how deep
 * @property {ReadonlyArray<string>} refusedCommands commands this mode cannot honour
 * @property {string} [refusedReason] why, in a sentence fit to show
 */

/**
 * @typedef {object} Transport
 *
 * @property {(handlers: {onEnvelope: (e: object) => void, onStatus: (d: SourceDescription) => void}) => Promise<void>} start
 *   Begins delivering. Resolves once the first snapshot has been applied, so a caller can
 *   render a populated screen rather than an empty one that fills in a moment later.
 *
 * @property {() => Promise<void>} stop
 *   Stops delivering and releases the stream. Must be safe to call twice, because a mode
 *   toggled quickly is a mode toggled twice.
 *
 * @property {(command: object) => Promise<object>} command
 *   Sends a command and resolves with its outcome. A command this mode cannot honour
 *   rejects with an Error whose message is fit to put on screen, naming why.
 *
 * @property {() => Promise<Array<object>>} snapshot
 *   Every device's current state, so a viewer who has just switched mode sees a full screen
 *   inside a second rather than waiting a reporting interval for the first envelope.
 *
 * @property {(query: {schoolId: string, fromMs: number, toMs: number}) => Promise<Array<object>>} history
 *   Readings over a window, for replay and for the trend cards. What it can reach differs by
 *   mode and `describe().history` states the depth in words, because a window held in a tab
 *   and four hundred days in a database are different promises.
 *
 * @property {() => SourceDescription} describe
 *   What the screen says about its data source. Called on every status change.
 *
 * @property {() => Promise<void>} restore
 *   Rebuilds the ledgers after a reconnection or a mode change, so an acknowledgement made
 *   before the switch is still an acknowledgement after it.
 */

/**
 * The operations a transport must implement. Used by the tests that assert both transports
 * satisfy the same interface, so neither can quietly grow a capability the other lacks.
 *
 * @type {ReadonlyArray<string>}
 */
export const TRANSPORT_OPERATIONS = Object.freeze([
  'start', 'stop', 'command', 'snapshot', 'history', 'describe', 'restore',
]);

/**
 * Checks that an object satisfies the transport interface.
 *
 * **CALLED IN A TEST, NOT AT RUNTIME.** The point is to fail a build when one transport
 * grows an operation the other has not, which is how the two modes would begin to diverge.
 *
 * @param {object} candidate the transport
 * @returns {string[]} the operations it is missing; empty when it satisfies the interface
 */
export function missingOperations(candidate) {
  if (!candidate || typeof candidate !== 'object') return [...TRANSPORT_OPERATIONS];
  return TRANSPORT_OPERATIONS.filter((op) => typeof candidate[op] !== 'function');
}
