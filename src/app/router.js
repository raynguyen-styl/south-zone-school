/**
 * router.js — the address, as a value.
 *
 * **IT READS NOTHING AND WRITES NOTHING.** It turns a query string into a selection and a
 * selection back into a query string, and that is all. `src/main.js` owns the actual
 * address, because it owns everything that touches the outside world; this module owns the
 * grammar, so the navigation, the dashboard and the back button cannot disagree about what
 * a link means.
 *
 * **AN ALTITUDE HAS TO BE OPENABLE COLD.** A presenter who has found the room that matters
 * needs to be able to send that link to somebody, and a colleague who opens it should land
 * on that room rather than on the island with instructions. So the school, the block, the
 * level and the room are all in the address, and the dashboard reads its altitude from
 * which of them are present rather than from a separate parameter that could disagree with
 * them.
 *
 * @module app/router
 */

import { DEFAULT_MODE, isMode } from './transport/modes.js';
import { DEFAULT_TAB, isTab } from '../ui/tabs.js';

/**
 * The altitudes of the dashboard, deepest last.
 *
 * Derived from the selection rather than stored beside it: a parameter saying "room" while
 * no room is selected is a contradiction the address should not be able to express.
 *
 * **THE BLOCK IS AN ALTITUDE.** A block is a stack of floors and a floor is what a caretaker
 * walks, so a block opens as one floor plan at a time rather than as a lifted mass inside
 * the school.
 */
export const ALTITUDE = Object.freeze({
  ESTATE: 'estate',
  SCHOOL: 'school',
  BLOCK: 'block',
  ROOM: 'room',
});

/**
 * @typedef {object} Selection
 * @property {string} tab      which working area
 * @property {string} mode     which data source
 * @property {string|null} school
 * @property {string|null} block
 * @property {string|null} level  which floor of the block is drawn, as it appears in the address
 * @property {string|null} room
 * @property {string|null} device
 * @property {string|null} panel a sub-view within a tab
 * @property {string|null} inspect what has its detail open, by identifier
 */

/** What the application opens on when the address says nothing. */
export const EMPTY = Object.freeze({
  tab: DEFAULT_TAB,
  mode: DEFAULT_MODE,
  school: null,
  block: null,
  level: null,
  room: null,
  device: null,
  panel: null,
  inspect: null,
});

/** The keys, in the order they are written. */
const KEYS = Object.freeze([
  'tab', 'mode', 'school', 'block', 'level', 'room', 'device', 'panel', 'inspect',
]);

/**
 * A safe identifier, or null.
 *
 * **ANYTHING FROM AN ADDRESS IS UNTRUSTED.** A school id out of a query string reaches a
 * lookup, a topic and eventually a label; letting an arbitrary string through would put
 * whatever somebody put in a link onto the screen. The grammar here is the same one the
 * topic contract uses, so a value that survives it is a value that could have been a topic
 * segment.
 *
 * @param {string|null} value the candidate
 * @returns {string|null} the value, or null
 */
function identifier(value) {
  if (typeof value !== 'string') return null;
  return /^[a-z0-9][a-z0-9-]{0,63}$/.test(value) ? value : null;
}

/**
 * Reads a selection out of a query string.
 *
 * Unknown values fall back rather than throwing. A stale link from last week naming a tab
 * that has been renamed should open the application, not an error page.
 *
 * @param {string} search the query string, with or without its leading question mark
 * @returns {Selection} the selection
 */
export function parse(search) {
  const q = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const tab = q.get('tab');
  const mode = q.get('mode');
  const school = identifier(q.get('school'));
  // A SECTION, A LEVEL OR A ROOM WITHOUT A SCHOOL IS NOT A PLACE. Dropping them rather than
  // carrying them is what stops the dashboard opening at an altitude it cannot draw. A
  // level without a block is dropped for the same reason.
  const block = school ? identifier(q.get('block')) : null;
  return {
    tab: isTab(tab) ? tab : EMPTY.tab,
    mode: isMode(mode) ? mode : EMPTY.mode,
    school,
    block,
    level: block ? identifier(q.get('level')) : null,
    room: school ? identifier(q.get('room')) : null,
    device: school ? identifier(q.get('device')) : null,
    panel: identifier(q.get('panel')),
    // **WHAT IS OPEN, NOT WHERE THE READER IS.** Looking at a thing and going to it are two
    // different intentions, so they are two different pieces of state. One identifier is
    // enough: ids are unique within a registry, so whichever surface is drawing resolves
    // what this one names — a school at the island, a block or a room at a school, a
    // device in a room.
    //
    // It is deliberately NOT gated on a school. Inspecting a school from the island must not
    // require having entered it, which is the whole point of separating the two gestures.
    inspect: identifier(q.get('inspect')),
  };
}

/**
 * Writes a selection as a query string.
 *
 * Only what differs from the default is written, so an ordinary link is short and a reader
 * can see what it actually selects.
 *
 * @param {Selection} selection the selection
 * @returns {string} the query string, including its leading question mark, or ''
 */
export function stringify(selection) {
  const q = new URLSearchParams();
  for (const key of KEYS) {
    const value = selection[key];
    if (value === null || value === undefined) continue;
    if (EMPTY[key] === value) continue;
    q.set(key, value);
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

/**
 * Which altitude of the dashboard a selection names.
 * @param {Selection} selection the selection
 * @returns {string} an `ALTITUDE` value
 */
export function altitudeOf(selection) {
  if (selection.room) return ALTITUDE.ROOM;
  if (selection.block) return ALTITUDE.BLOCK;
  if (selection.school) return ALTITUDE.SCHOOL;
  return ALTITUDE.ESTATE;
}

/**
 * The selection one altitude up.
 *
 * The breadcrumb is built from this, walked backwards, so the breadcrumb and the back
 * button cannot describe different journeys.
 *
 * @param {Selection} selection the selection
 * @returns {Selection} the parent selection
 */
export function up(selection) {
  if (selection.room) return { ...selection, room: null, device: null };
  if (selection.block) {
    return {
      ...selection, block: null, level: null, device: null,
    };
  }
  if (selection.school) {
    return {
      ...selection, school: null, block: null, level: null, device: null,
    };
  }
  return selection;
}

/**
 * Whether two selections name the same place.
 * @param {Selection} a one selection
 * @param {Selection} b another
 * @returns {boolean} true when they are the same
 */
export function same(a, b) {
  return stringify(a) === stringify(b);
}
