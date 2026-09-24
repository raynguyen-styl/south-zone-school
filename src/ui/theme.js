/**
 * theme.js — dark by default, light one keystroke away.
 *
 * **BOTH THEMES ARE REAL AND NEITHER IS A FALLBACK.** Dark is the default because this is a
 * mission-control surface and it is what the product should look like. Light exists because
 * the pitch room's projector is not ours, and a washed-out dark theme on a borrowed projector
 * is the difference between a product that looks considered and one that looks broken. Both
 * are audited to WCAG AA by `qa/wcag-contrast.mjs`.
 *
 * **THE SCENE HAS TO BE TOLD.** A three.js material holds a colour it was built with, so a
 * theme change that only swapped a CSS attribute would leave the twin in its midnight palette
 * on a white page. The change is announced and the scenes rebuild their palettes.
 *
 * @module ui/theme
 */

/** The two themes. Values, because they go in an attribute and into storage. */
export const THEME = Object.freeze({ DARK: 'dark', LIGHT: 'light' });

/** Where a viewer's choice is remembered, so a reload does not undo it mid-demonstration. */
const STORAGE_KEY = 'szs.theme';

/**
 * Reads the remembered choice.
 *
 * **A REFUSAL TO READ STORAGE IS NOT AN ERROR.** A private window, a locked-down browser or
 * a tightened cookie policy all throw here, and every one of them is a machine the
 * demonstration must still run on.
 *
 * @param {object} store the storage
 * @returns {string|null} the remembered theme, or null
 */
function remembered(store) {
  try {
    const value = store?.getItem(STORAGE_KEY);
    return value === THEME.DARK || value === THEME.LIGHT ? value : null;
  } catch {
    return null;
  }
}

/**
 * Creates the theme control.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} [options.store] where the choice is remembered
 * @param {() => void} [options.onChange] called after the theme has changed
 * @returns {object} the control
 */
export function createTheme({ doc, store, onChange }) {
  const root = doc.documentElement;
  const listeners = new Set();
  if (onChange) listeners.add(onChange);

  /** @returns {string} the theme in force right now */
  function current() {
    const explicit = root.getAttribute('data-theme');
    return explicit === THEME.LIGHT ? THEME.LIGHT : THEME.DARK;
  }

  /**
   * Applies a theme.
   * @param {string} theme the theme
   * @returns {void}
   */
  function apply(theme) {
    root.setAttribute('data-theme', theme);
    try {
      store?.setItem(STORAGE_KEY, theme);
    } catch {
      // A viewer who cannot persist a preference still gets the theme they asked for for
      // the length of this session, which is the length of the demonstration.
    }
    for (const listen of listeners) listen(theme);
  }

  // **DARK IS THE DEFAULT, NOT WHATEVER THE MACHINE ASKED FOR.** This is a mission-control
  // surface and dark is what the product looks like; light exists for a projector we do not
  // own. Deferring to `prefers-color-scheme` meant a laptop set to light mode opened the
  // demonstration in the projector theme, which is the wrong way round — the presenter
  // should choose that, in the room, when they see the projector.
  //
  // Applied before the first paint, so nobody sees a flash resolving to the other one.
  root.setAttribute('data-theme', remembered(store) ?? THEME.DARK);

  return {
    current,
    apply,

    /**
     * Both themes, as a list a control can draw itself from.
     *
     * **NEITHER IS A FALLBACK.** Dark is the default because this is a mission-control
     * surface; light is one press away because the pitch room's projector is not ours. A
     * control that offers them as two named choices says that; one that offers "the other
     * one" implies there is a real theme and an escape hatch.
     *
     * @returns {Array<{id: string, label: string}>} the two
     */
    choices() {
      return [
        { id: THEME.DARK, label: 'Dark' },
        { id: THEME.LIGHT, label: 'Light' },
      ];
    },

    /**
     * Switches to a named theme.
     *
     * A two-state switch has to say which theme IS in force, so it needs to ask for one by
     * name rather than for "the other one". `toggle` stays for the keyboard shortcut, which
     * genuinely does mean the other one.
     *
     * @param {string} id a `THEME` value
     * @returns {string} the theme now in force
     */
    set(id) {
      apply(id === THEME.LIGHT ? THEME.LIGHT : THEME.DARK);
      return current();
    },

    /** Switches to the other theme. @returns {string} the theme now in force */
    toggle() {
      const next = current() === THEME.DARK ? THEME.LIGHT : THEME.DARK;
      apply(next);
      return next;
    },

    /**
     * Registers a listener for theme changes.
     * @param {Function} listen called with the new theme
     * @returns {Function} the unsubscribe
     */
    onChange(listen) {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },

    /**
     * What the control should say.
     *
     * **IT NAMES WHAT PRESSING IT WILL DO**, not what is currently on. A button reading
     * "Dark" on a dark screen is ambiguous in a way that costs a presenter two seconds in
     * front of a room.
     *
     * @returns {string} the label
     */
    label() {
      return current() === THEME.DARK ? 'Light theme' : 'Dark theme';
    },
  };
}
