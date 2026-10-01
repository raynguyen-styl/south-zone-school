/**
 * apiTransport.js — both data sources, read from the API.
 *
 * **ONE TRANSPORT, CONSTRUCTED WITH A SOURCE** (broker-fed-both-modes). Demo and Live are both
 * judged by the API — Demo's events from its own generator through the local broker, Live's from
 * devices through Solace — so the page reads either the same way: an event stream, a handful of
 * fetches, every one of them naming the source, and the discipline to print what the server says
 * about itself rather than what the browser assumes. The rule engine, the thresholds, the ledgers
 * and the twin are not here at all.
 *
 * **THE DEMONSTRATION'S CLOCK IS THE SERVER'S.** Every viewer of Demo sees the same instant; the
 * API states it with its speed, and `clock()` advances it between fetches from the host's own
 * clock, which `src/main.js` hands down.
 *
 * **THE SOURCE SENTENCE COMES FROM THE SERVER, VERBATIM.** A browser that composed its own
 * live sentence would keep printing "reading from the store" after the store had gone away,
 * which is precisely the case the sentence exists for. The API knows which producer is
 * running, whether a broker is attached, and whether its history is a database or a window;
 * it says so, and this prints it.
 *
 * **A STOPPED STREAM IS ANNOUNCED, NOT INFERRED FROM AN EMPTY SCREEN.** The last paint stays
 * up, every number still reads as current, and nothing about the picture says the feed died
 * four minutes ago. So the heartbeat is watched, and its absence is an event.
 *
 * @module app/transport/apiTransport
 */

import { isEnvelope, KIND } from '../bus/envelope.js';
import { SYSTEM_SCHOOL_ID, systemTopicFor } from '../../data/taxonomy.js';
import { modeChoice } from './modes.js';

/**
 * How long without a heartbeat before the stream is declared stopped, in milliseconds.
 *
 * The API heartbeats every five seconds. Three missed beats rather than one, because a
 * browser tab that has been backgrounded and rescheduled will legitimately miss a beat and
 * a screen that cries wolf about its own feed teaches the room to ignore the warning.
 */
const HEARTBEAT_GRACE_MS = 16_000;

/**
 * Creates the transport for one data source.
 *
 * @param {object} options options
 * @param {object} options.bus the event bus
 * @param {string} options.base the API's base path
 * @param {string} options.source the data source: `demo` or `live`
 * @param {(fn: Function, ms: number) => number} options.schedule the host's timer
 * @param {(handle: number) => void} options.cancel the host's timer cancel
 * @param {() => number} options.nowMs the host's clock, for the heartbeat watch and the clock
 * @param {() => Promise<string|null>} [options.bearer] the signed-in reader's token, for writes
 * @returns {object} the transport
 */
