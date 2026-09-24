/**
 * palette.js — the charts' colours, read from the theme rather than written here.
 *
 * **NOT ONE COLOUR LITERAL LIVES IN A VIEW MODULE, AND THAT IS ENFORCED.**
 * `qa/no-colour-literals.mjs` fails the build on a hex value anywhere but `theme/tokens.css`.
 * The plans are SVG and take their colours from the stylesheet directly; the charts are
 * Canvas 2D and cannot, so they ask the document what the current theme's tokens resolve to
 * and paint from the answer — and repaint when the theme changes, so the one screen a buyer
 * photographs is never the one that ignored the switch.
 *
 * @module ui/palette
 */

/** Every token a chart may use. Closed, so a typo fails loudly rather than painting black. */
const TOKENS = Object.freeze([
  'status-ok', 'status-warn', 'status-alarm', 'status-stale', 'status-idle',
  'energy-low', 'energy-typical', 'energy-high',
  'avoidable', 'avoidable-bg',
  'surface-card', 'surface-sunken', 'surface-raised',
  'border-subtle', 'border-strong', 'border-interactive',
  'text-primary', 'text-secondary', 'text-tertiary',
  'accent', 'accent-contrast',
]);

/**
 * Reads the current theme's chart palette off the document.
 *
 * @param {Document} doc the document
 * @returns {Readonly<Record<string, string>>} token name to resolved colour
 * @throws {Error} if a declared token resolves to nothing
 */
export function readPalette(doc) {
  const style = doc.defaultView.getComputedStyle(doc.documentElement);
  const out = {};
  const missing = [];
  for (const name of TOKENS) {
    const value = style.getPropertyValue(`--${name}`).trim();
    // A TOKEN THAT RESOLVES TO NOTHING PAINTS BLACK, and a black bar on a dark chart is
    // invisible rather than wrong-looking — the worst way for this to fail.
    if (!value) missing.push(name);
    out[name] = value;
  }
  if (missing.length > 0) {
    throw new Error(
      `the theme does not define ${missing.map((m) => `--${m}`).join(', ')}. A chart token `
      + 'that resolves to nothing paints black, which on a dark chart is invisible rather '
      + 'than obviously wrong.',
    );
  }
  return Object.freeze(out);
}
