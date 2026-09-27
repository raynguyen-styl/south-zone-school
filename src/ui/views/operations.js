/**
 * operations.js — what needs attention, who does it, and when it was planned.
 *
 * **THREE PANELS, ONE DECISION.** A supervisor deciding what happens this morning needs the
 * ranking, the people and the calendar at once: a job that has to go to a plumber who covers
 * this cluster and is on shift before it is due, on a week that already has two quarterly
 * inspections in it. Splitting those across tabs makes the reader hold the decision in their
 * head; putting them together is the argument the product is making.
 *
 * **AN ALARM IS ACKNOWLEDGED. A WORK ORDER IS ASSIGNED. THE TWO ARE NEVER THE SAME CONTROL.**
 * The natural thing to build is an assign button on an alarm, which would make acknowledging
 * a threshold crossing look like doing the work. Working-agreement rule 4, at the surface
 * that most invites breaking it — and auto-assign is now the sharpest edge of it, because a
 * control that fills a whole board in one press is exactly where an alarm would get swept
 * along.
 *
 * **THE RANKING IS READ, NOT RECOMPUTED.** It comes off the store, which took it from the
 * platform's roll-up. Definition of Done criterion 6 is that this order matches a physical
 * walk; the only way it can is if there is exactly one ordering in the product.
 *
 * **A TRADE IS A COLOUR AND A WORD, NEVER ONLY A COLOUR.** Following one trade across the
 * roster, the board, the issues and the calendar is the scan this screen exists to make
 * fast, and colour is what makes a scan possible without reading. The word sits beside it
 * everywhere, for the two reasons severity carries its word: a projector flattens tint, and
 * a reader may not see colour at all.
 *
 * @module ui/views/operations
 */

import {
  CARETAKERS, caretakerById, shiftById, WEEKDAYS,
} from '../../data/caretakers.js';
import { campusById } from '../../data/roster.js';
import { monogram } from '../../data/crests.js';
import {
  PRIORITIES, priorityLabel, tradeLabel,
} from '../../data/dispatch.js';
import { ALARM_STATUS } from '../../platform/ledgers/alarms.js';
import { isOpen, isOverdue, WORK_ORDER_STATUS } from '../../platform/ledgers/workOrders.js';
import { proposeAssignments } from '../../platform/ledgers/proposal.js';
import { manifestOf, routesFor } from '../../platform/ledgers/routes.js';
import { STATUS_WORDS } from '../../platform/rollup.js';

/** The panels inside this working area. Declared once, like everything else. */
const PANELS = Object.freeze([
  Object.freeze({ id: 'attention', label: 'Attention', hint: 'Every school ranked, with the open work' }),
  Object.freeze({ id: 'caretakers', label: 'Caretakers', hint: 'Who is on, what they hold' }),
  Object.freeze({ id: 'calendar', label: 'Calendar', hint: 'The planned year' }),
]);

/** How many months the calendar can be paged across, either side of today. */
const MONTH_RANGE = 6;

/**
 * Mounts the operations area.
 *
 * @param {HTMLElement} host where it goes
 * @param {object} options options
 * @returns {object} the view
 */
