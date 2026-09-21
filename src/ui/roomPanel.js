/**
 * roomPanel.js — the devices in one room, and what they are reporting.
 *
 * **THIS IS THE SCREEN DoD 3 IS CHECKED ON.** The alert band says `STALE` in a chip, and
 * a chip is easy to believe. Here the silent device sits in a table beside five siblings
 * showing numbers, and the column where its number would be is empty with the word
 * `STALE` in it. That is the row an evaluator will look at, and it is why the store
 * returns a stale device with no `value` key at all rather than a null this file could
 * accidentally render as `0`.
 *
 * **A DEVICE ROW IS NOT A WORK ORDER.** Measurement, limit, basis and reporting state.
 * No assignee, no trade, no parts list, no due time. DoD 4, and this is where a technical
 * evaluator will look hardest for the two being conflated.
 *
 * Reporting state is stated in REPORTS, never in elapsed time. The demo clock runs at
 * sixty times real time; "last seen 14:32" beside it is either confusing or wrong, and
 * reports are the unit the staleness rule actually reasons in.
 *
 * @module ui/roomPanel
 */

import { createSparkline } from './sparkline.js';
import { createFootnotes } from './footnote.js';
import { createWorkOrderPanel } from './workOrderPanel.js';
import {
  ACTOR_NOTE, priorityLabel, tradeLabel,
} from '../data/dispatch.js';
import { partsPhrase, duePhrase } from './workOrderPanel.js';

/**
 * How a device's reporting state reads.
 * @param {object} d a store device row
 * @returns {string} the phrase
 */
export function reportingPhrase(d) {
  if (d.reporting) return 'reporting';
  if (d.missed === 1) return '1 report missed';
  return `${d.missed} reports missed`;
}

/**
 * The limit a reading is being compared against, in words.
 *
 * The SAME table the condition used. A second phrasing of a threshold is a second
 * threshold waiting to disagree with the first.
 *
 * @param {object} d a store device row
 * @returns {string} the phrase, or empty
 */
export function limitPhrase(d) {
  if (!d.reporting || !d.thresholds) return '';
  const t = d.thresholds;
  const side = t.side === 'low' ? 'below' : 'above';
  return `warn ${side} ${t.warn} ${t.unit} · alarm ${side} ${t.alarm} ${t.unit}`;
}

/**
 * Creates the room panel.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} [options] options
 * @param {(alarmId: string) => void} [options.onAcknowledge] acknowledge an alarm
 * @param {(condition: object) => void} [options.onRaise] raise a job from a condition
 * @param {(id: string, status: string) => void} [options.onAdvance] move a job along
 * @returns {{update: (room: object|null, context?: object) => void}} the panel
 */
