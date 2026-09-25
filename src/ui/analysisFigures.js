/**
 * analysisFigures.js — the arithmetic behind the Analysis tab, once, with no drawing in it.
 *
 * **EVERY FIGURE IS COMPUTED FROM WHAT THE STORE HOLDS, FOR THE SCHOOLS IN SCOPE.** Nothing
 * here is typed, assumed beyond the stated constants in the data layer, or extrapolated past
 * the reports that have arrived. The view decides how to lay the figures out — comparing
 * schools when every school is in scope, naming circuits when one is — and never computes a
 * figure of its own.
 *
 * **WASTE IS DRAW IN A ROOM THE TIMETABLE SAYS IS EMPTY**, not draw above some figure. The
 * brief's energy argument is the disagreement between a lit circuit and an empty room, and
 * calling ordinary daytime draw "waste" would be arithmetic a facilities manager catches at
 * once.
 *
 * **A ROOM USED DIFFERENTLY FROM ITS BOOKING IS AN OBSERVATION.** It is classified with the
 * timetable's own four states and nothing here attaches a severity to it.
 *
 * No clock: the instant is an argument, from the module that owns the clock.
 *
 * @module ui/analysisFigures
 */

import { NOMINAL_LOAD, SAVING_HOURS, bookingStateOf, roomInUse } from '../data/timetable.js';
import { STATUS } from '../platform/rollup.js';
import { isOpen, isOverdue } from '../platform/ledgers/workOrders.js';

/** The booking states that count as a room used differently from its timetable. */
const OFF_TIMETABLE = Object.freeze(['unbooked-occupied', 'booked-empty']);

/**
 * A place's label and block, from the school's registry.
 * @param {object} store the store
 * @param {object} d a held device
 * @returns {{label: string, blockLabel: string, room: object|null, device: object|null}} the place
 */
function placeOf(store, d) {
  const registry = store.registryOf(d.campusId);
  const room = registry?.rooms.find((r) => r.id === d.roomId) ?? null;
  const block = registry?.blocks.find((b) => b.id === d.blockId) ?? null;
  const device = registry?.devices.find((x) => x.topic === d.topic) ?? null;
  return {
    label: room?.label ?? d.roomId,
    blockLabel: block?.label ?? d.blockId ?? '',
    room,
    device,
  };
}

/**
 * Everything the Analysis tab shows, for the schools in scope.
 *
 * @param {object} spec what to read
 * @param {object} spec.store the store
 * @param {string[]} spec.schools the schools in scope
 * @param {Date} spec.at the demonstration instant
 * @returns {object} the figures
 */
