/**
 * charts.js — the drawing, in about two hundred lines and no dependency.
 *
 * **THE STACK RULES CLOSE THE DEPENDENCY LIST, AND A CHARTING LIBRARY IS THE COMMONEST WAY
 * THAT LIST GETS REOPENED.** Two chart types are needed here: a ranked bar and a series over
 * time. Both are a loop and a path. A library would bring a hundred kilobytes, its own
 * colour opinions — which would immediately violate the no-colour-literals rule — and an
 * accessibility story we would then have to audit.
 *
 * **EVERY CHART CARRIES A TABLE.** The canvas is the picture; the table beside it is the
 * data, in the document, where a screen reader reaches it and a reader who wants the number
 * rather than the shape can have it. That is also why a chart never depends on colour to
 * distinguish its series: each one is labelled.
 *
 * **A CHART WITH NOTHING IN IT SAYS SO.** An empty pair of axes reads as a chart that is
 * still loading, or worse as a real measurement of zero.
 *
 * @module ui/charts
 */

import { readPalette } from '../scene/palette.js';

/** How much room the axes take, in device-independent pixels. */
const PAD = Object.freeze({ left: 52, right: 12, top: 14, bottom: 34 });

/**
 * How many bars a ranked chart draws.
 *
 * **THE CAP IS STATED, NEVER SILENT.** A chart that quietly shows the top twelve of forty
 * reads as a chart of everything, and a reader acting on "these are the wasteful circuits"
 * would be acting on a third of them. The caption says what was left out, and the table
 * below the chart carries every row.
 */
const MAX_BARS = 14;

/**
 * Prepares a canvas at the host's size and device pixel ratio.
 * @param {Document} doc the document
 * @param {HTMLElement} host where it goes
 * @param {number} height how tall, in CSS pixels
 * @returns {object|null} the canvas and its context
 */