export function mountOperations(host, {
  doc, store, selection, select, nowMs, send,
}) {
  host.replaceChildren();
  host.classList.add('ops');

  /**
   * The proposal on screen, if one has been asked for.
   *
   * **NOTHING IS WRITTEN UNTIL IT IS ACCEPTED.** This is held here, in the view, precisely
   * because it is not yet a fact about the work: a proposal that lived in the ledger would
   * already be an assignment nobody made.
   *
   * @type {Array<object>|null}
   */
  let proposal = null;
  /** Per-job overrides the operator has made inside the proposal, before accepting it. */
  const overrides = new Map();
  /** Which month the calendar is showing, as an offset from the month containing now. */
  let monthOffset = 0;
  /**
   * The stops on a round the reader has opened, as `${trade}:${campusId}`.
   *
   * **HELD HERE BECAUSE THE PANEL IS REBUILT ON EVERY REPORT.** A stop the reader opened
   * would otherwise close again a few seconds later, under their cursor.
   *
   * @type {Set<string>}
   */
  const openStops = new Set();
  /**
   * The job last followed from a round to the work board, marked there until the reader
   * does something else. Held for the same reason: the row it marks is rebuilt on each report.
   *
   * @type {string|null}
   */
  let followedJob = null;
  // ANY OTHER ACT ON THE PANEL ENDS THE MARK. Following a job from a round is the only thing
  // that sets it, so its own control is the one press that does not clear it.
  host.addEventListener('pointerdown', (event) => {
    if (followedJob === null || event.target?.closest?.('.stopJob__actions')) return;
    followedJob = null;
    for (const el of body.querySelectorAll('.jobList__item[data-followed]')) delete el.dataset.followed;
  });

  const tabs = doc.createElement('div');
  tabs.className = 'ops__panels';
  tabs.setAttribute('role', 'tablist');
  host.appendChild(tabs);

  const body = doc.createElement('div');
  body.className = 'ops__body';
  host.appendChild(body);

  /** @returns {string} which panel is open */
  const panelId = () => (PANELS.some((p) => p.id === selection().panel)
    ? selection().panel
    : PANELS[0].id);

  for (const panel of PANELS) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'ops__panelTab';
    button.setAttribute('role', 'tab');
    button.dataset.panel = panel.id;
    button.textContent = panel.label;
    // The hint is a tooltip and an accessible name, not a second line of standing text.
    button.title = panel.hint;
    button.setAttribute('aria-label', `${panel.label}. ${panel.hint}`);
    button.addEventListener('click', () => select({ panel: panel.id }));
    tabs.appendChild(button);
  }

  /** Repaints the area. */
  function render() {
    const active = panelId();
    for (const button of tabs.querySelectorAll('.ops__panelTab')) {
      const on = button.dataset.panel === active;
      button.dataset.active = String(on);
      button.setAttribute('aria-selected', String(on));
    }
    // Whether focus was on the followed row before the rebuild removes it from the document.
    const hadFocus = followedJob !== null && body.contains(doc.activeElement)
      && doc.activeElement?.dataset?.jobId === followedJob;
    body.replaceChildren();
    if (active === 'attention') renderAttention();
    else if (active === 'caretakers') renderCaretakers();
    else renderCalendar();
    if (hadFocus) boardRow(followedJob)?.focus({ preventScroll: true });
  }

  // --- attention ---------------------------------------------------------------

  /** The ranking, the issues, the rounds and the work board. */
  function renderAttention() {
    const now = nowMs();
    const ranked = store.ranked();
    const alarms = store.liveAlarms();
    const jobs = store.workOrders();

    body.appendChild(sectionHeading(
      doc,
      'Across the South Zone cluster',
      ranked.length === 0
        ? 'No school has reported yet.'
        : 'Ranked by the platform’s roll-up, read rather than recomputed.',
    ));

    const table = doc.createElement('table');
    table.className = 'rankTable';
    table.appendChild(row(doc, 'th', [
      'School', 'Cluster', 'State', 'Critical', 'Not reporting', 'Warning', 'Open work', '',
    ]));
    for (const r of ranked) {
      const campus = campusById(r.campusId);
      const open = jobs.filter((w) => w.campusId === r.campusId && isOpen(w)).length;
      const tr = row(doc, 'td', [
        campus.name,
        campus.cluster,
        STATUS_WORDS[r.status],
        r.critical || '—',
        r.stale || '—',
        r.warning || '—',
        open || '—',
      ]);
      tr.dataset.status = r.status;
      const action = doc.createElement('td');
      const open3d = doc.createElement('button');
      open3d.type = 'button';
      open3d.className = 'linkButton';
      open3d.textContent = 'Open on the dashboard';
      open3d.addEventListener('click', () => select({
        tab: 'dashboard', school: r.campusId, block: null, room: null, device: null,
      }));
      action.appendChild(open3d);
      tr.appendChild(action);
      table.appendChild(tr);
    }
    body.appendChild(table);

    body.appendChild(issuesSection(doc, { alarms, send, select }));
    body.appendChild(roundsSection(doc, {
      jobs, now, openStops, select, showOnBoard,
    }));

    // --- work orders --------------------------------------------------------------
    const open = jobs.filter(isOpen).sort((a, b) => a.dueAt - b.dueAt);
    body.appendChild(sectionHeading(
      doc,
      'Work board',
      open.length === 0
        ? 'Nothing open, and nothing due on the calendar.'
        : 'Separate ledger from the alarms — closing one of these does not clear one.',
    ));

    if (open.length > 0) {
      body.appendChild(autoAssign(open, now));
      const list = doc.createElement('ul');
      list.className = 'jobList';
      for (const job of open) {
        list.appendChild(jobRow(doc, {
          job, now, send, select, followed: job.id === followedJob,
        }));
      }
      body.appendChild(list);
    }
  }

  /**
   * Brings one job's row on the work board into view, with focus on it.
   *
   * The board is where a job is assigned, started and closed, so a job read on a round is
   * followed there rather than given a second set of controls.
   *
   * @param {string} jobId the work order
   * @returns {void}
   */
  function showOnBoard(jobId) {
    followedJob = jobId;
    const target = boardRow(jobId);
    if (!target) return;
    for (const el of body.querySelectorAll('.jobList__item[data-followed]')) delete el.dataset.followed;
    target.dataset.followed = 'true';
    target.scrollIntoView({ block: 'center' });
    target.focus({ preventScroll: true });
  }

  /**
   * One job's row on the work board, if it is drawn.
   * @param {string} jobId the work order
   * @returns {HTMLElement|undefined} the row
   */
  function boardRow(jobId) {
    return [...body.querySelectorAll('.jobList__item')].find((el) => el.dataset.jobId === jobId);
  }

  /**
   * The auto-assign control, and whatever it has proposed.
   *
   * **IT PROPOSES; A PERSON COMMITS.** A control that assigns thirty jobs the instant it is
   * pressed has made thirty decisions nobody saw, and the first question in the room will be
   * what rule it used. Showing the proposal shows the rule working, and accepting it is one
   * further click that belongs to the operator.
   *
   * @param {Array<object>} open the open jobs
   * @param {number} now the instant
   * @returns {HTMLElement} the block
   */
  function autoAssign(open, now) {
    const box = doc.createElement('div');
    box.className = 'assign';

    const unassigned = open.filter((w) => !w.assignee).length;
    const controls = doc.createElement('div');
    controls.className = 'assign__controls';

    const propose = doc.createElement('button');
    propose.type = 'button';
    propose.className = 'linkButton';
    propose.textContent = unassigned === 0
      ? 'Everything open is assigned'
      : `Propose an assignee for ${unassigned} unassigned`;
    propose.disabled = unassigned === 0;
    propose.addEventListener('click', () => {
      overrides.clear();
      proposal = proposeAssignments({
        workOrders: store.workOrders(),
        clusterOf: (campusId) => campusById(campusId).cluster,
        isOpen,
        isOverdue,
        now,
      });
      render();
    });
    controls.appendChild(propose);
    box.appendChild(controls);

    if (!proposal) {
      box.appendChild(note(
        doc,
        'assign__note',
        'Eligible caretakers only — right trade, covers the cluster, on shift before it is '
        + 'due — and among those, whoever has the most capacity left. Nothing is written '
        + 'until you accept it.',
      ));
      return box;
    }

    const named = proposal.filter((p) => p.caretakerId);
    const stuck = proposal.filter((p) => !p.caretakerId);

    box.appendChild(sectionHeading(
      doc,
      'Proposed',
      `${named.length} of ${proposal.length} could be assigned. Nothing has been written `
      + 'yet.',
    ));

    const list = doc.createElement('ul');
    list.className = 'assign__list';
    for (const p of proposal) {
      const job = store.workOrder(p.workOrderId);
      if (!job) continue;
      const item = doc.createElement('li');
      item.className = 'assign__item';
      item.dataset.assignable = String(Boolean(p.caretakerId));

      item.appendChild(span(doc, 'assign__what', job.summary || 'Work order'));
      item.appendChild(span(
        doc,
        'assign__where',
        `${campusById(job.campusId).name} · ${job.roomId}`,
      ));
      item.appendChild(tradeChip(doc, job.trade));

      if (p.caretakerId) {
        // **ANY SINGLE JOB CAN BE OVERRIDDEN INSIDE THE PROPOSAL.** A rule that cannot be
        // disagreed with in front of the room is a rule the room will not believe.
        const picker = assignPicker(doc, job, overrides.get(job.id) ?? p.caretakerId);
        picker.addEventListener('change', () => overrides.set(job.id, picker.value));
        item.appendChild(picker);
      }
      item.appendChild(span(doc, 'assign__reason', p.reason));
      list.appendChild(item);
    }
    box.appendChild(list);

    if (stuck.length > 0) {
      // **THE GAP IN THE ROSTER IS THE FINDING.** An auto-assign that always succeeds has
      // either assigned somebody unqualified or hidden this.
      box.appendChild(note(
        doc,
        'assign__gap',
        `${stuck.length} could not be assigned to anybody on the roster, and are left open `
        + 'with the reason beside them rather than given to the wrong person.',
      ));
    }

    const actions = doc.createElement('div');
    actions.className = 'assign__controls';

    const accept = doc.createElement('button');
    accept.type = 'button';
    accept.className = 'linkButton';
    accept.textContent = `Accept ${named.length}`;
    accept.disabled = named.length === 0;
    accept.addEventListener('click', async () => {
      for (const p of named) {
        await send('assignWorkOrder', {
          id: p.workOrderId,
          caretakerId: overrides.get(p.workOrderId) ?? p.caretakerId,
        });
      }
      proposal = null;
      overrides.clear();
      render();
    });

    const dismiss = doc.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'linkButton';
    dismiss.textContent = 'Dismiss';
    dismiss.addEventListener('click', () => {
      proposal = null;
      overrides.clear();
      render();
    });

    actions.append(accept, dismiss);
    box.appendChild(actions);
    return box;
  }

  // --- caretakers ----------------------------------------------------------------

  /** Who is on, and what they are holding. */
  function renderCaretakers() {
    body.appendChild(sectionHeading(doc, 'Caretakers', `${CARETAKERS.length} on the roster`));
    body.appendChild(caretakerSection(doc, { store, now: nowMs() }));

    const disclaimer = doc.createElement('p');
    disclaimer.className = 'ops__note';
    // NO SCORE, NO RANKING BY PERFORMANCE, AND THE SCREEN SAYS SO. Counting open jobs is
    // operations; scoring people is a claim about their performance derived from simulated
    // data and shown to their employer. Ordering by who can take the next job is a fact
    // about the board, not a claim about the person.
    disclaimer.textContent = 'Open and overdue counts against a rostered capacity. This '
      + 'board does not rate, rank by performance or score anybody.';
    body.appendChild(disclaimer);
  }

  // --- calendar --------------------------------------------------------------------

  /** The planned year, as a calendar, with who is free and what is wrong beside it. */
  function renderCalendar() {
    const now = nowMs();
    const schools = store.schools();

    body.appendChild(sectionHeading(
      doc,
      'Maintenance calendar',
      'A visit becomes a work order when it falls due, and not before.',
    ));

    if (schools.length === 0) {
      body.appendChild(emptyNote(doc, 'No school is onboarded, so nothing is scheduled.'));
      return;
    }

    const visits = [];
    for (const campusId of schools) {
      const registry = store.registryOf(campusId);
      for (const v of registry.visits ?? []) visits.push(v);
    }
    // Which visits have already become jobs, so the calendar can say so and can stop
    // offering to move them.
    const raisedVisits = new Set(
      store.workOrders().map((w) => w.visitId).filter(Boolean),
    );

    if (visits.length === 0) {
      // THE CALENDAR IS NOT PADDED TO LOOK BUSY. A reader checks a calendar by scanning for
      // density rather than by reading entries, so a populated-to-look-alive calendar is
      // the most convincing kind of fiction.
      body.appendChild(emptyNote(
        doc,
        'The schedule is served with the school’s structure. In this data source it has not '
        + 'arrived yet; nothing is shown rather than something being invented.',
      ));
    } else {
      body.appendChild(monthGrid(doc, {
        visits, now, monthOffset, raisedVisits, send, onMonth: (n) => { monthOffset = n; render(); },
      }));
    }

    // **THE TWO THINGS A SUPERVISOR LOOKS AT BESIDE A CALENDAR**: who is free to take the
    // work, and what is wrong right now. A calendar on its own answers when; these answer
    // who and what, and the decision needs all three.
    body.appendChild(sectionHeading(
      doc,
      'Who is free',
      'Most remaining capacity first. A fact about the board, not a ranking of people.',
    ));
    body.appendChild(caretakerSection(doc, { store, now, compact: true }));

    body.appendChild(issuesSection(doc, {
      alarms: store.liveAlarms(), send, select, compact: true,
    }));
  }

  render();
  return { render, destroy() { host.classList.remove('ops'); } };
}

