/**
 * energy.js — what the energy screen is allowed to claim, and on what basis.
 *
 * **THIS FILE HOLDS NO TARIFF AND NO CURRENCY, AND THAT IS DELIBERATE.** A presales saving
 * computed from a rate we assumed is the most challengeable number on a bid: the buyer's
 * contracted rate is not ours to guess, and a figure derived from a guess invites the
 * meeting to be about the guess. The screen takes their rate as an input instead.
 *
 * The strings here are the sentences the screen says about its own numbers, kept beside
 * the rest of the synthetic data so a reviewer reading `src/data/` sees every claim the
 * product makes without opening a UI module.
 *
 * @module data/energy
 */

import { sensorTypeById } from './taxonomy.js';

/**
 * What the utilisation percentage is a percentage of.
 *
 * **A PERCENTAGE WITHOUT ITS DENOMINATOR IS A RUMOUR.** "68% utilised" invites an estates
 * manager to compare it against a figure of their own that was computed differently. This
 * says which rooms are in the count and which are not.
 */
export const UTILISATION_BASIS = 'Counted across rooms that have a people-counting sensor '
  + 'and a stated capacity, at the most recent report from each. Rooms without a counter, '
  + 'and rooms whose counter has gone quiet, are outside the figure rather than counted as '
  + 'empty. This is one instant and not an average across the day — read before classes '
  + 'start it will be low, and the halls in the denominator are the largest part of it.';

/**
 * Said wherever a headcount appears, because a buyer asking "how do you count people in a
 * school?" deserves the answer before they ask it.
 *
 * Taken from the sensor type itself rather than restated here, so the screen and the
 * taxonomy cannot drift apart. There are no cameras anywhere in this sensor model; in a
 * school that is a design constraint, not an implementation detail.
 */
export const NO_CAMERA_NOTE = sensorTypeById('people-count').privacyNote
  ?? 'Doorway thermal/mmWave count. No camera, no image, no recording.';

/**
 * The bands the energy overlay draws a room in.
 *
 * **A FRACTION OF THE CIRCUIT'S RATING, NEVER AN ABSOLUTE WATTAGE.** A corridor way is
 * rated at 1.2 kW and a plant room at 22 kW; two thousand watts is a fault in one and an
 * idle circuit in the other. Banding on absolute load would paint every plant room red
 * and every corridor green, which tells a facilities manager nothing they did not
 * already know about the size of the rooms.
 *
 * `word` is not decoration. DoD 5: a reviewer may be colour-blind, and the pitch room's
 * projector renders amber and green almost identically.
 *
 * @type {ReadonlyArray<Readonly<{id: string, word: string, upTo: number, note: string}>>}
 */
export const ENERGY_BANDS = Object.freeze([
  Object.freeze({
    id: 'LOW',
    word: 'LOW',
    upTo: 0.25,
    note: 'Under a quarter of the circuit rating. Standby, or a space genuinely unused.',
  }),
  Object.freeze({
    id: 'TYPICAL',
    word: 'TYPICAL',
    upTo: 0.85,
    note: 'Between a quarter and 85 per cent of rating — the band a working space sits '
      + 'in during the school day.',
  }),
  Object.freeze({
    id: 'HIGH',
    word: 'HIGH',
    upTo: Infinity,
    note: 'Above 85 per cent of the circuit rating. Not a fault on its own; it is the '
      + 'headroom question a facilities manager asks before adding load to a way.',
  }),
]);

/**
 * Which band a room's circuit is in.
 *
 * Returns `null` when there is nothing to band — no circuit sensor, no rating, or no
 * reading. **A ROOM WITH NO ENERGY SENSOR IS NOT A ROOM DRAWING NO POWER**, and a room
 * whose sensor has gone quiet is not an idle one. Both are the platform not knowing, and
 * the plan already has a way of saying that: the hatch it uses for rooms phase one has
 * not reached. Painting either at the bottom of the scale would be the DoD 3 defect in a
 * new place — absence rendered as a nominal reading.
 *
 * @param {number|null|undefined} watts the measured load
 * @param {number|null|undefined} ratedW what the circuit is rated at
 * @returns {Readonly<object>|null} the band, or null if there is nothing to say
 */
