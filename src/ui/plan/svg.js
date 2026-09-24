/**
 * svg.js — the few things every plan needs to draw itself.
 *
 * **SVG, BECAUSE EVERYTHING ON A PLAN IS A THING A READER CLICKS AND READS.** A room, a
 * block, a school and a device are real elements here: they take a role, a tab stop, an
 * accessible name and a `data-status`, the severity word on them is document text that a
 * screen reader and `innerText` can reach, and their colour is `fill: var(--token)` in the
 * stylesheet — so the plan is themed by the same tokens as everything else with no retheme
 * step and no hex anywhere near a view.
 *
 * Coordinates on a plan are metres; on the island they are the projector's units. Strokes
 * that must stay a pixel wide whatever the scale carry `vector-effect: non-scaling-stroke`
 * in the stylesheet; text is set in the plan's own units so it scales with the drawing.
 *
 * @module ui/plan/svg
 */

import { DEVICE_ICONS, iconId } from '../../data/deviceIcons.js';

const NS = 'http://www.w3.org/2000/svg';

/**
 * An SVG element with attributes.
 * @param {Document} doc the document
 * @param {string} name the tag
 * @param {Record<string, string|number|null|undefined>} [attrs] attributes; null and undefined are skipped
 * @returns {SVGElement} the element
 */
export function el(doc, name, attrs = {}) {
  const node = doc.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    node.setAttribute(key, String(value));
  }
  return node;
}

/**
 * The root of a plan, sized to fill its stage.
 * @param {Document} doc the document
 * @param {string} viewBox the view box
 * @param {string} label what the drawing is, for a screen reader
 * @returns {SVGSVGElement} the root
 */
export function root(doc, viewBox, label) {
  const svg = el(doc, 'svg', {
    viewBox, preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': label,
  });
  svg.classList.add('plan');
  svg.appendChild(defs(doc));
  return svg;
}

/**
 * A path for a ring, with an optional hole cut out of it.
 * @param {ReadonlyArray<[number, number]>} ring the outer ring
 * @param {ReadonlyArray<[number, number]>|null} [hole] a ring to cut out
 * @returns {string} the path data
 */
export function ringPath(ring, hole = null) {
  const part = (r) => `M${r.map((p) => `${round(p[0])} ${round(p[1])}`).join('L')}Z`;
  return hole ? `${part(ring)} ${part(hole)}` : part(ring);
}

/**
 * The extent of a set of points.
 * @param {Iterable<[number, number]>} points the points
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} the extent
 */
export function extent(points) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return {
    minX, minY, maxX, maxY,
  };
}

/**
 * A view box fitted to an extent with a margin.
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} box the extent
 * @param {number} pad the margin, in the drawing's units
 * @returns {string} the view box
 */
export function viewBoxFor(box, pad) {
  return `${round(box.minX - pad)} ${round(box.minY - pad)} `
    + `${round(box.maxX - box.minX + pad * 2)} ${round(box.maxY - box.minY + pad * 2)}`;
}

/**
 * A line of text, in the drawing's units.
 * @param {Document} doc the document
 * @param {number} x where
 * @param {number} y where
 * @param {string} content what
 * @param {object} [options] options
 * @param {string} [options.cls] a class
 * @param {number} [options.size] the font size, in the drawing's units
 * @param {string} [options.anchor] start, middle or end
 * @returns {SVGTextElement} the text
 */
export function text(doc, x, y, content, { cls, size, anchor = 'middle' } = {}) {
  const node = el(doc, 'text', {
    x: round(x), y: round(y), 'text-anchor': anchor, 'font-size': size,
  });
  if (cls) node.setAttribute('class', cls);
  node.textContent = content;
  return node;
}

/**
 * Makes a group behave as a button: role, tab stop, name, click and keyboard.
 *
 * **BOTH GESTURES FROM A KEYBOARD.** A plan a presenter drives with a trackpad is a plan an
 * evaluator drives with Tab and Enter, and a thing that cannot be focused cannot be read by a
 * screen reader either.
 *
 * @param {SVGElement} node the group
 * @param {string} label its accessible name
 * @param {() => void} onActivate what it does
 * @returns {SVGElement} the same node
 */
export function control(node, label, onActivate) {
  node.setAttribute('role', 'button');
  node.setAttribute('tabindex', '0');
  node.setAttribute('aria-label', label);
  node.addEventListener('click', (event) => {
    event.stopPropagation();
    onActivate();
  });
  node.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      onActivate();
    }
  });
  return node;
}

/**
 * The inspect control: the second gesture, drawn on the thing itself.
 *
 * Small, quiet, and on a healthy thing as much as on a broken one — a product where only
 * the broken things can be examined cannot be examined before it breaks.
 *
 * @param {Document} doc the document
 * @param {number} x where
 * @param {number} y where
 * @param {number} r how big, in the drawing's units
 * @param {string} label what it inspects
 * @param {() => void} onInspect what it does
 * @returns {SVGElement} the control
 */
export function inspect(doc, x, y, r, label, onInspect) {
  const g = el(doc, 'g', { class: 'plan__inspect', transform: `translate(${round(x)} ${round(y)})` });
  g.appendChild(el(doc, 'circle', { r }));
  g.appendChild(text(doc, 0, r * 0.38, 'i', { size: r * 1.15 }));
  return control(g, label, onInspect);
}

/**
 * What every plan defines once: the hatch that means STALE and the icon for every type.
 * @param {Document} doc the document
 * @returns {SVGDefsElement} the defs
 */
function defs(doc) {
  const d = el(doc, 'defs');
  // THE HATCH MEANS STALE. Diagonal lines in the stale token, so a room whose devices have
  // all fallen silent is told apart from a coloured room by shape as well as by hue.
  const hatch = el(doc, 'pattern', {
    id: 'stale-hatch', patternUnits: 'userSpaceOnUse', width: 1.2, height: 1.2,
    patternTransform: 'rotate(45)',
  });
  hatch.appendChild(el(doc, 'line', {
    class: 'plan__hatch', x1: 0, y1: 0, x2: 0, y2: 1.2,
  }));
  d.appendChild(hatch);
  for (const [type, path] of Object.entries(DEVICE_ICONS)) {
    const symbol = el(doc, 'symbol', { id: iconId(type), viewBox: '0 0 24 24' });
    symbol.appendChild(el(doc, 'path', { d: path, class: 'plan__iconPath' }));
    d.appendChild(symbol);
  }
  return d;
}

/** @param {number} n a number @returns {number} to a hundredth */
export function round(n) {
  return Math.round(n * 100) / 100;
}
