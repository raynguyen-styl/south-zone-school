/**
 * solaceSession.js — the page's one broker session, and the one browser module that imports
 * `solclientjs`.
 *
 * **PORTED FROM `changi-terminal-demo/src/live/solaceTransport.js`**, the interface its SAM client
 * rides on: connect, subscribe, publish JSON, and two event streams, `state` and `message`. Two
 * things differ, both for this repository's gates. The library is imported DYNAMICALLY, so the
 * entry chunk does not carry it and a deployment with the assistant off never downloads it. And the
 * session reads no clock — `qa/no-wall-clock.mjs` allows one in `src/main.js` only.
 *
 * **IT CARRIES THE ASSISTANT'S TOPICS AND NOTHING ELSE.** The page reads the estate from the API;
 * this session exists so a question reaches the SAM agent the way it does from Changi's board.
 *
 * Delivery is DIRECT: no persistence, no acknowledgement, no redelivery. A question lost in
 * flight times out and says so, and the reader asks again.
 *
 * @module app/assistant/solaceSession
 */

/** The session's states, as the words `detail` is read beside. */
export const SESSION_STATE = Object.freeze({
  IDLE: 'idle',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  FAILED: 'failed',
  DISCONNECTED: 'disconnected',
});

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });

/**
 * A binary attachment as JSON, or as text when it is not JSON. Attachments arrive as bytes or as
 * a byte-per-character string; both are UTF-8.
 * @param {unknown} raw the attachment
 * @returns {unknown} the decoded body, or null
 */
