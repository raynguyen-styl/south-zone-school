/**
 * markers.js — one vocabulary for everything on a plan, at every altitude.
 *
 * **COUNTS AS BADGES, THE NAME ON HOVER, NO STANDING TEXT.** A school, a block, a room and a
 * device are each marked the same way: their status as a tint or a ring, what is open inside
 * them as badges at fixed corners, and their name — with what is open written out — in a card
 * that comes up on hover or keyboard focus. A plan with a label on every block and every room
 * reads as a wall of text, and the one thing that matters is buried in it.
 *
 * **THE CORNER AND THE FILL ARE PART OF THE CODE.** Critical is solid at the top right,
 * warning is outlined at the bottom right, not reporting is dashed at the bottom left, always.
 * A badge is read by where it sits and by how it is drawn as well as by its tint, so colour is
 * still never the only signal — and the word itself is in the panel beside the plan, in every
 * accessible name and in every card.
 *
 * **HTML OVER THE SVG, SIZED IN PIXELS.** A badge must be the same size on the island, where a
 * unit is about a pixel, and in a room, where a metre is eighty. The plan keeps its SVG for
 * geometry; this overlay holds the markers and maps a plan point to pixels with the arithmetic
 * of `preserveAspectRatio="xMidYMid meet"` and the overlay's client size — which ignores CSS
 * transforms, so a layout taken while the plan is zooming is still right.
 *
 * @module ui/plan/markers
 */

import { STATUS, STATUS_WORDS } from '../../platform/rollup.js';

/** The three counts a badge can carry, worst first, with the phrase each is written out as. */
const BADGES = Object.freeze([
  Object.freeze({ key: 'critical', phrase: 'critical' }),
  Object.freeze({ key: 'stale', phrase: 'not reporting' }),
  Object.freeze({ key: 'warning', phrase: 'warning' }),
]);

/** Above this a badge stops counting; the card and the panel carry the exact figure. */
const BADGE_CAP = 99;

/**
 * The figure a badge prints. Zero is never a badge, so it is never asked for.
 * @param {number} n the count
 * @returns {string} the figure
 */
export function badgeFigure(n) {
  return n > BADGE_CAP ? `${BADGE_CAP}+` : String(n);
}

/**
 * The counts that draw a badge, worst first. A zero draws nothing.
 * @param {{critical?: number, stale?: number, warning?: number}|null} counts the roll-up counts
 * @returns {Array<{key: string, n: number, phrase: string}>} the badges
 */
export function badgesFor(counts) {
  if (!counts) return [];
  return BADGES.filter((b) => (counts[b.key] ?? 0) > 0)
    .map((b) => ({ key: b.key, n: counts[b.key], phrase: b.phrase }));
}

/**
 * What is open, written out: "2 critical, 1 not reporting". Empty when nothing is.
 * @param {{critical?: number, stale?: number, warning?: number}|null} counts the counts
 * @returns {string} the phrase
 */
export function countsInWords(counts) {
  return badgesFor(counts).map((b) => `${b.n} ${b.phrase}`).join(', ');
}

/**
 * The badges for a set of counts, at their corners.
 * @param {Document} doc the document
 * @param {object|null} counts the counts
 * @param {object} [options] options
 * @param {boolean} [options.dots] draw an empty dot per state rather than a figure (a device)
 * @returns {HTMLElement[]} the badges
 */
export function badgeNodes(doc, counts, { dots = false } = {}) {
  return badgesFor(counts).map((b) => {
    const node = doc.createElement('span');
    node.className = `badge badge--${b.key}${dots ? ' badge--dot' : ''}`;
    node.setAttribute('aria-hidden', 'true');
    if (!dots) node.textContent = badgeFigure(b.n);
    return node;
  });
}

/**
 * Badges in a row, for a control that is not on a plan — the floor picker's levels.
 * @param {Document} doc the document
 * @param {object|null} counts the counts
 * @returns {HTMLElement} the row, empty when nothing is open
 */
export function badgeRow(doc, counts) {
  const row = doc.createElement('span');
  row.className = 'badgeRow';
  row.setAttribute('aria-hidden', 'true');
  row.append(...badgeNodes(doc, counts));
  return row;
}

/**
 * The inside of a hover card.
 *
 * @param {Document} doc the document
 * @param {object} spec what it says
 * @param {string} spec.name the thing's name
 * @param {string} [spec.meta] one line of where or what it is
 * @param {string} spec.status its status
 * @param {object|null} [spec.counts] what is open inside it
 * @param {string[]} [spec.lines] further lines, such as a reading
 * @param {string} [spec.quiet] what to say when nothing is open, in place of the status word
 * @returns {HTMLElement[]} the card's children
 */
