/**
 * palette.js — the scene's colours, read from the theme rather than written here.
 *
 * **NOT ONE COLOUR LITERAL LIVES IN A SCENE MODULE, AND THAT IS ENFORCED.**
 * `qa/no-colour-literals.mjs` fails the build on a hex value anywhere but `theme/tokens.css`,
 * and three.js material colours are inside its scope. So the scene asks the document what
 * the current theme's tokens resolve to and builds its materials from the answer.
 *
 * **WHICH MEANS THE THEME TOGGLE ACTUALLY WORKS IN THREE DIMENSIONS.** A scene built with
 * baked colours would keep its midnight palette when the room's projector forced the light
 * theme, and the one screen the buyer photographs would be the one that ignored the switch.
 * Rebuilding the palette on a theme change and reassigning the materials is a few lines;
 * discovering the problem in the room is not.
 *
 * @module scene/palette
 */

/** Every token a scene may use. Closed, so a typo fails loudly rather than drawing black. */
const TOKENS = Object.freeze([
  'scene-fog', 'scene-key', 'scene-fill', 'scene-estate-glow', 'scene-slab',
  'scene-slab-edge',
  'map-sea', 'map-land', 'map-land-side', 'map-estate', 'map-estate-side', 'map-label',
  'map-shadow',
  'status-ok', 'status-warn', 'status-alarm', 'status-stale', 'status-idle',
  'status-ok-bg', 'status-warn-bg', 'status-alarm-bg', 'status-stale-bg', 'status-idle-bg',
  'energy-low', 'energy-typical', 'energy-high',
  'trade-electrical', 'trade-plumbing', 'trade-cleaning', 'trade-mechanical',
  'trade-general', 'trade-ink',
  'avoidable', 'avoidable-bg',
  'surface-card', 'surface-sunken', 'surface-raised',
  'border-subtle', 'border-strong', 'border-interactive',
  'text-primary', 'text-secondary', 'text-tertiary',
  'accent', 'accent-contrast',
  'crest-plate', 'crest-ink', 'crest-ring', 'crest-ring-open', 'pin-stem',
  'hatch-none', 'hatch-stale',
]);

/**
 * Reads the current theme's scene palette off the document.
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
    // A TOKEN THAT RESOLVES TO NOTHING IS A BLACK MATERIAL, and a black building on a dark
    // scene is invisible rather than wrong-looking — which is the worst way for this to
    // fail, because nobody reports it.
    if (!value) missing.push(name);
    out[name] = value;
  }
  if (missing.length > 0) {
    throw new Error(
      `the theme does not define ${missing.map((m) => `--${m}`).join(', ')}. A scene token `
      + 'that resolves to nothing draws as black, which on a dark scene is invisible rather '
      + 'than obviously wrong.',
    );
  }
  return Object.freeze(out);
}

/**
 * Sets a node's text only when it differs.
 *
 * **ASSIGNING `textContent` REPLACES THE CHILD TEXT NODE EVEN WHEN THE TEXT IS THE SAME.**
 * On a scene that updates every report that is a DOM mutation a dozen times a minute for no
 * change at all, and it is the last thing standing between "the map stopped blinking" and
 * "nothing moves unless something moved".
 *
 * @param {HTMLElement|null} node the node
 * @param {string} text what it should say
 * @returns {void}
 */
export function setText(node, text) {
  if (node && node.textContent !== text) node.textContent = text;
}

/**
 * The colour a status's LABEL is drawn in — always the full-strength one.
 *
 * The fill recedes for NORMAL; the word beside it does not, because a reader scanning the
 * labels should find every one of them at the same weight.
 *
 * @param {Record<string, string>} palette the palette
 * @param {string} status a `rollup.STATUS` value
 * @returns {string} the colour
 */
export function statusInk(palette, status) {
  if (status === 'NORMAL') return palette['status-ok'];
  return statusColour(palette, status);
}

/**
 * The colour a status is drawn in.
 *
 * **COLOUR IS NEVER THE ONLY SIGNAL AND THIS FUNCTION CANNOT ENFORCE THAT** — the scene
 * modules pair every one of these with the severity word as a label. What this does
 * guarantee is that the word and the colour come from the same table, so a room labelled
 * WARNING is never painted with the critical colour.
 *
 * @param {Record<string, string>} palette the palette
 * @param {string} status a `rollup.STATUS` value
 * @returns {string} the colour
 */
export function statusColour(palette, status) {
  switch (status) {
    case 'CRITICAL': return palette['status-alarm'];
    case 'WARNING': return palette['status-warn'];
    // **NORMAL RECEDES.** Everything is normal most of the time, and a school rendered in
    // full-saturation green is a school where the one red room has to compete with two
    // hundred healthy ones for the eye. The muted wash still colours the block by its
    // status, which is what the requirement asks; it just does not shout about it. The
    // severity word beside it is unchanged either way.
    case 'NORMAL': return palette['status-ok-bg'];
    case 'STALE': return palette['hatch-stale'];
    // NO DATA AND NOT INSTRUMENTED ARE NOT SEVERITIES AND MUST NOT BORROW A SEVERITY
    // COLOUR. They take the neutral and the hatch, so a school we have heard nothing from
    // can never be mistaken on a projector for a school we have checked.
    case 'NO_DATA': return palette['status-idle'];
    default: return palette['hatch-none'];
  }
}
