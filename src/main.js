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
import './styles/assistant.css';

import { API_BASE, assistantSettings, readConfig } from './config/env.js';
import { formatDemoClock, formatInterval } from './config/clock.js';
import { campusById, campusExists } from './data/roster.js';
import { SOURCE_CREDITS } from './data/sources.js';
import { createBus } from './app/bus/bus.js';
import { command } from './app/bus/envelope.js';
import { createStore } from './app/store.js';
import { sourceSentence, sourceWord } from './app/source.js';
import { MODE, modeChoice } from './app/transport/modes.js';
import { createApiTransport } from './app/transport/apiTransport.js';
import * as router from './app/router.js';
import { DEFAULT_TAB, tabById } from './ui/tabs.js';
import { createShell } from './ui/shell.js';
import { createTheme } from './ui/theme.js';
import { mountDashboard } from './ui/views/dashboard.js';
import { mountOperations, PANELS as OPERATIONS_PANELS } from './ui/views/operations.js';
import { mountDevices } from './ui/views/devices.js';
import { mountAnalysis } from './ui/views/analysis.js';
import { mountOnboarding } from './ui/onboarding.js';
import { tallyLists } from './ui/tallyLists.js';
import { createAssistantClient } from './app/assistant/client.js';
import { createAssistantPanel } from './ui/assistant.js';
import { startAuth } from './app/auth/auth.js';

/** Where the demonstration morning starts, in local hours. The walk happens before school opens. */

/** The role every action in the demonstration is recorded against. A role, never a person. */
const ACTOR = 'Duty Engineer';

/**
 * Where the reader is, for the band's breadcrumb.
 *
 * **THE CRUMBS ARE THE ANCESTORS AND THE TITLE IS THE PLACE**, and neither says anything the
 * screen below is already saying. A title that counts what the map beneath it is drawing is
 * the standing scope line under another name.
 *
 * At a block the place is the block and the floor picker on the plan says which level; the
 * level becomes a crumb only once a room on it is open, so that a reader can step back to
 * the floor without leaving the block.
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
  // A LINK NAMING A SCHOOL THE ROSTER DOES NOT KNOW OPENS THE ISLAND, not an error page. The
  // address is untrusted; the view already treats an unknown school as nothing to draw.
  if (selection.school && !campusExists(selection.school)) {
    return { crumbs: [], title: 'South Zone' };
  }

  const crumbs = [];
  if (selection.school) {
    crumbs.push({
      label: 'South Zone',
      onOpen: () => go({
        school: null, block: null, level: null, room: null, device: null, inspect: null,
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
        block: null, level: null, room: null, device: null, inspect: null,
      }),
    });
  }
  if (room && block) {
    crumbs.push({
      label: block.label,
      onOpen: () => go({
        level: null, room: null, device: null, inspect: null,
      }),
    });
    crumbs.push({
      label: `Level ${room.level}`,
      onOpen: () => go({
        level: String(room.level), room: null, device: null, inspect: null,
      }),
    });
  }

  if (room) return { crumbs, title: room.label };
  if (block) return { crumbs, title: block.label };
  if (selection.school) return { crumbs, title: campusById(selection.school).name };
  return { crumbs: [], title: 'South Zone' };
}

/**
 * What the reader is looking at, for the assistant.
 *
 * **COMPOSED FROM THE SAME SELECTION AS THE BREADCRUMB**, so the panel's "Asking about" and the
 * band cannot describe two different places. The ids travel as data; nothing below names a
 * school.
 *
 * @param {object} selection where the reader is
 * @param {object} store the store
 * @param {string} dataSource the clock line's data-source word
 * @returns {{label: string, kind: string, payload: object}} the context
 */
function assistantContextOf(selection, store, dataSource) {
  const place = placeOf(selection, store, () => {});
  const school = selection.school && campusExists(selection.school)
    ? campusById(selection.school)
    : null;
  const tabLabel = tabById(selection.tab).label;

  let label;
  if (selection.tab === DEFAULT_TAB) {
    label = [...place.crumbs.map((c) => c.label), place.title].join(' › ');
  } else {
    const panel = selection.tab === 'operations'
      ? (OPERATIONS_PANELS.find((p) => p.id === selection.panel) ?? OPERATIONS_PANELS[0]).label
      : null;
    label = [tabLabel, panel, school?.name].filter(Boolean).join(' · ');
  }

  let kind = 'estate';
  if (selection.room) kind = 'room';
  else if (school) kind = 'school';
  else if (selection.tab === 'operations') kind = 'operations';

  return {
    label,
    kind,
    payload: {
      tab: selection.tab,
      panel: selection.panel ?? null,
      schoolId: school?.id ?? null,
      schoolName: school?.name ?? null,
      cluster: school?.cluster ?? null,
      blockId: selection.block ?? null,
      level: selection.level ?? null,
      roomId: selection.room ?? null,
      deviceId: selection.device ?? null,
      place: label,
      dataSource,
    },
  };
}

