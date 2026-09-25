/**
 * charts.js — the drawing, in about two hundred lines and no dependency.
 *
 * **THE STACK RULES CLOSE THE DEPENDENCY LIST, AND A CHARTING LIBRARY IS THE COMMONEST WAY
 * THAT LIST GETS REOPENED.** Two chart types are needed here: stacked horizontal bars and a
 * device's own readings over time. Both are a loop and a path. A library would bring a hundred kilobytes, its own
 * colour opinions — which would immediately violate the no-colour-literals rule — and an
 * accessibility story we would then have to audit.
 *
 * **EVERY CHART CARRIES A TABLE.** The canvas is the picture; the table beside it is the
 * data, in the document, where a screen reader reaches it and a reader who wants the number
 * rather than the shape can have it. That is also why a chart never depends on colour to
 * distinguish its series: each one is named in a legend.
 *
 * **A CHART WITH NOTHING IN IT SAYS SO.** An empty pair of axes reads as a chart that is
 * still loading, or worse as a real measurement of zero.
 *
 * @module ui/charts
 */

import { readPalette } from './palette.js';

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
  // THE CONTENT BOX, NOT THE PADDING BOX: a canvas as wide as its card's padding box pushes
  // the card past the column it sits in.
  const style = doc.defaultView?.getComputedStyle(host);
  const inset = style
    ? (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0)
    : 0;
  const width = Math.max(240, (host.clientWidth || 640) - inset);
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
 * Horizontal bars, each a stack of segments in declared series.
 *
 * **ONE CHART SHAPE FOR THE WHOLE ANALYSIS TAB.** A comparison across schools is a bar per
 * school stacked by status, by avoidable and in-use draw, or by how a room differs from its
 * booking; a ranked list of circuits is the same chart with a bar per circuit. A single series
 * is a stack of one.
 *
 * **THE JUDGEMENT GOES ON THE MARK.** Where a series is avoidable draw it is drawn in its own
 * hue and hatched, so the potential saving is on the bar a reader is looking at rather than in
 * a caption underneath it — and the hatch, the legend's words and the table carry it for a
 * projector that flattens the palette.
 *
 * **A ROW OPENS WHAT IT NAMES**, from the canvas under the pointer and from the table's Open
 * button, which is the keyboard's way in.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {HTMLElement} options.host where it goes
 * @param {string} options.title what it shows
 * @param {string} options.valueAxis what the bars measure, with its unit
 * @param {string} [options.orderNote] how the rows are ordered, stated on screen
 * @param {string} [options.note] the window and report count, or any other qualification
 * @param {Array<{key: string, label: string, token: string, hatch?: boolean}>} options.series the series, in stacking order
 * @param {Array<{label: string, values: Record<string, number>, trailing?: string, detail?: string, onOpen?: Function}>} options.rows the rows, in the order drawn
 * @param {string} [options.emptyText] what an empty chart says
 * @param {(n: number) => string} [options.format] how a value is written
 * @returns {HTMLElement} the chart
 */
