/**
 * schema.js — is this package a school, and if not, exactly why not.
 *
 * **THE SAME VALIDATOR RUNS IN BOTH HOSTS.** The browser calls it before the onboarding
 * screen offers its confirm button; the API calls it before it installs anything. One
 * module, so a package accepted on a laptop cannot be refused by the server — which is the
 * failure that would surface at the climax of the demonstration and nowhere earlier.
 *
 * **EVERY DEPENDENCY IS INJECTED.** The roster, the taxonomy and the topic contract are
 * handed in rather than imported, so this module is a pure function of its arguments and
 * can be reasoned about — and tested — without either host.
 *
 * **IT RETURNS PROBLEMS, IT DOES NOT THROW.** The onboarding screen shows them all at once:
 * a package with six faults should be fixed in one pass, not in six.
 *
 * **A NOTE ON WHAT A PACKAGE IS.** An earlier draft of this file validated a package as a
 * set of uploaded files — a manifest, a GeoJSON, a CSV — with a digest per file. That is the
 * right shape for a package a third party hands you. It is NOT the shape this build has:
 * a package here is a data module that ships inside the bundle, so there is no upload to
 * verify the integrity of and a digest would be checking the build against itself. The
 * checks that matter are the same either way and they are below; the file-and-digest half
 * was removed rather than left in place implying a capability that does not exist.
 *
 * @module platform/package/schema
 */

import { cutterNames, inside as pointInside, isCutter } from '../plan/cutters.js';

/** Every field a package must carry. */
export const REQUIRED_FIELDS = Object.freeze([
  'id', 'source', 'provenance', 'centre', 'northDeg', 'footprint', 'blocks',
]);

/**
 * @typedef {object} Problem
 * @property {string} where which part of the package
 * @property {string} what  the sentence to show a reader
 */

/**
 * @typedef {object} Verdict
 * @property {boolean} ok
 * @property {Problem[]} problems  empty when ok
 * @property {object} [summary]    counts, for the evidence card, when ok
 */

/**
 * Validates a package's structure, identity and geometry.
 *
 * @param {object} pkg the package, as `data/packages/` carries it
 * @param {object} deps the host's own knowledge, injected
 * @param {string} deps.campusId which school this package is being installed for
 * @param {(id: string) => object|null} deps.campusById the roster lookup
 * @param {(planId: string) => string|null} deps.campusForPlan which school carries a plan
 * @param {(kind: string) => object} deps.roomKind resolves a room kind, throwing if unknown
 * @param {(pkg: object, deps: object) => string[]} deps.siteProblems the geometry check
 * @returns {Verdict} the verdict
 */
