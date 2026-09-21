/**
 * shell.js — the frame everything else is mounted into.
 *
 * The shell owns five regions and knows nothing about any of them beyond where they go:
 * header, rail, conditions drawer, view, status bar. A view receives its region and a
 * state handle and nothing else — no access to the router, the clock, or its siblings.
 * That constraint is what makes the five views of Build Brief §5.2 independently
 * replaceable in the days before the pitch.
 *
 * **THERE WAS A SIXTH, AND IT WAS A 76px CONDITION STRIP.** It is gone; its counts are a
 * control in the header, which was always a fixed row. See the reasoning where that
 * control is built, below.
 *
 * **THE DRAWER IS A SHELL REGION, NOT SOMETHING THE CONDITIONS CONTROL APPENDS TO
 * ITSELF.** The control repaints whenever what it would paint has changed, which is most
 * ticks; a panel built inside it would be destroyed and rebuilt under the reader's
 * pointer. It is also drawn over the VIEW, and a region that spans two grid rows belongs
 * to whoever owns the grid. So the shell makes it and hands it over.
 *
 * **NO CREST, NO INSTITUTION NAME AS A PRODUCT NAME.** The header carries STYL identity
 * and a factual description of what is on screen. Putting the MOE crest on a prototype
 * that MOE has not seen implies an endorsement that does not exist, and an evaluator who
 * notices it stops trusting everything else on the page.
 *
 * @module ui/shell
 */

import { createRail, isSection } from './rail.js';
import { createAlertBand } from './alertBand.js';

/**
 * @typedef {object} Shell
 * @property {HTMLElement} view    the region a view mounts into
 * @property {object} band         the alert band handle
 * @property {(line: string) => void} setZone restates the scope on screen
 * @property {(id: string) => void} setSection  marks a section active
 * @property {(fields: Record<string, string>) => void} setStatus updates status fields
 * @property {(message: string, detail?: string) => void} showEmpty   nothing selected
 * @property {(message: string, detail?: string) => void} showFailure a view did not mount
 */

/**
 * Builds the application frame.
 *
 * @param {HTMLElement} root the mount point
 * @param {object} options options
 * @param {string} options.zoneLine a factual description of the scope on screen
 * @param {(id: string) => void} options.onSection section chosen
 * @param {(c: object) => void} [options.onCondition] an alert chip activated
 * @param {() => void} [options.onTheme] the header's theme control was pressed
 * @returns {Shell} the shell
 */
