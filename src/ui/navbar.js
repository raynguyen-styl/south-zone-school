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
 * instead of waiting for somebody to narrate it. A zero is never a cell. Each cell opens the
 * list of what it counts, and each item in it goes to its room.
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
import { TALLY } from './tallyLists.js';

/** How many items a list shows before it hands the rest to Operations. */
const LIST_LIMIT = 30;

/**
 * Builds the band.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.theme the theme control
 * @param {(mode: string) => void} options.onMode a data source was chosen
 * @param {() => void} [options.onOverflow] a list's "more in Operations" was chosen
 * @returns {object} the band
 */
export function createNavbar({
  doc, theme, onMode, onOverflow = () => {}, onAssistant = null,
}) {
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

  // **ONE CELL PER COUNT, BUILT ONCE AND KEPT.** A report arrives every few seconds; a cell
  // rebuilt on each one would close the list the presenter had just opened. `<details>`, so
  // it opens and closes with no focus management written by hand.
  /** @type {Map<string, {cell: HTMLDetailsElement, value: HTMLElement, list: HTMLElement, ids: string}>} */
  const cells = new Map();
  for (const { kind, label } of TALLY) {
    const cell = doc.createElement('details');
    cell.className = 'navbar__cell';
    cell.dataset.kind = kind;
    cell.hidden = true;
    const summary = doc.createElement('summary');
    summary.className = 'navbar__cellSummary';
    const value = doc.createElement('span');
    value.className = 'navbar__cellValue';
    const word = doc.createElement('span');
    word.className = 'navbar__cellLabel';
    word.textContent = label;
    summary.append(value, word);
    const pop = doc.createElement('div');
    pop.className = 'tallyList';
    const title = doc.createElement('p');
    title.className = 'tallyList__title';
    title.textContent = label;
    const list = doc.createElement('ul');
    list.className = 'tallyList__items';
    pop.append(title, list);
    cell.append(summary, pop);
    // ONE LIST OPEN AT A TIME. Two open popovers over the plan is two things covering it.
    cell.addEventListener('toggle', () => {
      if (!cell.open) return;
      for (const other of cells.values()) if (other.cell !== cell) other.cell.open = false;
    });
    tally.appendChild(cell);
    cells.set(kind, {
      cell, value, list, ids: '',
    });
  }
  const clear = doc.createElement('p');
  clear.className = 'navbar__clear';
  clear.textContent = 'Nothing open';
  clear.hidden = true;
  tally.appendChild(clear);

  /** Closes every list. */
  function closeLists() {
    for (const { cell } of cells.values()) cell.open = false;
  }
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeLists();
  });
  doc.addEventListener('click', (event) => {
    if (!tally.contains(/** @type {Node} */ (event.target))) closeLists();
  });

  /**
   * Rewrites one list, only when what it lists has changed, so a focused row keeps its focus.
   * @param {object} entry the cell
   * @param {Array<object>} items what it counts
   * @returns {void}
   */
  function fillList(entry, items) {
    const ids = items.map((i) => i.id).join(',');
    if (ids === entry.ids) return;
    entry.ids = ids;
    const rows = items.slice(0, LIST_LIMIT).map((item) => {
      const li = doc.createElement('li');
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'tallyList__item';
      const what = doc.createElement('span');
      what.className = 'tallyList__what';
      what.textContent = item.title;
      const where = doc.createElement('span');
      where.className = 'tallyList__where';
      where.textContent = item.where;
      button.append(what, where);
      button.addEventListener('click', () => {
        closeLists();
        item.onOpen();
      });
      li.appendChild(button);
      return li;
    });
    if (items.length > LIST_LIMIT) {
      const li = doc.createElement('li');
      const more = doc.createElement('button');
      more.type = 'button';
      more.className = 'tallyList__more';
      more.textContent = `${items.length - LIST_LIMIT} more in Operations`;
      more.addEventListener('click', () => {
        closeLists();
        onOverflow();
      });
      li.appendChild(more);
      rows.push(li);
    }
    entry.list.replaceChildren(...rows);
  }

  // --- the things you set once ------------------------------------------------------
  const session = doc.createElement('div');
  session.className = 'navbar__session';
  element.appendChild(session);

  // **THE ASSISTANT IS ASKED FROM THE BAND**, on every tab, beside the settings rather than
  // inside them: it is something a reader reaches for while working, not something set once.
  const ask = doc.createElement('button');
  ask.type = 'button';
  ask.className = 'navbar__ask';
  ask.textContent = 'Ask';
  ask.title = 'Ask the assistant about what is on screen';
  ask.setAttribute('aria-expanded', 'false');
  ask.hidden = !onAssistant;
  if (onAssistant) ask.addEventListener('click', () => onAssistant());
  session.appendChild(ask);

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

  // **WHO IS SIGNED IN**, when there is a login. Hidden until the gate says so; the name is set
  // as text, because it comes from the identity provider's token and is not ours to trust.
  const identity = doc.createElement('div');
  identity.className = 'menu__identity';
  identity.hidden = true;
  const identityName = doc.createElement('span');
  identityName.className = 'menu__identityName';
  const signOut = doc.createElement('button');
  signOut.type = 'button';
  signOut.className = 'linkButton';
  signOut.textContent = 'Sign out';
  identity.append(identityName, signOut);
  panel.appendChild(identity);

  return {
    element,

    /**
     * Shows who is signed in, with a way to sign out.
     * @param {{name: string, onSignOut: () => void}} who the session
     * @returns {void}
     */
    setIdentity({ name, onSignOut }) {
      identityName.textContent = name;
      identityName.title = name;
      signOut.onclick = () => onSignOut();
      identity.hidden = false;
    },

    /** The Ask control, so focus can come back to it when the panel closes. */
    askControl: ask,

    /**
     * Marks whether the assistant panel is open.
     * @param {boolean} open whether it is
     * @returns {void}
     */
    setAssistantOpen(open) {
      ask.setAttribute('aria-expanded', String(open));
      ask.dataset.open = String(open);
    },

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
     * @returns {void}
     */
    setCredits(list) {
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
     * @param {Record<string, Array<object>>} [lists] what each count is made of
     * @returns {void}
     */
    setCounts(c, lists = {}) {
      let drawn = 0;
      for (const { kind, count } of TALLY) {
        const entry = cells.get(kind);
        const value = c[count];
        // ZERO IS SUPPRESSED, NOT PRINTED. A row of zeros is a row the reader learns to
        // skip, and then misses the one that is not.
        entry.cell.hidden = !value;
        if (!value) {
          entry.cell.open = false;
          continue;
        }
        drawn += 1;
        entry.value.textContent = String(value);
        fillList(entry, lists[kind] ?? []);
      }
      // **A CLEAN ESTATE SAYS SO IN WORDS.** Four noughts read as a broken feed; a sentence
      // reads as an ordinary morning, which is what it is.
      clear.hidden = drawn > 0;
    },

    /** Closes every tally list, for when something else takes the screen. */
    closeLists,
  };
}