export function cardBody(doc, {
  name, meta = '', status, counts = null, lines = [], quiet = null,
}) {
  const out = [];
  const title = doc.createElement('span');
  title.className = 'markerCard__name';
  title.textContent = name;
  out.push(title);
  if (meta) {
    const where = doc.createElement('span');
    where.className = 'markerCard__meta';
    where.textContent = meta;
    out.push(where);
  }
  for (const line of lines.filter(Boolean)) {
    const node = doc.createElement('span');
    node.className = 'markerCard__line';
    node.textContent = line;
    out.push(node);
  }
  const open = badgesFor(counts);
  const row = doc.createElement('span');
  row.className = 'markerCard__counts';
  if (open.length > 0) {
    for (const b of open) {
      const item = doc.createElement('span');
      item.className = 'markerCard__count';
      const badge = doc.createElement('span');
      badge.className = `badge badge--${b.key}`;
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = badgeFigure(b.n);
      item.append(badge, `${b.n} ${b.phrase}`);
      row.appendChild(item);
    }
  } else {
    const word = doc.createElement('span');
    word.className = 'markerCard__word';
    word.dataset.status = status;
    word.textContent = quiet ?? STATUS_WORDS[status] ?? '';
    row.appendChild(word);
  }
  out.push(row);
  return out;
}

/**
 * A point marker: a disc in a status ring, badges at its corners, and its card.
 *
 * The button is the control: activating any part of it — the disc, the ring or a badge —
 * does the one thing it does.
 *
 * @param {Document} doc the document
 * @param {object} spec what it is
 * @param {string} spec.kind `school` or `device`, for the stylesheet
 * @param {Record<string, string>} spec.data data attributes, such as the school's id
 * @param {HTMLElement|SVGElement} spec.face what the disc shows: a crest, a monogram or an icon
 * @param {() => void} spec.onOpen what activating it does
 * @returns {{element: HTMLButtonElement, update: (state: object) => void}} the marker
 */
export function pointMarker(doc, {
  kind, data = {}, face, onOpen,
}) {
  const element = doc.createElement('button');
  element.type = 'button';
  element.className = `marker marker--${kind}`;
  for (const [key, value] of Object.entries(data)) element.dataset[key] = value;

  const disc = doc.createElement('span');
  disc.className = 'marker__disc';
  disc.appendChild(face);
  element.appendChild(disc);

  const badges = doc.createElement('span');
  badges.className = 'marker__badges';
  element.appendChild(badges);

  const card = doc.createElement('span');
  card.className = 'markerCard';
  card.setAttribute('aria-hidden', 'true');
  element.appendChild(card);

  element.addEventListener('click', (event) => {
    event.stopPropagation();
    onOpen();
  });

  return {
    element,
    card,
    /**
     * Writes a status, its counts, its card and its accessible name.
     * @param {object} state the state
     * @param {string} state.status the status
     * @param {object|null} state.counts what is open
     * @param {boolean} [state.dots] draw state dots rather than figures
     * @param {boolean} [state.selected] whether it is the selected thing
     * @param {object} state.card what the card says
     * @param {string} state.label the accessible name
     * @returns {void}
     */
    update({
      status, counts, dots = false, selected = false, card: said, label,
    }) {
      element.dataset.status = status;
      if (selected) element.dataset.selected = 'true';
      else delete element.dataset.selected;
      badges.replaceChildren(...badgeNodes(doc, counts, { dots }));
      card.replaceChildren(...cardBody(doc, { ...said, status, counts: dots ? null : counts }));
      element.setAttribute('aria-label', label);
    },
  };
}

/**
 * A catalogue school: a dot, and its name on hover.
 * @param {Document} doc the document
 * @param {object} spec what it is
 * @param {Record<string, string>} spec.data data attributes
 * @param {string} spec.name its name
 * @param {string} spec.meta one line of what it is
 * @param {string} spec.label its accessible name
 * @param {() => void} spec.onOpen what activating it does
 * @returns {{element: HTMLButtonElement, card: HTMLElement}} the dot
 */
