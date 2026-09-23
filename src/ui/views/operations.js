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
 * that most invites breaking it.
 *
 * **THE RANKING IS READ, NOT RECOMPUTED.** It comes off the store, which took it from the
 * platform's roll-up. Definition of Done criterion 6 is that this order matches a physical
 * walk; the only way it can is if there is exactly one ordering in the product.
 *
 * @module ui/views/operations
 */

import { CARETAKERS, CARETAKER_PROVENANCE, shiftById, WEEKDAYS } from '../../data/caretakers.js';
import { campusById } from '../../data/roster.js';
import { PRIORITIES, priorityLabel, tradeLabel } from '../../data/dispatch.js';
import { SCHEDULE_PROVENANCE } from '../../data/schedule.js';
import { ALARM_STATUS } from '../../platform/ledgers/alarms.js';
import { isOpen, isOverdue, WORK_ORDER_STATUS } from '../../platform/ledgers/workOrders.js';
import { STATUS_WORDS } from '../../platform/rollup.js';

/** The panels inside this working area. Declared once, like everything else. */
const PANELS = Object.freeze([
  Object.freeze({ id: 'attention', label: 'Attention', hint: 'Every school ranked, with the open work' }),
  Object.freeze({ id: 'caretakers', label: 'Caretakers', hint: 'Who is on, what they hold' }),
  Object.freeze({ id: 'calendar', label: 'Calendar', hint: 'The planned year' }),
]);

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
    const hint = doc.createElement('span');
    hint.className = 'ops__panelHint';
    hint.textContent = panel.hint;
    button.appendChild(hint);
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
    body.replaceChildren();
    if (active === 'attention') renderAttention();
    else if (active === 'caretakers') renderCaretakers();
    else renderCalendar();
  }

  // --- attention ---------------------------------------------------------------

  /** The ranking, the alarms and the work board. */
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
        : 'Ranked by what needs attention, so a visit gets planned instead of discovered. '
          + 'The order is the platform’s roll-up, read here rather than recomputed.',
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
      open3d.textContent = 'Open the twin';
      open3d.addEventListener('click', () => select({
        tab: 'twin', school: r.campusId, block: null, room: null, device: null,
      }));
      action.appendChild(open3d);
      tr.appendChild(action);
      table.appendChild(tr);
    }
    body.appendChild(table);

    // --- alarms -----------------------------------------------------------------
    body.appendChild(sectionHeading(
      doc,
      'Open alarms',
      alarms.length === 0
        ? 'Nothing is open. The rule engine raised nothing, which is what an ordinary '
          + 'morning looks like.'
        : 'A threshold crossing, owned by the rule engine. Acknowledging one records that '
          + 'somebody has read it; it does not clear it and it does not do the work.',
    ));

    if (alarms.length > 0) {
      const list = doc.createElement('ul');
      list.className = 'alarmList';
      for (const alarm of [...alarms].sort(worstFirst)) {
        list.appendChild(alarmRow(doc, { alarm, send, select }));
      }
      body.appendChild(list);
    }

    // --- work orders --------------------------------------------------------------
    const open = jobs.filter(isOpen).sort((a, b) => a.dueAt - b.dueAt);
    body.appendChild(sectionHeading(
      doc,
      'Work board',
      open.length === 0
        ? 'No job is open. Nothing has been raised from a condition and nothing has fallen '
          + 'due on the calendar.'
        : 'An assignable human task, owned by dispatch. Separate entity, separate ledger, '
          + 'separate lifecycle — closing one of these does not clear an alarm.',
    ));

    if (open.length > 0) {
      const list = doc.createElement('ul');
      list.className = 'jobList';
      for (const job of open) {
        list.appendChild(jobRow(doc, { job, now, store, send, select }));
      }
      body.appendChild(list);
    }
  }

  // --- caretakers ----------------------------------------------------------------

  /** Who is on, and what they are holding. */
  function renderCaretakers() {
    const now = nowMs();
    const jobs = store.workOrders();

    body.appendChild(sectionHeading(doc, 'Caretakers', CARETAKER_PROVENANCE));

    const table = doc.createElement('table');
    table.className = 'crewTable';
    table.appendChild(row(doc, 'th', [
      'Name', 'Trade', 'Covers', 'Shift', 'Days', 'Open', 'Overdue',
    ]));

    for (const c of CARETAKERS) {
      const mine = jobs.filter((w) => w.assignee === c.id);
      const openCount = mine.filter(isOpen).length;
      const overdue = mine.filter((w) => isOverdue(w, now)).length;
      const tr = row(doc, 'td', [
        c.name,
        tradeLabel(c.trade),
        c.clusters.join(', '),
        shiftById(c.shift).label,
        c.days.map((d) => WEEKDAYS.find((w) => w.id === d).short).join(' '),
        // A ZERO LOAD IS STATED IN WORDS. A column of zeros is a column nobody reads, and
        // "nothing open" is also the more useful thing to say.
        openCount === 0 ? 'nothing open' : String(openCount),
        overdue === 0 ? '—' : String(overdue),
      ]);
      if (overdue > 0) tr.dataset.status = 'CRITICAL';
      table.appendChild(tr);
    }
    body.appendChild(table);

    const note = doc.createElement('p');
    note.className = 'ops__note';
    // NO SCORE, NO RANKING OF PEOPLE, AND THE SCREEN SAYS SO. Counting open jobs is
    // operations; scoring people is a claim about their performance derived from simulated
    // data and shown to their employer.
    note.textContent = 'Open and overdue counts only. This board does not rank people, rate '
      + 'them or score them: the dispatch decision needs to know who is loaded, not who is '
      + 'best, and the figures behind it are generated.';
    body.appendChild(note);
  }

  // --- calendar --------------------------------------------------------------------

  /** The planned year. */
  function renderCalendar() {
    const now = nowMs();
    const schools = store.schools();

    body.appendChild(sectionHeading(
      doc,
      'Maintenance calendar',
      `${SCHEDULE_PROVENANCE} A visit becomes a work order when it falls due, and not before.`,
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
      return;
    }

    const weeks = groupByWeek(visits, now);
    for (const week of weeks) {
      const box = doc.createElement('section');
      box.className = 'week';
      const h = doc.createElement('h3');
      h.className = 'week__title';
      h.textContent = week.label;
      box.appendChild(h);

      if (week.visits.length === 0) {
        box.appendChild(emptyNote(doc, 'Nothing scheduled this week.'));
      } else {
        const list = doc.createElement('ul');
        list.className = 'week__list';
        for (const v of week.visits) {
          const raised = raisedVisits.has(v.id);
          const item = doc.createElement('li');
          item.className = 'week__item';
          item.append(
            span(doc, 'week__date', new Date(v.dueAt).toDateString().slice(0, 10)),
            span(doc, 'week__what', v.label),
            span(doc, 'week__where', `${campusById(v.campusId).name} · ${v.location}`),
            span(doc, 'week__trade', tradeLabel(v.trade)),
            // PLANNED OR RAISED FROM A CONDITION, AS A WORD. Not a colour: the contractor's
            // own contract is measured on the reactive-versus-planned split.
            span(doc, 'week__origin', raised ? 'Planned · raised' : 'Planned'),
          );

          // **A VISIT THAT HAS NOT FALLEN DUE CAN BE MOVED; ONE THAT HAS, CANNOT.** Once a
          // visit has raised a work order the job is the thing that exists, and quietly
          // moving the visit under it would leave the board holding a job whose scheduled
          // date no longer says anything true. The platform refuses it either way; the
          // control is not offered rather than offered and then refused.
          if (!raised) {
            const move = doc.createElement('label');
            move.className = 'week__move';
            move.textContent = 'Move to';
            const picker = doc.createElement('input');
            picker.type = 'date';
            picker.className = 'week__date-input';
            picker.value = new Date(v.dueAt).toISOString().slice(0, 10);
            picker.addEventListener('change', async () => {
              const toMs = Date.parse(`${picker.value}T00:00:00`);
              if (!Number.isFinite(toMs)) return;
              const verdict = await send('moveVisit', {
                campusId: v.campusId, id: v.id, toMs,
              });
              refusal.textContent = verdict?.ok ? '' : (verdict?.sentence ?? 'refused');
            });
            move.appendChild(picker);
            const refusal = doc.createElement('span');
            refusal.className = 'jobList__refusal';
            item.append(move, refusal);
          }

          item.appendChild(span(doc, 'week__basis', v.basis));
          list.appendChild(item);
        }
        box.appendChild(list);
      }
      body.appendChild(box);
    }
  }

  render();
  return { render, destroy() { host.classList.remove('ops'); } };
}

