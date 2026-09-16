/**
 * dispatchPlan.js — this morning, as a supervisor would lay it out.
 *
 * **A PURE FUNCTION OF OPEN JOBS, THE RANKED CAMPUSES AND THE DEMO INSTANT.** It holds no
 * state, reads no clock and imports nothing from `src/ui/`. That is what lets the whole
 * plan — the grouping, the ordering, the distances and the manifest — be checked as
 * arithmetic rather than by looking at a picture of it.
 *
 * **THE ORDER IS STRAIGHT-LINE, AND EVERY SCREEN THAT DRAWS IT SAYS SO.** There is no road
 * network in this build, no traffic and no drive times, and there is no backend to ask. A
 * nearest-neighbour order by straight-line distance is a real heuristic a dispatcher would
 * recognise; presenting it as an optimised drive would be the first claim in this prototype
 * that a contractor who dispatches vans in Singapore every day could disprove in the room.
 *
 * **THE FIRST STOP COMES FROM THE PORTFOLIO'S OWN RANKING.** Not from a second idea about
 * what urgent means — DoD 6 requires the portfolio's order to match a physical walk-through,
 * and a route that started somewhere else would be a second answer to the same question,
 * visible on stage by flipping between two screens.
 *
 * @module state/dispatchPlan
 */

import { metresBetween } from '../data/geo.js';
import { isOpen } from './workOrders.js';
import { TRADES, tradeLabel } from '../data/dispatch.js';

/**
 * Sums the parts of several jobs into one loading list.
 *
 * **BY PART NUMBER, NOT BY JOB.** Three campuses needing the same tube is one line on the
 * van's list. A manifest that repeated the part once per job would be a report about the
 * jobs rather than an instruction about the van.
 *
 * @param {ReadonlyArray<object>} jobs the jobs
 * @returns {Array<{sku: string, label: string, quantity: number}>} the manifest
 */
export function manifestFor(jobs) {
  /** @type {Map<string, {sku: string, label: string, quantity: number}>} */
  const bySku = new Map();
  for (const job of jobs) {
    for (const part of job.parts ?? []) {
      const line = bySku.get(part.sku);
      if (line) line.quantity += part.quantity;
      else bySku.set(part.sku, { ...part });
    }
  }
  // A stable order, so the list does not reshuffle under a reader between ticks.
  return [...bySku.values()].sort((a, b) => a.sku.localeCompare(b.sku));
}

/**
 * Orders stops by straight-line proximity, starting from a given one.
 *
 * Nearest-neighbour. It is O(n²) on a handful of stops, it is deterministic, and it can be
 * explained in one sentence to somebody who dispatches vans for a living — which matters
 * more here than optimality, because this screen has to survive being questioned.
 *
 * @param {ReadonlyArray<object>} stops stops carrying a `campus` with lat and lng
 * @param {number} startIndex which stop to leave from
 * @returns {Array<object>} the stops in visiting order, each with `legMetres`
 */
export function orderStops(stops, startIndex = 0) {
  if (stops.length === 0) return [];
  const remaining = [...stops];
  const [first] = remaining.splice(Math.min(startIndex, remaining.length - 1), 1);
  const ordered = [{ ...first, legMetres: 0 }];

  let current = first;
  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestMetres = Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const metres = metresBetween(current.campus, remaining[i].campus);
      if (metres < bestMetres) {
        bestMetres = metres;
        bestIndex = i;
      }
    }
    const [next] = remaining.splice(bestIndex, 1);
    ordered.push({ ...next, legMetres: bestMetres });
    current = next;
  }
  return ordered;
}

/**
 * Builds this morning's plan.
 *
 * @param {object} options options
 * @param {ReadonlyArray<object>} options.workOrders every work order in the ledger
 * @param {ReadonlyArray<object>} options.ranked the portfolio's ranked campuses
 * @param {number} options.now the demo instant
 * @param {number} options.campusesUnderContract how many campuses the contract covers
 * @param {number} options.walkMinutes the stated minutes-per-campus assumption
 * @returns {object} the plan
 */
