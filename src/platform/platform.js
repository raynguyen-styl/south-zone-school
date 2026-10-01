/**
 * platform.js — the whole product, minus the screen.
 *
 * **THIS MODULE IS THE ANSWER TO "IS LIVE REALLY THE SAME SYSTEM".** It is hosted twice:
 * by the browser in demonstration mode, and by the API container in live mode. Not two
 * implementations agreeing by convention — the same file, imported by both. The reading
 * generator, the rule engine, the staleness sweeper, the two ledgers, the assignment rules
 * and the roll-up all live here, so the only thing the mode changes is who is running them
 * and where the readings come from.
 *
 * **IT IMPORTS NO VIEW, TOUCHES NO DOCUMENT AND READS NO CLOCK.** Time arrives as an
 * argument on `tick`. `qa/platform-purity.mjs` fails the build the moment any of that stops
 * being true, because the day it stops being true is the day Live quietly becomes a second
 * implementation that agrees with this one only until it does not.
 *
 * **IT DOES NOT PUBLISH.** It returns what happened; the transport wraps it in envelopes
 * and puts it on the bus. That is what keeps the envelope contract in one place and lets
 * this module be tested without one.
 *
 * @module platform/platform
 */

import { campusById } from '../data/roster.js';
import { sensorTypeById } from '../data/taxonomy.js';
import { CARETAKERS, caretakerById } from '../data/caretakers.js';
import { visitsFor, movedTo } from '../data/schedule.js';
import { PLANNER_ACTOR } from '../data/plannedWork.js';
import { buildRegistry } from './registry.js';
import { addDevice, editDevice, removeDevice } from './devices.js';
import { readingFor, stateOf, WINDOW } from './telemetry.js';
import { conditionKind, conditionsFrom, sustainFor } from './rules.js';
import { isStale, staleCondition } from './staleness.js';
import { streamFor } from './random.js';
import { createAlarms } from './ledgers/alarms.js';
import { createWorkOrders, isOpen, isOverdue } from './ledgers/workOrders.js';
import { candidatesFor, loadOf, mayAssign } from './ledgers/assignment.js';
import { deviceStatus, rollUpSchool, STATUS } from './rollup.js';

/** How far either side of now the maintenance calendar is generated. */
const CALENDAR_DAYS_BACK = 45;
const CALENDAR_DAYS_FORWARD = 210;
const DAY_MS = 86_400_000;

/**
 * Creates the platform.
 *
 * @param {object} options options
 * @param {number} options.seed the run seed
 * @param {number} options.intervalMs the reporting interval, for the sustain rule
 * @param {number} options.startMs where the calendar is generated around
 * @returns {object} the platform
 */