export function createShell(root, { zoneLine, onSection, onCondition, onTheme }) {
  root.classList.add('shell');
  root.replaceChildren();

  // --- header ---------------------------------------------------------------
  const header = document.createElement('header');
  header.className = 'shell__header';

  const brand = document.createElement('div');
  brand.className = 'brand';
  const mark = document.createElement('span');
  mark.className = 'brand__mark';
  mark.textContent = 'STYL';
  const product = document.createElement('span');
  product.className = 'brand__product';
  product.textContent = 'Facilities Platform';
  brand.append(mark, product);

  const zone = document.createElement('p');
  zone.className = 'shell__zone';
  zone.textContent = zoneLine;

  /*
   * **THE THEME IS A BUTTON NOW, NOT A KEY YOU HAD TO BE TOLD ABOUT.**
   *
   * Light exists because the pitch room's projector is not ours, and it was reachable only
   * by pressing `T` — a fact stated in tokens.css and in no place a viewer could see. A
   * control whose discoverability depends on having read the source is not a control; it is
   * a hope. The key still works, because a presenter who has learned it should not have it
   * taken away mid-rehearsal, and because it is the faster of the two once you know it.
   *
   * IT IS NOT A SUN/MOON SWITCH, and not because that is a cliché: it cannot be. There are
   * three choices and one of them is "whatever the machine says", which no two-state toggle
   * can express. So it states the choice in words and cycles them.
   */
  const themeButton = document.createElement('button');
  themeButton.type = 'button';
  themeButton.className = 'theme-toggle';

  const themeGlyph = document.createElement('span');
  themeGlyph.className = 'theme-toggle__glyph';
  themeGlyph.setAttribute('aria-hidden', 'true');
  themeGlyph.textContent = '◐';

  const themeText = document.createElement('span');
  themeText.className = 'theme-toggle__label';
  themeText.textContent = '—';

  themeButton.append(themeGlyph, themeText);
  themeButton.addEventListener('click', () => onTheme?.());

  // --- the conditions control -----------------------------------------------
  //
  // **THE COUNTS EARN PERMANENT SPACE. A SAMPLE OF THREE CONDITIONS DID NOT.**
  //
  // This was a full-width strip below the header, `--band-h` — 76px — on every rail,
  // showing three of twenty-four conditions plus these counts and this toggle. Seeing
  // the other twenty-one cost a click, which is exactly what a header control costs, so
  // the strip was spending 76px of every screen to save nothing. On a 720p projector
  // that is the difference between the ranked list ending above or below the fold.
  //
  // The counts stay because they are COMPLETE — no elision, no "and more" — and that is
  // what a reader needs continuously. They sit beside the theme toggle because that is
  // the only other control in this header that does something.
  const conditionsMount = document.createElement('div');
  conditionsMount.className = 'header__conditions';

  header.append(brand, zone, conditionsMount, themeButton);

  // --- rail -----------------------------------------------------------------
  const railRegion = document.createElement('nav');
  railRegion.className = 'shell__rail';

  // --- conditions drawer ----------------------------------------------------
  // An <aside> because that is what it is: material related to the dashboard beside it,
  // not a dialogue that must be dismissed before the dashboard can be used again.
  const drawerRegion = document.createElement('aside');
  drawerRegion.className = 'shell__drawer alert-drawer';
  drawerRegion.id = 'conditions-drawer';
  drawerRegion.setAttribute('aria-label', 'All active conditions');
  drawerRegion.hidden = true;

  // --- view -----------------------------------------------------------------
  const view = document.createElement('main');
  view.className = 'shell__view';
  view.id = 'view';
  // Focusable so the skip link lands somewhere, but not in the tab order itself.
  view.setAttribute('tabindex', '-1');

  // --- status bar -----------------------------------------------------------
  const status = document.createElement('footer');
  status.className = 'shell__status';
  status.setAttribute('role', 'contentinfo');

  /** @type {Map<string, HTMLElement>} */
  const statusFields = new Map();

  /**
   * Adds one status field. Label and value are separate elements so the label can be
   * dimmed without dimming the value.
   *
   * @param {string} key the field key
   * @param {string} label the visible label
   * @param {string} [variant] a modifier class suffix
   * @returns {void}
   */
  function addStatusField(key, label, variant) {
    const wrap = document.createElement('span');
    wrap.className = `status-field${variant ? ` status-field--${variant}` : ''}`;
    if (label) {
      const l = document.createElement('span');
      l.className = 'status-field__label';
      l.textContent = label;
      wrap.append(l);
    }
    const v = document.createElement('span');
    v.className = 'status-field__value';
    v.textContent = '—';
    wrap.append(v);
    status.append(wrap);
    statusFields.set(key, v);
  }

  // **THE STATUS BAR'S DISCLOSURE FIELD WAS REMOVED ON REQUEST.** It was first here, and
  // it was 428px — a third of the bar at 1280, where the bar then scrolled sideways and
  // pushed Conditions and Work orders toward the edge.
  //
  // What makes its removal safe rather than a rule-1 breach is that it was the GLOBAL
  // copy of a claim every rail already makes for itself, unprompted and in the view
  // rather than the chrome: the map's `no basemap, no network request`, the plan's
  // `Synthetic layout`, Housekeeping's `modelled from a service history`, Savings'
  // `Simulated readings, not metered consumption` beside the money, and Dispatch's
  // `not a road route`. Rule 1 asks for the claim on the screen where the number
  // appears, and that is where it is. `qa/disclosure.mjs` now gates those instead.
  addStatusField('clock', 'Demo clock', 'mono');
  addStatusField('interval', 'Reporting', 'mono');
  addStatusField('conditions', 'Conditions', 'mono');
  // A SEPARATE FIELD, BESIDE THE CONDITIONS AND NEVER FOLDED INTO IT. DoD 4: an alarm is
  // a threshold crossing for an engineer, a work order is a task for a supervisor, and
  // the top of every screen states both without ever adding them together.
  addStatusField('workOrders', 'Work orders', 'mono');
  addStatusField('theme', 'Theme', 'theme');

  const skip = document.createElement('a');
  skip.className = 'skip-link';
  skip.href = '#view';
  skip.textContent = 'Skip to content';

  root.append(skip, header, railRegion, view, drawerRegion, status);

  const rail = createRail(railRegion, { onSelect: onSection });
  // The module is still called `alertBand` and still exposes `update`/`setReplaying`, so
  // `main.js` is untouched. Renaming it would touch every importer and every test that
  // names it, in a change whose subject is layout — so the rename is left out
  // deliberately rather than smuggled in here.
  const band = createAlertBand(conditionsMount, {
    onActivate: onCondition,
    drawer: drawerRegion,
  });

  /**
   * Renders a placeholder into the view region.
   *
   * @param {'empty'|'failure'} kind which placeholder
   * @param {string} message the headline
   * @param {string} [detail] a second line
   * @returns {void}
   */
  function placeholder(kind, message, detail) {
    view.replaceChildren();
    view.dataset.state = kind;
    const box = document.createElement('div');
    box.className = `placeholder placeholder--${kind}`;
    const h = document.createElement('p');
    h.className = 'placeholder__message';
    h.textContent = message;
    box.append(h);
    if (detail) {
      const d = document.createElement('p');
      d.className = 'placeholder__detail';
      d.textContent = detail;
      box.append(d);
    }
    view.append(box);
  }

  return {
    view,
    band,

    /**
     * Restates the scope on screen.
     *
     * Needed because the scope can now change mid-session: a campus onboarded on stage is
     * not under the contract, and the header states both counts rather than one wrong one.
     *
     * @param {string} line the scope sentence
     * @returns {void}
     */
    setZone(line) {
      zone.textContent = line;
    },

    /**
     * Marks a section active in the rail and on the view region.
     * @param {string} id the section
     * @returns {void}
     */
    setSection(id) {
      if (!isSection(id)) return;
      rail.setActive(id);
      view.dataset.section = id;
    },

    /**
     * Updates named status fields. Unknown keys are ignored rather than throwing — a
     * status bar is not worth failing a render over.
     * @param {Record<string, string>} fields key to value
     * @returns {void}
     */
    setStatus(fields) {
      for (const [k, v] of Object.entries(fields)) {
        const el = statusFields.get(k);
        if (el) el.textContent = v;
        // THE HEADER CONTROL AND THE STATUS READOUT SAY THE SAME WORD, FROM ONE SOURCE.
        // Two places stating the theme is worth it — the status bar is where a reader
        // already looks for what the session is doing, and the header is where the hand
        // goes — but two places deriving it independently would eventually disagree.
        if (k === 'theme') {
          themeText.textContent = v;
          themeButton.setAttribute('aria-label', `Theme: ${v}. Change theme`);
          themeButton.title = 'Change theme (T)';
        }
      }
    },

    /**
     * Nothing is selected.
     *
     * A DIFFERENT STATE FROM A FAILURE, and it says so. A blank region that could mean
     * either is the defect this pair of methods exists to prevent.
     *
     * @param {string} message headline
     * @param {string} [detail] second line
     * @returns {void}
     */
    showEmpty(message, detail) {
      placeholder('empty', message, detail);
    },

    /**
     * A view threw while mounting.
     *
     * The shell survives and names the section that failed, so a presenter can move to
     * another one rather than reloading in front of the room.
     *
     * @param {string} message headline
     * @param {string} [detail] second line
     * @returns {void}
     */
    showFailure(message, detail) {
      placeholder('failure', message, detail);
    },
  };
}
