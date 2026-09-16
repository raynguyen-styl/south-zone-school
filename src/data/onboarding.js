/**
 * onboarding.js — turning what somebody types into a campus, or refusing to.
 *
 * **THIS IS DEFINITION OF DONE CRITERION 2 AT ITS ENTRY POINT.** Everything downstream of
 * a valid record — the registry, the devices, the topics, the ranking, the morning route —
 * already exists and already works on any campus identifier. The only new thing the
 * platform needed in order to onboard a school on stage was a way to receive one.
 *
 * **NOTHING IS CREATED UNTIL EVERYTHING IS VALID.** The campus identifier becomes a
 * segment of every topic on that campus and a key in four maps. A name that cannot become
 * a legal identifier has to fail here, in a sentence a presenter can read aloud and
 * recover from, rather than three layers down inside `topicFor` with half a campus already
 * registered.
 *
 * **NO SCHOOL IS NAMED IN THIS FILE.** Not as an example, not as a default, not in a
 * comment. The demonstration takes the buyer's own record; a form that worked because it
 * had been rehearsed with one school would be the exact failure criterion 2 exists to
 * disprove.
 *
 * @module data/onboarding
 */

import { assertIdentifier, RESERVED_SEGMENTS } from './taxonomy.js';
import { campusByName, campusById, campusExists } from './roster.js';

/**
 * Stated on the screen at the moment a campus is created.
 *
 * Carried in the module rather than typed into the view, for the same reason the registry
 * carries its own provenance: a view cannot forget what the data brings with it.
 */
export const ONBOARDING_PROVENANCE = 'The estate generated for this campus is synthetic — '
  + 'blocks, rooms and devices are produced from the campus identifier. The campus name, '
  + 'address and location are whatever was entered.';

/**
 * Stated where the coordinate fields are.
 *
 * **NAMED, AND NAMED AS NOT DONE.** OneMap is the Singapore Land Authority's public
 * geocoding service and it is what the delivered system would call. This build makes no
 * network request of any kind, which is deliberate — a demonstration that needs the
 * venue's wifi is a demonstration that can fail in the room.
 */
export const GEOCODING_NOTE = 'The delivered system resolves a postal code to a position '
  + 'through OneMap. This build makes no network request, so coordinates are entered if '
  + 'they are known and left blank if they are not — a campus without them is monitored '
  + 'exactly the same way and is listed rather than pinned.';

/** Said wherever a campus is onboarded. There is no backend here and no pretending there is. */
export const SESSION_ONLY_NOTE = 'Added for this session only. Nothing is written '
  + 'anywhere, and a reload returns the estate to the campuses under contract.';

/**
 * The levels a campus may be.
 *
 * The same three `registry.js` sizes an estate by. A fourth would generate a campus with
 * the default secondary-school shape while appearing to be understood, which is worse than
 * being refused.
 *
 * @type {ReadonlyArray<string>}
 */
export const LEVELS = Object.freeze(['Primary', 'Secondary', 'Junior College']);

/**
 * Singapore's bounding box, generously drawn.
 *
 * Not a precision instrument — it exists to catch a transposed pair, a missing decimal
 * point or a longitude typed into a latitude field, all of which put a school in the sea
 * and are invisible until somebody looks at the map. Coordinates that pass this are still
 * the buyer's claim rather than ours.
 */
const SG_BOUNDS = Object.freeze({
  minLat: 1.15, maxLat: 1.48, minLng: 103.6, maxLng: 104.1,
});

/**
 * Turns a school's name into a topic-safe identifier.
 *
 * Lowercase alphanumerics joined by single hyphens, which is exactly the grammar
 * `taxonomy.js` enforces — so this function's job is to produce a candidate, and
 * `assertIdentifier`'s job is to have the last word on it. Two functions agreeing by
 * accident is how an identifier with a slash in it eventually reaches a topic and silently
 * adds a level to the hierarchy.
 *
 * Accents and non-Latin characters are stripped rather than transliterated: a
 * transliteration table is a guess about somebody's name, and an identifier is never
 * displayed.
 *
 * @param {string} name the school's name
 * @returns {string} the candidate identifier, possibly empty
 */