export function buildPlan({
  workOrders, ranked, now, campusesUnderContract, walkMinutes,
}) {
  const open = workOrders.filter(isOpen);
  const rankOf = new Map(ranked.map((r, i) => [r.campus.id, i]));
  const campusOf = new Map(ranked.map((r) => [r.campus.id, r.campus]));
  const statusOf = new Map(ranked.map((r) => [r.campus.id, r.status]));

  /** @type {Map<string, Array<object>>} trade to its stops */
  const byTrade = new Map();

  for (const trade of TRADES) {
    const mine = open.filter((w) => w.trade === trade.id);
    if (mine.length === 0) continue;

    /** @type {Map<string, object>} campus to stop */
    const stops = new Map();
    for (const job of mine) {
      const campus = campusOf.get(job.campusId);
      // A job at a campus the roster does not know is a bug elsewhere; dropping it here
      // silently would hide it, so it is left out of the route and counted.
      if (!campus) continue;
      const stop = stops.get(job.campusId) ?? {
        campus,
        status: statusOf.get(job.campusId) ?? 'NORMAL',
        rank: rankOf.get(job.campusId) ?? Number.MAX_SAFE_INTEGER,
        jobs: [],
        overdue: 0,
      };
      stop.jobs.push(job);
      if (job.dueAt < now) stop.overdue += 1;
      stops.set(job.campusId, stop);
    }

    const list = [...stops.values()];
    if (list.length === 0) continue;

    // THE SEED IS THE PORTFOLIO'S TOP-RANKED CAMPUS WITH WORK OF THIS TRADE. Same
    // ordering, two screens, checkable against each other on stage. DoD 6.
    let seedIndex = 0;
    for (let i = 1; i < list.length; i += 1) {
      if (list[i].rank < list[seedIndex].rank) seedIndex = i;
    }

    const ordered = orderStops(list, seedIndex).map((stop, i) => ({
      ...stop,
      sequence: i + 1,
    }));

    byTrade.set(trade.id, {
      trade: trade.id,
      label: tradeLabel(trade.id),
      crew: mine[0].crew,
      stops: ordered,
      jobs: mine.length,
      overdue: mine.filter((w) => w.dueAt < now).length,
      totalMetres: ordered.reduce((n, s) => n + s.legMetres, 0),
      manifest: manifestFor(mine),
    });
  }

  const routes = [...byTrade.values()];
  // THE CAMPUSES THAT ACTUALLY NEED A VISIT, counted once however many trades go there.
  // Two vans to one school is one school not searched, not two.
  const campusesVisited = new Set(
    routes.flatMap((r) => r.stops.map((s) => s.campus.id)),
  );

  return {
    routes,
    jobs: open.length,
    planned: open.filter((w) => w.planned).length,
    fromAlarms: open.filter((w) => w.raisedFrom !== null).length,
    overdue: open.filter((w) => w.dueAt < now).length,
    stops: campusesVisited.size,

    /**
     * The argument, with its arithmetic exposed.
     *
     * **NO MONEY.** Stops and minutes only. We are not the ones who would price their
     * crews, and a wrong rate on screen is worse than no rate at all.
     *
     * `walkMinutes` is an assumption carried from `src/data/dispatch.js`, and every screen
     * that shows this states it as an assumption beside the number — the project's first
     * rule applied to the one figure here that is an argument rather than a measurement.
     */
    saving: {
      campusesUnderContract,
      stops: campusesVisited.size,
      searchesAvoided: Math.max(0, campusesUnderContract - campusesVisited.size),
      walkMinutes,
      walkHours: (campusesUnderContract * walkMinutes) / 60,
      visitHours: (campusesVisited.size * walkMinutes) / 60,
    },
  };
}