export function createPlatform({ seed, intervalMs, startMs }) {
  /** @type {Map<string, object>} Every school online, by identifier. */
  const registries = new Map();
  /** @type {Map<string, object>} Every device's held state, keyed by TOPIC. */
  const byTopic = new Map();
  /** @type {Map<string, object>} One reading stream per school. */
  const streams = new Map();
  /** @type {Map<string, Array<object>>} The generated maintenance year, per school. */
  const visits = new Map();
  /** @type {Map<string, object>} Visits a person has moved. */
  const movedVisits = new Map();
  /** @type {Map<string, object>} What the control board has armed, by topic. */
  const deviations = new Map();
  /** @type {Array<object>} Injections this session, for the coverage meter. */
  const injections = [];

  const alarms = createAlarms();
  const workOrders = createWorkOrders();

  let ticks = 0;
  let lastAt = startMs;

  /**
   * Brings a school online.
   *
   * **THE SAME FUNCTION FOR THE FIRST SCHOOL AND THE THIRD.** There is deliberately no
   * onboarding-specific path, so a demonstration of onboarding is a demonstration of the
   * ordinary case. Nothing is ticked here and no reading is invented: the new school's
   * devices have not reported yet, so they hold no value at all — which is the same shape
   * criterion 3 requires of a device that has gone quiet, arrived at from the other side.
   *
   * @param {string} campusId the school, already in the roster
   * @param {Readonly<object>} pkg its package
   * @param {object} [options] how
   * @param {boolean} [options.fitted] derive devices from the rooms (a boot install), or
   *   create the rooms alone (a school onboarded from a floor plan file)
   * @param {ReadonlyArray<object>} [options.devices] the devices AS THE STORE HOLDS THEM, in
   *   their stored order — `{ roomId, type, label, settings }` — fitted through the same checks
   *   as a device added from the room panel. Given, it replaces the derived fit: the store is the
   *   estate. Order matters, because a school's readings are drawn from its stream in device order.
   * @param {(record: object, sentence: string) => void} [options.onRefused] told of a stored
   *   device the checks refuse; that device is skipped rather than the school
   * @returns {Readonly<object>} its registry
   * @throws {Error} if the school is already online
   */
  function install(campusId, pkg, { fitted = true, devices = null, onRefused = () => {} } = {}) {
    if (registries.has(campusId)) {
      throw new Error(`school "${campusId}" is already online`);
    }
    let registry = buildRegistry({
      campusId, pkg, seed, fitted: devices ? false : fitted,
    });
    for (const record of devices ?? []) {
      const out = addDevice(registry, record);
      if (out.ok) registry = out.registry;
      else onRefused(record, out.sentence);
    }
    registries.set(campusId, registry);
    // Each school draws from its OWN stream, so the order schools are ticked in cannot
    // affect any school's readings — and so the third school cannot move the first's.
    streams.set(campusId, streamFor(`${campusId}:telemetry`, seed));

    reconcile(campusId, registry);

    visits.set(campusId, visitsFor({
      campusId,
      registry,
      fromMs: startMs - CALENDAR_DAYS_BACK * DAY_MS,
      toMs: startMs + CALENDAR_DAYS_FORWARD * DAY_MS,
    }));

    return registry;
  }

  /**
   * Makes the held state match a school's registry: a new device gets an entry with no
   * reading, an edited one keeps its history under its new record, and a removed one goes —
   * with anything the control board had armed on its topic.
   *
   * **KEYED BY TOPIC, NOT BY DEVICE ID.** A device id is unique within its school by design —
   * the same room number exists at dozens of schools — so a map keyed by id silently merges
   * them, and a scenario aimed at one washroom fires at every school with a washroom in the
   * same position. The topic is the only globally unique identifier in this system, which is
   * what the topic contract exists to guarantee.
   *
   * @param {string} campusId the school
   * @param {Readonly<object>} registry its registry
   * @returns {void}
   */
  function reconcile(campusId, registry) {
    const topics = new Set();
    for (const device of registry.devices) {
      topics.add(device.topic);
      const held = byTopic.get(device.topic);
      if (held) {
        held.device = device;
        continue;
      }
      // NOTHING IS INVENTED FOR A DEVICE THAT HAS NOT REPORTED. It holds no value at all until
      // its first report, which is the same shape criterion 3 requires of one gone quiet.
      byTopic.set(device.topic, {
        device,
        missedReports: 0,
        history: [],
        last: null,
        severity: null,
        state: null,
        breaches: new Map(),
        silenced: false,
        // The reporting window: set by a reading, read and cleared by the sweep. A window that
        // closes with it unset is one missed report — for either broker.
        reported: false,
        // The conditions this device's latest reading sustained, handed to the sweep.
        conditions: [],
      });
    }
    for (const [topic, held] of byTopic) {
      if (held.device.campusId !== campusId || topics.has(topic)) continue;
      byTopic.delete(topic);
      deviations.delete(topic);
    }
  }

  /**
   * One room's label, for a condition that has to name where it is.
   * @param {string} campusId the school
   * @param {string} roomId the room
   * @returns {string} the label
   */
  function roomLabel(campusId, roomId) {
    const registry = registries.get(campusId);
    const room = registry?.rooms.find((r) => r.id === roomId);
    return room ? room.label : roomId;
  }

  /**
   * Every visit for a school, with the moved ones substituted in.
   * @param {string} campusId the school
   * @returns {Array<object>} the visits
   */
  function visitsOf(campusId) {
    return (visits.get(campusId) ?? [])
      .map((v) => movedVisits.get(v.id) ?? v)
      .sort((a, b) => a.dueAt - b.dueAt);
  }

  /**
   * Raises work orders for every visit that has fallen due.
   *
   * **ONE PER VISIT, EVER.** Without the ledger's `hasRaisedVisit` guard every tick after
   * the due instant would raise another copy, and by lunchtime the board would hold forty
   * identical quarterly inspections.
   *
   * @param {number} at the instant
   * @returns {Array<object>} the work orders raised
   */
  function raiseDueVisits(at) {
    const raised = [];
    for (const campusId of registries.keys()) {
      for (const visit of visitsOf(campusId)) {
        if (visit.dueAt > at) break; // visits are in date order
        if (workOrders.hasRaisedVisit(visit.id)) continue;
        raised.push(workOrders.raise({
          campusId,
          roomId: visit.roomId,
          trade: visit.trade,
          priority: visit.priority,
          parts: visit.parts,
          raisedFrom: null,
          actor: PLANNER_ACTOR,
          at,
          summary: visit.summary,
          planned: true,
          visitId: visit.id,
        }));
      }
    }
    return raised;
  }

  /**
   * A comparable picture of every alarm's status, so the tick can report what changed.
   * @returns {Map<string, string>} alarm id to status
   */
  function alarmStatuses() {
    return new Map(alarms.all().map((a) => [a.id, a.status]));
  }

  return {
    /** @returns {number} how many reports have run */
    ticks: () => ticks,

    /** @returns {number} the instant of the last report */
    lastAt: () => lastAt,

    /** @returns {string[]} the schools online */
    installed: () => [...registries.keys()],

    /**
     * One school's registry.
     * @param {string} campusId the school
     * @returns {Readonly<object>|null} the registry
     */
    registryOf: (campusId) => registries.get(campusId) ?? null,

    /** @returns {Map<string, object>} every device's held state, by topic */
    devices: () => byTopic,

    /** @returns {object} the alarm ledger */
    alarms,

    /** @returns {object} the work-order ledger */
    workOrders,

    /** @returns {Array<object>} every injection this session */
    injections: () => [...injections],

    install,

    /**
     * One school's maintenance year.
     * @param {string} campusId the school
     * @returns {Array<object>} the visits
     */
    visits: visitsOf,

    /**
     * The status of one device, as the twin draws it.
     * @param {string} topic the device's topic
     * @returns {string} a `STATUS` value
     */
    statusOfTopic(topic) {
      const s = byTopic.get(topic);
      if (!s) return STATUS.NOT_INSTRUMENTED;
      return deviceStatus({
        stale: isStale(s.device.type, s.missedReports),
        last: s.last,
        severity: s.severity,
      });
    },

    /**
     * One school rolled up: the school, its sections, its rooms, its devices.
     *
     * Computed on demand rather than cached, because the alternative is a cache that can
     * disagree with the ledger — and a school that is red on the map and green when opened
     * is the single most trust-destroying thing this product could do.
     *
     * @param {string} campusId the school
     * @returns {object|null} the rolled-up tree
     */
    rollUp(campusId) {
      const registry = registries.get(campusId);
      if (!registry) return null;
      const byId = new Map(registry.devices.map((d) => [d.id, d]));
      return rollUpSchool({
        blocks: registry.blocks,
        rooms: registry.rooms,
        devices: registry.devices,
        statusOf: (deviceId) => {
          const device = byId.get(deviceId);
          return this.statusOfTopic(device.topic);
        },
      });
    },

    /**
     * The generator: one reading for every device that is reporting, on the contract topic.
     *
     * **THE DEMONSTRATION'S PUBLISHER, AND NOTHING ELSE.** It changes no judgement — no held
     * value, no missed report, no alarm. In the API it runs on the demonstration clock and its
     * readings go to Mosquitto; they come back through `ingest`. A silenced device, or one the
     * control board has silenced, produces nothing: absence is made by not publishing.
     *
     * The order is the registry's device order per school, drawn from each school's own stream,
     * which is what keeps a school's readings independent of every other school's.
     *
     * @param {number} at the instant, epoch milliseconds
     * @returns {Array<{topic: string, at: number, values: object, quality: string}>} the readings
     */
    produce(at) {
      const when = new Date(at);
      const out = [];
      for (const [campusId, registry] of registries) {
        const rng = streams.get(campusId);
        for (const device of registry.devices) {
          const state = byTopic.get(device.topic);
          const deviation = deviations.get(device.topic);
          if (state.silenced || deviation?.silenced) continue;
          out.push({
            topic: device.topic, at, values: readingFor(device, when, rng, deviation), quality: 'simulated',
          });
        }
      }
      return out;
    },

    /**
     * Judges one reading, from whichever broker it arrived on.
     *
     * Holds the value, the state and the sustain count, and the conditions the reading sustains;
     * the alarms follow at the next `sweep`. A reading for a topic no device publishes on is
     * refused — never guessed at.
     *
     * @param {{topic: string, at: number, values: object}} reading the reading
     * @returns {object|null} the reading as the stream and the store carry it, or null if refused
     */
    ingest({ topic, at, values }) {
      const held = byTopic.get(topic);
      if (!held || !values || typeof values !== 'object') return null;
      const { device } = held;
      const when = new Date(at);
      const campus = campusById(device.campusId);

      held.reported = true;
      held.missedReports = 0;
      held.last = values;
      held.state = stateOf(device, values);
      held.history.push(values);
      if (held.history.length > WINDOW) held.history.shift();

      const raised = conditionsFrom(device, values, when);
      held.severity = raised.reduce(
        (worstSoFar, c) => (c.severity === 'CRITICAL' ? 'CRITICAL' : worstSoFar ?? c.severity),
        null,
      );

      const sustained = [];
      const breaching = new Set();
      for (const c of raised) {
        // --- the sustain rule ------------------------------------------------------
        // A single report touching a limit is noise. The condition is raised when the
        // reading REPEATS, which is what separates a sensor twitching against a threshold
        // from a room that is actually in trouble.
        breaching.add(c.metric);
        const runs = (held.breaches.get(c.metric) ?? 0) + 1;
        held.breaches.set(c.metric, runs);
        if (runs < sustainFor(device.type, c.metric, intervalMs)) continue;
        sustained.push({
          id: `${device.topic}:${c.metric}`,
          kind: conditionKind(device.type),
          severity: c.severity,
          campusId: device.campusId,
          schoolName: campus.name,
          blockId: device.blockId,
          roomId: device.roomId,
          location: roomLabel(device.campusId, device.roomId),
          deviceId: device.id,
          topic: device.topic,
          summary: c.summary,
          metric: c.metric,
          value: c.value,
          unit: c.unit,
          threshold: c.threshold ?? null,
          basis: c.basis,
          stale: false,
          acknowledged: false,
          // NO ASSIGNEE, NO TRADE, NO PARTS, NO DUE TIME. A condition is a threshold
          // crossing; a work order is a different entity with a different lifecycle.
        });
      }
      // One clean report and the count starts again. A metric that oscillates across a limit
      // never sustains, which is the behaviour being bought.
      for (const metric of held.breaches.keys()) {
        if (!breaching.has(metric)) held.breaches.delete(metric);
      }
      held.conditions = sustained;

      return {
        topic: device.topic,
        deviceId: device.id,
        campusId: device.campusId,
        blockId: device.blockId,
        roomId: device.roomId,
        type: device.type,
        values,
        state: held.state,
        missedReports: 0,
        at,
      };
    },

    /**
     * Closes one reporting window: missed reports, staleness, the alarm ledger, planned work.
     *
     * **A MISSED REPORT IS A WINDOW THAT CLOSED WITH NOTHING IN IT**, counted here and nowhere
     * else — so it holds at any clock speed and for either broker, and a reading lost between the
     * generator and the API is a missed report, which is the truth.
     *
     * @param {number} at the instant the window closes, epoch milliseconds
     * @returns {object} what changed: silent devices, the conditions in force, alarm and
     *   work-order events
     */
    sweep(at) {
      ticks += 1;
      lastAt = at;
      const before = alarmStatuses();
      /** @type {Array<object>} */
      const silent = [];
      /** @type {Array<object>} */
      const conditions = [];

      for (const [campusId, registry] of registries) {
        const campus = campusById(campusId);
        for (const device of registry.devices) {
          const held = byTopic.get(device.topic);
          if (!held.reported) {
            held.conditions = [];
            // A DEVICE THAT HAS NEVER REPORTED HAS NOT STOPPED REPORTING. It reads *no report
            // yet* — commissioning, not a fault — and misses nothing until its first reading.
            // Without this a Live estate with no device wired yet would raise a stale alarm for
            // every one of its hundreds of devices within the hour.
            if (held.last === null) continue;
            // ---- criterion 3 --------------------------------------------------------
            // Nothing arrived, so nothing is judged: no placeholder value, no condition from
            // an old reading. The only way to get a number out of this platform is to report.
            held.missedReports += 1;
            held.conditions = [];
            silent.push({ topic: device.topic, missedReports: held.missedReports });
            continue;
          }
          conditions.push(...held.conditions);
        }
        // ---- staleness, counted in reports -------------------------------------------
        for (const device of registry.devices) {
          const held = byTopic.get(device.topic);
          if (!isStale(device.type, held.missedReports)) continue;
          conditions.push(staleCondition({
            device,
            missedReports: held.missedReports,
            location: roomLabel(campusId, device.roomId),
            schoolName: campus.name,
          }));
        }
        for (const device of registry.devices) byTopic.get(device.topic).reported = false;
      }

      alarms.sync(conditions, at);
      const planned = raiseDueVisits(at);

      // What CHANGED, so the transport can publish events rather than a full state dump every
      // report. A client that has been connected since boot should not have to re-read the
      // whole estate to learn that one alarm cleared.
      const after = alarmStatuses();
      const alarmEvents = [];
      for (const [id, status] of after) {
        if (before.get(id) === status) continue;
        alarmEvents.push({ id, status, alarm: alarms.byId(id) });
      }

      return {
        at,
        tick: ticks,
        silent,
        conditions,
        alarmEvents,
        workOrderEvents: planned.map((w) => ({ id: w.id, status: w.status, workOrder: w })),
      };
    },

    /**
     * One whole reporting interval in-process: produce, ingest every reading, sweep.
     *
     * **KEPT FOR THE GATES AND THE TESTS**, which run a simulated day without a broker. It is the
     * composition of the three steps the API runs across Mosquitto, so what a gate proves about a
     * day here is what the API does with the same readings.
     *
     * @param {number} at the instant, epoch milliseconds
     * @returns {object} what happened
     */
    tick(at) {
      const readings = [];
      for (const r of this.produce(at)) {
        const judged = this.ingest(r);
        if (judged) readings.push(judged);
      }
      return { ...this.sweep(at), readings };
    },

    /**
     * Applies one command.
     *
     * **EVERY WRITE GOES THROUGH HERE, IN BOTH MODES.** In demonstration the browser calls
     * it directly; in live the API calls it and the resulting events come back down the
     * stream. A screen therefore cannot tell which host answered, which is the whole point
     * of the seam.
     *
     * Returns a verdict rather than throwing for a refusal a person could legitimately
     * cause — a wrong assignment is a normal Tuesday, not an exception — and throws for a
     * command that could only be a caller's mistake.
     *
     * @param {object} cmd the command, as `app/bus/envelope.js` builds it
     * @returns {object} the verdict
     */
    apply(cmd) {
      const { name, args, actor, at } = cmd;

      switch (name) {
        case 'acknowledge': {
          const alarm = alarms.acknowledge(args.id, { actor, at });
          if (!alarm) {
            return { ok: false, sentence: 'That alarm has cleared and cannot be acknowledged.' };
          }
          return { ok: true, alarm, events: [{ id: alarm.id, status: alarm.status, alarm }] };
        }

        case 'raiseWorkOrder': {
          const wo = workOrders.raise({ ...args, actor, at });
          return { ok: true, workOrder: wo, events: [{ id: wo.id, status: wo.status, workOrder: wo }] };
        }

        case 'assignWorkOrder': {
          const wo = workOrders.byId(args.id);
          if (!wo) return { ok: false, sentence: `No work order "${args.id}".` };
          const campus = campusById(wo.campusId);
          const verdict = mayAssign({
            workOrder: wo,
            caretakerId: args.caretakerId,
            cluster: campus.cluster,
            at: new Date(wo.dueAt),
          });
          if (!verdict.ok) return verdict;
          workOrders.assign(args.id, {
            caretakerId: args.caretakerId, verdict, actor, at,
          });
          return { ok: true, workOrder: wo, events: [{ id: wo.id, status: wo.status, workOrder: wo }] };
        }

        case 'advanceWorkOrder': {
          const wo = workOrders.advance(args.id, args.status, {
            actor, at, note: args.note ?? '',
          });
          return { ok: true, workOrder: wo, events: [{ id: wo.id, status: wo.status, workOrder: wo }] };
        }

        case 'moveVisit': {
          const campusId = args.campusId;
          const visit = visitsOf(campusId).find((v) => v.id === args.id);
          if (!visit) return { ok: false, sentence: `No visit "${args.id}".` };
          if (workOrders.hasRaisedVisit(visit.id)) {
            return {
              ok: false,
              sentence: 'That visit has already raised a work order. Move the work order '
                + 'instead, or cancel it first.',
            };
          }
          const moved = movedTo(visit, args.toMs);
          movedVisits.set(visit.id, moved);
          return { ok: true, visit: moved };
        }

        case 'fireScenario': {
          // THE BOARD INJECTS A DEVIATION; IT DOES NOT WRITE TO THE LEDGER. The alarm that
          // follows is raised by the rule engine reading the deviated value, which is what
          // makes the demonstration a demonstration of the product rather than of a button.
          deviations.set(args.topic, { ...args.deviation, topic: args.topic });
          injections.push({
            scenarioId: args.scenarioId, topic: args.topic, actor, at,
          });
          return { ok: true, topic: args.topic };
        }

        case 'resolveScenario': {
          deviations.delete(args.topic);
          return { ok: true, topic: args.topic };
        }

        case 'silenceDevice': {
          const state = byTopic.get(args.topic);
          if (!state) return { ok: false, sentence: `No device on "${args.topic}".` };
          state.silenced = true;
          injections.push({ scenarioId: 'silence', topic: args.topic, actor, at });
          return { ok: true, topic: args.topic };
        }

        case 'resumeDevice': {
          const state = byTopic.get(args.topic);
          if (!state) return { ok: false, sentence: `No device on "${args.topic}".` };
          state.silenced = false;
          state.missedReports = 0;
          return { ok: true, topic: args.topic };
        }

        // **ONBOARDED FROM A FLOOR PLAN, SO EMPTY.** Rooms, and no device: they are fitted one
        // at a time through addDevice, and until then the school rolls up NOT_INSTRUMENTED.
        case 'onboard': {
          if (registries.has(args.campusId)) {
            return { ok: false, sentence: 'That school is already onboarded.' };
          }
          const registry = install(args.campusId, args.pkg, { fitted: false });
          return { ok: true, campusId: args.campusId, registry };
        }

        // **A SCHOOL'S DEVICES AFTER ONBOARDING.** Added, edited or removed through the same
        // door as every other write, validated here so both hosts refuse the same things. A
        // removed device's alarm is not cleared here: its condition stops being reported, and
        // the next sync clears it — only the rule engine closes an alarm. No work order moves.
        case 'addDevice':
        case 'editDevice':
        case 'removeDevice': {
          const campusId = args?.campusId;
          const registry = registries.get(campusId);
          if (!registry) {
            return {
              ok: false,
              sentence: 'That school is not onboarded, so it has no device to change. Onboard it '
                + 'first.',
            };
          }
          const change = { addDevice, editDevice, removeDevice }[name];
          const out = change(registry, args);
          if (!out.ok) return out;
          registries.set(campusId, out.registry);
          reconcile(campusId, out.registry);
          return {
            ok: true, campusId, registry: out.registry, device: out.device,
          };
        }

        default:
          throw new Error(`the platform has no handler for command "${name}"`);
      }
    },

    /**
     * Who could take a job, and who could not with the reason.
     * @param {string} workOrderId the job
     * @returns {object} the split, or a refusal
     */
    candidates(workOrderId) {
      const wo = workOrders.byId(workOrderId);
      if (!wo) return { eligible: [], ineligible: [] };
      return candidatesFor({
        workOrder: wo,
        caretakers: CARETAKERS,
        cluster: campusById(wo.campusId).cluster,
        at: new Date(wo.dueAt),
      });
    },

    /**
     * How much work each caretaker is holding.
     * @param {number} now the instant, for lateness
     * @returns {Array<object>} one row per caretaker
     */
    caretakerLoad(now) {
      const all = workOrders.all();
      return CARETAKERS.map((c) => ({
        caretaker: c,
        ...loadOf(all, c.id, now, isOpen, isOverdue),
      }));
    },

    /**
     * Everything a client needs to draw the product from cold.
     *
     * **WHAT A RECONNECTING CLIENT ASKS FOR.** A client that has missed events cannot
     * reconstruct the estate from the stream alone, so it asks for this and then resumes.
     * It carries no readings for a device that has not reported — never a zero, never a
     * last-known value with a flag beside it.
     *
     * @returns {object} the snapshot
     */
    snapshot() {
      const schools = [...registries.keys()].map((campusId) => {
        const rolled = this.rollUp(campusId);
        return {
          campusId,
          status: rolled.school.status,
          counts: rolled.school,
          planId: registries.get(campusId).planId,
        };
      });
      const devices = [...byTopic.entries()].map(([topic, s]) => ({
        topic,
        deviceId: s.device.id,
        campusId: s.device.campusId,
        roomId: s.device.roomId,
        type: s.device.type,
        values: s.last,
        state: s.state,
        missedReports: s.missedReports,
        stale: isStale(s.device.type, s.missedReports),
        staleAfterMissed: sensorTypeById(s.device.type).staleAfterMissed,
      }));
      return {
        at: lastAt,
        tick: ticks,
        schools,
        devices,
        alarms: alarms.all(),
        workOrders: workOrders.all(),
        injections: [...injections],
      };
    },

    /**
     * One caretaker, for a surface that has an identifier and needs a name.
     * @param {string} id the caretaker
     * @returns {Readonly<object>|null} the caretaker
     */
    caretaker: caretakerById,
  };
}