/* ------------------------------------------------------------------ pieces */

/**
 * The roster, ordered by who can take the next job.
 *
 * **ORDERING BY REMAINING CAPACITY IS NOT RANKING PEOPLE.** It orders the roster by who can
 * take the next job, which is a fact about the board. A ranking orders people by how well
 * they work, which is a claim about them, and this screen makes none.
 *
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the section
 */
function caretakerSection(doc, { store, now, compact = false }) {
  const jobs = store.workOrders();
  const rows = CARETAKERS.map((c) => {
    const mine = jobs.filter((w) => w.assignee === c.id);
    const open = mine.filter(isOpen).length;
    return {
      caretaker: c,
      open,
      overdue: mine.filter((w) => isOverdue(w, now)).length,
      spare: c.capacity - open,
    };
  }).sort((a, b) => b.spare - a.spare || a.caretaker.id.localeCompare(b.caretaker.id));

  const list = doc.createElement('ul');
  list.className = 'crewList';
  if (compact) list.dataset.compact = 'true';

  for (const r of rows) {
    const c = r.caretaker;
    const item = doc.createElement('li');
    item.className = 'crewList__item';
    item.dataset.trade = c.trade;
    if (r.overdue > 0) item.dataset.status = 'CRITICAL';

    // A MONOGRAM, NEVER A FACE. Every person in this roster is invented and the screen is
    // shown to a contractor who employs real caretakers; a plausible face is the point at
    // which an illustrative roster starts to look like exported staff data.
    const mark = doc.createElement('span');
    mark.className = 'crewList__monogram';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = monogram(c.name);
    item.appendChild(mark);

    const who = doc.createElement('div');
    who.className = 'crewList__who';
    who.appendChild(span(doc, 'crewList__name', c.name));
    who.appendChild(tradeChip(doc, c.trade));
    who.appendChild(span(
      doc,
      'crewList__covers',
      `${c.clusters.join(', ')} · ${shiftById(c.shift).label}`
      + (compact ? '' : ` · ${c.days.map((d) => WEEKDAYS.find((w) => w.id === d).short).join(' ')}`),
    ));
    item.appendChild(who);

    item.appendChild(capacityBar(doc, r));
    list.appendChild(item);
  }
  return list;
}

