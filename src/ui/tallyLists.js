/**
 * tallyLists.js — what is behind each figure in the band, and where each item is.
 *
 * **A FIGURE A PRESENTER CAN ACT ON.** *Two critical* in the band is something the room can
 * read and nobody can do anything with. Each cell opens the list of the alarms or jobs it
 * counts, and each item takes the reader to its room on the Dashboard — the shortest path
 * from the number everybody is looking at to the place it describes.
 *
 * **THE SAME PARTITION AS THE COUNT, OR THE TWO WILL DISAGREE.** A stale alarm is listed only
 * under Not reporting, a critical one only under Critical, exactly as `store.counts()` counts
 * them; an open job is under Work open, and an overdue one under Overdue as well, because
 * overdue is a subset of open in the band too. Alarms and jobs are never mixed in one list.
 *
 * No clock here: the instant arrives as an argument, from the module that owns the clock.
 *
 * @module ui/tallyLists
 */

import { campusById } from '../data/roster.js';
import { tradeLabel } from '../data/dispatch.js';
import { STATUS } from '../platform/rollup.js';
import { isOpen, isOverdue } from '../platform/ledgers/workOrders.js';
import { DEFAULT_TAB } from './tabs.js';

/**
 * The band's cells, in the order they are drawn: what each counts and what it is called.
 * Declared once, so the band and its lists cannot name a cell two ways.
 */
export const TALLY = Object.freeze([
  Object.freeze({ kind: 'alarm', label: 'Critical', count: 'alarmsCritical' }),
  Object.freeze({ kind: 'stale', label: 'Not reporting', count: 'alarmsStale' }),
  Object.freeze({ kind: 'warning', label: 'Warning', count: 'alarmsWarning' }),
  Object.freeze({ kind: 'work', label: 'Work open', count: 'workOpen' }),
  Object.freeze({ kind: 'overdue', label: 'Overdue', count: 'workOverdue' }),
]);

/**
 * Where an item is, as words and as the selection that opens it.
 * @param {object} store the store
 * @param {string} campusId the school
 * @param {string} roomId the room
 * @param {string|null} deviceId the device, if the item has one
 * @returns {{where: string, target: object}} the place
 */
function placeOf(store, campusId, roomId, deviceId) {
  const registry = store.registryOf(campusId);
  const room = registry?.rooms.find((r) => r.id === roomId) ?? null;
  const school = campusById(campusId)?.name ?? campusId;
  return {
    where: [school, room?.label ?? roomId].filter(Boolean).join(' · '),
    // The block and the level are resolved from the room, so the breadcrumb and the floor
    // picker are right the moment the room opens.
    target: {
      tab: DEFAULT_TAB,
      school: campusId,
      block: room?.blockId ?? null,
      level: room ? String(room.level) : null,
      room: room ? roomId : null,
      device: room ? deviceId : null,
      inspect: null,
      panel: null,
    },
  };
}

/**
 * Every list behind the band, keyed by cell.
 *
 * @param {object} spec what to read
 * @param {object} spec.store the store
 * @param {number} spec.now the demonstration instant, for lateness
 * @param {(patch: object) => void} spec.go changes the selection
 * @returns {Record<string, Array<{id: string, title: string, where: string, onOpen: () => void}>>} the lists
 */
export function tallyLists({ store, now, go }) {
  const lists = {
    alarm: [], stale: [], warning: [], work: [], overdue: [],
  };

  const alarms = [...store.liveAlarms()].sort((a, b) => b.raisedAt - a.raisedAt);
  for (const alarm of alarms) {
    let kind = null;
    if (alarm.stale) kind = 'stale';
    else if (alarm.severity === STATUS.CRITICAL) kind = 'alarm';
    else if (alarm.severity === STATUS.WARNING) kind = 'warning';
    if (!kind) continue;
    const { where, target } = placeOf(store, alarm.campusId, alarm.roomId, alarm.deviceId);
    lists[kind].push({
      id: alarm.id,
      title: alarm.summary || alarm.kind,
      where,
      onOpen: () => go(target),
    });
  }

  const jobs = store.workOrders().filter(isOpen).sort((a, b) => a.dueAt - b.dueAt);
  for (const job of jobs) {
    const { where, target } = placeOf(store, job.campusId, job.roomId, null);
    const item = {
      id: job.id,
      title: job.summary || `${tradeLabel(job.trade)} job`,
      where,
      onOpen: () => go(target),
    };
    lists.work.push(item);
    if (isOverdue(job, now)) lists.overdue.push(item);
  }
  return lists;
}
