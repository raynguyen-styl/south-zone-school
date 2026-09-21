/**
 * store.js — the one thing a view reads from.
 *
 * **NO VIEW COMPUTES A STATUS.** DoD 6 requires the portfolio's urgency ranking to match
 * what a person would find walking the campus. Two places deriving that number are two
 * numbers that will eventually disagree, and the disagreement appears on screen in front
 * of the buyer. So the roll-up happens here, once, from the twins — and the portfolio
 * ranking, the campus twin's colour and the alert band's chips are all the same
 * derivation read from different angles.
 *
 * Nothing here is stored that could be derived. A campus has no `status` field to set;
 * `statusOf()` computes it from rooms, which compute it from devices.
 *
 * @module state/store
 */

import {
  allCampuses, campusById, CAMPUSES, onboardCampus,
} from '../data/roster.js';
import {
  metricsFor, orderConditions, ROOM_QUIET_W, stateSeverity, thresholdsFor,
} from '../data/thresholds.js';
import { conditionsFrom, stateOf, WINDOW as TICK_WINDOW } from '../sim/engine.js';
import { matchesRollup, ROLLUP_WILDCARD, sensorTypeById } from '../data/taxonomy.js';
import {
  deviceThing, facilityThing, rollUpFacility, rollUpRoom, roomThing, STALE, STATUS_ORDER,
} from '../data/twin.js';
import { bookingStateOf } from '../data/timetable.js';
import { cubicleStates, dispenserLevels } from '../data/washroom.js';
import { createAlarms } from './alarms.js';
import { createWorkOrders, isOpen } from './workOrders.js';
import {
  proposalFor, WALK_MINUTES_PER_CAMPUS,
} from '../data/dispatch.js';
import { buildPlan } from './dispatchPlan.js';

/**
 * The two sensor types a cleaning round is routed by.
 *
 * Declared here rather than derived from the domain, because `washroom-hygiene` also holds
 * `cubicle-occupancy` and `washroom-air`, and a cleaning supervisor's round is about
 * consumables and waste rather than about everything a washroom reports.
 *
 * @type {ReadonlySet<string>}
 */
const HOUSEKEEPING_TYPES = Object.freeze(new Set(['consumable-level', 'bin-level']));

/**
 * The metric a device's reading is judged on.
 *
 * A multi-metric type reports several values and only some of them have a limit — a
 * `temp-humidity` sensor reports both, and only the humidity has an operational
 * threshold. The row shows the metric that can actually be argued with.
 *
 * @param {object} device the registry device
 * @param {Record<string, number>} reading its latest reading
 * @returns {{metric: string, value: number, thresholds: object|null}|null} the headline
 */
function headlineOf(device, reading) {
  const metrics = metricsFor(device.type).filter((m) => reading[m] !== undefined);
  if (metrics.length === 0) return null;

  for (const metric of metrics) {
    // `expected_lux` is context for the lighting rule rather than a measurement anyone
    // reads, so it is never the headline.
    if (metric === 'expected_lux') continue;
    try {
      const t = thresholdsFor(device.type, {
        metric,
        ratedW: device.ratedW,
        capacity: device.capacity ?? 30,
      });
      return { metric, value: reading[metric], thresholds: t };
    } catch {
      // No threshold for this metric. Keep looking; fall back below.
    }
  }
  const metric = metrics.find((m) => m !== 'expected_lux') ?? metrics[0];
  return { metric, value: reading[metric], thresholds: null };
}

/**
 * The worst severity among a device's own conditions.
 *
 * **DERIVED FROM THE CONDITIONS, NOT RE-CLASSIFIED.** Running the reading back through
 * `classify` here would be a second opinion about the same number, and it would disagree
 * with the first: the condition engine holds a breach for its sustain period before
 * raising anything, so a freshly-crossed reading would be red in the device table and
 * absent from the condition list in the same panel.
 *
 * @param {ReadonlyArray<object>} conditions the device's conditions
 * @returns {'NORMAL'|'WARNING'|'CRITICAL'} the severity
 */
function worstOf(conditions) {
  return conditions
    .filter((c) => !c.stale)
    .reduce(
      (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
        ? c.severity : acc),
      'NORMAL',
    );
}

/**
 * The rolling window as plain numbers, for a sparkline.
 *
 * **NOT A STORED SERIES.** This is the engine's in-memory window and nothing more; a view
 * drawing it must not imply a database exists behind it.
 *
 * @param {Array<Record<string, number>>} history the device's window
 * @param {string|null} metric which metric
 * @returns {number[]} the values
 */
function windowOf(history, metric) {
  if (!metric) return [];
  return history
    .map((r) => r[metric])
    .filter((v) => typeof v === 'number' && Number.isFinite(v));
}

/**
 * How many reports the platform is holding for a campus.
 *
 * The longest history among its devices, which — while every device reports on every
 * tick — is also every device's history. See `readingAt` for the case where it is not.
 *
 * @param {object} registry the campus registry
 * @param {Map<string, object>} states device state by topic
 * @returns {number} the number of retained reports
 */
function retainedDepth(registry, states) {
  let depth = 0;
  for (const d of registry.devices) {
    const n = states.get(d.topic)?.history.length ?? 0;
    if (n > depth) depth = n;
  }
  return depth;
}

/**
 * A device's reading `offset` reports before the newest, or null if the platform cannot
 * say what it read then.
 *
 * **THE GUARD IS THE WHOLE FUNCTION, AND IT IS DoD 3 APPLIED TO A SCRUBBED VIEW.** A
 * device that has not reported on every retained tick holds a SHORTER array, and nothing
 * held says which reports it missed — so its entry at index n is not the same instant as
 * its neighbour's entry at index n. Returning the value anyway would put a reading from
 * some earlier moment on screen beside readings from this one, which is the failure a
 * silent sensor rendering as a flat zero is the famous case of.
 *
 * Offset 0 is the live instant and returns `state.last` unchanged, so every existing
 * caller is byte-identical.
 *
 * @param {object|undefined} state the device state
 * @param {number} offset reports before the newest; 0 is live
 * @param {number} depth the campus's retained depth
 * @returns {Record<string, number>|null} the reading, or null for "cannot say"
 */
