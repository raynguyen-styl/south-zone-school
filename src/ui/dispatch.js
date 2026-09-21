/**
 * dispatch.js — the screen the whole pitch is for.
 *
 * **THIS IS THE ANSWER TO "SO WHAT".** Every screen before it shows that the platform
 * knows something. This one shows what the knowing is worth: six stops instead of
 * forty-eight walks, with the arithmetic on screen and the assumption underneath it
 * stated in the same sentence as the number it produced.
 *
 * **THE COUNTERFACTUAL IS THE MOST ATTACKABLE THING IN THIS BUILD, AND IT IS PRESENTED
 * THAT WAY ON PURPOSE.** It rests on one figure — minutes per campus — that we did not
 * measure and cannot. So it is shown as an assumption the buyer is invited to replace,
 * bounded by what it does not claim: it does not remove a contractual inspection round,
 * and it names no money. A saving in dollars would need their crew rates, and a wrong
 * rate on a pre-award screen is worse than no rate at all.
 *
 * **NO DERIVATION HAPPENS HERE.** The routes, the ordering, the distances and the
 * manifest all arrive from `store.dispatchPlan(now)`. A view that ordered its own stops
 * would be a second opinion about urgency, and it would eventually disagree with the
 * portfolio in front of the room. DoD 6.
 *
 * **NO SCHOOL IS NAMED IN THIS FILE.** Labels arrive through the store from `roster.js`,
 * and `qa/no-campus-literals.mjs` fails the build otherwise.
 *
 * @module ui/dispatch
 */

import {
  DISPATCH_PROVENANCE, priorityLabel, ROUTE_BASIS, ROUTE_BASIS_BRIEF,
  WALK_ASSUMPTION_BRIEF, WALK_ASSUMPTION_NOTE,
} from '../data/dispatch.js';
import { PLANNED_PROVENANCE } from '../data/plannedWork.js';
import { leadConditionAt } from '../data/thresholds.js';
import { distancePhrase } from '../data/geo.js';
import { createCampusMap } from './campusMap.js';
import { createFootnotes } from './footnote.js';
import { duePhrase } from './workOrderPanel.js';

/**
 * Hours, for a reader rather than for a spreadsheet.
 *
 * Whole hours where it is whole, one decimal otherwise. "20 hours" is a morning a
 * supervisor can picture; "20.0" reads as a measurement we did not take.
 *
 * @param {number} hours the hours
 * @returns {string} the phrase
 */
