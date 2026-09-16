/**
 * workOrderPanel.js — the jobs at one room.
 *
 * **THIS IS THE OTHER HALF OF DoD 4, AND IT LOOKS DIFFERENT ON PURPOSE.** A condition row
 * above states a measurement, a limit and a citation. A job row states a trade, a parts
 * list, a crew and a due time. Neither carries a single field of the other's, and the two
 * lists are never interleaved — an evaluator should be able to tell them apart across the
 * room, before reading a word.
 *
 * A job shows the alarm it was raised from, as a reference a person can follow back to the
 * reading. It is provenance, not a link that does anything: closing this job will not
 * touch that alarm, and the screen should not imply it might.
 *
 * `now` is passed in. Nothing below `main.js` reads a clock, which is also why "overdue"
 * is a question the caller answers rather than a field this file computes from `Date`.
 *
 * @module ui/workOrderPanel
 */

import { priorityLabel, tradeLabel } from '../data/dispatch.js';
import { isOverdue, statusWords, WORK_ORDER_STATUS } from '../state/workOrders.js';

/** What each lifecycle step is called on a button. */
const ACTION_LABEL = Object.freeze({
  ASSIGNED: 'Assign',
  IN_PROGRESS: 'Start',
  CLOSED: 'Close',
  CANCELLED: 'Cancel',
});

/**
 * A job's parts list, in words.
 *
 * **ZERO IS SUPPRESSED, NOT PRINTED.** A job with nothing to fit says so.
 *
 * @param {ReadonlyArray<object>} parts the parts
 * @returns {string} the phrase
 */
export function partsPhrase(parts) {
  if (!parts || parts.length === 0) return 'No parts required';
  return parts.map((p) => `${p.quantity} × ${p.label}`).join(' · ');
}

/** Weekday names, for a due time that is not today's. */
const DAYS = Object.freeze(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);

/**
 * Whole calendar days from one instant to another.
 * @param {number} from the earlier instant
 * @param {number} to the later instant
 * @returns {number} the difference in days
 */