function readingAt(state, offset, depth) {
  if (!state) return null;
  if (offset === 0) return state.last;
  if (state.history.length !== depth) return null;
  const i = state.history.length - 1 - offset;
  return i >= 0 ? state.history[i] : null;
}

/**
 * The severity a single reading carries against its own limits.
 *
 * **NOT AN ALARM, AND THE DIFFERENCE IS THE POINT.** `conditionsFrom` reports that a
 * reading is outside a limit; an alarm additionally requires the breach to have SUSTAINED
 * across reports, and that accumulation exists only at the live instant. This is what a
 * scrubbed floor plan can honestly colour by: what the readings were, against the limits,
 * at that moment.
 *
 * @param {object} device the device
 * @param {Record<string, number>|null} reading its reading at the scrubbed position
 * @param {Date} at the instant, for rules that need one
 * @returns {string} the worst severity, or 'NORMAL'
 */
function severityOfReading(device, reading, at) {
  if (!reading) return 'NORMAL';
  let worst = 'NORMAL';
  for (const c of conditionsFrom(device, reading, at)) {
    if (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(worst)) worst = c.severity;
  }
  return worst;
}

/**
 * The individual points behind a device that reports more than one.
 *
 * Two of the twelve pilot sensor types are multi-point controllers: a washroom's cubicle
 * sensor speaks for every cubicle, and its consumable gauge speaks for every dispenser.
 * Build Brief §13 asks for both at a glance, so the points have to reach a view — and
 * they reach it DERIVED IN THE DATA LAYER rather than unpacked in whichever view draws
 * them first, which is what keeps `src/data/` the one directory a reviewer has to read to
 * know what is synthetic.
 *
 * Returns an empty object for every other type, so spreading it costs nothing and no
 * caller has to know the list.
 *
 * @param {object} device the registry device
 * @param {Record<string, number>|null} reading its reading, or null if it is silent
 * @returns {object} the points, or nothing
 */
function pointsOf(device, reading) {
  if (device.type === 'cubicle-occupancy') return { cubicles: cubicleStates(device, reading) };
  if (device.type === 'consumable-level') return { dispensers: dispenserLevels(device, reading) };
  return {};
}

/**
 * Creates the application state.
 *
 * @param {object} options options
 * @param {object} options.engine the simulation engine
 * @returns {object} the store
 */
