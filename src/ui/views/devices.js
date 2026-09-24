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
 * **THE LIST IS GROUPED BY SENSOR TYPE, AND THAT IS THE ARGUMENT.** One flat table of
 * everything answers *how many devices*. Twelve groups with their counts answer *twelve
 * types, and here is where each one goes* — which is the claim the buyer came to check. The
 * glyph and the measure come off the taxonomy, so a thirteenth type cannot appear here
 * without appearing there.
 *
 * **NO TOPIC ON A ROW.** A column of topic strings across an entire estate is the transport
 * rendered as furniture. The ordering rule inside a topic is genuinely load-bearing and an
 * integrator will ask about it, so it is in each device's own detail, behind a disclosure
 * labelled as integration detail — on the screen the person who asked will open.
 *
 * **THRESHOLDS ARE READ-ONLY AND CARRY THEIR AUTHORITY.** They are not editable in this
 * build and the screen says why: a limit traceable to a published standard is the thing that
 * makes an alarm defensible, and a limit somebody typed into a box is not.
 *
 * @module ui/views/devices
 */

import { DOMAINS, SENSOR_TYPES, sensorTypeById } from '../../data/taxonomy.js';
import { deviceDetail } from '../deviceDetail.js';
import { metricsFor, thresholdsFor } from '../../data/thresholds.js';
import { ROOM_KINDS } from '../../data/registry.js';
import { campusById } from '../../data/roster.js';
import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';
import { reportsRemaining } from '../../platform/staleness.js';
import { ROLLUP_WILDCARD, TELEMETRY_PATTERN } from '../../data/taxonomy.js';
import { createScope } from '../scope.js';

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
export function mountDevices(host, {
  doc, store, selection, select, send,
}) {
  host.replaceChildren();
  host.classList.add('devices');

  const tabs = doc.createElement('div');
  tabs.className = 'ops__panels';
  tabs.setAttribute('role', 'tablist');
  host.appendChild(tabs);

  // **WHICH SCHOOL.** All of them, or the one open on the dashboard — the same selection,
  // so the question has one answer across the product.
  const scope = createScope({
    doc, store, selection, select,
  });
  tabs.appendChild(scope.element);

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
    // The hint is a tooltip and an accessible name, not a second line of standing text.
    button.title = panel.hint;
    button.setAttribute('aria-label', `${panel.label}. ${panel.hint}`);
    button.addEventListener('click', () => select({ panel: panel.id }));
    tabs.appendChild(button);
  }

  /** Repaints. */
  function render() {
    const active = panelId();
    scope.render();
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

  /** Every device in the scope. */
  function renderInstalled() {
    const schools = scope.scoped();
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
    const where = schools.length === 1 ? campusById(schools[0]).name : `${schools.length} schools`;
    const head = heading(
      doc,
      `${rows.length} devices · ${where}`
      + (needing.length === 0 ? '' : ` · ${needing.length} need attention, listed first`),
      needing.length === 0 ? 'All reporting normally.' : '',
    );
    body.appendChild(head);

    // The filter acts on the list this heading names, so it sits at the end of the heading.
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
    head.appendChild(filter);

    const groupHost = doc.createElement('div');
    groupHost.className = 'typeGroups';
    body.appendChild(groupHost);

    /** Redraws the groups. */
    function draw() {
      groupHost.replaceChildren();
      const shown = (only ? needing : rows)
        .sort((a, b) => rank(b.status) - rank(a.status));

      // THE FILTER NEVER PRINTS A ZERO. An empty filtered list says what it means.
      if (shown.length === 0) {
        groupHost.appendChild(emptyLine(
          doc,
          'Nothing needs attention. Every installed device is reporting within its limits.',
        ));
        return;
      }

      // **GROUPED BY TYPE, IN THE TAXONOMY'S OWN ORDER.** Not by count, and not
      // alphabetically: the taxonomy's order groups the types by the domain each one serves,
      // which is the order the rest of the product argues in.
      for (const type of SENSOR_TYPES) {
        const mine = shown.filter((r) => r.device.type === type.id);
        // A TYPE WITH NOTHING INSTALLED SAYS SO RATHER THAN PRINTING A ZERO — but only when
        // nothing is being filtered out, because under a filter "none" would be about the
        // filter rather than about the estate.
        if (mine.length === 0) {
          if (only) continue;
          groupHost.appendChild(typeHead(doc, type, null));
          continue;
        }
        groupHost.appendChild(typeHead(doc, type, mine.length));

        const table = doc.createElement('table');
        table.className = 'deviceTable';
        table.appendChild(header(doc, [
          'School', 'Room', 'Reading', 'State', 'Reporting', '',
        ]));
        for (const r of mine) table.appendChild(deviceRow(doc, r, select, openDetail));
        groupHost.appendChild(table);
      }
    }
    draw();
  }

  /**
   * Opens one device's detail over the list.
   *
   * The same card the room panel draws, because the question a reader has about a device is
   * the same question wherever they found it.
   *
   * @param {object} r the row's data
   * @returns {void}
   */
  function openDetail(r) {
    const registry = store.registryOf(r.device.campusId);
    const existing = body.querySelector('.detail');
    if (existing) existing.remove();
    const card = deviceDetail({
      doc,
      store,
      device: r.device,
      room: r.room,
      block: registry?.blocks.find((b) => b.id === r.device.blockId),
      send,
      canSilence: true,
      onClose: () => card.remove(),
    });
    body.insertBefore(card, body.firstChild);
    card.scrollIntoView({ block: 'nearest' });
  }

  // --- the twelve types ------------------------------------------------------------

  /** The taxonomy, as the sheet handed to an integrator. */
  function renderTypes() {
    body.appendChild(heading(
      doc,
      'Sensor types',
      `${SENSOR_TYPES.length} types · ${DOMAINS.length} domains · grouped by the decision `
      + 'each one enables',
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
      'Read-only, deliberately: a limit traceable to a published standard is what makes an '
      + 'alarm defensible. Every figure carries where it came from.',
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
      'What the platform knows about itself.',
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

    // **THE TOPIC CONTRACT, ONCE, CLOSED UNTIL IT IS ASKED FOR.** Its ordering rule is
    // load-bearing — a topic names its school and building before its sensor type, which is
    // why the portfolio consumes the estate through one subscription instead of forty-eight
    // integrations — and an integrator will ask about it. This is the screen an integrator
    // opens, and a closed disclosure is not in the document text until it is opened, so no
    // operator surface prints the transport. `qa/no-rendered-topics.mjs` proves both halves.
    const contract = doc.createElement('details');
    contract.className = 'healthList__contract';
    const summary = doc.createElement('summary');
    summary.textContent = 'Topic contract';
    contract.appendChild(summary);
    const pattern = doc.createElement('p');
    pattern.className = 'healthList__pattern';
    pattern.textContent = TELEMETRY_PATTERN;
    contract.appendChild(pattern);
    const rule = doc.createElement('p');
    rule.className = 'healthList__contractNote';
    rule.textContent = 'School and building come before the sensor type, which is what lets the '
      + `whole estate be consumed through one subscription, ${ROLLUP_WILDCARD}, instead of one `
      + 'integration per school. Payload: an envelope carrying the device id, its room, its type, '
      + 'its values, its missed-report count and the quality of the reading.';
    contract.appendChild(rule);
    body.appendChild(contract);

    if (silent.length > 0) {
      const table = doc.createElement('table');
      table.className = 'deviceTable';
      table.appendChild(header(doc, [
        'School', 'Room', 'Type', 'Missed', 'Before it is declared silent',
      ]));
      for (const d of silent.sort((a, b) => b.missedReports - a.missedReports)) {
        const type = sensorTypeById(d.type);
        const registry = store.registryOf(d.campusId);
        const room = registry?.rooms.find((r) => r.id === d.roomId);
        // NAMED BY WHERE IT IS, NOT BY ITS TOPIC. A supervisor reading a health table needs
        // the room; the string that addresses it is in the device's own detail.
        table.appendChild(row(doc, [
          campusById(d.campusId).name,
          room?.label ?? d.roomId,
          type.label,
          String(d.missedReports),
          String(reportsRemaining(d.type, d.missedReports)),
        ]));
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
function deviceRow(doc, r, select, onInspect) {
  const type = sensorTypeById(r.device.type);
  const tr = doc.createElement('tr');
  tr.dataset.status = r.status;

  // The type is the group's heading now, so the row does not repeat it.
  const cells = [r.campus.name, r.room?.label ?? r.device.roomId];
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

  // THE SEVERITY WORD, NOT A PLAIN CELL. Uppercase, semibold and in its colour — the same
  // word the scene and the panel print, so a reader learns one mark for "critical".
  const state = doc.createElement('td');
  const word = doc.createElement('span');
  word.className = 'stateWord';
  word.textContent = STATUS_WORDS[r.status];
  state.appendChild(word);
  tr.appendChild(state);

  const reporting = doc.createElement('td');
  reporting.textContent = r.status === STATUS.STALE
    ? `${r.held?.missedReports ?? 0} missed`
    : (r.held ? `every ${Math.round(type.expectedIntervalMs / 60000)} min` : '—');
  tr.appendChild(reporting);

  const action = doc.createElement('td');
  action.className = 'deviceTable__actions';
  // TWO GESTURES HERE TOO: inspect it where it is, or go to it.
  if (onInspect) {
    const inspect = doc.createElement('button');
    inspect.type = 'button';
    inspect.className = 'linkButton';
    inspect.textContent = 'Detail';
    inspect.setAttribute(
      'aria-label',
      `Detail of the ${type.label} in ${r.room?.label ?? r.device.roomId}`,
    );
    inspect.addEventListener('click', () => onInspect(r));
    action.appendChild(inspect);
  }
  const open = doc.createElement('button');
  open.type = 'button';
  open.className = 'linkButton';
  open.textContent = 'Open the room';
  open.addEventListener('click', () => select({
    tab: 'dashboard',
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
 * One sensor type's heading, with its glyph, its measure and its count.
 *
 * @param {Document} doc the document
 * @param {object} type the sensor type
 * @param {number|null} count how many are installed, or null for none
 * @returns {HTMLElement} the heading
 */
function typeHead(doc, type, count) {
  const box = doc.createElement('div');
  box.className = 'typeHead';
  if (count === null) box.dataset.empty = 'true';

  const glyph = doc.createElement('span');
  glyph.className = 'typeHead__glyph';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = type.glyph;

  const words = doc.createElement('div');
  words.className = 'typeHead__words';
  const name = doc.createElement('h3');
  name.className = 'typeHead__name';
  name.textContent = type.label;
  const measures = doc.createElement('p');
  measures.className = 'typeHead__measures';
  measures.textContent = type.measures;
  words.append(name, measures);

  const n = doc.createElement('span');
  n.className = 'typeHead__count';
  // ZERO IS NEVER PRINTED AS A NUMBER. A type with nothing installed says so in words.
  n.textContent = count === null ? 'none installed' : `${count} installed`;

  box.append(glyph, words, n);
  return box;
}

/**
 * An empty state that says what it means.
 * @param {Document} doc the document
 * @param {string} text what it means
 * @returns {HTMLElement} the note
 */
function emptyLine(doc, text) {
  const p = doc.createElement('p');
  p.className = 'empty';
  p.textContent = text;
  return p;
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
