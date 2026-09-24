/**
 * navbar.js — the band: where you are, what is wrong, and the things you set once.
 *
 * **THREE REGIONS AND NOTHING ELSE.** The breadcrumb on the left, the tally on the right,
 * and one menu for the settings. Identity is in the dock; the scope sentence is gone; the
 * data source is a word in the clock line at the foot of the content.
 *
 * **THE BREADCRUMB IS HOW YOU GOT HERE AND WHERE YOU ARE, IN ONE LINE.** Every ancestor of
 * the place is a crumb that navigates; the place itself is the last crumb, marked current and
 * set at the title's weight. It says nothing the screen below is already saying: no count,
 * no device figure, no sentence of description.
 *
 * **THE TALLY IS AN INSTRUMENT CLUSTER, NOT A ROW OF LABELS.** Cells of one width, divided,
 * with the figure at the display step and its word beneath. The positions can be learned
 * once, so a reader walking in halfway through takes the estate's condition at a glance
 * instead of waiting for somebody to narrate it. A zero is never a cell.
 *
 * **THE SETTINGS ARE BEHIND ONE MENU.** The data source — with the full sentence that
 * describes it directly beneath, one interaction from every screen — the theme, and the
 * attribution of what the product borrows. The control board is not here any more: it is an
 * instrument rather than a setting, and it sits beside the place it fires at, on the
 * dashboard's own panel.
 *
 * @module ui/navbar
 */

import { MODE_CHOICES } from '../app/transport/modes.js';

/**
 * Builds the band.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.theme the theme control
 * @param {(mode: string) => void} options.onMode a data source was chosen
 * @returns {object} the band
 */