function surface(doc, host, height) {
  const canvas = doc.createElement('canvas');
  canvas.className = 'chart__canvas';
  // THE CANVAS IS DECORATION. Everything in it is also in the table below, so a screen
  // reader that skips it loses nothing.
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const width = host.clientWidth || 640;
  const ratio = Math.min(doc.defaultView?.devicePixelRatio ?? 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(ratio, ratio);
  return { canvas, ctx, width, height };
}

/**
 * A ranked bar chart: one bar per row, largest first.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {HTMLElement} options.host where it goes
 * @param {string} options.title what it shows
 * @param {string} options.valueAxis what the bars measure, with its unit
 * @param {string} options.note the window and report count it was drawn from
 * @param {Array<{label: string, value: number, detail?: string, onOpen?: Function}>} options.rows the rows
 * @returns {HTMLElement} the chart
 */
export function barChart({
  doc, host, title, valueAxis, note, rows, avoidable = false,
}) {
  const figure = doc.createElement('figure');
  figure.className = 'chart';
  host.appendChild(figure);

  const caption = doc.createElement('figcaption');
  caption.className = 'chart__caption';
  const h = doc.createElement('h3');
  h.textContent = title;
  caption.appendChild(h);
  const axis = doc.createElement('p');
  axis.className = 'chart__axis';
  axis.textContent = `Bars: ${valueAxis}. Ordered largest first.`
    + (avoidable ? ' The whole of each bar is avoidable.' : '');
  caption.appendChild(axis);
  if (note) {
    const p = doc.createElement('p');
    p.className = 'chart__note';
    p.textContent = note;
    caption.appendChild(p);
  }
  figure.appendChild(caption);

  if (rows.length === 0) {
    // NOT AN EMPTY AXIS PAIR. An empty chart reads as still-loading, or as a measurement
    // of zero, and neither is what is being said.
    const empty = doc.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Nothing in this window. No reading has been received that this '
      + 'chart could be drawn from.';
    figure.appendChild(empty);
    return figure;
  }

  const ordered = [...rows].sort((a, b) => b.value - a.value);
  const drawn = ordered.slice(0, MAX_BARS);
  if (ordered.length > drawn.length) {
    const capped = doc.createElement('p');
    capped.className = 'chart__note';
    capped.textContent = `Showing the ${drawn.length} largest of ${ordered.length}. The rest `
      + 'are in the table below; nothing has been dropped.';
    caption.appendChild(capped);
  }

  // **A RANKED BAR CHART WHOSE BARS ARE UNLABELLED IS A PICTURE OF SOME NUMBERS.** The first
  // version drew twenty-five anonymous bars, which told a reader the shape of the
  // distribution and nothing whatever about which circuit to go and look at. The gutter is a
  // fraction of the width rather than a fixed figure, so it holds on a projector too.
  const height = Math.max(120, drawn.length * 26 + PAD.top + PAD.bottom);
  const s = surface(doc, figure, height);

  if (s) {
    const palette = readPalette(doc);
    const { ctx, width } = s;
    const max = Math.max(...drawn.map((r) => r.value), 1);
    const left = Math.min(260, width * 0.42);
    const plotW = width - left - PAD.right - 56;
    const barH = 16;
    const step = (height - PAD.top - PAD.bottom) / drawn.length;

    ctx.strokeStyle = palette['border-subtle'];
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, PAD.top);
    ctx.lineTo(left, height - PAD.bottom);
    ctx.lineTo(width - PAD.right, height - PAD.bottom);
    ctx.stroke();

    ctx.font = '11px ui-monospace, monospace';
    ctx.textBaseline = 'middle';

    drawn.forEach((r, i) => {
      const mid = PAD.top + i * step + step / 2;
      const w = (r.value / max) * plotW;
      // **THE JUDGEMENT GOES ON THE MARK, NOT IN A CAPTION UNDERNEATH IT.** Stating the
      // avoidable share only in a sentence below the chart asks the reader to carry a number
      // back up to a shape, and that is the step at which a room stops following — on the
      // one figure a buyer will repeat to their own board.
      //
      // Its own hue, never the alarm colour: a circuit lit in an empty room is money, not
      // danger, and painting it red on a chart a buyer may photograph overstates it.
      ctx.fillStyle = avoidable ? palette.avoidable : palette.accent;
      ctx.fillRect(left, mid - barH / 2, Math.max(1, w), barH);

      ctx.fillStyle = palette['text-secondary'];
      ctx.textAlign = 'right';
      ctx.fillText(clip(ctx, r.label, left - 10), left - 10, mid);

      ctx.fillStyle = palette['text-primary'];
      ctx.textAlign = 'left';
      ctx.fillText(formatNumber(r.value), left + Math.max(1, w) + 6, mid);
    });

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = palette['text-tertiary'];
    ctx.fillText('0', left, height - PAD.bottom + 6);
  }

  figure.appendChild(table(doc, ['', valueAxis, ''], ordered.map((r) => [
    r.label, formatNumber(r.value), r.detail ?? '',
  ]), ordered));

  // IT IS STILL NEVER COLOUR ALONE. The word and the total are in the document, for the same
  // reason every severity carries its word.
  if (avoidable) {
    const word = doc.createElement('p');
    word.className = 'chart__avoidable';
    word.textContent = `Avoidable: ${formatNumber(ordered.reduce((n, r) => n + r.value, 0))}`
      + ' in total, and every bar above is avoidable in full.';
    figure.appendChild(word);
  }
  return figure;
}

/**
 * A series over time.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {HTMLElement} options.host where it goes
 * @param {string} options.title what it shows
 * @param {string} options.valueAxis what the line measures, with its unit
 * @param {string} options.timeAxis what the horizontal axis is
 * @param {string} options.note the window and report count
 * @param {Array<{label: string, points: Array<[number, number]>}>} options.series the series
 * @returns {HTMLElement} the chart
 */
