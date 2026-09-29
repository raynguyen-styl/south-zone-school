/**
 * floorPlan.js — an uploaded floor plan file becomes a package, or is refused with every reason.
 *
 * **THE FILE IS UNTRUSTED INPUT.** It came from somebody's laptop. So nothing in it reaches a
 * registry except through the copy below, which takes only the fields a package has, holds
 * every count to a bound and every number to being finite, and drops everything else. A file
 * can at worst be refused.
 *
 * **THE SAME CHECK IN BOTH HOSTS.** The onboarding screen runs it before it offers *Create*, the
 * browser's platform host runs it in Demo, and the API runs it in Live before it installs
 * anything, so a file this screen accepts cannot be refused by the server.
 *
 * **THE ORDER IS THE ORDER A READER FIXES THINGS IN.** Is it a floor plan at all; is it for this
 * school; is it the file that was tested (the digest); does it hold what it says it holds (the
 * counts); and only then, is its building sound — which is `validatePackage`, unchanged.
 *
 * **IDENTITY COMES FROM THE ROSTER.** The file names its school so it cannot be uploaded to the
 * wrong one; it cannot restate a name, an address or a cluster, because it has no field to.
 *
 * Pure: no clock, no document, no network. Every dependency on the roster is injected.
 *
 * @module platform/package/floorPlan
 */

import { digestOf } from './sha256.js';
import { validatePackage } from './schema.js';

/** The one format this build reads. */
export const FLOOR_PLAN_FORMAT = 'szs-floor-plan/1';

/**
 * The largest file accepted, bytes. The nginx default body limit, and ten times what the
 * prepared file weighs; the API reads a command body up to this and no further.
 */
export const FLOOR_PLAN_MAX_BYTES = 1024 * 1024;

/**
 * What a school can plausibly be. Judgements, not a survey: they exist so that a file cannot
 * keep a host busy checking it, and they are generous for a school — no South Zone campus
 * stands above eight storeys or puts sixty rooms on one floor of one block.
 */
export const FLOOR_PLAN_LIMITS = Object.freeze({
  blocks: 26,
  floors: 12,
  roomsPerLevel: 60,
  verticesPerPolygon: 64,
  outlines: 40,
  courtyards: 40,
  pitches: 20,
  labelLength: 60,
  textLength: 600,
});

/** The identifier grammar of the topic contract. */
const IDENTIFIER = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Characters no screen can draw. */
const CONTROL = /[\u0000-\u001f\u007f]/;

/**
 * Parses a file's text, or says why it is not a floor plan.
 * @param {string} text what was read
 * @returns {{ok: true, file: unknown}|{ok: false, problems: Array<{where: string, what: string}>}} the result
 */
export function parseFloorPlanText(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return { ok: false, problems: [{ where: 'the file', what: 'it is empty.' }] };
  }
  if (text.length > FLOOR_PLAN_MAX_BYTES) {
    return {
      ok: false,
      problems: [{ where: 'the file', what: `it is larger than ${FLOOR_PLAN_MAX_BYTES / 1024} KB, which no school's floor plan needs.` }],
    };
  }
  try {
    return { ok: true, file: JSON.parse(text) };
  } catch {
    return { ok: false, problems: [{ where: 'the file', what: 'it is not JSON, so it is not a floor plan file.' }] };
  }
}

/**
 * Checks a parsed floor plan file for one school and builds its package.
 *
 * @param {unknown} file the parsed file
 * @param {object} deps the host's own knowledge, injected
 * @param {string} deps.campusId the school being onboarded
 * @param {(id: string) => object|null} deps.campusById the roster lookup
 * @param {(planId: string) => string|null} deps.campusForPlan which school the roster gives a plan
 * @param {(kind: string) => object} deps.roomKind resolves a room kind, throwing if unknown
 * @param {(pkg: object, deps: object) => string[]} deps.siteProblems the geometry check
 * @returns {{ok: boolean, problems: Array<{where: string, what: string}>, summary?: object, pkg?: Readonly<object>}} the verdict
 */