export function analysisFigures({ store, schools, at }) {
  const scoped = new Set(schools);
  const held = [...store.devices().values()].filter((d) => scoped.has(d.campusId));
  const stamps = held.map((d) => d.at).filter(Boolean);

  const circuits = held
    .filter((d) => d.type === 'circuit-energy' && d.values)
    .map((d) => {
      const place = placeOf(store, d);
      const watts = Number(d.values.watts ?? 0);
      const inUse = roomInUse(d.topic, at);
      return {
        campusId: d.campusId,
        blockId: d.blockId,
        roomId: d.roomId,
        label: place.label,
        blockLabel: place.blockLabel,
        watts,
        rated: place.device?.ratedW ?? null,
        inUse,
        avoidableW: inUse ? 0 : watts,
      };
    });

  const rooms = held
    .filter((d) => d.type === 'people-count' && d.values)
    .map((d) => {
      const counted = Number(d.values.headcount);
      // A ROOM WITHOUT A LIVE COUNT IS OUTSIDE THE COMPARISON, NOT EMPTY.
      const state = bookingStateOf(d.topic, at, counted);
      if (!state) return null;
      const place = placeOf(store, d);
      const expected = place.room?.capacity ? Math.round(place.room.capacity * NOMINAL_LOAD) : null;
      const booked = state.id.startsWith('booked');
      return {
        campusId: d.campusId,
        blockId: d.blockId,
        roomId: d.roomId,
        label: place.label,
        counted,
        expected,
        booked,
        state: state.id,
        stateLabel: state.label,
        off: OFF_TIMETABLE.includes(state.id),
        gap: Math.abs(counted - (booked ? (expected ?? 0) : 0)),
      };
    })
    .filter(Boolean);

  const supplies = held
    .filter((d) => (d.type === 'consumable-level' || d.type === 'bin-level') && d.values)
    .map((d) => {
      const place = placeOf(store, d);
      const status = store.statusOf(d.topic, d.type);
      return {
        campusId: d.campusId,
        blockId: d.blockId,
        roomId: d.roomId,
        label: place.label,
        type: d.type,
        level: Number(d.values.level_pct ?? 0),
        status,
        due: status === STATUS.WARNING || status === STATUS.CRITICAL,
      };
    });

  const now = at.getTime();
  const jobs = store.workOrders();
  const perSchool = schools.map((campusId) => {
    const registry = store.registryOf(campusId);
    const status = {
      [STATUS.CRITICAL]: 0,
      [STATUS.STALE]: 0,
      [STATUS.WARNING]: 0,
      [STATUS.NORMAL]: 0,
      [STATUS.NO_DATA]: 0,
    };
    for (const device of registry?.devices ?? []) {
      const s = store.statusOf(device.topic, device.type);
      if (s in status) status[s] += 1;
    }
    const mine = (list) => list.filter((x) => x.campusId === campusId);
    const myCircuits = mine(circuits);
    const myRooms = mine(rooms);
    const mySupplies = mine(supplies);
    const myJobs = jobs.filter((w) => w.campusId === campusId);
    return {
      campusId,
      devices: registry?.devices.length ?? 0,
      status,
      drawW: sum(myCircuits, 'watts'),
      avoidableW: sum(myCircuits, 'avoidableW'),
      busier: myRooms.filter((r) => r.state === 'unbooked-occupied').length,
      emptier: myRooms.filter((r) => r.state === 'booked-empty').length,
      countedRooms: myRooms.length,
      refills: mySupplies.filter((x) => x.due && x.type === 'consumable-level').length,
      bins: mySupplies.filter((x) => x.due && x.type === 'bin-level').length,
      workOpen: myJobs.filter(isOpen).length,
      workOverdue: myJobs.filter((w) => isOverdue(w, now)).length,
    };
  });

  const drawW = sum(circuits, 'watts');
  const avoidableW = sum(circuits, 'avoidableW');
  return {
    window: {
      from: stamps.length ? Math.min(...stamps) : null,
      to: stamps.length ? Math.max(...stamps) : null,
      reports: store.stream().tick,
      devices: held.length,
    },
    circuits,
    rooms,
    supplies,
    schools: perSchool,
    totals: {
      drawW,
      avoidableW,
      kWh: (avoidableW / 1000) * SAVING_HOURS,
      hours: SAVING_HOURS,
      // NULL, NOT ZERO, WHEN NOTHING IS DRAWING. A share of nothing is not a share.
      share: drawW > 0 ? avoidableW / drawW : null,
      roomsOff: rooms.filter((r) => r.off).length,
      busier: rooms.filter((r) => r.state === 'unbooked-occupied').length,
      emptier: rooms.filter((r) => r.state === 'booked-empty').length,
      countedRooms: rooms.length,
      refills: supplies.filter((x) => x.due && x.type === 'consumable-level').length,
      bins: supplies.filter((x) => x.due && x.type === 'bin-level').length,
    },
  };
}

/**
 * The sum of one field over a list.
 * @param {Array<object>} list the list
 * @param {string} key the field
 * @returns {number} the sum
 */
function sum(list, key) {
  return list.reduce((n, x) => n + (Number(x[key]) || 0), 0);
}