export function lineChart({ doc, host, title, valueAxis, timeAxis, note, series }) {
  const figure = doc.createElement('figure');
  figure.className = 'chart';
  host.appendChild(figure);

  const caption = doc.createElement('figcaption');
  caption.className = 'chart__caption';
  const h = doc.createElement('h3');
  h.textContent = title;
  caption.appendChild(h);
  const axis = doc.createElement('p');
  axis.className = 'chart__axis';
  axis.textContent = `Vertical: ${valueAxis}. Horizontal: ${timeAxis}.`;
  caption.appendChild(axis);
  if (note) {
    const p = doc.createElement('p');
    p.className = 'chart__note';
    p.textContent = note;
    caption.appendChild(p);
  }
  figure.appendChild(caption);

  const withPoints = series.filter((s) => s.points.length > 0);
  if (withPoints.length === 0) {
    const empty = doc.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No history yet. This chart is drawn only from reports that have '
      + 'actually arrived, so it stays empty until they do.';
    figure.appendChild(empty);
    return figure;
  }

  const height = 200;
  const s = surface(doc, figure, height);

  if (s) {
    const palette = readPalette(doc);
    const { ctx, width } = s;
    const all = withPoints.flatMap((x) => x.points);
    const minX = Math.min(...all.map((p) => p[0]));
    const maxX = Math.max(...all.map((p) => p[0]));
    const minY = Math.min(...all.map((p) => p[1]), 0);
    const maxY = Math.max(...all.map((p) => p[1]), 1);
    const plotW = width - PAD.left - PAD.right;
    const plotH = height - PAD.top - PAD.bottom;
    const x = (v) => PAD.left + ((v - minX) / (maxX - minX || 1)) * plotW;
    const y = (v) => PAD.top + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

    ctx.strokeStyle = palette['border-subtle'];
    ctx.beginPath();
    ctx.moveTo(PAD.left, PAD.top);
    ctx.lineTo(PAD.left, height - PAD.bottom);
    ctx.lineTo(width - PAD.right, height - PAD.bottom);
    ctx.stroke();

    // SERIES ARE DISTINGUISHED BY DASH PATTERN AS WELL AS COLOUR, so a projector that
    // flattens the palette does not flatten the meaning.
    const dashes = [[], [6, 4], [2, 3], [9, 3, 2, 3]];
    withPoints.forEach((line, i) => {
      ctx.strokeStyle = [palette.accent, palette['energy-typical'], palette['energy-high'],
        palette['status-warn']][i % 4];
      ctx.setLineDash(dashes[i % dashes.length]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      line.points.forEach((p, k) => {
        if (k === 0) ctx.moveTo(x(p[0]), y(p[1]));
        else ctx.lineTo(x(p[0]), y(p[1]));
      });
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.fillStyle = palette['text-tertiary'];
    ctx.font = '11px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText(formatNumber(maxY), 6, PAD.top);
    ctx.fillText(formatNumber(minY), 6, height - PAD.bottom - 10);
  }

  const legend = doc.createElement('ul');
  legend.className = 'chart__legend';
  withPoints.forEach((line, i) => {
    const item = doc.createElement('li');
    item.className = 'chart__legendItem';
    item.dataset.series = String(i);
    item.textContent = line.label;
    legend.appendChild(item);
  });
  figure.appendChild(legend);

  figure.appendChild(table(
    doc,
    ['Series', 'Points', 'Latest'],
    withPoints.map((line) => [
      line.label,
      String(line.points.length),
      formatNumber(line.points[line.points.length - 1][1]),
    ]),
  ));
  return figure;
}

/**
 * The table that carries a chart's data in the document.
 * @param {Document} doc the document
 * @param {Array<string>} head the column names
 * @param {Array<Array<string>>} rows the rows
 * @param {Array<object>} [sources] the rows' own records, for the open action
 * @returns {HTMLElement} the table
 */
function table(doc, head, rows, sources) {
  const details = doc.createElement('details');
  details.className = 'chart__data';
  const summary = doc.createElement('summary');
  summary.textContent = `The ${rows.length} figures behind this chart`;
  details.appendChild(summary);

  const t = doc.createElement('table');
  const tr = doc.createElement('tr');
  for (const name of head) {
    const th = doc.createElement('th');
    th.textContent = name;
    tr.appendChild(th);
  }
  t.appendChild(tr);

  rows.forEach((row, i) => {
    const line = doc.createElement('tr');
    for (const cell of row) {
      const td = doc.createElement('td');
      td.textContent = cell;
      line.appendChild(td);
    }
    const open = sources?.[i]?.onOpen;
    const td = doc.createElement('td');
    if (open) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'linkButton';
      button.textContent = 'Open';
      button.addEventListener('click', open);
      td.appendChild(button);
    }
    line.appendChild(td);
    t.appendChild(line);
  });

  details.appendChild(t);
  return details;
}

/**
 * A label trimmed to fit, with an ellipsis rather than a hard cut.
 * @param {object} ctx the drawing context
 * @param {string} text the label
 * @param {number} max how wide it may be
 * @returns {string} the label
 */
function clip(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + '\u2026').width > max) {
    cut = cut.slice(0, -1);
  }
  return cut + '\u2026';
}