export function checkFloorPlan(file, deps) {
  const problems = [];
  const fail = (where, what) => problems.push({ where, what });
  const refused = () => ({ ok: false, problems });

  if (!isObject(file)) {
    fail('the file', 'it is not a floor plan file.');
    return refused();
  }
  if (file.format !== FLOOR_PLAN_FORMAT) {
    fail('the file', `its format is ${JSON.stringify(String(file.format ?? 'not stated')).slice(0, 60)}, `
      + `and this platform reads ${FLOOR_PLAN_FORMAT}.`);
    return refused();
  }

  // --- the school ------------------------------------------------------------------
  const campus = deps.campusById(deps.campusId);
  const named = typeof file.schoolId === 'string' ? deps.campusById(file.schoolId) : null;
  if (!campus) {
    fail('the school', `no school in the roster has the id "${String(deps.campusId).slice(0, 60)}".`);
    return refused();
  }
  if (!named) {
    fail('the school', 'the file names no school in the roster.');
    return refused();
  }
  if (named.id !== campus.id) {
    fail('the school', `this file is the floor plan of ${named.name}, not ${campus.name}.`);
    return refused();
  }

  // --- the manifest: is this the file that was tested --------------------------------
  const plan = file.plan;
  if (!isObject(plan)) {
    fail('the file', 'it carries no plan.');
    return refused();
  }
  const entry = Array.isArray(file.manifest?.files)
    ? file.manifest.files.find((f) => f?.name === 'plan')
    : null;
  if (!entry || typeof entry.sha256 !== 'string') {
    fail('the manifest', 'it records no digest for the plan, so nothing proves this is the file that was tested.');
    return refused();
  }
  const digest = digestOf(plan);
  if (entry.sha256.toLowerCase() !== digest) {
    fail('the manifest', 'the plan\'s sha256 does not match the digest the manifest records. The plan was '
      + 'edited after the manifest was written.');
    return refused();
  }

  // --- the copy: only what a package has, only within bounds ---------------------------
  const pkg = copyPlan(plan, fail);
  if (!pkg) return refused();

  // --- the counts: does it hold what it says it holds ---------------------------------
  const held = {
    blocks: pkg.blocks.length,
    levels: pkg.blocks.reduce((n, b) => n + b.storeys.length, 0),
    rooms: pkg.blocks.reduce((n, b) => n + b.storeys.reduce((m, s) => m + s.rooms.length, 0), 0),
    devices: 0,
  };
  const declared = file.manifest.counts ?? {};
  for (const key of Object.keys(held)) {
    if (declared[key] !== held[key]) {
      fail('the manifest', `it declares ${declared[key] ?? 'no'} ${key} and the plan holds ${held[key]}.`);
    }
  }
  if (problems.length > 0) return refused();

  // --- the building: the same validator every package passes -------------------------
  //
  // A plan id the roster gives no school is taken as this school's, so any school on the map
  // can be onboarded from a file that names it; one the roster gives ANOTHER school is refused
  // by the validator, as a package moved to a different school always was.
  const verdict = validatePackage(pkg, {
    ...deps,
    campusForPlan: (id) => deps.campusForPlan(id) ?? (id === pkg.id ? campus.id : null),
  });
  if (!verdict.ok) return verdict;

  return {
    ok: true,
    problems: [],
    pkg,
    summary: {
      ...verdict.summary, rooms: held.rooms, devices: 0, digest,
    },
  };
}

/**
 * The package a plan describes, copied field by field, or null with the problems recorded.
 * @param {object} plan the plan part of the file
 * @param {(where: string, what: string) => void} fail records a problem
 * @returns {Readonly<object>|null} the package
 */
