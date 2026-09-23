/**
 * deviceDetail.js — everything about one device, on the screen where the device is.
 *
 * **A ROW ANSWERS "WHAT IS IT DOING". EVERY READER'S NEXT QUESTION IS "AND WHAT IS IT
 * SUPPOSED TO BE DOING".** Until now the only surface that answered that was a table of
 * every threshold in the product, on another tab, which the reader then had to match to the
 * device by eye. The limit belongs beside the reading it judged, with the authority that
 * published it, because an engineer will ask where a number came from before accepting that
 * a room is unsafe.
 *
 * **IT OPENS FOR A DEVICE THAT IS FINE.** That is not a detail: a product where only the
 * broken things can be examined cannot be examined before it breaks, which is exactly the
 * state an evaluator wants to inspect. Detail used to be reachable only for something that
 * had already crossed a threshold.
 *
 * **NOTHING HERE JUDGES ANYTHING.** The severity arrives decided, the limit is read from
 * `data/thresholds.js`, the history is what the store holds. This module chooses words.
 *
 * Seven things, in the order a reader asks for them:
 *
 *   1. what it is, what it measures, where it is
 *   2. what it reads now — or the explicit absence, never a zero
 *   3. the limit it is judged against, its authority, its published basis
 *   4. how often it reports, how many it has missed, how many are left before silence
 *   5. the DELIVERY figure — measured where it was measured, budgeted where it was not
 *   6. a trend, drawn only from held reports, stating how deep that history is
 *   7. its own event log — both ledgers in one order, never merged
 *
 * @module ui/deviceDetail
 */

import { sensorTypeById } from '../data/taxonomy.js';
import { metricsFor, thresholdsFor } from '../data/thresholds.js';
import {
  BUDGET_TOTAL_MS, DELIVERY_HOPS, INTERVAL_VS_DELIVERY, LATENCY_COMMITMENT_MS,
} from '../data/latency.js';
import { STATUS, STATUS_WORDS } from '../platform/rollup.js';
import { reportsRemaining } from '../platform/staleness.js';
import { sparkline } from './charts.js';

/**
 * Builds a device's detail.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.store the store
 * @param {object} options.device the registered device
 * @param {object|null} options.room the room it is in
 * @param {object|null} options.block the section it is in
 * @param {(name: string, args: object) => Promise<object>} [options.send] sends a command
 * @param {boolean} [options.canSilence] whether the platform is this device's publisher
 * @param {() => void} [options.onClose] closes the detail
 * @returns {HTMLElement} the card
 */