export function energyBand(watts, ratedW) {
  if (!Number.isFinite(watts) || !Number.isFinite(ratedW) || ratedW <= 0) return null;
  const fraction = watts / ratedW;
  return ENERGY_BANDS.find((b) => fraction < b.upTo) ?? ENERGY_BANDS[ENERGY_BANDS.length - 1];
}

/**
 * Said on the plan whenever the energy overlay is active, without interaction.
 *
 * CLAUDE.md rule 1. A coloured floor plan is the most credible-looking surface in this
 * prototype and the one a facilities buyer is most likely to photograph. It states what
 * it is, on itself, where the photograph would catch it.
 *
 * **NO TARIFF AND NO CURRENCY.** This module has never held a rate and this overlay does
 * not introduce one: a saving computed from a rate we guessed is the most challengeable
 * number on a bid, and it would make the meeting about the guess.
 */
export const OVERLAY_PROVENANCE = 'Simulated circuit load, not metered consumption — no '
  + 'meter is installed at this campus. Banded as a fraction of each circuit rating, not '
  + 'as an absolute wattage, and stated as load rather than as money.';

/**
 * How the overlay states its own coverage.
 *
 * **THE OVERLAY HAS TO ADMIT HOW MUCH OF THE FLOOR IT CAN SEE.** Only corridors, halls
 * and plant rooms carry a circuit-energy sensor, so most of a floor has no value —
 * and a viewer looking at a mostly hatched plan deserves the count rather than the
 * impression that the feature is broken.
 *
 * @param {number} banded rooms with a circuit reading
 * @param {number} total rooms on the floor
 * @param {ReadonlyArray<string>} [elsewhere] floors on this campus that do have one
 * @returns {string} the sentence
 */
export function coveragePhrase(banded, total, elsewhere = []) {
  if (banded === 0) {
    // **A DEAD END IS WORSE THAN A LIMITATION, SO SAY WHERE THE COVERAGE IS.**
    //
    // Phase one meters a handful of circuits per campus — corridors, halls and plant
    // rooms — so most floors have none at all, and a presenter who clicks Energy on the
    // wrong floor sees a wholly hatched plan and concludes the feature is broken. It is
    // not broken; it is honest about a small pilot. Naming the floors that do have a
    // sensor turns that from a dead end into a direction, without overstating anything.
    const head = `No room on this floor carries a circuit-energy sensor, so none is `
      + `banded. The ${total} rooms are drawn as unknown rather than as idle.`;
    if (elsewhere.length === 0) return head;
    const list = elsewhere.length === 1
      ? elsewhere[0]
      : `${elsewhere.slice(0, -1).join(', ')} and ${elsewhere[elsewhere.length - 1]}`;
    return `${head} On this campus the metered circuits are on ${list}.`;
  }
  return `${banded} of ${total} rooms on this floor carry a circuit-energy sensor. The `
    + 'rest are drawn as unknown — not as drawing no power.';
}

/**
 * Validation, at module construction.
 *
 * Bands that did not ascend, or a scale with no open top, would leave a load with no band
 * to fall into — and a room with no band is a room the overlay silently skips.
 */
{
  let last = 0;
  for (const b of ENERGY_BANDS) {
    if (!(b.upTo > last)) throw new Error(`energy band "${b.id}" does not ascend`);
    if (!b.word || !b.note) throw new Error(`energy band "${b.id}" is missing its basis`);
    last = b.upTo;
  }
  if (ENERGY_BANDS[ENERGY_BANDS.length - 1].upTo !== Infinity) {
    throw new Error('the top energy band must be open, or a load can fall outside them all');
  }
}