function copyPlan(plan, fail) {
  const L = FLOOR_PLAN_LIMITS;
  const before = [];
  const note = (where, what) => {
    before.push(1);
    fail(where, what);
  };

  if (typeof plan.id !== 'string' || !IDENTIFIER.test(plan.id) || plan.id.length > 60) {
    note('the plan', 'its id is not a lowercase identifier.');
  }
  const source = text(plan.source, L.textLength);
  const provenance = text(plan.provenance, L.textLength);
  if (source === null) note('the plan', 'it does not say where its footprint came from.');
  if (provenance === null) note('the plan', 'it carries no provenance sentence.');
  const lng = plan.centre?.lng;
  const lat = plan.centre?.lat;
  if (!finite(lng) || !finite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) {
    note('the plan', 'its centre is not a longitude and latitude.');
  }
  if (!finite(plan.northDeg)) note('the plan', 'its north bearing is not a number.');

  const fp = plan.footprint;
  if (!isObject(fp) || !isObject(fp.outlines)) {
    note('the footprint', 'the plan carries no building outline.');
    return null;
  }
  const outlines = {};
  const outlineNames = Object.keys(fp.outlines);
  if (outlineNames.length === 0 || outlineNames.length > L.outlines) {
    note('the footprint', `it carries ${outlineNames.length} outlines; a school has between 1 and ${L.outlines}.`);
  }
  for (const name of outlineNames.slice(0, L.outlines)) {
    if (!IDENTIFIER.test(name)) note('the footprint', `the outline name "${name.slice(0, 40)}" is not an identifier.`);
    const ring = polygon(fp.outlines[name]);
    if (!ring) note('the footprint', `the outline "${name.slice(0, 40)}" is not a polygon of 3 to ${L.verticesPerPolygon} points.`);
    else outlines[name] = ring;
  }
  const grounds = fp.grounds === undefined ? undefined : polygon(fp.grounds);
  if (grounds === null) note('the footprint', 'its grounds are not a polygon.');
  const courtyards = listOf(fp.courtyards, L.courtyards, polygon);
  if (courtyards === null) note('the footprint', 'its courtyards are not a list of polygons.');
  const pitches = listOf(fp.pitches, L.pitches, (p) => {
    const ring = polygon(p?.ring);
    const sport = text(p?.sport, 40);
    return ring && sport && IDENTIFIER.test(sport) ? Object.freeze({ sport, ring }) : null;
  });
  if (pitches === null) note('the footprint', 'its pitches are not a list of named polygons.');

  if (!Array.isArray(plan.blocks) || plan.blocks.length === 0 || plan.blocks.length > L.blocks) {
    note('the blocks', `the plan must state between 1 and ${L.blocks} blocks.`);
    return null;
  }
  const letters = new Set();
  const blocks = [];
  for (const [i, b] of plan.blocks.entries()) {
    const where = typeof b?.letter === 'string' && /^[a-z]$/.test(b.letter)
      ? `block ${b.letter.toUpperCase()}`
      : `block #${i + 1}`;
    if (!isObject(b) || !/^[a-z]$/.test(b.letter ?? '')) {
      note(where, 'its letter is not one of a to z.');
      continue;
    }
    if (letters.has(b.letter)) note(where, 'two blocks share this letter.');
    letters.add(b.letter);
    const label = text(b.label, L.labelLength);
    if (label === null) note(where, `its label is missing, longer than ${L.labelLength} characters, or unprintable.`);
    if (typeof b.outline !== 'string' || !(b.outline in outlines)) {
      note(where, `it names the outline "${String(b.outline).slice(0, 40)}", which the footprint does not carry.`);
    }
    if (!Number.isInteger(b.floors) || b.floors < 1 || b.floors > L.floors) {
      note(where, `it must declare between 1 and ${L.floors} floors.`);
      continue;
    }
    if (!finite(b.floorHeightM) || b.floorHeightM < 2 || b.floorHeightM > 10) {
      note(where, 'its floor-to-floor height is not between 2 and 10 metres.');
    }
    if (!Array.isArray(b.storeys) || b.storeys.length === 0 || b.storeys.length > L.floors) {
      note(where, 'it states no levels.');
      continue;
    }
    const storeys = [];
    let lastElevation = -Infinity;
    for (const st of b.storeys) {
      if (!isObject(st) || !Number.isInteger(st.level) || st.level < 1 || st.level > L.floors) {
        note(where, 'a level is not numbered 1 or above.');
        continue;
      }
      const at = `${where} level ${st.level}`;
      if (!finite(st.elevationM) || st.elevationM <= lastElevation) {
        note(at, 'its elevation is not a number above the level below it.');
      }
      lastElevation = finite(st.elevationM) ? st.elevationM : lastElevation;
      if (!Array.isArray(st.rooms) || st.rooms.length === 0 || st.rooms.length > L.roomsPerLevel) {
        note(at, `it must state between 1 and ${L.roomsPerLevel} rooms.`);
        continue;
      }
      const rooms = [];
      for (const [k, r] of st.rooms.entries()) {
        const kind = typeof r?.kind === 'string' && IDENTIFIER.test(r.kind) ? r.kind : null;
        const ring = polygon(r?.polygon);
        const hole = r?.hole === undefined ? undefined : polygon(r.hole);
        const anchor = pointOf(r?.anchor);
        if (!kind) note(at, `room #${k + 1} has no room kind.`);
        if (!ring) note(at, `room #${k + 1} is not a polygon of 3 to ${L.verticesPerPolygon} points.`);
        if (hole === null) note(at, `room #${k + 1} has a hole that is not a polygon.`);
        if (!anchor) note(at, `room #${k + 1} has no label point.`);
        if (kind && ring && hole !== null && anchor) {
          rooms.push(Object.freeze({
            kind, polygon: ring, ...(hole ? { hole } : {}), anchor,
          }));
        }
      }
      storeys.push(Object.freeze({ level: st.level, elevationM: st.elevationM, rooms: Object.freeze(rooms) }));
    }
    blocks.push(Object.freeze({
      letter: b.letter,
      label,
      outline: b.outline,
      floors: b.floors,
      floorHeightM: b.floorHeightM,
      storeys: Object.freeze(storeys),
    }));
  }

  if (before.length > 0) return null;
  return Object.freeze({
    id: plan.id,
    source,
    provenance,
    centre: Object.freeze({ lng, lat }),
    northDeg: plan.northDeg,
    footprint: Object.freeze({
      ...(grounds ? { grounds } : {}),
      outlines: Object.freeze(outlines),
      courtyards: courtyards ?? Object.freeze([]),
      pitches: pitches ?? Object.freeze([]),
    }),
    blocks: Object.freeze(blocks),
  });
}

