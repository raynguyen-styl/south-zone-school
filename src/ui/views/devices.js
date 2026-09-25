/**
 * devices.js — what is installed, and what each kind of device is and is judged against.
 *
 * **THIS IS THE TAB A TECHNICAL EVALUATOR OPENS SECOND.** They have believed the map; now
 * they want to know how many devices there actually are, what each one is compared against,
 * where that limit comes from, and what happens when one dies. Two panels answer it: every
 * device, installed; and every type, with its limits.
 *
 * **A STALE DEVICE STATES ITS MISSED-REPORT COUNT AND NEVER A VALUE.** Not the last reading
 * in grey, not a zero, not a dash that could be read as one. A figure on screen is read as a
 * measurement however it is labelled, so the only safe thing beside a silent sensor is
 * nothing at all — and a count of how many reports it has missed.
 *
 * **A TYPE LOOKS LIKE ITS DEVICES.** The installed list's groups and the catalogue's rows
 * carry the mark the room plan draws for a device of that type — its icon, in a ring of the
 * worst status among them, with the same count badges — so one mark means one thing across
 * the product.
 *
 * **TYPES AND THEIR LIMITS ARE ONE CATALOGUE.** Two tables about the same twelve things made
 * a reader look a type up twice. A type opens its detail: what it measures, where it goes,
 * the decision it enables, and every limit it is judged against, read-only and with its
 * published basis — a limit traceable to a standard is what makes an alarm defensible, and a
 * limit somebody typed into a box is not.
 *
 * **NO TOPIC ON A ROW OR IN A DETAIL.** The ordering rule inside a topic is load-bearing and
 * an integrator will ask about it, so the contract is stated once, closed, at the head of the
 * catalogue — the sheet the integrator reads.
 *
 * @module ui/views/devices
 */

import {
  DOMAINS, ROLLUP_WILDCARD, SENSOR_TYPES, TELEMETRY_PATTERN, sensorTypeById,
} from '../../data/taxonomy.js';
import {
  metricsFor, RULE_NOTES, stateSeverity, thresholdsFor,
} from '../../data/thresholds.js';
import { ROOM_KINDS } from '../../data/registry.js';
import { campusById } from '../../data/roster.js';
import { STATUS, STATUS_RANK, STATUS_WORDS } from '../../platform/rollup.js';
import { deviceDetail } from '../deviceDetail.js';
import { deviceMark } from '../deviceMark.js';
import { createScope } from '../scope.js';

