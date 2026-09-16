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
import {
  deviceThing, facilityThing, rollUpFacility, rollUpRoom, roomThing, STALE, STATUS_ORDER,
} from '../data/twin.js';
import { orderConditions } from '../ui/alertBand.js';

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
