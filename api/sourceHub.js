/**
 * sourceHub.js — one data source's stream and its writes to the store.
 *
 * **ONE HUB PER SOURCE, ONE PLATFORM INSTANCE PER HUB** (broker-fed-both-modes). Demo and Live are
 * judged by separate instances of the same platform module, so a simulated ammonia spike can
 * never raise an alarm on the live estate and the control board can never clear a real one. Each
 * hub streams its own events to the screens showing that source, keeps its own replay ring, and
 * writes its own rows — every one of them stamped `data_source`.
 *
 * **EVERYTHING THE SCREEN IS SHOWN IS STORED.** Readings are written in one batch per reporting
 * window; alarm and work-order events are written as they happen, from the rule engine and from
 * a person's command alike. (Before this change work orders were never written at all, and a
 * command's acknowledgement was streamed but not stored.)
 *
 * @module api/sourceHub
 */

import {
  alarmTopicFor, SYSTEM_SCHOOL_ID, systemTopicFor, workOrderTopicFor,
} from '../src/data/taxonomy.js';

/** How many events a hub remembers, for a client that reconnects with a Last-Event-ID. */
const RING = 512;

/**
 * A DateTime64 the store takes.
 * @param {number} ms epoch milliseconds
 * @returns {string} `YYYY-MM-DD hh:mm:ss.SSS`, UTC
 */
function stamp(ms) {
  return new Date(ms).toISOString().replace('T', ' ').replace('Z', '');
}

/**
 * One alarm event as a stored row.
 * @param {object} alarm the alarm
 * @param {string} status the status it moved to
 * @param {number} at the instant
 * @param {string} dataSource demo or live
 * @param {string} [actor] who, for a person's command
 * @returns {object} the row
 */
export function alarmRow(alarm, status, at, dataSource, actor) {
  return {
    at: stamp(at),
    alarm_id: alarm.id,
    status,
    school_id: alarm.campusId,
    building_id: alarm.blockId ?? '',
    room_id: alarm.roomId ?? '',
    device_id: alarm.deviceId ?? '',
    kind: alarm.kind ?? '',
    severity: alarm.severity ?? '',
    stale: alarm.stale ? 1 : 0,
    metric: alarm.metric ?? '',
    value: Number.isFinite(alarm.value) ? alarm.value : null,
    threshold: Number.isFinite(alarm.threshold) ? alarm.threshold : null,
    unit: alarm.unit ?? '',
    summary: alarm.summary ?? '',
    basis: alarm.basis ?? '',
    actor: actor ?? alarm.acknowledgedBy ?? 'rules',
    data_source: dataSource,
  };
}

/**
 * One work-order event as a stored row.
 * @param {object} wo the work order
 * @param {string} status the status it moved to
 * @param {number} at the instant
 * @param {string} dataSource demo or live
 * @param {string} [actor] who
 * @returns {object} the row
 */
export function workOrderRow(wo, status, at, dataSource, actor) {
  const assignee = wo.assignee && typeof wo.assignee === 'object' ? wo.assignee.id : wo.assignee;
  return {
    at: stamp(at),
    work_order_id: wo.id,
    status,
    school_id: wo.campusId,
    room_id: wo.roomId ?? '',
    trade: wo.trade ?? '',
    priority: wo.priority ?? '',
    assignee: assignee ?? '',
    raised_from: wo.raisedFrom ?? '',
    visit_id: wo.visitId ?? '',
    planned: wo.planned ? 1 : 0,
    due_at: stamp(Number.isFinite(wo.dueAt) ? wo.dueAt : at),
    summary: wo.summary ?? '',
    actor: actor ?? wo.raisedBy ?? 'dispatch',
    data_source: dataSource,
  };
}