/**
 * How loaded one caretaker is, against the capacity the roster declares for them.
 *
 * **A BARE COUNT OF FIVE DOES NOT ANSWER THE ONLY QUESTION A SUPERVISOR ASKS IT**, which is
 * five out of what. The capacity is declared data, and it is the same figure auto-assign
 * proposes against — so the screen shows the quantity the rule uses rather than a second one.
 *
 * @param {Document} doc the document
 * @param {object} r the caretaker's load
 * @returns {HTMLElement} the bar
 */
function capacityBar(doc, r) {
  const box = doc.createElement('div');
  box.className = 'capacity';

  const track = doc.createElement('div');
  track.className = 'capacity__track';
  const fill = doc.createElement('div');
  fill.className = 'capacity__fill';
  // OVER CAPACITY IS STATED, NOT CLAMPED SILENTLY. The bar stops at full and the words say
  // what actually happened.
  const proportion = Math.min(1, r.open / r.caretaker.capacity);
  fill.style.inlineSize = `${Math.round(proportion * 100)}%`;
  if (r.open > r.caretaker.capacity) fill.dataset.over = 'true';
  track.appendChild(fill);
  box.appendChild(track);

  // THE FIGURE IN WORDS BESIDE THE BAR, because a bar alone is a colour and a length and
  // this product does not let either carry a meaning on its own.
  const words = doc.createElement('span');
  words.className = 'capacity__words';
  if (r.open === 0) words.textContent = `nothing open of ${r.caretaker.capacity}`;
  else if (r.open > r.caretaker.capacity) {
    words.textContent = `${r.open} open, over a capacity of ${r.caretaker.capacity}`;
  } else words.textContent = `${r.open} of ${r.caretaker.capacity} open`;
  box.appendChild(words);

  if (r.overdue > 0) {
    box.appendChild(span(doc, 'capacity__overdue', `${r.overdue} overdue`));
  }
  return box;
}

/**
 * The open conditions, worst first, each carrying the trade it would be dispatched to.
 *
 * Two scans on one ordered list: a supervisor looking for what is worst, and one looking for
 * what is theirs. The trade colour is what makes the second scan possible without reading,
 * and the trade word is beside it because a projector flattens tint.
 *
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the section
 */
function issuesSection(doc, { alarms, send, select, compact = false }) {
  const box = doc.createElement('div');
  box.appendChild(sectionHeading(
    doc,
    'Issues',
    alarms.length === 0
      ? 'Nothing open — an ordinary morning.'
      : 'Worst first. Acknowledging records that somebody has read it; it does not clear it '
        + 'and it does not do the work.',
  ));
  if (alarms.length === 0) return box;

  const list = doc.createElement('ul');
  list.className = 'alarmList';
  for (const alarm of [...alarms].sort(worstFirst)) {
    list.appendChild(alarmRow(doc, { alarm, send, select, compact }));
  }
  box.appendChild(list);
  return box;
}

/**
 * Open work as rounds: one stop per school, one route per trade.
 *
 * **A STOP OPENS TO ITS JOBS.** A count says how much is waiting at a school and not what; the
 * reader deciding who takes the van needs the jobs by name. Each job leads to its row on the
 * board or to its room, and the round changes nothing: the board is the one place a job is
 * assigned, started or closed.
 *
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the section
 */
