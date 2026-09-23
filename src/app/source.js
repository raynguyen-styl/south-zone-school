/**
 * source.js — the one place the data-source sentence is composed.
 *
 * **EVERY SCREEN PRINTS THIS AND NO SCREEN WRITES IT.** Four tabs, a control board, a room
 * panel and an exported report all state where their numbers came from, and they all call
 * `sourceSentence`. That is the mechanical half of working-agreement rule 1: a disclosure
 * written in seven places is a disclosure that will be right in six of them.
 *
 * **IN LIVE, THE SENTENCE IS THE SERVER'S ACCOUNT OF ITSELF.** The browser does not decide
 * what the API is doing; it asks, and prints the answer. A client that composed the live
 * sentence from its own assumptions would keep printing "reading from the store" after the
 * store had gone away, which is exactly the case the sentence exists for.
 *
 * @module app/source
 */

import {
  AWAITING_FIRST_REPORT, ENGINE_SENTENCE, hostSentence, IN_MEMORY_HISTORY,
  NO_SENSOR_INSTALLED, PRODUCER_SENTENCE, storedHistorySentence, STREAM_STOPPED,
} from '../data/sources.js';
import { modeChoice } from './transport/modes.js';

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
 * A short form, for a chip in the navigation bar.
 *
 * **SHORT IS NOT THE SAME AS VAGUE.** It still names the mode as a word and still says
 * whether the stream is alive, because those are the two facts that change how every
 * number on screen should be read. The full sentence is a click away and on every tab.
 *
 * @param {SourceState} state what the application currently knows
 * @returns {string} the chip's text
 */
export function sourceChip(state) {
  const choice = modeChoice(state.mode);
  if (!state.connected) return `${choice.label} · stream stopped`;
  if (!state.reported) return `${choice.label} · awaiting first report`;
  return `${choice.label} · ${state.host ?? 'in this browser'}`;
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
