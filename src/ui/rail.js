/**
 * rail.js — section navigation, declared once.
 *
 * The sections are data rather than markup so that `main.js`, the URL router and the
 * rail cannot disagree about what exists. Adding a view is one entry here and a mount
 * function; it is not a change in three files that must be kept in step.
 *
 * The active section is indicated by MORE THAN COLOUR — an inset marker and
 * `aria-current` — because a projector may flatten the accent tint to nothing. DoD 5.
 *
 * @module ui/rail
 */

/**
 * @typedef {object} Section
 * @property {string} id       stable; appears in the URL
 * @property {string} label    what the rail shows
 * @property {string} glyph    a short textual mark, not an icon font
 * @property {string} hint     the audience and purpose, for the tooltip and a11y name
 */

/**
 * The five views of Build Brief §5.2, plus the morning dispatch that Level 3 of the
 * demo story needs, and the estate map the pitch now opens on.
 *
 * ORDER IS THE PITCH ORDER. Build Brief §2 is explicit that a presentation leads with
 * washroom servicing and energy — the two things an estates manager can act on
 * immediately — and does NOT open with occupancy. The estate map first because it says
 * WHERE the contract is before anything says what is wrong with it; the portfolio next
 * because it frames the problem; dispatch last because it is the answer.
 *
 * @type {ReadonlyArray<Section>}
 */
export const SECTIONS = Object.freeze([
  Object.freeze({
    id: 'estate',
    label: 'Estate',
    glyph: '◎',
    hint: 'Every campus under contract on one map of Singapore — choose a school to open its twin',
  }),
  Object.freeze({
    id: 'portfolio',
    label: 'Portfolio',
    glyph: '▣',
    hint: 'Every campus ranked by what needs attention — Estates Manager',
  }),
  Object.freeze({
    id: 'campus',
    label: 'Campus Twin',
    glyph: '▤',
    hint: 'Live floor plan coloured by domain — Estates Manager and Caretaker',
  }),
  Object.freeze({
    id: 'housekeeping',
    label: 'Housekeeping',
    glyph: '▦',
    hint: 'Dispensers and bins ranked by fill level — Cleaning Contractor',
  }),
  Object.freeze({
    id: 'savings',
    label: 'Savings',
    glyph: '▥',
    hint: 'Energy and utilisation trends across campuses — Estates Leadership',
  }),
  Object.freeze({
    id: 'dispatch',
    label: 'Dispatch',
    glyph: '◈',
    hint: 'This morning’s parts manifest and technician route',
  }),
]);

/** @type {ReadonlySet<string>} */
const SECTION_IDS = Object.freeze(new Set(SECTIONS.map((s) => s.id)));

/**
 * Whether a string names a real section.
 * @param {string|null} id the candidate
 * @returns {boolean} true if it is a section id
 */
export function isSection(id) {
  return typeof id === 'string' && SECTION_IDS.has(id);
}

/**
 * Resolves the section to open at boot.
 *
 * An explicit, valid `?section` wins so a rehearsal, a screenshot or a deep link can
 * start anywhere. Anything else opens the first section — the estate map, which is where
 * the pitch begins — and an unknown value falls back rather than throwing, because a
 * mistyped URL in front of the room should show the wrong screen, not a blank one.
 *
 * @param {string|null|undefined} requested the URL value
 * @returns {string} a valid section id
 */
export function resolveSection(requested) {
  return isSection(requested) ? /** @type {string} */ (requested) : SECTIONS[0].id;
}

/**
 * Creates the section rail.
 *
 * @param {HTMLElement} mount the rail region
 * @param {object} options options
 * @param {(id: string) => void} options.onSelect called when a section is chosen
 * @returns {{setActive: (id: string) => void, element: HTMLElement}} the rail
 */
export function createRail(mount, { onSelect }) {
  mount.classList.add('rail');
  mount.setAttribute('role', 'navigation');
  mount.setAttribute('aria-label', 'Sections');

  /** @type {Map<string, HTMLButtonElement>} */
  const buttons = new Map();

  for (const s of SECTIONS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rail__item';
    b.dataset.section = s.id;

    const g = document.createElement('span');
    g.className = 'rail__glyph';
    g.setAttribute('aria-hidden', 'true');
    g.textContent = s.glyph;

    const l = document.createElement('span');
    l.className = 'rail__label';
    l.textContent = s.label;

    b.append(g, l);
    b.title = s.hint;
    b.setAttribute('aria-label', `${s.label}. ${s.hint}`);
    b.addEventListener('click', () => onSelect(s.id));
    buttons.set(s.id, b);
    mount.append(b);
  }

  return {
    element: mount,
    /**
     * Marks a section active.
     * @param {string} id the section
     * @returns {void}
     */
    setActive(id) {
      for (const [sid, b] of buttons) {
        const active = sid === id;
        // aria-current, not aria-selected: these are navigation links, not tabs in a
        // tablist, and a screen reader announces the two differently.
        if (active) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
        b.dataset.active = String(active);
      }
    },
  };
}
