/**
 * shell.js — the frame, and the four regions everything else is mounted into.
 *
 * **THE SHELL KNOWS WHERE THINGS GO AND NOTHING ABOUT WHAT THEY ARE.** A view receives its
 * region and a state handle and nothing else: no access to the router, the clock, its
 * siblings or the transport. That constraint is what makes the four working areas
 * independently replaceable in the days before a pitch, which is exactly when one of them
 * will need replacing.
 *
 * **THE SOURCE STATEMENT IS A REGION, NOT SOMETHING A VIEW REMEMBERS TO PRINT.** Every tab
 * gets it without asking and without interaction, because a disclosure a reader has to go
 * looking for is a disclosure that will not be in the screenshot — and the screenshot is the
 * artifact most likely to leave the room.
 *
 * What it is NOT any more is a paragraph. The clause is in the strip, always; the full
 * composed sentence is behind it, one activation away, in this footer. Short is not the same
 * as optional, and a hover state would have been: a tooltip appears in no photograph.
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

  const body = doc.createElement('div');
  body.className = 'shell__body';
  root.appendChild(body);

  // THE RAIL RUNS THE FULL HEIGHT OF THE WINDOW. It carries identity and the session
  // controls, and both of those belong to the whole application rather than to the content
  // area — so a strip across the top of everything, with the rail hanging below it, put the
  // brand in a different region from the controls that share its job.
  const sidebar = createSidebar({
    doc, onTab, onMode, theme,
  });
  body.appendChild(sidebar.element);

  const main = doc.createElement('main');
  main.className = 'shell__main';
  main.id = 'view';
  main.tabIndex = -1;
  body.appendChild(main);

  // The strip belongs to the content: what is waiting in it, where its numbers came from,
  // and what it borrowed.
  const navbar = createNavbar({ doc, onSource: () => toggleSource() });
  main.appendChild(navbar.element);

  const view = doc.createElement('div');
  view.className = 'shell__view';
  main.appendChild(view);

  const footer = doc.createElement('footer');
  footer.className = 'shell__source';
  main.appendChild(footer);

  // THE ELABORATION, CLOSED UNTIL IT IS ASKED FOR. The fact is in the chip above; this is
  // the rest of the sentence — the engine's host, the depth of the history, the stream's
  // state — for the reader who wants it rather than for every reader at every moment.
  const sourceText = doc.createElement('p');
  sourceText.className = 'shell__sourceText';
  sourceText.hidden = true;
  footer.appendChild(sourceText);

  /** Opens or closes the full sentence, and tells the chip which it now is. */
  function toggleSource() {
    sourceText.hidden = !sourceText.hidden;
    navbar.setSourceOpen(!sourceText.hidden);
  }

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
     * Shows the full sentence without waiting to be asked.
     *
     * **A FAILURE IS NOT ELABORATION.** The rest of the source sentence is behind the chip
     * because it is detail a reader can ask for. A data source that did not answer is not
     * detail: it is the reason the screen has nothing on it, and a screen that is blank
     * without saying why is the one thing this frame must never be — a blank screen and a
     * quiet estate look identical.
     *
     * @returns {void}
     */
    revealSource() {
      sourceText.hidden = false;
      navbar.setSourceOpen(true);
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
