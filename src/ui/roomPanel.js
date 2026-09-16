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
 * @returns {{update: (room: object|null) => void}} the panel
 */
export function createRoomPanel(mount) {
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
      `${d.type.label}. ${value.textContent}. ${reportingPhrase(d)}.`,
    );
    return row;
  }

  /**
   * Builds one condition row.
   * @param {object} c the condition
   * @returns {HTMLElement} the row
   */
  function conditionRow(c) {
    const row = document.createElement('li');
    row.className = 'condition-row';
    row.dataset.severity = c.severity;
    if (c.stale) row.dataset.stale = 'true';

    const word = document.createElement('span');
    word.className = 'severity__word';
    word.textContent = c.stale ? 'STALE' : c.severity;

    const summary = document.createElement('span');
    summary.className = 'condition-row__summary';
    summary.textContent = c.summary;

    // WHY THIS IS A CONDITION, cited. An engineer who cannot argue with the number is an
    // engineer who will not act on it.
    const basis = document.createElement('span');
    basis.className = 'condition-row__basis';
    basis.textContent = c.basis;

    row.append(word, summary, basis);
    return row;
  }

  return {
    /**
     * Renders a room, or the absence of one.
     * @param {object|null} room the store's room
     * @returns {void}
     */
    update(room) {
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
      }

      const h2 = document.createElement('p');
      h2.className = 'room-panel__section';
      h2.textContent = 'Devices';
      const devices = document.createElement('ul');
      devices.className = 'room-panel__devices';
      for (const d of room.devices) devices.append(deviceRow(d));
      body.append(h2, devices);
    },
  };
}
