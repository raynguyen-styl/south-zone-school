/**
 * twin.js — three thing types, one data model, all three zoom levels.
 *
 * Build Brief §5.1 asks for *"three zoom levels, one data model"*. This module is that,
 * literally: the portfolio is a query over facility things, the campus twin a query over
 * room things, the room drill-down a query over device things. Nothing re-derives
 * anything another level already computed, so two screens cannot disagree about the same
 * campus.
 *
 * Ditto-shaped, deliberately. `attributes` holds durable structure and identity;
 * `features` holds what telemetry changes. Following that split means a later migration
 * onto Atlantic's twin layer is a transport change rather than a remodel.
 *
 * THE IMPORTANT PART OF THIS FILE IS `reportingStateOf`. See DoD 3.
 *
 * @module data/twin
 */

import { sensorTypeById } from './taxonomy.js';

/** Operational status, worst last. The order IS the comparison. */
export const STATUS_ORDER = Object.freeze(['NORMAL', 'WARNING', 'CRITICAL']);

/** Whether a device is still being heard from. Orthogonal to status, never merged. */
export const REPORTING = 'REPORTING';
/** @see REPORTING */
export const STALE = 'STALE';

/**
 * The worst of a set of statuses.
 *
 * Defined once and consumed everywhere. If each view rolled up its own, the portfolio
 * and the campus twin would eventually disagree about the same school — and the one
 * thing DoD 6 asks is that the ranking on screen matches the ground truth exactly.
 *
 * @param {Iterable<string>} statuses the statuses
 * @returns {string} the worst, or NORMAL for an empty set
 */
export function worstStatus(statuses) {
  let worst = 0;
  for (const s of statuses) {
    const i = STATUS_ORDER.indexOf(s);
    if (i < 0) throw new Error(`unknown status "${s}"`);
    if (i > worst) worst = i;
  }
  return STATUS_ORDER[worst];
}

/**
 * Whether a device is reporting or has gone silent.
 *
 * COUNTED IN MISSED REPORTS, NOT ELAPSED TIME, and this is the whole reason the function
 * exists rather than being a subtraction at the call site.
 *
 * The demo runs its own clock faster than real time, because a ten-minute reporting
 * interval is unwatchable in a meeting. Any rule of the form "stale after 40 minutes"
 * breaks the moment that multiplier is anything but 1 — it would fire early at 60x and
 * never at 1x, and the bug would look like flaky data rather than a broken rule.
 * "Missed three consecutive expected reports" holds at every interval and every
 * multiplier, and cannot be fooled by a clock.
 *
 * DoD 3: *a dead battery or a severed RF link must NEVER be rendered as safe or
 * nominal.* That criterion is met here or it is not met at all — every view downstream
 * reads this and none of them computes it.
 *
 * @param {object} device a device thing
 * @returns {string} REPORTING or STALE
 */
export function reportingStateOf(device) {
  const type = sensorTypeById(device.attributes.type);
  const missed = device.features.missedReports ?? 0;
  return missed >= type.staleAfterMissed ? STALE : REPORTING;
}

/**
 * Creates a device thing.
 *
 * @param {object} spec the device
 * @param {string} spec.id           device id, unique within its school
 * @param {string} spec.schoolId
 * @param {string} spec.buildingId
 * @param {string} spec.roomId
 * @param {string} spec.type         a sensor type id
 * @param {string} spec.topic        its canonical topic, built by taxonomy.topicFor
 * @param {Record<string, number|string>} [spec.features] initial feature values
 * @returns {object} the thing
 */
export function deviceThing({
  id, schoolId, buildingId, roomId, type, topic, features = {},
}) {
  // Throws for an unknown type. A device the taxonomy does not recognise would render
  // as a blank marker on the floor plan, and a blank marker looks exactly like a
  // healthy quiet one.
  sensorTypeById(type);
  return {
    thingId: `school:device:${id}`,
    attributes: Object.freeze({
      id, schoolId, buildingId, roomId, type, topic,
    }),
    features: {
      status: 'NORMAL',
      missedReports: 0,
      lastSeenMs: null,
      ...features,
    },
  };
}

