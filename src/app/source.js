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
  AWAITING_FIRST_REPORT, AWAITING_WORD, ENGINE_SENTENCE, hostSentence, HISTORY_NOT_YET_STATED,
  PRODUCER_SENTENCE, SOURCE_WORD, storedHistorySentence,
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
 * **BOTH SOURCES ARE THE API'S NOW** (broker-fed-both-modes), so when the API has said what it is
 * serving (`state.served`), that sentence is the body, verbatim. Before it has, the mode's own
 * copy stands in. Either way the stream's state goes in front — the one fact that changes the
 * reading of everything after it.
 *
 * @param {SourceState & {served?: string}} state what the application currently knows
 * @returns {string} the sentence
 */
export function sourceSentence(state) {
  const parts = state.served
    ? [state.served]
    : [PRODUCER_SENTENCE[state.mode], ENGINE_SENTENCE[state.mode]];

  if (!state.served) {
    if (state.host) parts.push(hostSentence(state.host));
    parts.push(state.depth ? storedHistorySentence(state.depth) : HISTORY_NOT_YET_STATED);
  }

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
 * **THIS IS THE PART OF RULE 1 THAT IS IN THE SCREENSHOT.** Every caption came off the
 * frame; what is left without interaction is the name of the data source — and in live the
 * host it is served by — in the line that already carries the clock. A stream that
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

