/**
 * random.js — reproducible randomness, so a rehearsal can be rehearsed.
 *
 * `Math.random()` appears nowhere in this application. A demo whose faults appear at
 * random cannot be rehearsed, a screenshot cannot be retaken, and a bug seen once in
 * front of the room cannot be reproduced afterwards. Every value below comes from a
 * seeded generator.
 *
 * **A CAMPUS'S STREAM IS SEEDED FROM ITS OWN IDENTIFIER**, mixed with the run seed. That
 * one property is what makes DoD 2 provable: adding campus 49 cannot disturb campus 12,
 * because campus 12's numbers were never drawn from a shared sequence. A single global
 * stream consumed in roster order would look identical in every test until the moment
 * someone inserted a school in the middle, at which point every floor plan below it would
 * quietly change.
 *
 * Nothing here reads a clock — `qa/no-wall-clock.mjs` enforces that.
 *
 * @module platform/random
 */

/**
 * FNV-1a, 32-bit.
 *
 * Chosen for being short, well-defined and stable across runtimes rather than for
 * statistical strength. It is deciding how many classrooms a school has; it is not
 * protecting anything.
 *
 * @param {string} text the string to hash
 * @returns {number} an unsigned 32-bit hash
 */
export function hash32(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    // The FNV prime, 16777619, by shifts — the plain multiply overflows to a double and
    // loses the low bits, which is the classic way this function silently stops being
    // FNV while still looking like it.
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return h >>> 0;
}

/**
 * mulberry32 — a small, fast, well-distributed PRNG.
 *
 * @param {number} seed the seed
 * @returns {() => number} a function returning [0, 1)
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @typedef {object} Rng
 * @property {() => number} float   [0, 1)
 * @property {(min: number, max: number) => number} int inclusive both ends
 * @property {<T>(items: ReadonlyArray<T>) => T} pick
 * @property {<T>(pairs: ReadonlyArray<[T, number]>) => T} weighted
 * @property {(mean: number, sd: number) => number} gaussian
 * @property {(p: number) => boolean} chance
 */

/**
 * Creates a stream for one named thing.
 *
 * @param {string} name what this stream belongs to — usually a campus id
 * @param {number} runSeed the run seed from `?seed`
 * @returns {Rng} the stream
 */
export function streamFor(name, runSeed) {
  return createRng((hash32(name) ^ (runSeed >>> 0)) >>> 0);
}

/**
 * Wraps a raw generator in the handful of helpers the simulation actually uses.
 *
 * Deliberately not a general-purpose library. Five functions cover every draw this
 * prototype makes, and a sixth would be a sixth thing to keep deterministic.
 *
 * @param {number} seed the seed
 * @returns {Rng} the stream
 */
export function createRng(seed) {
  const float = mulberry32(seed);

  /**
   * An integer in an inclusive range.
   * @param {number} min lower bound
   * @param {number} max upper bound
   * @returns {number} the value
   */
  function int(min, max) {
    return min + Math.floor(float() * (max - min + 1));
  }

  return {
    float,
    int,

    /**
     * One item from an array.
     * @param {ReadonlyArray<any>} items the items
     * @returns {any} one of them
     */
    pick(items) {
      return items[int(0, items.length - 1)];
    },

    /**
     * One item, by weight.
     * @param {ReadonlyArray<[any, number]>} pairs item and weight
     * @returns {any} one of them
     */
    weighted(pairs) {
      const total = pairs.reduce((n, [, w]) => n + w, 0);
      let r = float() * total;
      for (const [item, w] of pairs) {
        r -= w;
        if (r <= 0) return item;
      }
      return pairs[pairs.length - 1][0];
    },

    /**
     * A normally distributed value, Box–Muller.
     *
     * Readings jitter around a mean rather than bouncing uniformly across a range: a
     * uniform temperature series looks like noise, and a facilities manager reads noise
     * as a broken sensor.
     *
     * @param {number} mean the mean
     * @param {number} sd the standard deviation
     * @returns {number} the value
     */
    gaussian(mean, sd) {
      // u must be non-zero; log(0) is -Infinity and would poison the series.
      const u = 1 - float();
      const v = float();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },

    /**
     * True with probability p.
     * @param {number} p the probability
     * @returns {boolean} the outcome
     */
    chance(p) {
      return float() < p;
    },
  };
}