export function dotMarker(doc, {
  data = {}, name, meta, label, onOpen,
}) {
  const element = doc.createElement('button');
  element.type = 'button';
  element.className = 'marker marker--dot';
  for (const [key, value] of Object.entries(data)) element.dataset[key] = value;
  element.setAttribute('aria-label', label);
  const card = doc.createElement('span');
  card.className = 'markerCard';
  card.setAttribute('aria-hidden', 'true');
  const title = doc.createElement('span');
  title.className = 'markerCard__name';
  title.textContent = name;
  const where = doc.createElement('span');
  where.className = 'markerCard__meta';
  where.textContent = meta;
  card.append(title, where);
  element.appendChild(card);
  element.addEventListener('click', (event) => {
    event.stopPropagation();
    onOpen();
  });
  return { element, card };
}

/**
 * An area's badges: the corners of a small invisible head at the area's anchor. The area
 * itself — a block, a room — is the head, drawn by the plan, and stays the control.
 * @param {Document} doc the document
 * @returns {{element: HTMLElement, update: (counts: object|null) => void}} the cluster
 */
export function areaBadges(doc) {
  const element = doc.createElement('span');
  element.className = 'marker marker--area';
  element.setAttribute('aria-hidden', 'true');
  return {
    element,
    update(counts) {
      element.replaceChildren(...badgeNodes(doc, counts));
      element.hidden = element.childElementCount === 0;
    },
  };
}

/**
 * Pushes one pair of heads apart if they are closer than they may be.
 * @param {object} a one head
 * @param {object} b the other
 * @param {number} min how close two heads may be, in pixels
 * @param {number} seed a direction for two heads on the same point
 * @returns {void}
 */
function pushApart(a, b, min, seed) {
  let dx = b.px - a.px;
  let dy = b.py - a.py;
  let d = Math.hypot(dx, dy);
  if (d >= min) return;
  if (d < 0.01) {
    dx = Math.cos(seed);
    dy = Math.sin(seed);
    d = 1;
  }
  const push = (min - d) / 2;
  a.px -= (dx / d) * push;
  a.py -= (dy / d) * push;
  b.px += (dx / d) * push;
  b.py += (dy / d) * push;
}

/**
 * Separates colliding heads, in pixels, and leaves their ground points where they are.
 *
 * **GROUND POINTS NEVER MOVE; HEADS DO.** Two schools a kilometre apart are twenty pixels
 * apart on the island. Their heads are pushed apart just far enough for every badge to show,
 * with a weak pull back to the ground so they separate no further than they must. The same
 * input always gives the same picture: no randomness, a fixed number of passes.
 *
 * @param {Array<{gx: number, gy: number, px: number, py: number}>} heads the heads
 * @param {number} min how close two heads may be
 * @returns {void}
 */
export function separate(heads, min) {
  if (heads.length < 2) return;
  for (let iter = 0; iter < 120; iter += 1) {
    for (let i = 0; i < heads.length; i += 1) {
      for (let j = i + 1; j < heads.length; j += 1) pushApart(heads[i], heads[j], min, i + j);
    }
    if (iter >= 90) continue;
    for (const it of heads) {
      it.px += (it.gx - it.px) * 0.04;
      it.py += (it.gy - it.py) * 0.04;
    }
  }
}

/**
 * Parses a view box string.
 * @param {string} viewBox the view box
 * @returns {[number, number, number, number]} x, y, width, height
 */
function parseViewBox(viewBox) {
  const [x, y, w, h] = viewBox.trim().split(/[\s,]+/).map(Number);
  return [x, y, w, h];
}

/**
 * The layer that holds a plan's markers and keeps them where the plan says they are.
 *
 * @param {Document} doc the document
 * @param {object} spec the plan it sits on
 * @param {string} spec.viewBox the plan's view box
 * @param {boolean} [spec.fan] lift and separate colliding point markers
 * @returns {object} the overlay
 */
