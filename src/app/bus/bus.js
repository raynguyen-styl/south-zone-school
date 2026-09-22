/**
 * bus.js — one publish, many subscribers, matched by topic.
 *
 * **THE BUS IS WHY A VIEW NEVER LEARNS WHICH MODE IT IS IN.** Above this line everything
 * subscribes to topics; below it, one of two transports is publishing. Swapping DEMO for
 * LIVE swaps the publisher and nothing else, which is the whole of the claim that the two
 * modes are one system. A view that reached past the bus to ask its transport a question
 * would be a view that has to be written twice.
 *
 * **MQTT WILDCARDS, NOT A HOMEMADE MATCHER.** `+` matches exactly one segment and `#`
 * matches the rest, because that is what the Build Brief's own `styl/fm/+/#` means and
 * because the day a real broker sits underneath this, a subscription written against these
 * rules has to keep working unchanged. The matcher is small enough to read in one sitting
 * and it is tested, which is cheaper than discovering on stage that our `#` and a broker's
 * `#` disagreed about the empty tail.
 *
 * NO CLOCK, NO DOM. This module is imported by the platform, and `qa/platform-purity.mjs`
 * forbids both there.
 *
 * @module app/bus/bus
 */

import { isEnvelope } from './envelope.js';

/**
 * Whether a topic matches a filter under MQTT wildcard rules.
 *
 * **`#` MATCHES THE EMPTY TAIL, AND THAT IS NOT A DETAIL.** Under the MQTT specification
 * `a/#` matches `a` itself as well as `a/b`, so a portfolio subscribed to `styl/fm/+/#`
 * receives a school-level alarm on `styl/fm/{school}/alarm` as well as a room-level reading
 * several segments deeper. A matcher that required at least one segment after `#` would
 * silently drop exactly the envelopes the estate screen exists to show.
 *
 * @param {string} topic the topic an envelope carries
 * @param {string} filter the subscription, possibly containing `+` or `#`
 * @returns {boolean} true when the filter selects the topic
 */
export function topicMatches(topic, filter) {
  if (filter === '#') return true;
  const t = topic.split('/');
  const f = filter.split('/');

  for (let i = 0; i < f.length; i += 1) {
    const seg = f[i];
    if (seg === '#') {
      // The multi-level wildcard is only legal last, and it swallows whatever remains —
      // including nothing at all.
      return i === f.length - 1;
    }
    if (i >= t.length) return false;
    if (seg === '+') continue;
    if (seg !== t[i]) return false;
  }
  return t.length === f.length;
}

/**
 * @typedef {object} Bus
 * @property {(filter: string, handler: (envelope: object) => void) => () => void} subscribe
 *   subscribes to a topic filter and returns the function that unsubscribes
 * @property {(envelope: object) => void} publish delivers to every matching subscriber
 * @property {() => number} subscriberCount how many subscriptions are live
 */

/**
 * Creates a bus.
 *
 * **A THROWING SUBSCRIBER MUST NOT SILENCE THE REST.** One view with a bug would otherwise
 * stop every other view updating, and the symptom — a screen that has quietly stopped
 * moving — is the worst one this application has, because it looks exactly like an estate
 * with nothing wrong. Each handler is called inside its own try, and a failure is reported
 * once rather than swallowed.
 *
 * @param {object} [options] options
 * @param {(error: Error, topic: string) => void} [options.onHandlerError] told when a
 *   subscriber throws; defaults to writing to the console
 * @returns {Bus} the bus
 */
export function createBus({ onHandlerError } = {}) {
  /** @type {Array<{filter: string, handler: (envelope: object) => void}>} */
  const subs = [];

  const report = onHandlerError ?? ((error, topic) => {
    // eslint-disable-next-line no-console
    console.error(`a bus subscriber threw while handling "${topic}"`, error);
  });

  return {
    subscribe(filter, handler) {
      if (typeof filter !== 'string' || filter.length === 0) {
        throw new Error('a subscription needs a topic filter');
      }
      if (typeof handler !== 'function') {
        throw new Error(`the subscription to "${filter}" has no handler`);
      }
      const entry = { filter, handler };
      subs.push(entry);
      return () => {
        const i = subs.indexOf(entry);
        if (i >= 0) subs.splice(i, 1);
      };
    },

    publish(env) {
      if (!isEnvelope(env)) {
        // REFUSED AT THE BUS, NOT RENDERED AND NOT SILENTLY DROPPED. A malformed envelope
        // reaching a view is a number on screen with no provenance, which is the one thing
        // this application may not do.
        throw new Error(
          'refusing to publish a value that is not an envelope; every envelope carries a '
          + 'kind, a contract topic, an instant, a school, and a quality when it is telemetry',
        );
      }
      // Snapshot first: a handler that subscribes or unsubscribes while being delivered to
      // must not change who receives this same publish.
      for (const { filter, handler } of [...subs]) {
        if (!topicMatches(env.topic, filter)) continue;
        try {
          handler(env);
        } catch (error) {
          report(/** @type {Error} */(error), env.topic);
        }
      }
    },

    subscriberCount() {
      return subs.length;
    },
  };
}
