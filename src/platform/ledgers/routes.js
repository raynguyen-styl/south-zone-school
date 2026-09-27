/**
 * routes.js — the morning as rounds: one stop per school, one route per trade.
 *
 * **THE BRIEF'S ARGUMENT IS THAT THE WALK STOPS.** A flat list of thirty jobs does not make
 * it. A plumber's round with four stops on it, carrying eight washers loaded once, does —
 * and it is the shape the work is actually dispatched in: one person, one van, one round.
 *
 * **THE ORDER IS A STRAIGHT LINE AND THE SCREEN SAYS SO.** The coordinates are real, so the
 * ordering is real and genuinely more useful than the arbitrary one it replaces. What we do
 * not have is a routing engine, traffic, or any knowledge of Singapore's road network, and a
 * stop order presented without qualification will be read as drive-time optimised. An FM
 * contractor knows the difference better than we do and will ask. Saying what it is costs a
 * clause and converts the weakest claim on the panel into a statement of exactly how far it
 * goes.
 *
 * **THE MANIFEST IS SUMMED.** Four stops each needing two washers is one line reading eight,
 * not four lines reading two. A per-job parts list leaves the summing to the caretaker,
 * which is the work the platform is supposed to have removed.
 *
 * @module platform/ledgers/routes
 */

import { TRADES } from '../../data/dispatch.js';

/**
 * Groups open work into routes.
 *
 * @param {object} spec the question
 * @param {ReadonlyArray<object>} spec.workOrders every job
 * @param {(wo: object) => boolean} spec.isOpen the ledger's own open test
 * @param {(campusId: string) => {name: string, lat: number, lng: number}} spec.schoolOf
 *   where a school is, from the roster
 * @returns {Array<object>} one route per trade that has open work
 */
export function routesFor({ workOrders, isOpen, schoolOf }) {
  const open = workOrders.filter(isOpen);
  const routes = [];

  for (const trade of TRADES) {
    const mine = open.filter((w) => w.trade === trade.id);
    // A TRADE WITH NOTHING OPEN DRAWS NO ROUTE AND PRINTS NO ZERO. A row of empty rounds
    // teaches the reader to stop reading the panel.
    if (mine.length === 0) continue;

    /** @type {Map<string, object>} one stop per school, however many jobs it holds */
    const stops = new Map();
    for (const wo of mine) {
      const stop = stops.get(wo.campusId) ?? {
        campusId: wo.campusId,
        school: schoolOf(wo.campusId),
        jobs: [],
      };
      stop.jobs.push(wo);
      stops.set(wo.campusId, stop);
    }

    routes.push({
      trade: trade.id,
      label: trade.label,
      stops: inStraightLineOrder([...stops.values()]),
      jobs: mine.length,
      parts: manifestOf(mine),
    });
  }

  return routes;
}

/**
 * Orders stops by straight-line distance, starting from the one with the most urgent work.
 *
 * Nearest-neighbour from that start. Not optimal, and it does not claim to be: what it
 * guarantees is that consecutive stops are near each other, which is the whole of what a
 * straight-line order can honestly offer.
 *
 * @param {Array<object>} stops the stops
 * @returns {Array<object>} the stops, ordered
 */
function inStraightLineOrder(stops) {
  if (stops.length <= 2) return stops;
  const remaining = [...stops];
  // The first stop is the one whose earliest job is due first, so the round begins where the
  // morning is most pressing rather than at whichever school sorts first.
  remaining.sort((a, b) => earliest(a) - earliest(b) || a.campusId.localeCompare(b.campusId));
  const ordered = [remaining.shift()];
  while (remaining.length > 0) {
    const from = ordered[ordered.length - 1];
    let best = 0;
    let bestDistance = Infinity;
    remaining.forEach((stop, i) => {
      const d = separation(from.school, stop.school);
      // Ties broken by identifier, so the same board produces the same round every time.
      if (d < bestDistance
        || (d === bestDistance && stop.campusId < remaining[best].campusId)) {
        bestDistance = d;
        best = i;
      }
    });
    ordered.push(remaining.splice(best, 1)[0]);
  }
  return ordered;
}

/**
 * When a stop's earliest job falls due.
 * @param {object} stop the stop
 * @returns {number} the instant
 */
function earliest(stop) {
  return Math.min(...stop.jobs.map((w) => w.dueAt));
}

/**
 * How far apart two schools are, in degrees, corrected for latitude.
 *
 * **A COMPARISON, NOT A DISTANCE.** Nothing here is shown as kilometres, because a figure in
 * kilometres beside a stop invites the reading that it is a drive, and a straight line
 * between two Singapore postcodes is not one. It orders; it does not measure.
 *
 * @param {object} a one school
 * @param {object} b another
 * @returns {number} their separation
 */
function separation(a, b) {
  if (!a || !b) return Infinity;
  // Longitude degrees are shorter than latitude degrees at this latitude by about a per
  // cent. Correcting it costs nothing and stops the ordering stretching east-west.
  const kx = Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot((a.lng - b.lng) * kx, a.lat - b.lat);
}

/**
 * The parts a set of jobs needs, summed by part.
 * @param {ReadonlyArray<object>} jobs the jobs
 * @returns {Array<{part: string, quantity: number}>} the manifest
 */
export function manifestOf(jobs) {
  const summed = new Map();
  for (const job of jobs) {
    for (const part of job.parts ?? []) {
      const name = typeof part === 'string' ? part : part.part ?? part.label;
      const quantity = typeof part === 'string' ? 1 : (part.quantity ?? 1);
      if (!name) continue;
      summed.set(name, (summed.get(name) ?? 0) + quantity);
    }
  }
  return [...summed.entries()]
    .map(([part, quantity]) => ({ part, quantity }))
    .sort((a, b) => b.quantity - a.quantity || a.part.localeCompare(b.part));
}
