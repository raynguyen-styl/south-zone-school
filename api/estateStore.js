/**
 * estateStore.js — the estate as the store holds it: the roster, each school's plan, its rooms
 * and its devices.
 *
 * **THE STORE IS THE ESTATE, FOR BOTH DATA SOURCES** (broker-fed-both-modes). The API builds every
 * school from its stored plan and its stored devices at start; onboarding and every device change
 * write here before they are announced, so what a presenter onboards or fits survives a reload
 * and a restart.
 *
 * **INSERT ONLY.** A change is a new row with a higher `version`; a removal is a row with
 * `deleted = 1`. Reads use FINAL. So `szs_api` keeps its SELECT, INSERT grant and nothing is ever
 * rewritten in place — the same rule the history tables follow.
 *
 * **A DEVICE IS STORED AS WHAT THE ROOM PANEL SENDS** — room, type, label and the settings its
 * type declares — and rebuilt through the same checks as a device added by hand. So a stored
 * device cannot be something the panel would have refused, and a change to a type's settings
 * cannot leave a stored device the platform no longer understands.
 *
 * The row builders are pure and tested; `createEstateStore` is the thin IO around them.
 *
 * @module api/estateStore
 */

import { DEVICE_SETTINGS } from '../src/data/registry.js';

/**
 * A timestamp the store's DateTime64 columns take, from epoch milliseconds.
 * @param {number} ms the instant
 * @returns {string} `YYYY-MM-DD hh:mm:ss.SSS`, UTC
 */
function at(ms) {
  return new Date(ms).toISOString().replace('T', ' ').replace('Z', '');
}

/**
 * The roster's rows.
 * @param {ReadonlyArray<object>} campuses the roster
 * @param {number} version the version stamp
 * @returns {Array<object>} rows for `schools`
 */
export function rosterRows(campuses, version) {
  return campuses.map((c) => ({
    school_id: c.id,
    name: c.name,
    cluster: c.cluster,
    level: c.level,
    address: c.address,
    postal_code: String(c.postalCode ?? c.postal ?? ''),
    lat: c.lat,
    lng: c.lng,
    version,
    deleted: 0,
  }));
}

/**
 * A school's plan row.
 * @param {string} campusId the school
 * @param {Readonly<object>} pkg its package, as installed
 * @param {'build'|'upload'} origin where it came from
 * @param {number} version the version stamp
 * @returns {object} the row for `school_plans`
 */
export function planRow(campusId, pkg, origin, version) {
  return {
    school_id: campusId, plan_id: pkg.id, origin, package: JSON.stringify(pkg), version, deleted: 0,
  };
}

/**
 * A school's room rows, from its installed registry.
 * @param {Readonly<object>} registry the registry
 * @param {number} version the version stamp
 * @returns {Array<object>} rows for `rooms`
 */
export function roomRows(registry, version) {
  return registry.rooms.map((r) => ({
    school_id: registry.campusId,
    room_id: r.id,
    block_id: r.blockId,
    level: r.level,
    kind: r.kind,
    label: r.label,
    area_m2: r.area,
    capacity: Number.isFinite(r.capacity) ? r.capacity : null,
    version,
    deleted: 0,
  }));
}

/**
 * The settings a device's type declares, read from the device (and its room, for a room-scoped
 * setting), as the room panel would send them.
 * @param {object} device the device
 * @param {Readonly<object>} registry its school
 * @returns {Record<string, number>} the settings
 */
export function settingsOf(device, registry) {
  const room = registry.rooms.find((r) => r.id === device.roomId);
  const out = {};
  for (const s of DEVICE_SETTINGS[device.type] ?? []) {
    const value = s.scope === 'room' ? room?.[s.key] : device[s.key];
    if (Number.isInteger(value)) out[s.key] = value;
  }
  return out;
}

/**
 * One device's row.
 * @param {object} device the device
 * @param {Readonly<object>} registry its school
 * @param {number} position its place in the school's device order
 * @param {number} version the version stamp
 * @param {boolean} [deleted] a removal
 * @returns {object} the row for `devices`
 */
export function deviceRow(device, registry, position, version, deleted = false) {
  return {
    school_id: registry.campusId,
    device_id: device.id,
    room_id: device.roomId,
    block_id: device.blockId,
    sensor_type: device.type,
    label: device.label ?? '',
    settings: JSON.stringify(settingsOf(device, registry)),
    position,
    version,
    deleted: deleted ? 1 : 0,
  };
}

/**
 * Stored device rows as the records `platform.install` fits, per school, in stored order.
 * @param {Array<object>} rows rows from `devices FINAL`, removals already excluded
 * @returns {Map<string, Array<{roomId: string, type: string, label: string|null, settings: object}>>} by school
 */