export function createStore({ engine }) {
  /** @type {Array<object>} */
  let conditions = [];
  /** @type {Map<string, object>} */
  const campusStatus = new Map();
  /**
   * The instant of each retained tick, oldest first.
   *
   * Matches the engine's own reading window, so index i here is the moment of index i in
   * a device's history — for every device that reported on every one of those ticks. The
   * ones that did not are handled by `readingAt`, which declines to place them.
   *
   * @type {number[]}
   */
  const ticks = [];

  /**
   * How many reports this store has taken since it was created.
   *
   * **`ticks` IS WINDOWED AND THIS IS NOT, WHICH IS THE ENTIRE REASON IT EXISTS.** A
   * replay position expressed as an offset from the newest report is a position that
   * moves every time a report arrives: the presenter parks the slider, the estate
   * reports, and the same offset now names a different moment. Anchoring needs a name
   * for a report that does not change when the next one lands, and neither an index into
   * `ticks` nor a retained depth can be one — both shift once the window saturates.
   *
   * It is a count, not a clock. `src/main.js` remains the only module that reads a wall
   * clock or holds a timer; this is the same integer the history arrays are already
   * indexed by, given a name that outlives the window.
   *
   * @type {number}
   */
  let reportsTaken = 0;

  // TWO LEDGERS, SIDE BY SIDE, THAT NEVER WRITE TO EACH OTHER. The store is the only
  // place both are visible, and even here nothing reads one to decide something about
  // the other. DoD 4.
  const alarms = createAlarms();
  const workOrders = createWorkOrders();

  /**
   * Rebuilds the derived view of the estate from the engine's device states.
   *
   * @returns {void}
   */
  function derive() {
    campusStatus.clear();

    for (const [campusId, registry] of engine.registries) {
      const campus = campusById(campusId);
      const states = engine.devices();

      // Device twins, carrying the missed-report count the staleness rule reads. Built
      // from the engine's state rather than from the conditions list, so a device with no
      // condition still contributes its reporting state.
      const devicesByRoom = new Map();
      for (const d of registry.devices) {
        // KEYED BY TOPIC, like the engine. A device id is unique only within its school,
        // so looking one up by id across a 48-campus estate silently returns another
        // school's device — or, as it did here, nothing at all, leaving every device
        // permanently NORMAL and never stale.
        const state = states.get(d.topic);
        const worst = conditions
          .filter((c) => c.id.startsWith(`${d.topic}:`) && !c.stale)
          .reduce(
            (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
              ? c.severity : acc),
            'NORMAL',
          );
        const thing = deviceThing({
          id: d.id,
          schoolId: campusId,
          buildingId: d.blockId,
          roomId: d.roomId,
          type: d.type,
          topic: d.topic,
          features: {
            status: worst,
            missedReports: state ? state.missedReports : 0,
            lastSeenMs: null,
          },
        });
        if (!devicesByRoom.has(d.roomId)) devicesByRoom.set(d.roomId, []);
        devicesByRoom.get(d.roomId).push(thing);
      }

      const roomThings = [];
      for (const r of registry.rooms) {
        if (!r.instrumented) continue;
        const room = roomThing({
          id: r.id,
          schoolId: campusId,
          buildingId: r.blockId,
          label: r.label,
          kind: r.kind,
          capacity: r.capacity ?? undefined,
        });
        roomThings.push(rollUpRoom(room, devicesByRoom.get(r.id) ?? []));
      }

      const facility = facilityThing({
        id: campusId,
        name: campus.name,
        cluster: campus.cluster,
        level: campus.level,
        address: campus.address,
        postal: campus.postalCode,
        lat: campus.lat,
        lng: campus.lng,
      });
      const rolled = rollUpFacility(facility, roomThings);
      // `openWorkOrders` has been declared on a facility twin since the taxonomy change
      // and nothing has ever set it. It is set HERE, beside the device counts and never
      // folded into `status`: a campus with three open jobs and no live alarm is within
      // thresholds, and saying otherwise would make the portfolio ranking disagree with
      // a physical walk-through. DoD 6.
      rolled.features.openWorkOrders = workOrders
        .forCampus(campusId).filter(isOpen).length;
      campusStatus.set(campusId, rolled);
    }
  }

  /**
   * A condition with its alarm lifecycle attached.
   *
   * **THE CONDITION IS NOT MUTATED.** The engine rebuilds its conditions every tick and
   * must stay pure; the alarm is a separate record that happens to share an id. This
   * copies, so a view can read `acknowledged` without anything having been written back
   * into the simulation.
   *
   * @param {object} c the condition
   * @returns {object} the condition plus its alarm
   */
  function withAlarm(c) {
    const alarm = alarms.byId(c.id);
    return {
      ...c,
      alarmStatus: alarm ? alarm.status : null,
      acknowledged: alarm ? alarm.status === 'ACKNOWLEDGED' : false,
      acknowledgedBy: alarm ? alarm.acknowledgedBy : null,
      acknowledgedAt: alarm ? alarm.acknowledgedAt : null,
      history: alarm ? alarm.history : [],
      // Whether a job already exists for this alarm — so the interface can say "raised"
      // rather than letting a presenter stack five identical jobs against one leak. It is
      // a QUESTION the store asks the work order ledger, not a field on the alarm.
      hasWorkOrder: workOrders.hasOpenFor(c.id),
      proposal: proposalFor(c.kind),
    };
  }

  /**
   * Every campus, ranked by what needs attention.
   *
   * A FUNCTION RATHER THAN A METHOD, so that the dispatch plan can read the SAME ordering
   * without going through `this` — a view that destructures the store would otherwise get
   * a `dispatchPlan` that throws. The route's first stop and the portfolio's top row are
   * the same derivation, which is DoD 6 held by construction rather than by discipline.
   *
   * @returns {Array<object>} campuses, most urgent first
   */
  function rankedRows() {
      const rows = allCampuses().map((campus) => {
        const twin = campusStatus.get(campus.id);
        const mine = conditions.filter((c) => c.campusId === campus.id);
        return {
          campus,
          status: twin ? twin.features.status : 'NORMAL',
          stale: twin ? (twin.features.devicesStale ?? 0) : 0,
          devices: twin ? (twin.features.devicesTotal ?? 0) : 0,
          critical: mine.filter((c) => c.severity === 'CRITICAL' && !c.stale).length,
          warning: mine.filter((c) => c.severity === 'WARNING').length,
          conditions: mine,
        };
      });

      /**
       * How urgent a campus is, before the tie-breaks.
       *
       * **A CAMPUS THE PLATFORM HAS STOPPED KNOWING ABOUT IS AT LEAST AS URGENT AS ONE
       * WITH A WARNING.** A silent device crosses no threshold, so the status roll-up
       * correctly calls the campus NORMAL — and ranking on status alone then sorted the
       * one campus nobody can see into the same band as forty quiet ones.
       *
       * That was invisible while three campuses had conditions. The moment the estate
       * grew a dozen ordinary warnings, the DoD 3 campus fell from fourth to sixteenth,
       * below twelve campuses whose worst problem is a soap dispenser — and the question
       * an evaluator would have asked is why a dead sensor ranks below a dispenser.
       * It should not, and the answer cannot be that the model was tuned to hide it.
       *
       * @param {object} row a ranked row
       * @returns {number} its rank in STATUS_ORDER terms
       */
      const urgency = (row) => Math.max(
        STATUS_ORDER.indexOf(row.status),
        row.stale > 0 ? STATUS_ORDER.indexOf('WARNING') : 0,
      );

      return rows.sort((a, b) => (
        urgency(b) - urgency(a)
        || b.critical - a.critical
        // AHEAD OF THE WARNING COUNT, DELIBERATELY. Among equally urgent campuses, the one
        // that has gone quiet is the one to walk to first: a warning is a measurement, and
        // silence is the absence of one.
        || b.stale - a.stale
        || b.warning - a.warning
        // A total order, so the list cannot reshuffle between ticks under the reader.
        || a.campus.name.localeCompare(b.campus.name)
      ));
  }

  return {
    /**
     * Advances the simulation and rederives everything below it.
     *
     * @param {Date} at the demo instant
     * @returns {void}
     */
    tick(at) {
      // THE INSTANTS ARE RECORDED HERE BECAUSE THIS IS WHERE THEY ARRIVE. A replayed
      // reading has to be judged against the moment it was taken — a lighting schedule
      // reads differently at 07:00 and at 14:00 — and the readings themselves carry no
      // timestamp. Kept in step with the engine's own history window.
      ticks.push(at.getTime());
      while (ticks.length > TICK_WINDOW) ticks.shift();
      reportsTaken += 1;
      conditions = orderConditions(engine.tick(at));
      // The alarm ledger is reconciled against what the engine is reporting NOW. This is
      // the only writer of ACTIVE and CLEARED in the whole application, and it is the
      // reason an acknowledgement survives a tick that rebuilt every condition.
      alarms.sync(conditions, at.getTime());
      // NOTHING HERE TOUCHES THE WORK ORDER LEDGER. A rule engine that raises jobs is a
      // rule engine that dispatches technicians off a threshold crossing;
      // `qa/no-conflation.mjs` runs a simulated day to prove this line stays absent.
      derive();
    },

    /**
     * Every room at a campus, with its derived status.
     *
     * INCLUDING THE UNINSTRUMENTED ONES. A phase-one deployment instruments about a fifth
     * of the rooms, and a floor plan that silently omits the rest is a plan that lies
     * about the building. The view draws them differently; it does not get to drop them.
     *
     * @param {string} campusId the campus
     * @returns {Array<object>} the rooms
     */
    rooms(campusId, offset = 0) {
      const registry = engine.registries.get(campusId);
      if (!registry) return [];
      const states = engine.devices();
      const depth = offset === 0 ? 0 : retainedDepth(registry, states);
      const at = new Date(ticks[ticks.length - 1 - offset] ?? 0);

      return registry.rooms.map((room) => {
        const devices = registry.devices.filter((d) => d.roomId === room.id);
        // AT A SCRUBBED POSITION THERE ARE NO CONDITIONS TO ATTACH. A condition is a
        // breach that has sustained across reports, and that accumulation exists only at
        // the live instant — so the scrubbed plan is coloured from the readings against
        // their limits, and the alert band keeps showing the live set and says so.
        const mine = offset === 0
          ? conditions.filter((c) => c.roomId === room.id && c.campusId === campusId)
          : [];
        const stale = devices.filter((d) => {
          const state = states.get(d.topic);
          if (!state) return false;
          if (offset > 0) return readingAt(state, offset, depth) === null;
          return state.missedReports >= sensorTypeById(d.type).staleAfterMissed;
        }).length;

        const worst = offset > 0
          ? devices.reduce((acc, d) => {
            const s = severityOfReading(d, readingAt(states.get(d.topic), offset, depth), at);
            return STATUS_ORDER.indexOf(s) > STATUS_ORDER.indexOf(acc) ? s : acc;
          }, 'NORMAL')
          : mine
            .filter((c) => !c.stale)
            .reduce(
              (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
                ? c.severity : acc),
              'NORMAL',
            );

        // THE CIRCUIT, FOR THE ENERGY OVERLAY. Null when there is no circuit sensor in
        // this room kind, and null when the one that is there has gone quiet — the plan
        // draws both as unknown, never at the bottom of the scale. A room with no sensor
        // is not a room drawing no power, and DoD 3 is the same rule wearing a different
        // hat.
        const circuit = devices.find((d) => d.type === 'circuit-energy');
        const circuitReading = circuit
          ? readingAt(states.get(circuit.topic), offset, depth)
          : null;
        const circuitStale = circuit
          ? (offset > 0
            ? circuitReading === null
            : (states.get(circuit.topic)?.missedReports ?? 0)
              >= sensorTypeById(circuit.type).staleAfterMissed)
          : false;

        return {
          room,
          instrumented: room.instrumented,
          devices: devices.length,
          watts: circuit && circuitReading && !circuitStale
            ? circuitReading.watts ?? null
            : null,
          ratedW: circuit ? circuit.ratedW : null,
          circuitStale,
          // Which of the eight domains this room can answer a question about. The campus
          // twin's filter dims by this, so "show me lighting" is a property of what is
          // INSTALLED rather than of what happens to be wrong at the moment.
          domains: [...new Set(devices.map((d) => sensorTypeById(d.type).domain))],
          status: worst,
          // A room whose every device has gone quiet is NOT within thresholds; it is a
          // room the platform has stopped knowing anything about.
          stale,
          silent: devices.length > 0 && stale === devices.length,
          conditions: mine,
        };
      });
    },

    /**
     * One room, with every device in it.
     *
     * @param {string} campusId the campus
     * @param {string} roomId the room
     * @returns {object|null} the room, or null
     */
    room(campusId, roomId, offset = 0) {
      const registry = engine.registries.get(campusId);
      if (!registry) return null;
      const room = registry.rooms.find((r) => r.id === roomId);
      if (!room) return null;
      const states = engine.devices();
      const depth = offset === 0 ? 0 : retainedDepth(registry, states);
      const at = new Date(ticks[ticks.length - 1 - offset] ?? 0);

      const devices = registry.devices
        .filter((d) => d.roomId === roomId)
        .map((d) => {
          const state = states.get(d.topic);
          const type = sensorTypeById(d.type);
          const missed = state ? state.missedReports : 0;
          const reading = readingAt(state, offset, depth);
          // At a scrubbed position "stale" means the platform cannot place this device at
          // that moment, which is the same sentence it makes about a silent one: it does
          // not know, and it will not guess.
          const stale = offset > 0 ? reading === null : missed >= type.staleAfterMissed;
          const mine = offset === 0
            ? conditions.filter((c) => c.id.startsWith(`${d.topic}:`))
            : [];

          // ---- DoD 3 --------------------------------------------------------
          // A STALE DEVICE CARRIES NO READING. Not the last value with a flag beside
          // it, not a zero, not a null that a view will render as "0". The keys are
          // absent, so there is nothing for a template to accidentally print.
          if (stale || !state || !reading) {
            return {
              device: d,
              type,
              topic: d.topic,
              reporting: false,
              missed,
              conditions: mine,
              window: [],
              // **THE POINTS SURVIVE THE SILENCE, AND EVERY ONE OF THEM SAYS SO.** A
              // multi-point controller that has gone quiet still has its cubicles and its
              // dispensers; what it has lost is any knowledge of them. Dropping them from
              // the row would let a washroom quietly disappear from the cluster, which is
              // the DoD 3 failure wearing a different hat — absence rendered as nothing
              // to see rather than as a zero.
              ...pointsOf(d, null),
            };
          }

          // A DISCRETE DEVICE REPORTS A STATE, NOT A NUMBER. "engaged" is the reading;
          // rendering it as 1 would be technically true and useless to a caretaker.
          const discrete = type.kind === 'discrete' ? stateOf(d, reading) : null;
          if (discrete) {
            return {
              device: d,
              type,
              topic: d.topic,
              reporting: true,
              missed,
              state: discrete,
              severity: offset > 0
                ? severityOfReading(d, reading, at)
                : stateSeverity(d.type, discrete),
              conditions: mine,
              window: [],
              ...pointsOf(d, reading),
            };
          }

          const headline = headlineOf(d, reading);
          return {
            device: d,
            type,
            topic: d.topic,
            reporting: true,
            missed,
            // BOOKED AGAINST OCCUPIED, ON THE ONE DEVICE THAT CAN ANSWER BOTH HALVES.
            // Null for every other sensor type, and null for a counter whose reading the
            // platform does not have — a room the platform cannot place is outside the
            // comparison, not empty.
            booking: d.type === 'people-count'
              ? bookingStateOf(d.topic, at, reading.headcount)
              : null,
            metric: headline ? headline.metric : null,
            value: headline ? headline.value : null,
            unit: headline && headline.thresholds ? headline.thresholds.unit : type.unit,
            dp: headline && headline.thresholds ? headline.thresholds.dp : type.dp,
            thresholds: headline ? headline.thresholds : null,
            // So the number that crossed the limit is the number that is coloured. A
            // panel whose condition list says CRITICAL while every reading below it is
            // rendered plain makes the reader hunt for the offending device.
            severity: offset > 0 ? severityOfReading(d, reading, at) : worstOf(mine),
            conditions: mine,
            // TRUNCATED AT THE SCRUBBED POSITION. A sparkline that runs past the moment
            // being replayed shows the presenter the future of the thing they are
            // narrating, which reads as a glitch and is one.
            window: windowOf(
              offset > 0 ? state.history.slice(0, state.history.length - offset) : state.history,
              headline ? headline.metric : null,
            ),
            ...pointsOf(d, reading),
          };
        });

      const worst = conditions
        .filter((c) => c.roomId === roomId && c.campusId === campusId && !c.stale)
        .reduce(
          (acc, c) => (STATUS_ORDER.indexOf(c.severity) > STATUS_ORDER.indexOf(acc)
            ? c.severity : acc),
          'NORMAL',
        );

      return {
        room,
        campus: campusById(campusId),
        // WHERE IT IS, IN THE BUILDING'S OWN WORDS. The floor selector and the panel can
        // disagree on purpose — a presenter may look at the floor above without losing
        // the room they were discussing — so the panel has to say which floor it is
        // describing rather than leaving the reader to decode the room's name.
        where: registry.blocks.find((b) => b.id === room.blockId)?.label ?? room.blockId,
        level: room.level,
        devices,
        // While scrubbed the room is coloured by what its readings were against their
        // limits, not by the alarm set — which belongs to the live instant and stays
        // there. The panel says which of the two it is showing.
        status: offset > 0
          ? devices.reduce(
            (acc, d) => (STATUS_ORDER.indexOf(d.severity ?? 'NORMAL') > STATUS_ORDER.indexOf(acc)
              ? (d.severity ?? 'NORMAL') : acc),
            'NORMAL',
          )
          : worst,
        stale: devices.filter((d) => !d.reporting).length,
        // THE CONDITION LIST IS ALWAYS THE LIVE ONE, AND `conditionsAreLive` is how the
        // panel knows to say so. Emptying it while scrubbed would read as "nothing was
        // wrong then", which is a claim about the past that nothing held supports.
        conditions: conditions
          .filter((c) => c.roomId === roomId && c.campusId === campusId)
          .map(withAlarm),
        conditionsAreLive: offset > 0,
        // A SEPARATE LIST, NEVER MERGED INTO THE ONE ABOVE. The room panel draws them as
        // two sections for the same reason they are two fields here.
        workOrders: workOrders.forRoom(campusId, roomId),
      };
    },

    /**
     * Where a room is.
     *
     * A condition carries a campus and a room and nothing else, which is correct — it is
     * a threshold crossing, not a navigation instruction. This turns those two facts into
     * the block and floor a plan needs, so the alert band can open the right drawing
     * without carrying layout around with every alarm.
     *
     * @param {string} campusId the campus
     * @param {string} roomId the room
     * @returns {{blockId: string, level: number}|null} where it is
     */
    locate(campusId, roomId) {
      const registry = engine.registries.get(campusId);
      const room = registry?.rooms.find((r) => r.id === roomId);
      return room ? { blockId: room.blockId, level: room.level } : null;
    },

    /**
     * The ordered conditions, each carrying its alarm lifecycle.
     * @returns {Array<object>} the conditions
     */
    /**
     * The instant of the report `offset` positions back, or null if it is not held.
     *
     * The readings carry no timestamp of their own — see `readingAt` — so the moment a
     * replayed reading belongs to comes from here, recorded when the tick arrived.
     *
     * @param {number} offset reports back; 0 is the newest
     * @returns {number|null} the instant in ms, or null
     */
    tickAt(offset) {
      const i = ticks.length - 1 - offset;
      return i >= 0 && i < ticks.length ? ticks[i] : null;
    },

    /**
     * How many reports a presenter can scrub back through at a campus.
     *
     * **THE NUMBER THE CONTROL PUTS ON SCREEN.** It is the engine's in-memory window, not
     * a database depth, and the replay control states it for exactly that reason: the
     * delivered system replays any day from ClickHouse, and this build holds what is in
     * this browser.
     *
     * @param {string} campusId the campus
     * @returns {number} retained reports, 0 when the campus is unknown
     */
    retained(campusId) {
      const registry = engine.registries.get(campusId);
      if (!registry) return 0;
      return retainedDepth(registry, engine.devices());
    },

    /**
     * The most reports `retained()` can ever return.
     *
     * **THE CEILING, WHICH IS A DIFFERENT FACT FROM THE DEPTH.** `retained()` climbs from
     * the pre-roll to this and then stops; this is known before the first report arrives.
     * The replay control needs it to reserve the width of its own widest readout, because
     * a slot sized from the current depth would gain a character the moment the count
     * crossed from nine to ten reports back — and the track is that row's flexible item,
     * so the slider would shrink by a character under a presenter's thumb.
     *
     * Exposed here rather than imported into the control, because the engine's window is
     * the store's business and no module under `ui/` has any reason to know about `sim/`.
     *
     * @returns {number} the engine's in-memory window, in reports
     */
    capacity() {
      return TICK_WINDOW;
    },

    /**
     * How many reports this store has taken, ever.
     *
     * **NOT `retained()`, AND THE DIFFERENCE IS WHAT ANCHORING RESTS ON.** `retained()`
     * saturates at the in-memory window and then stops growing; this does not stop. A
     * replay anchor is `reportsTaken() - offset` recorded once, and the offset to show is
     * `reportsTaken() - anchor` recomputed on every repaint — which is how a parked
     * position keeps naming the same report while the estate keeps reporting.
     *
     * Estate-wide rather than per-campus, because a report is a tick of the whole
     * simulation and a presenter who changes campus mid-replay has not changed when they
     * are looking.
     *
     * @returns {number} the count, 0 before the first tick
     */
    reportsTaken: () => reportsTaken,

    conditions: () => conditions.map(withAlarm),

    // ---- the alarm lifecycle ------------------------------------------------
    // NOTE WHAT IS NOT HERE. There is no `clearAlarm`. An alarm clears when the rule
    // engine stops reporting its condition and by no other route, which is why the ledger
    // exposes no such operation for this pass-through to forward. DoD 4.

    /**
     * Records that an operator has seen an alarm.
     *
     * @param {string} id the alarm
     * @param {object} options options
     * @param {string} options.actor an operational ROLE
     * @param {Date} options.at the demo instant
     * @returns {object|null} the alarm
     */
    acknowledge(id, { actor, at }) {
      return alarms.acknowledge(id, { actor, at: at.getTime() });
    },

    /** @returns {{active: number, unacknowledged: number, cleared: number}} alarm counts */
    alarmCounts: () => alarms.counts(),

    /**
     * One alarm's record, for an audit trail on screen.
     * @param {string} id the alarm
     * @returns {object|null} the alarm
     */
    alarm: (id) => alarms.byId(id),

    // ---- the work order lifecycle -------------------------------------------

    /**
     * Raises a job.
     *
     * **ONLY FROM AN OPERATOR ACTION.** Never from `tick`.
     *
     * @param {object} options options
     * @param {string} options.campusId where
     * @param {string} options.roomId where
     * @param {string|null} [options.raisedFrom] the alarm, as provenance
     * @param {string} options.trade which trade
     * @param {string} options.priority which response target
     * @param {ReadonlyArray<object>} [options.parts] the parts
     * @param {string} options.actor the ROLE raising it
     * @param {Date} options.at the demo instant
     * @param {string} [options.summary] what the job is
     * @param {boolean} [options.scripted] part of the demonstration scenario
     * @returns {object} the work order
     */
    raiseWorkOrder({ at, ...rest }) {
      const wo = workOrders.raise({ ...rest, at: at.getTime() });
      // The campus roll-up carries an open-job count, so it has to be rebuilt now rather
      // than waiting for the next tick — ten simulated minutes is a long time to stand in
      // front of a room having pressed a button that did not change a number.
      derive();
      return wo;
    },

    /**
     * Moves a job along its lifecycle. Touches no alarm, because it cannot.
     *
     * @param {string} id the job
     * @param {string} status the next status
     * @param {object} options options
     * @param {string} options.actor the ROLE
     * @param {Date} options.at the demo instant
     * @param {string} [options.note] why
     * @returns {object} the work order
     */
    advanceWorkOrder(id, status, { actor, at, note = '' }) {
      const wo = workOrders.advance(id, status, { actor, at: at.getTime(), note });
      derive();
      return wo;
    },

    /**
     * What a job may become next.
     * @param {string} id the job
     * @returns {ReadonlyArray<string>} the allowed next statuses
     */
    nextForWorkOrder: (id) => workOrders.nextFor(id),

    /**
     * Every job at a campus.
     * @param {string} campusId the campus
     * @returns {ReadonlyArray<object>} the jobs
     */
    workOrders: (campusId) => workOrders.forCampus(campusId),

    /**
     * How many jobs are open across the estate, and how many are late.
     *
     * **COUNTED SEPARATELY FROM ALARMS AND NEVER SUMMED WITH THEM.** An estate with three
     * alarms and two jobs does not have five of anything.
     *
     * @param {Date} now the demo instant
     * @returns {{open: number, overdue: number, closed: number}} the counts
     */
    workOrderCounts: (now) => workOrders.counts(now.getTime()),

    /**
     * This morning, laid out: routes by trade, stops in order, parts to load.
     *
     * Derived on every call from the ledger and the SAME ranking the portfolio draws, so
     * the first stop of a route and the top row of the portfolio cannot disagree. DoD 6.
     *
     * @param {Date} now the demo instant
     * @returns {object} the plan
     */
    dispatchPlan(now) {
      return buildPlan({
        workOrders: workOrders.all(),
        ranked: rankedRows(),
        now: now.getTime(),
        // THE CONTRACT ROSTER, DELIBERATELY, NOT THE WHOLE ESTATE. The saving is stated
        // against the campuses the contractor is obliged to walk. A campus onboarded on
        // stage is not one of those, and counting it would inflate the figure the buyer is
        // most likely to quote back.
        campusesUnderContract: CAMPUSES.length,
        walkMinutes: WALK_MINUTES_PER_CAMPUS,
      });
    },

    /**
     * Every campus, ranked by what needs attention. See `rankedRows`.
     *
     * **THE RANKING IS DERIVED, AND THIS IS DoD 6.** Worst status first, then the count
     * of critical conditions, then stale devices, then name. A campus with a silent
     * sensor outranks a quiet one even though it has crossed no threshold, because the
     * platform has stopped knowing and that is a reason to go and look.
     *
     * @returns {Array<object>} campuses, most urgent first
     */
    ranked: () => rankedRows(),

    /**
     * Every dispenser and bin under the estate, worst first — the cleaning round.
     *
     * **DEVICES, NOT CAMPUSES.** The portfolio ranks campuses because an estates manager
     * thinks in sites; a cleaning supervisor works a round, which is a flat list of things
     * to do with the address beside each. Ranking campuses here would hide a single empty
     * dispenser at an otherwise healthy school — which is exactly what the fixed round
     * misses today, and the reason this screen exists.
     *
     * A stale device carries NO level. Not the last one, not a zero. DoD 3.
     *
     * @returns {Array<object>} the rows
     */
    housekeeping() {
      /** @type {Array<object>} */
      const rows = [];
      const states = engine.devices();
      for (const [campusId, registry] of engine.registries) {
        const campus = campusById(campusId);
        for (const d of registry.devices) {
          if (!HOUSEKEEPING_TYPES.has(d.type)) continue;
          const state = states.get(d.topic);
          const type = sensorTypeById(d.type);
          const missed = state ? state.missedReports : 0;
          const stale = missed >= type.staleAfterMissed;
          const mine = conditions.filter((c) => c.id.startsWith(`${d.topic}:`) && !c.stale);
          const room = registry.rooms.find((r) => r.id === d.roomId);
          const level = stale || !state?.last ? null : state.last.level_pct;

          rows.push({
            topic: d.topic,
            campusId,
            campusName: campus.name,
            cluster: campus.cluster,
            roomId: d.roomId,
            location: room ? room.label : d.roomId,
            type: d.type,
            what: d.type === 'bin-level' ? 'Bin' : 'Dispenser',
            // A BIN AND A DISPENSER FAIL IN OPPOSITE DIRECTIONS. One is bad when it is
            // full and the other when it is empty, so the ranking cannot compare their
            // levels directly — it compares how close each is to failing its purpose.
            fullness: level === null ? null : (d.type === 'bin-level' ? level : 100 - level),
            level,
            reporting: !stale && Boolean(state?.last),
            missed,
            severity: stale ? 'STALE' : worstOf(mine),
            hasWorkOrder: workOrders.forRoom(campusId, d.roomId)
              .some((w) => isOpen(w) && w.trade === 'cleaning'),
            basis: mine[0]?.basis ?? null,
            // THE JOB RAISED FROM THIS ROW POINTS BACK AT THE READING THAT JUSTIFIED IT.
            // A stale device has no condition to point at — it has an absence — so the
            // job carries null and says why in its own summary instead.
            conditionId: mine[0]?.id ?? null,
            summary: mine[0]?.summary
              ?? (stale ? `${d.type === 'bin-level' ? 'Bin' : 'Dispenser'} not reporting`
                : null),
          });
        }
      }

      const rank = { STALE: 3, CRITICAL: 3, WARNING: 2, NORMAL: 1 };
      return rows.sort((a, b) => (
        (rank[b.severity] ?? 0) - (rank[a.severity] ?? 0)
        // A device that has gone quiet sorts with the worst of them and above a reading,
        // because a bin nobody can see is not a bin nobody needs to visit.
        || (b.reporting === a.reporting ? 0 : (a.reporting ? 1 : -1))
        || (b.fullness ?? 0) - (a.fullness ?? 0)
        || a.campusName.localeCompare(b.campusName)
        || a.topic.localeCompare(b.topic)
      ));
    },

    /**
     * What the estate is drawing, and the part of it nobody is in the room for.
     *
     * **THE FINDING IS AN INTERSECTION OF TWO DOMAINS, AND THAT IS THE POINT.** A circuit
     * drawing tells you nothing; a room being empty tells you nothing; the two together
     * name a fitting to switch off. It is the clearest argument the product has for a
     * taxonomy grouped by operational decision rather than by wiring.
     *
     * **A ROOM WITH NO PEOPLE COUNTER IS NOT EMPTY, AND A STALE COUNTER IS NOT EMPTY.**
     * Absence of a report is not a report of absence — the same sentence as DoD 3, applied
     * to a conclusion rather than to a value.
     *
     * **THE CAMPUS BOUNDARY IS KEPT, NOT DISCARDED.** This accumulation already walks one
     * campus at a time and already has the campus in hand; every earlier version threw that
     * away at the closing brace and left the screen with a single estate number. Build Brief
     * §18 closes the Definition of Done with the opposite habit — *quote the range, not the
     * average of one* — and §19's third acceptance sentence asks for one school's own
     * numbers by name. Both are answered by keeping what is already being computed.
     *
     * @returns {object} the estate's energy picture
     */
    energy() {
      // The instant the last report landed on. Read from the ticks this store has kept —
      // never from a clock, because `main.js` is the only module that reads one.
      const at = new Date(ticks[ticks.length - 1] ?? 0);
      let drawW = 0;
      let wastedW = 0;
      /** @type {Array<object>} */
      const wasted = [];
      /** @type {Array<object>} */
      const campuses = [];
      let seats = 0;
      let occupied = 0;
      let roomsCounted = 0;
      /** @type {number[]} */
      const window = [];

      const states = engine.devices();

      for (const [campusId, registry] of engine.registries) {
        const campus = campusById(campusId);
        /** @type {Map<string, {watts: number, head: number|null, counted: boolean}>} */
        const byRoom = new Map();

        for (const d of registry.devices) {
          const state = states.get(d.topic);
          const type = sensorTypeById(d.type);
          if (!state?.last || state.missedReports >= type.staleAfterMissed) continue;

          if (d.type === 'circuit-energy' || d.type === 'light-presence') {
            const watts = state.last.watts ?? 0;
            drawW += watts;
            const entry = byRoom.get(d.roomId)
              ?? { watts: 0, head: null, counted: false };
            entry.watts += watts;
            byRoom.set(d.roomId, entry);
            // The rolling window of the estate's draw, summed per report across devices.
            for (let i = 0; i < state.history.length; i += 1) {
              window[i] = (window[i] ?? 0) + (state.history[i].watts ?? 0);
            }
          }

          if (d.type === 'people-count') {
            const entry = byRoom.get(d.roomId)
              ?? { watts: 0, head: null, counted: false };
            entry.head = state.last.headcount ?? 0;
            entry.counted = true;
            entry.topic = d.topic;
            byRoom.set(d.roomId, entry);
            if (d.capacity) {
              seats += d.capacity;
              occupied += state.last.headcount ?? 0;
              roomsCounted += 1;
            }
          }
        }

        let campusDrawW = 0;
        let campusWastedW = 0;
        let campusRooms = 0;
        let campusWastedRooms = 0;

        for (const [roomId, entry] of byRoom) {
          if (entry.watts > 0) {
            campusDrawW += entry.watts;
            campusRooms += 1;
          }
          // `counted` is the whole guard: a room with no people-counting sensor, or one
          // whose counter has gone quiet, never reaches here with `counted` true.
          if (!entry.counted || entry.head !== 0) continue;
          if (entry.watts <= ROOM_QUIET_W) continue;
          const room = registry.rooms.find((r) => r.id === roomId);
          wastedW += entry.watts;
          campusWastedW += entry.watts;
          campusWastedRooms += 1;
          wasted.push({
            campusId,
            campusName: campus.name,
            roomId,
            location: room ? room.label : roomId,
            watts: entry.watts,
            // BOOKED AND EMPTY IS A DIFFERENT SENTENCE FROM MERELY EMPTY. A room drawing
            // power outside its booked periods is a switch nobody turned off; a room
            // drawing power INSIDE a booked period with nobody in it is a class that did
            // not happen, which is a conversation with the school rather than with a
            // caretaker. The wasted figure is the same either way; what to do about it is
            // not, which is why the count is carried and not inferred on the screen.
            booked: bookingStateOf(entry.topic, at, entry.head)?.id === 'booked-empty',
          });
        }

        // A campus with nothing drawing is not a campus with a zero; it is a campus with
        // nothing to say, and it is left out rather than listed at nought.
        if (campusRooms === 0) continue;
        campuses.push({
          campusId,
          campusName: campus.name,
          drawW: campusDrawW,
          rooms: campusRooms,
          // NULL, NOT ZERO. A campus where nobody left anything on is a good outcome and
          // the screen says so in words; printing `0 kW wasted` in a range of wasted
          // figures reads as a measurement when it is an absence of one.
          wastedW: campusWastedRooms === 0 ? null : campusWastedW,
          wastedRooms: campusWastedRooms === 0 ? null : campusWastedRooms,
        });
      }

      campuses.sort((a, b) => (b.wastedW ?? -1) - (a.wastedW ?? -1)
        || a.campusName.localeCompare(b.campusName));

      wasted.sort((a, b) => b.watts - a.watts || a.campusName.localeCompare(b.campusName));
      return {
        drawW,
        wastedW,
        wasted,
        campuses,
        // REPORTS, NOT MINUTES. The demo clock moves; a label in minutes would be wrong at
        // any other speed, for the same reason staleness is counted in reports.
        window: window.filter((v) => Number.isFinite(v)),
        utilisation: roomsCounted === 0 ? null : { seats, occupied, rooms: roomsCounted },
      };
    },

    /**
     * Brings a campus into the estate while the application is running — DoD 2.
     *
     * **THE RECORD ARRIVES VALIDATED AND EVERYTHING AFTER IT IS THE ORDINARY PATH.** The
     * registry generator, the topic builder, the ranking and the dispatch plan are the same
     * ones the other campuses use; there is no onboarding-specific branch anywhere below
     * this line, which is the entire claim being demonstrated.
     *
     * Returns the evidence the screen shows, COMPUTED RATHER THAN STATED. The counts come
     * from the registry that was just built, the example topic from a real device on it,
     * and the subscription figure from actually matching every generated topic against the
     * one wildcard the portfolio consumes. If the topic contract were ever broken, that
     * last number would come back short — on stage, in front of the person who asked.
     *
     * @param {Readonly<object>} record a validated campus record
     * @returns {{campus: object, blocks: number, rooms: number, devices: number,
     *   exampleTopic: string|null, matched: number, tested: number, subscription: string}}
     *   the campus and its evidence
     */
    onboard(record) {
      const campus = onboardCampus(record);
      const registry = engine.onboard(campus.id);
      const topics = registry.devices.map((d) => d.topic);
      const matched = topics.filter((t) => matchesRollup(t)).length;
      // Rederive now rather than at the next tick. Ten simulated minutes is a long time to
      // stand in front of a room having added a school that has not appeared yet.
      derive();
      return {
        campus,
        blocks: registry.blocks.length,
        rooms: registry.rooms.length,
        devices: registry.devices.length,
        exampleTopic: topics[0] ?? null,
        matched,
        tested: topics.length,
        subscription: ROLLUP_WILDCARD,
        provenance: registry.provenance,
      };
    },

    /**
     * One campus's derived twin.
     * @param {string} campusId the campus
     * @returns {object|undefined} the facility twin
     */
    campus: (campusId) => campusStatus.get(campusId),

    /**
     * How many campuses are in each status, for the portfolio header.
     * @returns {Record<string, number>} status to count
     */
    tally() {
      const out = { CRITICAL: 0, WARNING: 0, NORMAL: 0, STALE: 0 };
      for (const twin of campusStatus.values()) {
        out[twin.features.status] += 1;
        if ((twin.features.devicesStale ?? 0) > 0) out[STALE] += 1;
      }
      return out;
    },
  };
}
