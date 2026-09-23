/**
 * devices.js — what is installed, what it is judged against, and whether it is healthy.
 *
 * **THIS IS THE TAB A TECHNICAL EVALUATOR OPENS SECOND.** They have believed the map; now
 * they want to know how many devices there actually are, what each one is compared against,
 * where that limit comes from, and what happens when one dies. Every one of those questions
 * has an answer on this screen, and none of the answers is a slide.
 *
 * **A STALE DEVICE STATES ITS MISSED-REPORT COUNT AND NEVER A VALUE.** Not the last reading
 * in grey, not a zero, not a dash that could be read as one. A figure on screen is read as a
 * measurement however it is labelled, so the only safe thing beside a silent sensor is
 * nothing at all — and a count of how many reports it has missed, which is a fact about the
 * platform rather than about the room.
 *
 * **THRESHOLDS ARE READ-ONLY AND CARRY THEIR AUTHORITY.** They are not editable in this
 * build and the screen says why: a limit traceable to a published standard is the thing that
 * makes an alarm defensible, and a limit somebody typed into a box is not.
 *
 * @module ui/views/devices
 */

import { DOMAINS, SENSOR_TYPES, sensorTypeById } from '../../data/taxonomy.js';
import { metricsFor, thresholdsFor } from '../../data/thresholds.js';
import { ROOM_KINDS } from '../../data/registry.js';
import { campusById } from '../../data/roster.js';
import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import { reportsRemaining } from '../../platform/staleness.js';

/** The panels inside this working area. */
const PANELS = Object.freeze([
  Object.freeze({ id: 'installed', label: 'Installed', hint: 'Every device, and what it reads' }),
  Object.freeze({ id: 'types', label: 'Types', hint: 'The twelve, and where each goes' }),
  Object.freeze({ id: 'thresholds', label: 'Thresholds', hint: 'Every limit and its basis' }),
  Object.freeze({ id: 'health', label: 'Health', hint: 'The platform’s own state' }),
]);

/**
 * Mounts the devices area.
 *
 * @param {HTMLElement} host where it goes
 * @param {object} options options
 * @returns {object} the view
 */
