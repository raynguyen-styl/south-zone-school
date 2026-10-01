/**
 * client.js — the page's questions to the SAM agent, over the event mesh, and only their own
 * answers back.
 *
 * **CHANGI'S WIRING** (`changi-terminal-demo/src/dashboard/samClient.js`), by Ray's direction of
 * 30 September 2026: the page publishes each question on the domain's shared SAM request topic
 * with a fresh `correlationId` and waits for the response or error topic to name it. No API route
 * stands in between. The broker login the page's session uses is compiled into the bundle, as it
 * is in Changi's and `farm-monitoring`'s, and is therefore readable by anyone who opens the page —
 * named, and accepted, when this was decided (`assistant-direct-to-mesh`).
 *
 * **CORRELATION IS CHANGI'S.** The response topic is shared: every page on the domain receives
 * every reply. A reply naming another question's id is dropped. A reply naming no id goes to the
 * one question waiting in THIS page when there is exactly one — the gateway's known quirk, which
 * Changi tolerates on purpose.
 *
 * **THE PARSER IS THIS REPOSITORY'S** (`samReply.js`): Changi's, plus the gateway's receipt and
 * unfinished agent-to-agent frames, which keep a question waiting where Changi's parser would
 * hand the receipt to a lone waiting question as its answer.
 *
 * The panel's contract is unchanged: `status()` never rejects, and `ask()` resolves to the answer
 * as Markdown or rejects with a sentence the panel prints.
 *
 * Time and identity are injected — `src/main.js` is the one browser module with a clock.
 *
 * @module app/assistant/client
 */

import {
  ASSISTANT_AGENT_NAME, ASSISTANT_LIMITS, SAM_CONNECT_WAIT_MS, SAM_SOURCE, SAM_TOPICS,
  STOPPED_SENTENCE,
} from '../../data/assistant.js';
import { parseSamReply } from './samReply.js';
import { SESSION_STATE, createSolaceSession } from './solaceSession.js';

/**
 * Why the assistant cannot be asked on this build, or null when it can.
 * @param {{mode: string, url: string, user: string}} settings the build's settings
 * @returns {string|null} the sentence
 */
export function offReason(settings) {
  if (settings.mode !== 'solace') {
    return settings.mode
      ? `The assistant is switched off on this deployment (VITE_SAM_MODE is "${settings.mode}", not "solace").`
      : 'The assistant is not switched on for this deployment (VITE_SAM_MODE is not "solace").';
  }
  const missing = [['url', 'VITE_SOLACE_URL'], ['user', 'VITE_SOLACE_USER']]
    .filter(([key]) => !settings[key]).map(([, name]) => name);
  if (missing.length > 0) return `No event mesh is configured for this page (${missing.join(' and ')} not set).`;
  // A BROWSER HAS NO TCP SOCKET. The API's `tcps://` address is the broker's SMF port, which only
  // a server can open; a page reaches the same broker through its WebSocket port.
  if (!/^wss?:\/\//i.test(settings.url)) {
    return 'A browser reaches the broker over WebSocket only: VITE_SOLACE_URL must start with wss:// '
      + '(or ws://), not with the server address the API uses.';
  }
  return null;
}

/**
 * An error the panel shows as "stopped".
 * @returns {Error} the error
 */
function stopped() {
  const err = new Error(STOPPED_SENTENCE);
  err.name = 'AbortError';
  return err;
}

/**
 * Builds the client.
 *
 * @param {object} options options
 * @param {{mode: string, url: string, vpn: string, user: string, password: string,
 *   timeoutMs: number}} options.settings the build's settings, from `assistantSettings()`
 * @param {() => number} options.nowMs the clock
 * @param {(fn: Function, ms: number) => unknown} options.schedule starts a timer
 * @param {(handle: unknown) => void} options.cancel stops one
 * @param {() => string} options.newId a fresh correlation id
 * @param {Function} [options.createSession] builds the broker session, for tests
 * @param {number} [options.connectWaitMs] how long the first check waits for the session
 * @returns {{status: () => Promise<object>, ask: (q: object) => Promise<string>}} the client
 */