export function deviceRecordsBySchool(rows) {
  const by = new Map();
  const sorted = [...rows].sort((a, b) => Number(a.position) - Number(b.position)
    || String(a.device_id).localeCompare(String(b.device_id)));
  for (const r of sorted) {
    let settings = {};
    try {
      settings = JSON.parse(r.settings || '{}');
    } catch {
      settings = {};
    }
    if (!by.has(r.school_id)) by.set(r.school_id, []);
    by.get(r.school_id).push({
      roomId: r.room_id, type: r.sensor_type, label: r.label || null, settings,
    });
  }
  return by;
}

/**
 * The store's side: seed, load, write.
 * @param {{query: (sql: string) => Promise<Array<object>>, insert: (table: string, rows: Array<object>) => Promise<void>}} store the ClickHouse client
 * @returns {object} the estate store
 */
export function createEstateStore(store) {
  return {
    /** @returns {Promise<boolean>} whether any school's plan is stored */
    async hasPlans() {
      const rows = await store.query('SELECT count() AS n FROM school_plans FINAL WHERE deleted = 0');
      return Number(rows[0]?.n ?? 0) > 0;
    },

    /** @returns {Promise<Array<{campusId: string, origin: string, pkg: object}>>} every stored plan */
    async loadPlans() {
      const rows = await store.query(
        'SELECT school_id, origin, package FROM school_plans FINAL WHERE deleted = 0 ORDER BY school_id',
      );
      return rows.map((r) => ({ campusId: r.school_id, origin: r.origin, pkg: JSON.parse(r.package) }));
    },

    /** @returns {Promise<Map<string, Array<object>>>} every stored device, by school, in order */
    async loadDevices() {
      const rows = await store.query(
        'SELECT school_id, device_id, room_id, sensor_type, label, settings, position '
        + 'FROM devices FINAL WHERE deleted = 0',
      );
      return deviceRecordsBySchool(rows);
    },

    /**
     * Writes a school as installed: its plan, its rooms and its devices.
     * @param {Readonly<object>} registry the installed registry
     * @param {Readonly<object>} pkg its package
     * @param {'build'|'upload'} origin where it came from
     * @param {number} version the version stamp
     * @returns {Promise<void>} once written
     */
    async writeSchool(registry, pkg, origin, version) {
      await store.insert('school_plans', [planRow(registry.campusId, pkg, origin, version)]);
      await store.insert('rooms', roomRows(registry, version));
      if (registry.devices.length > 0) {
        await store.insert('devices', registry.devices.map((d, i) => deviceRow(d, registry, i, version)));
      }
    },

    /**
     * Writes one device's new version, or its removal.
     * @param {object} device the device
     * @param {Readonly<object>} registry its school, after the change (or before, for a removal)
     * @param {number} version the version stamp
     * @param {boolean} [deleted] a removal
     * @returns {Promise<void>} once written
     */
    async writeDevice(device, registry, version, deleted = false) {
      const index = registry.devices.findIndex((d) => d.id === device.id);
      await store.insert('devices', [
        deviceRow(device, registry, index >= 0 ? index : registry.devices.length, version, deleted),
      ]);
    },

    /**
     * Writes a room after a device change: every device in it and the room's own row, in two
     * inserts rather than one per device. A room-scoped setting (a room's capacity) changes the
     * room and every device in it, and the change is applied only once these are written
     * (`store-required`), so each round trip here is time the reader waits.
     * @param {Readonly<object>} registry the school, after the change
     * @param {string} roomId the room
     * @param {number} version the version stamp
     * @returns {Promise<void>} once written
     */
    async writeRoom(registry, roomId, version) {
      const rows = [];
      registry.devices.forEach((d, i) => {
        if (d.roomId === roomId) rows.push(deviceRow(d, registry, i, version, false));
      });
      if (rows.length > 0) await store.insert('devices', rows);
      const room = roomRows(registry, version).filter((r) => r.room_id === roomId);
      if (room.length > 0) await store.insert('rooms', room);
    },

    /**
     * Writes the roster.
     * @param {ReadonlyArray<object>} campuses the roster
     * @param {number} version the version stamp
     * @returns {Promise<void>} once written
     */
    async writeRoster(campuses, version) {
      await store.insert('schools', rosterRows(campuses, version));
    },

    /**
     * Records an onboarding, as the installs log has since before this change.
     * @param {string} campusId the school
     * @param {string} planId its plan
     * @param {string} actor who
     * @param {number} whenMs when
     * @returns {Promise<void>} once written
     */
    async logInstall(campusId, planId, actor, whenMs) {
      await store.insert('installs', [{
        at: at(whenMs), school_id: campusId, plan_id: planId, actor,
      }]);
    },
  };
}