/* ------------------------------------------------------------------ small checks */

/** @param {unknown} v @returns {boolean} a plain object */
function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** @param {unknown} v @returns {boolean} a finite number */
function finite(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

/**
 * Printable text within a length, or null.
 * @param {unknown} v the value
 * @param {number} max the longest allowed
 * @returns {string|null} the text
 */
function text(v, max) {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length > 0 && t.length <= max && !CONTROL.test(t) ? t : null;
}

/**
 * A point in metres, or null.
 * @param {unknown} p the value
 * @returns {Readonly<[number, number]>|null} the point
 */
function pointOf(p) {
  // A school is a few hundred metres across; a coordinate a kilometre out is a unit error.
  if (!Array.isArray(p) || p.length !== 2 || !finite(p[0]) || !finite(p[1])) return null;
  if (Math.abs(p[0]) > 1000 || Math.abs(p[1]) > 1000) return null;
  return Object.freeze([p[0], p[1]]);
}

/**
 * A polygon of points, or null.
 * @param {unknown} ring the value
 * @returns {ReadonlyArray<Readonly<[number, number]>>|null} the polygon
 */
function polygon(ring) {
  if (!Array.isArray(ring) || ring.length < 3 || ring.length > FLOOR_PLAN_LIMITS.verticesPerPolygon) return null;
  const points = ring.map(pointOf);
  return points.every(Boolean) ? Object.freeze(points) : null;
}

/**
 * A bounded list of checked items, an empty list when absent, or null when malformed.
 * @template T
 * @param {unknown} list the value
 * @param {number} max the longest allowed
 * @param {(x: unknown) => T|null} each checks one item
 * @returns {ReadonlyArray<T>|null} the list
 */
function listOf(list, max, each) {
  if (list === undefined) return Object.freeze([]);
  if (!Array.isArray(list) || list.length > max) return null;
  const out = list.map(each);
  return out.every(Boolean) ? Object.freeze(out) : null;
}
