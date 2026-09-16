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
