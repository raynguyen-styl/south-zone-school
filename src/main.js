/**
 * main.js — composition. The only module that reads the address, the wall clock or a timer.
 *
 * Everything below this file takes time as an ARGUMENT. That is not tidiness: it is what
 * makes the platform testable in Node without a fake clock, what lets the same module run in
 * the browser and in the API container, and what lets a demonstration run at a multiplier
 * without any module below needing to know that it is doing so.
 *
 * **THE DEMONSTRATION CLOCK IS A DISPLAY, NOT A SOURCE OF TRUTH.** Nothing decides whether a
 * sensor is stale by looking at it. Staleness is counted in MISSED REPORTS, precisely because
 * this clock can run sixty times faster than the wall clock and an elapsed-time rule would
 * declare the entire estate dead within a minute of a fast rehearsal.
 *
 * **THE MODE IS CHOSEN HERE AND NOWHERE ELSE.** `config/env.js` reads it off the address;
 * this file builds the matching transport and hands the rest of the application a store that
 * cannot tell which one it got.
 *
 * @module main
 */

import './theme/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';

import { API_BASE, readConfig } from './config/env.js';
import { formatDemoClock, formatInterval } from './config/clock.js';
import { campusById } from './data/roster.js';
import { SOURCE_CREDITS } from './data/sources.js';
import { createBus } from './app/bus/bus.js';
import { command } from './app/bus/envelope.js';
import { createStore } from './app/store.js';
import { sourceChip } from './app/source.js';
import { MODE, modeChoice } from './app/transport/modes.js';
import { createDemoTransport } from './app/transport/demoTransport.js';
import { createLiveTransport } from './app/transport/liveTransport.js';
import * as router from './app/router.js';
import { DEFAULT_TAB, tabById } from './ui/tabs.js';
import { createShell } from './ui/shell.js';
import { createTheme } from './ui/theme.js';
import { mountTwin } from './ui/views/twin.js';
import { mountOperations } from './ui/views/operations.js';
import { mountDevices } from './ui/views/devices.js';
import { mountAnalysis } from './ui/views/analysis.js';
import { mountControlBoard } from './ui/controlBoard.js';
import { mountOnboarding } from './ui/onboarding.js';

/** Where the demonstration morning starts, in local hours. The walk happens before school opens. */
const DEMO_START_HOUR = 7;
const DEMO_START_MINUTE = 0;

/** The role every action in the demonstration is recorded against. A role, never a person. */
const ACTOR = 'Duty Engineer';

/**
 * Where the reader is, for the band.
 *
 * **THE CRUMBS ARE THE ANCESTORS AND THE TITLE IS THE PLACE**, and neither says anything
 * the screen below is already saying. A title that repeats its own last crumb has said one
 * thing twice in two sizes; a title that counts what the map beneath it is drawing is the
 * standing scope line under another name.
 *
 * It lives here rather than in a view because the band belongs to the shell and every tab
 * has a place \u2014 a working area is a place too.
 *
 * @param {object} selection where the reader is
 * @param {object} store the store
 * @param {(patch: object) => void} go changes the selection
 * @returns {{crumbs: Array<object>, title: string}} the place
 */
function placeOf(selection, store, go) {
  if (selection.tab !== DEFAULT_TAB) {
    return { crumbs: [], title: tabById(selection.tab).label };
  }

  const crumbs = [];
  if (selection.school) {
    crumbs.push({
      label: 'South Zone',
      onOpen: () => go({
        school: null, block: null, room: null, device: null, inspect: null,
      }),
    });
  }

  const registry = selection.school ? store.registryOf(selection.school) : null;
  const room = registry?.rooms.find((r) => r.id === selection.room) ?? null;
  const block = registry?.blocks.find((b) => b.id === selection.block) ?? null;

  if (selection.school && (room || block)) {
    crumbs.push({
      label: campusById(selection.school).name,
      onOpen: () => go({
        block: null, room: null, device: null, inspect: null,
      }),
    });
  }
  if (room && block) {
    crumbs.push({
      label: block.label,
      onOpen: () => go({ room: null, device: null, inspect: null }),
    });
  }

  if (room) return { crumbs, title: room.label };
  if (block) return { crumbs, title: block.label };
  if (selection.school) return { crumbs, title: campusById(selection.school).name };
  return { crumbs: [], title: 'South Zone' };
}

