/**
 * analysis.js — which school first, what it would save, and where.
 *
 * **WITH EVERY SCHOOL IN SCOPE, THE TAB COMPARES SCHOOLS.** An estates manager running
 * forty-eight campuses asks *which one first*, and a stack of one chart per school cannot
 * answer it — the reader has to hold the first chart in their head while scrolling to the
 * last. So each measure is one chart with a bar per school: device status, potential saving,
 * and rooms against their timetable, each bar opening that school. The largest single
 * opportunities are named down to the room beneath them.
 *
 * **WITH ONE SCHOOL IN SCOPE, IT NAMES THE CIRCUIT.** "The estate wastes eleven per cent" is
 * a fact nobody can act on; "this corridor circuit draws in a room nobody is booked into" is
 * a work order, and the row opens the room it names.
 *
 * **THE POTENTIAL SAVING IS ON THE BAR.** Avoidable draw has its own hue and a hatch, draw in
 * a timetabled room a neutral one, and a legend names both. Status uses the severity colours
 * with their words; utilisation uses neither, because a room used differently from its
 * booking is never an alarm.
 *
 * **ENERGY FIRST, MONEY UNDER IT, AND THE RATE IS A CONTROL.** An unqualified dollar figure
 * is a quotation waiting to be misused; the same number with the rate beside it is an argument
 * the buyer can check against their own bill.
 *
 * **AVOIDED WALKING IS STATED AS TIME, NOT AS MONEY.** Converting it needs a labour rate we
 * have not been given and a claim about what the freed time is spent on.
 *
 * Every figure comes from `analysisFigures`, which reads only what the store holds.
 *
 * @module ui/views/analysis
 */

import { campusById } from '../../data/roster.js';
import { sensorTypeById } from '../../data/taxonomy.js';
import { WALK_ASSUMPTION_BRIEF, WALK_MINUTES_PER_CAMPUS } from '../../data/dispatch.js';
import { BOOKING_STATES } from '../../data/timetable.js';
import { STATUS, STATUS_RANK, STATUS_WORDS } from '../../platform/rollup.js';
import { createScope } from '../scope.js';
import { analysisFigures } from '../analysisFigures.js';
import { formatNumber, stackedBars } from '../charts.js';

/**
 * The tariff the figures start from.
 *
 * **A PLACEHOLDER, AND THE SCREEN SAYS SO.** It is in the neighbourhood of a Singapore
 * non-residential rate, which is enough for the arithmetic to be sane, and it is not the
 * buyer's rate. The control beside it exists so it can become theirs in the room.
 */
const DEFAULT_TARIFF = 0.3;

/** How many of the estate's largest opportunities are named. */
const OPPORTUNITIES = 8;

/** The status series, worst first, in the severity colours and words. */
const STATUS_SERIES = Object.freeze([
  Object.freeze({ key: STATUS.CRITICAL, label: STATUS_WORDS[STATUS.CRITICAL], token: 'status-alarm' }),
  Object.freeze({ key: STATUS.STALE, label: STATUS_WORDS[STATUS.STALE], token: 'status-stale' }),
  Object.freeze({ key: STATUS.WARNING, label: STATUS_WORDS[STATUS.WARNING], token: 'status-warn' }),
  Object.freeze({ key: STATUS.NORMAL, label: STATUS_WORDS[STATUS.NORMAL], token: 'status-ok' }),
  Object.freeze({ key: STATUS.NO_DATA, label: STATUS_WORDS[STATUS.NO_DATA], token: 'status-idle' }),
]);

/** Draw, split into what a room nobody is booked into is wasting and what is in use. */
const SAVING_SERIES = Object.freeze([
  Object.freeze({
    key: 'avoidable', label: 'Avoidable — room not timetabled', token: 'avoidable', hatch: true,
  }),
  Object.freeze({ key: 'inUse', label: 'In use — room timetabled', token: 'energy-typical' }),
]);

/** A room used differently from its booking, in neutral hues: an observation, never an alarm. */
const TIMETABLE_SERIES = Object.freeze([
  Object.freeze({
    key: 'unbooked-occupied', label: BOOKING_STATES['unbooked-occupied'].label, token: 'energy-high',
  }),
  Object.freeze({
    key: 'booked-empty', label: BOOKING_STATES['booked-empty'].label, token: 'energy-low',
  }),
]);

/**
 * Mounts the analysis area.
 *
 * @param {HTMLElement} host where it goes
 * @param {object} options options
 * @param {() => string} [options.sourceLabel] the data source's word, as the clock line states it
 * @returns {object} the view
 */