function roundsSection(doc, {
  jobs, now, openStops, select, showOnBoard,
}) {
  const box = doc.createElement('div');
  const routes = routesFor({
    workOrders: jobs,
    isOpen,
    schoolOf: (campusId) => campusById(campusId),
  });

  box.appendChild(sectionHeading(
    doc,
    'Rounds',
    routes.length === 0
      ? 'Nothing open, so there is no round to make.'
      : 'One stop per school, one round per trade — open a stop to see its jobs. Stops are '
        + 'ordered by straight line from the first — real coordinates, but not a driving '
        + 'route: there is no routing engine and no traffic behind this.',
  ));
  if (routes.length === 0) return box;

  const grid = doc.createElement('div');
  grid.className = 'routeGrid';
  for (const route of routes) {
    const card = doc.createElement('section');
    card.className = 'route';
    card.dataset.trade = route.trade;

    const head = doc.createElement('header');
    head.className = 'route__head';
    head.appendChild(tradeChip(doc, route.trade));
    head.appendChild(span(
      doc,
      'route__count',
      `${route.stops.length} stop${route.stops.length === 1 ? '' : 's'} · `
      + `${route.jobs} job${route.jobs === 1 ? '' : 's'}`,
    ));
    card.appendChild(head);

    const stops = doc.createElement('ol');
    stops.className = 'route__stops';
    for (const stop of route.stops) {
      const item = doc.createElement('li');
      item.appendChild(stopDetails(doc, {
        trade: route.trade, stop, now, openStops, select, showOnBoard,
      }));
      stops.appendChild(item);
    }
    card.appendChild(stops);

    // THE VAN IS LOADED ONCE. Four stops each needing two washers is one line reading eight.
    const parts = doc.createElement('p');
    parts.className = 'route__parts';
    parts.textContent = route.parts.length === 0
      ? 'No parts required on this round.'
      : `Load: ${route.parts.map((p) => `${p.quantity} × ${p.part}`).join(', ')}`;
    card.appendChild(parts);
    grid.appendChild(card);
  }
  box.appendChild(grid);
  return box;
}

/**
 * One stop on a round, opening to the jobs it holds.
 *
 * **A NATIVE DISCLOSURE.** Keyboard-operable, announced as expanded or collapsed, and the idiom
 * the calendar's visits already use, so the screen has one way of saying "open this to read
 * more".
 *
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the stop
 */
function stopDetails(doc, {
  trade, stop, now, openStops, select, showOnBoard,
}) {
  const key = `${trade}:${stop.campusId}`;
  const details = doc.createElement('details');
  details.className = 'stop';
  details.open = openStops.has(key);

  const summary = doc.createElement('summary');
  summary.className = 'stop__summary';
  summary.appendChild(span(doc, 'stop__school', stop.school?.name ?? stop.campusId));
  summary.appendChild(span(
    doc,
    'stop__count',
    `${stop.jobs.length} job${stop.jobs.length === 1 ? '' : 's'}`,
  ));
  // THE STATE IN WORDS, so the control says what activating it will do.
  const toggleWord = span(doc, 'stop__toggle', details.open ? 'Hide jobs' : 'Show jobs');
  summary.appendChild(toggleWord);
  details.appendChild(summary);

  details.addEventListener('toggle', () => {
    if (details.open) openStops.add(key);
    else openStops.delete(key);
    toggleWord.textContent = details.open ? 'Hide jobs' : 'Show jobs';
  });

  const list = doc.createElement('ul');
  list.className = 'stop__jobs';
  for (const job of [...stop.jobs].sort((a, b) => a.dueAt - b.dueAt)) {
    list.appendChild(stopJob(doc, {
      job, now, select, showOnBoard,
    }));
  }
  details.appendChild(list);
  return details;
}

/**
 * One job inside an opened stop: what it is, in words, and where to go next.
 *
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the job
 */
function stopJob(doc, {
  job, now, select, showOnBoard,
}) {
  const overdue = isOverdue(job, now);
  const item = doc.createElement('li');
  item.className = 'stopJob';
  if (overdue) item.dataset.overdue = 'true';

  item.appendChild(span(doc, 'stopJob__what', job.summary || 'Work order'));

  // THE BOARD'S OWN WORDS, so a reader moving from the round to the board meets the same
  // vocabulary. Overdue is a word, never only a colour.
  const facts = [
    job.roomId,
    priorityLabel(job.priority),
    job.assignee
      ? `Assigned to ${caretakerById(job.assignee)?.name ?? job.assignee}`
      : 'Not assigned yet',
  ];
  if (overdue) facts.push('Overdue');
  item.appendChild(span(doc, 'stopJob__facts', facts.join(' · ')));

  // A JOB WITH NO PARTS SAYS NOTHING ABOUT PARTS, rather than printing a zero.
  const parts = manifestOf([job]);
  if (parts.length > 0) {
    const needs = parts.map((p) => `${p.quantity} × ${p.part}`).join(', ');
    item.appendChild(span(doc, 'stopJob__parts', `Needs: ${needs}`));
  }

  const actions = doc.createElement('div');
  actions.className = 'stopJob__actions';
  const onBoard = doc.createElement('button');
  onBoard.type = 'button';
  onBoard.className = 'linkButton';
  onBoard.textContent = 'Show on the work board';
  onBoard.addEventListener('click', () => showOnBoard(job.id));
  const room = doc.createElement('button');
  room.type = 'button';
  room.className = 'linkButton';
  room.textContent = 'Open the room';
  room.addEventListener('click', () => select({
    tab: 'dashboard', school: job.campusId, room: job.roomId, device: null,
  }));
  actions.append(onBoard, room);
  item.appendChild(actions);
  return item;
}