/**
 * Creates one source's hub.
 *
 * @param {object} options options
 * @param {'demo'|'live'} options.name the data source
 * @param {object} options.platform its platform instance
 * @param {object|null} options.store the ClickHouse client; null only in tests, which store nothing
 * @param {(ok: boolean, reason?: string) => void} [options.storeResult] told of every write's
 *   outcome, so the API can stop when its store is lost
 * @param {string} options.producer the envelopes' `source`: generator or solace
 * @param {(what: string, detail?: string) => void} options.log the API's logger
 * @param {() => number} [options.now] the server clock, for emission stamps
 * @returns {object} the hub
 */
export function createSourceHub({
  name, platform, store, storeResult = () => {}, producer, log, now = () => Date.now(),
}) {
  const clients = new Set();
  const ring = [];
  let nextId = 1;
  // THE CURRENT PICTURE, for a screen that opens between reports. The replay ring is for a
  // screen resuming a stream; it holds a fraction of one report and nothing older. Without
  // this a screen opened in Live read "no report yet" on every device for up to a whole
  // reporting interval while the API held every one of them.
  /** @type {Map<string, object>} each topic's last reading envelope */
  const latestReading = new Map();
  /** @type {Map<string, object>} each silent topic's last silence envelope */
  const latestSilence = new Map();
  /** @type {object|null} the last window's stream envelope, which carries the tick */
  let latestStream = null;
  /** Readings judged since the last sweep, written in one batch when it closes. */
  let pendingRows = [];
  const counts = { ingested: 0, refused: 0, lastRefusal: '' };

  /**
   * Sends one event to every open stream and remembers it for a reconnection.
   * @param {string} event the event name
   * @param {object} payload the envelope
   * @returns {void}
   */
  function emit(event, payload) {
    const id = nextId;
    nextId += 1;
    const data = JSON.stringify(payload);
    ring.push({ id, event, data });
    if (ring.length > RING) ring.shift();
    for (const res of clients) {
      try {
        res.write(`id: ${id}\nevent: ${event}\ndata: ${data}\n\n`);
      } catch {
        clients.delete(res);
      }
    }
  }

  /**
   * An envelope, as the browser's bus expects it, stamped with this source.
   * @param {object} spec the envelope
   * @returns {object} the envelope
   */
  function envelopeOf(spec) {
    return {
      ...spec, source: producer, dataSource: name, emittedAtMs: now(),
    };
  }

  /**
   * Writes rows, and says so if the store refuses them. Never throws: a store that has gone away
   * does not stop the stream.
   * @param {string} table the table
   * @param {Array<object>} rows the rows
   * @returns {Promise<void>} once tried
   */
  async function write(table, rows) {
    if (!store || rows.length === 0) return;
    // ATTEMPTED EVEN WHEN THE LAST CHECK FAILED, AND COUNTED EITHER WAY (store-required): a write
    // the store refuses is a store failure like a failed check, and three in a row stop the API.
    try {
      await store.insert(table, rows);
      storeResult(true);
    } catch (err) {
      log(`${name}: the store refused ${rows.length} ${table} row(s)`, err.message);
      storeResult(false, `the store refused ${table} rows: ${err.message}`);
    }
  }

  /**
   * Streams and stores alarm and work-order events.
   * @param {Array<object>} events `{ alarm?, workOrder?, status }`
   * @param {number} at the instant
   * @param {string} [actor] who, for a person's command
   * @returns {Promise<void>} once written
   */
  async function ledgerEvents(events, at, actor) {
    const alarms = [];
    const orders = [];
    for (const e of events) {
      if (e.alarm) {
        emit('alarm', envelopeOf({
          kind: 'alarm',
          topic: alarmTopicFor({ schoolId: e.alarm.campusId }),
          at,
          schoolId: e.alarm.campusId,
          body: { event: e.status, alarm: e.alarm },
        }));
        alarms.push(alarmRow(e.alarm, e.status, at, name, actor));
      }
      if (e.workOrder) {
        emit('workorder', envelopeOf({
          kind: 'workorder',
          topic: workOrderTopicFor({ schoolId: e.workOrder.campusId }),
          at,
          schoolId: e.workOrder.campusId,
          body: { event: e.status, workOrder: e.workOrder },
        }));
        orders.push(workOrderRow(e.workOrder, e.status, at, name, actor));
      }
    }
    await write('alarms', alarms);
    await write('work_orders', orders);
  }

  const hub = {
    name,
    platform,
    counts,

    /**
     * One judged reading: streamed now, stored when its window closes.
     * @param {object} judged what `platform.ingest` returned
     * @param {string} quality measured or simulated, as the frame declared it
     * @returns {void}
     */
    ingested(judged, quality) {
      counts.ingested += 1;
      const envelope = envelopeOf({
        kind: 'reading',
        topic: judged.topic,
        at: judged.at,
        schoolId: judged.campusId,
        body: {
          deviceId: judged.deviceId,
          blockId: judged.blockId,
          roomId: judged.roomId,
          type: judged.type,
          values: judged.values,
          state: judged.state,
          missedReports: 0,
        },
        quality,
      });
      emit('reading', envelope);
      latestReading.set(judged.topic, envelope);
      latestSilence.delete(judged.topic);
      for (const [metric, value] of Object.entries(judged.values)) {
        if (typeof value !== 'number') continue;
        pendingRows.push({
          at: stamp(judged.at),
          school_id: judged.campusId,
          building_id: judged.blockId,
          room_id: judged.roomId,
          device_id: judged.deviceId,
          sensor_type: judged.type,
          metric,
          value,
          quality,
          source: producer,
          seeded: 0,
          topic: judged.topic,
          data_source: name,
        });
      }
    },

    /**
     * A frame refused at the edge.
     * @param {string} reason why
     * @returns {void}
     */
    refused(reason) {
      counts.refused += 1;
      counts.lastRefusal = reason;
    },

    /**
     * A closed reporting window: silent devices, alarm and work-order events, and the batch.
     * @param {object} out what `platform.sweep` returned
     * @returns {Promise<void>} once written
     */
    async swept(out) {
      // A SILENT DEVICE IS ANNOUNCED AS SILENT AND WRITES NO ROW.
      for (const s of out.silent) {
        const envelope = envelopeOf({
          kind: 'sys',
          topic: s.topic,
          at: out.at,
          schoolId: s.topic.split('/')[2],
          body: { silenced: s.topic, missedReports: s.missedReports },
        });
        emit('sys', envelope);
        latestSilence.set(s.topic, envelope);
      }
      // THE CLOCK, FOR THE SCREEN. The demonstration's time is the server's now, so the clock
      // line reads it from here rather than keeping one of its own.
      latestStream = envelopeOf({
        kind: 'sys',
        topic: systemTopicFor('stream'),
        at: out.at,
        schoolId: SYSTEM_SCHOOL_ID,
        body: { stream: 'open', tick: out.tick },
      });
      emit('sys', latestStream);
      const rows = pendingRows;
      pendingRows = [];
      await write('readings', rows);
      await ledgerEvents([
        ...out.alarmEvents.map((e) => ({ alarm: e.alarm, status: e.status })),
        ...out.workOrderEvents.map((e) => ({ workOrder: e.workOrder, status: e.status })),
      ], out.at);
    },

    /**
     * A person's command's events, streamed and stored.
     * @param {Array<object>} events the verdict's events
     * @param {number} at the command's instant
     * @param {string} actor who
     * @returns {Promise<void>} once written
     */
    commanded(events, at, actor) {
      return ledgerEvents(events ?? [], at, actor);
    },

    /**
     * Tells every screen on this source that a school's structure changed.
     * @param {string} campusId the school
     * @param {number} at the instant
     * @returns {void}
     */
    announceStructure(campusId, at) {
      emit('sys', envelopeOf({
        kind: 'sys',
        topic: systemTopicFor('registry'),
        at,
        schoolId: SYSTEM_SCHOOL_ID,
        body: { registry: campusId },
      }));
    },

    /** @returns {Array<object>} both ledgers as envelopes, for a reconnecting screen */
    ledgerEnvelopes() {
      return [
        ...platform.alarms.all().map((a) => envelopeOf({
          kind: 'alarm',
          topic: alarmTopicFor({ schoolId: a.campusId }),
          at: a.raisedAt,
          schoolId: a.campusId,
          body: { event: a.status, alarm: a },
        })),
        ...platform.workOrders.all().map((w) => envelopeOf({
          kind: 'workorder',
          topic: workOrderTopicFor({ schoolId: w.campusId }),
          at: w.raisedAt,
          schoolId: w.campusId,
          body: { event: w.status, workOrder: w },
        })),
      ];
    },

    /**
     * What a screen opening now needs to draw the estate as the API holds it: each device's last
     * reading, each silent device's silence after it, both ledgers, and the last window's tick.
     *
     * **A REPLAYED READING CARRIES NO RELEASE STAMP.** The delivery figure on a device's detail is
     * the time from the API releasing a report to the screen holding it; for a report released
     * minutes before the screen opened, that figure would be minutes and would be read as the
     * transport's latency. Without the stamp nothing is timed until the next report.
     *
     * @returns {Array<{event: string, envelope: object}>} in the order a screen applies them
     */
    picture() {
      const known = new Set();
      for (const campusId of platform.installed()) {
        for (const d of platform.registryOf(campusId)?.devices ?? []) known.add(d.topic);
      }
      const unstamped = ({ emittedAtMs, ...envelope }) => envelope;
      const frames = [];
      // A DEVICE REMOVED SINCE IT LAST REPORTED IS NOT BROUGHT BACK by its own last reading.
      for (const held of [latestReading, latestSilence]) {
        for (const topic of held.keys()) if (!known.has(topic)) held.delete(topic);
      }
      for (const envelope of latestReading.values()) frames.push({ event: 'reading', envelope: unstamped(envelope) });
      for (const envelope of latestSilence.values()) frames.push({ event: 'sys', envelope: unstamped(envelope) });
      for (const envelope of hub.ledgerEnvelopes()) frames.push({ event: envelope.kind, envelope });
      if (latestStream) frames.push({ event: 'sys', envelope: unstamped(latestStream) });
      return frames;
    },

    /**
     * Opens a screen's event stream: the gap since the last event it saw, when this API still
     * holds that gap, and otherwise the current picture.
     *
     * Synchronous from the picture to joining the clients, so no event emitted in between can be
     * applied before an older one from the picture.
     *
     * @param {object} req the request
     * @param {object} res the response
     * @returns {void}
     */
    attach(req, res) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        // Without this a proxy buffers the stream and every event arrives at once, at the end,
        // which looks exactly like a frozen screen.
        'X-Accel-Buffering': 'no',
      });
      const resumeFrom = Number(req.headers['last-event-id'] ?? 0);
      // A RESUME IS ONLY A RESUME IF THE GAP IS STILL HERE. An id this process never issued is
      // a screen from before a restart; an id older than the ring is a screen that was away for
      // longer than the ring holds. Either way the gap cannot be replayed and the picture is sent.
      const resumable = resumeFrom > 0 && resumeFrom < nextId
        && (ring.length === 0 || ring[0].id <= resumeFrom + 1);
      if (resumable) {
        for (const e of ring) {
          if (e.id <= resumeFrom) continue;
          res.write(`id: ${e.id}\nevent: ${e.event}\ndata: ${e.data}\n\n`);
        }
      } else {
        for (const { event, envelope } of hub.picture()) {
          res.write(`event: ${event}\ndata: ${JSON.stringify(envelope)}\n\n`);
        }
        // An id with no data dispatches nothing and sets where this screen resumes from.
        if (nextId > 1) res.write(`id: ${nextId - 1}\n\n`);
      }
      clients.add(res);
      req.on('close', () => clients.delete(res));
    },

    /** Keeps every stream on this source alive. */
    heartbeat() {
      for (const res of clients) {
        try {
          res.write(': heartbeat\n\n');
        } catch {
          clients.delete(res);
        }
      }
    },
  };
  return hub;
}
