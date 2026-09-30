/**
 * sam.js — one question to the SAM agent over the event mesh, and only its own answer back.
 *
 * **THE CHANGI CONVENTION.** A request is published on the domain's shared SAM request topic
 * carrying a fresh `correlationId`; the SAM event-mesh gateway hands it to the agent and
 * publishes the answer on the response topic, or a reason on the error topic, echoing the id.
 * The same topic triple, envelope and parser `changi-terminal-demo` and its siblings use, so the
 * gateway on the SAM side needs nothing it has not already been configured for elsewhere.
 *
 * **CORRELATION IS THE SECURITY BOUNDARY.** The response topic is shared: every question from
 * every reader comes back on it. A reply naming another question's id is dropped, because
 * delivering it hands one person's answer to another. A reply naming no id reaches nobody either,
 * unless lenient correlation is switched on for a gateway that never echoes the id —
 * `farm-monitoring` made strict the default after two tabs on its deployment each rendered the
 * other's answer. A frame with no text is an
 * acknowledgement or progress frame, and is ignored while the question waits.
 *
 * **BOUNDED, BECAUSE THE ROUTE IS NOT AUTHENTICATED PER USER.** A few questions in flight at
 * once and a per-minute ceiling, so a page left open on a loop cannot run up a model bill or
 * load the agent's ClickHouse connector.
 *
 * The transport is injected, so this module is tested without a broker.
 *
 * @module api/sam
 */

import { randomUUID } from 'node:crypto';

import { parseSamReply } from './samReply.js';

/** How a caller names itself on the shared topics. The agent may branch on it. */
export const SAM_SOURCE = 'south-zone-schools';

/**
 * farm-monitoring's measured timeout: a history question is 3–5 tool calls through the gateway
 * and the MCP hop. Past it the question fails and a late answer is discarded. The agent's own
 * timeout on the SAM POC should be set BELOW it, so a failure arrives as an error frame.
 */
export const SAM_TIMEOUT_MS = 40_000;

/**
 * The topic triple for a domain.
 * @param {string} domain the topic segment, `south-zone-school`
 * @returns {{request: string, response: string, error: string}} the topics
 */
export function samTopicsFor(domain) {
  const shared = `STYL/iot/${domain}/system/shared/v1/sam/chat`;
  return { request: `${shared}/request`, response: `${shared}/response`, error: `${shared}/error` };
}

/**
 * A refusal the route turns into a status code.
 * @param {number} status the HTTP status
 * @param {string} sentence what to show
 * @returns {Error} the error
 */
function refusal(status, sentence) {
  const err = new Error(sentence);
  err.status = status;
  return err;
}

/**
 * Builds the relay.
 *
 * @param {object} options options
 * @param {object} options.transport `{ connect, connected, detail, subscribe, publish, onMessage }`
 * @param {{request: string, response: string, error: string}} options.topics the triple
 * @param {number} [options.timeoutMs] how long a question waits
 * @param {number} [options.maxInFlight] questions waiting at once
 * @param {number} [options.perMinute] questions accepted per minute
 * @param {() => number} [options.now] the clock, for tests
 * @param {() => string} [options.newId] the id source, for tests
 * @param {'flat'|'payload'|'message'} [options.requestShape] how the gateway wants the request
 *   wrapped; `flat` unless the gateway was configured to read `input.payload.payload`
 * @param {boolean} [options.singlePendingFallback] deliver a reply with NO id to the single
 *   waiting question — off by default, `farm-monitoring`'s VITE_SAM_LENIENT_CORRELATION; never
 *   one with another question's id
 * @returns {object} the relay
 */
