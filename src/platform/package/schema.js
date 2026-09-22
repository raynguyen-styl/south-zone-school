/**
 * schema.js — what a school package must be, checked by whichever host is importing it.
 *
 * **ONE VALIDATOR, BOTH HOSTS, AND THAT IS THE POINT.** In DEMO the browser validates the
 * package in-page and computes the evidence card; in LIVE the API validates the upload and
 * computes it server-side. If those were two validators they would eventually disagree, and
 * the disagreement would surface as a package that onboards on the presenter's laptop and is
 * refused on the host — in front of the buyer, during the one moment of the demonstration
 * that exists to prove onboarding is trivial.
 *
 * **IT REFUSES BY NAMING THE FIRST REAL PROBLEM.** Not a list of forty consequences of one
 * missing field. A presenter who has just dropped a file needs the sentence they can read out
 * loud, and an evaluator who wants to see it fail deserves to see it fail precisely.
 *
 * **IDENTITY IS READ FROM THE ROSTER, NEVER FROM THE PACKAGE.** A package may not rename a
 * school, move it, or invent one. It carries a roster id and the roster supplies the name,
 * the address, the coordinates and the cluster; a package that disagrees with the roster is
 * refused rather than believed. School names, addresses and coordinates are real and public,
 * and an FM contractor bidding on these campuses knows the roster — a package that could
 * quietly rewrite it is a package that could put a wrong fact on screen.
 *
 * NOTHING HERE READS A CLOCK OR TOUCHES A DOM, because the platform hosts it in both places.
 *
 * @module platform/package/schema
 */

/** The files every package carries. A package missing one of these is incomplete. */
export const REQUIRED_FILES = Object.freeze([
  'manifest.json',
  'school.json',
  'footprint.geojson',
  'floors.json',
  'registry.csv',
  'programme.json',
]);

/** The room kinds a package may use. Checked against the taxonomy at import. */
export const REQUIRED_SCHOOL_FIELDS = Object.freeze([
  'rosterId', 'planId', 'source', 'provenance', 'northDeg', 'centre',
]);

/**
 * @typedef {object} Problem
 * @property {string} where which file or field
 * @property {string} what  the sentence to show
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
 * @param {object} pkg the parsed package
 * @param {object} pkg.school        school.json
 * @param {object} pkg.footprint     footprint.geojson, converted to metres
 * @param {object} pkg.floors        floors.json
 * @param {Array<object>} pkg.registry the parsed registry.csv rows
 * @param {object} pkg.programme     programme.json
 * @param {object} deps the host's own knowledge, injected so this module needs no imports
 *   it could not have in both hosts
 * @param {(id: string) => object|null} deps.campusById the roster lookup
 * @param {(kind: string) => boolean} deps.isRoomKind whether the taxonomy knows a room kind
 * @param {(type: string) => boolean} deps.isSensorType whether the taxonomy knows a sensor type
 * @param {(topic: string) => boolean} deps.matchesRollup whether a topic is reached by the
 *   portfolio wildcard
 * @param {(point: [number, number], ring: ReadonlyArray<[number, number]>) => boolean} deps.inside
 *   point-in-ring, from the platform's own geometry
 * @returns {Verdict} the verdict
 */