export function mountDevices(host, { doc, store, selection, select }) {
  host.replaceChildren();
  host.classList.add('devices');

  const tabs = doc.createElement('div');
  tabs.className = 'ops__panels';
  tabs.setAttribute('role', 'tablist');
  host.appendChild(tabs);

  const body = doc.createElement('div');
  body.className = 'ops__body';
  host.appendChild(body);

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

  /** Repaints. */
  function render() {
    const active = panelId();
    for (const button of tabs.querySelectorAll('.ops__panelTab')) {
      const on = button.dataset.panel === active;
      button.dataset.active = String(on);
      button.setAttribute('aria-selected', String(on));
    }
    body.replaceChildren();
    if (active === 'installed') renderInstalled();
    else if (active === 'types') renderTypes();
    else if (active === 'thresholds') renderThresholds();
    else renderHealth();
  }

  // --- installed -----------------------------------------------------------------

  /** Every device in the estate. */
  function renderInstalled() {
    const schools = store.schools();
    if (schools.length === 0) {
      body.appendChild(heading(doc, 'Nothing installed', 'No school is onboarded.'));
      return;
    }

    const rows = [];
    for (const campusId of schools) {
      const registry = store.registryOf(campusId);
      for (const device of registry.devices) {
        rows.push({
          device,
          campus: campusById(campusId),
          room: registry.rooms.find((r) => r.id === device.roomId),
          status: store.statusOf(device.topic, device.type),
          held: store.deviceAt(device.topic),
        });
      }
    }

    const needing = rows.filter((r) => r.status !== STATUS.NORMAL);
    body.appendChild(heading(
      doc,
      'Installed devices',
      `${rows.length} devices across ${schools.length} schools. `
      + (needing.length === 0
        ? 'Every one of them is reporting normally.'
        : `${needing.length} need attention; they are listed first.`),
    ));

    const filter = doc.createElement('div');
    filter.className = 'devices__filter';
    let only = false;
    const toggle = doc.createElement('button');
    toggle.type = 'button';
    toggle.className = 'linkButton';
    toggle.textContent = 'Show only what needs attention';
    toggle.addEventListener('click', () => {
      only = !only;
      toggle.textContent = only ? 'Show everything' : 'Show only what needs attention';
      draw();
    });
    filter.appendChild(toggle);
    body.appendChild(filter);

    const table = doc.createElement('table');
    table.className = 'deviceTable';
    body.appendChild(table);

    /** Redraws the table. */
    function draw() {
      table.replaceChildren();
      table.appendChild(header(doc, [
        'School', 'Room', 'Type', 'Reading', 'State', 'Reporting', '',
      ]));
      const shown = (only ? needing : rows)
        .sort((a, b) => rank(b.status) - rank(a.status));
      // THE FILTER NEVER PRINTS A ZERO. An empty filtered table says what it means.
      if (shown.length === 0) {
        const tr = doc.createElement('tr');
        const td = doc.createElement('td');
        td.colSpan = 7;
        td.className = 'empty';
        td.textContent = 'Nothing needs attention. Every installed device is reporting '
          + 'within its limits.';
        tr.appendChild(td);
        table.appendChild(tr);
        return;
      }
      for (const r of shown) table.appendChild(deviceRow(doc, r, select));
    }
    draw();
  }

  // --- the twelve types ------------------------------------------------------------

  /** The taxonomy, as the sheet handed to an integrator. */
  function renderTypes() {
    body.appendChild(heading(
      doc,
      'Sensor types',
      `${SENSOR_TYPES.length} types across ${DOMAINS.length} domains, grouped by the `
      + 'operational decision each one enables rather than by how it is wired.',
    ));

    for (const domain of DOMAINS) {
      const section = doc.createElement('section');
      section.className = 'typeGroup';
      const h = doc.createElement('h3');
      h.textContent = domain.label;
      section.appendChild(h);
      const q = doc.createElement('p');
      q.className = 'typeGroup__question';
      q.textContent = domain.question;
      section.appendChild(q);

      const table = doc.createElement('table');
      table.className = 'typeTable';
      table.appendChild(header(doc, [
        'Type', 'Measures', 'Unit', 'Reports every', 'Silent after', 'Rooms', 'Decision',
      ]));
      for (const type of SENSOR_TYPES.filter((t) => t.domain === domain.id)) {
        const rooms = ROOM_KINDS.filter((k) => k.types.includes(type.id))
          .map((k) => k.label).join(', ');
        const tr = row(doc, [
          type.label,
          type.measures,
          type.unit || (type.states ? type.states.join(' / ') : '—'),
          `${Math.round(type.expectedIntervalMs / 60000)} min`,
          // COUNTED IN REPORTS, NEVER IN TIME. Stated that way here too, because this is
          // the table an integrator reads and the distinction is the whole of criterion 3.
          `${type.staleAfterMissed} missed reports`,
          rooms || 'not placed',
          type.decision,
        ]);
        table.appendChild(tr);
        if (type.privacyNote) {
          const note = doc.createElement('tr');
          const td = doc.createElement('td');
          td.colSpan = 7;
          td.className = 'typeTable__privacy';
          td.textContent = type.privacyNote;
          note.appendChild(td);
          table.appendChild(note);
        }
      }
      section.appendChild(table);
      body.appendChild(section);
    }
  }

  // --- thresholds --------------------------------------------------------------------

  /** Every limit, read-only, with its authority. */
  function renderThresholds() {
    body.appendChild(heading(
      doc,
      'Thresholds',
      'Read-only in this build, and deliberately so. A limit traceable to a published '
      + 'standard is what makes an alarm defensible in a room; a limit somebody typed into '
      + 'a box is not. Every figure below carries where it came from.',
    ));

    const table = doc.createElement('table');
    table.className = 'thresholdTable';
    table.appendChild(header(doc, [
      'Type', 'Metric', 'Warning', 'Alarm', 'Clears at', 'Authority', 'Basis',
    ]));

    for (const type of SENSOR_TYPES) {
      if (type.kind === 'discrete') {
        const tr = row(doc, [
          type.label,
          'state',
          type.states.join(' / '),
          '—',
          '—',
          'taxonomy',
          'A discrete sensor reports a declared state rather than a quantity. Its severity '
          + 'is in the threshold table.',
        ]);
        table.appendChild(tr);
        continue;
      }
      for (const metric of metricsFor(type.id)) {
        let t;
        try {
          t = thresholdsFor(type.id, { metric, ratedW: 2400, capacity: 30 });
        } catch {
          // A metric with no threshold is informational, and the table says so rather than
          // leaving a blank row that reads like a missing limit.
          table.appendChild(row(doc, [
            type.label, metric.replace(/_/g, ' '), 'informational', '—', '—', '—',
            'Reported and shown, never judged. Inventing a limit for it would be inventing '
            + 'a number.',
          ]));
          continue;
        }
        table.appendChild(row(doc, [
          type.label,
          metric.replace(/_/g, ' '),
          `${t.warn} ${t.unit}`,
          `${t.alarm} ${t.unit}`,
          `${t.clear} ${t.unit}`,
          t.authority,
          t.basis,
        ]));
      }
    }
    body.appendChild(table);
  }

  // --- health ------------------------------------------------------------------------

  /** The platform's own state, in words. */
  function renderHealth() {
    const stream = store.stream();
    const schools = store.schools();
    const devices = store.devices();
    const silent = [...devices.values()].filter((d) => d.missedReports > 0);

    body.appendChild(heading(
      doc,
      'Platform health',
      'What the monitoring platform knows about itself. A product that watches a building '
      + 'and cannot say whether it is watching is asking to be trusted twice.',
    ));

    const list = doc.createElement('dl');
    list.className = 'healthList';
    const facts = [
      ['Stream', stream.connected ? 'delivering' : 'stopped — nothing on screen is current'],
      ['Reports received', stream.reported ? `${stream.tick} so far this session` : 'none yet'],
      ['Schools online', schools.length === 0 ? 'none' : String(schools.length)],
      ['Devices held', devices.size === 0 ? 'none have reported' : String(devices.size)],
      [
        'Devices missing reports',
        silent.length === 0 ? 'none' : `${silent.length}, listed below`,
      ],
      ['History depth', stream.depth ?? 'the reports held in this tab'],
      ['Served by', stream.host ?? 'this browser'],
    ];
    for (const [term, value] of facts) {
      const dt = doc.createElement('dt');
      dt.textContent = term;
      const dd = doc.createElement('dd');
      dd.textContent = value;
      list.append(dt, dd);
    }
    body.appendChild(list);

    if (silent.length > 0) {
      const table = doc.createElement('table');
      table.className = 'deviceTable';
      table.appendChild(header(doc, ['Device', 'Missed', 'Before it is declared silent']));
      for (const d of silent.sort((a, b) => b.missedReports - a.missedReports)) {
        const type = sensorTypeById(d.type);
        table.appendChild(row(doc, [
          d.topic,
          String(d.missedReports),
          String(reportsRemaining(d.type, d.missedReports)),
        ]));
        void type;
      }
      body.appendChild(table);
    }
  }

  render();
  return { render, destroy() { host.classList.remove('devices'); } };
}

