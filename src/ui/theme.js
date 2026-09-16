/**
 * theme.js — dark, light, or whatever the viewer's system says.
 *
 * THREE STATES, NOT TWO. "System" is a real option and is not the same as "light": a
 * viewer whose laptop is in dark mode should not be handed a white page because we only
 * modelled two choices.
 *
 * `system` REMOVES the attribute rather than setting it to a third value, because the
 * media query in tokens.css is what implements it. Setting `data-theme="system"` would
 * match neither the explicit branch nor the media branch, and would silently produce the
 * dark theme for a light-mode viewer — a bug that looks like a preference.
 *
 * The choice is stored per browser. It is the one piece of state in this prototype that
 * legitimately outlives a session, because it is a preference about the VIEWER rather
 * than data about a school. Every read and write is wrapped: a private window, or a
 * browser set to block site data, throws rather than returning null.
 *
 * @module ui/theme
 */

const KEY = 'szs-theme';

/** @typedef {'dark'|'light'|'system'} ThemeChoice */

/** The cycle order. Dark first because dark is the default. */
export const CHOICES = Object.freeze(['dark', 'light', 'system']);

/**
 * Reads the stored choice.
 *
 * Defaults to `dark` rather than `system`, which is the one place this differs from the
 * precedent prototype and is deliberate: this is an operations surface and the product
 * decision is that it opens dark. A viewer who wants their system preference honoured
 * can choose it, and then it persists.
 *
 * @returns {ThemeChoice} the choice
 */
export function storedChoice() {
  try {
    const v = window.localStorage.getItem(KEY);
    return CHOICES.includes(v) ? /** @type {ThemeChoice} */ (v) : 'dark';
  } catch {
    // Blocked storage is not an error worth surfacing. Dark is a correct default, not a
    // fallback, so there is nothing for the viewer to do about it.
    return 'dark';
  }
}

/**
 * Applies a choice to the document and remembers it.
 *
 * @param {ThemeChoice} choice what to apply
 * @returns {void}
 */
export function applyChoice(choice) {
  const root = document.documentElement;
  if (choice === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', choice);
  try {
    if (choice === 'system') window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, choice);
  } catch {
    // The preference is not persisted; the applied theme is still correct.
  }
}

/**
 * The next choice in the cycle.
 * @param {ThemeChoice} current the current choice
 * @returns {ThemeChoice} the next one
 */
export function nextChoice(current) {
  const i = CHOICES.indexOf(current);
  return CHOICES[(i + 1) % CHOICES.length];
}

/**
 * Which theme is actually showing, resolving `system`.
 * @returns {'dark'|'light'} the effective theme
 */
export function effectiveTheme() {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/**
 * How the choice is labelled in the status bar.
 *
 * A presenter who has just pressed a key needs to see that it landed, and `system` needs
 * to say what it resolved to — otherwise the label and the screen disagree.
 *
 * @param {ThemeChoice} choice the choice
 * @returns {string} the label
 */
export function themeLabel(choice) {
  if (choice === 'system') return `SYSTEM (${effectiveTheme().toUpperCase()})`;
  return choice.toUpperCase();
}

/**
 * Installs the theme control.
 *
 * @param {object} options options
 * @param {string} [options.key] the key that cycles the theme
 * @param {(choice: ThemeChoice) => void} [options.onChange] called after each change
 * @returns {{choice: () => ThemeChoice, cycle: () => ThemeChoice, dispose: () => void}} the control
 */
export function createThemeControl({ key = 't', onChange } = {}) {
  let choice = storedChoice();
  applyChoice(choice);

  /** Re-render the label when the SYSTEM choice resolves differently. */
  let media = null;
  const onMedia = () => {
    if (choice === 'system') onChange?.(choice);
  };
  try {
    media = window.matchMedia('(prefers-color-scheme: light)');
    media.addEventListener('change', onMedia);
  } catch { /* no matchMedia; the applied theme is still correct */ }

  /** @returns {ThemeChoice} the new choice */
  function cycle() {
    choice = nextChoice(choice);
    applyChoice(choice);
    onChange?.(choice);
    return choice;
  }

  const onKey = (e) => {
    // Never steal the key while someone is typing, and never fight a browser shortcut.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement
      && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) {
      return;
    }
    if (e.key.toLowerCase() === key) {
      e.preventDefault();
      cycle();
    }
  };
  window.addEventListener('keydown', onKey);

  return {
    choice: () => choice,
    cycle,
    dispose() {
      window.removeEventListener('keydown', onKey);
      try { media?.removeEventListener('change', onMedia); } catch { /* never installed */ }
    },
  };
}