export function deviceDetail({
  doc, store, device, room, block, send, canSilence = false, onClose,
}) {
  const type = sensorTypeById(device.type);
  const held = store.deviceAt(device.topic);
  const status = store.statusOf(device.topic, device.type);

  const card = doc.createElement('section');
  card.className = 'detail';
  card.dataset.status = status;

  // --- 1. what it is -------------------------------------------------------------
  const head = doc.createElement('header');
  head.className = 'detail__head';

  const title = doc.createElement('h3');
  title.className = 'detail__title';
  const glyph = doc.createElement('span');
  glyph.className = 'detail__glyph';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = type.glyph;
  title.append(glyph, doc.createTextNode(type.label));
  head.appendChild(title);

  if (onClose) {
    const close = doc.createElement('button');
    close.type = 'button';
    close.className = 'detail__close';
    close.textContent = 'Close';
    close.setAttribute('aria-label', `Close the detail of ${type.label}`);
    close.addEventListener('click', onClose);
    head.appendChild(close);
  }
  card.appendChild(head);

  card.appendChild(line(doc, 'detail__where', [
    block?.label, room?.label, type.measures,
  ].filter(Boolean).join(' · ')));

  // --- 2. what it reads ------------------------------------------------------------
  const now = doc.createElement('p');
  now.className = 'detail__reading';
  if (status === STATUS.STALE) {
    // NEVER A NUMBER. Not the last one in grey, not a zero, not a dash that could be read
    // as one. A figure on screen is read as a measurement however it is labelled.
    now.textContent = 'no reading';
    now.dataset.absent = 'true';
  } else if (!held || held.values === null) {
    now.textContent = 'no report yet';
    now.dataset.absent = 'true';
  } else {
    now.textContent = Object.entries(held.values)
      .map(([k, v]) => `${k.replace(/_/g, ' ')} ${fmt(v, type.dp)}`)
      .join(' · ');
  }
  card.appendChild(now);

  const word = doc.createElement('p');
  word.className = 'detail__word';
  word.textContent = STATUS_WORDS[status];
  card.appendChild(word);

  if (held?.quality) {
    card.appendChild(line(doc, 'detail__quality', `This reading is ${held.quality}.`));
  }

  // --- 3. the limit it was judged against ---------------------------------------
  //
  // THE LIMIT THIS ROOM USED, NOT THE REPRESENTATIVE ONE. A door held open is a warning on
  // a staircase and critical on a plant room; a circuit is judged against its own rating.
  card.appendChild(heading(doc, 'Judged against'));
  const limits = doc.createElement('dl');
  limits.className = 'detail__limits';
  let wroteLimit = false;
  for (const metric of metricsFor(type.id)) {
    let t;
    try {
      t = thresholdsFor(type.id, {
        metric,
        ratedW: device.ratedW ?? 2400,
        capacity: room?.capacity ?? 30,
        roomKind: room?.kind,
      });
    } catch {
      // A metric with no threshold is informational, and the card says so rather than
      // leaving a gap that reads like a missing limit.
      append(doc, limits, metric.replace(/_/g, ' '), 'reported and shown, never judged');
      wroteLimit = true;
      continue;
    }
    append(
      doc,
      limits,
      metric.replace(/_/g, ' '),
      `warning at ${t.warn} ${t.unit} · alarm at ${t.alarm} ${t.unit} · clears at `
      + `${t.clear} ${t.unit}`,
    );
    append(doc, limits, 'Authority', t.authority);
    append(doc, limits, 'Basis', t.basis);
    wroteLimit = true;
  }
  if (!wroteLimit && type.kind === 'discrete') {
    append(doc, limits, 'States', type.states.join(' / '));
    append(
      doc,
      limits,
      'Basis',
      'A discrete sensor reports a declared state rather than a quantity. Its severity is '
      + 'in the threshold table.',
    );
  }
  card.appendChild(limits);

  // --- 4. whether we are still hearing from it -------------------------------------
  card.appendChild(heading(doc, 'Reporting'));
  const reporting = doc.createElement('dl');
  reporting.className = 'detail__limits';
  append(
    doc,
    reporting,
    'Interval',
    `every ${Math.round(type.expectedIntervalMs / 60000)} min`,
  );
  // COUNTED IN REPORTS, NEVER IN TIME. The demonstration clock runs sixty times faster than
  // the wall clock, and an elapsed-time rule would declare the whole estate dead a minute
  // into a fast rehearsal.
  if (status === STATUS.STALE) {
    append(
      doc,
      reporting,
      'Missed',
      `${held?.missedReports ?? 0} consecutive — the platform is blind in this room`,
    );
  } else if (held) {
    const left = reportsRemaining(device.type, held.missedReports);
    append(
      doc,
      reporting,
      'Missed',
      held.missedReports > 0
        ? `${held.missedReports} · ${left} more before it is declared silent`
        : `none · ${left} would declare it silent`,
    );
  } else {
    append(doc, reporting, 'Missed', 'it has not reported yet');
  }
  card.appendChild(reporting);

  // --- 5. how long it took to get here ---------------------------------------------
  card.appendChild(deliveryBlock(doc, held));

  // --- 6. what it has been doing ----------------------------------------------------
  card.appendChild(trendBlock(doc, store, device, type));

  // --- 7. what it has raised ---------------------------------------------------------
  card.appendChild(eventLog(doc, store, device));

  // --- silencing, only where the platform is the publisher ---------------------------
  //
  // OFFERING IT WHERE THE PLATFORM DOES NOT PUBLISH WOULD BE OFFERING TO STOP SOMEBODY
  // ELSE'S SENSOR, which the platform cannot do and must not appear to.
  if (canSilence && send) {
    const silence = doc.createElement('button');
    silence.type = 'button';
    silence.className = 'linkButton detail__silence';
    silence.textContent = 'Silence this device';
    silence.title = 'Stops the platform publishing for it. The no-report condition then '
      + 'follows the ordinary rule, counted in missed reports.';
    const verdictLine = doc.createElement('p');
    verdictLine.className = 'detail__verdict';
    silence.addEventListener('click', async () => {
      const verdict = await send('silenceDevice', { topic: device.topic });
      verdictLine.textContent = verdict?.ok
        ? 'Silenced. It will be declared STALE on the ordinary missed-report rule.'
        : (verdict?.sentence ?? 'refused');
    });
    card.append(silence, verdictLine);
  }

  // --- the integration detail, for the reader who came for it ------------------------
  //
  // **THE TOPIC LIVES HERE AND NOWHERE ELSE.** Its ordering rule is genuinely load-bearing —
  // a topic names its school and building before its sensor type, which is why the portfolio
  // consumes the estate through one subscription instead of forty-eight integrations — and
  // an integrator will ask about it. A supervisor deciding whether a toilet block needs a
  // plumber will not, and a string of that length beside every reading is the transport
  // rendered as furniture.
  //
  // Closed by default, rather than absent, because the check has to be possible without
  // asking us.
  const integration = doc.createElement('details');
  integration.className = 'detail__integration';
  const summary = doc.createElement('summary');
  summary.textContent = 'Integration detail';
  integration.appendChild(summary);

  const topic = doc.createElement('p');
  topic.className = 'detail__topic';
  topic.textContent = device.topic;
  integration.appendChild(topic);

  const shape = doc.createElement('p');
  shape.className = 'detail__shape';
  shape.textContent = 'Payload: an envelope carrying the device id, its room, its type, its '
    + 'values, its missed-report count and the quality of the reading. School and building '
    + 'come before the sensor type in the topic, which is what lets the whole estate be '
    + 'consumed through one subscription.';
  integration.appendChild(shape);

  card.appendChild(integration);

  return card;
}

