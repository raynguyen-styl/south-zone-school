/**
 * sidebar.js — the dock: who we are, and which of the four areas you are in.
 *
 * **IT HAS ONE JOB: WHERE AM I.** It carried the session controls — the data source, the
 * control board, the theme — at its foot, which put them as far from the content as the
 * frame allows and left its own middle empty. Those three are settings rather than
 * instruments: chosen in the first minute of a demonstration and then left alone. They are
 * behind one menu in the band now, and what is left here is a rail that can be read without
 * being looked at, which is the only thing a persistent rail is for.
 *
 * **IT READS `ui/tabs.js` AND DECIDES NOTHING.** The areas, their order, their labels and
 * which store count each one badges are all declared there, so the rail, the address and the
 * mount table cannot disagree about what exists.
 *
 * **THE ACTIVE AREA IS INDICATED BY MORE THAN COLOUR** — a filled block, an inset marker and
 * `aria-current` — because a projector may flatten the accent tint to nothing and then the
 * reader cannot tell which tab they are on.
 *
 * **A ZERO IS NOT A BADGE.** A count printed beside every area teaches the reader to stop
 * reading the rail, and then they miss the one that is not zero. An area with nothing waiting
 * simply carries nothing.
 *
 * **NOTHING IN HERE EXPLAINS ITSELF IN STANDING TEXT.** The question each area answers is the
 * accessible name and the tooltip. Four two-line subtitles in a narrow column is a wall of
 * text next to the thing it describes; an orientation aid should be read once, by whoever
 * needs it, rather than standing on screen for the length of a pitch.
 *
 * @module ui/sidebar
 */

import { TABS } from './tabs.js';

/**
 * Builds the dock.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {(tab: string) => void} options.onTab an area was chosen
 * @returns {object} the dock
 */
export function createSidebar({ doc, onTab }) {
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
    if (tab.badge) badge.dataset.kind = tab.badge;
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

  return {
    element,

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