/**
 * A number a reader can take in at a glance.
 * @param {number} n the number
 * @returns {string} the text
 */
/**
 * One device's readings over the reports the platform holds.
 *
 * **IT DRAWS WHAT IS HELD AND NOTHING ELSE.** No smoothing, no interpolation, no point the
 * store does not have. That is not fastidiousness: a trend line is the most persuasive
 * object on a dashboard and the easiest to fabricate, and a curve through two real points
 * and eleven invented ones is indistinguishable on screen from a month of telemetry.
 *
 * **THE TABLE BESIDE IT IS THE DATA.** The canvas is the picture, exactly as in the other
 * two charts here, so a screen reader and a reader who wants the number rather than the
 * shape both get it. With more than a handful of reports the table states the first, the
 * last and the extremes rather than every row, and says that is what it is doing.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {HTMLElement} options.host where it goes
 * @param {Array<number[]>} options.points the reports, as index and value
 * @param {string} options.label what the value is
 * @param {number} options.dp how many decimal places the value carries
 * @returns {HTMLElement} the figure
 */
export function sparkline({ doc, host, points, label, dp = 1 }) {
  const figure = doc.createElement('figure');
  figure.className = 'chart chart--spark';
  host.appendChild(figure);

  const caption = doc.createElement('figcaption');
  caption.className = 'chart__caption';
  const axis = doc.createElement('p');
  axis.className = 'chart__axis';
  axis.textContent = `Vertical: ${label}. Horizontal: reports held, oldest first.`;
  caption.appendChild(axis);
  figure.appendChild(caption);

  const height = 96;
  const s = surface(doc, figure, height);
  if (s && points.length > 1) {
    const palette = readPalette(doc);
    const { ctx, width } = s;
    const ys = points.map((p) => p[1]);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const plotW = width - PAD.left - PAD.right;
    const plotH = height - PAD.top - PAD.bottom;
    const x = (i) => PAD.left + (i / (points.length - 1)) * plotW;
    const y = (v) => PAD.top + plotH - ((v - minY) / (maxY - minY || 1)) * plotH;

    ctx.strokeStyle = palette['border-subtle'];
    ctx.beginPath();
    ctx.moveTo(PAD.left, PAD.top);
    ctx.lineTo(PAD.left, height - PAD.bottom);
    ctx.lineTo(width - PAD.right, height - PAD.bottom);
    ctx.stroke();

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(x(i), y(p[1]));
      else ctx.lineTo(x(i), y(p[1]));
    });
    ctx.stroke();

    ctx.fillStyle = palette['text-tertiary'];
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(maxY.toFixed(dp), 4, PAD.top + 8);
    ctx.fillText(minY.toFixed(dp), 4, height - PAD.bottom);
  }

  // THE DATA, IN THE DOCUMENT. A single report draws no line — one point is not a trend —
  // and this is where its value still appears.
  const table = doc.createElement('table');
  table.className = 'chart__table';
  const head = doc.createElement('tr');
  for (const h of ['Report', label]) {
    const th = doc.createElement('th');
    th.textContent = h;
    head.appendChild(th);
  }
  table.appendChild(head);
  const shown = points.length <= 6
    ? points.map((p, i) => [`${i + 1}`, p[1]])
    : [
      ['first', points[0][1]],
      ['lowest', Math.min(...points.map((p) => p[1]))],
      ['highest', Math.max(...points.map((p) => p[1]))],
      ['latest', points[points.length - 1][1]],
    ];
  for (const [which, value] of shown) {
    const tr = doc.createElement('tr');
    for (const cell of [which, value.toFixed(dp)]) {
      const td = doc.createElement('td');
      td.textContent = cell;
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  figure.appendChild(table);

  if (points.length > 6) {
    const note = doc.createElement('p');
    note.className = 'chart__note';
    // NO SILENT SUMMARY. A table showing four of ninety rows without saying so reads as a
    // table of everything.
    note.textContent = `The table states the first, the extremes and the latest of `
      + `${points.length} reports. The line draws all of them.`;
    figure.appendChild(note);
  }

  return figure;
}

export function formatNumber(n) {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) >= 1000) return Math.round(n).toLocaleString('en-SG');
  if (Math.abs(n) >= 10) return n.toFixed(0);
  return n.toFixed(1);
}
