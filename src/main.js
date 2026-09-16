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
import { CAMPUSES, campusById, COVERAGE, rosterBounds } from './data/roster.js';
import { createEngine } from './sim/engine.js';
import { allDeviations } from './sim/scenarios.js';
import { createStore } from './state/store.js';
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

  /** @type {{update: () => void}|null} The portfolio, when it is the mounted section. */
  let portfolio = null;

  /**
   * Opens a campus.
   *
   * The campus twin is the next change. Until it exists this NAMES WHAT WOULD OPEN rather
   * than doing nothing: a control that appears to navigate and does not is read as a
   * broken product, where an honest placeholder is read as an early build.
   *
   * @param {string} campusId the campus
   * @returns {void}
   */
  function openCampus(campusId) {
    const campus = campusById(campusId);
    const row = store.ranked().find((r) => r.campus.id === campusId);
    const state = row && row.status !== 'NORMAL' ? row.status
      : (row && row.stale > 0 ? 'STALE' : 'within thresholds');
    portfolio = null;
    shell.showEmpty(
      `${campus.name} — ${state}`,
      // `address` ALREADY CARRIES THE POSTAL CODE. Appending it produced "1 Henderson
      // Road, Singapore 159561, Singapore 159561" on screen, which is the kind of detail
      // an evaluator reads as carelessness about the one part of this data that is real.
      `${campus.address} · cluster ${campus.cluster}. `
      + 'The campus twin — floor plans, rooms and every device at this school — arrives '
      + 'in the next change. The conditions above are live and are counted in the band. '
      + 'Portfolio in the rail returns to the map.',
    );
  }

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
    onCondition: (condition) => {
      // Wired when the campus twin lands. Until then, activating a chip must not appear
      // to work — a no-op that looks like navigation is worse than an honest placeholder,
      // so this names exactly what it would have opened.
      shell.showEmpty(
        `${condition.schoolName} — ${condition.location}`,
        `${condition.summary}. The campus twin that this condition opens arrives in the `
        + 'next change; the condition itself is live and is counted in the band above.',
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
      if (id === 'portfolio') {
        shell.view.replaceChildren();
        portfolio = createPortfolio(shell.view, {
          store,
          bounds: rosterBounds(),
          onActivate: openCampus,
        });
        portfolio.update();
        return;
      }
      portfolio = null;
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
    // The portfolio re-reads the SAME derivation the band just rendered, in the same
    // frame, so the two can never be a tick apart on screen.
    portfolio?.update();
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
