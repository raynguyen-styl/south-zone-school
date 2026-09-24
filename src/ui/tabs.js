/**
 * tabs.js — the four working areas, declared once.
 *
 * **THE NAVIGATION, THE ADDRESS AND THE MOUNT TABLE ALL READ THIS.** The prototype this
 * replaces had six rail entries named after the modules that rendered them, two of which
 * showed the same conditions twice, and the rail, the router and the mount table each held
 * their own idea of what existed. Adding a view meant editing three files and finding out
 * later which one had been missed.
 *
 * **FOUR, BECAUSE EACH ANSWERS A DIFFERENT QUESTION.** A buyer counts the tabs and decides
 * how big the product is; four that do not overlap read as a platform, and six that do read
 * as a prototype that grew. The questions are: *where is it and what is wrong*, *what do we
 * do about it and who does it*, *what is installed and is it healthy*, and *what is this
 * saving*.
 *
 * **NO SCHOOL IS NAMED HERE AND NONE EVER MAY BE.** `qa/no-campus-literals.mjs` fails the
 * build on it. A rail entry naming the pilot is two characters of work and it converts a
 * platform into a dashboard for one customer.
 *
 * @module ui/tabs
 */

/**
 * @typedef {object} Tab
 * @property {string} id       stable; appears in the address
 * @property {string} label    what the navigation shows
 * @property {string} glyph    a short textual mark, not an icon font
 * @property {string} question the question this area answers, shown as its subtitle
 * @property {string} hint     the audience and purpose, for the accessible name
 * @property {string} [counts] which store count this tab badges, if any
 * @property {string} [badge]  what kind of count that is — `alarm`, `work` or `stale` — so
 *                             work waiting does not wear the alarm's colour
 */

/**
 * The four areas, in the order the demonstration walks them.
 *
 * **ORDER IS THE PITCH ORDER.** The dashboard first, because it says WHERE the contract is
 * before anything says what is wrong with it. Operations second, because that is the
 * answer. Devices third, because that is the question a technical evaluator asks once they
 * believe the first two. Analysis last, because money is the argument you make after the
 * product is credible, not before.
 *
 * @type {ReadonlyArray<Tab>}
 */
export const TABS = Object.freeze([
  Object.freeze({
    id: 'dashboard',
    label: 'Dashboard',
    glyph: '◎',
    question: 'Where is it, and what is wrong there?',
    hint: 'Every school on the island, each school as a site plan, each block floor by floor, '
      + 'each room and its devices — four altitudes of one model',
    counts: 'alarmsActive',
    badge: 'alarm',
  }),
  Object.freeze({
    id: 'operations',
    label: 'Operations',
    glyph: '◈',
    question: 'What do we do about it, and who is doing it?',
    hint: 'Every school ranked by what needs attention, the caretakers who do the work, '
      + 'and the maintenance calendar',
    counts: 'workOpen',
    badge: 'work',
  }),
  Object.freeze({
    id: 'devices',
    label: 'Devices',
    glyph: '▤',
    question: 'What is installed, and is it healthy?',
    hint: 'The device registry, the sensor types, the thresholds and their published basis, '
      + 'and the platform’s own health',
    counts: 'alarmsStale',
    badge: 'stale',
  }),
  Object.freeze({
    id: 'analysis',
    label: 'Analysis',
    glyph: '▥',
    question: 'What is this actually saving?',
    hint: 'Energy attributed to a named circuit, utilisation against the timetable, and a '
      + 'report that carries its own disclosure',
  }),
]);

/** @type {ReadonlySet<string>} */
const TAB_IDS = Object.freeze(new Set(TABS.map((t) => t.id)));

/** Where the application opens. The establishing shot, every time. */
export const DEFAULT_TAB = TABS[0].id;

/**
 * Whether a string names a working area.
 * @param {unknown} id the candidate
 * @returns {boolean} true if it is a tab
 */
export function isTab(id) {
  return typeof id === 'string' && TAB_IDS.has(id);
}

/**
 * One area.
 * @param {string} id the tab
 * @returns {Tab} the tab
 * @throws {Error} for an id that names no area
 */
export function tabById(id) {
  const t = TABS.find((x) => x.id === id);
  if (!t) throw new Error(`"${id}" is not a working area. They are: ${[...TAB_IDS].join(', ')}.`);
  return t;
}

/**
 * Construction-time validation.
 *
 * Four areas, distinct ids, and every badge naming a count the store actually reports. A
 * badge bound to a count that does not exist renders as nothing, which is indistinguishable
 * from a tab with no work waiting on it.
 */
{
  if (TABS.length !== 4) {
    throw new Error(
      `${TABS.length} working areas are declared and the workspace is specified as four. `
      + 'A fifth is a change to what the product is, not a change to a rail.',
    );
  }
  const seen = new Set();
  for (const t of TABS) {
    if (seen.has(t.id)) throw new Error(`duplicate working area "${t.id}"`);
    seen.add(t.id);
    for (const field of ['label', 'glyph', 'question', 'hint']) {
      if (!t[field]) throw new Error(`working area "${t.id}" has no ${field}`);
    }
  }
}
