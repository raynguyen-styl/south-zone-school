/**
 * store.js — the one consumer of events, and everything the screen reads.
 *
 * **THERE IS EXACTLY ONE OF THESE AND EXACTLY TWO THINGS THAT FEED IT.** The in-browser
 * generator driven by the control board, and the live client fed by the API. Both hand it
 * the same envelopes on the same bus; it cannot tell them apart and has no way to ask.
 * Every view reads this store and only this store, which is why no view can special-case a
 * mode — there is nothing for it to special-case.
 *
 * **IT HOLDS NOTHING IT WAS NOT TOLD.** A device that has not reported has no entry with a
 * zero in it; it has no entry. A school with no package is not in the schools map. That is
 * Definition of Done criterion 3 expressed as a data structure rather than as a rule a
 * renderer has to remember, and it is why `statusOf` returns NO_DATA rather than NORMAL for
 * anything it has never heard from.
 *
 * **IT RECOMPUTES NO JUDGEMENT.** Severity arrives already decided by the platform's rule
 * engine, against `data/thresholds.js` and its published citations. The store rolls those
 * up — worst-of, never re-derived — so the crest on the map and the pill on the device row
 * are the same judgement seen at two distances.
 *
 * @module app/store
 */

import { KIND } from './bus/envelope.js';
import { deviceStatus, rollUpSchool, STATUS } from '../platform/rollup.js';
import { isStale } from '../platform/staleness.js';
import { ALARM_STATUS } from '../platform/ledgers/alarms.js';
import { isOpen, isOverdue } from '../platform/ledgers/workOrders.js';

/**
 * How many reports the store keeps per device.
 *
 * **BOUNDED, BECAUSE A DEMONSTRATION RUNS FOR TWENTY MINUTES AT SIXTY TIMES REAL TIME.**
 * That is a report a second across a few hundred devices, and an unbounded ring would be a
 * memory leak with a trend line drawn on it. A hundred and twenty is enough for a trend to
 * have a shape and short enough that the whole estate's history fits in a few megabytes.
 *
 * The depth is stated on screen beside every trend rather than implied by the width of the
 * line, which is the difference between a chart and a claim.
 */
const HISTORY_DEPTH = 120;

/**
 * Creates the store.
 *
 * @param {object} options options
 * @param {object} options.bus the event bus
 * @param {() => number} [options.receivedAt] the host's clock, for the delivery measurement
 * @returns {object} the store
 */
