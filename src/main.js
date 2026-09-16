/**
 * main.js — composition. The only module that reads the URL, the wall clock or a timer.
 *
 * Everything below this file takes time as an ARGUMENT. That is not tidiness: it is what
 * makes the simulation, the thresholds and the twin roll-up testable in Node without a
 * fake clock, and it is what lets the demo run at a multiplier without every module
 * needing to know that it is doing so.
 *
 * **THE DEMO CLOCK IS A DISPLAY, NOT A SOURCE OF TRUTH.** Nothing decides whether a
 * sensor is stale by looking at it. Staleness is counted in MISSED REPORTS (DoD 3,
 * `twin.js`), precisely because this clock can run six hundred times faster than the
 * wall clock and an elapsed-time rule would declare the entire estate dead within a
 * minute of a fast rehearsal.
 *
 * @module main
 */

import './theme/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';

import { DISCLOSURE, queryParam, readConfig } from './config/env.js';
import { demoNow, formatDemoClock, formatInterval } from './config/clock.js';
import {
  CAMPUSES, COVERAGE, PILOT_CAMPUS_ID, rosterBounds,
} from './data/roster.js';
import { createEngine } from './sim/engine.js';
import { allDeviations } from './sim/scenarios.js';
import { createStore } from './state/store.js';
import { createCampusTwin } from './ui/campusTwin.js';
import { createPortfolio } from './ui/portfolio.js';
import { createShell } from './ui/shell.js';
import { resolveSection, SECTIONS } from './ui/rail.js';
import { createThemeControl, themeLabel } from './ui/theme.js';

/**
 * The scope line in the header.
 *
 * FACTUAL AND UNDECORATED, and COMPOSED FROM THE ROSTER rather than typed. The campus
 * count and the cluster count are the two numbers on this screen an evaluator can check
 * against their own contract; a header that states them independently of the data is a
 * header that will eventually be wrong, and it will be wrong in the one place that is
 * checkable.
 *
 * It does not claim a relationship with MOE and does not describe the platform as
 * deployed anywhere.
 */
const ZONE_LINE = `${COVERAGE.sentence} · clusters S1–S${COVERAGE.clusters} · `
  + 'demonstration build';

/** Where the demo morning starts, in local hours. The walk happens before school opens. */
const DEMO_START_HOUR = 7;
const DEMO_START_MINUTE = 0;

/** The key that re-fires the scripted scenarios. */
const REFIRE_KEY = 'r';

/**
 * Boots the application.
 * @returns {void}
 */