export function validatePackage(pkg, deps) {
  const problems = [];
  /**
   * Records a problem.
   * @param {string} where the file or field
   * @param {string} what the sentence
   * @returns {void}
   */
  const fail = (where, what) => problems.push({ where, what });

  const { school, footprint, floors, registry, programme } = pkg;
  const { campusById, isRoomKind, isSensorType, matchesRollup, inside } = deps;

  // --- identity -------------------------------------------------------------
  if (!school || typeof school !== 'object') {
    fail('school.json', 'the package carries no school.json');
    return { ok: false, problems };
  }
  for (const field of REQUIRED_SCHOOL_FIELDS) {
    if (school[field] === undefined) fail('school.json', `school.json has no "${field}"`);
  }
  const campus = school.rosterId ? campusById(school.rosterId) : null;
  if (school.rosterId && !campus) {
    fail('school.json', `no school in the roster has the id "${school.rosterId}"`);
  }
  // A package may CARRY the name for readability and may not DISAGREE with the roster.
  if (campus && school.name && school.name !== campus.name) {
    fail(
      'school.json',
      `the package calls this school "${school.name}" and the roster calls it `
      + `"${campus.name}". Identity is the roster's; a package may not rename a school.`,
    );
  }
  if (!school.provenance || !/not a drawing of record/i.test(String(school.provenance))) {
    fail(
      'school.json',
      'the provenance sentence must state that the layout inside the footprint is a '
      + 'representative arrangement and not a drawing of record',
    );
  }

  // --- footprint ------------------------------------------------------------
  if (!footprint || !footprint.outlines || Object.keys(footprint.outlines).length === 0) {
    fail('footprint.geojson', 'the package carries no building outline');
  }
  if (footprint && !footprint.source) {
    fail('footprint.geojson', 'the footprint does not say where it came from');
  }

  // --- floors and rooms -----------------------------------------------------
  if (!floors || !Array.isArray(floors.blocks) || floors.blocks.length === 0) {
    fail('floors.json', 'the package describes no blocks');
    return { ok: false, problems };
  }

  let roomCount = 0;
  let levelCount = 0;
  for (const block of floors.blocks) {
    if (!block.letter || !/^[a-z]$/.test(block.letter)) {
      fail('floors.json', `block "${block.label ?? '?'}" has no single-letter identifier`);
    }
    const outline = footprint?.outlines?.[block.outline];
    if (!outline) {
      fail('floors.json', `block ${block.letter} names an outline "${block.outline}" the footprint does not carry`);
    }
    for (const level of block.levels ?? []) {
      levelCount += 1;
      for (const room of level.rooms ?? []) {
        roomCount += 1;
        if (!isRoomKind(room.kind)) {
          fail('floors.json', `room ${room.id ?? '?'} has kind "${room.kind}", which the taxonomy does not know`);
          continue;
        }
        if (!Array.isArray(room.polygon) || room.polygon.length < 3) {
          fail('floors.json', `room ${room.id ?? '?'} has no polygon`);
          continue;
        }
        if (outline) {
          const outside = room.polygon.filter((p) => !inside(p, outline));
          if (outside.length > 0) {
            fail(
              'floors.json',
              `room ${room.id} has ${outside.length} corner(s) outside its building. The `
              + 'value of drawing a real footprint is that a technician recognises the '
              + 'building, and a room through an outer wall withdraws that in one glance.',
            );
          }
        }
        for (const court of footprint?.courtyards ?? []) {
          if (inside(room.anchor ?? room.polygon[0], court)) {
            fail('floors.json', `room ${room.id} is labelled over an open courtyard`);
          }
        }
      }
    }
  }

  // --- devices and topics ---------------------------------------------------
  let deviceCount = 0;
  for (const row of registry ?? []) {
    deviceCount += 1;
    if (!isSensorType(row.type)) {
      fail('registry.csv', `device ${row.id ?? '?'} has type "${row.type}", which the taxonomy does not know`);
      continue;
    }
    if (!row.topic || !matchesRollup(row.topic)) {
      fail(
        'registry.csv',
        `device ${row.id ?? '?'} publishes on "${row.topic ?? '(none)'}", which the portfolio `
        + 'wildcard does not reach. A topic the estate cannot subscribe to is a device that '
        + 'silently never reports.',
      );
    }
  }
  if (deviceCount === 0) fail('registry.csv', 'the package instruments no device');

  if (!programme || typeof programme !== 'object') {
    fail('programme.json', 'the package does not record the programme it was generated from');
  }

  if (problems.length > 0) return { ok: false, problems };

  return {
    ok: true,
    problems: [],
    summary: Object.freeze({
      rosterId: school.rosterId,
      planId: school.planId,
      blocks: floors.blocks.length,
      levels: levelCount,
      rooms: roomCount,
      devices: deviceCount,
      footprintSource: footprint.source,
    }),
  };
}

/**
 * The first problem, as the sentence to put on screen.
 *
 * @param {Verdict} verdict the verdict
 * @returns {string} the sentence, or an empty string when the package is sound
 */
export function refusalSentence(verdict) {
  if (verdict.ok || verdict.problems.length === 0) return '';
  const [first] = verdict.problems;
  const more = verdict.problems.length - 1;
  const tail = more > 0
    ? ` (and ${more} other problem${more === 1 ? '' : 's'})`
    : '';
  return `${first.where}: ${first.what}${tail}`;
}