/**
 * The planned year, as a month of weeks and days.
 *
 * **A CALENDAR IS READ BY SHAPE.** Eight stacked week lists carry the same dates and cannot
 * be read that way at all — a reader cannot see that the third week of term is empty and the
 * fourth has five visits in it, which is the only question anybody brings to a maintenance
 * calendar. The grid is not decoration; it is what makes the data legible.
 *
 * **DRAWING THE EMPTY DAYS IS THE POINT.** A calendar populated to look busy is the most
 * convincing kind of fiction, because a reader checks one by scanning for density rather
 * than by reading entries. A month with four visits should look like a month with four.
 *
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the calendar
 */
function monthGrid(doc, { visits, now, monthOffset, raisedVisits, send, onMonth }) {
  const box = doc.createElement('div');
  box.className = 'calendar';

  const anchor = new Date(now);
  const first = new Date(anchor.getFullYear(), anchor.getMonth() + monthOffset, 1);
  const monthName = first.toLocaleDateString('en-SG', { month: 'long', year: 'numeric' });

  const head = doc.createElement('header');
  head.className = 'calendar__head';
  const back = doc.createElement('button');
  back.type = 'button';
  back.className = 'linkButton';
  back.textContent = '‹ Earlier';
  back.disabled = monthOffset <= -MONTH_RANGE;
  back.addEventListener('click', () => onMonth(monthOffset - 1));
  const title = doc.createElement('h3');
  title.className = 'calendar__title';
  title.textContent = monthName;
  const forward = doc.createElement('button');
  forward.type = 'button';
  forward.className = 'linkButton';
  forward.textContent = 'Later ›';
  forward.disabled = monthOffset >= MONTH_RANGE;
  forward.addEventListener('click', () => onMonth(monthOffset + 1));
  head.append(back, title, forward);
  box.appendChild(head);

  const grid = doc.createElement('div');
  grid.className = 'calendar__grid';

  for (const day of WEEKDAYS) {
    const label = doc.createElement('div');
    label.className = 'calendar__weekday';
    label.textContent = day.short;
    grid.appendChild(label);
  }

  // Monday-first, matching the roster's own week.
  const leading = (first.getDay() === 0 ? 7 : first.getDay()) - 1;
  for (let i = 0; i < leading; i += 1) {
    const pad = doc.createElement('div');
    pad.className = 'calendar__pad';
    grid.appendChild(pad);
  }

  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const today = new Date(now);
  let drawn = 0;
  for (let d = 1; d <= days; d += 1) {
    const date = new Date(first.getFullYear(), first.getMonth(), d);
    const cell = doc.createElement('div');
    cell.className = 'calendar__day';
    if (date.toDateString() === today.toDateString()) cell.dataset.today = 'true';

    const number = doc.createElement('span');
    number.className = 'calendar__date';
    number.textContent = String(d);
    cell.appendChild(number);

    const onThisDay = visits.filter(
      (v) => new Date(v.dueAt).toDateString() === date.toDateString(),
    );
    for (const v of onThisDay) {
      drawn += 1;
      cell.appendChild(visitChip(doc, { visit: v, raised: raisedVisits.has(v.id), send }));
    }
    grid.appendChild(cell);
  }
  box.appendChild(grid);

  const note = doc.createElement('p');
  note.className = 'ops__note';
  note.textContent = drawn === 0
    ? `Nothing is scheduled in ${monthName}. The month is drawn empty rather than filled `
      + 'with visits nobody planned.'
    : `${drawn} planned visit${drawn === 1 ? '' : 's'} in ${monthName}, each coloured and `
      + 'worded by the trade it goes to.';
  box.appendChild(note);
  return box;
}

/**
 * One planned visit, in a day cell.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the chip
 */
function visitChip(doc, { visit, raised, send }) {
  const details = doc.createElement('details');
  details.className = 'visit';
  details.dataset.trade = visit.trade;

  const summary = doc.createElement('summary');
  summary.className = 'visit__summary';
  summary.appendChild(span(doc, 'visit__what', visit.label));
  // TRADE COLOUR IS NEVER THE ONLY SIGNAL. The word is in the chip, in the document.
  summary.appendChild(span(doc, 'visit__trade', tradeLabel(visit.trade)));
  details.appendChild(summary);

  details.appendChild(span(
    doc,
    'visit__where',
    `${campusById(visit.campusId).name} · ${visit.location}`,
  ));
  // PLANNED OR RAISED FROM A CONDITION, AS A WORD. Not a colour: the contractor's own
  // contract is measured on the reactive-versus-planned split.
  details.appendChild(span(doc, 'visit__origin', raised ? 'Planned · raised' : 'Planned'));
  details.appendChild(span(doc, 'visit__basis', visit.basis));

  // **A VISIT THAT HAS NOT FALLEN DUE CAN BE MOVED; ONE THAT HAS, CANNOT.** Once a visit has
  // raised a work order the job is the thing that exists, and quietly moving the visit under
  // it would leave the board holding a job whose scheduled date no longer says anything
  // true. The platform refuses it either way; the control is not offered rather than offered
  // and then refused.
  if (!raised) {
    const move = doc.createElement('label');
    move.className = 'visit__move';
    move.textContent = 'Move to';
    const picker = doc.createElement('input');
    picker.type = 'date';
    picker.className = 'visit__date';
    picker.value = new Date(visit.dueAt).toISOString().slice(0, 10);
    const refusal = doc.createElement('span');
    refusal.className = 'jobList__refusal';
    picker.addEventListener('change', async () => {
      const toMs = Date.parse(`${picker.value}T00:00:00`);
      if (!Number.isFinite(toMs)) return;
      const verdict = await send('moveVisit', {
        campusId: visit.campusId, id: visit.id, toMs,
      });
      refusal.textContent = verdict?.ok ? '' : (verdict?.sentence ?? 'refused');
    });
    move.appendChild(picker);
    details.append(move, refusal);
  }
  return details;
}

