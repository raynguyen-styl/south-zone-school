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

import { queryParam, readConfig } from './config/env.js';
import {
  demoNow, formatDelivery, formatDemoClock, formatInterval,
} from './config/clock.js';
import { DELIVERY_HEADLINE } from './data/latency.js';
import {
  allCampuses, CAMPUSES, CLUSTERS, COVERAGE, onboardedCampuses, PILOT_CAMPUS_ID,
  rosterBounds, SCENARIO_HOSTS, sitePlanIdFor,
} from './data/roster.js';
import { parseCampusDraft } from './data/onboarding.js';
import { BOUNDARY_SOURCE, islandBounds, PLANNING_AREAS } from './data/singapore.js';
import { CREST_SOURCE, crestUrl, monogram } from './data/crests.js';
import { UNAUTHORED_REASON } from './data/sitePlans.js';
import { createEstate } from './ui/estate.js';
import { createEngine } from './sim/engine.js';
import { allDeviations } from './sim/scenarios.js';
import { createStore } from './state/store.js';
import { DEMO_ACTOR, NIGHT_ACTOR, proposalFor } from './data/dispatch.js';
import { plannedWorkFor } from './data/plannedWork.js';
import { createCampusTwin } from './ui/campusTwin.js';
import { createDispatch } from './ui/dispatch.js';
import { createHousekeeping } from './ui/housekeeping.js';
import { createSavings } from './ui/savings.js';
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
function zoneLine() {
  const added = onboardedCampuses().length;
  // TWO COUNTS, NEVER SUMMED. `COVERAGE.sentence` is a claim about the buyer's contract and
  // it does not move because we added a school on stage; the campuses we added are stated
  // separately, as what they are. Summing them into "49 campuses under this FM contract"
  // would be a false statement about the buyer's own business, in the header, in front of
  // them — and the header is the one line on screen they can check.
  const tail = added === 0
    ? ''
    : ` · ${added} onboarded in this session`;
  return `${COVERAGE.sentence}${tail} · clusters S1–S${COVERAGE.clusters} · `
    + 'demonstration build';
}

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

  // --- the one clock ---------------------------------------------------------
  // Declared HERE, above everything that mounts, because a view now needs the demo
  // instant to say whether a work order is late. Nothing below this file reads a clock;
  // they are all handed `now()`.
  const bootRealMs = Date.now();
  const start = new Date(bootRealMs);
  start.setHours(DEMO_START_HOUR, DEMO_START_MINUTE, 0, 0);
  const demoStartMs = start.getTime();

  /** @returns {Date} the current demo instant */
  function now() {
    return new Date(demoNow(
      demoStartMs,
      config.paused ? 0 : Date.now() - bootRealMs,
      config.speed,
    ));
  }

  let section = resolveSection(config.section);

  /** @type {{update: () => void}|null} The view currently mounted, if it takes ticks. */
  let mounted = null;

  /** Whether this morning's scheduled maintenance has been raised. Raised exactly once. */
  let plannedRaised = false;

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

  // --- the two lifecycles, driven from here ----------------------------------
  //
  // **NOTHING BELOW THIS FILE CALLS BOTH.** Each handler moves exactly one ledger and
  // then redraws. That is DoD 4 expressed as composition rather than as a comment: there
  // is no code path anywhere that acknowledges an alarm and touches a job, or closes a
  // job and touches an alarm, because no module holds both and this one never pairs them.

  /**
   * Records that an operator has seen an alarm. It does not clear it.
   * @param {string} alarmId the alarm
   * @returns {void}
   */
  function acknowledge(alarmId) {
    store.acknowledge(alarmId, { actor: DEMO_ACTOR, at: now() });
    render();
  }

  /**
   * Raises a job against a condition, from the proposal the operator just confirmed.
   * @param {object} condition the condition
   * @returns {void}
   */
  function raiseWorkOrder(condition) {
    const proposal = proposalFor(condition.kind);
    store.raiseWorkOrder({
      campusId: condition.campusId,
      roomId: condition.roomId,
      // Provenance a person can follow back to the reading. Nothing resolves it.
      raisedFrom: condition.id,
      trade: proposal.trade,
      priority: proposal.priority,
      parts: proposal.parts,
      summary: `${condition.location} — ${condition.summary}`,
      actor: DEMO_ACTOR,
      at: now(),
    });
    render();
  }

  /**
   * Raises one cleaning job for every stop on the round.
   *
   * **ONE JOB PER STOP, NOT ONE JOB FOR THE ROUND.** A single "do the round" task is the
   * fixed schedule the platform exists to replace: it cannot be assigned per site, it
   * cannot be closed in parts, and it tells the supervisor nothing about which stop was
   * actually made. Each stop is a job with a room and a parts list, which is also what
   * lets the dispatch board route them — the board already groups by campus and trade.
   *
   * **A ROOM GETS ONE JOB, NOT ONE PER DEVICE.** A washroom with an empty dispenser and a
   * full bin is one visit by one cleaner. Raising two jobs against the same room would put
   * the same person on the board twice and inflate the stop count the button advertises.
   *
   * @param {ReadonlyArray<object>} rows the stops that have no open cleaning job
   * @returns {void}
   */
  function raiseRound(rows) {
    const proposal = proposalFor('waste-housekeeping');
    /** @type {Set<string>} */
    const seen = new Set();
    for (const row of rows) {
      const key = `${row.campusId}/${row.roomId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      store.raiseWorkOrder({
        campusId: row.campusId,
        roomId: row.roomId,
        // Null where the device has gone quiet: there is no reading to point back at, and
        // inventing one would be the conflation DoD 4 forbids in the other direction.
        raisedFrom: row.conditionId,
        trade: proposal.trade,
        priority: proposal.priority,
        parts: proposal.parts,
        summary: `${row.location} — ${row.summary ?? `${row.what} needs attention`}`,
        actor: DEMO_ACTOR,
        at: now(),
      });
    }
    render();
  }

  /**
   * Moves a job along its own lifecycle.
   * @param {string} id the job
   * @param {string} status the next status
   * @returns {void}
   */
  function advanceWorkOrder(id, status) {
    store.advanceWorkOrder(id, status, { actor: DEMO_ACTOR, at: now() });
    render();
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

  /**
   * Adds a campus while the demonstration is running — DoD 2.
   *
   * **THE ELAPSED TIME IS MEASURED HERE BECAUSE THIS IS THE ONLY MODULE THAT MAY READ A
   * CLOCK.** It is wall-clock milliseconds on purpose and not demo time: the claim is about
   * how long the person watching had to wait, which the demo multiplier must not be able to
   * flatter.
   *
   * The rejection path returns rather than throws. Somebody typing a school with an
   * apostrophe in it, on stage, is an ordinary event that has to arrive as text beside the
   * field.
   *
   * @param {object} draft what was typed
   * @param {object} view the portfolio, so the new row can be brought into view
   * @returns {object} the evidence, or the reason it was refused
   */
  function onboard(draft, view) {
    const parsed = parseCampusDraft(draft, CLUSTERS);
    if (!parsed.ok || !parsed.campus) return parsed;

    const startedMs = Date.now();
    const evidence = store.onboard(parsed.campus);
    const elapsedMs = Date.now() - startedMs;

    render();
    view.update();
    view.reveal(evidence.campus.id);
    // The scope line now has two counts to keep apart, and it is the one claim on screen an
    // evaluator can check against their own contract.
    shell.setZone(zoneLine());
    return { ok: true, evidence, elapsedMs };
  }

  const shell = createShell(root, {
    zoneLine: zoneLine(),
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
    // The header's theme control. `theme` is declared immediately below and is only ever
    // read from inside this callback, which cannot run before the button exists.
    onTheme: () => theme.cycle(),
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
    // Whatever is mounted next cannot be scrubbed, so the band goes back to its ordinary
    // wording rather than carrying a warning about a view that is no longer on screen.
    shell.band.setReplaying(false);
    const meta = SECTIONS.find((s) => s.id === id);
    try {
      if (id === 'estate') {
        shell.view.replaceChildren();
        mounted = createEstate(shell.view, {
          campuses: allCampuses(),
          clusters: CLUSTERS,
          areas: PLANNING_AREAS,
          // WHICH CAMPUS OPENS IS A FACT IN THE ROSTER, READ HERE AND DECIDED NOWHERE
          // ELSE. A campus with an authored site plan opens; every other one says why it
          // does not, in words that come from the data rather than from this file.
          enabledFor: (campusId) => (sitePlanIdFor(campusId)
            ? { enabled: true }
            : { enabled: false, reason: UNAUTHORED_REASON }),
          crestUrl,
          monogram,
          island: islandBounds(),
          estate: rosterBounds(),
          scope: zoneLine(),
          basis: `${BOUNDARY_SOURCE} ${CREST_SOURCE} Real coordinates, no basemap tiles, `
            + 'no network request.',
          onOpen: (campusId) => openCampus(campusId),
        });
        return;
      }
      if (id === 'portfolio') {
        shell.view.replaceChildren();
        const view = createPortfolio(shell.view, {
          store,
          bounds: rosterBounds(),
          onActivate: (campusId, roomId) => openCampus(campusId, roomId),
          clusters: CLUSTERS,
          onOnboard: (draft) => onboard(draft, view),
        });
        mounted = view;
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
          now,
          onAcknowledge: acknowledge,
          onRaise: raiseWorkOrder,
          onAdvance: advanceWorkOrder,
          onSelect: ({ roomId }) => {
            selection.roomId = roomId;
            syncUrl();
          },
          // The band lives above every section, so the twin has to tell it. A band that
          // kept its ordinary wording while the plan beneath it showed an earlier report
          // would let a reader take the two as one moment.
          onReplay: (flag) => shell.band.setReplaying(flag),
        });
        return;
      }
      if (id === 'dispatch') {
        shell.view.replaceChildren();
        mounted = createDispatch(shell.view, {
          store,
          bounds: rosterBounds(),
          now,
          // A JOB IS AN ADDRESS TOO. The board lands on the same twin the alert band
          // does, so the evidence behind a dispatched crew is one action away.
          onOpenRoom: (campusId, roomId) => openCampus(campusId, roomId),
        });
        return;
      }
      if (id === 'housekeeping') {
        shell.view.replaceChildren();
        mounted = createHousekeeping(shell.view, {
          store,
          onOpenRoom: (campusId, roomId) => openCampus(campusId, roomId),
          onRaiseRound: raiseRound,
        });
        return;
      }
      if (id === 'savings') {
        shell.view.replaceChildren();
        mounted = createSavings(shell.view, {
          store,
          onOpenRoom: (campusId, roomId) => openCampus(campusId, roomId),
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

  /**
   * Raises the one job that already exists when the room sees the first screen.
   *
   * **THE BOARD IS NOT EMPTY AT THE MOMENT OF HIGHEST ATTENTION.** The burnt luminaires at
   * Ang Mo Kio happened overnight and the night duty engineer raised a job against them;
   * an empty work order list on the opening slide reads as a feature that does not work.
   *
   * It is also what makes DoD 4 demonstrable from a cold start: close this job in front of
   * the room and the lamps are still dark, because closing a job has never cleared an
   * alarm and cannot.
   *
   * RAISED THROUGH THE SAME `raise` THE BUTTON CALLS. A second path that only the demo
   * uses is a second path that can diverge from the one being sold.
   *
   * @returns {void}
   */
  function openOvernightJob() {
    const campusId = SCENARIO_HOSTS['burnt-lighting'];
    const condition = store.conditions().find(
      (c) => c.campusId === campusId && !c.stale,
    );
    if (!condition) return;
    // `r` re-fires the scenarios mid-demo. Without this the board grows a duplicate job
    // every time a presenter replays a moment they talked over.
    if (condition.hasWorkOrder) return;

    const proposal = proposalFor(condition.kind);
    store.raiseWorkOrder({
      campusId,
      roomId: condition.roomId,
      raisedFrom: condition.id,
      trade: proposal.trade,
      priority: proposal.priority,
      parts: proposal.parts,
      summary: `${condition.location} — ${condition.summary}`,
      actor: NIGHT_ACTOR,
      at: new Date(demoStartMs - PRE_TICKS * config.intervalMs),
      scripted: true,
    });
  }

  /**
   * Raises the morning's scheduled maintenance, before the first screen.
   *
   * **MOST OF A CONTRACTOR'S BOOK IS PLANNED WORK, AND A BOARD THAT SHOWED ONLY ALARMS
   * WOULD DESCRIBE A PURELY REACTIVE OPERATION** — which is not the operation being
   * bought, and would make the morning route look like three emergencies rather than
   * like a working day.
   *
   * It is also the plainest statement of DoD 4 the product can make: these jobs have no
   * alarm behind them at all, and they sit in the same list, with the same trade and crew
   * and due time, behaving identically.
   *
   * RAISED THROUGH THE SAME `raise` THE BUTTON CALLS, like the overnight job.
   *
   * @returns {void}
   */
  function openPlannedWork() {
    // `r` re-fires the scenarios mid-demo. The planned round is not a scenario and must
    // not be raised twice, so this runs once and the flag says so.
    if (plannedRaised) return;
    plannedRaised = true;
    const at = new Date(demoStartMs - PRE_TICKS * config.intervalMs);
    for (const spec of plannedWorkFor(CAMPUSES.map((c) => c.id), config.seed)) {
      store.raiseWorkOrder({ ...spec, at });
    }
  }

  /**
   * The last measured tick-to-paint hop, in milliseconds, or null before the first one.
   *
   * **THE ONE MEASURED NUMBER ON THE DELIVERY PATH.** It lives here because this is the
   * only module allowed a clock; every view below takes it as an argument.
   *
   * @type {number|null}
   */
  let deliveryMs = null;

  /**
   * Redraws the status bar and the alert band from the store.
   * @returns {void}
   */
  function render() {
    // **THE START OF THE HOP DoD 1 IS MEASURED ON.** From here to the frame this repaint
    // lands in is the only stretch of the sensor-to-screen path this prototype actually
    // runs, so it is the only stretch it is entitled to measure. Everything before it is
    // a budget, and `src/data/latency.js` says so hop by hop.
    const t0 = performance.now();
    const at = now();
    const counts = store.conditions();
    const unacknowledged = counts.filter((c) => !c.acknowledged).length;
    // TWO COUNTS, NEVER SUMMED. An estate with six alarms and three open jobs does not
    // have nine of anything, and the two figures answer different people's questions:
    // one an engineer's, one a supervisor's. DoD 4, stated in the one place that is on
    // screen for the whole seven minutes.
    const jobs = store.workOrderCounts(at);
    shell.setStatus({
      clock: formatDemoClock(at, config.speed, config.paused),
      interval: formatInterval(config.intervalMs),
      // TWO FIGURES, NEVER ONE. `every 10 min` alone invites a reader to conclude the
      // screen runs ten minutes behind and that the thirty-second commitment is unmet.
      // An interval is how often a device speaks; delivery is how long after it speaks
      // that this screen shows it. DoD 1.
      delivery: formatDelivery(DELIVERY_HEADLINE, deliveryMs),
      conditions: counts.length === 0
        ? 'none active'
        : `${counts.length} active · ${unacknowledged} unacknowledged`,
      workOrders: jobs.open === 0
        // ZERO IS SUPPRESSED, NOT PRINTED.
        ? 'none open'
        : `${jobs.open} open${jobs.overdue > 0 ? ` · ${jobs.overdue} overdue` : ''}`,
      theme: themeLabel(theme.choice()),
    });
    shell.band.update(counts);
    // The mounted view re-reads the SAME derivation the band just rendered, in the
    // same frame, so the two can never be a tick apart on screen. Views update in
    // place, so a tick never moves the selection or takes a focus ring.
    mounted?.update();
    // MEASURED THROUGH TO THE PAINT, NOT TO THE END OF THE FUNCTION. Returning from
    // `update()` means the DOM is written, not that anyone can see it; the next animation
    // frame is the first moment the reading is actually on screen.
    //
    // The figure therefore arrives one tick late, and that is the honest trade: a number
    // taken after the paint it describes, rather than a number taken before it and
    // rounded down. Nothing else on the bar depends on it, so a tick of lag costs
    // nothing a reader would notice.
    requestAnimationFrame(() => {
      const first = deliveryMs === null;
      deliveryMs = performance.now() - t0;
      // **ONE EXTRA REPAINT, ONCE, AND ONLY THE FIRST TIME.**
      //
      // The figure necessarily arrives after the paint it describes, so the first render
      // has nothing to show. At the default ten-minute interval the next render is ten
      // minutes away — past the end of a seven-minute demonstration — and the bar would
      // sit on the bare commitment for the whole pitch with the measured hop never
      // appearing at all. A smoke check caught exactly that.
      //
      // Guarded on `first`, so this cannot become a render loop: the second pass finds
      // `deliveryMs` already set and schedules nothing.
      if (first) render();
    });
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
  openOvernightJob();
  openPlannedWork();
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
    // --- replay, when a campus twin is the mounted section ---------------------
    // Arrows step one report; Escape returns to the live instant. A presenter who cannot
    // get back to live has lost the demo, so the way back is a key everybody already
    // reaches for rather than a second letter to remember.
    if (mounted && typeof mounted.scrub === 'function') {
      if (e.key === 'ArrowLeft') { e.preventDefault(); mounted.scrub(1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); mounted.scrub(-1); return; }
      if (e.key === 'Escape') { e.preventDefault(); mounted.live(); return; }
    }

    if (e.key.toLowerCase() !== REFIRE_KEY) return;
    e.preventDefault();
    // Re-fires the scripted faults, so a presenter can replay a moment they talked over
    // without reloading the page in front of the room.
    engine.apply(allDeviations(config.seed));
    store.tick(now());
    openOvernightJob();
    render();
  });
}

boot();
