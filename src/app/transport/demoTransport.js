/**
 * demoTransport.js — the platform, hosted in this browser.
 *
 * **THE DEMONSTRATION NEEDS NOTHING BUT A BROWSER.** No API, no database, no container, no
 * network request. A pitch that depends on a service starting is a pitch that can fail in
 * the room, and the brief is explicit that the demonstration must survive a borrowed laptop.
 *
 * **IT STILL GOES THROUGH THE SEAM.** The platform is three metres away in the same tab, and
 * this module could hand a view a direct reference to it. It does not: every reading, every
 * alarm and every work order is wrapped in the same envelope the API would publish and put
 * on the same bus, so the store cannot tell which transport is feeding it. The day that
 * shortcut is taken is the day Demo and Live stop being one system.
 *
 * @module app/transport/demoTransport
 */

import { envelope, KIND, QUALITY } from '../bus/envelope.js';
import {
  alarmTopicFor, SYSTEM_SCHOOL_ID, systemTopicFor, workOrderTopicFor,
} from '../../data/taxonomy.js';
import { createPlatform } from '../../platform/platform.js';
import {
  installedPlans, installPlan, isInstalled, packageFor,
} from '../../data/packages/index.js';
import { campusById, campusForPlan } from '../../data/roster.js';
import { roomKind } from '../../data/registry.js';
import { siteProblems } from '../../platform/plan/site.js';
import { refusalSentence } from '../../platform/package/schema.js';
import { checkFloorPlan } from '../../platform/package/floorPlan.js';
import { sourceSentence } from '../source.js';
import { MODE, modeChoice } from './modes.js';

/** The source label a demonstration envelope carries. */
const PRODUCER = 'generator';

/** Commands the browser-hosted platform cannot honour. Stated, never hidden. */
const REFUSED = Object.freeze([]);

/**
 * Creates the demonstration transport.
 *
 * @param {object} options options
 * @param {object} options.bus the event bus
 * @param {number} options.seed the run seed
 * @param {number} options.intervalMs the reporting interval
 * @param {number} options.startMs the demonstration's first instant
 * @param {() => number} options.emittedAt the host's own clock, for the delivery figure
 * @returns {object} the transport
 */