/* ------------------------------------------------------------------ pieces */

/**
 * One alarm's row.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the row
 */
function alarmRow(doc, { alarm, send, select }) {
  const item = doc.createElement('li');
  item.className = 'alarmList__item';
  item.dataset.severity = alarm.severity;
  item.dataset.status = alarm.status;

  item.appendChild(span(doc, 'alarmList__where', `${alarm.schoolName ?? alarm.campusId} · ${alarm.location}`));
  item.appendChild(span(doc, 'alarmList__what', alarm.summary));
  item.appendChild(span(doc, 'alarmList__severity', alarm.stale ? 'NOT REPORTING' : alarm.severity));
  // THE PUBLISHED BASIS OF THE LIMIT, BESIDE THE READING. A number with no limit behind it
  // is a number a reader has to take on trust.
  if (alarm.basis) item.appendChild(span(doc, 'alarmList__basis', alarm.basis));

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
    trade: tradeForKind(alarm.kind),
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
    tab: 'twin',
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
 * One work order's row, with its assignment control.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the row
 */
function jobRow(doc, { job, now, store, send, select }) {
  const item = doc.createElement('li');
  item.className = 'jobList__item';
  item.dataset.status = job.status;
  if (isOverdue(job, now)) item.dataset.overdue = 'true';

  item.appendChild(span(doc, 'jobList__id', job.id));
  item.appendChild(span(doc, 'jobList__what', job.summary || 'Work order'));
  item.appendChild(span(
    doc,
    'jobList__where',
    `${campusById(job.campusId).name} · ${job.roomId}`,
  ));
  item.appendChild(span(doc, 'jobList__trade', tradeLabel(job.trade)));
  item.appendChild(span(doc, 'jobList__priority', priorityLabel(job.priority)));
  // WHERE THE JOB CAME FROM, AS A WORD. Planned or raised from a condition; the
  // contractor's own reporting depends on telling them apart.
  item.appendChild(span(doc, 'jobList__origin', job.planned ? 'Planned' : 'From a condition'));

  const assign = doc.createElement('label');
  assign.className = 'jobList__assign';
  assign.textContent = 'Assign to';
  const picker = doc.createElement('select');
  picker.className = 'jobList__picker';

  const blank = doc.createElement('option');
  blank.value = '';
  blank.textContent = job.assignee
    ? (CARETAKERS.find((c) => c.id === job.assignee)?.name ?? job.assignee)
    : 'nobody yet';
  picker.appendChild(blank);

  const campus = campusById(job.campusId);
  for (const c of CARETAKERS) {
    const option = doc.createElement('option');
    option.value = c.id;
    // BOTH HALVES OF THE LIST, AND THE REASON WHY. An assignment control that lists only
    // the eligible people cannot answer the question the supervisor is actually asking:
    // why is my plumber not in this list.
    const wrongTrade = c.trade !== job.trade;
    const notCovered = !c.clusters.includes(campus.cluster);
    option.disabled = wrongTrade || notCovered;
    option.textContent = `${c.name} — ${tradeLabel(c.trade)}, ${c.clusters.join('/')}`
      + (wrongTrade ? ' · wrong trade' : '')
      + (notCovered ? ' · does not cover this cluster' : '');
    picker.appendChild(option);
  }

  const refusal = doc.createElement('span');
  refusal.className = 'jobList__refusal';

  picker.addEventListener('change', async () => {
    if (!picker.value) return;
    const verdict = await send('assignWorkOrder', {
      id: job.id, caretakerId: picker.value,
    });
    refusal.textContent = verdict?.ok ? '' : (verdict?.sentence ?? 'refused');
    picker.value = '';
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
    tab: 'twin', school: job.campusId, room: job.roomId, device: null,
  }));
  actions.appendChild(open);
  item.appendChild(actions);

  void store;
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

/**
 * Groups visits into the weeks around an instant.
 * @param {Array<object>} visits the visits
 * @param {number} now the instant
 * @returns {Array<object>} the weeks
 */
function groupByWeek(visits, now) {
  const WEEK = 7 * 86_400_000;
  const start = now - (now % WEEK);
  const weeks = [];
  for (let i = 0; i < 8; i += 1) {
    const from = start + i * WEEK;
    const to = from + WEEK;
    weeks.push({
      label: i === 0 ? 'This week' : `Week of ${new Date(from).toDateString().slice(4, 10)}`,
      visits: visits.filter((v) => v.dueAt >= from && v.dueAt < to)
        .sort((a, b) => a.dueAt - b.dueAt),
    });
  }
  return weeks;
}

/* --------------------------------------------------------------- helpers */

/**
 * A heading with a note.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} note the note
 * @returns {HTMLElement} the block
 */
function sectionHeading(doc, title, note) {
  const box = doc.createElement('div');
  box.className = 'panelHeading';
  const h = doc.createElement('h2');
  h.textContent = title;
  box.appendChild(h);
  if (note) {
    const p = doc.createElement('p');
    p.textContent = note;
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