/* ------------------------------------------------------------------ pieces */

/**
 * The delivery figure: measured where it was measured, budgeted where it was not.
 *
 * **A SINGLE SUMMED FIGURE WOULD BE THE DISHONEST OPTION.** It reads as an end-to-end
 * measurement and is not one, and the caption under it will not survive being screenshotted.
 * Definition of Done criterion 1 is a number, and the honest way to show it in a prototype
 * with no sensor is to show what was timed as timed and what was assumed as assumed — which
 * is a stronger position than either a missing figure or a confident total.
 *
 * @param {Document} doc the document
 * @param {object|null} held what the store holds for this device
 * @returns {HTMLElement} the block
 */
function deliveryBlock(doc, held) {
  const box = doc.createElement('div');
  box.appendChild(heading(doc, 'Delivery'));

  if (!held || held.deliveredMs === null || held.deliveredMs === undefined) {
    box.appendChild(line(
      doc,
      'empty',
      'No report has arrived, so nothing has been timed. Nothing is shown in place of it.',
    ));
    return box;
  }

  const list = doc.createElement('dl');
  list.className = 'detail__limits';
  append(
    doc,
    list,
    'Measured',
    `${held.deliveredMs} ms — from the host releasing this report to this screen holding `
    + 'it. This is the one hop the prototype can time.',
  );
  const budgeted = DELIVERY_HOPS.filter((h) => !h.measured);
  append(
    doc,
    list,
    'Budget',
    `${budgeted.map((h) => `${h.from} to ${h.to} ${h.budgetMs / 1000} s`).join(' · ')} — `
    + 'designed, not observed. This prototype has no radio, no gateway and no broker.',
  );
  append(
    doc,
    list,
    'Commitment',
    `${LATENCY_COMMITMENT_MS / 1000} s sensor to dashboard, against ${BUDGET_TOTAL_MS / 1000} s `
    + 'of budget. The measured figure and the budget are never added together.',
  );
  box.appendChild(list);
  box.appendChild(line(doc, 'detail__note', INTERVAL_VS_DELIVERY));
  return box;
}

/**
 * The trend, drawn only from what the store holds.
 *
 * **A TREND LINE IS THE MOST PERSUASIVE OBJECT ON A DASHBOARD AND THE EASIEST TO
 * FABRICATE.** A smoothed curve through two real points and eleven invented ones is
 * indistinguishable on screen from a month of telemetry. So the depth is stated beside it
 * rather than inferred from its width, and a gap is drawn as a gap — the same rule as never
 * printing a zero for a silent sensor, applied to the shape rather than to the number.
 *
 * @param {Document} doc the document
 * @param {object} store the store
 * @param {object} device the device
 * @param {object} type its sensor type
 * @returns {HTMLElement} the block
 */
function trendBlock(doc, store, device, type) {
  const box = doc.createElement('div');
  box.appendChild(heading(doc, 'Trend'));

  const reports = store.historyOf(device.topic);
  if (reports.length === 0) {
    box.appendChild(line(doc, 'empty', 'No report is held for this device yet.'));
    return box;
  }

  const metric = Object.keys(reports[reports.length - 1].values ?? {})
    .find((k) => typeof reports[reports.length - 1].values[k] === 'number');
  if (!metric) {
    box.appendChild(line(
      doc,
      'empty',
      `${reports.length} report${reports.length === 1 ? '' : 's'} held, none of them a `
      + 'quantity — this device reports a state rather than a number.',
    ));
    return box;
  }

  sparkline({
    doc,
    host: box,
    points: reports.map((r, i) => [i, Number(r.values[metric])]),
    label: `${metric.replace(/_/g, ' ')}${type.unit ? ` (${type.unit})` : ''}`,
    dp: type.dp,
  });

  const depth = store.stream().depth
    ? `the history the API returned`
    : 'the reports held in this browser';
  box.appendChild(line(
    doc,
    'detail__note',
    `${reports.length} report${reports.length === 1 ? '' : 's'} held, from ${depth}. `
    + 'Nothing is interpolated and no point is drawn that the platform does not hold.',
  ));
  return box;
}