export function createAssistantClient({
  settings, nowMs, schedule, cancel, newId,
  createSession = createSolaceSession, connectWaitMs = SAM_CONNECT_WAIT_MS,
}) {
  const off = offReason(settings);
  /** @type {Map<string, {resolve: Function, reject: Function, timer: unknown, forget: Function}>} */
  const pending = new Map();
  let session = null;

  /**
   * One frame from the response or error topic.
   * @param {{topic: string, payload: unknown}} frame the frame
   * @returns {void}
   */
  function deliver({ topic, payload }) {
    const isError = topic === SAM_TOPICS.error;
    if (!isError && topic !== SAM_TOPICS.response) return;
    const { correlationId, reply, kind } = parseSamReply(payload);
    // ANOTHER QUESTION'S ANSWER IS NEVER DELIVERED, not even to a lone waiting question: that is
    // how one reader is shown another's answer when two ask at once.
    let id = null;
    if (correlationId) {
      if (!pending.has(correlationId)) return;
      id = correlationId;
    } else if (pending.size === 1) {
      [id] = pending.keys();
    } else {
      return;
    }
    // A receipt, a progress frame or an unfinished A2A frame: the question keeps waiting.
    if (!isError && kind === 'waiting') return;
    const entry = pending.get(id);
    entry.forget();
    if (kind === 'templateError') {
      entry.reject(new Error('The agent failed while writing its answer. Ask the whole question again.'));
    } else if (isError) {
      entry.reject(new Error(reply.trim() || 'The agent reported an error and gave no reason.'));
    } else {
      entry.resolve(reply);
    }
  }

  /** @returns {object} the session, opened and subscribed on first use */
  function ensureSession() {
    if (session) return session;
    session = createSession({
      url: settings.url,
      vpn: settings.vpn,
      user: settings.user,
      password: settings.password,
      clientName: `szs-page-${newId()}`,
    });
    // Subscribed before the first question, so its answer cannot beat the subscription.
    session.subscribe(SAM_TOPICS.response);
    session.subscribe(SAM_TOPICS.error);
    session.on('message', deliver);
    session.connect();
    return session;
  }

  /**
   * Waits for the session to settle, up to the connect wait.
   * @param {object} s the session
   * @returns {Promise<void>} once it is up, has failed, or the wait is over
   */
  function settled(s) {
    if (s.state !== SESSION_STATE.CONNECTING && s.state !== SESSION_STATE.IDLE) return Promise.resolve();
    return new Promise((resolve) => {
      let timer = null;
      const done = () => {
        stopListening();
        if (timer !== null) cancel(timer);
        resolve();
      };
      const stopListening = s.on('state', ({ state }) => {
        if (state !== SESSION_STATE.CONNECTING) done();
      });
      timer = schedule(done, connectWaitMs);
    });
  }

  /** @returns {string} why the open session cannot carry a question now */
  function notConnected() {
    if (!session || session.state === SESSION_STATE.CONNECTING || session.state === SESSION_STATE.IDLE) {
      return 'The page is still connecting to the event mesh.';
    }
    return `The event mesh is not connected${session.detail ? `: ${session.detail}` : ''}.`;
  }

  return {
    /**
     * Whether the assistant can be asked, after giving a first connection time to open.
     * @returns {Promise<{connected: boolean, name?: string, reason?: string}>} never rejects
     */
    async status() {
      if (off) return { connected: false, reason: off };
      try {
        const s = ensureSession();
        await settled(s);
        return s.connected
          ? { connected: true, name: ASSISTANT_AGENT_NAME }
          : { connected: false, reason: notConnected() };
      } catch (err) {
        return { connected: false, reason: `The event mesh could not be opened: ${String(err?.message ?? err)}.` };
      }
    },

    /**
     * Asks one question.
     * @param {object} q the question
     * @param {string} q.question what the reader typed
     * @param {object|null} q.context what the reader is looking at, or null
     * @param {Array<{role: string, text: string}>} q.history earlier turns
     * @param {AbortSignal} [q.signal] to stop it
     * @returns {Promise<string>} the answer, as the agent wrote it
     */
    ask({
      question, context, history, signal,
    }) {
      if (off) return Promise.reject(new Error(off));
      const text = typeof question === 'string' ? question.trim() : '';
      if (!text) return Promise.reject(new Error('There is no question to ask.'));
      if (text.length > ASSISTANT_LIMITS.questionChars) {
        return Promise.reject(new Error(`A question may be at most ${ASSISTANT_LIMITS.questionChars} characters.`));
      }
      if (signal?.aborted) return Promise.reject(stopped());
      const s = ensureSession();
      if (!s.connected) return Promise.reject(new Error(`The assistant is not connected. ${notConnected()}`));

      const correlationId = newId();
      // THE ESTATE'S FLAT REQUEST, `{ correlationId, text, context, ts, source }`, with the
      // conversation inside `context`, where `iot-platform` puts it — the shape the API's relay
      // sent, so the event rule on the SAM POC needs no change.
      const turns = (Array.isArray(history) ? history : [])
        .filter((t) => (t?.role === 'user' || t?.role === 'assistant') && typeof t.text === 'string')
        .slice(-ASSISTANT_LIMITS.historyTurns)
        .map((t) => ({ role: t.role, text: t.text.slice(0, ASSISTANT_LIMITS.questionChars * 4) }));
      const request = {
        correlationId,
        text,
        context: {
          ...(context && typeof context === 'object' && !Array.isArray(context) ? context : {}),
          history: turns,
        },
        ts: nowMs(),
        source: SAM_SOURCE,
      };

      return new Promise((resolve, reject) => {
        const onAbort = () => {
          forget();
          reject(stopped());
        };
        // A QUESTION THAT HAS ENDED IS FORGOTTEN, so a late answer to it reaches nothing.
        function forget() {
          cancel(timer);
          pending.delete(correlationId);
          signal?.removeEventListener?.('abort', onAbort);
        }
        const timer = schedule(() => {
          forget();
          reject(new Error(`The agent did not answer within ${Math.round(settings.timeoutMs / 1000)} seconds.`));
        }, settings.timeoutMs);
        pending.set(correlationId, {
          resolve, reject, timer, forget,
        });
        signal?.addEventListener?.('abort', onAbort, { once: true });
        if (!s.publish(SAM_TOPICS.request, request)) {
          forget();
          reject(new Error('The question could not be published to the event mesh.'));
        }
      });
    },
  };
}