export function createDemoTransport({ bus, seed, intervalMs, startMs, emittedAt }) {
  const platform = createPlatform({ seed, intervalMs, startMs });
  let started = false;
  let onStatus = () => {};

  /**
   * Puts one envelope on the bus.
   * @param {object} spec the envelope specification
   * @returns {void}
   */
  function publish(spec) {
    bus.publish(envelope({ ...spec, source: PRODUCER, emittedAtMs: emittedAt() }));
  }

  /**
   * Publishes a school's readings for one report.
   * @param {object} out what the platform produced
   * @returns {void}
   */
  function publishReadings(out) {
    for (const r of out.readings) {
      publish({
        kind: KIND.READING,
        topic: r.topic,
        at: out.at,
        schoolId: r.campusId,
        body: {
          deviceId: r.deviceId,
          blockId: r.blockId,
          roomId: r.roomId,
          type: r.type,
          values: r.values,
          state: r.state,
          missedReports: 0,
        },
        // EVERY READING SAYS WHAT IT IS WORTH. The envelope constructor refuses a telemetry
        // payload that states no quality, so this cannot be left off by accident.
        quality: QUALITY.SIMULATED,
      });
    }

    // A SILENT DEVICE IS ANNOUNCED AS SILENT, on the system channel, carrying no value of
    // any kind. It is not a reading and must never travel as one.
    for (const s of out.silent) {
      publish({
        kind: KIND.SYS,
        topic: s.topic,
        at: out.at,
        schoolId: s.topic.split('/')[2],
        body: { silenced: s.topic, missedReports: s.missedReports },
      });
    }
  }

  /**
   * Publishes the ledger events of one report.
   * @param {object} out what the platform produced
   * @returns {void}
   */
  function publishLedgers(out) {
    for (const e of out.alarmEvents) {
      publish({
        kind: KIND.ALARM,
        topic: alarmTopicFor({ schoolId: e.alarm.campusId }),
        at: out.at,
        schoolId: e.alarm.campusId,
        body: { event: e.status, alarm: e.alarm },
      });
    }
    for (const e of out.workOrderEvents) {
      publish({
        kind: KIND.WORKORDER,
        topic: workOrderTopicFor({ schoolId: e.workOrder.campusId }),
        at: out.at,
        schoolId: e.workOrder.campusId,
        body: { event: e.status, workOrder: e.workOrder },
      });
    }
  }

  /**
   * A school's structure, as a client receives it.
   *
   * **STRUCTURE PLUS SCHEDULE, AND NO READINGS.** The blocks, the room polygons and the
   * maintenance year are facts about a school that do not change between reports, so they
   * travel once rather than on every envelope. Every status still arrives through the store.
   * The live API serves exactly this shape from `/api/school/:id`, which is what lets the
   * twin be written once.
   *
   * @param {string} campusId the school
   * @returns {object} the description
   */
  function describeSchool(campusId) {
    return { ...platform.registryOf(campusId), visits: platform.visits(campusId) };
  }

  /** Tells the shell what the source line now says. */
  function announce() {
    onStatus(describe());
  }

  /**
   * What the screen says about where its data comes from.
   * @returns {object} the description
   */
  function describe() {
    const state = {
      mode: MODE.DEMO,
      connected: started,
      reported: platform.ticks() > 0,
      host: null,
      depth: null,
    };
    return {
      mode: MODE.DEMO,
      sourceLine: sourceSentence(state),
      quality: QUALITY.SIMULATED,
      connected: started,
      missedHeartbeats: 0,
      rulesHost: 'this browser',
      history: {
        kind: 'memory',
        depth: 'the reports held in this tab',
      },
      refusedCommands: REFUSED,
      board: modeChoice(MODE.DEMO).board,
      canSetSpeed: modeChoice(MODE.DEMO).canSetSpeed,
    };
  }

  return {
    /**
     * Brings the installed schools online and announces their structure.
     * @param {object} handlers the shell's handlers
     * @returns {Promise<void>} once the first picture is available
     */
    async start(handlers) {
      onStatus = handlers.onStatus ?? onStatus;
      if (!started) {
        for (const planId of installedPlans()) {
          const campusId = campusForPlan(planId);
          platform.install(campusId, packageFor(planId));
          handlers.onDescribe?.(describeSchool(campusId));
        }
        started = true;
      }
      announce();
    },

    /** Stops delivering. Safe to call twice, because a mode toggled quickly is toggled twice. */
    async stop() {
      started = false;
      announce();
    },

    /**
     * Advances the demonstration by one report and publishes everything it produced.
     *
     * **ONLY THE DEMONSTRATION TRANSPORT HAS THIS.** In live, reports arrive because a
     * sensor reported; nothing in the browser decides when. The shell drives this one from
     * its single timer, which is why `src/main.js` is the only module holding one.
     *
     * @param {number} at the instant
     * @returns {object} what the platform produced
     */
    step(at) {
      const out = platform.tick(at);
      publishReadings(out);
      publishLedgers(out);
      publish({
        kind: KIND.SYS,
        topic: systemTopicFor('stream'),
        at: out.at,
        schoolId: SYSTEM_SCHOOL_ID,
        body: { stream: 'open', tick: out.tick },
      });
      // The source line changes the moment the first report lands — it stops saying the
      // screen is waiting — so the shell is told rather than left to notice.
      if (out.tick === 1) announce();
      return out;
    },

    /**
     * Applies a command and publishes whatever it changed.
     * @param {object} cmd the command
     * @returns {Promise<object>} the verdict
     */
    async command(cmd) {
      // ONBOARDING IS A COMMAND LIKE ANY OTHER. The package is installed in the data layer
      // and the platform is told; the screen learns about it from the same describe
      // callback the schools installed at boot came through.
      // ONBOARDING IS A COMMAND LIKE ANY OTHER, carrying the uploaded floor plan file. The
      // file is checked by the same function the onboarding screen and the API run, and the
      // school is created with its rooms and no device; the screen learns about it from the
      // same describe callback the schools installed at boot came through.
      if (cmd.name === 'onboard') {
        const campusId = cmd.args?.campusId;
        if (platform.installed().includes(campusId)) {
          return { ok: false, sentence: 'That school is already onboarded.' };
        }
        const checked = checkFloorPlan(cmd.args?.floorPlan, {
          campusId, campusById, campusForPlan, roomKind, siteProblems,
        });
        if (!checked.ok) {
          return { ok: false, sentence: refusalSentence(checked), problems: checked.problems };
        }
        const verdict = platform.apply({ ...cmd, args: { campusId, pkg: checked.pkg } });
        if (verdict.ok) {
          if (!isInstalled(checked.pkg.id)) installPlan(checked.pkg.id);
          verdict.registry = describeSchool(campusId);
        }
        return verdict;
      }

      const verdict = platform.apply(cmd);
      // A CHANGE TO A SCHOOL'S STRUCTURE ANSWERS WITH THE SCHOOL, described exactly as the
      // schools installed at boot were, so the screen redraws it in the same frame.
      if (verdict.ok && verdict.registry) verdict.registry = describeSchool(verdict.campusId);
      if (verdict.ok && verdict.events) {
        const at = cmd.at;
        for (const e of verdict.events) {
          if (e.alarm) {
            publish({
              kind: KIND.ALARM,
              topic: alarmTopicFor({ schoolId: e.alarm.campusId }),
              at,
              schoolId: e.alarm.campusId,
              body: { event: e.status, alarm: e.alarm },
            });
          }
          if (e.workOrder) {
            publish({
              kind: KIND.WORKORDER,
              topic: workOrderTopicFor({ schoolId: e.workOrder.campusId }),
              at,
              schoolId: e.workOrder.campusId,
              body: { event: e.status, workOrder: e.workOrder },
            });
          }
        }
      }
      return verdict;
    },

    /**
     * Every device's current state.
     * @returns {Promise<Array<object>>} the snapshot
     */
    async snapshot() {
      return platform.snapshot().devices;
    },

    /**
     * Readings over a window.
     *
     * **WHAT THIS TAB HOLDS, AND NO MORE.** The demonstration keeps a rolling window per
     * device; a question longer than the window is answered with the window and the screen
     * says how deep it goes. Inventing the rest would be inventing history.
     *
     * @param {object} query the window
     * @returns {Promise<Array<object>>} the readings
     */
    async history({ schoolId }) {
      const out = [];
      for (const [topic, state] of platform.devices()) {
        if (state.device.campusId !== schoolId) continue;
        out.push({ topic, deviceId: state.device.id, type: state.device.type, series: state.history });
      }
      return out;
    },

    describe,

    /** Nothing to rebuild: the ledgers never left this tab. */
    async restore() {
      announce();
    },

    /**
     * The platform itself, for the surfaces that need its structure rather than its events.
     *
     * **STRUCTURE, NOT JUDGEMENT.** The twin needs to know a school's blocks and room
     * polygons, which are facts about a building and do not change between reports. Every
     * status still arrives through the store.
     *
     * @returns {object} the platform
     */
    platform: () => platform,
  };
}