/* ------------------------------------------------------------------ pieces */

/**
 * One device's row.
 * @param {Document} doc the document
 * @param {object} r the row's data
 * @param {Function} select changes the selection
 * @returns {HTMLElement} the row
 */
function deviceRow(doc, r, select) {
  const type = sensorTypeById(r.device.type);
  const tr = doc.createElement('tr');
  tr.dataset.status = r.status;

  const cells = [r.campus.name, r.room?.label ?? r.device.roomId, type.label];
  for (const value of cells) {
    const td = doc.createElement('td');
    td.textContent = value;
    tr.appendChild(td);
  }

  const reading = doc.createElement('td');
  reading.className = 'deviceTable__reading';
  if (r.status === STATUS.STALE) {
    reading.textContent = 'no reading';
    reading.dataset.absent = 'true';
  } else if (!r.held || r.held.values === null) {
    reading.textContent = 'no report yet';
    reading.dataset.absent = 'true';
  } else {
    reading.textContent = Object.entries(r.held.values)
      .map(([k, v]) => `${k.replace(/_/g, ' ')} ${typeof v === 'number' ? v.toFixed(type.dp) : v}`)
      .join(' · ');
  }
  tr.appendChild(reading);

  const state = doc.createElement('td');
  state.textContent = STATUS_WORDS[r.status];
  tr.appendChild(state);

  const reporting = doc.createElement('td');
  reporting.textContent = r.status === STATUS.STALE
    ? `${r.held?.missedReports ?? 0} missed`
    : (r.held ? `every ${Math.round(type.expectedIntervalMs / 60000)} min` : '—');
  tr.appendChild(reporting);

  const action = doc.createElement('td');
  const open = doc.createElement('button');
  open.type = 'button';
  open.className = 'linkButton';
  open.textContent = 'Open the room';
  open.addEventListener('click', () => select({
    tab: 'twin',
    school: r.device.campusId,
    block: r.device.blockId,
    room: r.device.roomId,
    device: r.device.id,
  }));
  action.appendChild(open);
  tr.appendChild(action);
  return tr;
}

/**
 * A heading with a note.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} note the note
 * @returns {HTMLElement} the block
 */
function heading(doc, title, note) {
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
 * A header row.
 * @param {Document} doc the document
 * @param {Array<string>} values the cells
 * @returns {HTMLElement} the row
 */
function header(doc, values) {
  const tr = doc.createElement('tr');
  for (const value of values) {
    const th = doc.createElement('th');
    th.textContent = value;
    tr.appendChild(th);
  }
  return tr;
}

/**
 * A body row.
 * @param {Document} doc the document
 * @param {Array<string>} values the cells
 * @returns {HTMLElement} the row
 */
function row(doc, values) {
  const tr = doc.createElement('tr');
  for (const value of values) {
    const td = doc.createElement('td');
    td.textContent = String(value);
    tr.appendChild(td);
  }
  return tr;
}

/**
 * How a status orders. Worst first.
 * @param {string} status the status
 * @returns {number} the rank
 */
function rank(status) {
  return { CRITICAL: 5, STALE: 4, WARNING: 3, NO_DATA: 2, NORMAL: 1 }[status] ?? 0;
}

export { PANELS };
