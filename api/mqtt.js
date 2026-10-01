/**
 * mqtt.js — the API's session with the local Mosquitto broker, for the demonstration's events.
 *
 * **THE DEMO GENERATOR'S READINGS GO OUT HERE AND COME BACK HERE** (broker-fed-both-modes). The
 * API publishes what the generator produced on the contract topics, subscribes to `styl/fm/#`,
 * and judges what arrives — so a Demo reading takes the same path a device's would. Mosquitto is
 * `atlantic-platform/common`'s, reached as `mosquitto:1883` on the platform network; it accepts
 * anonymous clients and is therefore never published beyond that network.
 *
 * QoS 0, like the rest of the STYL plane. A reading lost in transit is a missed report, which
 * the sweep counts — the honest failure.
 *
 * The same small interface as `api/solace.js` — connect, connected, detail, subscribe, publish,
 * onMessage — so the ingestion does not care which broker it is reading.
 *
 * @module api/mqtt
 */

import mqtt from 'mqtt';

/**
 * Opens and holds one session.
 *
 * @param {object} options options
 * @param {string} options.url the broker, e.g. `mqtt://mosquitto:1883`
 * @param {string} options.clientId how the session names itself
 * @param {(what: string, detail?: string) => void} options.log the API's logger
 * @returns {object} the session
 */
export function createMqttBroker({ url, clientId, log }) {
  const wanted = new Set();
  const listeners = new Set();
  let client = null;
  let up = false;
  let detail = 'not connected yet';

  return {
    /** Opens the session; the library reconnects on its own after that. */
    connect() {
      if (client) return;
      client = mqtt.connect(url, {
        clientId: String(clientId).slice(0, 64),
        clean: true,
        reconnectPeriod: 3000,
        connectTimeout: 8000,
      });
      client.on('connect', () => {
        up = true;
        detail = 'connected';
        log('broker session up', url);
        for (const topic of wanted) client.subscribe(topic, { qos: 0 });
      });
      client.on('reconnect', () => {
        detail = 'reconnecting to the local broker';
      });
      client.on('close', () => {
        if (up) log('broker session down', url);
        up = false;
        if (detail === 'connected') detail = 'the local broker connection closed';
      });
      client.on('error', (err) => {
        detail = `the local broker refused the connection (${err.message})`;
      });
      client.on('message', (topic, payload) => {
        let body;
        try {
          body = JSON.parse(payload.toString('utf8'));
        } catch {
          body = payload.toString('utf8');
        }
        for (const fn of listeners) fn(topic, body);
      });
    },

    /** @returns {boolean} whether a publish can go now */
    connected: () => up,

    /** @returns {string} the state, in words */
    detail: () => detail,

    /** @param {string} topic a topic filter to receive */
    subscribe(topic) {
      wanted.add(topic);
      if (client && up) client.subscribe(topic, { qos: 0 });
    },

    /**
     * Publishes one JSON body, QoS 0.
     * @param {string} topic where
     * @param {object} body what
     * @returns {boolean} whether it went
     */
    publish(topic, body) {
      if (!client || !up) return false;
      client.publish(topic, JSON.stringify(body), { qos: 0 });
      return true;
    },

    /** @param {(topic: string, body: unknown) => void} fn receives every frame */
    onMessage(fn) {
      listeners.add(fn);
    },

    /** Closes the session. */
    close() {
      client?.end(true);
    },
  };
}