/** Boots the application. */
function boot() {
  const root = document.getElementById('app');
  if (!root) throw new Error('mount point #app is missing from index.html');

  const config = readConfig();

  // --- the one clock ---------------------------------------------------------
  const bootRealMs = Date.now();
  const start = new Date(bootRealMs);
  start.setHours(DEMO_START_HOUR, DEMO_START_MINUTE, 0, 0);
  const demoStartMs = start.getTime();

  /** @returns {number} the current demonstration instant */
  function demoNowMs() {
    const elapsed = config.paused ? 0 : Date.now() - bootRealMs;
    return demoStartMs + elapsed * config.speed;
  }

  // --- the pieces ------------------------------------------------------------
  const bus = createBus();
  // THE ARRIVAL CLOCK IS HANDED DOWN, NOT REACHED FOR. The store measures the one delivery
  // hop this prototype can actually time — host release to store receipt — and it does that
  // without owning a clock, because this file owns every clock in the browser.
  const store = createStore({ bus, receivedAt: () => Date.now() });
  const theme = createTheme({
    doc: document,
    store: safeStorage(),
    onChange: () => repaint(),
  });

  let selection = router.parse(window.location.search);
  let transport = null;
  let mounted = null;
  let mountedTab = null;
  let source = null;
  /**
   * Why the chosen data source could not be reached, if it could not.
   *
   * **HELD, BECAUSE THE REPAINT RECOMPOSES EVERYTHING ELSE.** The source line is asked for
   * on every repaint rather than remembered, which is what stops it going stale — and it is
   * also what silently discarded the failure message a half-second after it was written. A
   * transport that never started has no account of itself to ask for, so the reason has to
   * survive here until another source is chosen.
   */
  let sourceFailure = null;
  let ticker = null;
  let paintPending = false;

  const shell = createShell(root, {
    doc: document,
    theme,
    onTab: (tab) => go({ tab }),
    onMode: (mode) => go({ mode }),
    onBoard: () => openBoard(),
  });

  // THE ONE SUBSCRIPTION THAT DRIVES EVERY REPAINT, in both modes. Live has no timer of its
  // own — reports arrive because a sensor reported — so a screen that only repainted on a
  // tick was a screen that never repainted in live at all.
  store.subscribe(schedulePaint);

  // --- the seam --------------------------------------------------------------

  /**
   * Builds the transport for a data source.
   *
   * **THE ONLY PLACE EITHER IS CONSTRUCTED.** Everything downstream holds the store, which
   * cannot tell them apart.
   *
   * @param {string} mode the data source
   * @returns {object} the transport
   */
  function transportFor(mode) {
    if (mode === MODE.LIVE) {
      return createLiveTransport({
        bus,
        base: API_BASE,
        schedule: (fn, ms) => window.setTimeout(fn, ms),
        cancel: (handle) => window.clearTimeout(handle),
        nowMs: () => Date.now(),
      });
    }
    return createDemoTransport({
      bus,
      seed: config.seed,
      intervalMs: config.intervalMs,
      startMs: demoStartMs,
      emittedAt: () => Date.now(),
    });
  }

  /**
   * Switches the data source.
   *
   * **THE STORE IS EMPTIED FIRST.** Carrying a reading from one source into a screen
   * labelled with the other is the single most misleading thing this application could do,
   * so the switch starts from nothing and the screen says it is waiting.
   *
   * @param {string} mode the data source
   * @returns {Promise<void>} once the new source is delivering
   */
  async function useMode(mode) {
    if (ticker !== null) {
      window.clearInterval(ticker);
      ticker = null;
    }
    if (transport) await transport.stop();
    store.clear();
    sourceFailure = null;

    transport = transportFor(mode);
    try {
      await startTransport();
    } catch (err) {
      // **A DATA SOURCE THAT CANNOT BE REACHED SAYS SO.** An unhandled rejection here left
      // the screen blank with an empty source line — no error, no explanation, and a
      // navigation bar still offering to switch back. Blank is the one thing this screen
      // must never be, because a blank screen and a quiet estate look identical.
      sourceFailure = `That data source did not answer: ${err.message} Nothing on screen `
        + 'is a reading. The other source is still available from the rail.';
      // NOT BEHIND A CONTROL. The reason the screen has nothing is the one thing a reader
      // must not have to ask for, and a blank screen and a quiet estate look identical.
      shell.revealSource();
      repaint();
      return;
    }
    await transport.restore().catch(() => {});

    /**
     * Opens the transport and wires its callbacks.
     * @returns {Promise<void>} once it is delivering
     */
    async function startTransport() {
      await transport.start({
        onStatus: (description) => {
          source = description;
          shell.navbar.setMode(description.mode);
          shell.setChip(
            sourceChip({
              mode: description.mode,
              connected: description.connected,
              reported: store.stream().reported,
              host: description.host ?? null,
              depth: description.history?.depth ?? null,
            }),
            description.connected,
          );
          shell.setSource(description.sourceLine);
        },
        onDescribe: (registry) => store.describe(registry),
      });
    }

    // ONLY THE DEMONSTRATION HAS A TIMER. In live, reports arrive because a sensor
    // reported; nothing in the browser decides when. `qa/no-wall-clock.mjs` keeps every
    // other module out of this business.
    if (typeof transport.step === 'function') {
      transport.step(demoNowMs());
      const realInterval = Math.max(250, config.intervalMs / config.speed);
      ticker = window.setInterval(() => {
        if (config.paused) return;
        transport.step(demoNowMs());
      }, realInterval);
    }
    store.flush();
  }

  // --- navigation -------------------------------------------------------------

  /**
   * Changes the selection and the address together.
   * @param {object} patch what changed
   * @returns {void}
   */
  function go(patch) {
    const next = { ...selection, ...patch };
    if (router.same(next, selection)) return;
    const modeChanged = next.mode !== selection.mode;
    const tabChanged = next.tab !== selection.tab;
    selection = next;
    window.history.pushState({}, '', router.stringify(selection) || window.location.pathname);
    if (modeChanged) {
      updateBoardButton();
      useMode(selection.mode);
      return;
    }
    if (tabChanged) mount();
    else repaint();
  }

  window.addEventListener('popstate', () => {
    const previous = selection;
    selection = router.parse(window.location.search);
    if (previous.mode !== selection.mode) useMode(selection.mode);
    else if (previous.tab !== selection.tab) mount();
    else repaint();
  });

  /** The view constructors, keyed by working area. */
  const VIEWS = {
    twin: mountTwin,
    operations: mountOperations,
    devices: mountDevices,
    analysis: mountAnalysis,
  };

  /** Mounts the selected working area. */
  function mount() {
    if (mounted?.destroy) mounted.destroy();
    mounted = null;
    mountedTab = selection.tab;
    shell.sidebar.setActive(selection.tab);
    const build = VIEWS[selection.tab];
    try {
      mounted = build(shell.view, {
        doc: document,
        store,
        theme,
        nowMs: () => demoNowMs(),
        selection: () => selection,
        select: (patch) => go(patch),
        onOnboard: (campusId) => openOnboarding(campusId),
        send: (name, args) => send(name, args),
      });
      repaint();
    } catch (err) {
      shell.showFailure(selection.tab, err);
    }
  }

  /**
   * Asks for a repaint on the next frame.
   *
   * **THE COALESCING LIVES HERE BECAUSE THE FRAME CLOCK DOES.** One report is several
   * hundred envelopes; repainting on each of them would rebuild a 3D scene five hundred
   * times for one tick. `requestAnimationFrame` collapses them into one paint, and the store
   * below stays free of any clock at all.
   *
   * @returns {void}
   */
  function schedulePaint() {
    if (paintPending) return;
    paintPending = true;
    window.requestAnimationFrame(() => {
      paintPending = false;
      repaint();
    });
  }

  /** Repaints whatever is mounted, plus the frame. */
  function repaint() {
    // Asked for, not remembered — see the note where the source line is set below.
    source = transport ? transport.describe() : source;
    const now = demoNowMs();
    const counts = store.counts(now);
      shell.navbar.setCounts(counts);
    shell.sidebar.setCounts(counts);
    // WHAT THIS SCREEN DRAWS, ON TOP OF THE STANDING LICENCES. A package's provenance is
    // the statement that everything inside a real outline was generated; it belongs beside
    // the licences because a reader opening that panel is asking one question about both.
    shell.setCredits(
      SOURCE_CREDITS,
      selection.school ? [store.registryOf(selection.school)?.provenance] : [],
    );
    shell.setPlace(placeOf(selection, store, go));
    // **THE CLOCK LINE MUST NOT CLAIM A MULTIPLIER IN A MODE THAT HAS NONE.** The
    // demonstration runs sixty times faster than real time and says so, which is honest. The
    // live feed runs at real time, and a footer reading "60x real time" under it would be a
    // false statement about the delivered system printed on every screen — the precise thing
    // the disclosure discipline exists to prevent, arriving through a shared helper.
    const multiplied = source?.canSetSpeed !== false;
    shell.setStamp(
      `${formatDemoClock(new Date(now), multiplied ? config.speed : 1, config.paused)} · `
      + `${formatInterval(config.intervalMs)}`,
    );
    // **THE SOURCE LINE IS ASKED FOR, NOT REMEMBERED.** An earlier draft cached whatever
    // the transport last announced, and the footer went on saying "waiting for the first
    // report" after twenty reports had arrived — the disclosure describing a state the
    // application had left. A sentence that has quietly become false is worse than no
    // sentence, so it is recomposed on every repaint from the transport's own account.
    if (sourceFailure) {
      shell.setChip('That data source did not answer', false);
      shell.setSource(sourceFailure);
    } else if (source) {
      shell.setChip(
        sourceChip({
          mode: source.mode,
          connected: source.connected,
          reported: store.stream().reported,
          host: source.host ?? null,
          depth: source.history?.depth ?? null,
        }),
        source.connected,
      );
      shell.setSource(source.sourceLine);
    }
    if (mounted?.render && mountedTab === selection.tab) {
      try {
        mounted.render();
      } catch (err) {
        shell.showFailure(selection.tab, err);
      }
    }
  }

  // --- commands ----------------------------------------------------------------

  /**
   * Sends a command through whichever transport is running.
   * @param {string} name the command
   * @param {object} args its arguments
   * @returns {Promise<object>} the verdict
   */
  async function send(name, args) {
    const verdict = await transport.command(
      command({ name, args, actor: ACTOR, at: demoNowMs() }),
    );
    store.flush();
    return verdict;
  }

  /**
   * Opens the onboarding sequence for a school with no package.
   * @param {string} campusId the school
   * @returns {void}
   */
  function openOnboarding(campusId) {
    const content = mountOnboarding({
      doc: document,
      campus: campusById(campusId),
      send,
      onDone: () => {
        shell.closeDrawer();
        go({ school: campusId, block: null, room: null, device: null });
      },
      onCancel: () => shell.closeDrawer(),
    });
    shell.openDrawer(content, `Onboard ${campusById(campusId).name}`);
  }

  // --- the control board ---------------------------------------------------------
  //
  // OFFERED ONLY WHERE IT CAN DO ANYTHING, AND ITS ABSENCE IS STATED RATHER THAN SILENT.
  // The board injects deviations into a generator that Live does not run; a board that
  // silently vanished would contradict the claim that the two modes are one system more
  // loudly than a stated absence ever could.
  const boardButton = shell.navbar.boardButton;

  /** Opens the board over the view, or closes it if it is already there. */
  function openBoard() {
    if (!modeChoice(selection.mode).board) return;
    if (shell.drawerOpen()) {
      shell.closeDrawer();
      return;
    }
    shell.openDrawer(
      mountControlBoard({
        doc: document,
        store,
        send,
        // THE BOARD FIRES AT WHAT THE PRESENTER ALREADY HAS ON SCREEN. A scenario fired at a
        // room nobody is looking at produces a change nobody sees.
        selection: () => selection,
        onClose: () => shell.closeDrawer(),
      }),
      'Control board',
    );
  }

  const updateBoardButton = () => {
    const allowed = modeChoice(selection.mode).board;
    boardButton.disabled = !allowed;
    boardButton.title = allowed
      ? 'Fire any scenario the platform supports'
      : 'The control board drives the in-browser generator. In this data source the '
        + 'readings come from the API, so there is nothing here to drive.';
    // **A DRAWER FULL OF REFUSING BUTTONS OVER A LIVE DASHBOARD IS THE WORST OF BOTH
    // READINGS.** It occupies the screen the buyer came to see and every control on it is
    // disabled. Closing it when the source changes is what a presenter would do by hand a
    // half-second later.
    //
    // The board is not hidden: the control that opens it stays present, stays labelled and
    // carries the reason, so the distinction that a missing control reads as a different
    // product is still protected.
    if (!allowed && shell.drawerOpen()) shell.closeDrawer();
  };

  // --- go ------------------------------------------------------------------------
  shell.navbar.setMode(selection.mode);
  shell.navbar.setTheme(theme.current());
  theme.onChange((next) => shell.navbar.setTheme(next));
  mount();
  updateBoardButton();
  useMode(selection.mode).then(updateBoardButton);

  window.addEventListener('beforeunload', () => {
    if (ticker !== null) window.clearInterval(ticker);
    if (mounted?.destroy) mounted.destroy();
  });
}

/**
 * Local storage, if this browser will give us any.
 *
 * A private window, a locked-down browser or a tightened cookie policy all throw on access,
 * and every one of them is a machine the demonstration must still run on.
 *
 * @returns {object|null} the storage, or null
 */
function safeStorage() {
  try {
    const probe = window.localStorage;
    probe.getItem('szs.probe');
    return probe;
  } catch {
    return null;
  }
}

boot();