export function slugFor(name) {
  if (typeof name !== 'string') return '';
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * @typedef {object} Draft
 * @property {string} [name]
 * @property {string} [level]
 * @property {string} [cluster]
 * @property {string} [street]
 * @property {string} [postalCode]
 * @property {string} [lat]   as typed; blank is legal
 * @property {string} [lng]   as typed; blank is legal
 */

/**
 * @typedef {object} Parsed
 * @property {boolean} ok
 * @property {object} [campus]  the record, when ok
 * @property {string} [field]   which field was at fault, when not
 * @property {string} [message] what is wrong with it, in words
 */

/**
 * Builds a rejection.
 * @param {string} field the field at fault
 * @param {string} message what is wrong
 * @returns {Parsed} the rejection
 */
function no(field, message) {
  return { ok: false, field, message };
}

/**
 * Reads an optional coordinate.
 *
 * Blank is legal and yields null. Anything else must be a number inside Singapore — a
 * coordinate that is merely *present* is worse than one that is absent, because a pin
 * somewhere plausible is indistinguishable from a pin that is right.
 *
 * @param {string|number|undefined} raw the typed value
 * @param {'lat'|'lng'} which which coordinate
 * @returns {{ok: true, value: number|null}|Parsed} the value or a rejection
 */
function coordinate(raw, which) {
  const text = String(raw ?? '').trim();
  if (text === '') return { ok: true, value: null };
  const n = Number(text);
  if (!Number.isFinite(n)) {
    return no(which, `${which === 'lat' ? 'Latitude' : 'Longitude'} must be a number, or left blank.`);
  }
  const lo = which === 'lat' ? SG_BOUNDS.minLat : SG_BOUNDS.minLng;
  const hi = which === 'lat' ? SG_BOUNDS.maxLat : SG_BOUNDS.maxLng;
  if (n < lo || n > hi) {
    return no(which, `${n} is outside Singapore — expected between ${lo} and ${hi}. `
      + 'Leave it blank rather than approximating.');
  }
  return { ok: true, value: n };
}

/**
 * Validates a typed campus and returns either a record or a reason.
 *
 * Returns rather than throws. A rejection here is an ordinary event — somebody typed a
 * school with an apostrophe in it, on stage — and it has to arrive as text next to the
 * field, not as an exception that takes the view down.
 *
 * Fields are checked in reading order so the message names the first thing wrong rather
 * than an arbitrary one.
 *
 * @param {Draft} draft what was typed
 * @param {ReadonlyArray<{id: string}>} clusters the clusters a campus may belong to
 * @returns {Parsed} the record, or the reason it was refused
 */
export function parseCampusDraft(draft, clusters) {
  const name = String(draft?.name ?? '').trim().replace(/\s+/g, ' ');
  if (name === '') return no('name', 'A campus needs a name.');

  const id = slugFor(name);
  if (id === '') {
    return no('name', 'That name produces no usable identifier — it needs at least one '
      + 'letter or digit.');
  }
  if (RESERVED_SEGMENTS.has(id)) {
    return no('name', `"${id}" is a reserved word in the topic hierarchy and would make `
      + 'every topic on this campus ambiguous.');
  }
  try {
    assertIdentifier(id, 'campus id');
  } catch (err) {
    return no('name', err instanceof Error ? err.message : String(err));
  }
  if (campusExists(id)) {
    return no('name', `Already monitoring "${campusById(id).name}" under that identifier.`);
  }
  // AND BY NAME, BECAUSE THE IDENTIFIER IS NOT THE SLUG OF THE NAME. See `campusByName`:
  // the school a buyer names first is usually one they know, which makes it likely to be
  // one already on the screen — and without this the platform would begin monitoring a
  // second copy of it under an identifier that happens not to collide.
  const sameName = campusByName(name);
  if (sameName) {
    return no('name', `Already monitoring "${sameName.name}" in cluster ${sameName.cluster}.`);
  }

  const level = String(draft?.level ?? '').trim();
  if (!LEVELS.includes(level)) {
    return no('level', `Level must be one of: ${LEVELS.join(', ')}.`);
  }

  const cluster = String(draft?.cluster ?? '').trim().toUpperCase();
  if (!clusters.some((c) => c.id === cluster)) {
    return no('cluster', `Cluster must be one of: ${clusters.map((c) => c.id).join(', ')}.`);
  }

  const street = String(draft?.street ?? '').trim().replace(/\s+/g, ' ');
  if (street === '') return no('street', 'A campus needs a street address.');

  const postalCode = String(draft?.postalCode ?? '').trim();
  if (!/^\d{6}$/.test(postalCode)) {
    return no('postalCode', 'A Singapore postal code is six digits.');
  }

  const lat = coordinate(draft?.lat, 'lat');
  if (lat.ok !== true || lat.value === undefined) return /** @type {Parsed} */ (lat);
  const lng = coordinate(draft?.lng, 'lng');
  if (lng.ok !== true || lng.value === undefined) return /** @type {Parsed} */ (lng);

  // BOTH OR NEITHER. One coordinate on its own cannot place anything, and storing it would
  // leave a half-position for a later reader to misinterpret as a rounding problem.
  if ((lat.value === null) !== (lng.value === null)) {
    return no(lat.value === null ? 'lat' : 'lng',
      'Give both coordinates or neither — one on its own places nothing.');
  }

  return {
    ok: true,
    campus: Object.freeze({
      id,
      name,
      level,
      cluster,
      street,
      postalCode,
      address: `${street}, Singapore ${postalCode}`,
      lat: lat.value,
      lng: lng.value,
    }),
  };
}