/**
 * A trade, as a colour and a word.
 *
 * **NEVER THE COLOUR ALONE.** The word is in the document beside it, for the two reasons
 * severity carries its word: a pitch-room projector flattens tint, and a reader may not see
 * colour at all.
 *
 * @param {Document} doc the document
 * @param {string} trade the trade
 * @returns {HTMLElement} the chip
 */
function tradeChip(doc, trade) {
  const chip = doc.createElement('span');
  chip.className = 'tradeChip';
  chip.dataset.trade = trade;
  const swatch = doc.createElement('span');
  swatch.className = 'tradeChip__swatch';
  swatch.setAttribute('aria-hidden', 'true');
  const word = doc.createElement('span');
  word.className = 'tradeChip__word';
  word.textContent = tradeLabel(trade);
  chip.append(swatch, word);
  return chip;
}

/**
 * One alarm's row.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the row
 */
function alarmRow(doc, { alarm, send, select, compact }) {
  const item = doc.createElement('li');
  item.className = 'alarmList__item';
  item.dataset.severity = alarm.severity;
  item.dataset.status = alarm.status;

  const trade = tradeForKind(alarm.kind);
  item.dataset.trade = trade;

  // WHAT IS WRONG LEADS, AND WHERE IS ITS CONTEXT. A supervisor scanning the list is
  // deciding what to do, and the condition is what decides it; the school and the room are
  // the line under it. How bad, and whose trade, sit at the end of the row.
  item.appendChild(span(doc, 'alarmList__what', alarm.summary));
  item.appendChild(span(doc, 'alarmList__severity', alarm.stale ? 'NOT REPORTING' : alarm.severity));
  item.appendChild(span(doc, 'alarmList__where', `${alarm.schoolName ?? alarm.campusId} · ${alarm.location}`));
  // THE TRADE IT WOULD BE DISPATCHED TO, so a supervisor scanning for what is theirs can do
  // it without reading every line.
  item.appendChild(tradeChip(doc, trade));
  // THE PUBLISHED BASIS OF THE LIMIT, BESIDE THE READING. A number with no limit behind it
  // is a number a reader has to take on trust.
  if (alarm.basis && !compact) item.appendChild(span(doc, 'alarmList__basis', alarm.basis));

  const actions = doc.createElement('div');
  actions.className = 'alarmList__actions';

  const ack = doc.createElement('button');
  ack.type = 'button';
  ack.className = 'linkButton';
  ack.textContent = alarm.status === ALARM_STATUS.ACKNOWLEDGED
    ? `Acknowledged by ${alarm.acknowledgedBy}`
    : 'Acknowledge';
  ack.disabled = alarm.status === ALARM_STATUS.ACKNOWLEDGED;
  ack.addEventListener('click', () => send('acknowledge', { id: alarm.id }));
  actions.appendChild(ack);

  // RAISING A JOB IS A SEPARATE ACT WITH A SEPARATE BUTTON, and it creates a different
  // entity. Acknowledging does not raise one and raising one does not acknowledge.
  const raise = doc.createElement('button');
  raise.type = 'button';
  raise.className = 'linkButton';
  raise.textContent = 'Raise a work order';
  raise.addEventListener('click', () => send('raiseWorkOrder', {
    campusId: alarm.campusId,
    roomId: alarm.roomId,
    trade,
    priority: alarm.severity === 'CRITICAL' ? 'immediate' : 'same-day',
    raisedFrom: alarm.id,
    summary: alarm.summary,
  }));
  actions.appendChild(raise);

  const open = doc.createElement('button');
  open.type = 'button';
  open.className = 'linkButton';
  open.textContent = 'Open the room';
  open.addEventListener('click', () => select({
    tab: 'dashboard',
    school: alarm.campusId,
    block: alarm.blockId,
    room: alarm.roomId,
    device: alarm.deviceId,
  }));
  actions.appendChild(open);

  item.appendChild(actions);
  return item;
}

/**
 * The assignment control for one job: everybody, with the reason the ineligible are refused.
 *
 * **BOTH HALVES OF THE LIST, AND THE REASON WHY.** An assignment control that lists only the
 * eligible people cannot answer the question the supervisor is actually asking: why is my
 * plumber not in this list.
 *
 * @param {Document} doc the document
 * @param {object} job the work order
 * @param {string} chosen who is selected
 * @returns {HTMLElement} the picker
 */
function assignPicker(doc, job, chosen) {
  const picker = doc.createElement('select');
  picker.className = 'jobList__picker';
  picker.setAttribute('aria-label', `Assign ${job.summary || job.id}`);
  const campus = campusById(job.campusId);
  for (const c of CARETAKERS) {
    const option = doc.createElement('option');
    option.value = c.id;
    const wrongTrade = c.trade !== job.trade;
    const notCovered = !c.clusters.includes(campus.cluster);
    option.disabled = wrongTrade || notCovered;
    option.textContent = `${c.name} — ${tradeLabel(c.trade)}, ${c.clusters.join('/')}`
      + (wrongTrade ? ' · wrong trade' : '')
      + (notCovered ? ' · does not cover this cluster' : '');
    picker.appendChild(option);
  }
  if (chosen) picker.value = chosen;
  return picker;
}

/**
 * One work order's row, with its assignment control.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the row
 */
