/**
 * navbar.js — identity, the one data-source control, and what the screen is showing.
 *
 * **THERE IS EXACTLY ONE MODE CONTROL AND IT IS HERE.** Which data a screen is showing is a
 * property of the whole session rather than of a view, and a buyer who finds two such
 * controls has to ask which one won. The spec says one; a test asserts one.
 *
 * **THE MODE IS A WORD, NOT A POSITION.** A toggle rendered only as a switch in one of two
 * positions is unreadable on a washed-out projector and to a reader who cannot see its
 * accent colour — which is the same rule severity follows, applied to the control that
 * decides how every severity on screen should be read.
 *
 * **THE WORD IS ALL THAT IS ON SCREEN.** An earlier version printed each mode's full
 * description beside its button, on the theory that a buyer deciding whether to trust a
 * number should not have to hover for it. That was a paragraph of standing prose in the one
 * region that is on screen at every moment of the demonstration, and it crowded out the
 * thing it was explaining. The explanation moved to the accessible name and the tooltip;
 * the sentence that actually has to be legible without interaction — where the numbers came
 * from — is a shell region and is printed on every tab regardless.
 *
 * **NO CREST AND NO INSTITUTION NAME AS A PRODUCT NAME.** The bar carries STYL identity and
 * a factual description of what is on screen. Putting the MOE crest on a prototype MOE has
 * not seen implies an endorsement that does not exist, and an evaluator who notices it stops
 * trusting everything else on the page.
 *
 * @module ui/navbar
 */

import { MODE_CHOICES } from '../app/transport/modes.js';

/**
 * Builds the navigation bar.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.theme the theme control
 * @param {(mode: string) => void} options.onMode a data source was chosen
 * @returns {object} the bar
 */
export function createNavbar({ doc, theme, onMode }) {
  const element = doc.createElement('header');
  element.className = 'navbar';

  // --- identity ---------------------------------------------------------------
  const brand = doc.createElement('div');
  brand.className = 'navbar__brand';

  const mark = doc.createElement('span');
  mark.className = 'navbar__mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = 'STYL';
  brand.appendChild(mark);

  const scope = doc.createElement('p');
  scope.className = 'navbar__scope';
  brand.appendChild(scope);

  element.appendChild(brand);

  // --- the one mode control -----------------------------------------------------
  const modes = doc.createElement('div');
  modes.className = 'modeToggle';
  modes.setAttribute('role', 'radiogroup');
  modes.setAttribute('aria-label', 'Data source');

  const modeHeading = doc.createElement('span');
  modeHeading.className = 'modeToggle__heading';
  modeHeading.textContent = 'Source';
  modes.appendChild(modeHeading);

  /** @type {Map<string, HTMLButtonElement>} */
  const modeButtons = new Map();
  for (const choice of MODE_CHOICES) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'modeToggle__option';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', 'false');
    button.dataset.mode = choice.id;

    const label = doc.createElement('span');
    label.className = 'modeToggle__label';
    label.textContent = choice.label;
    button.appendChild(label);

    // The description reaches a screen reader through the accessible name and a pointer
    // through the tooltip. It does not occupy the navigation bar.
    button.title = choice.description;
    button.setAttribute('aria-label', `${choice.label}. ${choice.description}`);

    button.addEventListener('click', () => onMode(choice.id));
    modes.appendChild(button);
    modeButtons.set(choice.id, button);
  }
  element.appendChild(modes);

  // --- what is on screen right now -------------------------------------------
  const chip = doc.createElement('p');
  chip.className = 'navbar__chip';
  chip.setAttribute('aria-live', 'polite');
  element.appendChild(chip);

  const counts = doc.createElement('div');
  counts.className = 'navbar__counts';
  element.appendChild(counts);

  // --- the theme -----------------------------------------------------------------
  const themeButton = doc.createElement('button');
  themeButton.type = 'button';
  themeButton.className = 'navbar__theme';
  themeButton.textContent = theme.label();
  themeButton.addEventListener('click', () => {
    theme.toggle();
    themeButton.textContent = theme.label();
  });
  element.appendChild(themeButton);

  return {
    element,

    /**
     * Restates the scope of what is on screen.
     * @param {string} line a factual description, composed from the roster
     * @returns {void}
     */
    setScope(line) {
      scope.textContent = line;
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
     * Restates what the screen is showing, in a few words.
     * @param {string} text the chip
     * @param {boolean} connected whether the stream is delivering
     * @returns {void}
     */
    setChip(text, connected) {
      chip.textContent = text;
      chip.dataset.connected = String(connected);
    },

    /**
     * Restates the two counts, side by side and never summed.
     *
     * An estate with three alarms and two jobs does not have five of anything, and a header
     * that says it does has conflated the two entities in the one place everybody reads.
     *
     * @param {object} c the store's counts
     * @returns {void}
     */
    setCounts(c) {
      counts.replaceChildren();
      const pairs = [
        ['Alarms active', c.alarmsActive, 'alarm'],
        ['Not reporting', c.alarmsStale, 'stale'],
        ['Work open', c.workOpen, 'work'],
        ['Overdue', c.workOverdue, 'overdue'],
      ];
      for (const [label, value, kind] of pairs) {
        // ZERO IS SUPPRESSED, NOT PRINTED. A row of zeros is a row the reader learns to
        // skip, and then misses the one that is not.
        if (!value) continue;
        const item = doc.createElement('p');
        item.className = 'navbar__count';
        item.dataset.kind = kind;
        const n = doc.createElement('span');
        n.className = 'navbar__countValue';
        n.textContent = String(value);
        const t = doc.createElement('span');
        t.className = 'navbar__countLabel';
        t.textContent = label;
        item.append(n, t);
        counts.appendChild(item);
      }
    },
  };
}