/**
 * Boots the application.
 * @param {object|null} auth the signed-in session, or null when there is no login
 * @returns {void}
 */
function boot(auth) {
  const root = document.getElementById('app');
  if (!root) throw new Error('mount point #app is missing from index.html');

  const config = readConfig();

  // --- the one clock ---------------------------------------------------------
  //
  // **THE DEMONSTRATION'S CLOCK IS THE SERVER'S** (broker-fed-both-modes). The API runs the
  // generator and states its instant and speed; the transport advances that from this module's
  // clock between fetches. Live's clock is real time.

  /** @returns {number} the current instant of the source on screen */
  function sourceNowMs() {
    return transport?.clock ? transport.clock().nowMs : Date.now();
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
  let paintPending = false;

  const shell = createShell(root, {
    doc: document,
    theme,
    // **THE DASHBOARD AREA IS THE WAY HOME.** Activating it returns to the island whatever
    // was open, on this tab or another; the other areas keep the selection, because the
    // school open on the dashboard is the school Devices and Analysis scope themselves to.
    onTab: (tab) => go(tab === DEFAULT_TAB
      ? {
        tab, school: null, block: null, level: null, room: null, device: null, inspect: null,
        panel: null,
      }
      : { tab }),
    onMode: (mode) => go({ mode }),
    onOverflow: () => go({ tab: 'operations' }),
    onAssistant: () => toggleAssistant(),
  });

  // --- the assistant -------------------------------------------------------------
  //
  // **ASKED OVER THE EVENT MESH, FROM THE PAGE**, as `changi-terminal-demo` asks it
  // (`assistant-direct-to-mesh`). The broker session opens the first time the panel checks, so a
  // reader who never opens the panel never loads the broker client.
  const assistant = createAssistantPanel({
    doc: document,
    client: createAssistantClient({
      settings: assistantSettings(),
      nowMs: () => Date.now(),
      schedule: (fn, ms) => window.setTimeout(fn, ms),
      cancel: (handle) => window.clearTimeout(handle),
      // A fresh id per question; the response topic is shared, so it is what keeps one reader's
      // answer off another's screen. `randomUUID` needs a secure context, which a served page is.
      newId: () => `szs-${globalThis.crypto?.randomUUID?.()
        ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`}`,
    }),
    onClose: () => {
      shell.navbar.setAssistantOpen(false);
      shell.navbar.askControl.focus();
    },
  });
  shell.dock.appendChild(assistant.element);

  /** Opens or closes the assistant panel. */
  function toggleAssistant() {
    if (assistant.isOpen()) {
      assistant.close();
      return;
    }
    assistant.setContext(assistantContextOf(selection, store, currentSourceWord()));
    assistant.open();
    shell.navbar.setAssistantOpen(true);
  }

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
    // ONE TRANSPORT FOR BOTH SOURCES: the API judges both, and this names which to read.
    return createApiTransport({
      bus,
      base: API_BASE,
      source: mode,
      schedule: (fn, ms) => window.setTimeout(fn, ms),
      cancel: (handle) => window.clearTimeout(handle),
      nowMs: () => Date.now(),
      // A WRITE CARRIES THE READER'S TOKEN when there is a sign-in; the API verifies it.
      bearer: auth ? () => auth.bearer() : undefined,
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
        + 'is a reading. The other source is still available from the session menu.';
      // NOT BEHIND A CONTROL. The reason the screen has nothing is the one thing a reader
      // must not have to ask for, and a blank screen and a quiet estate look identical.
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
          shell.setSource(framedSentence(description));
          schedulePaint();
        },
        onDescribe: (registry) => store.describe(registry),
      });
    }

    // NO TIMER IN EITHER MODE. Reports arrive because the API's generator or a device
    // published one; nothing in the browser decides when.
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
    dashboard: mountDashboard,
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
        nowMs: () => sourceNowMs(),
        selection: () => selection,
        select: (patch) => go(patch),
        onOnboard: (campusId) => openOnboarding(campusId),
        send: (name, args) => send(name, args),
        // WHETHER THE BOARD CAN DO ANYTHING, decided here where the mode is known. The view
        // renders what it is handed and never asks which source it is looking at.
        boardAllowed: () => modeChoice(selection.mode).board,
        // THE WORD THE CLOCK LINE STATES, for a report that leaves the application.
        sourceLabel: () => currentSourceWord(),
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

  /**
   * The data source's word, with the stream's state after it, as the clock line states it.
   * @returns {string} the word
   */
  function currentSourceWord() {
    return source
      ? sourceWord({
        mode: source.mode,
        connected: source.connected,
        reported: store.stream().reported,
        host: source.host ?? null,
      })
      : sourceWord({
        mode: selection.mode, connected: false, reported: false, host: null,
      });
  }

  /**
   * The session menu's sentence: the API's own account, with the stream's state in front.
   * @param {object} description the transport's description
   * @returns {string} the sentence
   */
  function framedSentence(description) {
    return sourceSentence({
      mode: description.mode,
      connected: description.connected,
      reported: store.stream().reported,
      host: description.host ?? null,
      depth: null,
      served: description.sourceLine,
    });
  }

  /** Repaints whatever is mounted, plus the frame. */
  function repaint() {
    // Asked for, not remembered — see the note where the source line is set below.
    source = transport ? transport.describe() : source;
    const now = sourceNowMs();
    const counts = store.counts(now);
    // EACH FIGURE AND WHAT IT IS MADE OF, from the same partition, so the list a presenter
    // opens under a figure always holds exactly that many items.
    shell.navbar.setCounts(counts, tallyLists({ store, now, go }));
    shell.sidebar.setCounts(counts);
    // WHAT THE PRODUCT BORROWED, AND UNDER WHAT LICENCE. A legal obligation, not a caption.
    shell.setCredits(SOURCE_CREDITS);
    shell.setPlace(placeOf(selection, store, go));
    // **THE CLOCK LINE MUST NOT CLAIM A MULTIPLIER IN A MODE THAT HAS NONE.** The
    // demonstration runs sixty times faster than real time and says so, which is honest. The
    // live feed runs at real time, and a footer reading "60x real time" under it would be a
    // false statement about the delivered system printed on every screen — the precise thing
    // the disclosure discipline exists to prevent, arriving through a shared helper.
    //
    // **AND IT LEADS WITH THE DATA SOURCE.** The word — Demo, or Live and its host — is the
    // part of rule 1 that is on screen without interaction and in every screenshot, now that
    // the chip has gone. The full sentence is under the control in the session menu.
    const speed = source?.canSetSpeed === false ? 1 : (transport?.clock ? transport.clock().speed : 1);
    const word = currentSourceWord();
    shell.setStamp(
      `${word} · ${formatDemoClock(new Date(now), speed, false)}`
      + ` · ${formatInterval(config.intervalMs)}`,
    );
    // **THE SOURCE LINE IS ASKED FOR, NOT REMEMBERED.** An earlier draft cached whatever
    // the transport last announced, and the footer went on saying "waiting for the first
    // report" after twenty reports had arrived — the disclosure describing a state the
    // application had left. A sentence that has quietly become false is worse than no
    // sentence, so it is recomposed on every repaint from the transport's own account.
    shell.setFailure(sourceFailure);
    if (!sourceFailure && source) shell.setSource(framedSentence(source));
    if (assistant.isOpen()) assistant.setContext(assistantContextOf(selection, store, word));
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
      command({ name, args, actor: ACTOR, at: sourceNowMs() }),
    );
    // **A SCHOOL ONBOARDED ON STAGE IS DESCRIBED THE MOMENT IT EXISTS.** The transport hands
    // the new registry back on the verdict; the store learns of it here, through the same
    // call the schools installed at boot came through, so its site plan draws in the same
    // frame as its row rather than after its first report.
    if (verdict?.registry) store.describe(verdict.registry);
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

  // --- go ------------------------------------------------------------------------
  shell.navbar.setMode(selection.mode);
  // WHO IS SIGNED IN, in the session menu, when there is a login at all.
  if (auth) {
    const who = auth.profile();
    shell.navbar.setIdentity({
      name: who.email || who.username || who.name || 'Signed in',
      onSignOut: () => auth.signOut(),
    });
  }
  shell.navbar.setTheme(theme.current());
  theme.onChange((next) => shell.navbar.setTheme(next));
  mount();
  useMode(selection.mode);

  window.addEventListener('beforeunload', () => {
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

/**
 * The tab's session storage, if this browser will give us any.
 * @returns {Storage|null} the storage, or null
 */
function safeSessionStorage() {
  try {
    const probe = window.sessionStorage;
    probe.getItem('szs.probe');
    return probe;
  } catch {
    return null;
  }
}

// **THE LOGIN GATE RUNS FIRST.** Nothing is built until the reader is signed in, or the API has
// said there is no login, or there is no API to ask. A reader sent to sign in never reaches
// `boot` on this page load; they reach it on the way back.
startAuth({
  base: API_BASE,
  origin: window.location.origin,
  nowMs: () => Date.now(),
  storage: safeSessionStorage(),
}).then(({ auth }) => boot(auth), (err) => {
  const root = document.getElementById('app');
  if (!root) return;
  const box = document.createElement('div');
  box.className = 'failure';
  const title = document.createElement('h2');
  title.textContent = 'Sign-in is not available';
  const detail = document.createElement('p');
  detail.textContent = String(err?.message ?? err);
  box.append(title, detail);
  root.replaceChildren(box);
});