/**
 * Creates a room thing.
 *
 * @param {object} spec the room
 * @param {string} spec.id
 * @param {string} spec.schoolId
 * @param {string} spec.buildingId
 * @param {string} spec.label
 * @param {string} spec.kind         classroom | washroom | corridor | lab | plant | ...
 * @param {number} [spec.capacity]
 * @returns {object} the thing
 */
export function roomThing({ id, schoolId, buildingId, label, kind, capacity }) {
  return {
    thingId: `school:room:${id}`,
    attributes: Object.freeze({
      id, schoolId, buildingId, label, kind, capacity: capacity ?? null,
    }),
    features: {
      worstStatus: 'NORMAL',
      devicesTotal: 0,
      devicesStale: 0,
    },
  };
}

/**
 * Creates a facility thing.
 *
 * `name`, `address`, `postal`, `lat`, `lng`, `level` and `cluster` are REAL and public.
 * Every feature below is synthetic. The two categories must not blur: the attributes
 * carry the credibility and the features carry the simulation disclosure.
 *
 * @param {object} spec the campus
 * @param {string} spec.id
 * @param {string} spec.name
 * @param {string} spec.cluster      S1..S7
 * @param {string} spec.level        Primary | Secondary | Junior College | ...
 * @param {string} spec.address
 * @param {string} spec.postal
 * @param {number} spec.lat
 * @param {number} spec.lng
 * @returns {object} the thing
 */
export function facilityThing({
  id, name, cluster, level, address, postal, lat, lng,
}) {
  return {
    thingId: `school:facility:${id}`,
    attributes: Object.freeze({
      id, name, cluster, level, address, postal, lat, lng,
    }),
    features: {
      status: 'NORMAL',
      openWorkOrders: 0,
      devicesTotal: 0,
      devicesReporting: 0,
      devicesStale: 0,
      todayEnergyKWh: 0,
    },
  };
}

/**
 * Rolls device state up into a room.
 *
 * Mutates the room's features and returns it, so a caller can chain. Staleness is
 * carried as its own count rather than folded into the status — an absence of
 * information is not a degraded reading, and collapsing the two would let a campus
 * appear all-clear while one of its sensors is silent.
 *
 * @param {object} room a room thing
 * @param {Iterable<object>} devices its device things
 * @returns {object} the room
 */
export function rollUpRoom(room, devices) {
  let total = 0;
  let stale = 0;
  const statuses = [];
  for (const d of devices) {
    if (d.attributes.roomId !== room.attributes.id) {
      throw new Error(
        `device "${d.attributes.id}" is in room "${d.attributes.roomId}", `
        + `not "${room.attributes.id}"`,
      );
    }
    total += 1;
    if (reportingStateOf(d) === STALE) stale += 1;
    else statuses.push(d.features.status);
  }
  room.features.devicesTotal = total;
  room.features.devicesStale = stale;
  room.features.worstStatus = worstStatus(statuses);
  return room;
}

/**
 * Rolls room state up into a facility.
 *
 * @param {object} facility a facility thing
 * @param {Iterable<object>} rooms its room things
 * @returns {object} the facility
 */
export function rollUpFacility(facility, rooms) {
  let total = 0;
  let stale = 0;
  const statuses = [];
  for (const r of rooms) {
    if (r.attributes.schoolId !== facility.attributes.id) {
      throw new Error(
        `room "${r.attributes.id}" belongs to "${r.attributes.schoolId}", `
        + `not "${facility.attributes.id}"`,
      );
    }
    total += r.features.devicesTotal;
    stale += r.features.devicesStale;
    statuses.push(r.features.worstStatus);
  }
  facility.features.devicesTotal = total;
  facility.features.devicesStale = stale;
  facility.features.devicesReporting = total - stale;
  facility.features.status = worstStatus(statuses);
  return facility;
}

/**
 * Whether a campus has any sensor that has gone quiet.
 *
 * Exposed separately from `status` on purpose. A screen that shows only the worst
 * threshold status would render a campus with a dead battery as NORMAL, which is the
 * exact failure DoD 3 names — so the interface has to be able to ask this question
 * without inferring it from a colour.
 *
 * @param {object} facility a facility thing
 * @returns {boolean} true if any device is stale
 */
export function hasStaleDevices(facility) {
  return facility.features.devicesStale > 0;
}