export function createSamRelay({
  transport, topics, timeoutMs = SAM_TIMEOUT_MS, maxInFlight = 4, perMinute = 20,
  now = () => Date.now(), newId = () => `szs-${randomUUID()}`, requestShape = 'flat',
  singlePendingFallback = false,
}) {
  /** @type {Map<string, {resolve: Function, reject: Function, timer: any}>} */
  const pending = new Map();
  const recent = [];
  let wired = false;

  /**
   * One frame from the response or error topic.
   * @param {string} topic where it arrived
   * @param {unknown} body what it carried
   * @returns {void}
   */
  function deliver(topic, body) {
    const isError = topic === topics.error;
    if (!isError && topic !== topics.response) return;
    const { correlationId, reply, kind } = parseSamReply(body);
    let id = null;
    if (correlationId) {
      // ANOTHER QUESTION'S ANSWER IS NEVER DELIVERED — not even to a lone waiting question.
      // `iot-platform` delivers a mismatched id to the single pending request by default; that
      // is how one reader is shown another's answer when two ask at once, so it is not copied.
      if (!pending.has(correlationId)) return;
      id = correlationId;
    } else if (singlePendingFallback && pending.size === 1) {
      // Opt-in only, for a gateway that returns no id at all. Unsafe with more than one reader.
      [id] = pending.keys();
    } else {
      return;
    }
    // A receipt, a progress frame or an unfinished A2A frame: the question keeps waiting.
    if (!isError && kind === 'waiting') return;
    const entry = pending.get(id);
    clearTimeout(entry.timer);
    pending.delete(id);
    if (kind === 'templateError') {
      entry.reject(refusal(502, 'The agent failed while writing its answer. Ask the whole question again.'));
    } else if (isError) {
      entry.reject(refusal(502, reply.trim() || 'The agent reported an error and gave no reason.'));
    } else {
      entry.resolve(reply);
    }
  }

  /** Subscribes once, on first use. */
  function wire() {
    if (wired) return;
    wired = true;
    transport.onMessage(deliver);
    transport.subscribe(topics.response);
    transport.subscribe(topics.error);
  }

  return {
    topics,

    /** Opens the session and subscribes, so the first question does not race the subscription. */
    start() {
      wire();
      transport.connect();
    },

    /** @returns {{connected: boolean, reason?: string}} whether a question can be asked now */
    status() {
      return transport.connected()
        ? { connected: true }
        : { connected: false, reason: `The event mesh is not connected: ${transport.detail()}.` };
    },

    /**
     * Asks one question.
     * @param {object} q the question
     * @param {string} q.question what the reader typed
     * @param {object|null} q.context what the reader is looking at
     * @param {Array<{role: string, text: string}>} q.history earlier turns
     * @returns {Promise<string>} the answer, as the agent wrote it
     */
    ask({ question, context, history }) {
      wire();
      if (!transport.connected()) {
        return Promise.reject(refusal(503, `The assistant is not connected: ${transport.detail()}.`));
      }
      const at = now();
      while (recent.length > 0 && at - recent[0] > 60_000) recent.shift();
      if (pending.size >= maxInFlight || recent.length >= perMinute) {
        return Promise.reject(refusal(429, 'The assistant is busy. Try again in a minute.'));
      }
      recent.push(at);
      const correlationId = newId();
      // THE ESTATE'S FLAT REQUEST, `{ correlationId, text, context, ts }` — the shape the SAM
      // gateway's "Try Me" takes — with the conversation inside `context`, where
      // `iot-platform` puts it, so a gateway that forwards only those four fields still carries
      // it. `source` names the caller, as Changi's does.
      const inner = {
        correlationId,
        text: question,
        context: { ...(context ?? {}), history },
        ts: at,
        source: SAM_SOURCE,
      };
      let request = inner;
      if (requestShape === 'payload') request = { payload: inner };
      else if (requestShape === 'message') request = { message: inner };
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(correlationId);
          reject(refusal(504, `The agent did not answer within ${Math.round(timeoutMs / 1000)} seconds.`));
        }, timeoutMs);
        pending.set(correlationId, { resolve, reject, timer });
        if (!transport.publish(topics.request, request)) {
          clearTimeout(timer);
          pending.delete(correlationId);
          reject(refusal(503, 'The question could not be published to the event mesh.'));
        }
      });
    },
  };
}
