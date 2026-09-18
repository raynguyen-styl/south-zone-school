/**
 * dom.js — the smallest DOM these tests can be honest with.
 *
 * Not a browser. It implements exactly the surface `theme.js` and `alertBand.js` touch,
 * so that ordering, overflow, storage failure and theme resolution can be checked in
 * `node --test` without a headless browser in the loop. Anything that needs layout,
 * paint or real focus belongs in `qa/smoke.mjs`, which boots Chromium on purpose.
 *
 * A stub that quietly accepts a call the real DOM would reject is worse than no stub, so
 * this one keeps the same method names and the same return shapes and nothing else.
 */

/** @typedef {ReturnType<createElement>} StubElement */

/**
 * Creates a stub element.
 * @param {string} tag the tag name
 * @returns {object} the element
 */
export function createElement(tag) {
  /** @type {object} */
  const el = {
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    disabled: false,
    hidden: false,
    parentNode: null,
    type: '',
    title: '',
    href: '',
    id: '',
    dataset: {},
    attributes: {},
    children: [],
    listeners: {},
    classList: {
      add(...names) {
        const set = new Set(el.className.split(/\s+/).filter(Boolean));
        for (const n of names) set.add(n);
        el.className = [...set].join(' ');
      },
    },
    setAttribute(k, v) { el.attributes[k] = String(v); },
    getAttribute(k) { return k in el.attributes ? el.attributes[k] : null; },
    removeAttribute(k) { delete el.attributes[k]; },
    append(...nodes) {
      for (const n of nodes) { if (n && typeof n === 'object') n.parentNode = el; }
      el.children.push(...nodes);
    },
    /** Detaches this element from its parent, the way Element.remove does. */
    remove() {
      const parent = el.parentNode;
      if (!parent) return;
      parent.children = parent.children.filter((c) => c !== el);
      el.parentNode = null;
    },
    /**
     * The first descendant carrying a class. ONLY class selectors are supported — a stub
     * that accepted a selector it cannot honour would send you looking for a bug that is
     * not there.
     * @param {string} selector a `.class` selector
     * @returns {object|null} the match
     */
    querySelector(selector) {
      if (!selector.startsWith('.')) {
        throw new Error(`the test DOM only supports class selectors, not "${selector}"`);
      }
      const want = selector.slice(1);
      const walkFrom = (node) => {
        for (const c of node.children || []) {
          if (String(c.className).split(/\s+/).includes(want)) return c;
          const found = walkFrom(c);
          if (found) return found;
        }
        return null;
      };
      return walkFrom(el);
    },
    replaceChildren(...nodes) { el.children = [...nodes]; },
    /**
     * Records that focus was asked for, and moves none.
     *
     * REAL FOCUS IS SMOKE'S JOB, as the note at the top of this file says — there is no
     * layout here and nothing to paint a ring on. What a unit test can honestly check is
     * that the code ASKED, which is the part that gets forgotten: a drawer that opens
     * without moving focus strands a keyboard user outside it.
     * @returns {void}
     */
    focus() { el.focused = true; },
    addEventListener(type, fn) {
      (el.listeners[type] ||= []).push(fn);
    },
    removeEventListener(type, fn) {
      el.listeners[type] = (el.listeners[type] || []).filter((f) => f !== fn);
    },
    /**
     * Fires a listener, the way a click would.
     * @param {string} type the event type
     * @param {object} [event] the event
     * @returns {void}
     */
    dispatch(type, event = {}) {
      for (const fn of el.listeners[type] || []) fn(event);
    },
  };
  return el;
}

/**
 * Every element in a subtree, depth first.
 * @param {object} el the root
 * @returns {object[]} the elements
 */
export function walk(el) {
  const out = [el];
  for (const c of el.children || []) out.push(...walk(c));
  return out;
}

/**
 * Elements in a subtree carrying a class.
 * @param {object} el the root
 * @param {string} cls the class name
 * @returns {object[]} the matches
 */
export function byClass(el, cls) {
  return walk(el).filter((n) => String(n.className).split(/\s+/).includes(cls));
}

/**
 * All text in a subtree, joined.
 * @param {object} el the root
 * @returns {string} the text
 */
export function textOf(el) {
  return walk(el).map((n) => n.textContent).filter(Boolean).join(' ');
}

/**
 * Installs the globals `theme.js` and `alertBand.js` expect.
 *
 * @param {object} [options] options
 * @param {boolean} [options.storageThrows] simulate a private window
 * @param {boolean} [options.prefersLight] what the media query reports
 * @param {boolean} [options.noMatchMedia] simulate a browser without matchMedia
 * @returns {{root: object, store: Map<string, string>, restore: () => void}} the harness
 */
export function installDom({
  storageThrows = false, prefersLight = false, noMatchMedia = false,
} = {}) {
  const root = createElement('html');
  /** @type {Map<string, string>} */
  const store = new Map();

  const storage = {
    getItem(k) {
      if (storageThrows) throw new Error('storage is blocked');
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      if (storageThrows) throw new Error('storage is blocked');
      store.set(k, String(v));
    },
    removeItem(k) {
      if (storageThrows) throw new Error('storage is blocked');
      store.delete(k);
    },
  };

  const previous = {
    document: globalThis.document,
    window: globalThis.window,
  };

  const win = {
    localStorage: storage,
    listeners: {},
    addEventListener(type, fn) { (win.listeners[type] ||= []).push(fn); },
    removeEventListener(type, fn) {
      win.listeners[type] = (win.listeners[type] || []).filter((f) => f !== fn);
    },
    /**
     * Fires a window-level event.
     * @param {string} type the type
     * @param {object} event the event
     * @returns {void}
     */
    dispatch(type, event) {
      for (const fn of win.listeners[type] || []) fn(event);
    },
    matchMedia(query) {
      if (noMatchMedia) throw new Error('matchMedia is unavailable');
      return {
        media: query,
        matches: query.includes('light') ? prefersLight : !prefersLight,
        addEventListener() {},
        removeEventListener() {},
      };
    },
  };

  globalThis.document = {
    documentElement: root,
    createElement,
    // The campus map builds SVG. The stub does not distinguish namespaces — it has no
    // rendering to get wrong — but it must accept the call, because a stub that rejects
    // something the real DOM accepts sends you looking for a bug that is not there.
    createElementNS: (_ns, tag) => createElement(tag),
  };
  globalThis.window = win;
  globalThis.HTMLElement = function HTMLElement() {};

  return {
    root,
    store,
    window: win,
    restore() {
      globalThis.document = previous.document;
      globalThis.window = previous.window;
    },
  };
}
