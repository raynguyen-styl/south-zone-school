/**
 * stagedFloorPlan.mjs — the floor plan file the presenter uploads, as the gates and tests read it.
 *
 * **THE GATES ONBOARD THE FILE THE PRESENTER WILL UPLOAD, NOT A COPY OF IT.** Read from disk
 * and checked by the same function the browser and the API run, so a gate that passes has
 * onboarded exactly what will be onboarded on stage.
 *
 * @module qa/lib/stagedFloorPlan
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { campusById, campusForPlan } from '../../src/data/roster.js';
import { roomKind } from '../../src/data/registry.js';
import { checkFloorPlan, parseFloorPlanText } from '../../src/platform/package/floorPlan.js';
import { siteProblems } from '../../src/platform/plan/site.js';

/** Where the prepared file is. */
export const STAGED_FLOOR_PLAN_PATH = join(
  dirname(fileURLToPath(import.meta.url)), '..', '..', 'onboarding', 'radin-mas-primary.floorplan.json',
);

/** @returns {string} the file's text */
export function stagedFloorPlanText() {
  return readFileSync(STAGED_FLOOR_PLAN_PATH, 'utf8');
}

/** @returns {object} the parsed file, as the onboarding screen sends it */
export function stagedFloorPlan() {
  const parsed = parseFloorPlanText(stagedFloorPlanText());
  if (!parsed.ok) throw new Error(`${STAGED_FLOOR_PLAN_PATH}: ${parsed.problems[0].what}`);
  return parsed.file;
}

/** @returns {string} the school the file names */
export function stagedSchool() {
  return stagedFloorPlan().schoolId;
}

/**
 * Checks a parsed file for a school, with the build's own roster and geometry check.
 * @param {object} file the parsed file
 * @param {string} [campusId] the school; the file's own by default
 * @returns {object} the verdict, carrying the package when it passed
 */
export function checkStaged(file = stagedFloorPlan(), campusId = file.schoolId) {
  return checkFloorPlan(file, {
    campusId, campusById, campusForPlan, roomKind, siteProblems,
  });
}

/** @returns {Readonly<object>} the package the prepared file builds */
export function stagedPackage() {
  const verdict = checkStaged();
  if (!verdict.ok) {
    throw new Error(`the prepared floor plan does not validate: ${verdict.problems.map((p) => `${p.where}: ${p.what}`).join('; ')}`);
  }
  return verdict.pkg;
}
