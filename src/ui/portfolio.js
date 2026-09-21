/**
 * portfolio.js — the first screen the room sees.
 *
 * **THIS VIEW DERIVES NOTHING.** Every status, every count and the order of the list come
 * from `store.ranked()` and `store.tally()`. A view that sorted or classified on its own
 * would be a second opinion about urgency, and the moment it disagreed with the alert
 * band — which it eventually would — the disagreement would be on screen in front of the
 * buyer. DoD 6 is a claim about one derivation, not about two that usually match.
 *
 * **NO SCHOOL IS NAMED HERE.** Every label arrives through the store from `roster.js`.
 * `qa/no-campus-literals.mjs` fails the build otherwise, which is the mechanical form of
 * the promise that onboarding campus 49 costs no new code.
 *
 * Rows and markers are built once and updated in place. At the demo multiplier a tick
 * arrives every ten seconds, and rebuilding the list would throw a presenter tabbing
 * through it back to the top six times a minute.
 *
 * @module ui/portfolio
 */

import { leadConditionAt } from '../data/thresholds.js';
import { createCampusMap, markerState } from './campusMap.js';
import { createOnboarding } from './onboarding.js';

/**
 * The tally segments, in the order they are read out.
 *
 * STALE LAST AND SEPARATE, because it is not a fourth severity — a campus counted as
 * stale is also counted in whichever severity it holds. The label says "not reporting"
 * rather than "stale" for the same reason.
 *
 * @type {ReadonlyArray<{key: string, label: string}>}
 */
const SEGMENTS = Object.freeze([
  Object.freeze({ key: 'CRITICAL', label: 'critical' }),
  Object.freeze({ key: 'WARNING', label: 'warning' }),
  Object.freeze({ key: 'NORMAL', label: 'within thresholds' }),
  Object.freeze({ key: 'STALE', label: 'not reporting' }),
]);

/**
 * A row's conditions, in the shortest honest form.
 *
 * Not a device count. "48 devices" is a figure about us; "ammonia above the short-term
 * limit" is a figure about them, and only one of those gets a crew out of a van.
 *
 * @param {object} row a ranked row
 * @returns {string} the summary
 */
export function rowSummary(row) {
  if (row.conditions.length === 0) {
    return row.devices > 0 ? 'All sensors reporting, nothing above threshold' : 'Not yet instrumented';
  }
  // THE SAME SELECTION THE CLICK USES, BY CONSTRUCTION RATHER THAN BY COINCIDENCE. This
  // line used to make the choice itself. It agreed with the drill-down on almost every
  // campus and disagreed on exactly the ones that matter — a campus with a dead sensor
  // AND a measured breach — which is a row that names one room and a click that opens
  // another. See `leadConditionAt` for why a breach leads over a silence.
  const worst = leadConditionAt(row.conditions);
  const n = row.conditions.length;

  // **A CAMPUS ROW STATES A COUNT AND A PLACE. IT DOES NOT QUOTE A READING.**
  //
  // This line used to return `${worst.location} — ${worst.summary}`, which is the
  // condition's own sentence verbatim — so the campus Gan Eng Seng School introduced
  // itself in the exact words its worst condition used, and the ranked list became
  // indistinguishable from the conditions drawer sitting next to it. One holds 48
  // campuses; the other holds 21 conditions across 16 of them. Thirty-two of these rows
  // report that everything is fine, which is a fact no conditions list can carry at all.
  //
  // The division of labour is now legible on screen: **this list answers *where do I
  // go*, the conditions list answers *what will I find*.** The reading is one click
  // away in the room panel, and it is still on the chip and in the drawer.
  //
  // The count LEADS the string rather than trailing it. The old marker was a ` · N more`
  // tail, and a tail is the first thing a narrow column or an overlay takes — so the one
  // token distinguishing a campus row from a condition row was also the one token most
  // likely to be clipped away.
  //
  // Exactly one room is named, which is stronger than the property `condition-drill-down`
  // asks for rather than weaker: there is no longer a second location in the string for
  // the destination to disagree with.
  return n === 1
    ? `1 condition · ${worst.location}`
    : `${n} conditions · worst in ${worst.location}`;
}

/**
 * The room a row's activation should open, or null if it names none.
 *
 * Exported so a test can assert the destination equals the room `rowSummary` displays,
 * which is the property the two functions exist to keep.
 *
 * @param {object} row a ranked row
 * @returns {string|null} the room id, or null
 */
export function rowDestination(row) {
  return leadConditionAt(row.conditions)?.roomId ?? null;
}

/**
 * Creates the portfolio.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {object} options.store the application store
 * @param {object} options.bounds the roster's geographic bounds
 * @param {(campusId: string, roomId: string|null) => void} [options.onActivate] when a
 *   campus is opened, with the room its lead condition names or null if it names none
 * @param {ReadonlyArray<{id: string, label: string}>} [options.clusters] selectable clusters
 * @param {(draft: object) => object} [options.onOnboard] adds a campus at runtime
 * @returns {{update: () => void}} the view
 */
