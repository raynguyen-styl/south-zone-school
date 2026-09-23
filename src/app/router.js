/**
 * router.js — the address, as a value.
 *
 * **IT READS NOTHING AND WRITES NOTHING.** It turns a query string into a selection and a
 * selection back into a query string, and that is all. `src/main.js` owns the actual
 * address, because it owns everything that touches the outside world; this module owns the
 * grammar, so the navigation, the twin and the back button cannot disagree about what a
 * link means.
 *
 * **AN ALTITUDE HAS TO BE OPENABLE COLD.** A presenter who has found the room that matters
 * needs to be able to send that link to somebody, and a colleague who opens it should land
 * on that room rather than on the estate with instructions. So the school, the section and
 * the room are all in the address, and the twin reads its altitude from which of them are
 * present rather than from a separate parameter that could disagree with them.
 *
 * @module app/router
 */

import { DEFAULT_MODE, isMode } from './transport/modes.js';
import { DEFAULT_TAB, isTab } from '../ui/tabs.js';

/**
 * The altitudes of the twin, deepest last.
 *
 * Derived from the selection rather than stored beside it: a parameter saying "room" while
 * no room is selected is a contradiction the address should not be able to express.
 */
export const ALTITUDE = Object.freeze({
  ESTATE: 'estate',
  SCHOOL: 'school',
  ROOM: 'room',
});

/**
 * @typedef {object} Selection
 * @property {string} tab      which working area
 * @property {string} mode     which data source
 * @property {string|null} school
 * @property {string|null} block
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
  room: null,
  device: null,
  panel: null,
  inspect: null,
});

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
  return {
    tab: isTab(tab) ? tab : EMPTY.tab,
    mode: isMode(mode) ? mode : EMPTY.mode,
    school,
    // A SECTION OR A ROOM WITHOUT A SCHOOL IS NOT A PLACE. Dropping them rather than
    // carrying them is what stops the twin opening at an altitude it cannot draw.
    block: school ? identifier(q.get('block')) : null,
    room: school ? identifier(q.get('room')) : null,
    device: school ? identifier(q.get('device')) : null,
    panel: identifier(q.get('panel')),
    // **WHAT IS OPEN, NOT WHERE THE CAMERA IS.** Looking at a thing and flying to it are two
    // different intentions, so they are two different pieces of state. One identifier is
    // enough: ids are unique within a registry, so whichever surface is drawing resolves
    // what this one names — a school at the estate, a section or a room at a school, a
    // device in a room.
    //
    // It is deliberately NOT gated on a school. Inspecting a school from the estate must not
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
  for (const key of ['tab', 'mode', 'school', 'block', 'room', 'device', 'panel', 'inspect']) {
    const value = selection[key];
    if (value === null || value === undefined) continue;
    if (EMPTY[key] === value) continue;
    q.set(key, value);
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

/**
 * Which altitude of the twin a selection names.
 * @param {Selection} selection the selection
 * @returns {string} an `ALTITUDE` value
 */
export function altitudeOf(selection) {
  if (selection.room) return ALTITUDE.ROOM;
  if (selection.school) return ALTITUDE.SCHOOL;
  return ALTITUDE.ESTATE;
}

/**
 * The selection one altitude up.
 *
 * The path in the twin is built from this, walked backwards, so the breadcrumb and the
 * back button cannot describe different journeys.
 *
 * @param {Selection} selection the selection
 * @returns {Selection} the parent selection
 */
export function up(selection) {
  if (selection.room) return { ...selection, room: null, device: null };
  if (selection.school) return { ...selection, school: null, block: null, device: null };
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