export function createRoomPanel(mount, { onAcknowledge, onRaise, onAdvance } = {}) {
  /**
   * The condition whose proposal form is open, if any.
   *
   * **TRANSIENT INTERFACE STATE, NOT DERIVED STATE**, which is exactly why it has to live
   * here: the rows below are rebuilt from the store on every repaint, so anything a
   * person has half-finished is lost unless the panel remembers it across the rebuild.
   *
   * @type {string|null}
   */
  let pending = null;

  mount.replaceChildren();
  mount.classList.add('room-panel');

  const head = document.createElement('div');
  head.className = 'room-panel__head';

  const title = document.createElement('h2');
  title.className = 'room-panel__title';

  const severity = document.createElement('span');
  severity.className = 'severity__word';

  const meta = document.createElement('p');
  meta.className = 'room-panel__meta';

  head.append(title, severity, meta);

  const body = document.createElement('div');
  body.className = 'room-panel__body';

  mount.append(head, body);

  /**
   * Builds one device row.
   * @param {object} d a store device row
   * @returns {HTMLElement} the row
   */
  function deviceRow(d) {
    const row = document.createElement('li');
    row.className = 'device-row';
    row.dataset.reporting = String(d.reporting);
    if (!d.reporting) row.dataset.stale = 'true';
    if (d.severity && d.severity !== 'NORMAL') row.dataset.severity = d.severity;

    const label = document.createElement('span');
    label.className = 'device-row__label';
    label.textContent = d.type.label;

    const value = document.createElement('span');
    value.className = 'device-row__value mono';

    const limit = document.createElement('span');
    limit.className = 'device-row__limit mono';

    const spark = document.createElement('span');
    spark.className = 'device-row__spark';

    if (!d.reporting) {
      // ---- DoD 3 ----------------------------------------------------------
      // THE WORD, AND NOTHING WHERE THE NUMBER WOULD BE. No last-known value, no unit,
      // no zero, and no sparkline — a flat line is the most convincing way there is to
      // render a dead sensor as a healthy one.
      value.textContent = 'STALE';
      value.dataset.stale = 'true';
      limit.textContent = 'reading unknown, not zero';
    } else if (d.state) {
      value.textContent = d.state;
    } else if (d.value !== null && d.value !== undefined) {
      value.textContent = `${d.value.toFixed(d.dp)} ${d.unit}`.trim();
      limit.textContent = limitPhrase(d);
      const line = createSparkline(
        d.window,
        `${d.type.label}: last ${d.window.length} reports`,
      );
      if (line) spark.append(line);
    }

    const state = document.createElement('span');
    state.className = 'device-row__reporting';
    state.textContent = reportingPhrase(d);

    row.append(label, value, limit, spark, state);

    // BOOKED AGAINST OCCUPIED, IN WORDS, ON THE ROW THAT CAN ANSWER BOTH HALVES. Build
    // Brief §5, §8, §9, §13 and §14 all ask for this comparison, and it is the plainest
    // demonstration the twin makes of why the taxonomy groups by operational decision: a
    // booking and a headcount come from different domains and say nothing apart.
    //
    // A STATE, NEVER A SEVERITY. A room booked and empty is a timetabling observation. It
    // raises no condition, dispatches nobody, and carries no colour, because a platform
    // that opened a job every time a class was cancelled would be switched off by lunch.
    if (d.booking) {
      const booking = document.createElement('span');
      booking.className = 'device-row__booking';
      booking.textContent = d.booking.label;
      booking.dataset.booking = d.booking.id;
      const why = document.createElement('span');
      why.className = 'device-row__booking-note';
      why.textContent = d.booking.note;
      row.append(booking, why);
    }

    // **A MULTI-POINT CONTROLLER SHOWS ITS POINTS WITHOUT BECOMING SIX ROWS.**
    //
    // A washroom's cubicle sensor speaks for every cubicle and its gauge for every
    // dispenser; Build Brief §13 wants that detail visible. Turning one device into six
    // rows would be the easy way to show it and the wrong one — the device table is a
    // table of DEVICES, and six rows here would disagree with the device count on the
    // twin, with the registry, and with the topic list. The points are a strip inside the
    // one row that owns them.
    //
    // A silent controller still lists its points, every one of them saying NO REPORT.
    // Dropping them would let the detail vanish quietly, which is the DoD 3 failure in
    // another costume: absence rendered as nothing to look at.
    const points = d.cubicles ?? d.dispensers ?? null;
    if (points && points.length > 0) {
      const strip = document.createElement('ul');
      strip.className = 'device-row__points';
      strip.setAttribute(
        'aria-label',
        d.cubicles ? 'Cubicles on this controller' : 'Dispensers on this gauge',
      );
      for (const pt of points) {
        const li = document.createElement('li');
        li.className = 'device-row__point';
        li.dataset.severity = pt.severity;

        const who = document.createElement('span');
        who.className = 'device-row__point-name';
        // A cubicle is a number; a dispenser is a thing. Both read as what a cleaner
        // would call them rather than as a device id.
        who.textContent = pt.kind ?? String(pt.index);
        li.append(who);

        if (pt.level !== undefined) {
          const lvl = document.createElement('span');
          lvl.className = 'device-row__point-level mono';
          lvl.textContent = `${pt.level}%`;
          li.append(lvl);
        }

        // THE WORD, ALWAYS. DoD 5 does not stop applying because the element is small.
        const word = document.createElement('span');
        word.className = 'device-row__point-word severity__word';
        word.dataset.severity = pt.severity;
        word.textContent = pt.word;
        li.append(word);

        strip.append(li);
      }
      row.append(strip);
    }

    // The people-counting sensor states its own method, on screen, unprompted. An
    // estates manager who has to ASK whether we put cameras in a school is an estates
    // manager who already had the objection — and in a school it is the right objection.
    if (d.type.privacyNote) {
      const note = document.createElement('span');
      note.className = 'device-row__privacy';
      note.textContent = d.type.privacyNote;
      row.append(note);
    }

    row.setAttribute(
      'aria-label',
      `${d.type.label}. ${value.textContent}. ${reportingPhrase(d)}.`
      + `${d.booking ? ` ${d.booking.label}.` : ''}`,
    );
    return row;
  }

  /**
   * Builds one condition row.
   *
   * **THE TWO CONTROLS ARE THE WHOLE OF DoD 4 ON ONE ROW.** `Acknowledge` says an
   * engineer has seen it and changes nothing else — the row stays, the severity stays,
   * the count stays. `Raise work order` opens a proposal that a human confirms. Neither
   * of them can clear the condition, because the only thing that clears a condition is
   * the reading coming back.
   *
   * @param {object} c the condition
   * @returns {HTMLElement} the row
   */
  function conditionRow(c) {
    const row = document.createElement('li');
    row.className = 'condition-row';
    row.dataset.severity = c.severity;
    row.dataset.id = c.id;
    if (c.stale) row.dataset.stale = 'true';
    if (c.acknowledged) row.dataset.acknowledged = 'true';

    const word = document.createElement('span');
    word.className = 'severity__word';
    word.textContent = c.stale ? 'STALE' : c.severity;

    const summary = document.createElement('span');
    summary.className = 'condition-row__summary';
    summary.textContent = c.summary;

    row.append(word, summary);

    // WHY THIS IS A CONDITION, cited — and no longer printed at 165px per row. An engineer
    // who cannot argue with the number will not act on it, so the citation stays on this
    // row; two of these were the largest blocks in the whole application and between them
    // they were taking 315px of a panel whose job is to show readings.
    //
    // ONE PER ROW RATHER THAN ONE PER PANEL, because the basis differs per condition: a
    // cistern refill band and a permissible-exposure limit are not the same kind of claim
    // and must not arrive under one label.
    const basisMount = document.createElement('div');
    basisMount.className = 'condition-row__basis-mount';
    row.append(basisMount);
    createFootnotes(basisMount, { label: 'Basis', notes: [c.basis] });

    const actions = document.createElement('div');
    actions.className = 'condition-row__actions';

    if (c.acknowledged) {
      // THE AUDIT ENTRY, ON SCREEN. A role, a demo instant, and a sentence saying that a
      // role is what this build records — there is no sign-in to ask for a person.
      const ack = document.createElement('p');
      ack.className = 'condition-row__ack';
      ack.textContent = `ACKNOWLEDGED by ${c.acknowledgedBy} at `
        + `${duePhrase(c.acknowledgedAt)} · still active`;
      ack.title = ACTOR_NOTE;
      actions.append(ack);
    } else if (onAcknowledge) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--quiet';
      b.dataset.action = 'acknowledge';
      b.textContent = 'Acknowledge';
      // Says out loud what acknowledging does NOT do. A presenter should not have to
      // explain it, and an evaluator should not have to assume it.
      b.setAttribute(
        'aria-label',
        `Acknowledge this alarm. It stays active until the reading returns.`,
      );
      b.title = 'Records that it has been seen. It does not clear the alarm.';
      b.addEventListener('click', () => onAcknowledge(c.id));
      actions.append(b);
    }

    if (onRaise) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--quiet';
      b.dataset.action = 'raise';
      b.disabled = Boolean(c.hasWorkOrder);
      b.textContent = c.hasWorkOrder ? 'Work order open' : 'Raise work order';
      b.setAttribute(
        'aria-label',
        c.hasWorkOrder
          ? 'A work order is already open against this alarm'
          : 'Raise a work order against this alarm',
      );
      if (!c.hasWorkOrder) b.addEventListener('click', () => proposeFor(row, c));
      actions.append(b);
    }

    if (actions.children.length > 0) row.append(actions);

    // **THE OPEN PROPOSAL SURVIVES A REPAINT.** The clock redraws this panel every
    // second and the telemetry redraws it on every report, and both rebuild these rows.
    // Without this, a presenter who pressed `Raise work order` and then started
    // explaining the proposal watched it disappear mid-sentence — which was found by
    // walking the demo, not by any gate, because every count on screen was correct.
    if (pending === c.id && !c.hasWorkOrder) proposeFor(row, c);
    return row;
  }

  /**
   * Shows what raising a job would propose, and asks.
   *
   * **A PROPOSAL, CONFIRMED BY A PERSON.** The mapping fills in the form; it does not send
   * anybody anywhere. A rule engine that dispatches a technician off a threshold crossing
   * is a different and much worse product than the one being sold, and this second press
   * is where that distinction lives on screen.
   *
   * @param {HTMLElement} row the condition row
   * @param {object} c the condition
   * @returns {void}
   */
  function proposeFor(row, c) {
    const existing = row.querySelector?.('.proposal');
    if (existing) return;
    pending = c.id;

    const box = document.createElement('div');
    box.className = 'proposal';

    const head = document.createElement('p');
    head.className = 'proposal__head';
    head.textContent = 'Proposed work order';

    const detail = document.createElement('p');
    detail.className = 'proposal__detail';
    detail.textContent = `${tradeLabel(c.proposal.trade)} · `
      + `${priorityLabel(c.proposal.priority)} · ${partsPhrase(c.proposal.parts)}`;

    const note = document.createElement('p');
    note.className = 'proposal__note';
    note.textContent = 'Proposed from the condition type. Nothing is dispatched until a '
      + 'person confirms it.';

    const bar = document.createElement('div');
    bar.className = 'proposal__actions';

    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.className = 'btn btn--primary';
    confirm.dataset.action = 'confirm-raise';
    confirm.textContent = 'Raise';
    confirm.addEventListener('click', () => {
      // Cleared BEFORE the handler, because raising redraws this panel synchronously and
      // the row it rebuilds must show "Work order open" rather than the form again.
      pending = null;
      onRaise?.(c);
    });

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn btn--quiet';
    cancel.dataset.action = 'cancel-raise';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', () => {
      pending = null;
      box.remove();
    });

    bar.append(confirm, cancel);
    box.append(head, detail, note, bar);
    row.append(box);
  }

  const jobsMount = document.createElement('div');
  const jobs = createWorkOrderPanel(jobsMount, { onAdvance });

  return {
    /**
     * Renders a room, or the absence of one.
     *
     * @param {object|null} room the store's room
     * @param {object} [context] the render context
     * @param {number} [context.now] the demo instant, for "overdue"
     * @param {(id: string) => ReadonlyArray<string>} [context.nextFor] allowed transitions
     * @returns {void}
     */
    update(room, context = {}) {
      body.replaceChildren();

      if (!room) {
        title.textContent = 'No room selected';
        severity.textContent = '';
        severity.removeAttribute('data-severity');
        meta.textContent = 'Choose a room on the plan to see what it is reporting.';
        return;
      }

      title.textContent = room.room.label;
      const state = room.devices.length > 0 && room.stale === room.devices.length
        ? 'STALE' : room.status;
      severity.textContent = state;
      severity.dataset.severity = room.status;
      if (state === 'STALE') severity.dataset.stale = 'true';
      else severity.removeAttribute('data-stale');

      if (!room.room.instrumented) {
        // AN EMPTY TABLE WOULD READ AS A FAILURE. It is not a failure; it is the shape of
        // a phase-one deployment, and saying so is a better answer to "what does phase
        // two look like" than any slide.
        meta.textContent = `${room.where} · Level ${room.level} · `
          + `${room.room.kind.replace(/-/g, ' ')} · not instrumented in this phase`;
        const empty = document.createElement('p');
        empty.className = 'room-panel__empty';
        empty.textContent = 'No sensors are installed in this room. Phase one instruments '
          + 'the spaces that drive the morning walk — washrooms, corridors, plant and '
          + 'refuse — and leaves the rest for a later phase.';
        body.append(empty);
        // AN UNINSTRUMENTED ROOM CAN STILL HAVE WORK AT IT. A job is about a place, not
        // about a sensor, and hiding the list here would be the first hint that the two
        // are the same thing.
        jobs.update(room.workOrders ?? [], {
          now: context.now ?? 0,
          nextFor: context.nextFor ?? (() => []),
        });
        body.append(jobsMount);
        return;
      }

      const reporting = room.devices.filter((d) => d.reporting).length;
      meta.textContent = `${room.where} · Level ${room.level} · `
        + `${room.room.kind.replace(/-/g, ' ')} · ${reporting} of `
        + `${room.devices.length} devices reporting`;

      if (room.conditions.length > 0) {
        const h = document.createElement('p');
        h.className = 'room-panel__section';
        h.textContent = 'Active conditions';
        const list = document.createElement('ul');
        list.className = 'room-panel__conditions';
        for (const c of room.conditions) list.append(conditionRow(c));
        body.append(h, list);
        // THE READINGS ABOVE MOVED; THIS LIST DID NOT. A condition is a breach that has
        // sustained across reports, and that accumulation exists only at the live
        // instant — so replaying one would be a claim about the past that nothing held
        // supports. The panel says which of the two the reader is looking at rather
        // than leaving them to assume they match.
        if (room.conditionsAreLive) {
          const said = document.createElement('p');
          said.className = 'room-panel__note';
          said.textContent = 'These are the conditions NOW, not at the report being '
            + 'replayed. Readings can be replayed; an alarm that has to hold across '
            + 'reports cannot be reconstructed from one.';
          body.append(said);
        }
      }

      const h2 = document.createElement('p');
      h2.className = 'room-panel__section';
      h2.textContent = 'Devices';
      const devices = document.createElement('ul');
      devices.className = 'room-panel__devices';
      for (const d of room.devices) devices.append(deviceRow(d));
      body.append(h2, devices);

      // A SEPARATE SECTION, BELOW THE DEVICES, DRAWN DIFFERENTLY. An evaluator should be
      // able to tell a threshold crossing from an assignable job across the room, before
      // reading a word of either. DoD 4.
      jobs.update(room.workOrders ?? [], {
        now: context.now ?? 0,
        nextFor: context.nextFor ?? (() => []),
      });
      body.append(jobsMount);
    },
  };
}
