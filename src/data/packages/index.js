/**
 * packages/index.js — every school package the build carries, and which are installed.
 *
 * **A PACKAGE IS A SHAPE; THE ROSTER SAYS WHICH SCHOOL HAS IT.** Nothing in this directory
 * names a school, which is what lets `qa/no-campus-literals.mjs` hold across the whole data
 * layer bar one file. The roster owns the mapping, because the roster is the one place a
 * school exists.
 *
 * **THE BUILD CARRIES THE TWO SCHOOLS INSTALLED AT BOOT, AND NOTHING STAGED.** A third school
 * reaches the platform as a floor plan file uploaded on stage — for the demonstration,
 * `onboarding/radin-mas-primary.floorplan.json` — and `platform/package/floorPlan.js` turns it
 * into a package. So the only way the third school exists is the upload the room watched. No
 * rebuild, no deploy, no code.
 *
 * @module data/packages
 */

import HENDERSON_ROAD from './henderson-road.js';
import REDHILL_CLOSE from './redhill-close.js';

/**
 * Every authored package, by plan id.
 * @type {ReadonlyMap<string, Readonly<object>>}
 */
const AUTHORED = new Map([
  [HENDERSON_ROAD.id, HENDERSON_ROAD],
  [REDHILL_CLOSE.id, REDHILL_CLOSE],
]);

/**
 * The plans installed when the build boots: every package the build carries.
 *
 * Two, because the brief asks for two schools onboarded and a third ready. The third is a
 * file, not an entry here, and `qa/package-validity.mjs` fails if the build carries a package
 * it does not install.
 *
 * @type {ReadonlyArray<string>}
 */
export const INSTALLED_AT_BOOT = Object.freeze([HENDERSON_ROAD.id, REDHILL_CLOSE.id]);

/**
 * Plans installed during this session, on stage.
 *
 * **IT DOES NOT PERSIST, AND THE ONBOARDING SCREEN SAYS SO.** A reload returns the
 * demonstration to two schools, which is the correct behaviour for a browser-hosted
 * prototype and the wrong thing to discover by accident. In live mode the API owns this
 * list and it survives a restart; the seam is the same either way.
 *
 * @type {Set<string>}
 */
const installedNow = new Set(INSTALLED_AT_BOOT);

/** Every authored plan id. @returns {string[]} the ids */
export function authoredPlans() {
  return [...AUTHORED.keys()];
}

/** Whether a plan id is authored in this build. @param {string} id the plan @returns {boolean} yes */
export function isAuthored(id) {
  return AUTHORED.has(id);
}

/**
 * An authored package by plan id.
 * @param {string} planId the plan
 * @returns {Readonly<object>} the package
 * @throws {Error} for a plan this build does not carry
 */
export function packageFor(planId) {
  const pkg = AUTHORED.get(planId);
  if (!pkg) {
    throw new Error(
      `no package "${planId}" in this build. Authored: ${authoredPlans().join(', ')}.`,
    );
  }
  return pkg;
}

/** Whether a plan is installed right now. @param {string} planId the plan @returns {boolean} yes */
export function isInstalled(planId) {
  return installedNow.has(planId);
}

/**
 * Every plan the build carries that is installed right now, in a stable order — what a host
 * installs from the build. An uploaded plan is installed but not carried, so it is not here.
 * @returns {string[]} the ids
 */
export function installedPlans() {
  return authoredPlans().filter((id) => installedNow.has(id));
}

/**
 * Records a plan as installed: one the build carries, or one uploaded as a floor plan file.
 *
 * @param {string} planId the plan
 * @returns {void}
 * @throws {Error} if the plan is already installed
 */
export function installPlan(planId) {
  if (installedNow.has(planId)) {
    throw new Error(`"${planId}" is already installed.`);
  }
  installedNow.add(planId);
}

/**
 * Returns the installed set to what the build shipped with.
 *
 * For tests and for the presenter's reset between rehearsals. Nothing in the running
 * application calls it, because an onboarding that can be silently undone is an onboarding
 * the audience cannot trust.
 *
 * @returns {void}
 */
export function resetInstalled() {
  installedNow.clear();
  for (const id of INSTALLED_AT_BOOT) installedNow.add(id);
}