function jobRow(doc, {
  job, now, send, select, followed = false,
}) {
  const item = doc.createElement('li');
  item.className = 'jobList__item';
  item.dataset.jobId = job.id;
  if (followed) item.dataset.followed = 'true';
  // Focusable by script only, so a job followed from a round lands here with focus on it.
  item.tabIndex = -1;
  item.dataset.status = job.status;
  item.dataset.trade = job.trade;
  if (isOverdue(job, now)) item.dataset.overdue = 'true';

  item.appendChild(span(doc, 'jobList__id', job.id));
  item.appendChild(span(doc, 'jobList__what', job.summary || 'Work order'));
  item.appendChild(span(
    doc,
    'jobList__where',
    `${campusById(job.campusId).name} · ${job.roomId}`,
  ));
  item.appendChild(tradeChip(doc, job.trade));
  item.appendChild(span(doc, 'jobList__priority', priorityLabel(job.priority)));
  // WHERE THE JOB CAME FROM, AS A WORD. Planned or raised from a condition; the
  // contractor's own reporting depends on telling them apart.
  item.appendChild(span(doc, 'jobList__origin', job.planned ? 'Planned' : 'From a condition'));

  const assign = doc.createElement('label');
  assign.className = 'jobList__assign';
  assign.textContent = job.assignee
    ? `Assigned to ${caretakerById(job.assignee)?.name ?? job.assignee}`
    : 'Assign to';
  const picker = assignPicker(doc, job, job.assignee ?? '');
  if (!job.assignee) {
    const blank = doc.createElement('option');
    blank.value = '';
    blank.textContent = 'nobody yet';
    picker.insertBefore(blank, picker.firstChild);
    picker.value = '';
  }

  const refusal = doc.createElement('span');
  refusal.className = 'jobList__refusal';

  picker.addEventListener('change', async () => {
    if (!picker.value) return;
    const verdict = await send('assignWorkOrder', {
      id: job.id, caretakerId: picker.value,
    });
    refusal.textContent = verdict?.ok ? '' : (verdict?.sentence ?? 'refused');
  });
  assign.appendChild(picker);
  item.append(assign, refusal);

  const actions = doc.createElement('div');
  actions.className = 'jobList__actions';
  for (const next of nextStates(job.status)) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'linkButton';
    button.textContent = next.label;
    button.addEventListener('click', () => send('advanceWorkOrder', {
      id: job.id, status: next.status,
    }));
    actions.appendChild(button);
  }
  const open = doc.createElement('button');
  open.type = 'button';
  open.className = 'linkButton';
  open.textContent = 'Open the room';
  open.addEventListener('click', () => select({
    tab: 'dashboard', school: job.campusId, room: job.roomId, device: null,
  }));
  actions.appendChild(open);
  item.appendChild(actions);

  return item;
}

/**
 * What a job may become next, as labels.
 * @param {string} status its status
 * @returns {Array<object>} the next states
 */
function nextStates(status) {
  if (status === WORK_ORDER_STATUS.ASSIGNED) {
    return [{ status: WORK_ORDER_STATUS.IN_PROGRESS, label: 'Start' }];
  }
  if (status === WORK_ORDER_STATUS.IN_PROGRESS) {
    return [{ status: WORK_ORDER_STATUS.CLOSED, label: 'Close' }];
  }
  return [];
}

/**
 * Which trade a condition kind needs.
 *
 * A mapping, in one place, so the raise button does not have to guess and two surfaces
 * cannot guess differently.
 *
 * @param {string} kind the condition kind
 * @returns {string} the trade
 */
function tradeForKind(kind) {
  const map = {
    'water-leak': 'plumbing',
    'air-hazard': 'cleaning',
    'washroom-hygiene': 'cleaning',
    'waste-housekeeping': 'cleaning',
    lighting: 'electrical',
    'lighting-energy': 'electrical',
    'asset-health': 'mechanical',
    'air-comfort': 'mechanical',
    security: 'general',
    'sensor-stale': 'general',
  };
  return map[kind] ?? 'general';
}

/* --------------------------------------------------------------- helpers */

/**
 * A heading with a note.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} noteText the note
 * @returns {HTMLElement} the block
 */
function sectionHeading(doc, title, noteText) {
  const box = doc.createElement('div');
  box.className = 'panelHeading';
  const h = doc.createElement('h2');
  h.textContent = title;
  box.appendChild(h);
  if (noteText) {
    const p = doc.createElement('p');
    p.textContent = noteText;
    box.appendChild(p);
  }
  return box;
}

/**
 * A span.
 * @param {Document} doc the document
 * @param {string} className the class
 * @param {string} content the text
 * @returns {HTMLElement} the span
 */
function span(doc, className, content) {
  const el = doc.createElement('span');
  el.className = className;
  el.textContent = content;
  return el;
}

/**
 * A paragraph.
 * @param {Document} doc the document
 * @param {string} className the class
 * @param {string} content the text
 * @returns {HTMLElement} the paragraph
 */
function note(doc, className, content) {
  const p = doc.createElement('p');
  p.className = className;
  p.textContent = content;
  return p;
}

/**
 * A table row.
 * @param {Document} doc the document
 * @param {string} cell `th` or `td`
 * @param {Array<string|number>} values the cells
 * @returns {HTMLElement} the row
 */
function row(doc, cell, values) {
  const tr = doc.createElement('tr');
  for (const value of values) {
    const td = doc.createElement(cell);
    td.textContent = String(value);
    tr.appendChild(td);
  }
  return tr;
}

/**
 * An empty state that says what it means.
 * @param {Document} doc the document
 * @param {string} text what it means
 * @returns {HTMLElement} the note
 */
function emptyNote(doc, text) {
  const p = doc.createElement('p');
  p.className = 'empty';
  p.textContent = text;
  return p;
}

/**
 * Worst alarms first.
 * @param {object} a one alarm
 * @param {object} b another
 * @returns {number} the order
 */
function worstFirst(a, b) {
  const rank = (x) => (x.stale ? 4 : { CRITICAL: 5, WARNING: 3 }[x.severity] ?? 1);
  return rank(b) - rank(a) || a.raisedAt - b.raisedAt;
}

export { PANELS, PRIORITIES };