export function createOverlay(doc, { viewBox, fan = false }) {
  const [vx, vy, vw, vh] = parseViewBox(viewBox);
  const element = doc.createElement('div');
  element.className = 'markers';

  const stems = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  stems.setAttribute('class', 'markers__stems');
  stems.setAttribute('aria-hidden', 'true');
  element.appendChild(stems);

  // ONE CARD FOR EVERY AREA, positioned at whichever area the pointer or focus is on.
  const shared = doc.createElement('div');
  shared.className = 'markerCard markerCard--shared';
  shared.setAttribute('aria-hidden', 'true');
  shared.hidden = true;
  element.appendChild(shared);

  /** @type {Array<{el: HTMLElement, x: number, y: number, head: boolean, card: HTMLElement|null, px?: number, py?: number}>} */
  const items = [];
  let observer = null;
  let sharedAt = null;

  /**
   * A plan point in overlay pixels.
   * @param {number} x plan x
   * @param {number} y plan y
   * @returns {[number, number]} pixels
   */
  function project(x, y) {
    const w = element.clientWidth;
    const h = element.clientHeight;
    const k = Math.min(w / vw, h / vh);
    return [(w - vw * k) / 2 + (x - vx) * k, (h - vh * k) / 2 + (y - vy) * k];
  }

  /**
   * Which way a card opens, away from the nearest edge.
   * @param {HTMLElement} card the card
   * @param {number} x where the marker is
   * @param {number} y where the marker is
   * @returns {void}
   */
  function orient(card, x, y) {
    if (!card) return;
    const w = element.clientWidth;
    card.dataset.side = y < 130 ? 'below' : 'above';
    if (x < 150) card.dataset.align = 'start';
    else if (x > w - 150) card.dataset.align = 'end';
    else delete card.dataset.align;
  }

  /** Places everything, separating colliding heads where asked. */
  function layout() {
    const w = element.clientWidth;
    const h = element.clientHeight;
    if (!w || !h) return;
    stems.setAttribute('viewBox', `0 0 ${w} ${h}`);
    for (const it of items) {
      [it.gx, it.gy] = project(it.x, it.y);
      it.px = it.gx;
      it.py = it.gy;
    }

    if (fan) {
      const size = Number.parseFloat(getComputedStyle(element).getPropertyValue('--marker-head')) || 38;
      separate(items.filter((it) => it.head), size + 34);
    }

    stems.replaceChildren();
    for (const it of items) {
      it.el.style.transform = `translate(${it.px}px, ${it.py}px)`;
      orient(it.card, it.px, it.py);
      if (it.head && Math.hypot(it.px - it.gx, it.py - it.gy) > 3) {
        const line = doc.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('class', 'markers__stem');
        line.setAttribute('x1', it.gx);
        line.setAttribute('y1', it.gy);
        line.setAttribute('x2', it.px);
        line.setAttribute('y2', it.py);
        const ground = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
        ground.setAttribute('class', 'markers__ground');
        ground.setAttribute('cx', it.gx);
        ground.setAttribute('cy', it.gy);
        ground.setAttribute('r', 3.5);
        stems.append(line, ground);
      }
    }
    if (sharedAt) placeShared(sharedAt);
  }

  /**
   * Positions the shared card at an area's anchor.
   * @param {[number, number]} at the plan point
   * @returns {void}
   */
  function placeShared(at) {
    const [x, y] = project(at[0], at[1]);
    // Left and top, not a transform: the stylesheet's transform is what opens the card above
    // or below the anchor and away from the nearest edge.
    shared.style.left = `${x}px`;
    shared.style.top = `${y}px`;
    orient(shared, x, y);
  }

  return {
    element,

    /**
     * Adds a marker at a plan point.
     * @param {HTMLElement} el the marker
     * @param {[number, number]} at where, in plan units
     * @param {object} [options] options
     * @param {boolean} [options.head] a point marker that may be lifted clear of a collision
     * @param {HTMLElement|null} [options.card] its own card, to orient
     * @returns {void}
     */
    add(el, at, { head = false, card = null } = {}) {
      items.push({
        el, x: at[0], y: at[1], head, card,
      });
      shared.before(el);
    },

    /**
     * Wires an SVG area to the shared card: hover or focus shows it at the anchor.
     * @param {SVGElement} area the area's group
     * @param {[number, number]} at its anchor
     * @param {() => object} said what the card should say, asked for when it opens
     * @returns {void}
     */
    describe(area, at, said) {
      const show = () => {
        sharedAt = at;
        shared.replaceChildren(...cardBody(doc, said()));
        shared.hidden = false;
        placeShared(at);
      };
      const hide = () => {
        sharedAt = null;
        shared.hidden = true;
      };
      area.addEventListener('pointerenter', show);
      area.addEventListener('pointerleave', hide);
      area.addEventListener('focus', show);
      area.addEventListener('blur', hide);
    },

    layout,

    /** Starts following the overlay's size. Called once the plan is in the document. */
    mount() {
      layout();
      if (typeof ResizeObserver === 'function' && !observer) {
        observer = new ResizeObserver(() => layout());
        observer.observe(element);
      }
    },

    /** Stops following it. */
    destroy() {
      observer?.disconnect();
      observer = null;
    },
  };
}

/**
 * The quiet line a card shows when nothing is open, for a status that is not a severity.
 * @param {string} status the status
 * @returns {string|null} the line, or null to use the status word
 */
export function quietLine(status) {
  if (status === STATUS.NORMAL) return 'Normal, nothing open';
  return null;
}
