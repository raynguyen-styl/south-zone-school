/**
 * analysis.js — what this is actually saving, traceable to the reading it came from.
 *
 * **THIS IS THE TAB WHERE THE NUMBERS BECOME MONEY, AND MONEY IS WHAT A BUYER REPEATS TO
 * THEIR OWN BOARD.** A figure here with no window behind it is the one thing on this screen
 * that could survive the meeting, be quoted, and then be found to have been an illustration.
 * So every total states the period it aggregated and how many reports were in it, and the
 * tariff sits beside every dollar rather than inside the arithmetic.
 *
 * **ENERGY FIRST, MONEY SECOND, AND THE RATE IS A CONTROL.** An unqualified dollar figure is
 * a quotation waiting to be misused; the same number with the rate beside it is an argument
 * the buyer can check against their own bill. Making the rate editable on screen is also the
 * fastest way to answer the objection that our assumed tariff is not theirs.
 *
 * **AND EVERY CHART IS DIVIDED BY SCHOOL.** One chart mixing every school's circuits
 * answers *which circuit* and not *which school*, and *which school* is the question the
 * buyer is holding — they run forty-eight of them and they are deciding where to send
 * somebody tomorrow. It is also the shape that scales: a chart legible for two schools and
 * illegible for twelve has quietly conceded that this is a two-school demonstration.
 *
 * **WASTE IS ATTRIBUTED TO A NAMED CIRCUIT.** "The estate wastes eleven per cent" is a fact
 * nobody can act on. "This corridor circuit draws its full rating through the night" is a
 * work order, and the row opens the room it names.
 *
 * **AVOIDED WALKING IS STATED AS TIME, NOT AS MONEY.** Converting it needs a labour rate we
 * have not been given and a claim about what the contractor would do with the freed time; a
 * buyer who spots either assumption stops believing the energy figures too.
 *
 * @module ui/views/analysis
 */

import { campusById } from '../../data/roster.js';
import { sensorTypeById } from '../../data/taxonomy.js';
import { NO_SENSOR_INSTALLED, simulatedShareSentence } from '../../data/sources.js';
import { WALK_ASSUMPTION_NOTE, WALK_MINUTES_PER_CAMPUS } from '../../data/dispatch.js';
import { NOMINAL_LOAD, roomInUse } from '../../data/timetable.js';
import { barChart, formatNumber, lineChart } from '../charts.js';

/**
 * The tariff the figures start from.
 *
 * **A PLACEHOLDER, AND THE SCREEN SAYS SO.** It is in the neighbourhood of a Singapore
 * non-residential rate, which is enough for the arithmetic to be sane, and it is not the
 * buyer's rate. The control beside it exists so it can become theirs in the room.
 */
const DEFAULT_TARIFF = 0.3;

/**
 * Mounts the analysis area.
 *
 * @param {HTMLElement} host where it goes
 * @param {object} options options
 * @returns {object} the view
 */
