/**
 * staleness.js — a device that has stopped reporting, said out loud.
 *
 * **THIS IS DEFINITION OF DONE CRITERION 3, AND IT IS THE ONE THAT WOULD DISCREDIT
 * EVERYTHING ELSE.** A dead battery or a lost radio link must produce an explicit
 * no-report condition. It must never produce a zero, and it must never leave the last
 * value on screen where a reader will take it for a measurement. The whole platform's
 * claim is that it knows what is happening in a building; a sensor that has been dead for
 * three days, drawn as a healthy nominal reading, is that claim being false in the most
 * damaging possible way.
 *
 * **COUNTED IN MISSED REPORTS, NEVER IN ELAPSED TIME.** A demonstration clock runs faster
 * than the wall clock, and an elapsed-time rule would declare the entire estate dead
 * within a minute of a fast rehearsal. "Three consecutive reports missed" holds at any
 * interval, at any multiplier, in a replay and in delivery. `qa/no-elapsed-staleness.mjs`
 * fails the build on any expression that divides a duration by an interval.
 *
 * **THE TOLERANCE IS A PROPERTY OF THE SENSOR TYPE.** A door contact heartbeats hourly and
 * is allowed two misses; a water-flow meter reports every minute and is allowed four. One
 * global figure would either declare the door dead every afternoon or let a burst pipe run
 * unnoticed for an hour.
 *
 * @module platform/staleness
 */

import { sensorTypeById } from '../data/taxonomy.js';

/** The severity a silent device raises. It is not a warning: the platform is blind there. */
const STALE_SEVERITY = 'CRITICAL';

/** The condition kind every stale device shares, whatever it measures. */
export const STALE_KIND = 'sensor-stale';

/**
 * Whether a device has missed enough reports to be stale.
 *
 * @param {string} typeId the sensor type
 * @param {number} missedReports consecutive reports missed
 * @returns {boolean} true when it is stale
 */
export function isStale(typeId, missedReports) {
  return missedReports >= sensorTypeById(typeId).staleAfterMissed;
}

/**
 * How many more reports a device may miss before it is declared stale.
 *
 * Shown on the device list so a caretaker can see a sensor drifting towards silence rather
 * than only discovering it after it has arrived there.
 *
 * @param {string} typeId the sensor type
 * @param {number} missedReports consecutive reports missed
 * @returns {number} the remaining tolerance, never below zero
 */
export function reportsRemaining(typeId, missedReports) {
  return Math.max(0, sensorTypeById(typeId).staleAfterMissed - missedReports);
}

/**
 * The no-report condition for a silent device.
 *
 * Every value that would be a reading is explicitly null. That is not defensive coding: a
 * number on screen is read as a measurement however it is labelled, so the only safe thing
 * to carry beside a stale sensor is nothing at all.
 *
 * @param {object} spec what is silent
 * @param {object} spec.device the device
 * @param {number} spec.missedReports how many consecutive reports it has missed
 * @param {string} spec.location the room's label
 * @param {string} spec.schoolName the school's name
 * @returns {object} the condition
 */
export function staleCondition({ device, missedReports, location, schoolName }) {
  const type = sensorTypeById(device.type);
  return {
    id: `${device.topic}:stale`,
    kind: STALE_KIND,
    severity: STALE_SEVERITY,
    campusId: device.campusId,
    schoolName,
    blockId: device.blockId,
    roomId: device.roomId,
    location,
    deviceId: device.id,
    topic: device.topic,
    summary: `No report for ${missedReports} consecutive intervals — reading unknown, `
      + 'not zero',
    metric: null,
    value: null,
    unit: null,
    threshold: null,
    missedReports,
    basis: `Definition of Done criterion 3. ${type.label} is declared silent after `
      + `${type.staleAfterMissed} consecutive missed reports, counted in reports rather `
      + 'than in elapsed time so the rule holds at any clock speed.',
    stale: true,
    acknowledged: false,
  };
}
