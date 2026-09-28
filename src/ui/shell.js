/**
 * shell.js — the frame, and the regions everything else is mounted into.
 *
 * **THE SHELL KNOWS WHERE THINGS GO AND NOTHING ABOUT WHAT THEY ARE.** A view receives its
 * region and a state handle and nothing else: no access to the router, the clock, its
 * siblings or the transport. That constraint is what makes the four working areas
 * independently replaceable in the days before a pitch, which is exactly when one of them
 * will need replacing.
 *
 * **THE DATA SOURCE IS A WORD IN THE CLOCK LINE, ON EVERY TAB.** The disclosure chip and the
 * paragraph behind it came off the frame; what stays without interaction is the name of the
 * source — and in live the host — in the line that already carries the clock, which is in
 * every screenshot. The full sentence is in the session menu, one interaction away on every
 * screen. What must never be one interaction away is a data source that did not answer: that
 * is the reason the screen has nothing on it, and it is printed in the frame the moment it
 * happens.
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
 * @param {() => void} [options.onOverflow] a tally list's "more in Operations" was chosen
 * @returns {object} the shell
 */
export function createShell(root, {
  doc, theme, onTab, onMode, onOverflow, onAssistant,
}) {
  root.classList.add('shell');
  root.replaceChildren();

  // A skip link, because the first thing after the navigation is a map and a keyboard reader
  // should not have to walk every school on the island to reach the panel beside it.
  const skip = doc.createElement('a');
  skip.className = 'skip';
  skip.href = '#view';
  skip.textContent = 'Skip to the view';
  root.appendChild(skip);

  const body = doc.createElement('div');
  body.className = 'shell__body';
  root.appendChild(body);

  // THE RAIL RUNS THE FULL HEIGHT OF THE WINDOW and has one job: where am I.
  const sidebar = createSidebar({ doc, onTab });
  body.appendChild(sidebar.element);

  const main = doc.createElement('main');
  main.className = 'shell__main';
  main.id = 'view';
  main.tabIndex = -1;
  body.appendChild(main);

  // The band belongs to the content: where you are, what is waiting, and the settings.
  const navbar = createNavbar({
    doc, theme, onMode, onOverflow, onAssistant,
  });
  main.appendChild(navbar.element);

  const view = doc.createElement('div');
  view.className = 'shell__view';
  main.appendChild(view);

  // --- the clock line ------------------------------------------------------------
  //
  // The instant on screen, how the demonstration clock is running, and the word for the data
  // source in front of both. One line, at the foot of the content, on every tab.
  const foot = doc.createElement('footer');
  foot.className = 'shell__clock';
  main.appendChild(foot);

  // **A FAILURE IS NOT ELABORATION.** A data source that did not answer is the reason the
  // screen is blank, and a blank screen and a quiet estate look identical — so the reason is
  // printed here, in the frame, and not behind the menu with the rest of the sentence.
  const failure = doc.createElement('p');
  failure.className = 'shell__failure';
  failure.setAttribute('role', 'alert');
  failure.hidden = true;
  foot.appendChild(failure);

  const stamp = doc.createElement('p');
  stamp.className = 'shell__stamp';
  stamp.setAttribute('aria-live', 'polite');
  foot.appendChild(stamp);

  /** Where a drawer — the onboarding sequence — is mounted over the view. */
  const drawer = doc.createElement('aside');
  drawer.className = 'shell__drawer';
  drawer.hidden = true;
  main.appendChild(drawer);

  /**
   * Where the assistant panel docks, over the right of the view.
   *
   * **ITS OWN REGION, NOT THE DRAWER.** The drawer is onboarding's and replaces its content when
   * it opens; the assistant is kept open while the reader works, and onboarding on stage with
   * it open is exactly the moment the two must not evict each other.
   */
  const dock = doc.createElement('aside');
  dock.className = 'shell__assistant';
  main.appendChild(dock);

  return {
    view,
    drawer,
    dock,
    navbar,
    sidebar,

    /**
     * Restates where the reader is, in the band.
     *
     * **A VIEW SAYS WHERE IT IS; IT DOES NOT DRAW ITS OWN PATH.** The band answers the
     * question for every tab, so two regions never compete to answer it.
     *
     * @param {object} place the crumbs and the title
     * @returns {void}
     */
    setPlace(place) {
      navbar.setPlace(place);
    },

    /**
     * Lists what this screen borrowed, and under what licence, in the session menu.
     * @param {Array<{what: string, source: string, licence: string}>} credits the sources
     * @returns {void}
     */
    setCredits(credits) {
      navbar.setCredits(credits);
    },

    /**
     * Restates the full source sentence, in the session menu.
     * @param {string} sentence the composed sentence
     * @returns {void}
     */
    setSource(sentence) {
      navbar.setSource(sentence);
    },

    /**
     * Prints, or clears, the reason the data source could not be reached.
     * @param {string|null} text the reason, or null when the source is answering
     * @returns {void}
     */
    setFailure(text) {
      failure.hidden = !text;
      failure.textContent = text ?? '';
    },

    /**
     * Restates the data source, the instant on screen and how the clock is running.
     * @param {string} text the clock line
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
