/**
 * solace.js — the API's one broker session, and the only module that imports solclientjs.
 *
 * **ADAPTED FROM `changi-terminal-demo/src/live/solaceTransport.js`**, with one difference that
 * is the reason this file exists here rather than in the browser: the login is the API's, read
 * from its environment. Changi's browser holds the broker password in its bundle; this
 * repository's rule is that nothing is baked into the bundle and credentials live only in the
 * API, so the session is opened here and the browser asks `/api/assistant/*`.
 *
 * Delivery is DIRECT, like the rest of the STYL plane: no persistence, no redelivery. A question
 * whose request is lost times out and says so; nothing retries it behind the reader's back.
 *
 * The interface is deliberately small — connect, subscribe, publish JSON, one message stream,
 * one state — so `api/sam.js` can be tested against a fake without a broker.
 *
 * @module api/solace
 */

import solace from 'solclientjs';

let factoryReady = false;

/** Initialises the library once per process. */
function ensureFactory() {
  if (factoryReady) return;
  const props = new solace.SolclientFactoryProperties();
  props.profile = solace.SolclientFactoryProfiles.version10;
  props.logLevel = solace.LogLevel.WARN;
  solace.SolclientFactory.init(props);
  factoryReady = true;
}

/**
 * A frame's body: JSON when it parses, else the text as it came.
 * @param {object} message the Solace message
 * @returns {unknown} the body
 */
function bodyOf(message) {
  let text = null;
  if (message.getType() === solace.MessageType.TEXT) {
    text = message.getSdtContainer()?.getValue() ?? null;
  } else {
    const raw = message.getBinaryAttachment();
    if (typeof raw === 'string') text = Buffer.from(raw, 'latin1').toString('utf8');
    else if (raw) text = Buffer.from(raw).toString('utf8');
  }
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Opens and holds one session.
 *
 * @param {object} options options
 * @param {string} options.url the broker's address: tcps://, tcp://, wss:// or ws://
 * @param {string} options.vpn the message VPN
 * @param {string} options.user the client username
 * @param {string} options.password its password
 * @param {string} options.clientName how the session names itself to the broker
 * @param {(what: string, detail?: string) => void} options.log the API's logger
 * @returns {object} the transport
 */
export function createSolaceTransport({
  url, vpn, user, password, clientName, log,
}) {
  const wanted = new Set();
  const listeners = new Set();
  let session = null;
  let up = false;
  let detail = 'not connected yet';

  /** Asks the broker for every topic wanted, after a connect or a reconnect. */
  function applySubscriptions() {
    if (!session || !up) return;
    for (const topic of wanted) {
      try {
        session.subscribe(solace.SolclientFactory.createTopicDestination(topic), true, topic, 10000);
      } catch (err) {
        log('could not subscribe', `${topic}: ${err.message}`);
      }
    }
  }

  return {
    /** Opens the session; reconnects on its own after that. */
    connect() {
      if (session) return;
      ensureFactory();
      try {
        session = solace.SolclientFactory.createSession({
          url,
          vpnName: vpn,
          userName: user,
          password,
          clientName: String(clientName).slice(0, 160),
          connectRetries: 3,
          connectTimeoutInMsecs: 8000,
          reconnectRetries: -1,
          reconnectRetryWaitInMsecs: 3000,
        });
      } catch (err) {
        session = null;
        detail = err.message;
        log('the broker session could not be created', err.message);
        return;
      }
      const E = solace.SessionEventCode;
      session.on(E.UP_NOTICE, () => {
        up = true;
        detail = 'connected';
        log('broker session up', `${url} · ${vpn}`);
        applySubscriptions();
      });
      session.on(E.RECONNECTED_NOTICE, () => {
        up = true;
        detail = 'connected';
        applySubscriptions();
      });
      session.on(E.RECONNECTING_NOTICE, () => {
        up = false;
        detail = 'reconnecting to the event mesh';
      });
      session.on(E.CONNECT_FAILED_ERROR, (ev) => {
        up = false;
        detail = `the event mesh refused the connection (${ev?.infoStr ?? 'no reason given'})`;
        log('broker connect failed', ev?.infoStr ?? '');
      });
      session.on(E.DOWN_ERROR, (ev) => {
        up = false;
        detail = `the event mesh connection was lost (${ev?.infoStr ?? 'no reason given'})`;
        log('broker session down', ev?.infoStr ?? '');
      });
      session.on(E.DISCONNECTED, () => {
        up = false;
      });
      session.on(E.SUBSCRIPTION_ERROR, (ev) => log('subscription refused', ev?.infoStr ?? ''));
      session.on(E.MESSAGE, (message) => {
        const topic = message.getDestination()?.getName?.() ?? '';
        const body = bodyOf(message);
        for (const fn of listeners) fn(topic, body);
      });
      try {
        session.connect();
      } catch (err) {
        detail = err.message;
        log('broker connect threw', err.message);
      }
    },

    /** @returns {boolean} whether a publish can go now */
    connected: () => up,

    /** @returns {string} the state, in words */
    detail: () => detail,

    /** @param {string} topic a topic to receive */
    subscribe(topic) {
      wanted.add(topic);
      applySubscriptions();
    },

    /**
     * Publishes one JSON body, direct.
     * @param {string} topic where
     * @param {object} body what
     * @returns {boolean} whether it went
     */
    publish(topic, body) {
      if (!session || !up) return false;
      try {
        const message = solace.SolclientFactory.createMessage();
        message.setDestination(solace.SolclientFactory.createTopicDestination(topic));
        message.setBinaryAttachment(new Uint8Array(Buffer.from(JSON.stringify(body), 'utf8')));
        message.setDeliveryMode(solace.MessageDeliveryModeType.DIRECT);
        session.send(message);
        return true;
      } catch (err) {
        log('publish failed', err.message);
        return false;
      }
    },

    /** @param {(topic: string, body: unknown) => void} fn receives every frame */
    onMessage(fn) {
      listeners.add(fn);
    },
  };
}
