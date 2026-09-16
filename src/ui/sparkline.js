/**
 * sparkline.js — twenty-four points, no axis, no claims.
 *
 * **IT DRAWS ONLY WHAT EXISTS.** A device with no readings gets no sparkline — not an
 * empty frame, not a flat line at zero. A flat line is the single most convincing way to
 * render a dead sensor as a healthy one, which is the failure DoD 3 is named after.
 *
 * SVG rather than Canvas 2D, deliberately. Canvas is the right tool for the savings
 * view's real charts; for a twenty-four point line inside a table row that repaints on
 * every tick it is more code, it needs device-pixel-ratio handling, and it does not scale
 * with the layout for free.
 *
 * There is no stored history behind this. It is the engine's in-memory rolling window and
 * nothing on screen may imply otherwise.
 *
 * @module ui/sparkline
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** The user-space box. Wide and short, the proportions of a row. */
const W = 120;
const H = 24;

/** Below this there is no line to draw. One point is a dot, and a dot reads as a failure. */
const MIN_POINTS = 2;

/**
 * Turns values into a polyline's points attribute.
 *
 * Scaled to the window's OWN range rather than to the threshold, because the job of a
 * sparkline in a row that already states the reading and the limit is to show shape:
 * climbing, settled, or jumping about. A sparkline scaled to an absolute axis on a
 * 24-pixel canvas shows nothing at all.
 *
 * @param {number[]} values the window
 * @returns {string} the points attribute
 */
export function pointsFor(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  const step = values.length > 1 ? W / (values.length - 1) : 0;

  return values
    .map((v, i) => {
      // A dead-flat window is drawn on the centre line rather than at the bottom, so
      // "steady" does not look like "zero".
      const t = span === 0 ? 0.5 : (v - min) / span;
      const y = H - 2 - t * (H - 4);
      return `${(i * step).toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

/**
 * Whether there is anything worth drawing.
 * @param {number[]} values the window
 * @returns {boolean} true if a line can be drawn
 */
export function drawable(values) {
  return Array.isArray(values) && values.length >= MIN_POINTS;
}

/**
 * Creates a sparkline element, or null.
 *
 * Returns NULL rather than an empty element when there is nothing to draw, so a caller
 * has to decide what to say instead — which is the point.
 *
 * @param {number[]} values the rolling window
 * @param {string} [label] a spoken description
 * @returns {SVGElement|null} the sparkline, or null
 */
export function createSparkline(values, label = '') {
  if (!drawable(values)) return null;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'sparkline');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    label || `Last ${values.length} reports, most recent on the right`,
  );

  const line = document.createElementNS(SVG_NS, 'polyline');
  line.setAttribute('class', 'sparkline__line');
  line.setAttribute('points', pointsFor(values));
  svg.append(line);

  // A dot on the latest reading, so the direction of time is not something the reader
  // has to assume.
  const last = values[values.length - 1];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  const t = span === 0 ? 0.5 : (last - min) / span;
  const dot = document.createElementNS(SVG_NS, 'circle');
  dot.setAttribute('class', 'sparkline__now');
  dot.setAttribute('cx', String(W));
  dot.setAttribute('cy', (H - 2 - t * (H - 4)).toFixed(1));
  dot.setAttribute('r', '2');
  svg.append(dot);

  return svg;
}
