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

import { DISCLOSURE, readConfig } from './config/env.js';
import { demoNow, formatDemoClock, formatInterval } from './config/clock.js';
import { COVERAGE } from './data/roster.js';
import { createShell } from './ui/shell.js';
import { resolveSection, SECTIONS } from './ui/rail.js';
import { createThemeControl, themeLabel } from './ui/theme.js';
import { summarise } from './ui/alertBand.js';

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

/**
 * Boots the application.
 * @returns {void}
 */
function boot() {
  const root = document.getElementById('app');
  if (!root) throw new Error('mount point #app is missing from index.html');

  const config = readConfig();

  let section = resolveSection(config.section);

  const shell = createShell(root, {
    zoneLine: ZONE_LINE,
    onSection: (id) => {
      section = id;
      shell.setSection(id);
      mountSection(id);
      // The URL follows the view, so a presenter can copy the address bar mid-rehearsal
      // and come back to the same screen. replaceState, not pushState: the back button
      // walking through a demo is a worse experience than not having it.
      const url = new URL(window.location.href);
      url.searchParams.set('section', id);
      window.history.replaceState(null, '', url);
    },
    onCondition: () => {
      // Wired when the views land. Until then, activating a chip must not appear to
      // work — a no-op that looks like navigation is worse than an honest placeholder.
      shell.showEmpty(
        'Condition detail is not part of this build.',
        'The alert band is wired to application state; the campus and room views that a '
        + 'condition opens arrive in a later change.',
      );
    },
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

  // --- the one timer --------------------------------------------------------
  const bootRealMs = Date.now();
  const start = new Date(bootRealMs);
  start.setHours(DEMO_START_HOUR, DEMO_START_MINUTE, 0, 0);
  const demoStartMs = start.getTime();

  /** @type {Array<object>} */
  const conditions = [];

  /**
   * One tick. Redraws the status bar and pushes state into the band.
   * @returns {void}
   */
  function tick() {
    const elapsed = config.paused ? 0 : Date.now() - bootRealMs;
    const at = new Date(demoNow(demoStartMs, elapsed, config.speed));
    const counts = summarise(conditions);
    shell.setStatus({
      disclosure: DISCLOSURE,
      clock: formatDemoClock(at, config.speed, config.paused),
      interval: formatInterval(config.intervalMs),
      conditions: counts.active === 0
        ? 'none active'
        : `${counts.active} active · ${counts.unacknowledged} unacknowledged`,
      theme: themeLabel(theme.choice()),
    });
    shell.band.update(conditions);
  }

  tick();
  // One second, not the reporting interval: this redraws a clock, and a clock that
  // advances in ten-minute jumps looks frozen. Telemetry arrives on its own cadence when
  // the simulation engine lands.
  window.setInterval(tick, 1000);
}

boot();