export function hoursPhrase(hours) {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} h` : `${rounded.toFixed(1)} h`;
}

/**
 * What a job says about where it came from.
 *
 * **THE HALF OF DoD 4 THAT IS EASIEST TO MISS.** Most of this board was never an alarm.
 * A planned round says so, and an alarm-driven job says what it was raised against and
 * that closing it will not clear that alarm.
 *
 * @param {object} job the work order
 * @returns {string} the sentence
 */
export function originPhrase(job) {
  if (job.planned) {
    return 'Planned maintenance — no alarm behind it.';
  }
  if (job.raisedFrom) {
    // SHORTENED, NEVER FOLDED. DoD 4 is the thing a technical evaluator in the room checks
    // first — an alarm is a threshold crossing owned by the rule engine, a work order is an
    // assignable task owned by dispatch — and a reader who has to open a control to learn
    // that closing one does not clear the other has been told nothing.
    return 'From an alarm — closing this does not clear it.';
  }
  return 'Raised by an operator.';
}

/**
 * Creates the dispatch board.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {object} options.store the application store
 * @param {object} options.bounds the roster's geographic bounds
 * @param {() => Date} options.now the demo clock
 * @param {(campusId: string, roomId: string) => void} [options.onOpenRoom] a job's room
 * @returns {{update: () => void}} the view
 */
export function createDispatch(mount, {
  store, bounds, now, onOpenRoom,
}) {
  /**
   * WHICH TRADE IS ON SCREEN LIVES HERE AND SURVIVES THE TICK.
   *
   * A tick arrives every ten seconds at the demo multiplier. A board that reset to the
   * first trade each time would move under a presenter mid-sentence, which is the same
   * class of defect as a list that rebuilds and drops a focus ring.
   *
   * @type {string|null}
   */
  let selected = null;

  /** @type {string|null} the campus the map and the route panel are both pointing at */
  let highlighted = null;

  /** @type {Map<string, HTMLElement>} the rendered stop for each campus on this route */
  const stopEls = new Map();

  /**
   * The plan the screen is currently showing.
   *
   * Held so that a click on the map can be answered from the same plan the route panel
   * is drawn from. Recomputing it here would be a second `dispatchPlan(now())` at a
   * slightly later instant, which is how a marker and the panel beside it come to
   * disagree about which job is first.
   *
   * @type {object|null}
   */
  let current = null;

  mount.replaceChildren();
  const root = document.createElement('div');
  root.className = 'dispatch';

  // --- the argument ---------------------------------------------------------
  const head = document.createElement('section');
  head.className = 'dispatch__head';
  head.setAttribute('aria-label', 'This morning, compared with walking every campus');

  const figures = document.createElement('ul');
  figures.className = 'dispatch__figures';

  /** @type {Map<string, {value: HTMLElement, label: HTMLElement}>} */
  const figureEls = new Map();

  /**
   * One figure in the counterfactual band.
   * @param {string} key the figure
   * @returns {void}
   */
  function addFigure(key) {
    const item = document.createElement('li');
    item.className = 'dispatch__figure';
    item.dataset.figure = key;

    const value = document.createElement('span');
    value.className = 'dispatch__figure-value mono';

    const label = document.createElement('span');
    label.className = 'dispatch__figure-label';

    item.append(value, label);
    figures.append(item);
    figureEls.set(key, { value, label });
  }

  addFigure('stops');
  addFigure('avoided');
  addFigure('hours');

  // ONE LINE UNDER THE FIGURES, AND THE PARAGRAPH BELOW. Four lines of assumption sat
  // directly beneath an hours-avoided figure, which is the right place for a claim and the
  // wrong place for a paragraph. What stays carries the assumption, its size and the
  // promise about the contractor's own inspection round; the reasoning joins the ordering
  // basis and the schedule provenance in one control at the foot. Both are from the data.
  const assumption = document.createElement('p');
  assumption.className = 'dispatch__assumption';
  assumption.textContent = WALK_ASSUMPTION_BRIEF;

  head.append(figures, assumption);
  root.append(head);

  // --- the trades -----------------------------------------------------------
  const tabs = document.createElement('div');
  tabs.className = 'dispatch__trades';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Routes by trade');
  root.append(tabs);

  // --- map and route --------------------------------------------------------
  const split = document.createElement('div');
  split.className = 'dispatch__split';

  const mapMount = document.createElement('div');
  mapMount.className = 'dispatch__map';

  const routeWrap = document.createElement('div');
  routeWrap.className = 'dispatch__route-panel';

  split.append(mapMount, routeWrap);
  root.append(split);

  createFootnotes(root, {
    label: 'Assumptions and provenance',
    notes: [WALK_ASSUMPTION_NOTE, ROUTE_BASIS, DISPATCH_PROVENANCE, PLANNED_PROVENANCE],
  });

  mount.append(root);

  const map = createCampusMap(mapMount, {
    bounds,
    rows: store.ranked(),
    onHighlight: (campusId) => setHighlight(campusId),
    onActivate: (campusId) => activate(campusId),
  });

  /**
   * One place decides what is highlighted, on this rail as on the portfolio.
   *
   * **THIS SCREEN PASSED NO HIGHLIGHT CALLBACK AT ALL, SO HOVERING ITS MAP DID NOTHING
   * ANYWHERE.** The portfolio has linked its map and its list since it was built; the
   * dispatch map was given a click handler and nothing else, which on the one screen
   * showing a route made a numbered badge unmatchable to the numbered row beside it
   * without counting. Two pairs of campuses in the roster share an address, so pointing
   * at a stop on the map is exactly where a presenter needs the list to answer.
   *
   * @param {string|null} campusId the campus, or null
   * @returns {void}
   */
  function setHighlight(campusId) {
    if (highlighted === campusId) return;
    highlighted = campusId;
    map.highlight(campusId);
    for (const [id, li] of stopEls) {
      if (id === campusId) li.dataset.highlight = 'true';
      else delete li.dataset.highlight;
    }
  }

  /**
   * Opens a campus from this screen, at the room this screen is about.
   *
   * **A ROUTE IS AN ORDERING OF WORK, NOT OF SEVERITY, AND THE TWO ARE ALLOWED TO
   * DIFFER.** On the portfolio a campus opens at the room its worst condition names,
   * because the question there is what is wrong. Here the marker is a stop with jobs on
   * it, and the question a supervisor is asking is what the crew does when it arrives —
   * so the destination is the first job as the route panel lists it, which is the line
   * the presenter's finger is already on.
   *
   * A campus that is not a stop on the selected route has no work of this trade. It falls
   * back to the portfolio's answer rather than to nothing, because the marker is still a
   * campus and the presenter still clicked it.
   *
   * @param {string} campusId the campus
   * @returns {void}
   */
  function activate(campusId) {
    const route = current?.routes.find((r) => r.trade === selected);
    const stop = route?.stops.find((s) => s.campus.id === campusId);
    const job = stop?.jobs[0];
    if (job?.roomId) {
      onOpenRoom?.(campusId, job.roomId);
      return;
    }
    const row = store.ranked().find((r) => r.campus.id === campusId);
    onOpenRoom?.(campusId, row ? leadConditionAt(row.conditions)?.roomId ?? null : null);
  }

  /**
   * Builds the trade tabs from the plan.
   * @param {object} plan the dispatch plan
   * @returns {void}
   */
  function paintTabs(plan) {
    tabs.replaceChildren();
    for (const route of plan.routes) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dispatch__trade';
      b.dataset.trade = route.trade;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(route.trade === selected));
      if (route.trade === selected) b.dataset.selected = 'true';

      const label = document.createElement('span');
      label.className = 'dispatch__trade-label';
      label.textContent = route.label;

      const count = document.createElement('span');
      count.className = 'dispatch__trade-count mono';
      count.textContent = `${route.stops.length} stop${route.stops.length === 1 ? '' : 's'}`;

      b.append(label, count);

      if (route.overdue > 0) {
        const late = document.createElement('span');
        late.className = 'dispatch__trade-overdue';
        // THE WORD, NOT ONLY THE TINT. DoD 5.
        late.textContent = `${route.overdue} overdue`;
        b.append(late);
      }

      b.setAttribute(
        'aria-label',
        `${route.label} route. ${route.jobs} jobs at ${route.stops.length} campuses.`,
      );
      b.addEventListener('click', () => {
        selected = route.trade;
        paint();
      });
      tabs.append(b);
    }
  }

  /**
   * Builds one job row inside a stop.
   * @param {object} job the work order
   * @param {number} at the demo instant
   * @returns {HTMLElement} the row
   */
  function jobRow(job, at) {
    const item = document.createElement('li');
    item.className = 'dispatch-job';
    item.dataset.status = job.status;
    if (job.planned) item.dataset.planned = 'true';
    if (job.dueAt < at) item.dataset.overdue = 'true';

    const head2 = document.createElement('div');
    head2.className = 'dispatch-job__head';

    const id = document.createElement('span');
    id.className = 'dispatch-job__id mono';
    id.textContent = job.id.toUpperCase();

    const due = document.createElement('span');
    due.className = 'dispatch-job__due mono';
    due.textContent = job.dueAt < at
      ? `Overdue — was due ${duePhrase(job.dueAt, at)}`
      : `${priorityLabel(job.priority)} · due ${duePhrase(job.dueAt, at)}`;

    head2.append(id, due);

    const summary = document.createElement('p');
    summary.className = 'dispatch-job__summary';
    summary.textContent = job.summary;

    const origin = document.createElement('p');
    origin.className = 'dispatch-job__origin';
    origin.textContent = originPhrase(job);

    item.append(head2, summary, origin);

    if (onOpenRoom) {
      // THE BOARD IS NOT A DEAD END. A supervisor challenged on a job has to be able to
      // get to the reading behind it in one action, which is the same spine the alert
      // band uses: something is wrong somewhere becomes this room, in this block.
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'btn btn--quiet dispatch-job__open';
      open.dataset.action = 'open-room';
      open.textContent = 'Open the room';
      open.setAttribute('aria-label', `Open the room for work order ${job.id}`);
      open.addEventListener('click', () => onOpenRoom(job.campusId, job.roomId));
      item.append(open);
    }

    return item;
  }

  /**
   * Renders the selected route.
   * @param {object} route the route
   * @param {number} at the demo instant
   * @returns {void}
   */
  function paintRoute(route, at) {
    routeWrap.replaceChildren();
    // The panel is rebuilt, so the map of rendered stops has to be too — a stale entry
    // would point the highlight at an element no longer on screen.
    stopEls.clear();

    const title = document.createElement('p');
    title.className = 'dispatch__route-head';
    title.textContent = `${route.label} — ${route.crew}`;
    routeWrap.append(title);

    const meta = document.createElement('p');
    meta.className = 'dispatch__route-meta mono';
    meta.textContent = `${route.jobs} job${route.jobs === 1 ? '' : 's'} · `
      + `${route.stops.length} stop${route.stops.length === 1 ? '' : 's'} · `
      + `${distancePhrase(route.totalMetres)} between stops`;
    routeWrap.append(meta);

    // WHAT THE ORDER IS AND IS NOT, ON SIGHT. A contractor who dispatches vans in
    // Singapore every day must not read a list of stops as a drive time we cannot produce,
    // and a misreading prevented only on request is a misreading. One line here; why it is
    // so, in the control at the foot.
    const basis = document.createElement('p');
    basis.className = 'dispatch__basis';
    basis.textContent = ROUTE_BASIS_BRIEF;
    routeWrap.append(basis);

    const stops = document.createElement('ol');
    stops.className = 'dispatch__stops';
    stops.setAttribute('aria-label', `${route.label} route, in visiting order`);

    for (const stop of route.stops) {
      const li = document.createElement('li');
      li.className = 'dispatch-stop';
      li.dataset.severity = stop.status;

      const stopHead = document.createElement('div');
      stopHead.className = 'dispatch-stop__head';

      const seq = document.createElement('span');
      seq.className = 'dispatch-stop__seq mono';
      seq.textContent = String(stop.sequence);

      const name = document.createElement('span');
      name.className = 'dispatch-stop__name';
      name.textContent = stop.campus.name;

      const state = document.createElement('span');
      // THE SEVERITY AS A WORD, beside the campus rather than only as a tint on it.
      state.className = 'dispatch-stop__state';
      state.textContent = stop.status;

      stopHead.append(seq, name, state);

      const where = document.createElement('p');
      where.className = 'dispatch-stop__where';
      where.textContent = stop.sequence === 1
        ? `Cluster ${stop.campus.cluster} · first stop, highest ranked`
        : `Cluster ${stop.campus.cluster} · ${distancePhrase(stop.legMetres)} from stop `
          + `${stop.sequence - 1}`;

      const jobs = document.createElement('ul');
      jobs.className = 'dispatch-stop__jobs';
      for (const job of stop.jobs) jobs.append(jobRow(job, at));

      li.append(stopHead, where, jobs);

      // THE REVERSE DIRECTION, so a finger on the list finds the pin on the map. Focus as
      // well as hover: the stop is reachable from the keyboard and a keyboard user is
      // owed the same answer.
      //
      // **IT IS A TAB STOP, SO IT HAS TO DO SOMETHING WHEN YOU PRESS ENTER.** Making a
      // block of static text focusable for the sake of a highlight would add six stops to
      // the tab order that lead nowhere. Enter and Space open the stop's first job's room,
      // which is what its marker on the map already does — so the keyboard path into the
      // drill-down is the same path, from either half of the screen.
      li.tabIndex = 0;
      li.setAttribute('aria-label', `${stop.campus.name}, stop ${stop.sequence}. `
        + `${stop.status}. ${stop.jobs.length} job${stop.jobs.length === 1 ? '' : 's'}.`);
      li.addEventListener('pointerenter', () => setHighlight(stop.campus.id));
      li.addEventListener('pointerleave', () => setHighlight(null));
      li.addEventListener('focus', () => setHighlight(stop.campus.id));
      li.addEventListener('blur', () => setHighlight(null));
      li.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        activate(stop.campus.id);
      });

      stopEls.set(stop.campus.id, li);
      stops.append(li);
    }
    routeWrap.append(stops);

    const manifestHead = document.createElement('p');
    manifestHead.className = 'dispatch__manifest-head';
    manifestHead.textContent = 'Load before leaving';
    routeWrap.append(manifestHead);

    if (route.manifest.length === 0) {
      // ZERO IS SUPPRESSED, NOT PRINTED.
      const none = document.createElement('p');
      none.className = 'dispatch__empty';
      none.textContent = 'No parts required for this route.';
      routeWrap.append(none);
    } else {
      const manifest = document.createElement('ul');
      manifest.className = 'dispatch__manifest';
      for (const line of route.manifest) {
        const li = document.createElement('li');
        li.className = 'dispatch__manifest-line';

        const qty = document.createElement('span');
        qty.className = 'dispatch__manifest-qty mono';
        qty.textContent = `${line.quantity} ×`;

        const label = document.createElement('span');
        label.className = 'dispatch__manifest-label';
        label.textContent = line.label;

        const sku = document.createElement('span');
        sku.className = 'dispatch__manifest-sku mono';
        sku.textContent = line.sku;

        li.append(qty, label, sku);
        manifest.append(li);
      }
      routeWrap.append(manifest);
    }
  }

  /**
   * Says there is nothing to dispatch, in words.
   * @returns {void}
   */
  function paintEmpty() {
    routeWrap.replaceChildren();
    const empty = document.createElement('p');
    empty.className = 'dispatch__empty';
    empty.textContent = 'No outstanding work across the estate this morning. '
      + 'Nothing here dispatches itself — a condition has to be raised into a job by a '
      + 'person first.';
    routeWrap.append(empty);
    map.showRoute([]);
  }

  /**
   * Redraws the whole board from the store.
   * @returns {void}
   */
  function paint() {
    const at = now().getTime();
    const plan = store.dispatchPlan(now());
    current = plan;
    map.update(store.ranked());

    // The counterfactual, whether or not there is a route to draw. Zero stops is a real
    // answer to the question this band asks, and it is the best one.
    const f = figureEls;
    // ZERO IS SUPPRESSED, NOT PRINTED — even here, where zero is the best possible
    // answer. A board reading "0 campuses need a visit" is a figure; "None" is a
    // statement, and this is the one screen where the difference is the whole argument.
    f.get('stops').value.textContent = plan.saving.stops === 0
      ? 'None' : String(plan.saving.stops);
    f.get('stops').label.textContent = plan.saving.stops === 1
      ? 'campus needs a visit' : 'campuses need a visit';
    f.get('avoided').value.textContent = String(plan.saving.searchesAvoided);
    f.get('avoided').label.textContent = 'walked without a reason to';
    f.get('hours').value.textContent = hoursPhrase(
      plan.saving.walkHours - plan.saving.visitHours,
    );
    f.get('hours').label.textContent = `saved against ${hoursPhrase(plan.saving.walkHours)} `
      + `walking all ${plan.saving.campusesUnderContract}`;

    // The selection survives a tick, but not a route disappearing underneath it — a job
    // closed from another screen can empty a trade.
    if (selected && !plan.routes.some((r) => r.trade === selected)) selected = null;
    if (!selected && plan.routes.length > 0) selected = plan.routes[0].trade;

    paintTabs(plan);

    const route = plan.routes.find((r) => r.trade === selected);
    if (!route) {
      paintEmpty();
      return;
    }
    paintRoute(route, at);
    map.showRoute(route.stops.map((s) => s.campus.id));
  }

  paint();

  return {
    /**
     * Redraws on the tick.
     * @returns {void}
     */
    update() {
      paint();
    },
  };
}