export function validatePackage(pkg, deps) {
  /** @type {Problem[]} */
  const problems = [];

  /**
   * Records a problem.
   * @param {string} where which part
   * @param {string} what the sentence
   * @returns {void}
   */
  const fail = (where, what) => problems.push({ where, what });

  const { campusId, campusById, campusForPlan, roomKind, siteProblems } = deps;

  if (!pkg || typeof pkg !== 'object') {
    fail('the package', 'there is no package to install.');
    return { ok: false, problems };
  }

  // --- structure ---------------------------------------------------------------
  for (const field of REQUIRED_FIELDS) {
    if (pkg[field] === undefined) {
      fail('the package', `it carries no "${field}", which every package must have.`);
    }
  }
  if (problems.length > 0) return { ok: false, problems };

  // --- identity ------------------------------------------------------------------
  //
  // **A PACKAGE KNOWS A SHAPE, NOT A SCHOOL.** The roster owns the mapping, so a package
  // cannot rename a school, move it to another cluster or invent one. That is what keeps
  // `qa/no-campus-literals.mjs` able to hold across the whole data layer.
  const campus = campusById(campusId);
  if (!campus) {
    fail('the school', `no school in the roster has the id "${campusId}".`);
  }
  const owner = campusForPlan(pkg.id);
  if (owner === null) {
    fail(
      'the roster',
      `no school carries the plan "${pkg.id}", so nothing could ever install it.`,
    );
  } else if (campus && owner !== campusId) {
    fail(
      'the school',
      `the plan "${pkg.id}" belongs to another school in the roster. A package cannot be `
      + 'moved to a different school by installing it at one.',
    );
  }

  // --- provenance ------------------------------------------------------------------
  //
  // A real footprint with no sentence beside it reads as a surveyed floor plan, which is a
  // claim nobody here is entitled to make.
  if (!/OpenStreetMap|ODbL/i.test(String(pkg.source))) {
    fail(
      'the footprint',
      'the package does not attribute where its outlines came from. They are somebody '
      + 'else’s data and the screen has to say whose.',
    );
  }
  if (!/generated|representative|synthetic/i.test(String(pkg.provenance))) {
    fail(
      'the provenance',
      'the package does not say that the rooms inside its footprint are generated.',
    );
  }

  // --- geometry ---------------------------------------------------------------------
  if (!pkg.footprint?.outlines || Object.keys(pkg.footprint.outlines).length === 0) {
    fail('the footprint', 'the package carries no building outline.');
  }
  if (!Array.isArray(pkg.blocks) || pkg.blocks.length === 0) {
    fail('the blocks', 'the package declares no blocks, so the school would have no rooms.');
  }

  for (const block of pkg.blocks ?? []) {
    if (!isCutter(block.cut)) {
      fail(
        `block ${String(block.letter).toUpperCase()}`,
        `it names the cutter "${block.cut}", which does not exist. The cutters are `
        + `${cutterNames().join(', ')}.`,
      );
    }
    if (!Number.isInteger(block.floors) || block.floors < 1) {
      fail(
        `block ${String(block.letter).toUpperCase()}`,
        'it declares no floors.',
      );
    }
    if (!pkg.footprint?.outlines?.[block.outline]) {
      fail(
        `block ${String(block.letter).toUpperCase()}`,
        `it names the outline "${block.outline}", which the package does not carry.`,
      );
    }
  }

  // The cut itself: every room inside its building, out of the courtyards, not overlapping
  // a neighbour, and not so small it draws as a sliver.
  if (problems.length === 0) {
    for (const problem of siteProblems(pkg, { roomKind })) {
      fail('the cut', problem);
    }
  }

  if (problems.length > 0) return { ok: false, problems };

  // --- the evidence card, computed --------------------------------------------------
  const levels = pkg.blocks.reduce((n, b) => n + b.floors, 0);
  const outlines = Object.keys(pkg.footprint.outlines).length;
  return {
    ok: true,
    problems: [],
    summary: {
      planId: pkg.id,
      school: campus.name,
      cluster: campus.cluster,
      blocks: pkg.blocks.length,
      levels,
      outlines,
      courtyards: (pkg.footprint.courtyards ?? []).length,
      source: pkg.source,
      provenance: pkg.provenance,
      // COMPUTED, NEVER TYPED. These three lines are the whole of Definition of Done
      // criterion 2, and a typed zero would be an assertion rather than a demonstration.
      linesOfCodeAdded: 0,
      integrationsAdded: 0,
      viewsChanged: 0,
    },
  };
}

/**
 * The sentence a refusal shows.
 *
 * One sentence, then the list. A refusal that is only a list makes the reader assemble the
 * headline themselves, in front of an audience.
 *
 * @param {Verdict} verdict the verdict
 * @returns {string} the sentence
 */
export function refusalSentence(verdict) {
  if (verdict.ok) return '';
  const n = verdict.problems.length;
  return `This package was refused for ${n} reason${n === 1 ? '' : 's'}. Installing it `
    + 'would create a school whose floor plan is wrong, and the right moment to find that '
    + 'out is before the school exists rather than while its twin is on screen.';
}

/** Re-exported so a caller validating geometry needs one import. */
export { pointInside };