/** The panels inside this working area. */
const PANELS = Object.freeze([
  Object.freeze({ id: 'installed', label: 'Installed', hint: 'Every device, and what it reads' }),
  Object.freeze({ id: 'types', label: 'Types', hint: 'The twelve, where each goes, and every limit' }),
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

  // **WHICH SCHOOL — FOR THE INSTALLED LIST ONLY.** The same selection as the Dashboard's,
  // so the question has one answer across the product; it sits beside the list it narrows,
  // because a type's limits do not depend on a school.
  const scope = createScope({
    doc, store, selection, select,
  });

  // THE CONTRACT OUTLIVES A REPAINT. Reports arrive every few seconds; a disclosure rebuilt on
  // each one would snap shut under the evaluator reading it.
  const contract = topicContract(doc);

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
    button.addEventListener('click', () => select({ panel: panel.id, inspect: null }));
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
    else renderTypes();
  }

  /**
   * Every installed device of the given schools, with its status.
   * @param {string[]} schools the schools
   * @returns {Array<object>} the rows
   */
  function installedRows(schools) {
    const rows = [];
    for (const campusId of schools) {
      const registry = store.registryOf(campusId);
      if (!registry) continue;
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
    return rows;
  }

  // --- installed -----------------------------------------------------------------

  /** Every device in the scope. */
  function renderInstalled() {
    scope.render();
    const schools = scope.scoped();
    if (schools.length === 0) {
      const empty = heading(doc, 'Nothing installed', 'No school is onboarded.');
      empty.appendChild(scope.element);
      body.appendChild(empty);
      return;
    }

    const rows = installedRows(schools);
    const needing = rows.filter((r) => r.status !== STATUS.NORMAL);
    const where = schools.length === 1 ? campusById(schools[0]).name : `${schools.length} schools`;
    const head = heading(
      doc,
      `${rows.length} devices · ${where}`
      + (needing.length === 0 ? '' : ` · ${needing.length} need attention, listed first`),
      needing.length === 0 ? 'All reporting normally.' : '',
    );
    body.appendChild(head);

    // The scope and the filter act on the list this heading names, so they sit at its end.
    const actions = doc.createElement('div');
    actions.className = 'devices__filter';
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
    actions.append(scope.element, toggle);
    head.appendChild(actions);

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
          groupHost.appendChild(typeHead(doc, type, null, select));
          continue;
        }
        groupHost.appendChild(typeHead(doc, type, summarise(mine), select));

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

  // --- the catalogue ---------------------------------------------------------------

  /** Every type, grouped by domain, and the detail of the one opened. */
  function renderTypes() {
    const s = selection();
    const openId = SENSOR_TYPES.some((t) => t.id === s.inspect) ? s.inspect : SENSOR_TYPES[0].id;
    const rows = installedRows(store.schools());
    const schools = store.schools().length;

    body.appendChild(heading(
      doc,
      'Sensor types',
      `${SENSOR_TYPES.length} types · ${DOMAINS.length} domains · installed counts across `
      + `${schools === 1 ? 'the onboarded school' : `all ${schools} onboarded schools`}`,
    ));
    body.appendChild(contract);

    const layout = doc.createElement('div');
    layout.className = 'typeCatalogue';
    body.appendChild(layout);

    const list = doc.createElement('nav');
    list.className = 'typeCatalogue__list';
    list.setAttribute('aria-label', 'Sensor types');
    layout.appendChild(list);

    for (const domain of DOMAINS) {
      const section = doc.createElement('section');
      section.className = 'typeCatalogue__domain';
      const h = doc.createElement('h3');
      h.className = 'typeCatalogue__domainName';
      h.textContent = domain.label;
      h.title = domain.question;
      section.appendChild(h);
      const items = doc.createElement('ul');
      items.className = 'typeCatalogue__items';
      for (const type of SENSOR_TYPES.filter((t) => t.domain === domain.id)) {
        const mine = rows.filter((r) => r.device.type === type.id);
        const summary = summarise(mine);
        const li = doc.createElement('li');
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'typeCatalogue__item';
        button.dataset.type = type.id;
        button.setAttribute('aria-current', String(type.id === openId));
        button.append(deviceMark(doc, {
          typeId: type.id, status: summary?.status ?? STATUS.NO_DATA, counts: summary,
        }));
        const words = doc.createElement('span');
        words.className = 'typeCatalogue__words';
        words.append(
          text(doc, 'typeCatalogue__name', type.label),
          text(doc, 'typeCatalogue__measures', type.measures),
        );
        button.append(words, text(
          doc,
          'typeCatalogue__count',
          // ZERO IS NEVER PRINTED AS A NUMBER.
          mine.length === 0 ? 'none installed' : `${mine.length} installed`,
        ));
        button.setAttribute('aria-label', `${type.label}. ${mine.length === 0 ? 'None installed' : `${mine.length} installed`}`
          + `${summary ? `, ${STATUS_WORDS[summary.status]}` : ''}. Open its detail.`);
        button.addEventListener('click', () => select({ inspect: type.id }));
        li.appendChild(button);
        items.appendChild(li);
      }
      section.appendChild(items);
      list.appendChild(section);
    }

    layout.appendChild(typeDetail(doc, {
      type: sensorTypeById(openId),
      rows: rows.filter((r) => r.device.type === openId),
      store,
      select,
    }));
  }

  render();
  return { render, destroy() { host.classList.remove('devices'); } };
}

/* ------------------------------------------------------------------ pieces */

/**
 * The worst status and the open counts over a set of rows, or null for none.
 * @param {Array<{status: string}>} rows the rows
 * @returns {{status: string, critical: number, stale: number, warning: number, normal: number, waiting: number, total: number}|null} the summary
 */
function summarise(rows) {
  if (rows.length === 0) return null;
  const count = (st) => rows.filter((r) => r.status === st).length;
  const status = rows.reduce(
    (w, r) => (rank(r.status) > rank(w) ? r.status : w),
    rows[0].status,
  );
  return {
    status,
    critical: count(STATUS.CRITICAL),
    stale: count(STATUS.STALE),
    warning: count(STATUS.WARNING),
    normal: count(STATUS.NORMAL),
    waiting: count(STATUS.NO_DATA),
    total: rows.length,
  };
}

/**
 * The topic contract, once, closed until it is asked for.
 *
 * **ITS ORDERING RULE IS LOAD-BEARING** — a topic names its school and building before its
 * sensor type, which is why the portfolio consumes the estate through one subscription
 * instead of forty-eight integrations — and an integrator will ask about it. A closed
 * disclosure is not in the document text until it is opened, so no operator surface prints
 * the transport. `qa/no-rendered-topics.mjs` proves both halves.
 *
 * @param {Document} doc the document
 * @returns {HTMLDetailsElement} the disclosure
 */
function topicContract(doc) {
  const contract = doc.createElement('details');
  contract.className = 'typeCatalogue__contract';
  const summary = doc.createElement('summary');
  summary.textContent = 'Topic contract';
  contract.appendChild(summary);
  const pattern = doc.createElement('p');
  pattern.className = 'typeCatalogue__pattern';
  pattern.textContent = TELEMETRY_PATTERN;
  contract.appendChild(pattern);
  const rule = doc.createElement('p');
  rule.className = 'typeCatalogue__contractNote';
  rule.textContent = 'School and building come before the sensor type, which is what lets the '
    + `whole estate be consumed through one subscription, ${ROLLUP_WILDCARD}, instead of one `
    + 'integration per school. Payload: an envelope carrying the device id, its room, its type, '
    + 'its values, its missed-report count and the quality of the reading.';
  contract.appendChild(rule);
  return contract;
}

/**
 * One type's detail: what it is, where it goes, how it is judged.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the detail
 */
function typeDetail(doc, {
  type, rows, store, select,
}) {
  const summary = summarise(rows);
  const card = doc.createElement('section');
  card.className = 'typeDetail';
  card.setAttribute('aria-label', `${type.label}, detail`);

  const head = doc.createElement('header');
  head.className = 'typeDetail__head';
  head.append(deviceMark(doc, {
    typeId: type.id, status: summary?.status ?? STATUS.NO_DATA, counts: summary,
  }));
  const titles = doc.createElement('div');
  const name = doc.createElement('h3');
  name.className = 'typeDetail__name';
  name.textContent = type.label;
  const domain = DOMAINS.find((d) => d.id === type.domain);
  titles.append(name, text(doc, 'typeDetail__domain', domain ? domain.label : ''));
  head.appendChild(titles);
  card.appendChild(head);

  const decision = doc.createElement('p');
  decision.className = 'typeDetail__decision';
  decision.textContent = type.decision;
  card.appendChild(decision);

  const rooms = ROOM_KINDS.filter((k) => k.types.includes(type.id)).map((k) => k.label);
  const facts = [
    ['Measures', type.measures],
    [type.kind === 'discrete' ? 'States' : 'Unit', type.unit || (type.states ? type.states.join(' / ') : '—')],
    ['Reports every', `${Math.round(type.expectedIntervalMs / 60000)} min`],
    // COUNTED IN REPORTS, NEVER IN TIME — the whole of criterion 3, stated where an
    // integrator reads it.
    ['Silent after', `${type.staleAfterMissed} missed reports`],
    ['Installed in', rooms.length === 0 ? 'not placed in any room kind' : rooms.join(', ')],
    ['Installed', summary ? installedWords(summary) : 'none at the onboarded schools'],
  ];
  const dl = doc.createElement('dl');
  dl.className = 'typeDetail__facts';
  for (const [term, value] of facts) {
    const dt = doc.createElement('dt');
    dt.textContent = term;
    const dd = doc.createElement('dd');
    dd.textContent = value;
    dl.append(dt, dd);
  }
  card.appendChild(dl);

  if (type.privacyNote) {
    const privacy = doc.createElement('p');
    privacy.className = 'typeDetail__privacy';
    privacy.textContent = type.privacyNote;
    card.appendChild(privacy);
  }

  // --- the limits, read-only ----------------------------------------------------------
  const limitsHead = doc.createElement('h4');
  limitsHead.className = 'typeDetail__subhead';
  limitsHead.textContent = type.kind === 'discrete' ? 'How each state is judged' : 'Limits it is judged against';
  card.appendChild(limitsHead);
  const why = doc.createElement('p');
  why.className = 'typeDetail__note';
  why.textContent = 'Read-only, deliberately: a limit traceable to a published standard is what '
    + 'makes an alarm defensible. Every figure carries where it came from.';
  card.appendChild(why);
  card.appendChild(type.kind === 'discrete'
    ? stateTable(doc, type)
    : limitTable(doc, type, rows, store));

  if (rows.length > 0) {
    const go = doc.createElement('button');
    go.type = 'button';
    go.className = 'linkButton typeDetail__go';
    go.textContent = `See the ${rows.length} installed`;
    go.addEventListener('click', () => select({ panel: 'installed', inspect: null }));
    card.appendChild(go);
  }
  return card;
}

/**
 * How many are installed and in what state, in words. Zero is never printed.
 * @param {object} summary the summary
 * @returns {string} the words
 */
function installedWords(summary) {
  const parts = [
    summary.critical ? `${summary.critical} critical` : null,
    summary.stale ? `${summary.stale} not reporting` : null,
    summary.warning ? `${summary.warning} warning` : null,
    summary.normal ? `${summary.normal} normal` : null,
    summary.waiting ? `${summary.waiting} with no report yet` : null,
  ].filter(Boolean);
  return `${summary.total} · ${parts.join(', ')}`;
}

/**
 * A discrete type's declared states and the severity each is judged at.
 * @param {Document} doc the document
 * @param {object} type the sensor type
 * @returns {HTMLElement} the table
 */
function stateTable(doc, type) {
  const table = doc.createElement('table');
  table.className = 'thresholdTable';
  table.appendChild(header(doc, ['State', 'Judged as']));
  for (const state of type.states) {
    const severity = stateSeverity(type.id, state);
    const tr = doc.createElement('tr');
    const td = doc.createElement('td');
    td.textContent = state.replace(/-/g, ' ');
    const judged = doc.createElement('td');
    const word = doc.createElement('span');
    word.className = 'stateWord';
    word.dataset.status = severity;
    word.textContent = STATUS_WORDS[severity];
    judged.appendChild(word);
    tr.append(td, judged);
    table.appendChild(tr);
  }
  return table;
}

/**
 * A measured type's limits, metric by metric.
 *
 * **A LIMIT THAT DEPENDS ON THE DEVICE IS SHOWN FOR THE DEVICES INSTALLED.** A circuit's
 * warning is a share of its own rating and a room's crowding limit is its own capacity, so a
 * single figure would be a figure for no device in particular. Those rows state the range the
 * installed devices are actually judged at, and the basis of one of them.
 *
 * @param {Document} doc the document
 * @param {object} type the sensor type
 * @param {Array<object>} rows the installed devices of this type
 * @param {object} store the store
 * @returns {HTMLElement} the table
 */
function limitTable(doc, type, rows, store) {
  const table = doc.createElement('table');
  table.className = 'thresholdTable';
  table.appendChild(header(doc, ['Metric', 'Warning', 'Alarm', 'Clears at', 'Authority', 'Basis']));
  // A TYPE JUDGED BY A RULE, NOT BY A THRESHOLD, says so in one row, in the rule's own words.
  if (RULE_NOTES[type.id]) {
    table.appendChild(row(doc, [
      metricsFor(type.id).map((m) => m.replace(/_/g, ' ')).join(' · '), '—', '—', '—', 'operational',
      RULE_NOTES[type.id],
    ]));
    return table;
  }
  for (const metric of metricsFor(type.id)) {
    const label = metric.replace(/_/g, ' ');
    let fixed = null;
    let informational = false;
    try {
      fixed = thresholdsFor(type.id, { metric });
    } catch (err) {
      informational = !/requires|ratedW|capacity/i.test(String(err.message));
    }
    if (fixed) {
      table.appendChild(row(doc, [
        label, `${fixed.warn} ${fixed.unit}`, `${fixed.alarm} ${fixed.unit}`,
        `${fixed.clear} ${fixed.unit}`, fixed.authority, fixed.basis,
      ]));
      continue;
    }
    if (informational) {
      // A metric with no threshold is informational, and the table says so rather than
      // leaving a blank row that reads like a missing limit.
      table.appendChild(row(doc, [
        label, 'informational', '—', '—', '—',
        'Reported and shown, never judged. Inventing a limit for it would be inventing a number.',
      ]));
      continue;
    }
    const per = rows.map((r) => {
      const registry = store.registryOf(r.device.campusId);
      const room = registry?.rooms.find((x) => x.id === r.device.roomId);
      try {
        return thresholdsFor(type.id, { metric, ratedW: r.device.ratedW, capacity: room?.capacity });
      } catch {
        return null;
      }
    }).filter(Boolean);
    if (per.length === 0) {
      table.appendChild(row(doc, [
        label, 'set per device', '—', '—', '—',
        'This limit is derived from each device’s own rating or its room’s capacity, and none is installed.',
      ]));
      continue;
    }
    const span = (key) => {
      const values = per.map((t) => t[key]);
      const lo = Math.min(...values);
      const hi = Math.max(...values);
      return lo === hi ? `${lo} ${per[0].unit}` : `${lo}–${hi} ${per[0].unit}`;
    };
    table.appendChild(row(doc, [
      label, span('warn'), span('alarm'), span('clear'), per[0].authority,
      `Per device, across the ${per.length} installed. For example: ${per[0].basis}`,
    ]));
  }
  return table;
}

/**
 * One device's row.
 * @param {Document} doc the document
 * @param {object} r the row's data
 * @param {Function} select changes the selection
 * @param {Function} onInspect opens the device's detail
 * @returns {HTMLElement} the row
 */
function deviceRow(doc, r, select, onInspect) {
  const type = sensorTypeById(r.device.type);
  const tr = doc.createElement('tr');
  tr.dataset.status = r.status;

  // The type is the group's heading, so the row does not repeat it.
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

  // THE SEVERITY WORD, NOT A PLAIN CELL — the same word the panel prints, so a reader learns
  // one mark for "critical".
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
  const detail = doc.createElement('button');
  detail.type = 'button';
  detail.className = 'linkButton';
  detail.textContent = 'Detail';
  detail.setAttribute(
    'aria-label',
    `Detail of the ${type.label} in ${r.room?.label ?? r.device.roomId}`,
  );
  detail.addEventListener('click', () => onInspect(r));
  action.appendChild(detail);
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
 * One sensor type's heading in the installed list: its mark, its measure and its count.
 *
 * @param {Document} doc the document
 * @param {object} type the sensor type
 * @param {object|null} summary the group's summary, or null for none installed
 * @param {Function} select changes the selection
 * @returns {HTMLElement} the heading
 */
function typeHead(doc, type, summary, select) {
  const box = doc.createElement('div');
  box.className = 'typeHead';
  if (summary === null) box.dataset.empty = 'true';

  const words = doc.createElement('div');
  words.className = 'typeHead__words';
  const name = doc.createElement('h3');
  name.className = 'typeHead__name';
  name.textContent = type.label;
  const measures = doc.createElement('p');
  measures.className = 'typeHead__measures';
  measures.textContent = type.measures;
  words.append(name, measures);

  const end = doc.createElement('div');
  end.className = 'typeHead__end';
  const n = doc.createElement('span');
  n.className = 'typeHead__count';
  // ZERO IS NEVER PRINTED AS A NUMBER. A type with nothing installed says so in words.
  n.textContent = summary === null ? 'none installed' : `${summary.total} installed`;
  const about = doc.createElement('button');
  about.type = 'button';
  about.className = 'linkButton';
  about.textContent = 'About this type';
  about.addEventListener('click', () => select({ panel: 'types', inspect: type.id }));
  end.append(n, about);

  box.append(
    deviceMark(doc, { typeId: type.id, status: summary?.status ?? STATUS.NO_DATA, counts: summary }),
    words,
    end,
  );
  return box;
}

/**
 * An empty state that says what it means.
 * @param {Document} doc the document
 * @param {string} content what it means
 * @returns {HTMLElement} the note
 */
function emptyLine(doc, content) {
  const p = doc.createElement('p');
  p.className = 'empty';
  p.textContent = content;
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

/** @param {Document} doc the document @param {string} className the class @param {string} content the text @returns {HTMLElement} the span */
function text(doc, className, content) {
  const el = doc.createElement('span');
  el.className = className;
  el.textContent = content;
  return el;
}

/**
 * How a status orders. Worst first, from the roll-up's own ordering.
 * @param {string} status the status
 * @returns {number} the rank
 */
function rank(status) {
  return STATUS_RANK[status] ?? -1;
}

export { PANELS };
