/**
 * navbar.js — the band: where you are, what is wrong, and the three things you set once.
 *
 * **THREE REGIONS AND NOTHING ELSE.** The place on the left, the tally on the right, and one
 * menu for the settings. Identity moved to the dock, the scope sentence is gone, and the
 * source statement is in the strip at the foot of the content where every tab carries it.
 *
 * **THE CRUMBS ARE HOW YOU GOT HERE AND THE TITLE IS WHERE YOU ARE**, and neither says
 * anything the screen below is already saying. The estate's title used to be a count of the
 * markers drawn directly beneath it and a restatement of the tally beside it; a section's
 * title repeated its own last crumb and then the device counts the panel row below already
 * carried. Both are the standing scope line under another name.
 *
 * **THE TALLY IS AN INSTRUMENT CLUSTER, NOT A ROW OF LABELS.** Cells of one width, divided,
 * with the figure at the display step and its word beneath. The positions can be learned
 * once, so a reader walking in halfway through takes the estate's condition at a glance
 * instead of waiting for somebody to narrate it. A zero is never a cell.
 *
 * **THE THREE SETTINGS ARE BEHIND ONE MENU.** The data source, the control board and the
 * theme are chosen in the first minute and then left alone, and standing them permanently in
 * the frame spent the corner on controls nobody touches again. It also removes the last
 * duplicate: the source was stated twice, as a highlighted segment here and as a sentence in
 * the chip below. The chip is the copy that survives a screenshot, so the chip is the copy
 * that stays — and `qa/smoke.mjs` proves the source is still a word in the document without
 * anything being opened.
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
 * @param {() => void} options.onBoard the control board was asked for
 * @returns {object} the band
 */
export function createNavbar({ doc, theme, onMode, onBoard }) {
  const element = doc.createElement('header');
  element.className = 'navbar';

  // --- where you are ------------------------------------------------------------
  const where = doc.createElement('div');
  where.className = 'navbar__where';
  element.appendChild(where);

  const crumbs = doc.createElement('nav');
  crumbs.className = 'navbar__crumbs';
  crumbs.setAttribute('aria-label', 'Where you are');
  crumbs.hidden = true;
  where.appendChild(crumbs);

  const title = doc.createElement('h1');
  title.className = 'navbar__title';
  where.appendChild(title);

  // --- what is wrong --------------------------------------------------------------
  const tally = doc.createElement('div');
  tally.className = 'navbar__tally';
  element.appendChild(tally);

  // --- the three things you set once -----------------------------------------------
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
  summary.title = 'Data source, control board and theme';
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

  // AN ACTION, NOT A SETTING, so it is a menu row rather than a third widget of the same
  // shape as the two above it. It opens something; it does not hold a value.
  const board = doc.createElement('button');
  board.type = 'button';
  board.className = 'menu__item boardButton';
  const boardGlyph = doc.createElement('span');
  boardGlyph.className = 'menu__glyph';
  boardGlyph.setAttribute('aria-hidden', 'true');
  boardGlyph.textContent = '▶';
  const boardLabel = doc.createElement('span');
  boardLabel.textContent = 'Control board';
  const boardGo = doc.createElement('span');
  boardGo.className = 'menu__go';
  boardGo.setAttribute('aria-hidden', 'true');
  boardGo.textContent = '›';
  board.append(boardGlyph, boardLabel, boardGo);
  board.addEventListener('click', () => {
    menu.open = false;
    onBoard();
  });
  panel.appendChild(board);

  return {
    element,
    boardButton: board,

    /**
     * Restates where the reader is.
     *
     * The crumbs are the ANCESTORS of the place, never the place itself: a title that
     * repeats its own last crumb has said one thing twice in two sizes.
     *
     * @param {object} place where they are
     * @param {Array<{label: string, onOpen: () => void}>} place.crumbs the ancestors
     * @param {string} place.title the place
     * @returns {void}
     */
    setPlace({ crumbs: trail = [], title: name = '' }) {
      title.textContent = name;
      crumbs.replaceChildren();
      crumbs.hidden = trail.length === 0;
      trail.forEach((crumb, i) => {
        const node = doc.createElement('button');
        node.type = 'button';
        node.className = 'navbar__crumb';
        node.textContent = crumb.label;
        node.addEventListener('click', crumb.onOpen);
        crumbs.appendChild(node);
        if (i < trail.length - 1) {
          const sep = doc.createElement('span');
          sep.className = 'navbar__crumbSep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = '›';
          crumbs.appendChild(sep);
        }
      });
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