export function mountAnalysis(host, {
  doc, store, select, nowMs, selection = () => ({}), sourceLabel = () => '',
}) {
  host.replaceChildren();
  host.classList.add('analysis');

  let tariff = DEFAULT_TARIFF;

  // **WHICH SCHOOL.** A saving stated across two schools is not the saving either school's
  // estates manager asked about. The scope is the one selection the address carries.
  const scope = createScope({
    doc, store, selection, select,
  });

  // **THE TARIFF SITS INSIDE THE FIGURE IT CHANGES**, and the input outlives every repaint,
  // so what the reader typed is never thrown away by a report arriving.
  const tariffInput = doc.createElement('input');
  tariffInput.type = 'number';
  tariffInput.min = '0';
  tariffInput.step = '0.01';
  tariffInput.value = String(tariff);
  tariffInput.className = 'analysis__tariffInput';
  tariffInput.setAttribute('aria-label', 'Tariff, dollars per kWh');
  tariffInput.addEventListener('change', () => {
    const next = Number(tariffInput.value);
    if (Number.isFinite(next) && next >= 0) {
      tariff = next;
      render({ force: true });
    }
  });

  const exportButton = doc.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'linkButton analysis__export';
  exportButton.textContent = 'Export this report';
  exportButton.addEventListener('click', () => exportReport());

  const body = doc.createElement('div');
  body.className = 'analysis__body';
  host.appendChild(body);

  /** @returns {object} the figures for the scope, now */
  const figures = () => analysisFigures({ store, schools: scope.scoped(), at: new Date(nowMs()) });

  /**
   * The window every figure was drawn from, in one line.
   * @param {object} f the figures
   * @returns {string} the note
   */
  function windowNote(f) {
    const w = f.window;
    if (w.devices === 0) return 'Nothing has been reported yet.';
    const span = w.from && w.to
      ? `${new Date(w.from).toLocaleTimeString('en-SG')} to ${new Date(w.to).toLocaleTimeString('en-SG')}`
      : 'this session';
    return `${span} · ${w.reports} report${w.reports === 1 ? '' : 's'} · ${w.devices} devices`;
  }

  /** The hours a draw is priced over, from the figures the last repaint read. */
  let figuresHours = 0;
  /** @param {number} watts draw @returns {string} what it is worth over the saving day, at the tariff */
  const money = (watts) => `$${((watts / 1000) * figuresHours * tariff).toFixed(2)}`;

  /**
   * Repaints.
   *
   * **NOT WHILE THE READER IS TYPING A RATE.** A report arrives every few seconds and each one
   * repaints; rebuilding the figure under a focused field would take the field away in the
   * middle of a number. The repaint that commits the rate is forced.
   *
   * @param {{force?: boolean}} [options] options
   * @returns {void}
   */
  function render({ force = false } = {}) {
    if (!force && doc.activeElement === tariffInput) return;
    body.replaceChildren();
    scope.render();
    const schools = scope.scoped();
    const f = figures();
    figuresHours = f.totals.hours;
    const comparing = schools.length > 1;
    // NO SCHOOL YET IS A STATE, NOT AN ERROR: the first report has not described one.
    let where = 'No school has reported yet';
    if (comparing) where = `All ${schools.length} onboarded schools`;
    else if (schools.length === 1) where = campusById(schools[0]).name;

    const head = heading(doc, where, windowNote(f));
    const actions = doc.createElement('div');
    actions.className = 'analysis__actions';
    actions.append(scope.element, exportButton);
    head.appendChild(actions);
    body.appendChild(head);

    if (f.window.devices === 0) {
      body.appendChild(note(
        doc,
        'empty',
        'No reading has arrived, so there is nothing to analyse. Every figure on this tab is '
        + 'computed from readings the platform actually holds; none is extrapolated and none is '
        + 'typed.',
      ));
      return;
    }

    body.appendChild(strip(f, schools.length));
    if (comparing) renderComparison(f);
    else renderSchool(f, schools[0]);
  }

  /**
   * The five figures an operator compares, for the scope.
   * @param {object} f the figures
   * @param {number} schools how many schools are in scope
   * @returns {HTMLElement} the strip
   */
  function strip(f, schools) {
    const t = f.totals;
    const box = doc.createElement('div');
    box.className = 'analysis__strip';

    // ENERGY FIRST, MONEY UNDER IT, AND THE RATE BESIDE THE MONEY — with its control.
    const nothing = t.kWh === 0;
    const rate = doc.createElement('span');
    rate.className = 'bigFigure__rate';
    if (nothing) rate.append('Nothing to price at $', tariffInput, ' per kWh.');
    else rate.append(`${money(t.avoidableW)} at $`, tariffInput, ' per kWh — a placeholder; set yours.');
    box.appendChild(figure(doc, {
      label: 'Potential saving',
      value: nothing ? 'None' : formatNumber(t.kWh),
      unit: nothing ? '' : 'kWh',
      lines: [rate],
      qualification: nothing
        ? 'No circuit is drawing in a room the timetable says is empty.'
        : `Draw in rooms the timetable says are empty, over a ${t.hours}-hour school day. A `
          + 'snapshot, not an annual figure.',
      tone: 'avoidable',
    }));

    box.appendChild(figure(doc, {
      label: 'Avoidable share of draw',
      // NONE, NOT A ZERO: a share of nothing, or of nothing avoidable, says so in words.
      value: t.share ? formatNumber(t.share * 100) : 'None',
      unit: t.share ? '%' : '',
      qualification: t.share === null
        ? 'No circuit has reported a draw yet.'
        : `${formatNumber(t.avoidableW)} W of ${formatNumber(t.drawW)} W circuit draw now.`,
      tone: 'avoidable',
    }));

    box.appendChild(figure(doc, {
      label: 'Rooms off their timetable',
      value: t.roomsOff === 0 ? 'None' : String(t.roomsOff),
      qualification: t.countedRooms === 0
        ? 'No counted room has reported yet.'
        : `${t.busier} in use, not booked · ${t.emptier} booked, nobody in it — of `
          + `${t.countedRooms} counted rooms. An observation, never an alarm.`,
    }));

    box.appendChild(figure(doc, {
      label: 'Refills and bins due',
      value: t.refills + t.bins === 0 ? 'None' : String(t.refills + t.bins),
      qualification: t.refills + t.bins === 0
        ? 'Every dispenser and bin is within its level.'
        : `${t.refills} dispenser${t.refills === 1 ? '' : 's'} low · ${t.bins} `
          + `bin${t.bins === 1 ? '' : 's'} full.`,
    }));

    // THE ASSUMPTION ON SCREEN, AND NO MONEY DERIVED FROM IT.
    box.appendChild(figure(doc, {
      label: 'Morning walk avoided',
      value: String(schools * WALK_MINUTES_PER_CAMPUS),
      unit: 'min',
      qualification: `${schools} school${schools === 1 ? '' : 's'} × ${WALK_MINUTES_PER_CAMPUS} `
        + `minutes. ${WALK_ASSUMPTION_BRIEF} Stated as time only.`,
    }));
    return box;
  }

  // --- every school: compare them ----------------------------------------------------

  /**
   * One chart per measure, one bar per school, and the estate's largest opportunities.
   * @param {object} f the figures
   * @returns {void}
   */
  function renderComparison(f) {
    const scopeTo = (campusId) => () => select({ school: campusId });
    const name = (campusId) => campusById(campusId)?.name ?? campusId;
    // WORST FIRST, BY THE ROLL-UP'S OWN ORDER: critical, then not reporting, then warning.
    const ranked = [...f.schools].sort((a, b) => (
      b.status[STATUS.CRITICAL] - a.status[STATUS.CRITICAL]
      || b.status[STATUS.STALE] - a.status[STATUS.STALE]
      || b.status[STATUS.WARNING] - a.status[STATUS.WARNING]
      || name(a.campusId).localeCompare(name(b.campusId))
    ));

    const grid = section(doc, 'Compare schools', 'Each bar is one school. Choose a bar, or its row in the table, to open that school.');
    body.appendChild(grid);

    stackedBars({
      doc,
      host: grid,
      title: 'Device status by school',
      valueAxis: 'devices, by their state now',
      orderNote: 'Ordered by critical, then not reporting, then warning.',
      note: windowNote(f),
      series: STATUS_SERIES,
      rows: ranked.map((s) => ({
        label: name(s.campusId),
        values: s.status,
        trailing: `${s.devices} devices`,
        detail: [
          s.workOpen ? `${s.workOpen} open job${s.workOpen === 1 ? '' : 's'}` : 'no open job',
          s.workOverdue ? `${s.workOverdue} overdue` : null,
        ].filter(Boolean).join(' · '),
        onOpen: scopeTo(s.campusId),
      })),
      format: String,
    });

    const byAvoidable = [...f.schools].sort((a, b) => b.avoidableW - a.avoidableW
      || name(a.campusId).localeCompare(name(b.campusId)));
    stackedBars({
      doc,
      host: grid,
      title: 'Potential saving by school',
      valueAxis: 'watts of circuit draw now',
      orderNote: `Ordered by avoidable draw, largest first. Money over a ${f.totals.hours}-hour `
        + `school day at ${tariff.toFixed(2)} per kWh.`,
      note: windowNote(f),
      series: SAVING_SERIES,
      rows: byAvoidable.map((s) => ({
        label: name(s.campusId),
        values: { avoidable: s.avoidableW, inUse: s.drawW - s.avoidableW },
        // A SCHOOL WITH NOTHING AVOIDABLE SAYS SO, rather than pricing a zero.
        trailing: s.avoidableW > 0 ? `${money(s.avoidableW)} a day` : 'nothing avoidable',
        detail: s.drawW > 0
          ? `avoidable: ${formatNumber(s.avoidableW)} W of ${formatNumber(s.drawW)} W`
          : 'no circuit reported',
        onOpen: scopeTo(s.campusId),
      })),
    });

    const byRooms = [...f.schools].sort((a, b) => (b.busier + b.emptier) - (a.busier + a.emptier)
      || name(a.campusId).localeCompare(name(b.campusId)));
    stackedBars({
      doc,
      host: grid,
      title: 'Rooms against their timetable, by school',
      valueAxis: 'counted rooms used differently from their booking',
      orderNote: 'Ordered by rooms off their timetable, most first.',
      note: `${windowNote(f)} · ${sensorTypeById('people-count').privacyNote}`,
      series: TIMETABLE_SERIES,
      rows: byRooms.map((s) => ({
        label: name(s.campusId),
        values: { 'unbooked-occupied': s.busier, 'booked-empty': s.emptier },
        trailing: s.countedRooms === 0
          ? 'no counted room'
          : `${s.busier + s.emptier} of ${s.countedRooms} rooms`,
        onOpen: scopeTo(s.campusId),
      })),
      format: String,
    });

    // --- the estate's largest single opportunities, named down to the room ---------------
    const top = f.circuits.filter((c) => c.avoidableW > 0)
      .sort((a, b) => b.avoidableW - a.avoidableW)
      .slice(0, OPPORTUNITIES);
    const opp = section(
      doc,
      'Largest opportunities across the estate',
      top.length === 0
        ? 'No circuit is drawing in a room the timetable says is empty, at any school.'
        : `The ${top.length} circuits drawing most in rooms nobody is booked into. Each opens its room.`,
    );
    body.appendChild(opp);
    if (top.length > 0) {
      opp.appendChild(opportunityTable(doc, top, {
        name, money, select,
      }));
    }
  }

  // --- one school: name its circuits ---------------------------------------------------

  /**
   * One school's circuits, rooms and supplies.
   * @param {object} f the figures
   * @param {string} campusId the school
   * @returns {void}
   */
  function renderSchool(f, campusId) {
    const openRoom = (r) => () => select({
      tab: 'dashboard', school: r.campusId, block: r.blockId, room: r.roomId, device: null,
    });
    const school = campusById(campusId)?.name ?? campusId;
    const grid = section(doc, `Where ${school} can save`, 'Choose a bar, or its row in the table, to open that room.');
    body.appendChild(grid);

    const circuits = [...f.circuits].sort((a, b) => b.avoidableW - a.avoidableW || b.watts - a.watts);
    stackedBars({
      doc,
      host: grid,
      title: `Circuit draw at ${school}`,
      valueAxis: 'watts drawn now',
      orderNote: 'Ordered by avoidable draw, largest first; circuits in timetabled rooms follow.',
      note: windowNote(f),
      series: SAVING_SERIES,
      rows: circuits.map((c) => ({
        label: `${c.label}`,
        values: { avoidable: c.avoidableW, inUse: c.inUse ? c.watts : 0 },
        trailing: c.avoidableW > 0 ? `${formatNumber(c.watts)} W · ${money(c.avoidableW)}` : `${formatNumber(c.watts)} W`,
        detail: `${c.blockLabel} · ${formatNumber(c.watts)} W${c.rated ? ` of ${c.rated} W rated` : ''}`
          + (c.inUse ? ' · room timetabled now' : ' · room not timetabled now — avoidable'),
        onOpen: openRoom(c),
      })),
      emptyText: 'No circuit at this school has reported a draw yet.',
    });

    const rooms = f.rooms.filter((r) => r.off).sort((a, b) => b.gap - a.gap);
    stackedBars({
      doc,
      host: grid,
      title: `Rooms against their timetable at ${school}`,
      valueAxis: 'people, counted against timetabled',
      orderNote: 'Ordered by the size of the gap.',
      note: `${windowNote(f)} · ${sensorTypeById('people-count').privacyNote}`,
      series: TIMETABLE_SERIES,
      rows: rooms.map((r) => ({
        label: r.label,
        values: { [r.state]: r.gap },
        // BOTH FIGURES, ALWAYS: what was counted and what the timetable expected.
        trailing: r.booked ? `counted ${r.counted}, booked ~${r.expected ?? '—'}` : `counted ${r.counted}, not booked`,
        detail: r.stateLabel,
        onOpen: openRoom(r),
      })),
      format: String,
      emptyText: f.rooms.length === 0
        ? 'No counted room at this school has reported yet.'
        : 'Every counted room is being used as its timetable says.',
    });

    const supplies = [...f.supplies].sort((a, b) => (STATUS_RANK[b.status] ?? 0) - (STATUS_RANK[a.status] ?? 0)
      || urgency(b) - urgency(a));
    const SUPPLY_SERIES = STATUS_SERIES.filter((s) => [STATUS.CRITICAL, STATUS.WARNING, STATUS.NORMAL].includes(s.key));
    stackedBars({
      doc,
      host: grid,
      title: `Dispensers and bins at ${school}`,
      valueAxis: 'per cent — remaining in a dispenser, full in a bin',
      orderNote: 'Ordered by state, then by how soon each needs a visit.',
      note: windowNote(f),
      series: SUPPLY_SERIES,
      rows: supplies.map((x) => ({
        label: `${x.label} · ${x.type === 'bin-level' ? 'bin' : 'dispenser'}`,
        values: { [SUPPLY_SERIES.some((s) => s.key === x.status) ? x.status : STATUS.NORMAL]: x.level },
        trailing: `${formatNumber(x.level)} % · ${STATUS_WORDS[x.status]}`,
        onOpen: openRoom(x),
      })),
      emptyText: 'No dispenser or bin at this school has reported yet.',
    });
  }

  /**
   * Writes the report to a file the reader can keep.
   *
   * **THE EXPORT CARRIES ITS OWN SOURCE.** This is the artifact most likely to be forwarded to
   * somebody who was not in the room, so it names its data source, scope, window and tariff.
   *
   * @returns {void}
   */
  function exportReport() {
    const f = figures();
    const schools = scope.scoped();
    const t = f.totals;
    const lines = [
      'South Zone facilities — analysis export',
      '',
      `Generated at: ${new Date(nowMs()).toISOString()}`,
      `Scope: ${schools.length === 1 ? campusById(schools[0]).name : `all ${schools.length} onboarded schools`}`,
      `Window: ${windowNote(f)}`,
      `Tariff applied: $${tariff.toFixed(2)} per kWh`,
      `Potential saving: ${formatNumber(t.kWh)} kWh over a ${t.hours}-hour school day`
        + (t.kWh > 0 ? ` (${money(t.avoidableW)} at the tariff)` : ''),
      `Rooms off their timetable: ${t.roomsOff} of ${t.countedRooms} counted`,
      `Refills and bins due: ${t.refills} dispensers, ${t.bins} bins`,
      '',
      // THE DATA SOURCE TRAVELS WITH THE FIGURES, as it stands in the clock line.
      `Data source: ${sourceLabel()}`,
      'Building footprints: OpenStreetMap (ODbL). School names, addresses and coordinates '
      + 'are public.',
      '',
      'school,room,type,metric,value,quality',
    ];
    const scoped = new Set(schools);
    for (const d of store.devices().values()) {
      if (!scoped.has(d.campusId) || !d.values) continue;
      for (const [metric, value] of Object.entries(d.values)) {
        lines.push([
          campusById(d.campusId).name,
          d.roomId,
          d.type,
          metric,
          typeof value === 'number' ? value.toFixed(3) : String(value),
          d.quality,
        ].map(csv).join(','));
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = 'south-zone-analysis.csv';
    doc.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  render();
  return { render, destroy() { host.classList.remove('analysis'); } };
}

/* ------------------------------------------------------------------ pieces */

/**
 * How soon a dispenser or bin needs a visit: an emptying dispenser and a filling bin both
 * rank higher the closer they are to their limit.
 * @param {{type: string, level: number}} x the supply
 * @returns {number} the urgency
 */
function urgency(x) {
  return x.type === 'bin-level' ? x.level : 100 - x.level;
}

/**
 * The estate's largest opportunities, each naming its school, block and room.
 * @param {Document} doc the document
 * @param {Array<object>} top the circuits
 * @param {object} fns helpers
 * @returns {HTMLElement} the table
 */
function opportunityTable(doc, top, { name, money, select }) {
  const table = doc.createElement('table');
  table.className = 'opportunityTable';
  const head = doc.createElement('tr');
  for (const h of ['School', 'Block', 'Room', 'Drawing now', 'Worth a school day', '']) {
    const th = doc.createElement('th');
    th.textContent = h;
    head.appendChild(th);
  }
  table.appendChild(head);
  for (const c of top) {
    const tr = doc.createElement('tr');
    for (const value of [
      name(c.campusId),
      c.blockLabel,
      c.label,
      `${formatNumber(c.watts)} W${c.rated ? ` of ${c.rated} W` : ''}`,
      money(c.avoidableW),
    ]) {
      const td = doc.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    }
    const action = doc.createElement('td');
    const open = doc.createElement('button');
    open.type = 'button';
    open.className = 'linkButton';
    open.textContent = 'Open the room';
    open.addEventListener('click', () => select({
      tab: 'dashboard', school: c.campusId, block: c.blockId, room: c.roomId, device: null,
    }));
    action.appendChild(open);
    tr.appendChild(action);
    table.appendChild(tr);
  }
  return table;
}

/**
 * A headline figure with its qualification directly under it.
 * @param {Document} doc the document
 * @param {object} spec what it says
 * @param {string} spec.label what it is
 * @param {string} spec.value the figure
 * @param {string} [spec.unit] its unit
 * @param {Array<Node|string>} [spec.lines] lines under the figure, such as its money
 * @param {string} spec.qualification what it assumes
 * @param {string} [spec.tone] a series it belongs to, for its swatch
 * @returns {HTMLElement} the block
 */
function figure(doc, {
  label, value, unit = '', lines = [], qualification, tone = '',
}) {
  const box = doc.createElement('div');
  box.className = 'bigFigure';
  if (tone) box.dataset.tone = tone;
  const l = doc.createElement('p');
  l.className = 'bigFigure__label';
  l.textContent = label;
  const v = doc.createElement('p');
  v.className = 'bigFigure__value';
  v.textContent = value;
  if (unit) {
    const u = doc.createElement('small');
    u.className = 'bigFigure__unit';
    u.textContent = ` ${unit}`;
    v.appendChild(u);
  }
  box.append(l, v);
  for (const line of lines) {
    const p = doc.createElement('p');
    p.className = 'bigFigure__money';
    p.append(line);
    box.appendChild(p);
  }
  const q = doc.createElement('p');
  q.className = 'bigFigure__qualification';
  q.textContent = qualification;
  box.appendChild(q);
  return box;
}

/**
 * A section of charts: a heading, a line of how to read it, and room for the charts.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} how how to read it
 * @returns {HTMLElement} the section
 */
function section(doc, title, how) {
  const box = doc.createElement('section');
  box.className = 'analysis__section';
  const h = doc.createElement('h3');
  h.className = 'analysis__sectionTitle';
  h.textContent = title;
  const p = doc.createElement('p');
  p.className = 'analysis__sectionHow';
  p.textContent = how;
  box.append(h, p);
  return box;
}

/**
 * A heading with a note.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} content the note
 * @returns {HTMLElement} the block
 */
function heading(doc, title, content) {
  const box = doc.createElement('div');
  box.className = 'panelHeading';
  const h = doc.createElement('h2');
  h.textContent = title;
  box.appendChild(h);
  if (content) {
    const p = doc.createElement('p');
    p.textContent = content;
    box.appendChild(p);
  }
  return box;
}

/**
 * A standalone note.
 * @param {Document} doc the document
 * @param {string} className the class
 * @param {string} content the text
 * @returns {HTMLElement} the note
 */
function note(doc, className, content) {
  const p = doc.createElement('p');
  p.className = className;
  p.textContent = content;
  return p;
}

/**
 * One CSV field, quoted where it has to be.
 * @param {string} value the field
 * @returns {string} the field
 */
function csv(value) {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
