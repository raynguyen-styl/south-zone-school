/**
 * store.js — the one thing a view reads from.
 *
 * **NO VIEW COMPUTES A STATUS.** DoD 6 requires the portfolio's urgency ranking to match
 * what a person would find walking the campus. Two places deriving that number are two
 * numbers that will eventually disagree, and the disagreement appears on screen in front
 * of the buyer. So the roll-up happens here, once, from the twins — and the portfolio
 * ranking, the campus twin's colour and the alert band's chips are all the same
 * derivation read from different angles.
 *
 * Nothing here is stored that could be derived. A campus has no `status` field to set;
 * `statusOf()` computes it from rooms, which compute it from devices.
 *
 * @module state/store
 */

import { CAMPUSES, campusById } from '../data/roster.js';
import { metricsFor, stateSeverity, thresholdsFor } from '../data/thresholds.js';
import { stateOf } from '../sim/engine.js';
import { sensorTypeById } from '../data/taxonomy.js';
import {
  deviceThing, facilityThing, rollUpFacility, rollUpRoom, roomThing, STALE, STATUS_ORDER,
} from '../data/twin.js';
import { orderConditions } from '../ui/alertBand.js';

/**
 * The metric a device's reading is judged on.
 *
 * A multi-metric type reports several values and only some of them have a limit — a
 * `temp-humidity` sensor reports both, and only the humidity has an operational
 * threshold. The row shows the metric that can actually be argued with.
 *
 * @param {object} device the registry device
 * @param {Record<string, number>} reading its latest reading
 * @returns {{metric: string, value: number, thresholds: object|null}|null} the headline
 */
function headlineOf(device, reading) {
  const metrics = metricsFor(device.type).filter((m) => reading[m] !== undefined);
  if (metrics.length === 0) return null;

  for (const metric of metrics) {
    // `expected_lux` is context for the lighting rule rather than a measurement anyone
    // reads, so it is never the headline.
    if (metric === 'expected_lux') continue;
    try {
      const t = thresholdsFor(device.type, {
        metric,
        ratedW: device.ratedW,
        capacity: device.capacity ?? 30,
      });
      return { metric, value: reading[metric], thresholds: t };
    } catch {
      // No threshold for this metric. Keep looking; fall back below.
    }
  }
  const metric = metrics.find((m) => m !== 'expected_lux') ?? metrics[0];
  return { metric, value: reading[metric], thresholds: null };
}

/**
 * The worst severity among a device's own conditions.
 *
 * **DERIVED FROM THE CONDITIONS, NOT RE-CLASSIFIED.** Running the reading back through
 * `classify` here would be a second opinion about the same number, and it would disagree
 * with the first: the condition engine holds a breach for its sustain period before
 * raising anything, so a freshly-crossed reading would be red in the device table and
 * absent from the condition list in the same panel.
 *
 * @param {ReadonlyArray<object>} conditions the device's conditions
 * @returns {'NORMAL'|'WARNING'|'CRITICAL'} the severity
 */
function worstOf(conditions) {
  return conditions
    .filter((c) => !c.stale)
    .reduce(
      (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
        ? c.severity : acc),
      'NORMAL',
    );
}

/**
 * The rolling window as plain numbers, for a sparkline.
 *
 * **NOT A STORED SERIES.** This is the engine's in-memory window and nothing more; a view
 * drawing it must not imply a database exists behind it.
 *
 * @param {Array<Record<string, number>>} history the device's window
 * @param {string|null} metric which metric
 * @returns {number[]} the values
 */
function windowOf(history, metric) {
  if (!metric) return [];
  return history
    .map((r) => r[metric])
    .filter((v) => typeof v === 'number' && Number.isFinite(v));
}

/**
 * Creates the application state.
 *
 * @param {object} options options
 * @param {object} options.engine the simulation engine
 * @returns {object} the store
 */