export function decodeAttachment(raw) {
  if (raw === null || raw === undefined) return null;
  let text;
  if (typeof raw === 'string') {
    try {
      text = utf8Decoder.decode(Uint8Array.from(raw, (ch) => ch.charCodeAt(0) & 0xff));
    } catch {
      text = raw;
    }
  } else {
    text = new TextDecoder().decode(/** @type {Uint8Array} */ (raw));
  }
  // A GATEWAY THAT ANSWERS IN PROSE is still answering; the reply parser reads text as well as JSON.
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Builds the session. Nothing connects until `connect()`.
 *
 * @param {object} options options
 * @param {string} options.url the broker's WebSocket address, `wss://…`
 * @param {string} options.vpn the message VPN
 * @param {string} options.user the client username
 * @param {string} options.password its password
 * @param {string} options.clientName how the broker lists this page
 * @param {() => Promise<object>} [options.load] loads `solclientjs`, for tests
 * @returns {object} the session
 */
export function createSolaceSession({
  url, vpn, user, password, clientName, load = () => import('solclientjs'),
}) {
  const listeners = new Map();
  const wanted = new Set();
  let solace = null;
  let session = null;
  let state = SESSION_STATE.IDLE;
  let detail = '';
  let paused = false;

  /**
   * Adds a listener, and returns its removal.
   * @param {'state'|'message'} type the stream
   * @param {Function} fn the listener
   * @returns {() => void} the removal
   */
  function on(type, fn) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(fn);
    return () => listeners.get(type)?.delete(fn);
  }

  /**
   * Tells every listener on a stream.
   * @param {string} type the stream
   * @param {unknown} payload what happened
   * @returns {void}
   */
  function emit(type, payload) {
    for (const fn of listeners.get(type) ?? []) {
      try {
        fn(payload);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error(`[assistant] a "${type}" listener threw`, err);
      }
    }
  }

  /**
   * Moves to a state and says so.
   * @param {string} next the state
   * @param {string} [nextDetail] why, in the broker's words
   * @returns {void}
   */
  function setState(next, nextDetail = '') {
    state = next;
    detail = nextDetail;
    emit('state', { state, detail });
  }

  /** Subscribes everything asked for, once the session is up. */
  function applySubscriptions() {
    if (!session || state !== SESSION_STATE.CONNECTED) return;
    for (const topic of wanted) {
      try {
        session.subscribe(solace.SolclientFactory.createTopicDestination(topic), true, topic, 10_000);
      } catch (err) {
        setState(SESSION_STATE.FAILED, `the broker refused a subscription: ${String(err?.message ?? err)}`);
      }
    }
  }

  /**
   * Opens the session. Safe to call again; the second call does nothing.
   * @returns {Promise<void>} once the attempt has started
   */
  async function connect() {
    if (session || state === SESSION_STATE.CONNECTING) return;
    setState(SESSION_STATE.CONNECTING, url);
    try {
      const mod = await load();
      solace = mod.default ?? mod;
      const props = new solace.SolclientFactoryProperties();
      props.profile = solace.SolclientFactoryProfiles.version10;
      props.logLevel = solace.LogLevel.WARN;
      solace.SolclientFactory.init(props);
      session = solace.SolclientFactory.createSession({
        url,
        vpnName: vpn,
        userName: user,
        password,
        clientName: String(clientName).slice(0, 160),
        connectRetries: 2,
        connectTimeoutInMsecs: 8_000,
        reconnectRetries: 30,
        reconnectRetryWaitInMsecs: 2_000,
        generateSendTimestamps: false,
        generateReceiveTimestamps: false,
      });
    } catch (err) {
      session = null;
      setState(SESSION_STATE.FAILED, String(err?.message ?? err));
      return;
    }
    const E = solace.SessionEventCode;
    session.on(E.UP_NOTICE, () => {
      paused = false;
      setState(SESSION_STATE.CONNECTED, vpn);
      applySubscriptions();
    });
    session.on(E.RECONNECTING_NOTICE, (ev) => setState(SESSION_STATE.RECONNECTING, ev?.infoStr ?? ''));
    session.on(E.RECONNECTED_NOTICE, () => {
      paused = false;
      setState(SESSION_STATE.CONNECTED, vpn);
      applySubscriptions();
    });
    session.on(E.CONNECT_FAILED_ERROR, (ev) => setState(SESSION_STATE.FAILED, ev?.infoStr || 'connection refused'));
    session.on(E.DOWN_ERROR, (ev) => setState(SESSION_STATE.FAILED, ev?.infoStr || 'connection lost'));
    session.on(E.DISCONNECTED, () => {
      if (state !== SESSION_STATE.FAILED) setState(SESSION_STATE.DISCONNECTED, '');
    });
    session.on(E.SUBSCRIPTION_ERROR, (ev) => {
      setState(SESSION_STATE.FAILED, `the broker refused a subscription: ${ev?.infoStr ?? ''}`.trim());
    });
    session.on(E.CAN_ACCEPT_DATA, () => { paused = false; });
    session.on(E.MESSAGE, (message) => {
      const topic = message.getDestination()?.getName?.() ?? '';
      const payload = decodeAttachment(message.getBinaryAttachment());
      if (payload === null) return;
      emit('message', { topic, payload });
    });
    try {
      session.connect();
    } catch (err) {
      setState(SESSION_STATE.FAILED, String(err?.message ?? err));
    }
  }

  /**
   * Asks for a topic, now or when the session comes up.
   * @param {string} topic the topic
   * @returns {void}
   */
  function subscribe(topic) {
    if (wanted.has(topic)) return;
    wanted.add(topic);
    applySubscriptions();
  }

  /**
   * Publishes one JSON body, fire and forget.
   * @param {string} topic the topic
   * @param {unknown} body the body
   * @returns {boolean} false when it could not go now
   */
  function publish(topic, body) {
    if (!session || state !== SESSION_STATE.CONNECTED || paused) return false;
    try {
      const message = solace.SolclientFactory.createMessage();
      message.setDestination(solace.SolclientFactory.createTopicDestination(topic));
      message.setBinaryAttachment(utf8Encoder.encode(JSON.stringify(body)));
      message.setDeliveryMode(solace.MessageDeliveryModeType.DIRECT);
      session.send(message);
      return true;
    } catch (err) {
      if (err?.subcode === solace.ErrorSubcode.INSUFFICIENT_SPACE) paused = true;
      return false;
    }
  }

  return {
    on,
    connect,
    subscribe,
    publish,
    get state() { return state; },
    get detail() { return detail; },
    get connected() { return state === SESSION_STATE.CONNECTED; },
  };
}
