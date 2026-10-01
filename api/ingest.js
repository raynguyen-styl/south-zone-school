/**
 * ingest.js — a frame off either broker, as a reading the platform can judge, or refused.
 *
 * **THE CONTRACT IS THE SAME ON BOTH BROKERS** (broker-fed-both-modes). Demo readings come back
 * from Mosquitto, published by the API's own generator; Live readings arrive on Solace from
 * devices. Both are on `styl/fm/{school}/{building}/{room}/sensor/{type}`, with a body of
 *
 *     { "at": <epoch ms or ISO>, "values": { <metric>: <number> }, "quality": "measured" | "simulated" }
 *
 * **A FRAME THAT DOES NOT SAY WHAT IT IS IS REFUSED, NOT GUESSED AT** — the rule `live-api` already
 * states for quality. No `values`, a value that is not a number, a missing or unknown quality, an
 * off-contract topic: each is a named refusal the API counts, and none reaches the rule engine.
 * Whether the topic names a registered device is the platform's question (`ingest` returns null).
 *
 * **THE TICK MARKER.** After each batch the generator publishes `styl/fm/$sys/tick` on the same
 * connection; one publisher's messages arrive in order, so the marker closes the window the batch
 * belongs to. That is how Demo counts missed reports against the path the readings travelled.
 *
 * Pure: no broker, no clock.
 *
 * @module api/ingest
 */

import { parseTopic, systemTopicFor } from '../src/data/taxonomy.js';

/** The generator's end-of-batch marker. */
export const TICK_TOPIC = systemTopicFor('tick');

/** The qualities a reading may declare. */
const QUALITIES = new Set(['measured', 'simulated']);

/**
 * An instant from a frame, as epoch milliseconds, or null.
 * @param {unknown} value epoch ms or an ISO string
 * @returns {number|null} the instant
 */
function instantOf(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

/**
 * The tick marker's instant, or null when the frame is not the marker.
 * @param {string} topic the topic
 * @param {unknown} body the decoded body
 * @returns {number|null} the window's instant
 */
export function tickMarkerAt(topic, body) {
  if (topic !== TICK_TOPIC) return null;
  return instantOf(body?.at);
}

/**
 * One frame, as a reading or a refusal.
 * @param {string} topic the topic it arrived on
 * @param {unknown} body the decoded body
 * @param {number} receivedAt when it arrived, for a frame that carries no instant of its own
 * @returns {{ok: true, reading: {topic: string, at: number, values: Record<string, number>, quality: string}}|{ok: false, reason: string}} the verdict
 */
export function readingFromFrame(topic, body, receivedAt) {
  const parsed = parseTopic(topic);
  if (!parsed || parsed.pattern !== 'telemetry') return { ok: false, reason: 'off-contract topic' };
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, reason: 'no body' };
  if (!QUALITIES.has(body.quality)) return { ok: false, reason: 'no quality' };
  const { values } = body;
  if (!values || typeof values !== 'object' || Array.isArray(values)) return { ok: false, reason: 'no values' };
  const clean = {};
  for (const [metric, value] of Object.entries(values)) {
    if (typeof value === 'number' && Number.isFinite(value)) clean[metric] = value;
    else if (typeof value === 'boolean') clean[metric] = value;
    else return { ok: false, reason: `a value that is not a number (${String(metric).slice(0, 32)})` };
  }
  if (Object.keys(clean).length === 0) return { ok: false, reason: 'no values' };
  return {
    ok: true,
    reading: {
      topic, at: instantOf(body.at) ?? receivedAt, values: clean, quality: body.quality,
    },
  };
}
