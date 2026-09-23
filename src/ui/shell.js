/**
 * shell.js — the frame, and the four regions everything else is mounted into.
 *
 * **THE SHELL KNOWS WHERE THINGS GO AND NOTHING ABOUT WHAT THEY ARE.** A view receives its
 * region and a state handle and nothing else: no access to the router, the clock, its
 * siblings or the transport. That constraint is what makes the four working areas
 * independently replaceable in the days before a pitch, which is exactly when one of them
 * will need replacing.
 *
 * **THE SOURCE SENTENCE IS A REGION, NOT SOMETHING A VIEW REMEMBERS TO PRINT.** Every tab
 * gets it without asking, without interaction and without a panel to open, because a
 * disclosure a reader has to go looking for is a disclosure that will not be in the
 * screenshot.
 *
 * @module ui/shell
 */

import { createNavbar } from './navbar.js';
import { createSidebar } from './sidebar.js';

/**
 * Builds the application frame.
 *
 * @param {HTMLElement} root the mount point
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.theme the theme control
 * @param {(tab: string) => void} options.onTab a working area was chosen
 * @param {(mode: string) => void} options.onMode a data source was chosen
 * @returns {object} the shell
 */
export function createShell(root, { doc, theme, onTab, onMode }) {
  root.classList.add('shell');
  root.replaceChildren();

  // A skip link, because the first thing after the navigation is a 3D scene and a keyboard
  // reader should not have to walk every crest on the island to reach the panel beside it.
  const skip = doc.createElement('a');
  skip.className = 'skip';
  skip.href = '#view';
  skip.textContent = 'Skip to the view';
  root.appendChild(skip);

  const navbar = createNavbar({ doc, theme, onMode });
  root.appendChild(navbar.element);

  const body = doc.createElement('div');
  body.className = 'shell__body';
  root.appendChild(body);

  const sidebar = createSidebar({ doc, onTab });
  body.appendChild(sidebar.element);

  const main = doc.createElement('main');
  main.className = 'shell__main';
  main.id = 'view';
  main.tabIndex = -1;
  body.appendChild(main);

  const view = doc.createElement('div');
  view.className = 'shell__view';
  main.appendChild(view);

  const footer = doc.createElement('footer');
  footer.className = 'shell__source';
  main.appendChild(footer);

  const sourceText = doc.createElement('p');
  sourceText.className = 'shell__sourceText';
  footer.appendChild(sourceText);

  const stamp = doc.createElement('p');
  stamp.className = 'shell__stamp';
  footer.appendChild(stamp);

  /** Where a drawer — the control board, a room panel — is mounted over the view. */
  const drawer = doc.createElement('aside');
  drawer.className = 'shell__drawer';
  drawer.hidden = true;
  main.appendChild(drawer);

  return {
    view,
    drawer,
    navbar,
    sidebar,

    /**
     * Restates where the data comes from.
     * @param {string} sentence the composed sentence
     * @returns {void}
     */
    setSource(sentence) {
      sourceText.textContent = sentence;
    },

    /**
     * Restates the instant on screen and how the demonstration clock is running.
     * @param {string} text the stamp
     * @returns {void}
     */
    setStamp(text) {
      stamp.textContent = text;
    },

    /**
     * Opens the drawer over the view.
     * @param {HTMLElement} content what goes in it
     * @param {string} label its accessible name
     * @returns {void}
     */
    openDrawer(content, label) {
      drawer.replaceChildren(content);
      drawer.setAttribute('aria-label', label);
      drawer.hidden = false;
      root.dataset.drawer = 'open';
    },

    /** Closes the drawer. */
    closeDrawer() {
      drawer.hidden = true;
      drawer.replaceChildren();
      delete root.dataset.drawer;
    },

    /** @returns {boolean} whether the drawer is open */
    drawerOpen: () => !drawer.hidden,

    /**
     * Replaces the view with a failure the reader can act on.
     *
     * **THE REST OF THE WORKSPACE STAYS USABLE.** A view that throws should cost the reader
     * that tab, not the application — and it must never render as an empty but healthy
     * screen, which is what an unhandled exception in a repaint actually looks like.
     *
     * @param {string} area which working area failed
     * @param {Error} error what went wrong
     * @returns {void}
     */
    showFailure(area, error) {
      const box = doc.createElement('div');
      box.className = 'failure';
      const title = doc.createElement('h2');
      title.textContent = `${area} did not open`;
      const detail = doc.createElement('p');
      detail.textContent = String(error?.message ?? error);
      const note = doc.createElement('p');
      note.className = 'failure__note';
      note.textContent = 'The other working areas are unaffected. Nothing on this screen is '
        + 'a reading.';
      box.append(title, detail, note);
      view.replaceChildren(box);
    },
  };
}