export function stackedBars({
  doc, host, title, valueAxis, orderNote = '', note = '', series, rows, emptyText,
  format = formatNumber,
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
  axis.textContent = `Bars: ${valueAxis}.${orderNote ? ` ${orderNote}` : ''}`;
  caption.appendChild(axis);
  if (note) {
    const p = doc.createElement('p');
    p.className = 'chart__note';
    p.textContent = note;
    caption.appendChild(p);
  }
  figure.appendChild(caption);

  // THE LEGEND NAMES EVERY COLOUR, so no series is carried by its hue alone.
  const legend = doc.createElement('ul');
  legend.className = 'chart__legend';
  for (const s of series) {
    const item = doc.createElement('li');
    item.className = 'chart__legendItem';
    const swatch = doc.createElement('span');
    swatch.className = 'chart__swatch';
    swatch.style.setProperty('--swatch', `var(--${s.token})`);
    if (s.hatch) swatch.dataset.hatch = 'true';
    swatch.setAttribute('aria-hidden', 'true');
    item.append(swatch, s.label);
    legend.appendChild(item);
  }
  figure.appendChild(legend);

  if (rows.length === 0) {
    // NOT AN EMPTY AXIS PAIR. An empty chart reads as still-loading, or as a measurement of
    // zero, and neither is what is being said.
    const empty = doc.createElement('p');
    empty.className = 'empty';
    empty.textContent = emptyText ?? 'Nothing in this window. No reading has been received that '
      + 'this chart could be drawn from.';
    figure.appendChild(empty);
    return figure;
  }

  const total = (r) => series.reduce((n, s) => n + (r.values[s.key] ?? 0), 0);
  const drawn = rows.slice(0, MAX_BARS);
  if (rows.length > drawn.length) {
    const capped = doc.createElement('p');
    capped.className = 'chart__note';
    capped.textContent = `Showing the first ${drawn.length} of ${rows.length}. The rest are in `
      + 'the table below; nothing has been dropped.';
    caption.appendChild(capped);
  }

  const step = 28;
  const height = Math.max(90, drawn.length * step + PAD.top + PAD.bottom);
  const s = surface(doc, figure, height);
  if (s) {
    const palette = readPalette(doc);
    const { canvas, ctx, width } = s;
    const max = Math.max(...drawn.map(total), 1);
    const left = Math.min(240, width * 0.34);
    const trailingW = Math.min(170, width * 0.2);
    const plotW = Math.max(40, width - left - trailingW - PAD.right);
    const barH = 16;

    ctx.strokeStyle = palette['border-subtle'];
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, PAD.top);
    ctx.lineTo(left, height - PAD.bottom);
    ctx.lineTo(left + plotW, height - PAD.bottom);
    ctx.stroke();

    ctx.font = '11px ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    const hatch = hatchPattern(doc, ctx, palette['surface-card']);

    drawn.forEach((r, i) => {
      const mid = PAD.top + i * step + step / 2;
      let x = left;
      for (const ser of series) {
        const v = r.values[ser.key] ?? 0;
        if (v <= 0) continue;
        const w = (v / max) * plotW;
        ctx.fillStyle = palette[ser.token];
        ctx.fillRect(x, mid - barH / 2, Math.max(1, w), barH);
        if (ser.hatch && hatch) {
          ctx.fillStyle = hatch;
          ctx.fillRect(x, mid - barH / 2, Math.max(1, w), barH);
        }
        x += w;
      }

      ctx.fillStyle = palette['text-secondary'];
      ctx.textAlign = 'right';
      ctx.fillText(clip(ctx, r.label, left - 10), left - 10, mid);

      ctx.fillStyle = palette['text-primary'];
      ctx.textAlign = 'left';
      ctx.fillText(clip(ctx, r.trailing ?? format(total(r)), trailingW - 8), x + 6, mid);
    });

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = palette['text-tertiary'];
    ctx.fillText('0', left, height - PAD.bottom + 6);

    // THE ROW UNDER THE POINTER OPENS WHAT IT NAMES.
    const rowAt = (event) => {
      const y = event.offsetY - PAD.top;
      const i = Math.floor(y / step);
      return y >= 0 && i >= 0 && i < drawn.length ? drawn[i] : null;
    };
    canvas.addEventListener('mousemove', (event) => {
      canvas.style.cursor = rowAt(event)?.onOpen ? 'pointer' : 'default';
    });
    canvas.addEventListener('click', (event) => rowAt(event)?.onOpen?.());
  }

  figure.appendChild(table(
    doc,
    ['', ...series.map((ser) => ser.label), valueAxis, ''],
    rows.map((r) => [
      r.label,
      ...series.map((ser) => (r.values[ser.key] ? format(r.values[ser.key]) : '—')),
      r.trailing ?? format(total(r)),
      r.detail ?? '',
    ]),
    rows,
  ));
  return figure;
}

/**
 * A diagonal hatch in the card's own ground, laid over a series that must read without its
 * colour.
 * @param {Document} doc the document
 * @param {CanvasRenderingContext2D} ctx the chart's context
 * @param {string} ink the hatch's colour, from a token
 * @returns {CanvasPattern|null} the pattern
 */
function hatchPattern(doc, ctx, ink) {
  const tile = doc.createElement('canvas');
  tile.width = 6;
  tile.height = 6;
  const t = tile.getContext('2d');
  if (!t) return null;
  t.strokeStyle = ink;
  t.globalAlpha = 0.55;
  t.lineWidth = 1.5;
  t.beginPath();
  t.moveTo(0, 6);
  t.lineTo(6, 0);
  t.stroke();
  return ctx.createPattern(tile, 'repeat');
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