export function createStore({ bus, receivedAt = null }) {
  /** @type {Map<string, object>} A school's structure, once described. */
  const registries = new Map();
  /** @type {Map<string, object>} The latest of everything, by topic. */
  const devices = new Map();
  /**
   * @type {Map<string, Array<object>>} What each device has reported, oldest first.
   *
   * **ONLY WHAT ARRIVED.** No interpolation, no carrying a value forward across a missed
   * report, no synthetic point to make a line continuous. A gap in here is a gap the
   * platform actually had, and the trend draws it as one.
   */
  const history = new Map();
  /** @type {Map<string, object>} */
  const alarms = new Map();
  /** @type {Map<string, object>} */
  const workOrders = new Map();
  /** @type {Set<Function>} */
  const listeners = new Set();

  const stream = {
    connected: false,
    reported: false,
    at: null,
    tick: 0,
    host: null,
    depth: null,
    /** The instant the newest envelope said it was released, for the delivery figure. */
    emittedAtMs: null,
    receivedAtMs: null,
  };

  /**
   * Tells every listener the picture has changed.
   *
   * **CALLED ON EVERY EVENT, AND THE LISTENER DECIDES WHEN TO REPAINT.** An earlier version
   * batched here behind a `flush()` that only the demonstration transport called, so in live
   * mode the screen never repainted: events arrived, the store updated, and the picture in
   * front of the reader stayed at whatever it had been when the page loaded. Coalescing
   * belongs in the host, which owns the frame clock; this module has no clock and must not
   * grow one.
   */
  function announce() {
    for (const listen of listeners) {
      try {
        listen();
      } catch (err) {
        // ONE BROKEN VIEW MUST NOT TAKE DOWN THE OTHERS. A tab that throws while repainting
        // would otherwise stop every other tab receiving anything, and the symptom is a
        // frozen screen with no error visible anywhere.
        // eslint-disable-next-line no-console
        console.error('a view threw while repainting', err);
      }
    }
  }

  /**
   * Takes one envelope.
   * @param {object} e the envelope
   * @returns {void}
   */
  function accept(e) {
    stream.at = e.at;
    // **THE ONE HOP THIS PROTOTYPE CAN ACTUALLY TIME**: the instant the host released the
    // envelope, against the instant this store took it. Both ends are real clocks and
    // neither is read here — the host stamps its own, and the arrival clock is handed in by
    // `main.js`, which is the only module allowed to own one.
    if (e.emittedAtMs) {
      stream.emittedAtMs = e.emittedAtMs;
      if (receivedAt) stream.receivedAtMs = receivedAt();
    }

    switch (e.kind) {
      case KIND.READING:
      case KIND.OCCUPANCY:
      case KIND.CONSUMABLE:
      case KIND.ASSET: {
        stream.reported = true;
        const arrivedAt = receivedAt && e.emittedAtMs ? receivedAt() : null;
        // The delivery figure is a property of the REPORT, not of the session, because the
        // screen that shows it is a device's own detail and a reader asking how fresh this
        // number is means this one.
        const deliveredMs = arrivedAt !== null && e.emittedAtMs !== undefined
          ? Math.max(0, arrivedAt - e.emittedAtMs)
          : null;
        devices.set(e.topic, {
          deliveredMs,
          topic: e.topic,
          deviceId: e.body.deviceId,
          campusId: e.schoolId,
          blockId: e.body.blockId,
          roomId: e.body.roomId,
          type: e.body.type,
          values: e.body.values,
          state: e.body.state ?? null,
          missedReports: e.body.missedReports ?? 0,
          quality: e.quality,
          at: e.at,
        });
        if (e.body.values) {
          const ring = history.get(e.topic) ?? [];
          ring.push({ at: e.at, values: e.body.values, quality: e.quality });
          if (ring.length > HISTORY_DEPTH) ring.shift();
          history.set(e.topic, ring);
        }
        break;
      }

      case KIND.ALARM: {
        const { alarm } = e.body;
        if (alarm) alarms.set(alarm.id, alarm);
        break;
      }

      case KIND.WORKORDER: {
        const wo = e.body.workOrder;
        if (wo) workOrders.set(wo.id, wo);
        break;
      }

      case KIND.SYS: {
        // THE PLATFORM TALKING ABOUT ITSELF: the stream's health, the host, the history
        // depth, a school arriving. None of it is a measurement and none of it carries a
        // quality, which is why the envelope contract puts it in its own kind.
        const b = e.body;
        if (b.stream === 'open') stream.connected = true;
        if (b.stream === 'closed') stream.connected = false;
        if (b.host !== undefined) stream.host = b.host;
        if (b.depth !== undefined) stream.depth = b.depth;
        if (b.tick !== undefined) stream.tick = b.tick;
        if (b.silenced) {
          const held = devices.get(b.silenced);
          if (held) held.missedReports = b.missedReports ?? held.missedReports + 1;
        }
        break;
      }

      default:
        break;
    }
    announce();
  }

  // ONE SUBSCRIPTION. The store does not filter by school, by kind or by mode: it takes
  // everything the seam publishes, which is what makes it impossible for a view to be fed
  // by a path the store does not know about.
  bus.subscribe('#', accept);

  return {
    /**
     * Registers a listener, and returns the function that removes it.
     * @param {Function} listen called after any batch of events
     * @returns {Function} the unsubscribe
     */
    subscribe(listen) {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },

    /**
     * Announces the current picture.
     *
     * Kept because a transport that has applied a snapshot out of band — a mode switch, a
     * reconnection — has changed the picture without an envelope having arrived.
     *
     * @returns {void}
     */
    flush() {
      announce();
    },

    /**
     * Records that a school's structure is now known.
     * @param {object} registry the registry, as the transport described it
     * @returns {void}
     */
    describe(registry) {
      registries.set(registry.campusId, registry);
      // A DEVICE THE STRUCTURE NO LONGER CARRIES LEAVES NOTHING BEHIND. A removed sensor's
      // last reading would otherwise go on being counted, charted and summed as if it existed.
      const topics = new Set(registry.devices.map((d) => d.topic));
      for (const [topic, held] of devices) {
        if (held.campusId === registry.campusId && !topics.has(topic)) {
          devices.delete(topic);
          history.delete(topic);
        }
      }
      announce();
    },

    /** @returns {Readonly<object>} the stream's own state */
    stream: () => ({ ...stream }),

    /** @returns {string[]} the schools the store knows about */
    schools: () => [...registries.keys()],

    /**
     * One school's structure.
     * @param {string} campusId the school
     * @returns {object|null} the registry
     */
    registryOf: (campusId) => registries.get(campusId) ?? null,

    /**
     * The latest reading held for a device.
     * @param {string} topic the device's topic
     * @returns {object|null} what is held, or null if it has never reported
     */
    deviceAt: (topic) => devices.get(topic) ?? null,

    /**
     * What one device has reported, oldest first.
     *
     * **WHAT IS HELD, NOT WHAT IS WISHED FOR.** A device with two reports returns two
     * entries and the surface drawing them says so. Nothing here fills a gap.
     *
     * @param {string} topic the device's topic
     * @returns {Array<object>} the reports held
     */
    historyOf: (topic) => history.get(topic) ?? [],

    /** @returns {number} the most reports the store will hold for one device */
    historyDepth: () => HISTORY_DEPTH,

    /** @returns {Map<string, object>} everything held, by topic */
    devices: () => devices,

    /**
     * One device's status.
     *
     * NO_DATA rather than NORMAL for a device that has never reported. The distinction is
     * the whole of criterion 3 and it is made here, once, rather than in each renderer.
     *
     * @param {string} topic the device's topic
     * @param {string} type its sensor type
     * @returns {string} a `STATUS` value
     */
    statusOf(topic, type) {
      const held = devices.get(topic);
      if (!held) return STATUS.NO_DATA;
      const live = [...alarms.values()].filter(
        (a) => a.topic === topic && a.status !== ALARM_STATUS.CLEARED,
      );
      const severity = live.some((a) => a.severity === 'CRITICAL')
        ? 'CRITICAL'
        : (live.some((a) => a.severity === 'WARNING') ? 'WARNING' : null);
      return deviceStatus({
        stale: isStale(type, held.missedReports),
        last: held.values,
        severity,
      });
    },

    /**
     * One school rolled up: the school, its sections, its rooms, its devices.
     * @param {string} campusId the school
     * @returns {object|null} the rolled-up tree
     */
    rollUp(campusId) {
      const registry = registries.get(campusId);
      if (!registry) return null;
      const byId = new Map(registry.devices.map((d) => [d.id, d]));
      return rollUpSchool({
        blocks: registry.blocks,
        rooms: registry.rooms,
        devices: registry.devices,
        statusOf: (deviceId) => {
          const d = byId.get(deviceId);
          return this.statusOf(d.topic, d.type);
        },
      });
    },

    /**
     * Every school the store knows, ranked by what needs attention.
     *
     * **READ, NEVER RECOMPUTED.** The ordering rule is `rollup.js`'s single status rank,
     * so a school cannot be third here and first on the map. Definition of Done criterion
     * 6 is that this ranking matches a physical walk; the only way it can is if there is
     * one ordering in the product.
     *
     * @returns {Array<object>} one row per school, worst first
     */
    ranked() {
      return [...registries.keys()]
        .map((campusId) => ({ campusId, ...this.rollUp(campusId).school }))
        .sort((a, b) => (
          b.critical - a.critical
          || b.stale - a.stale
          || b.warning - a.warning
          || a.campusId.localeCompare(b.campusId)
        ));
    },

    /** @returns {Array<object>} every alarm the store has seen */
    alarms: () => [...alarms.values()],

    /** @returns {Array<object>} the alarms that are still the estate's problem */
    liveAlarms: () => [...alarms.values()]
      .filter((a) => a.status !== ALARM_STATUS.CLEARED),

    /**
     * One alarm.
     * @param {string} id the alarm
     * @returns {object|null} the alarm
     */
    alarm: (id) => alarms.get(id) ?? null,

    /** @returns {Array<object>} every work order the store has seen */
    workOrders: () => [...workOrders.values()],

    /**
     * One work order.
     * @param {string} id the job
     * @returns {object|null} the work order
     */
    workOrder: (id) => workOrders.get(id) ?? null,

    /**
     * The counts the navigation and the header state.
     *
     * **ALARMS AND WORK ORDERS ARE COUNTED SEPARATELY AND NEVER SUMMED.** An estate with
     * three alarms and two jobs does not have five of anything, and a header that says it
     * does has conflated the two entities in the one place everybody reads.
     *
     * @param {number} now the demonstration instant, for lateness
     * @returns {object} the counts
     */
    counts(now) {
      const live = this.liveAlarms();
      const jobs = [...workOrders.values()];
      // **THE TALLY IS A BREAKDOWN, NEVER A SUM.** Critical, not-reporting and warning are
      // three different things to do something about, and an estate with one of each does
      // not have three of anything. They are counted apart here so the band can draw them
      // apart, and a stale alarm is counted ONLY as stale: an absence of information is not
      // a degraded reading, and counting it twice would inflate the one figure a buyer is
      // most likely to repeat.
      return {
        alarmsActive: live.length,
        alarmsUnacknowledged: live.filter((a) => a.status === ALARM_STATUS.ACTIVE).length,
        alarmsStale: live.filter((a) => a.stale).length,
        alarmsCritical: live.filter(
          (a) => !a.stale && a.severity === STATUS.CRITICAL,
        ).length,
        alarmsWarning: live.filter(
          (a) => !a.stale && a.severity === STATUS.WARNING,
        ).length,
        workOpen: jobs.filter(isOpen).length,
        workOverdue: jobs.filter((w) => isOverdue(w, now)).length,
        workUnassigned: jobs.filter((w) => isOpen(w) && w.assignee === null).length,
        workPlanned: jobs.filter((w) => w.planned && isOpen(w)).length,
      };
    },

    /**
     * Empties everything held.
     *
     * **CALLED WHEN THE DATA SOURCE CHANGES, AND THAT IS THE POINT.** Carrying a reading
     * from one source into a screen labelled with the other is the single most misleading
     * thing this application could do, so switching source starts from nothing and the
     * screen says it is waiting.
     *
     * @returns {void}
     */
    clear() {
      history.clear();
      registries.clear();
      devices.clear();
      alarms.clear();
      workOrders.clear();
      stream.connected = false;
      stream.reported = false;
      stream.at = null;
      stream.tick = 0;
      stream.host = null;
      stream.depth = null;
      stream.emittedAtMs = null;
      stream.receivedAtMs = null;
      announce();
    },
  };
}