export function createNavbar({ doc, theme, onMode }) {
  const element = doc.createElement('header');
  element.className = 'navbar';

  // --- where you are ------------------------------------------------------------
  const where = doc.createElement('div');
  where.className = 'navbar__where';
  element.appendChild(where);

  const crumbs = doc.createElement('nav');
  crumbs.className = 'navbar__crumbs';
  crumbs.setAttribute('aria-label', 'Where you are');
  where.appendChild(crumbs);

  // --- what is wrong --------------------------------------------------------------
  const tally = doc.createElement('div');
  tally.className = 'navbar__tally';
  element.appendChild(tally);

  // --- the things you set once ------------------------------------------------------
  const session = doc.createElement('div');
  session.className = 'navbar__session';
  element.appendChild(session);

  // `<details>` rather than script, so it opens and closes with JavaScript off and needs no
  // focus management written by hand.
  const menu = doc.createElement('details');
  menu.className = 'menu';
  session.appendChild(menu);

  const summary = doc.createElement('summary');
  summary.className = 'menu__summary';
  summary.textContent = '☰';
  summary.setAttribute('aria-label', 'Session settings');
  summary.title = 'Data source, theme, and the sources this screen draws from';
  menu.appendChild(summary);

  const panel = doc.createElement('div');
  panel.className = 'menu__panel';
  menu.appendChild(panel);

  /**
   * One setting: what it is on the left, what it is set to on the right.
   * @param {string} label what the setting is
   * @returns {HTMLElement} the switch, for the caller to fill
   */
  function setting(label) {
    const row = doc.createElement('div');
    row.className = 'setting';
    const name = doc.createElement('span');
    name.className = 'setting__label';
    name.textContent = label;
    const control = doc.createElement('div');
    control.className = 'switch';
    control.setAttribute('role', 'radiogroup');
    control.setAttribute('aria-label', label);
    row.append(name, control);
    panel.appendChild(row);
    return control;
  }

  // THE ONE CONTROL THAT CHANGES THE DATA SOURCE. A buyer who finds two has to ask which
  // one won; the spec says one and a gate asserts one.
  const modes = setting('Data source');
  /** @type {Map<string, HTMLButtonElement>} */
  const modeButtons = new Map();
  for (const choice of MODE_CHOICES) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', 'false');
    button.dataset.mode = choice.id;
    button.textContent = choice.label;
    // The description reaches a pointer through the tooltip and a screen reader through the
    // accessible name. It does not stand in the frame.
    button.title = choice.description;
    button.setAttribute('aria-label', `${choice.label}. ${choice.description}`);
    button.addEventListener('click', () => onMode(choice.id));
    modes.appendChild(button);
    modeButtons.set(choice.id, button);
  }

  // **THE FULL SENTENCE, UNDER THE CONTROL THAT CHANGES WHAT IT DESCRIBES.** One interaction
  // from every screen, on every screen, and never worded here: the transport composes it
  // and this only prints it.
  const sourceText = doc.createElement('p');
  sourceText.className = 'menu__note';
  sourceText.setAttribute('aria-live', 'polite');
  panel.appendChild(sourceText);

  const themes = setting('Theme');
  /** @type {Map<string, HTMLButtonElement>} */
  const themeButtons = new Map();
  for (const choice of theme.choices()) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', 'false');
    button.dataset.theme = choice.id;
    button.textContent = choice.label;
    button.addEventListener('click', () => theme.set(choice.id));
    themes.appendChild(button);
    themeButtons.set(choice.id, button);
  }

  const rule = doc.createElement('hr');
  rule.className = 'menu__rule';
  panel.appendChild(rule);

  // **WHAT THIS SCREEN BORROWED, AND UNDER WHAT LICENCE.** OpenStreetMap's ODbL and the
  // Singapore Open Data Licence both REQUIRE attribution, so this row is not decoration and
  // cannot be removed by a layout decision. It came off the frame as a standing control at
  // Ray's direction; a menu row is how every commercial mapping surface discharges the same
  // obligation, and it is present on every screen because the menu is.
  const credits = doc.createElement('details');
  credits.className = 'menu__credits';
  const creditsSummary = doc.createElement('summary');
  creditsSummary.className = 'menu__item';
  const creditsGlyph = doc.createElement('span');
  creditsGlyph.className = 'menu__glyph';
  creditsGlyph.setAttribute('aria-hidden', 'true');
  creditsGlyph.textContent = '©';
  const creditsLabel = doc.createElement('span');
  creditsLabel.textContent = 'Sources and licences';
  const creditsGo = doc.createElement('span');
  creditsGo.className = 'menu__go';
  creditsGo.setAttribute('aria-hidden', 'true');
  creditsGo.textContent = '›';
  creditsSummary.append(creditsGlyph, creditsLabel, creditsGo);
  credits.appendChild(creditsSummary);
  const creditsBody = doc.createElement('div');
  creditsBody.className = 'menu__creditsBody';
  creditsBody.setAttribute('aria-label', 'External sources');
  credits.appendChild(creditsBody);
  panel.appendChild(credits);

  return {
    element,

    /**
     * Restates where the reader is, as one breadcrumb.
     *
     * The ancestors navigate; the place is the last crumb, marked current. A place with no
     * ancestors — the island, or another working area — is a breadcrumb of one.
     *
     * @param {object} place where they are
     * @param {Array<{label: string, onOpen: () => void}>} place.crumbs the ancestors
     * @param {string} place.title the place
     * @returns {void}
     */
    setPlace({ crumbs: trail = [], title: name = '' }) {
      crumbs.replaceChildren();
      for (const crumb of trail) {
        const node = doc.createElement('button');
        node.type = 'button';
        node.className = 'navbar__crumb';
        node.textContent = crumb.label;
        node.addEventListener('click', crumb.onOpen);
        crumbs.appendChild(node);
        const sep = doc.createElement('span');
        sep.className = 'navbar__crumbSep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '›';
        crumbs.appendChild(sep);
      }
      const here = doc.createElement('h1');
      here.className = 'navbar__title';
      here.setAttribute('aria-current', 'page');
      here.textContent = name;
      crumbs.appendChild(here);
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
     * Restates the full source sentence, under the data-source control.
     * @param {string} sentence the composed sentence
     * @returns {void}
     */
    setSource(sentence) {
      sourceText.textContent = sentence;
    },

    /**
     * Lists what this screen borrowed, and under what licence.
     * @param {Array<{what: string, source: string, licence: string}>} list the sources
     * @param {Array<string>} provenance what the current screen generated inside them
     * @returns {void}
     */
    setCredits(list, provenance) {
      creditsBody.replaceChildren();
      const dl = doc.createElement('dl');
      dl.className = 'menu__creditsList';
      for (const credit of list) {
        const dt = doc.createElement('dt');
        dt.textContent = credit.what;
        const dd = doc.createElement('dd');
        dd.textContent = `${credit.source} · ${credit.licence}`;
        dl.append(dt, dd);
      }
      creditsBody.appendChild(dl);
      for (const line of provenance.filter(Boolean)) {
        const p = doc.createElement('p');
        p.className = 'menu__provenance';
        p.textContent = line;
        creditsBody.appendChild(p);
      }
    },

    /**
     * Marks a theme active.
     * @param {string} id the theme
     * @returns {void}
     */
    setTheme(id) {
      for (const [themeId, button] of themeButtons) {
        const active = themeId === id;
        button.setAttribute('aria-checked', String(active));
        button.dataset.active = String(active);
      }
    },

    /** Closes the session menu, for when something else takes the screen. */
    closeMenu() {
      menu.open = false;
    },

    /**
     * Restates the counts as a tally, side by side and never summed.
     *
     * An estate with three alarms and two jobs does not have five of anything, and a header
     * that says it does has conflated the two entities in the one place everybody reads.
     *
     * @param {object} c the store's counts
     * @returns {void}
     */
    setCounts(c) {
      tally.replaceChildren();
      const pairs = [
        ['Critical', c.alarmsCritical, 'alarm'],
        ['Not reporting', c.alarmsStale, 'stale'],
        ['Warning', c.alarmsWarning, 'warning'],
        ['Work open', c.workOpen, 'work'],
        ['Overdue', c.workOverdue, 'overdue'],
      ];
      let drawn = 0;
      for (const [label, value, kind] of pairs) {
        // ZERO IS SUPPRESSED, NOT PRINTED. A row of zeros is a row the reader learns to
        // skip, and then misses the one that is not.
        if (!value) continue;
        drawn += 1;
        const cell = doc.createElement('p');
        cell.className = 'navbar__cell';
        cell.dataset.kind = kind;
        const n = doc.createElement('span');
        n.className = 'navbar__cellValue';
        n.textContent = String(value);
        const t = doc.createElement('span');
        t.className = 'navbar__cellLabel';
        t.textContent = label;
        cell.append(n, t);
        tally.appendChild(cell);
      }
      // **A CLEAN ESTATE SAYS SO IN WORDS.** Four noughts read as a broken feed; a sentence
      // reads as an ordinary morning, which is what it is.
      if (drawn === 0) {
        const clear = doc.createElement('p');
        clear.className = 'navbar__clear';
        clear.textContent = 'Nothing open';
        tally.appendChild(clear);
      }
    },
  };
}