export function createPortfolio(mount, {
  store, bounds, onActivate, clusters, onOnboard,
}) {
  let rows = store.ranked();

  mount.replaceChildren();
  const root = document.createElement('div');
  root.className = 'portfolio';

  // --- the header band ------------------------------------------------------
  const head = document.createElement('div');
  head.className = 'portfolio__head';

  // THE SCOPE SENTENCE IS NOT REPEATED HERE. It is already in the header, a centimetre
  // above, and a figure stated twice on one screen is a figure that will eventually be
  // stated two different ways — in the one place an evaluator can check it against their
  // own contract.
  const tally = document.createElement('ul');
  tally.className = 'portfolio__tally';
  tally.setAttribute('aria-label', 'Campuses by state');

  /** @type {Map<string, {item: HTMLElement, count: HTMLElement}>} */
  const segments = new Map();
  for (const segment of SEGMENTS) {
    const item = document.createElement('li');
    item.className = 'portfolio__tally-item';
    item.dataset.severity = segment.key;
    if (segment.key === 'STALE') item.dataset.stale = 'true';

    const count = document.createElement('span');
    count.className = 'portfolio__tally-count mono';

    const label = document.createElement('span');
    label.className = 'portfolio__tally-label';
    label.textContent = segment.label;

    item.append(count, label);
    tally.append(item);
    segments.set(segment.key, { item, count });
  }

  head.append(tally);

  // --- adding a campus, live ------------------------------------------------
  //
  // **ON THE PORTFOLIO RATHER THAN IN THE RAIL.** The rail is the pitch order of Build
  // Brief §5.2 and a sixth entry would break it — but the better reason is that onboarding
  // is something you do TO the estate, and the estate is this screen. The new row appears
  // in the same frame as the button that created it, with no navigation in between.
  let onboarding = null;
  if (onOnboard) {
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'button portfolio__add';
    add.dataset.action = 'open-onboarding';
    add.textContent = 'Add a campus';
    add.title = 'Onboard a campus into the running platform — Definition of Done 2';
    head.append(add);
    add.addEventListener('click', () => onboarding?.open());
  }

  root.append(head);

  // --- map and list ---------------------------------------------------------
  const split = document.createElement('div');
  split.className = 'portfolio__split';

  const mapMount = document.createElement('div');
  mapMount.className = 'portfolio__map';

  const listWrap = document.createElement('div');
  listWrap.className = 'portfolio__list';

  const listHead = document.createElement('p');
  listHead.className = 'portfolio__list-head';
  listHead.textContent = 'Ranked by what needs attention';

  const list = document.createElement('ol');
  list.className = 'portfolio__rows';
  list.setAttribute('aria-label', 'Campuses ranked by what needs attention');

  listWrap.append(listHead, list);
  split.append(mapMount, listWrap);

  // Created after the head so it sits between the tally and the map: the form and the row
  // it produces are on the same screen, a few centimetres apart.
  if (onOnboard) {
    onboarding = createOnboarding(root, {
      clusters: clusters ?? [],
      onSubmit: (draft) => onOnboard(draft),
    });
  }

  root.append(split);
  mount.append(root);

  /** @type {string|null} */
  let highlighted = null;

  /** @type {Map<string, object>} */
  const rowEls = new Map();

  const map = createCampusMap(mapMount, {
    bounds,
    rows,
    onHighlight: (id) => setHighlight(id),
    // THE MARKER AND THE ROW LAND IN THE SAME PLACE, VIA THE SAME FUNCTION. A marker that
    // resolved its own destination would be a third opinion about which room matters, and
    // the two would drift apart the first time either rule was touched.
    onActivate: (id) => activate(id),
  });

  /**
   * Opens a campus at the room its lead condition names.
   *
   * The one place in this view that decides a destination, so the map, the list and
   * anything added later cannot disagree about where a campus opens.
   *
   * @param {string} campusId the campus
   * @returns {void}
   */
  function activate(campusId) {
    const row = rows.find((r) => r.campus.id === campusId);
    // NULL WHEN THE CAMPUS NAMES NO ROOM, NOT A GUESS. A campus within thresholds opens
    // on its plan with nothing selected and the panel says so, which is the same empty
    // state it has always had — an arbitrary room would be a claim we cannot support.
    onActivate?.(campusId, row ? rowDestination(row) : null);
  }

  /**
   * One place decides what is highlighted.
   *
   * Hover on a row, hover on a marker, and keyboard focus on either all arrive here. Two
   * independent highlight states produce the bug where the map shows one campus and the
   * list another, which in a bid meeting reads as the two views not being connected —
   * precisely the claim this screen exists to make.
   *
   * @param {string|null} campusId the campus, or null
   * @returns {void}
   */
  function setHighlight(campusId) {
    if (highlighted === campusId) return;
    highlighted = campusId;
    map.highlight(campusId);
    for (const [id, entry] of rowEls) {
      if (id === campusId) entry.root.dataset.highlight = 'true';
      else delete entry.root.dataset.highlight;
    }
  }

  /**
   * Builds one row, once.
   * @param {object} row a ranked row
   * @returns {object} the row's elements
   */
  function buildRow(row) {
    const item = document.createElement('li');
    item.className = 'portfolio__row';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'portfolio__row-button';

    // THE WORD, ALWAYS. DoD 5 — colour is decoration on top of the word, never instead
    // of it, because a projector and a colour-blind reader both need the text.
    const severity = document.createElement('span');
    severity.className = 'severity__word';

    const name = document.createElement('span');
    name.className = 'portfolio__row-name';

    const cluster = document.createElement('span');
    cluster.className = 'portfolio__row-cluster mono';

    const summary = document.createElement('span');
    summary.className = 'portfolio__row-summary';

    const tag = document.createElement('span');
    tag.className = 'portfolio__row-tag';
    tag.hidden = true;

    button.append(severity, name, cluster, tag, summary);
    item.append(button);

    button.addEventListener('pointerenter', () => setHighlight(row.campus.id));
    button.addEventListener('pointerleave', () => setHighlight(null));
    button.addEventListener('focus', () => setHighlight(row.campus.id));
    button.addEventListener('blur', () => setHighlight(null));
    button.addEventListener('click', () => activate(row.campus.id));

    return {
      root: item, button, severity, name, cluster, summary, tag,
    };
  }

  /**
   * Writes a row's current state into its elements.
   * @param {object} entry the row's elements
   * @param {object} row the ranked row
   * @returns {void}
   */
  function paintRow(entry, row) {
    const state = markerState(row);
    entry.root.dataset.severity = row.status;
    if (row.stale > 0) entry.root.dataset.stale = 'true';
    else delete entry.root.dataset.stale;

    entry.severity.textContent = state;
    entry.name.textContent = row.campus.name;
    // ONBOARDED IN THIS SESSION, SAID AS A WORD. The row is ranked exactly like every
    // other — criterion 6 would be broken by floating it to the top — so the only thing
    // that distinguishes it is this tag and the fact that it was not there a minute ago.
    if (row.campus.onboarded) {
      entry.root.dataset.onboarded = 'true';
      entry.tag.hidden = false;
      entry.tag.textContent = row.campus.lat === null
        ? 'added this session · location not set'
        : 'added this session';
    } else {
      delete entry.root.dataset.onboarded;
      entry.tag.hidden = true;
    }
    entry.cluster.textContent = row.campus.cluster;
    entry.summary.textContent = rowSummary(row);
    entry.button.setAttribute(
      'aria-label',
      `${state}. ${row.campus.name}, cluster ${row.campus.cluster}. ${rowSummary(row)}.`,
    );
  }

  for (const row of rows) {
    const entry = buildRow(row);
    rowEls.set(row.campus.id, entry);
    list.append(entry.root);
    paintRow(entry, row);
  }

  /**
   * Repaints the tally, suppressing zeroes.
   * @returns {void}
   */
  function paintTally() {
    const counts = store.tally();
    for (const segment of SEGMENTS) {
      const entry = segments.get(segment.key);
      if (!entry) continue;
      const n = counts[segment.key] ?? 0;
      // ZERO IS SUPPRESSED, NOT PRINTED. "0 critical" on a mission-control surface reads
      // as a value that has not loaded; absence reads as nothing to report.
      entry.item.hidden = n === 0;
      entry.count.textContent = String(n);
    }
  }

  paintTally();

  return {
    /**
     * Brings one campus's row into view and leaves it focused.
     *
     * **IT DOES NOT MOVE THE ROW.** A campus onboarded onto a healthy estate ranks at the
     * bottom of forty-nine, and scrolling to it is a presentation problem; promoting it
     * would make the ranking describe our demonstration rather than the estate, and
     * criterion 6 is the one an evaluator checks by scrolling.
     *
     * @param {string} campusId the campus
     * @returns {void}
     */
    reveal(campusId) {
      const entry = rowEls.get(campusId);
      if (!entry) return;
      entry.root.scrollIntoView({ block: 'center' });
      entry.button.focus();
      setHighlight(campusId);
    },

    /**
     * Re-reads the store and updates map, list and tally in place.
     * @returns {void}
     */
    update() {
      rows = store.ranked();
      paintTally();
      map.update(rows);

      // The ORDER changes between ticks; the elements do not. Re-appending an existing
      // element moves it, so the list reorders without anything being rebuilt and without
      // a focused row losing its focus ring.
      for (const row of rows) {
        // A CAMPUS THE LIST HAS NEVER SEEN GETS A ROW HERE. Before this, `update` skipped
        // anything it had not built at boot, which is exactly the campus onboarded thirty
        // seconds ago — it would have been ranked, monitored, dispatchable and invisible.
        let entry = rowEls.get(row.campus.id);
        if (!entry) {
          entry = buildRow(row);
          rowEls.set(row.campus.id, entry);
        }
        paintRow(entry, row);
        list.append(entry.root);
      }
    },
  };
}