/**
 * Both ledgers, in one order, never merged.
 *
 * **ORDERING TOGETHER AND MERGING ARE DIFFERENT OPERATIONS.** One is a view; the other is a
 * data model. A reader asking what has happened to this device wants one timeline, because
 * the events happened in one order — and that legitimate want is exactly the pressure that
 * produces a merged "events" ledger with a single status field, which is working-agreement
 * rule 4 broken in the place it is least likely to be noticed.
 *
 * So every entry says which ledger it came from, and the two never share a status value.
 *
 * @param {Document} doc the document
 * @param {object} store the store
 * @param {object} device the device
 * @returns {HTMLElement} the block
 */
function eventLog(doc, store, device) {
  const box = doc.createElement('div');
  box.appendChild(heading(doc, 'What this device has raised'));

  const alarms = store.alarms().filter((a) => a.deviceId === device.id);
  const raised = new Set(alarms.map((a) => a.id));
  // A JOB IS LISTED HERE ONLY IF IT CAME FROM ONE OF THIS DEVICE'S ALARMS. Listing every job
  // in the room would put a plumbing visit under a light sensor, and the point of this log
  // is the chain from a threshold crossing to a human task.
  const jobs = store.workOrders().filter((w) => raised.has(w.raisedFrom));

  const entries = [
    ...alarms.map((a) => ({
      at: a.raisedAt, ledger: 'Alarm', status: a.status, what: a.summary,
    })),
    ...jobs.map((w) => ({
      at: w.raisedAt, ledger: 'Work order', status: w.status, what: w.summary || 'Work order',
    })),
  ].sort((a, b) => a.at - b.at);

  if (entries.length === 0) {
    box.appendChild(line(
      doc,
      'empty',
      'Nothing. This device has crossed no threshold and raised no job.',
    ));
    return box;
  }

  const list = doc.createElement('ol');
  list.className = 'eventLog';
  for (const e of entries) {
    const item = doc.createElement('li');
    item.className = 'eventLog__item';
    item.dataset.ledger = e.ledger;
    item.append(
      span(doc, 'eventLog__ledger', e.ledger),
      span(doc, 'eventLog__what', e.what),
      span(doc, 'eventLog__status', e.status),
    );
    list.appendChild(item);
  }
  box.appendChild(list);
  box.appendChild(line(
    doc,
    'detail__note',
    'Two ledgers in one order. Acknowledging an alarm does not close a job, and closing a '
    + 'job does not clear an alarm.',
  ));
  return box;
}

/* --------------------------------------------------------------- helpers */

/**
 * A term and its value in a definition list.
 * @param {Document} doc the document
 * @param {HTMLElement} list the list
 * @param {string} term the term
 * @param {string} value the value
 * @returns {void}
 */
function append(doc, list, term, value) {
  const dt = doc.createElement('dt');
  dt.textContent = term;
  const dd = doc.createElement('dd');
  dd.textContent = value;
  list.append(dt, dd);
}

/**
 * A sub-heading.
 * @param {Document} doc the document
 * @param {string} text the heading
 * @returns {HTMLElement} the heading
 */
function heading(doc, text) {
  const h = doc.createElement('h4');
  h.className = 'detail__heading';
  h.textContent = text;
  return h;
}

/**
 * A paragraph with a class.
 * @param {Document} doc the document
 * @param {string} className the class
 * @param {string} text the text
 * @returns {HTMLElement} the paragraph
 */
function line(doc, className, text) {
  const p = doc.createElement('p');
  p.className = className;
  p.textContent = text;
  return p;
}

/**
 * A span with a class.
 * @param {Document} doc the document
 * @param {string} className the class
 * @param {string} text the text
 * @returns {HTMLElement} the span
 */
function span(doc, className, text) {
  const el = doc.createElement('span');
  el.className = className;
  el.textContent = text;
  return el;
}

/**
 * One value, at its type's precision.
 * @param {number|string} value the value
 * @param {number} dp how many decimal places
 * @returns {string} the text
 */
function fmt(value, dp) {
  return typeof value === 'number' ? value.toFixed(dp) : String(value);
}
