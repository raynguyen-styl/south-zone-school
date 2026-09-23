/**
 * sidebar.js — the rail: who we are, the four working areas, and what governs the session.
 *
 * **THE RAIL IS EVERYTHING THAT DOES NOT CHANGE.** Identity at the top, the four areas in
 * the middle, and at the foot the three controls that are properties of the whole session
 * rather than of a screen: which data source is feeding it, the presenter's board, and the
 * theme. Those three were in three different corners, and a reader looking for *how do I
 * change what I am looking at* had to learn all three addresses. Grouping by what a control
 * governs is the only grouping that can be learned once.
 *
 * **IT READS `ui/tabs.js` AND DECIDES NOTHING.** The areas, their order, their labels and
 * which store count each one badges are all declared there, so the rail, the address and the
 * mount table cannot disagree about what exists.
 *
 * **THE ACTIVE AREA IS INDICATED BY MORE THAN COLOUR** — an inset marker and `aria-current` —
 * because a projector may flatten the accent tint to nothing and then the reader cannot tell
 * which tab they are on.
 *
 * **A ZERO IS NOT A BADGE.** A count printed beside every area teaches the reader to stop
 * reading the rail, and then they miss the one that is not zero. An area with nothing waiting
 * simply carries nothing.
 *
 * **NOTHING IN HERE EXPLAINS ITSELF IN STANDING TEXT.** The question each area answers, and
 * what each data source means, are the accessible name and the tooltip. Four two-line
 * subtitles in a narrow column is a wall of text next to the thing it describes; an
 * orientation aid should be read once, by whoever needs it, rather than standing on screen
 * for the length of a pitch.
 *
 * @module ui/sidebar
 */

import { MODE_CHOICES } from '../app/transport/modes.js';
import { TABS } from './tabs.js';

/**
 * Builds the rail.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {(tab: string) => void} options.onTab an area was chosen
 * @param {(mode: string) => void} options.onMode a data source was chosen
 * @param {object} options.theme the theme control
 * @returns {object} the rail
 */
export function createSidebar({ doc, onTab, onMode, theme }) {
  const element = doc.createElement('nav');
  element.className = 'sidebar';
  element.setAttribute('aria-label', 'Working areas');

  // --- identity -----------------------------------------------------------------
  //
  // NO CREST AND NO INSTITUTION NAME AS A PRODUCT NAME. Putting the MOE crest on a
  // prototype MOE has not seen implies an endorsement that does not exist, and an evaluator
  // who notices it stops trusting everything else on the page.
  const brand = doc.createElement('p');
  brand.className = 'sidebar__brand';
  brand.textContent = 'STYL';
  element.appendChild(brand);

  const list = doc.createElement('ul');
  list.className = 'sidebar__list';
  element.appendChild(list);

  /** @type {Map<string, {item: HTMLElement, button: HTMLElement, badge: HTMLElement}>} */
  const entries = new Map();

  for (const tab of TABS) {
    const item = doc.createElement('li');
    item.className = 'sidebar__item';

    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'sidebar__button';
    button.dataset.tab = tab.id;
    button.title = tab.hint;

    const glyph = doc.createElement('span');
    glyph.className = 'sidebar__glyph';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = tab.glyph;
    button.appendChild(glyph);

    const label = doc.createElement('span');
    label.className = 'sidebar__label';
    label.textContent = tab.label;
    button.appendChild(label);

    const badge = doc.createElement('span');
    badge.className = 'sidebar__badge';
    badge.hidden = true;
    button.appendChild(badge);

    // The accessible name carries the question the area answers, so a screen-reader user
    // gets the same orientation a sighted reader gets from the tooltip.
    button.setAttribute('aria-label', `${tab.label}. ${tab.question}`);

    button.addEventListener('click', () => onTab(tab.id));
    item.appendChild(button);
    list.appendChild(item);
    entries.set(tab.id, { item, button, badge });
  }

  // --- the session controls -------------------------------------------------------
  const foot = doc.createElement('div');
  foot.className = 'sidebar__foot';
  element.appendChild(foot);

  // THERE IS EXACTLY ONE MODE CONTROL AND IT IS THIS ONE. Which data a screen is showing is
  // a property of the whole session rather than of a view, and a buyer who finds two such
  // controls has to ask which one won.
  //
  // THE MODE IS A WORD, NOT A POSITION. A toggle rendered only as a switch in one of two
  // positions is unreadable on a washed-out projector and to a reader who cannot see its
  // accent colour — which is the same rule severity follows, applied to the control that
  // decides how every severity on screen should be read.
  const modes = doc.createElement('div');
  modes.className = 'modeToggle';
  modes.setAttribute('role', 'radiogroup');
  modes.setAttribute('aria-label', 'Data source');
  foot.appendChild(modes);

  /** @type {Map<string, HTMLButtonElement>} */
  const modeButtons = new Map();
  for (const choice of MODE_CHOICES) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'modeToggle__option';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', 'false');
    button.dataset.mode = choice.id;
    button.textContent = choice.label;
    // The description reaches a screen reader through the accessible name and a pointer
    // through the tooltip. It does not occupy the rail.
    button.title = choice.description;
    button.setAttribute('aria-label', `${choice.label}. ${choice.description}`);
    button.addEventListener('click', () => onMode(choice.id));
    modes.appendChild(button);
    modeButtons.set(choice.id, button);
  }

  /** Where `main.js` hangs the control-board button, beside the source it depends on. */
  const boardSlot = doc.createElement('div');
  boardSlot.className = 'sidebar__boardSlot';
  foot.appendChild(boardSlot);

  const themeButton = doc.createElement('button');
  themeButton.type = 'button';
  themeButton.className = 'sidebar__theme';
  themeButton.textContent = theme.label();
  themeButton.addEventListener('click', () => {
    theme.toggle();
    themeButton.textContent = theme.label();
  });
  foot.appendChild(themeButton);

  return {
    element,
    boardSlot,

    /**
     * Marks one area active.
     * @param {string} id the area
     * @returns {void}
     */
    setActive(id) {
      for (const [tabId, entry] of entries) {
        const active = tabId === id;
        entry.button.dataset.active = String(active);
        if (active) entry.button.setAttribute('aria-current', 'page');
        else entry.button.removeAttribute('aria-current');
      }
    },

    /**
     * Marks a data source active.
     * @param {string} mode the mode
     * @returns {void}
     */
    setMode(mode) {
      for (const [id, button] of modeButtons) {
        const active = id === mode;
        button.setAttribute('aria-checked', String(active));
        button.dataset.active = String(active);
      }
    },

    /**
     * Restates what is waiting in each area.
     * @param {object} counts the store's counts
     * @returns {void}
     */
    setCounts(counts) {
      for (const tab of TABS) {
        const entry = entries.get(tab.id);
        const value = tab.counts ? counts[tab.counts] : 0;
        if (!value) {
          entry.badge.hidden = true;
          entry.badge.textContent = '';
          continue;
        }
        entry.badge.hidden = false;
        entry.badge.textContent = String(value);
        // The badge's own accessible text, because a bare number beside a label reads as
        // part of the label.
        entry.badge.setAttribute('aria-label', `${value} waiting`);
      }
    },
  };
}