function dayGap(from, to) {
  const a = new Date(from);
  const b = new Date(to);
  a.setHours(0, 0, 0, 0);
  b.setHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/**
 * When a job is due, in demo time.
 *
 * Stated as a clock time rather than in reports, unlike a sensor's reporting state: a due
 * time is a promise made to a client about a time of day, and it is the one figure on
 * these screens that genuinely belongs on a clock face.
 *
 * **BUT A CLOCK FACE ALONE LIES ABOUT A SCHEDULED ROUND.** A scheduled job has a
 * forty-eight hour target, so its due time lands back on the same hour two days later and
 * "due 06:00" read at 07:00 looks an hour late when it has two days to run. Given `now`,
 * this says which day as well — which is the only reason it takes one.
 *
 * @param {number} dueAt the demo instant the job is due
 * @param {number|null} [now] the current demo instant, if the day should be stated
 * @returns {string} the phrase
 */
export function duePhrase(dueAt, now = null) {
  const d = new Date(dueAt);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const clock = `${hh}:${mm}`;
  if (now === null) return clock;

  const gap = dayGap(now, dueAt);
  if (gap === 0) return clock;
  if (gap === 1) return `tomorrow ${clock}`;
  if (gap === -1) return `yesterday ${clock}`;
  return `${DAYS[d.getDay()]} ${clock}`;
}

/**
 * Creates the work order panel.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} [options] options
 * @param {(id: string, status: string) => void} [options.onAdvance] a lifecycle action
 * @returns {{update: (jobs: ReadonlyArray<object>, context: object) => void}} the panel
 */
export function createWorkOrderPanel(mount, { onAdvance } = {}) {
  mount.classList.add('work-orders');

  /**
   * Builds one job row.
   * @param {object} wo the work order
   * @param {object} context the render context
   * @returns {HTMLElement} the row
   */
  function row(wo, context) {
    const item = document.createElement('li');
    item.className = 'work-order';
    item.dataset.status = wo.status;
    item.dataset.id = wo.id;
    const late = isOverdue(wo, context.now);
    if (late) item.dataset.overdue = 'true';

    const head = document.createElement('div');
    head.className = 'work-order__head';

    const id = document.createElement('span');
    id.className = 'work-order__id mono';
    id.textContent = wo.id.toUpperCase();

    // THE WORD, NOT ONLY THE TINT. DoD 5, and a work order's status is exactly the kind
    // of thing a projector flattens into an indistinguishable grey.
    const status = document.createElement('span');
    status.className = 'work-order__status';
    status.textContent = statusWords(wo.status);

    head.append(id, status);

    const summary = document.createElement('p');
    summary.className = 'work-order__summary';
    summary.textContent = wo.summary;

    const trade = document.createElement('p');
    trade.className = 'work-order__trade';
    trade.textContent = `${tradeLabel(wo.trade)} · ${wo.crew} · `
      + `${priorityLabel(wo.priority)}`;

    const parts = document.createElement('p');
    parts.className = 'work-order__parts';
    parts.textContent = partsPhrase(wo.parts);

    const due = document.createElement('p');
    due.className = 'work-order__due mono';
    due.textContent = wo.status === WORK_ORDER_STATUS.CLOSED
      ? `Closed ${duePhrase(wo.closedAt ?? wo.dueAt, context.now)}`
      : `${late ? 'Overdue — was due' : 'Due'} ${duePhrase(wo.dueAt, context.now)}`;

    item.append(head, summary, trade, parts, due);

    // THE ALARM IT CAME FROM, AS A REFERENCE AND NOTHING MORE. Following it is a human
    // act; no control here reaches it, and closing this job will not move it.
    if (wo.raisedFrom) {
      const from = document.createElement('p');
      from.className = 'work-order__from';
      from.textContent = 'Raised against an alarm. Closing this job does not clear it.';
      item.append(from);
    }

    if (wo.scripted) {
      const note = document.createElement('p');
      note.className = 'work-order__scripted';
      note.textContent = 'Part of the demonstration scenario — raised overnight, before '
        + 'the first screen.';
      item.append(note);
    }

    const trail = document.createElement('p');
    trail.className = 'work-order__trail mono';
    // Roles, never names. The last entry is the one that matters on screen.
    const last = wo.history[wo.history.length - 1];
    trail.textContent = `${statusWords(last.status)} by ${last.actor}`;
    item.append(trail);

    const actions = context.nextFor(wo.id);
    if (actions.length > 0 && onAdvance) {
      const bar = document.createElement('div');
      bar.className = 'work-order__actions';
      for (const next of actions) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn--quiet';
        b.dataset.action = next;
        b.textContent = ACTION_LABEL[next] ?? statusWords(next);
        b.setAttribute(
          'aria-label',
          `${ACTION_LABEL[next] ?? statusWords(next)} work order ${wo.id}`,
        );
        b.addEventListener('click', () => onAdvance(wo.id, next));
        bar.append(b);
      }
      item.append(bar);
    }

    return item;
  }

  return {
    /**
     * Renders the jobs at a room.
     *
     * @param {ReadonlyArray<object>} jobs the work orders
     * @param {object} context the render context
     * @param {number} context.now the demo instant
     * @param {(id: string) => ReadonlyArray<string>} context.nextFor allowed transitions
     * @returns {void}
     */
    update(jobs, context) {
      mount.replaceChildren();

      const heading = document.createElement('p');
      heading.className = 'room-panel__section';
      heading.textContent = 'Work orders';
      mount.append(heading);

      if (!jobs || jobs.length === 0) {
        // AN EMPTY STATE SAYS WHAT IT MEANS. It does not print 0.
        const empty = document.createElement('p');
        empty.className = 'room-panel__empty';
        empty.textContent = 'No work orders at this room. A condition above can raise '
          + 'one; nothing raises one by itself.';
        mount.append(empty);
        return;
      }

      const list = document.createElement('ul');
      list.className = 'work-orders__list';
      for (const wo of jobs) list.append(row(wo, context));
      mount.append(list);
    },
  };
}