export function createApiTransport({
  bus, base, source: dataSource, schedule, cancel, nowMs, bearer = async () => null,
}) {
  const choice = modeChoice(dataSource);
  /** A path with this transport's source on it. */
  const at = (path) => `${path}${path.includes('?') ? '&' : '?'}source=${encodeURIComponent(dataSource)}`;
  /** @type {EventSource|null} */
  let source = null;
  let onStatus = () => {};
  let onDescribe = () => {};
  let watchdog = null;
  let lastBeatMs = 0;
  let missedHeartbeats = 0;
  let connected = false;

  /** What the API last said about itself. Printed verbatim; never composed here. */
  let served = {
    sourceLine: '',
    quality: 'measured',
    rulesHost: '',
    history: { kind: 'none', depth: 'unknown' },
    host: '',
    refusedCommands: [],
    refusedReason: '',
    clock: null,
  };
  /** When the host received the served clock, for advancing it between fetches. */
  let clockReceivedMs = 0;

  /**
   * What the screen says about where its data comes from.
   * @returns {object} the description
   */
  function describe() {
    return {
      mode: dataSource,
      // VERBATIM. If the API has said nothing yet, the screen says that rather than
      // guessing on the server's behalf.
      sourceLine: served.sourceLine
        || 'Waiting for the API to say what it is serving. Nothing on screen yet.',
      quality: served.quality,
      connected,
      missedHeartbeats,
      rulesHost: served.rulesHost || 'the API container',
      history: served.history,
      refusedCommands: served.refusedCommands,
      refusedReason: served.refusedReason,
      host: served.host,
      board: choice.board,
      canSetSpeed: choice.canSetSpeed,
      speed: served.clock?.speed ?? 1,
    };
  }

  /** Announces the current source description to the shell. */
  function announce() {
    onStatus(describe());
  }

  /** Publishes a synthetic system envelope saying the stream changed state. */
  function publishStreamState(state, at) {
    bus.publish({
      kind: 'sys',
      topic: systemTopicFor('stream'),
      at,
      schoolId: SYSTEM_SCHOOL_ID,
      body: { stream: state, host: served.host, depth: served.history?.depth },
    });
  }

  /** Watches for the heartbeat going quiet. */
  function watch() {
    if (watchdog !== null) cancel(watchdog);
    watchdog = schedule(() => {
      const since = nowMs() - lastBeatMs;
      if (since >= HEARTBEAT_GRACE_MS && connected) {
        missedHeartbeats += 1;
        connected = false;
        publishStreamState('closed', lastBeatMs);
        announce();
      }
      watch();
    }, HEARTBEAT_GRACE_MS);
  }

  /**
   * Fetches JSON from the API, refusing anything that is not.
   * @param {string} path the path
   * @param {object} [init] the request
   * @returns {Promise<object>} the body
   */
  async function json(path, init) {
    const res = await fetch(`${base}${at(path)}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `The API refused ${path} with ${res.status}. ${text.slice(0, 200)}`.trim(),
      );
    }
    return res.json();
  }

  return {
    /**
     * Opens the stream and applies the first snapshot.
     * @param {object} handlers the shell's handlers
     * @returns {Promise<void>} once the first picture is on screen
     */
    async start(handlers) {
      onStatus = handlers.onStatus ?? onStatus;
      onDescribe = handlers.onDescribe ?? onDescribe;

      // THE API'S ACCOUNT OF ITSELF COMES FIRST, before a single reading, so the screen is
      // never showing numbers it cannot yet describe the source of.
      const config = await json('/api/config');
      served = { ...served, ...config.source };
      clockReceivedMs = nowMs();
      announce();

      for (const campusId of config.schools ?? []) {
        onDescribe(await json(`/api/school/${encodeURIComponent(campusId)}`));
      }

      source = new EventSource(`${base}${at('/api/stream')}`);
      source.onopen = () => {
        connected = true;
        missedHeartbeats = 0;
        lastBeatMs = nowMs();
        publishStreamState('open', lastBeatMs);
        announce();
        watch();
      };
      source.onerror = () => {
        // EventSource reconnects on its own; what matters here is that the screen stops
        // claiming the numbers on it are current while it does.
        if (!connected) return;
        connected = false;
        publishStreamState('closed', lastBeatMs);
        announce();
      };
      /**
       * Takes one frame off the stream.
       * @param {MessageEvent} event the frame
       * @returns {void}
       */
      const receive = (event) => {
        lastBeatMs = nowMs();
        if (!connected) {
          connected = true;
          publishStreamState('open', lastBeatMs);
          announce();
        }
        if (!event.data || event.data.startsWith(':')) return;
        let parsed;
        try {
          parsed = JSON.parse(event.data);
        } catch {
          // A MALFORMED FRAME IS DROPPED, NOT GUESSED AT. Half an envelope rendered as a
          // reading is worse than a missing report.
          return;
        }
        if (!isEnvelope(parsed)) return;
        // A SCHOOL'S STRUCTURE CHANGED — onboarded, or a device added, edited or removed, from
        // this screen or another. The announcement names the school; the structure is asked
        // for, so every open screen draws what the API now holds.
        const changed = parsed.kind === KIND.SYS ? parsed.body?.registry : null;
        if (typeof changed === 'string' && changed.length > 0) {
          json(`/api/school/${encodeURIComponent(changed)}`).then(onDescribe).catch(() => {});
        }
        bus.publish(parsed);
      };

      // **`onmessage` ONLY FIRES FOR UNNAMED FRAMES, AND EVERY FRAME THIS API SENDS IS
      // NAMED.** The API labels each frame with its envelope kind — `event: reading` — which
      // is right, because a consumer that wants only alarms should be able to subscribe to
      // only alarms. The cost is that `onmessage` never fires, and the symptom was a live
      // client that connected successfully, held the stream open, and received nothing at
      // all: no error, no warning, a screen that simply never updated.
      //
      // Derived from the envelope contract rather than listed here, so a new kind cannot be
      // added to the contract and silently go unheard on this side.
      for (const kind of Object.values(KIND)) source.addEventListener(kind, receive);
      source.onmessage = receive;
    },

    /** Closes the stream. Safe to call twice. */
    async stop() {
      if (watchdog !== null) {
        cancel(watchdog);
        watchdog = null;
      }
      if (source) {
        source.close();
        source = null;
      }
      connected = false;
      announce();
    },

    /**
     * Sends a command to the API.
     *
     * **THE API OWNS THE LEDGERS IN THIS MODE**, so an acknowledgement is not applied
     * locally and then reconciled: it is sent, and the resulting event arrives on the same
     * stream as everything else. A screen that applied it optimistically would show an
     * acknowledgement the server had refused.
     *
     * @param {object} cmd the command
     * @returns {Promise<object>} the verdict
     */
    async command(cmd) {
      if (served.refusedCommands.includes(cmd.name)) {
        return {
          ok: false,
          sentence: served.refusedReason
            || `The API does not accept "${cmd.name}" in this mode.`,
        };
      }
      // THE READER'S TOKEN, when there is a sign-in: the API verifies it before it applies
      // anything, because both sources now write to one shared store.
      const token = await bearer();
      return json('/api/command', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: JSON.stringify({ ...cmd, source: dataSource }),
      });
    },

    /**
     * The source's clock: the demonstration's instant and speed as the API states them, advanced
     * by the host's clock since they were read. Live's speed is one.
     * @returns {{nowMs: number, speed: number}} the clock
     */
    clock() {
      const c = served.clock;
      if (!c) return { nowMs: nowMs(), speed: 1 };
      return { nowMs: c.nowMs + (nowMs() - clockReceivedMs) * c.speed, speed: c.speed };
    },

    /**
     * Every device's current state.
     * @returns {Promise<Array<object>>} the snapshot
     */
    async snapshot() {
      const body = await json('/api/snapshot');
      return body.devices ?? [];
    },

    /**
     * Readings over a window.
     * @param {object} query the window
     * @returns {Promise<Array<object>>} the readings
     */
    async history({ schoolId, fromMs, toMs }) {
      const q = new URLSearchParams({
        school: schoolId, from: String(fromMs), to: String(toMs),
      });
      const body = await json(`/api/history?${q}`);
      return body.series ?? [];
    },

    describe,

    /**
     * Rebuilds the ledgers after a reconnection or a mode change.
     *
     * **AN ACKNOWLEDGEMENT MADE BEFORE A SWITCH IS STILL AN ACKNOWLEDGEMENT AFTER IT**,
     * because the API holds it. This asks for both ledgers in full and republishes them, so
     * a store that was cleared on the switch comes back complete rather than accumulating
     * from the next event onward.
     *
     * @returns {Promise<void>} once the ledgers are back
     */
    async restore() {
      const body = await json('/api/ledgers');
      for (const envelopeFromApi of body.events ?? []) {
        if (isEnvelope(envelopeFromApi)) bus.publish(envelopeFromApi);
      }
      announce();
    },
  };
}
