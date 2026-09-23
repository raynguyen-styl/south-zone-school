/**
 * packages/index.js — every school package the build carries, and which are installed.
 *
 * **A PACKAGE IS A SHAPE; THE ROSTER SAYS WHICH SCHOOL HAS IT.** Nothing in this directory
 * names a school, which is what lets `qa/no-campus-literals.mjs` hold across the whole data
 * layer bar one file. The roster owns the mapping, because the roster is the one place a
 * school exists.
 *
 * **INSTALLED VERSUS AUTHORED IS THE WHOLE ONBOARDING STORY.** Three packages are authored
 * and validated in this build. Two are installed, and their schools have blocks, rooms,
 * devices and telemetry. The third is authored to exactly the same standard and installed
 * nowhere, so its school is a grey crest on the estate carrying no reading of any kind —
 * until somebody onboards it, which is a click that moves a plan id from one list to the
 * other. No rebuild, no deploy, no code.
 *
 * @module data/packages
 */

import BUKIT_PURMEI from './bukit-purmei.js';
import HENDERSON_ROAD from './henderson-road.js';
import REDHILL_CLOSE from './redhill-close.js';

/**
 * Every authored package, by plan id.
 * @type {ReadonlyMap<string, Readonly<object>>}
 */
const AUTHORED = new Map([
  [HENDERSON_ROAD.id, HENDERSON_ROAD],
  [REDHILL_CLOSE.id, REDHILL_CLOSE],
  [BUKIT_PURMEI.id, BUKIT_PURMEI],
]);

/**
 * The plans installed when the build boots.
 *
 * Two, because the brief asks for two schools onboarded and a third ready. Adding a third
 * entry here would install it at boot and delete the onboarding demonstration, so the line
 * says so.
 *
 * @type {ReadonlyArray<string>}
 */
export const INSTALLED_AT_BOOT = Object.freeze([HENDERSON_ROAD.id, REDHILL_CLOSE.id]);

/**
 * Plans that are authored, validated and deliberately not installed.
 * @type {ReadonlyArray<string>}
 */
export const STAGED = Object.freeze([BUKIT_PURMEI.id]);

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

/** Every plan installed right now, in a stable order. @returns {string[]} the ids */
export function installedPlans() {
  return authoredPlans().filter((id) => installedNow.has(id));
}

/**
 * Installs an authored package.
 *
 * @param {string} planId the plan
 * @returns {void}
 * @throws {Error} if the plan is not authored, or is already installed
 */
export function installPlan(planId) {
  if (!AUTHORED.has(planId)) {
    throw new Error(`cannot install "${planId}": this build carries no such package.`);
  }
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
