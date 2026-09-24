/**
 * motion.js — moving between altitudes as a zoom the reader watches.
 *
 * **THE BRIEF CALLS THE ALTITUDES ONE TWIN AT DIFFERENT DISTANCES.** A redraw tells the
 * reader that; a zoom shows it. Opening a block grows the site plan into that block's shape
 * while its floor plan grows out of it; going back shrinks the floor plan into the shape of
 * the block it came from. A level change, which moves no distance, cross-fades.
 *
 * **NO TIMER, NO CLOCK.** The Web Animations API runs the motion and hands back a promise
 * for its end; nothing here schedules anything or reads the time, so `src/main.js` stays
 * the only module that does. Reduced motion is asked for once per change and, when set,
 * the swap is immediate and nothing else differs.
 *
 * @module ui/plan/motion
 */

/** How long a zoom takes. Long enough to read as movement, short enough not to wait on. */
const ZOOM_MS = 420;
/** How long a cross-fade takes. */
const FADE_MS = 200;
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

/**
 * Whether the viewer has asked for reduced motion.
 * @param {Window|null} view the window, if there is one
 * @returns {boolean} true when motion should be removed
 */
export function reducedMotion(view) {
  return Boolean(view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/**
 * A rectangle relative to a stage, never smaller than a share of it.
 *
 * A school's marker is forty pixels across; zooming a thousand-pixel island into it would
 * scale by twenty-five and read as a jump rather than a move. The rectangle is grown about its
 * centre to at least a quarter of the stage.
 *
 * @param {DOMRect} rect the thing's rectangle, in the viewport
 * @param {DOMRect} stage the stage's rectangle, in the viewport
 * @returns {{x: number, y: number, w: number, h: number}} the rectangle, stage-relative
 */
export function relativeRect(rect, stage) {
  const minW = stage.width / 4;
  const minH = stage.height / 4;
  const w = Math.max(rect.width, minW);
  const h = Math.max(rect.height, minH);
  const cx = rect.left - stage.left + rect.width / 2;
  const cy = rect.top - stage.top + rect.height / 2;
  return {
    x: cx - w / 2, y: cy - h / 2, w, h,
  };
}

/**
 * The transform that makes a rectangle fill the stage.
 * @param {{x: number, y: number, w: number, h: number}} r the rectangle
 * @param {{w: number, h: number}} s the stage
 * @returns {string} the transform
 */
export function grow(r, s) {
  const k = Math.min(s.w / r.w, s.h / r.h);
  const tx = s.w / 2 - k * (r.x + r.w / 2);
  const ty = s.h / 2 - k * (r.y + r.h / 2);
  return `translate(${tx}px, ${ty}px) scale(${k})`;
}

/**
 * The transform that fits the whole stage into a rectangle.
 * @param {{x: number, y: number, w: number, h: number}} r the rectangle
 * @param {{w: number, h: number}} s the stage
 * @returns {string} the transform
 */
export function shrink(r, s) {
  const k = Math.min(r.w / s.w, r.h / s.h);
  const tx = r.x + r.w / 2 - k * (s.w / 2);
  const ty = r.y + r.h / 2 - k * (s.h / 2);
  return `translate(${tx}px, ${ty}px) scale(${k})`;
}

/**
 * Animates one change of place.
 *
 * @param {object} spec the change
 * @param {HTMLElement} spec.outgoing the wrapper leaving
 * @param {HTMLElement} spec.incoming the wrapper arriving, already laid out
 * @param {'in'|'out'|'fade'} spec.direction which way
 * @param {{x: number, y: number, w: number, h: number}|null} spec.rect the thing zoomed into
 *   (in the outgoing plan, for `in`) or out of (in the incoming plan, for `out`)
 * @param {{w: number, h: number}} spec.stage the stage's size
 * @returns {Promise<void>} once the outgoing wrapper can be removed
 */
export function animateChange({
  outgoing, incoming, direction, rect, stage,
}) {
  if (typeof incoming.animate !== 'function') return Promise.resolve();
  const identity = 'translate(0px, 0px) scale(1)';
  let outFrames;
  let inFrames;
  let duration = ZOOM_MS;
  if (direction === 'in' && rect) {
    outFrames = [{ transform: identity, opacity: 1 }, { transform: grow(rect, stage), opacity: 0 }];
    inFrames = [{ transform: shrink(rect, stage), opacity: 0 }, { transform: identity, opacity: 1 }];
  } else if (direction === 'out' && rect) {
    outFrames = [{ transform: identity, opacity: 1 }, { transform: shrink(rect, stage), opacity: 0 }];
    inFrames = [{ transform: grow(rect, stage), opacity: 0 }, { transform: identity, opacity: 1 }];
  } else {
    duration = FADE_MS;
    outFrames = [{ opacity: 1 }, { opacity: 0 }];
    inFrames = [{ opacity: 0 }, { opacity: 1 }];
  }
  const options = { duration, easing: EASE, fill: 'both' };
  const leaving = outgoing.animate(outFrames, options);
  const arriving = incoming.animate(inFrames, options);
  return Promise.all([leaving.finished, arriving.finished])
    .catch(() => {})
    .then(() => {
      // Released, so the incoming plan is not held under an animation's fill forever.
      arriving.cancel();
    });
}