export function createStore({ engine }) {
  /** @type {Array<object>} */
  let conditions = [];
  /** @type {Map<string, object>} */
  const campusStatus = new Map();

  /**
   * Rebuilds the derived view of the estate from the engine's device states.
   *
   * @returns {void}
   */
  function derive() {
    campusStatus.clear();

    for (const [campusId, registry] of engine.registries) {
      const campus = campusById(campusId);
      const states = engine.devices();

      // Device twins, carrying the missed-report count the staleness rule reads. Built
      // from the engine's state rather than from the conditions list, so a device with no
      // condition still contributes its reporting state.
      const devicesByRoom = new Map();
      for (const d of registry.devices) {
        // KEYED BY TOPIC, like the engine. A device id is unique only within its school,
        // so looking one up by id across a 48-campus estate silently returns another
        // school's device — or, as it did here, nothing at all, leaving every device
        // permanently NORMAL and never stale.
        const state = states.get(d.topic);
        const worst = conditions
          .filter((c) => c.id.startsWith(`${d.topic}:`) && !c.stale)
          .reduce(
            (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
              ? c.severity : acc),
            'NORMAL',
          );
        const thing = deviceThing({
          id: d.id,
          schoolId: campusId,
          buildingId: d.blockId,
          roomId: d.roomId,
          type: d.type,
          topic: d.topic,
          features: {
            status: worst,
            missedReports: state ? state.missedReports : 0,
            lastSeenMs: null,
          },
        });
        if (!devicesByRoom.has(d.roomId)) devicesByRoom.set(d.roomId, []);
        devicesByRoom.get(d.roomId).push(thing);
      }

      const roomThings = [];
      for (const r of registry.rooms) {
        if (!r.instrumented) continue;
        const room = roomThing({
          id: r.id,
          schoolId: campusId,
          buildingId: r.blockId,
          label: r.label,
          kind: r.kind,
          capacity: r.capacity ?? undefined,
        });
        roomThings.push(rollUpRoom(room, devicesByRoom.get(r.id) ?? []));
      }

      const facility = facilityThing({
        id: campusId,
        name: campus.name,
        cluster: campus.cluster,
        level: campus.level,
        address: campus.address,
        postal: campus.postalCode,
        lat: campus.lat,
        lng: campus.lng,
      });
      campusStatus.set(campusId, rollUpFacility(facility, roomThings));
    }
  }

  return {
    /**
     * Advances the simulation and rederives everything below it.
     *
     * @param {Date} at the demo instant
     * @returns {void}
     */
    tick(at) {
      conditions = orderConditions(engine.tick(at));
      derive();
    },

    /**
     * Every room at a campus, with its derived status.
     *
     * INCLUDING THE UNINSTRUMENTED ONES. A phase-one deployment instruments about a fifth
     * of the rooms, and a floor plan that silently omits the rest is a plan that lies
     * about the building. The view draws them differently; it does not get to drop them.
     *
     * @param {string} campusId the campus
     * @returns {Array<object>} the rooms
     */
    rooms(campusId) {
      const registry = engine.registries.get(campusId);
      if (!registry) return [];
      const states = engine.devices();

      return registry.rooms.map((room) => {
        const devices = registry.devices.filter((d) => d.roomId === room.id);
        const mine = conditions.filter((c) => c.roomId === room.id && c.campusId === campusId);
        const stale = devices.filter((d) => {
          const state = states.get(d.topic);
          if (!state) return false;
          return state.missedReports >= sensorTypeById(d.type).staleAfterMissed;
        }).length;

        const worst = mine
          .filter((c) => !c.stale)
          .reduce(
            (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
              ? c.severity : acc),
            'NORMAL',
          );

        return {
          room,
          instrumented: room.instrumented,
          devices: devices.length,
          // Which of the eight domains this room can answer a question about. The campus
          // twin's filter dims by this, so "show me lighting" is a property of what is
          // INSTALLED rather than of what happens to be wrong at the moment.
          domains: [...new Set(devices.map((d) => sensorTypeById(d.type).domain))],
          status: worst,
          // A room whose every device has gone quiet is NOT within thresholds; it is a
          // room the platform has stopped knowing anything about.
          stale,
          silent: devices.length > 0 && stale === devices.length,
          conditions: mine,
        };
      });
    },

    /**
     * One room, with every device in it.
     *
     * @param {string} campusId the campus
     * @param {string} roomId the room
     * @returns {object|null} the room, or null
     */
    room(campusId, roomId) {
      const registry = engine.registries.get(campusId);
      if (!registry) return null;
      const room = registry.rooms.find((r) => r.id === roomId);
      if (!room) return null;
      const states = engine.devices();

      const devices = registry.devices
        .filter((d) => d.roomId === roomId)
        .map((d) => {
          const state = states.get(d.topic);
          const type = sensorTypeById(d.type);
          const missed = state ? state.missedReports : 0;
          const stale = missed >= type.staleAfterMissed;
          const mine = conditions.filter((c) => c.id.startsWith(`${d.topic}:`));

          // ---- DoD 3 --------------------------------------------------------
          // A STALE DEVICE CARRIES NO READING. Not the last value with a flag beside
          // it, not a zero, not a null that a view will render as "0". The keys are
          // absent, so there is nothing for a template to accidentally print.
          if (stale || !state || !state.last) {
            return {
              device: d,
              type,
              topic: d.topic,
              reporting: false,
              missed,
              conditions: mine,
              window: [],
            };
          }

          // A DISCRETE DEVICE REPORTS A STATE, NOT A NUMBER. "engaged" is the reading;
          // rendering it as 1 would be technically true and useless to a caretaker.
          const discrete = type.kind === 'discrete' ? stateOf(d, state.last) : null;
          if (discrete) {
            return {
              device: d,
              type,
              topic: d.topic,
              reporting: true,
              missed,
              state: discrete,
              severity: stateSeverity(d.type, discrete),
              conditions: mine,
              window: [],
            };
          }

          const headline = headlineOf(d, state.last);
          return {
            device: d,
            type,
            topic: d.topic,
            reporting: true,
            missed,
            metric: headline ? headline.metric : null,
            value: headline ? headline.value : null,
            unit: headline && headline.thresholds ? headline.thresholds.unit : type.unit,
            dp: headline && headline.thresholds ? headline.thresholds.dp : type.dp,
            thresholds: headline ? headline.thresholds : null,
            // So the number that crossed the limit is the number that is coloured. A
            // panel whose condition list says CRITICAL while every reading below it is
            // rendered plain makes the reader hunt for the offending device.
            severity: worstOf(mine),
            conditions: mine,
            window: windowOf(state.history, headline ? headline.metric : null),
          };
        });

      const worst = conditions
        .filter((c) => c.roomId === roomId && c.campusId === campusId && !c.stale)
        .reduce(
          (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
            ? c.severity : acc),
          'NORMAL',
        );

      return {
        room,
        campus: campusById(campusId),
        // WHERE IT IS, IN THE BUILDING'S OWN WORDS. The floor selector and the panel can
        // disagree on purpose — a presenter may look at the floor above without losing
        // the room they were discussing — so the panel has to say which floor it is
        // describing rather than leaving the reader to decode the room's name.
        where: registry.blocks.find((b) => b.id === room.blockId)?.label ?? room.blockId,
        level: room.level,
        devices,
        status: worst,
        stale: devices.filter((d) => !d.reporting).length,
        conditions: conditions.filter(
          (c) => c.roomId === roomId && c.campusId === campusId,
        ),
      };
    },

    /**
     * Where a room is.
     *
     * A condition carries a campus and a room and nothing else, which is correct — it is
     * a threshold crossing, not a navigation instruction. This turns those two facts into
     * the block and floor a plan needs, so the alert band can open the right drawing
     * without carrying layout around with every alarm.
     *
     * @param {string} campusId the campus
     * @param {string} roomId the room
     * @returns {{blockId: string, level: number}|null} where it is
     */
    locate(campusId, roomId) {
      const registry = engine.registries.get(campusId);
      const room = registry?.rooms.find((r) => r.id === roomId);
      return room ? { blockId: room.blockId, level: room.level } : null;
    },

    /** @returns {Array<object>} the ordered conditions */
    conditions: () => conditions,

    /**
     * Every campus, ranked by what needs attention.
     *
     * **THE RANKING IS DERIVED, AND THIS IS DoD 6.** Worst status first, then the count
     * of critical conditions, then stale devices, then name. A campus with a silent
     * sensor outranks a quiet one even though it has crossed no threshold, because the
     * platform has stopped knowing and that is a reason to go and look.
     *
     * @returns {Array<object>} campuses, most urgent first
     */
    ranked() {
      const rows = CAMPUSES.map((campus) => {
        const twin = campusStatus.get(campus.id);
        const mine = conditions.filter((c) => c.campusId === campus.id);
        return {
          campus,
          status: twin ? twin.features.status : 'NORMAL',
          stale: twin ? (twin.features.devicesStale ?? 0) : 0,
          devices: twin ? (twin.features.devicesTotal ?? 0) : 0,
          critical: mine.filter((c) => c.severity === 'CRITICAL' && !c.stale).length,
          warning: mine.filter((c) => c.severity === 'WARNING').length,
          conditions: mine,
        };
      });

      return rows.sort((a, b) => (
        STATUS_ORDER.indexOf(b.status) - STATUS_ORDER.indexOf(a.status)
        || b.critical - a.critical
        || b.stale - a.stale
        || b.warning - a.warning
        // A total order, so the list cannot reshuffle between ticks under the reader.
        || a.campus.name.localeCompare(b.campus.name)
      ));
    },

    /**
     * One campus's derived twin.
     * @param {string} campusId the campus
     * @returns {object|undefined} the facility twin
     */
    campus: (campusId) => campusStatus.get(campusId),

    /**
     * How many campuses are in each status, for the portfolio header.
     * @returns {Record<string, number>} status to count
     */
    tally() {
      const out = { CRITICAL: 0, WARNING: 0, NORMAL: 0, STALE: 0 };
      for (const twin of campusStatus.values()) {
        out[twin.features.status] += 1;
        if ((twin.features.devicesStale ?? 0) > 0) out[STALE] += 1;
      }
      return out;
    },
  };
}