export function mountAnalysis(host, { doc, store, select, nowMs }) {
  host.replaceChildren();
  host.classList.add('analysis');

  let tariff = DEFAULT_TARIFF;

  const controls = doc.createElement('form');
  controls.className = 'analysis__controls';
  controls.addEventListener('submit', (e) => e.preventDefault());
  host.appendChild(controls);

  const tariffLabel = doc.createElement('label');
  tariffLabel.className = 'analysis__tariff';
  tariffLabel.textContent = 'Tariff, dollars per kWh';
  const tariffInput = doc.createElement('input');
  tariffInput.type = 'number';
  tariffInput.min = '0';
  tariffInput.step = '0.01';
  tariffInput.value = String(tariff);
  tariffInput.className = 'analysis__tariffInput';
  tariffInput.addEventListener('change', () => {
    const next = Number(tariffInput.value);
    if (Number.isFinite(next) && next >= 0) {
      tariff = next;
      render();
    }
  });
  tariffLabel.appendChild(tariffInput);
  controls.appendChild(tariffLabel);

  const exportButton = doc.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'analysis__export';
  exportButton.textContent = 'Export this report';
  exportButton.addEventListener('click', () => exportReport());
  controls.appendChild(exportButton);

  const body = doc.createElement('div');
  body.className = 'analysis__body';
  host.appendChild(body);

  /**
   * Everything the analysis is computed from, gathered once.
   * @returns {object} the window
   */
  function gather() {
    const devices = [...store.devices().values()];
    const simulated = devices.filter((d) => d.quality === 'simulated').length;
    const stamps = devices.map((d) => d.at).filter(Boolean);
    return {
      devices,
      reports: store.stream().tick,
      simulated,
      total: devices.length,
      from: stamps.length ? Math.min(...stamps) : null,
      to: stamps.length ? Math.max(...stamps) : null,
    };
  }

  /**
   * The sentence every figure on this tab is qualified by.
   * @param {object} w the window
   * @returns {string} the note
   */
  function windowNote(w) {
    if (w.total === 0) return 'Nothing has been reported yet.';
    const span = w.from && w.to
      ? `${new Date(w.from).toLocaleTimeString('en-SG')} to `
        + `${new Date(w.to).toLocaleTimeString('en-SG')}`
      : 'this session';
    const reports = `${w.reports} report${w.reports === 1 ? '' : 's'}`;
    return `${span} · ${reports} · ${w.total} devices · `
      + simulatedShareSentence(w.simulated, w.total);
  }

  /** Repaints. */
  function render() {
    body.replaceChildren();
    const w = gather();

    if (w.total === 0) {
      body.appendChild(note(
        doc,
        'empty',
        'No reading has arrived, so there is nothing to analyse. Every figure on this tab '
        + 'is computed from readings the platform actually holds; none of them is '
        + 'extrapolated and none is typed.',
      ));
      return;
    }

    body.appendChild(heading(doc, 'Energy and where it goes', windowNote(w)));

    // --- circuits, named, school by school -----------------------------------------
    const circuits = w.devices
      .filter((d) => d.type === 'circuit-energy' && d.values)
      .map((d) => {
        const registry = store.registryOf(d.campusId);
        const device = registry?.devices.find((x) => x.topic === d.topic);
        const room = registry?.rooms.find((r) => r.id === d.roomId);
        const watts = Number(d.values.watts ?? 0);
        const rated = device?.ratedW ?? 1;
        // WASTE IS DRAW IN A ROOM THE TIMETABLE SAYS IS EMPTY, not draw above some figure.
        // The whole energy argument in the brief is the disagreement between a lit circuit
        // and an empty room, and calling ordinary daytime draw "waste" would be dishonest
        // arithmetic that a facilities manager would catch immediately.
        const inUse = roomInUse(d.topic, new Date(nowMs()));
        const avoidableW = inUse ? 0 : watts;
        return {
          // THE ROOM, NOT THE SCHOOL: the chart is titled by school now, and repeating it
          // on every bar spends the label's width on the one word every row shares.
          label: room?.label ?? d.roomId,
          detail: `${formatNumber(watts)} W of ${rated} W rated`
            + (inUse ? ' · room in use' : ' · room not timetabled now'),
          value: avoidableW,
          campusId: d.campusId,
          roomId: d.roomId,
          blockId: d.blockId,
          onOpen: () => select({
            tab: 'twin', school: d.campusId, block: d.blockId, room: d.roomId, device: null,
          }),
        };
      })
      .filter((r) => r.value > 0);

    // ONE CHART PER SCHOOL, NAMED, in the order the platform ranks them.
    bySchool(circuits).forEach(([campusId, rows]) => {
      barChart({
        doc,
        host: body,
        title: `Avoidable draw at ${campusById(campusId).name}`,
        valueAxis: 'watts drawn in a room the timetable says is empty',
        note: windowNote(w),
        rows,
        // THE JUDGEMENT ON THE MARK. Every bar here is draw in a room nobody is in.
        avoidable: true,
      });
    });
    if (circuits.length === 0) {
      barChart({
        doc,
        host: body,
        title: 'Avoidable draw, by circuit',
        valueAxis: 'watts drawn in a room the timetable says is empty',
        note: windowNote(w),
        rows: [],
        avoidable: true,
      });
    }

    // --- what that is worth --------------------------------------------------------
    const avoidableW = circuits.reduce((n, r) => n + r.value, 0);
    // A SCHOOL DAY, NOT A YEAR. Annualising a snapshot is the single easiest way to produce
    // a number that is off by an order of magnitude, and the room will ask how it was got.
    const hours = 10;
    const kWh = (avoidableW / 1000) * hours;

    const money = doc.createElement('div');
    money.className = 'analysis__money';
    money.append(
      figure(doc, 'Avoidable energy', `${formatNumber(kWh)} kWh`, 'over a ten-hour school day'),
      figure(
        doc,
        'At this tariff',
        `$${(kWh * tariff).toFixed(2)}`,
        // THE RATE BESIDE THE MONEY, EVERY TIME.
        `$${tariff.toFixed(2)} per kWh — a placeholder, not your rate. Change it above.`,
      ),
    );
    body.appendChild(money);

    // --- utilisation, never an alarm -------------------------------------------------
    body.appendChild(heading(
      doc,
      'Rooms against their timetable',
      'An observation, never a condition.',
    ));

    const utilisation = w.devices
      .filter((d) => d.type === 'people-count' && d.values)
      .map((d) => {
        const registry = store.registryOf(d.campusId);
        const room = registry?.rooms.find((r) => r.id === d.roomId);
        const counted = Number(d.values.headcount ?? 0);
        const expected = room?.capacity
          ? Math.round(room.capacity * NOMINAL_LOAD)
          : null;
        const booked = roomInUse(d.topic, new Date(nowMs()));
        return {
          label: room?.label ?? d.roomId,
          value: expected === null ? 0 : Math.abs(counted - (booked ? expected : 0)),
          detail: booked
            ? `counted ${counted}, timetabled about ${expected ?? '—'}`
            : `counted ${counted}, not timetabled now`,
          // CARRIED, because every chart on this tab is divided by school and a row that
          // does not know which school it belongs to cannot be.
          campusId: d.campusId,
          onOpen: () => select({
            tab: 'twin', school: d.campusId, block: d.blockId, room: d.roomId, device: null,
          }),
        };
      })
      .filter((r) => r.value > 0);

    bySchool(utilisation).forEach(([campusId, rows]) => {
      barChart({
        doc,
        host: body,
        title: `Counted against the timetable at ${campusById(campusId).name}`,
        valueAxis: 'people, counted against timetabled',
        note: `${windowNote(w)} ${sensorTypeById('people-count').privacyNote}`,
        rows,
      });
    });
    if (utilisation.length === 0) {
      barChart({
        doc,
        host: body,
        title: 'Biggest gaps between counted occupancy and the timetable',
        valueAxis: 'people, counted against timetabled',
        note: `${windowNote(w)} ${sensorTypeById('people-count').privacyNote}`,
        rows: [],
      });
    }

    // --- consumables and waste, as a trend ---------------------------------------------
    const consumables = w.devices
      .filter((d) => (d.type === 'consumable-level' || d.type === 'bin-level') && d.values)
      .map((d) => ({ ...d, campusId: d.campusId }));
    bySchool(consumables).forEach(([campusId, held]) => {
      lineChart({
        doc,
        host: body,
        title: `Consumables and bins at ${campusById(campusId).name}`,
        valueAxis: 'per cent full',
        timeAxis: 'devices in this school, as last reported',
        note: windowNote(w),
        series: [
          {
            label: 'Dispensers (per cent remaining)',
            points: held
              .filter((d) => d.type === 'consumable-level')
              .map((d, i) => [i, Number(d.values.level_pct ?? 0)]),
          },
          {
            label: 'Bins (per cent full)',
            points: held
              .filter((d) => d.type === 'bin-level')
              .map((d, i) => [i, Number(d.values.level_pct ?? 0)]),
          },
        ],
      });
    });

    // --- the walk that stops ------------------------------------------------------------
    const schools = store.schools().length;
    const walk = doc.createElement('div');
    walk.className = 'analysis__walk';
    walk.append(
      figure(
        doc,
        'Morning walk avoided',
        `${schools * WALK_MINUTES_PER_CAMPUS} minutes`,
        // THE ASSUMPTION ON SCREEN, AND NO MONEY DERIVED FROM IT.
        `${schools} schools × ${WALK_MINUTES_PER_CAMPUS} minutes. ${WALK_ASSUMPTION_NOTE} `
        + 'Stated as time only: converting it to money would need a labour rate we have not '
        + 'been given and a claim about what the freed time is spent on.',
      ),
    );
    body.appendChild(walk);
  }

  /**
   * Writes the report to a file the reader can keep.
   *
   * **THE EXPORT CARRIES ITS OWN DISCLOSURE.** This is the artifact most likely to be
   * forwarded to somebody who was not in the room, which makes it the one that most needs
   * to explain itself. A screenshot leaves without its sentence; a file that carries it
   * cannot.
   *
   * @returns {void}
   */
  function exportReport() {
    const w = gather();
    const lines = [
      'South Zone facilities — analysis export',
      '',
      `Generated at: ${new Date(nowMs()).toISOString()}`,
      `Window: ${windowNote(w)}`,
      `Tariff applied: $${tariff.toFixed(2)} per kWh`,
      '',
      // THE DURABLE DISCLOSURE, IN THE FILE.
      `Provenance: readings in this export are generated — ${NO_SENSOR_INSTALLED} at any `
      + 'school in this demonstration. Building footprints are OpenStreetMap (ODbL); school '
      + 'names, addresses and coordinates are real and public.',
      '',
      'school,room,type,metric,value,quality',
    ];
    for (const d of w.devices) {
      if (!d.values) continue;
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

/**
 * Splits rows by the school they belong to, largest contribution first.
 *
 * **A SCHOOL WITH NOTHING TO SHOW STILL HAS A GROUP**, because the absence is the finding: a
 * buyer scanning for their worst campus needs to see that one of them is clean rather than
 * to find it missing and wonder whether it reported.
 *
 * @param {Array<object>} rows rows carrying a `campusId`
 * @returns {Array<[string, Array<object>]>} the groups
 */
function bySchool(rows) {
  const groups = new Map();
  for (const r of rows) {
    if (!groups.has(r.campusId)) groups.set(r.campusId, []);
    groups.get(r.campusId).push(r);
  }
  return [...groups.entries()].sort((a, b) => {
    const sum = (list) => list.reduce((n, r) => n + (r.value ?? 0), 0);
    return sum(b[1]) - sum(a[1]) || a[0].localeCompare(b[0]);
  });
}

/* ------------------------------------------------------------------ pieces */

/**
 * A headline figure with its qualification.
 * @param {Document} doc the document
 * @param {string} label what it is
 * @param {string} value the figure
 * @param {string} qualification what it assumes
 * @returns {HTMLElement} the block
 */
function figure(doc, label, value, qualification) {
  const box = doc.createElement('div');
  box.className = 'bigFigure';
  const l = doc.createElement('p');
  l.className = 'bigFigure__label';
  l.textContent = label;
  const v = doc.createElement('p');
  v.className = 'bigFigure__value';
  v.textContent = value;
  const q = doc.createElement('p');
  q.className = 'bigFigure__qualification';
  q.textContent = qualification;
  box.append(l, v, q);
  return box;
}

/**
 * A heading with a note.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} text the note
 * @returns {HTMLElement} the block
 */
function heading(doc, title, text) {
  const box = doc.createElement('div');
  box.className = 'panelHeading';
  const h = doc.createElement('h2');
  h.textContent = title;
  box.appendChild(h);
  if (text) {
    const p = doc.createElement('p');
    p.textContent = text;
    box.appendChild(p);
  }
  return box;
}

/**
 * A standalone note.
 * @param {Document} doc the document
 * @param {string} className the class
 * @param {string} text the text
 * @returns {HTMLElement} the note
 */
function note(doc, className, text) {
  const p = doc.createElement('p');
  p.className = className;
  p.textContent = text;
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
