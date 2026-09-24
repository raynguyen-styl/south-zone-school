/**
 * source.js — the one place the data-source sentence is composed.
 *
 * **EVERY SCREEN PRINTS THIS AND NO SCREEN WRITES IT.** The session menu, the exported
 * report and the transports' own descriptions all state where the numbers came from, and
 * they all call `sourceSentence`. That is the mechanical half of working-agreement rule 1: a
 * disclosure written in seven places is a disclosure that will be right in six of them.
 *
 * **IN LIVE, THE SENTENCE IS THE SERVER'S ACCOUNT OF ITSELF.** The browser does not decide
 * what the API is doing; it asks, and prints the answer. A client that composed the live
 * sentence from its own assumptions would keep printing "reading from the store" after the
 * store had gone away, which is exactly the case the sentence exists for.
 *
 * @module app/source
 */

import {
  AWAITING_FIRST_REPORT, AWAITING_WORD, ENGINE_SENTENCE, hostSentence, IN_MEMORY_HISTORY,
  NO_SENSOR_INSTALLED, PRODUCER_SENTENCE, SOURCE_WORD, storedHistorySentence,
  STREAM_STOPPED, STREAM_STOPPED_WORD,
} from '../data/sources.js';

/**
 * @typedef {object} SourceState
 * @property {string} mode        which data source is selected
 * @property {boolean} connected  whether the stream is delivering
 * @property {boolean} reported   whether anything has been reported yet
 * @property {string|null} host   what the API says about where it is, in live
 * @property {string|null} depth  what the API says about its history, in live
 */

/**
 * The sentence every surface prints.
 *
 * Composed from the mode's own copy plus whatever the server said about itself, in that
 * order, so a reader gets the most important fact — who made this number — first.
 *
 * @param {SourceState} state what the application currently knows
 * @returns {string} the sentence
 */
export function sourceSentence(state) {
  const parts = [PRODUCER_SENTENCE[state.mode], ENGINE_SENTENCE[state.mode]];

  if (state.host) parts.push(hostSentence(state.host));
  parts.push(state.depth ? storedHistorySentence(state.depth) : IN_MEMORY_HISTORY);

  // THE STREAM'S STATE GOES LAST AND IS THE ONE THING THAT CHANGES THE READING OF
  // EVERYTHING BEFORE IT. A screen whose feed has stopped is still showing numbers, and
  // they are still true about the moment they describe — they are simply not now.
  if (!state.connected) parts.unshift(STREAM_STOPPED);
  else if (!state.reported) parts.unshift(AWAITING_FIRST_REPORT);

  return parts.join(' ');
}

/**
 * The one word on every screen, for the clock line.
 *
 * **THIS IS THE PART OF RULE 1 THAT IS IN THE SCREENSHOT.** The chip and the paragraph came
 * off the frame; what is left without interaction is the name of the data source — and in
 * live the host it is served by — in the line that already carries the clock. A stream that
 * has stopped, or has not yet reported, says so in the same line, because a frozen screen
 * and a quiet estate look identical and the difference is the only thing that matters.
 *
 * The full sentence is one interaction away, under the control that changes the source.
 *
 * @param {SourceState} state what the application currently knows
 * @returns {string} the word, or the word with the stream's state after it
 */
export function sourceWord(state) {
  const word = SOURCE_WORD[state.mode](state.host ?? null);
  if (!state.connected) return `${word} · ${STREAM_STOPPED_WORD}`;
  if (!state.reported) return `${word} · ${AWAITING_WORD}`;
  return word;
}

/**
 * Whether a piece of text carries the durable disclosure.
 *
 * Used by the smoke walk rather than by the application. It exists so that the check and
 * the constant cannot drift: the gate asks this module what the sentence is rather than
 * carrying its own copy of it.
 *
 * @param {string} text the text
 * @returns {boolean} true if the disclosure is present
 */
export function carriesDisclosure(text) {
  return text.includes(NO_SENSOR_INSTALLED);
}

export { NO_SENSOR_INSTALLED };