function boot() {
  const root = document.getElementById('app');
  if (!root) throw new Error('mount point #app is missing from index.html');

  const config = readConfig();

  // --- the estate -----------------------------------------------------------
  const engine = createEngine({
    campusIds: CAMPUSES.map((c) => c.id),
    seed: config.seed,
    deviations: allDeviations(config.seed),
    // The sustain rule converts a stated sustain period into a REPORT COUNT, so it needs
    // the reporting interval — never the demo multiplier, which is a presentation device
    // and must not change what the delivered system would do.
    intervalMs: config.intervalMs,
  });
  const store = createStore({ engine });

  let section = resolveSection(config.section);

  /** @type {{update: () => void}|null} The view currently mounted, if it takes ticks. */
  let mounted = null;

  /**
   * THE SELECTION LIVES HERE, WITH THE URL.
   *
   * `main.js` is already the only module that reads the URL, so it is the only module
   * that can keep the address bar and the screen in step. A presenter who copies the
   * address mid-rehearsal gets back the same campus, the same room and the same section.
   *
   * The campus defaults to the pilot rather than to nothing: opening the campus twin from
   * the rail with no campus chosen must show a building, not an empty frame.
   */
  const selection = {
    campusId: queryParam('campus') || PILOT_CAMPUS_ID,
    roomId: queryParam('room'),
  };

  /**
   * Writes the current selection into the address bar.
   *
   * replaceState, not pushState: a back button that walks backwards through a demo is a
   * worse experience than not having one.
   *
   * @returns {void}
   */
  function syncUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set('section', section);
    if (section === 'campus') {
      url.searchParams.set('campus', selection.campusId);
      if (selection.roomId) url.searchParams.set('room', selection.roomId);
      else url.searchParams.delete('room');
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState(null, '', url);
  }

  /**
   * Opens the campus twin, optionally at one room.
   *
   * **THE PATH THE DEMONSTRATION IS BUILT ON.** A chip in the alert band and a row in the
   * portfolio both land here, which is how "something is wrong somewhere in the zone"
   * becomes "this tap, in this washroom, in this block" without anybody leaving the desk.
   *
   * @param {string} campusId the campus
   * @param {string|null} [roomId] a room to select
   * @returns {void}
   */
  function openCampus(campusId, roomId = null) {
    selection.campusId = campusId;
    selection.roomId = roomId;
    section = 'campus';
    shell.setSection(section);
    mountSection(section);
    syncUrl();
  }

  const shell = createShell(root, {
    zoneLine: ZONE_LINE,
    onSection: (id) => {
      section = id;
      shell.setSection(id);
      mountSection(id);
      syncUrl();
    },
    // AN ALERT IS NAVIGATION. A condition carries a campus and a room and nothing about
    // layout — which is correct, it is a threshold crossing — and the store turns those
    // two facts into the block and floor the plan needs.
    onCondition: (condition) => openCampus(condition.campusId, condition.roomId),
  });

  const theme = createThemeControl({
    key: 't',
    onChange: (choice) => shell.setStatus({ theme: themeLabel(choice) }),
  });

  /**
   * Mounts a section, or says plainly that it has not been built yet.
   *
   * The placeholder names the section and describes what will live there. An evaluator
   * clicking through an early build should learn the shape of the product from it, not
   * conclude that the product is broken.
   *
   * @param {string} id the section
   * @returns {void}
   */
  function mountSection(id) {
    const meta = SECTIONS.find((s) => s.id === id);
    try {
      if (id === 'portfolio') {
        shell.view.replaceChildren();
        mounted = createPortfolio(shell.view, {
          store,
          bounds: rosterBounds(),
          onActivate: (campusId) => openCampus(campusId),
        });
        mounted.update();
        return;
      }
      if (id === 'campus') {
        shell.view.replaceChildren();
        mounted = createCampusTwin(shell.view, {
          store,
          campusId: selection.campusId,
          seed: config.seed,
          roomId: selection.roomId,
          onSelect: ({ roomId }) => {
            selection.roomId = roomId;
            syncUrl();
          },
        });
        return;
      }
      mounted = null;
      shell.showEmpty(
        `${meta ? meta.label : id} — not in this build.`,
        meta ? meta.hint : '',
      );
    } catch (err) {
      // A view that throws must not take the shell with it. The presenter keeps the rail
      // and can move on; the console keeps the detail for afterwards.
      // eslint-disable-next-line no-console
      console.error(err);
      shell.showFailure(
        `The ${meta ? meta.label : id} view did not load.`,
        'Other sections are unaffected. Details are in the browser console.',
      );
    }
  }

  shell.setSection(section);
  mountSection(section);

  // --- the one clock and the one timer --------------------------------------
  const bootRealMs = Date.now();
  const start = new Date(bootRealMs);
  start.setHours(DEMO_START_HOUR, DEMO_START_MINUTE, 0, 0);
  const demoStartMs = start.getTime();

  /** @returns {Date} the current demo instant */
  const now = () => new Date(demoNow(
    demoStartMs,
    config.paused ? 0 : Date.now() - bootRealMs,
    config.speed,
  ));

  /**
   * Redraws the status bar and the alert band from the store.
   * @returns {void}
   */
  function render() {
    const at = now();
    const counts = store.conditions();
    const unacknowledged = counts.filter((c) => !c.acknowledged).length;
    shell.setStatus({
      disclosure: DISCLOSURE,
      clock: formatDemoClock(at, config.speed, config.paused),
      interval: formatInterval(config.intervalMs),
      conditions: counts.length === 0
        ? 'none active'
        : `${counts.length} active · ${unacknowledged} unacknowledged`,
      theme: themeLabel(theme.choice()),
    });
    shell.band.update(counts);
    // The mounted view re-reads the SAME derivation the band just rendered, in the
    // same frame, so the two can never be a tick apart on screen. Views update in
    // place, so a tick never moves the selection or takes a focus ring.
    mounted?.update();
  }

  // THE HOUR BEFORE THE DEMO OPENS IS SIMULATED BACKWARDS FROM 07:00.
  //
  // The scripted faults have to be established before the room sees the first screen —
  // an empty portfolio at the moment of highest attention is the worst possible opening —
  // and the silenced device has to have missed enough reports to be STALE, which takes
  // more than one tick by construction.
  //
  // Running those ticks forward from 07:00 would leave the simulation an hour ahead of
  // the clock in the status bar. Running them backwards means the estate opens at 07:00
  // with an hour of history behind it, which is also the true shape of the story: these
  // faults happened overnight, and nobody walked the corridor to find them.
  const PRE_TICKS = 6;
  for (let i = PRE_TICKS; i > 0; i -= 1) {
    store.tick(new Date(demoStartMs - i * config.intervalMs));
  }
  render();

  // Telemetry arrives on the reporting interval, compressed by the demo multiplier. The
  // status bar states both figures, because they are different kinds of claim: the
  // interval is what the delivered sensors do, the multiplier is what this screen is
  // doing to make it watchable.
  const tickEveryMs = Math.max(250, Math.round(config.intervalMs / config.speed));
  if (!config.paused) {
    window.setInterval(() => {
      store.tick(now());
      render();
    }, tickEveryMs);
  }

  // The clock redraws faster than telemetry arrives, because a clock that advances in
  // ten-minute jumps looks frozen.
  window.setInterval(render, 1000);

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement
      && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) {
      return;
    }
    if (e.key.toLowerCase() !== REFIRE_KEY) return;
    e.preventDefault();
    // Re-fires the scripted faults, so a presenter can replay a moment they talked over
    // without reloading the page in front of the room.
    engine.apply(allDeviations(config.seed));
    store.tick(now());
    render();
  });
}

boot();
