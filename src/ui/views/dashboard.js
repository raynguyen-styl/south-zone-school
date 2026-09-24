/**
 * dashboard.js — the island, the school, the block and the room, as four altitudes of one
 * selection, drawn flat.
 *
 * **THE BRIEF'S OWN SENTENCE IS THAT THEY ARE THE SAME MODEL AT DIFFERENT DISTANCES.**
 * Splitting them across tabs would make that a claim on a slide rather than something the
 * reader experiences, and it would force them to re-find their school after every move. So
 * there is one tab, one selection, and a breadcrumb in the band that says how they got here.
 *
 * **A PLAN, NOT A RENDER.** `brief.md Part 02 — Per-school digital twin scene` names the
 * floor plan first. A plan is what a facilities manager already reads, it draws on every
 * laptop the pitch might be given, and it has no camera to lose the reader's place. Every
 * thing on it is a real element with a word beside its colour.
 *
 * **LOOKING AT SOMETHING AND COMMITTING TO IT ARE TWO GESTURES.** Picking a thing's body
 * selects it and moves to it; the small inspect control beside its name opens its detail in
 * the panel and leaves the altitude alone.
 *
 * **THE PLAN AND THE PANEL ARE TWO VIEWS OF ONE LIST.** Everything on the plan is also a row
 * beside it, cross-highlighted, and the panel cannot be hidden — a panel that can be hidden is
 * a list that can be lost. The panel's second tab is the control board, beside the place it
 * fires at.
 *
 * **NOTHING HERE JUDGES ANYTHING.** Every status is read from the store, which read it from
 * the platform, which decided it against the published thresholds. This module chooses
 * geometry and words.
 *
 * @module ui/views/dashboard
 */

import { crestUrl, monogram } from '../../data/crests.js';
import { isAuthored, isInstalled } from '../../data/packages/index.js';
import { CAMPUSES, campusById, planIdFor } from '../../data/roster.js';
import { sensorTypeById } from '../../data/taxonomy.js';
import {
  STATUS, STATUS_RANK, STATUS_WORDS, needsAttention, worst,
} from '../../platform/rollup.js';
import { reportsRemaining } from '../../platform/staleness.js';
import { ALTITUDE, altitudeOf } from '../../app/router.js';
import { buildEstatePlan } from '../plan/estatePlan.js';
import { buildSitePlan } from '../plan/sitePlan.js';
import { buildFloorPlan, levelsOf } from '../plan/floorPlan.js';
import { buildRoomPlan } from '../plan/roomPlan.js';
import { deviceDetail } from '../deviceDetail.js';
import { mountControlBoard } from '../controlBoard.js';

/** The panel's two tabs. The first is the default and is not written to the address. */
const PANEL_BOARD = 'board';

/**
 * Mounts the dashboard.
 *
 * @param {HTMLElement} host where it goes
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.store the store
 * @param {() => object} options.selection the current selection
 * @param {(patch: object) => void} options.select changes the selection
 * @param {(campusId: string) => void} options.onOnboard a school with no package was chosen
 * @param {(name: string, args: object) => Promise<object>} options.send sends a command
 * @param {() => boolean} options.boardAllowed whether the control board can do anything
 * @returns {object} the view
 */
export function mountDashboard(host, {
  doc, store, selection, select, onOnboard, send, boardAllowed = () => true,
}) {
  host.replaceChildren();
  host.classList.add('dashboard');

  const stage = doc.createElement('div');
  stage.className = 'dashboard__stage';
  host.appendChild(stage);

  // THE PROVENANCE OF WHAT IS DRAWN INSIDE A REAL OUTLINE. Not an attribution — that is in
  // the session menu — but the statement that the rooms, their use, their layout and their
  // sensors were generated. Rule 1, at the altitude where the generated thing is drawn. First
  // in the stage, so it is the first thing read and the plan sits under it.
  const credit = doc.createElement('p');
  credit.className = 'dashboard__credit';
  stage.appendChild(credit);

  // THE FLOOR PICKER IS HTML: real buttons, above the drawing, one per level, each carrying
  // its level's severity word. It exists only at the block altitude.
  const picker = doc.createElement('div');
  picker.className = 'floorPicker';
  picker.setAttribute('role', 'tablist');
  picker.setAttribute('aria-label', 'Levels');
  picker.hidden = true;
  stage.appendChild(picker);

  const planHost = doc.createElement('div');
  planHost.className = 'dashboard__plan';
  stage.appendChild(planHost);

  const panel = doc.createElement('aside');
  panel.className = 'dashboard__panel';
  panel.setAttribute('aria-label', 'What is here');
  host.appendChild(panel);

  const panelTabs = doc.createElement('div');
  panelTabs.className = 'dashboard__panelTabs';
  panelTabs.setAttribute('role', 'tablist');
  panel.appendChild(panelTabs);

  /**
   * One panel tab.
   * @param {string} label what it says
   * @param {string|null} id which panel it opens; null for the default
   * @param {string} hint what it is for
   * @returns {HTMLButtonElement} the tab
   */
  function panelTab(label, id, hint) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'dashboard__panelTab';
    button.setAttribute('role', 'tab');
    button.dataset.panel = id ?? 'places';
    button.textContent = label;
    button.title = hint;
    button.addEventListener('click', () => select({ panel: id }));
    panelTabs.appendChild(button);
    return button;
  }
  const placesTab = panelTab('Places', null, 'What is at this altitude, worst first');
  const boardTab = panelTab('Control board', PANEL_BOARD, 'Fire any scenario the platform supports, at what is on screen');

  const panelBody = doc.createElement('div');
  panelBody.className = 'dashboard__panelBody';
  panel.appendChild(panelBody);

  /** The mounted board, kept across repaints so its target and its firing log survive. */
  let board = null;
  let boardWasAllowed = null;

  /** What the stage is currently drawing, so a repaint can tell a new place from new data. */
  let builtKey = null;
  /** @type {{element: Element, update: Function}|null} */
  let plan = null;

  /**
   * Draws a plan when the place changes and updates it in place when a report arrives.
   *
   * **BUILT ONCE PER PLACE, UPDATED ON EVERY REPORT.** Rebuilding forty rooms and their
   * labels ten times a minute is a plan that flickers and a focused room that loses its
   * focus. A severity changing is a colour and a word written onto elements that exist.
   *
   * @param {string} key what is being drawn
   * @param {() => {element: Element, update: Function}} build how to draw it fresh
   * @param {object} ctx what to update it with
   * @returns {void}
   */
  function draw(key, build, ctx) {
    if (key === builtKey && plan) {
      plan.update(ctx);
      return;
    }
    builtKey = key;
    plan = build();
    planHost.replaceChildren(plan.element);
  }

  // --- the four altitudes -----------------------------------------------------------

  /** Draws the island. */
  function renderEstate(s) {
    credit.textContent = '';
    picker.hidden = true;
    const known = new Set(store.schools());
    const rollUpOf = (id) => store.rollUp(id);
    draw(`estate:${[...known].sort().join(',')}`, () => buildEstatePlan({
      doc,
      schools: CAMPUSES,
      isOnboarded: (id) => known.has(id),
      rollUpOf,
      crestUrl,
      monogram,
      onOpen: (id) => {
        if (known.has(id)) {
          select({
            school: id, block: null, level: null, room: null, device: null, inspect: null,
          });
        } else onOnboard(id);
      },
      onInspect: (id) => select({ inspect: id }),
    }), { rollUpOf });

    // --- the panel ----------------------------------------------------------------
    const body = [];
    if (s.inspect && known.has(s.inspect)) {
      body.push(schoolDetail(doc, {
        campus: campusById(s.inspect),
        rolled: store.rollUp(s.inspect),
        registry: store.registryOf(s.inspect),
        onOpen: () => select({
          school: s.inspect, block: null, level: null, room: null, device: null, inspect: null,
        }),
        onClose: () => select({ inspect: null }),
      }));
    }

    const ranked = store.ranked();
    body.push(heading(doc, 'Needs attention', ranked.length === 0
      ? 'none reporting yet'
      : `${ranked.length} onboarded · ${CAMPUSES.length - ranked.length} not instrumented`));

    const list = doc.createElement('ol');
    list.className = 'rankList';
    for (const row of ranked) {
      const campus = campusById(row.campusId);
      const item = doc.createElement('li');
      item.className = 'rankList__item';
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'rankList__button';
      button.dataset.status = row.status;
      button.addEventListener('click', () => select({
        school: row.campusId, block: null, level: null, room: null, device: null,
      }));
      const devices = store.rollUp(row.campusId)?.school.devices;
      button.appendChild(text(doc, 'rankList__name', campus.name));
      button.appendChild(text(doc, 'rankList__word', STATUS_WORDS[row.status]));
      button.appendChild(text(
        doc,
        'rankList__detail',
        `Cluster ${campus.cluster}` + (devices ? ` · ${devices} devices` : ''),
      ));
      button.appendChild(text(doc, 'rankList__cluster', openCounts(row)));
      item.appendChild(button);
      item.appendChild(inspectButton(doc, campus.name, () => select({ inspect: row.campusId })));
      list.appendChild(item);
    }
    body.push(list);

    // The catalogue: real schools, under contract, carrying nothing — and something to do
    // about it. The school whose package is in the build is listed first and says so: it is
    // the one a presenter onboards on stage.
    const staged = (c) => {
      const plan = planIdFor(c.id);
      return Boolean(plan && isAuthored(plan) && !isInstalled(plan));
    };
    const others = CAMPUSES.filter((c) => !known.has(c.id))
      .sort((a, b) => Number(staged(b)) - Number(staged(a)));
    if (others.length > 0) {
      body.push(heading(doc, 'Under contract, not instrumented', String(others.length)));
      const grid = doc.createElement('div');
      grid.className = 'catalogue';
      for (const c of others) {
        const ready = staged(c);
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'catalogue__item';
        button.dataset.staged = String(ready);
        button.appendChild(text(doc, 'catalogue__name', c.name));
        button.appendChild(text(doc, 'catalogue__word', ready ? 'Staged' : 'Not instrumented'));
        button.appendChild(text(
          doc,
          'catalogue__sub',
          `Cluster ${c.cluster}` + (ready ? ' · packaged, ready to onboard' : ''),
        ));
        button.appendChild(text(doc, 'catalogue__detail', ready ? 'one click' : 'no device'));
        button.setAttribute('aria-label', `${c.name}, cluster ${c.cluster}. `
          + (ready ? 'Packaged and ready. Start onboarding.' : 'No device. Start onboarding.'));
        button.addEventListener('click', () => onOnboard(c.id));
        grid.appendChild(button);
      }
      body.push(grid);
    }
    panelBody.replaceChildren(...body);
  }

  /** Draws one school's site plan. */
  function renderSchool(s, registry, rolled) {
    picker.hidden = true;
    credit.textContent = registry.provenance;
    const statusOf = (blockId) => rolled.blocks.get(blockId) ?? null;
    draw(`school:${s.school}`, () => buildSitePlan({
      doc,
      registry,
      statusOf,
      selectedBlock: s.block,
      onOpen: (blockId) => select({
        block: blockId, level: null, room: null, device: null, inspect: null,
      }),
      onInspect: (blockId) => select({ inspect: blockId }),
    }), { statusOf });

    const body = [];
    const inspected = registry.blocks.find((b) => b.id === s.inspect);
    if (inspected) {
      body.push(blockDetail(doc, {
        block: inspected,
        node: rolled.blocks.get(inspected.id),
        rooms: registry.rooms.filter((r) => r.blockId === inspected.id),
        rolled,
        onOpen: () => select({
          block: inspected.id, level: null, room: null, device: null, inspect: null,
        }),
        onClose: () => select({ inspect: null }),
      }));
    }
    body.push(heading(
      doc,
      'Blocks',
      `${registry.blocks.length} · ${rolled.school.rooms} rooms · ${rolled.school.devices} devices`,
    ));
    body.push(blockList(doc, { registry, rolled, select }));
    panelBody.replaceChildren(...body);
  }

  /** Draws one level of one block. */
  function renderBlock(s, registry, rolled) {
    const block = registry.blocks.find((b) => b.id === s.block);
    if (!block) {
      select({ block: null, level: null, room: null, device: null });
      return;
    }
    credit.textContent = registry.provenance;
    const statusOf = (roomId) => rolled.rooms.get(roomId) ?? null;
    const level = levelOf(s, registry, block);
    const rooms = registry.rooms.filter((r) => r.blockId === block.id && r.level === level);
    const outline = registry.footprint.outlines[block.outline];
    const courtyard = (registry.footprint.courtyards ?? []).find((court) => rooms.some((r) => r.hole
      && r.hole.length === court.length)) ?? null;

    // --- the floor picker ------------------------------------------------------------
    picker.hidden = false;
    picker.replaceChildren();
    for (const entry of levelsOf(block, registry.rooms, statusOf, worst)) {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'floorPicker__level';
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(entry.level === level));
      button.dataset.status = entry.status;
      button.dataset.level = String(entry.level);
      const name = doc.createElement('span');
      name.className = 'floorPicker__name';
      name.textContent = `Level ${entry.level}`;
      const word = doc.createElement('span');
      word.className = 'floorPicker__word';
      word.textContent = STATUS_WORDS[entry.status];
      button.append(name, word);
      button.title = `${entry.rooms} rooms · ${STATUS_WORDS[entry.status]}`;
      button.addEventListener('click', () => select({
        level: String(entry.level), room: null, device: null, inspect: null,
      }));
      picker.appendChild(button);
    }

    draw(`block:${s.school}:${block.id}:${level}:${s.room ?? ''}:${s.inspect ?? ''}`, () => buildFloorPlan({
      doc,
      block,
      outline,
      courtyard,
      rooms,
      statusOf,
      selectedRoom: s.room,
      inspected: s.inspect,
      onOpen: (roomId) => select({ room: roomId, device: null, inspect: null }),
      onInspect: (roomId) => select({ inspect: roomId }),
    }), { statusOf });

    // --- the panel: every room on this level, worst first ------------------------------
    const body = [];
    const inspected = rooms.find((r) => r.id === s.inspect);
    if (inspected) {
      body.push(roomDetail(doc, {
        room: inspected,
        node: rolled.rooms.get(inspected.id),
        devices: registry.devices.filter((d) => d.roomId === inspected.id),
        store,
        onOpen: () => select({ room: inspected.id, device: null, inspect: null }),
        onClose: () => select({ inspect: null }),
        onInspectDevice: (id) => select({ room: inspected.id, device: id, inspect: id }),
      }));
    }
    const ordered = rooms
      .map((r) => ({ room: r, node: rolled.rooms.get(r.id) ?? null }))
      .sort((a, b) => rank(b.node?.status) - rank(a.node?.status)
        || (b.node?.critical ?? 0) - (a.node?.critical ?? 0)
        || a.room.label.localeCompare(b.room.label));
    const wrong = ordered.filter((x) => x.node && needsAttention(x.node.status)).length;
    body.push(heading(
      doc,
      `Rooms on Level ${level}`,
      ordered.length === 0
        ? 'none in the package'
        : `${ordered.length} · worst first` + (wrong === 0 ? '' : ` · ${wrong} need attention`),
    ));
    if (ordered.length > 0) {
      const list = doc.createElement('ul');
      list.className = 'roomList';
      for (const { room, node } of ordered) {
        const status = node?.status ?? (room.instrumented === false ? STATUS.NOT_INSTRUMENTED : STATUS.NO_DATA);
        const item = doc.createElement('li');
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'roomList__button';
        button.dataset.status = status;
        button.dataset.active = String(room.id === s.room || room.id === s.inspect);
        button.addEventListener('click', () => select({ room: room.id, device: null, inspect: null }));
        button.appendChild(text(doc, 'roomList__name', room.label));
        button.appendChild(text(doc, 'roomList__word', STATUS_WORDS[status]));
        button.appendChild(text(
          doc,
          'roomList__detail',
          `${node?.devices ? `${node.devices} devices` : 'no device'} · ${room.area} m²`,
        ));
        button.appendChild(text(doc, 'roomList__counts', node ? openCounts(node) : ''));
        item.appendChild(button);
        item.appendChild(inspectButton(doc, room.label, () => select({ inspect: room.id })));
        list.appendChild(item);
      }
      body.push(list);
    }
    panelBody.replaceChildren(...body);
  }

  /** Draws one room. */
  function renderRoom(s, registry) {
    const room = registry.rooms.find((r) => r.id === s.room);
    if (!room) {
      select({ room: null, device: null });
      return;
    }
    picker.hidden = true;
    credit.textContent = `${registry.provenance} The furniture and the position of each device `
      + 'are generated from the room’s kind and shape.';
    const devices = registry.devices.filter((d) => d.roomId === room.id);
    const corridor = registry.rooms.find((r) => r.blockId === room.blockId && r.level === room.level
      && r.kind === 'corridor' && r.id !== room.id) ?? null;
    const readingOf = (topic) => store.deviceAt(topic);
    const statusOf = (topic, type) => store.statusOf(topic, type);
    draw(`room:${s.school}:${room.id}:${s.device ?? ''}:${s.inspect ?? ''}`, () => buildRoomPlan({
      doc,
      room,
      corridor,
      devices,
      readingOf,
      statusOf,
      selectedDevice: s.device,
      inspected: s.inspect,
      onOpen: (id) => select({ device: id, inspect: null }),
      onInspect: (id) => select({ device: id, inspect: id }),
    }), { readingOf, statusOf });

    const body = [];
    body.push(heading(
      doc,
      room.label,
      devices.length === 0
        ? 'not instrumented'
        : `${devices.length} devices · ${room.kind.replace(/-/g, ' ')}`
          + (room.capacity ? ` · seats ${room.capacity}` : ''),
    ));
    if (devices.length === 0) {
      body.push(text(doc, 'empty', 'Not instrumented — phase one reached the spaces that drive the morning walk.'));
    }

    // **DETAIL FOR A DEVICE, WHATEVER ITS STATUS.** A product where only the broken things
    // can be examined cannot be examined before it breaks.
    const inspected = devices.find((d) => d.id === s.inspect);
    if (inspected) {
      body.push(deviceDetail({
        doc,
        store,
        device: inspected,
        room,
        block: registry.blocks.find((b) => b.id === inspected.blockId),
        send,
        canSilence: true,
        onClose: () => select({ inspect: null }),
      }));
    }

    if (devices.length > 0) {
      const list = doc.createElement('ul');
      list.className = 'deviceList';
      const rows = devices
        .map((d) => ({ device: d, status: store.statusOf(d.topic, d.type) }))
        .sort((a, b) => rank(b.status) - rank(a.status));
      for (const { device, status } of rows) {
        list.appendChild(deviceRow(doc, {
          device,
          status,
          store,
          selected: device.id === s.device,
          inspected: device.id === s.inspect,
          select,
        }));
      }
      body.push(list);
    }
    panelBody.replaceChildren(...body);
  }

  // --- the board -----------------------------------------------------------------------

  /** Mounts the board into the panel, once, and keeps it there until the tab changes. */
  function renderBoard() {
    const allowed = boardAllowed();
    if (!board || boardWasAllowed !== allowed) {
      boardWasAllowed = allowed;
      board = mountControlBoard({
        doc,
        store,
        send,
        selection,
        onClose: () => select({ panel: null }),
        inert: allowed ? null : 'The control board drives the in-browser generator. In this data '
          + 'source the readings come from the API, so there is nothing here to drive. Every '
          + 'scenario is shown; none can fire.',
      });
    }
    if (panelBody.firstChild !== board || panelBody.childElementCount !== 1) {
      panelBody.replaceChildren(board);
    }
  }

  // --- the repaint ---------------------------------------------------------------------

  /** Redraws whichever altitude is selected. */
  function render() {
    const s = selection();
    const onBoard = s.panel === PANEL_BOARD;
    placesTab.setAttribute('aria-selected', String(!onBoard));
    placesTab.dataset.active = String(!onBoard);
    boardTab.setAttribute('aria-selected', String(onBoard));
    boardTab.dataset.active = String(onBoard);
    if (!onBoard) board = null;

    try {
      const altitude = altitudeOf(s);
      const registry = s.school ? store.registryOf(s.school) : null;
      if (altitude !== ALTITUDE.ESTATE && !registry) {
        picker.hidden = true;
        credit.textContent = '';
        planHost.replaceChildren();
        builtKey = null;
        panelBody.replaceChildren(heading(doc, 'Nothing here yet', 'This school has not reported.'));
        return;
      }
      const rolled = registry ? store.rollUp(s.school) : null;

      if (altitude === ALTITUDE.ESTATE) renderEstate(s);
      else if (altitude === ALTITUDE.SCHOOL) renderSchool(s, registry, rolled);
      else if (altitude === ALTITUDE.BLOCK) renderBlock(s, registry, rolled);
      else renderRoom(s, registry);

      if (onBoard) renderBoard();
    } catch (err) {
      panelBody.replaceChildren(heading(doc, 'This altitude did not draw', String(err.message)));
    }
  }

  return {
    render,
    /** Releases nothing that the DOM does not release itself. */
    destroy() {
      host.classList.remove('dashboard');
    },
  };
}

/* ------------------------------------------------------------------ pieces */

/**
 * Which level of a block to draw.
 *
 * The address if it names a valid level, else the selected room's level, else level one.
 *
 * @param {object} s the selection
 * @param {object} registry the school
 * @param {object} block the block
 * @returns {number} the level
 */
export function levelOf(s, registry, block) {
  const room = s.room ? registry.rooms.find((r) => r.id === s.room) : null;
  if (room && room.blockId === block.id) return room.level;
  const asked = Number(s.level);
  if (Number.isInteger(asked) && asked >= 1 && asked <= block.floors) return asked;
  return 1;
}

/**
 * The blocks of a school, worst first.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the list
 */
function blockList(doc, { registry, rolled, select }) {
  const list = doc.createElement('ul');
  list.className = 'sectionList';
  const blocks = [...rolled.blocks.entries()].sort((a, b) => (
    b[1].critical - a[1].critical || b[1].stale - a[1].stale || b[1].warning - a[1].warning
  ));
  for (const [blockId, node] of blocks) {
    const block = registry.blocks.find((b) => b.id === blockId);
    const item = doc.createElement('li');
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'sectionList__button';
    button.dataset.status = node.status;
    button.addEventListener('click', () => select({
      block: blockId, level: null, room: null, device: null,
    }));
    button.appendChild(text(doc, 'sectionList__name', block.label));
    button.appendChild(text(doc, 'sectionList__word', STATUS_WORDS[node.status]));
    button.appendChild(text(
      doc,
      'sectionList__detail',
      `${block.floors} levels · ${node.rooms} rooms · ${node.devices} devices`,
    ));
    button.appendChild(text(doc, 'sectionList__counts', openCounts(node)));
    item.appendChild(button);
    item.appendChild(inspectButton(doc, block.label, () => select({ inspect: blockId })));
    list.appendChild(item);
  }
  return list;
}

/**
 * One device's row, with its reading, its limit and its reporting state.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the row
 */
function deviceRow(doc, { device, status, store, selected, inspected, select }) {
  const type = sensorTypeById(device.type);
  const held = store.deviceAt(device.topic);
  const item = doc.createElement('li');
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'deviceList__button';
  button.dataset.status = status;
  button.dataset.active = String(selected || inspected);
  button.addEventListener('click', () => select({ device: device.id, inspect: null }));

  button.appendChild(text(doc, 'deviceList__name', type.label));
  button.appendChild(text(doc, 'deviceList__measures', type.measures));

  const value = doc.createElement('span');
  value.className = 'deviceList__value';
  if (status === STATUS.STALE) {
    // NEVER A NUMBER. Not the last one in grey, not a zero.
    value.textContent = 'no reading';
    value.dataset.absent = 'true';
  } else if (!held || held.values === null) {
    value.textContent = 'no report yet';
    value.dataset.absent = 'true';
  } else {
    value.textContent = Object.entries(held.values)
      .map(([k, v]) => `${k.replace(/_/g, ' ')} ${typeof v === 'number' ? v.toFixed(type.dp) : v}`)
      .join(' · ');
  }
  button.appendChild(value);

  button.appendChild(text(doc, 'deviceList__word', STATUS_WORDS[status]));

  const reporting = doc.createElement('span');
  reporting.className = 'deviceList__reporting';
  if (status === STATUS.STALE) {
    reporting.textContent = `${held?.missedReports ?? 0} consecutive reports missed — the `
      + 'platform is blind in this room';
  } else if (held) {
    const left = reportsRemaining(device.type, held.missedReports);
    reporting.textContent = held.missedReports > 0
      ? `${held.missedReports} missed · ${left} before it is declared silent`
      : `reports every ${Math.round(type.expectedIntervalMs / 60000)} min`;
  } else {
    reporting.textContent = 'has not reported yet';
  }
  button.appendChild(reporting);

  if (selected && type.privacyNote) {
    button.appendChild(text(doc, 'deviceList__privacy', type.privacyNote));
  }

  item.appendChild(button);
  item.appendChild(inspectButton(doc, type.label, () => select({ inspect: device.id })));
  return item;
}

/**
 * The inspect control, for a row in a list — the same gesture the plan offers.
 * @param {Document} doc the document
 * @param {string} what the thing it inspects, for a screen reader
 * @param {() => void} onInspect what to do
 * @returns {HTMLElement} the control
 */
function inspectButton(doc, what, onInspect) {
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'inspectButton';
  button.textContent = 'i';
  button.setAttribute('aria-label', `What is in ${what}`);
  button.title = `What is in ${what}`;
  button.addEventListener('click', onInspect);
  return button;
}

/**
 * One school's detail, at the island. Inspected, not entered.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the card
 */
function schoolDetail(doc, { campus, rolled, registry, onOpen, onClose }) {
  const status = rolled?.school.status ?? STATUS.NO_DATA;
  const card = doc.createElement('section');
  card.className = 'detail';
  card.dataset.status = status;

  const head = doc.createElement('header');
  head.className = 'detail__head';
  const title = doc.createElement('h3');
  title.className = 'detail__title';
  title.textContent = campus.name;
  head.append(title, closeButton(doc, campus.name, onClose));
  card.appendChild(head);

  card.appendChild(text(doc, 'detail__where', `Cluster ${campus.cluster} · ${campus.address}`));
  card.appendChild(text(doc, 'detail__word', STATUS_WORDS[status]));

  if (rolled) {
    // ZERO IS SUPPRESSED, NOT PRINTED. A school with nothing open says so in words.
    card.appendChild(text(doc, 'detail__reading', openCounts(rolled.school) || 'nothing open'));
    card.appendChild(text(
      doc,
      'detail__note',
      `${registry.blocks.length} blocks · ${rolled.school.rooms} rooms · `
      + `${rolled.school.devices} devices`,
    ));
  }

  card.appendChild(openButton(doc, 'Open its site plan', onOpen));
  return card;
}

/**
 * One block's detail, inside a school. Every level, including the quiet ones.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the card
 */
function blockDetail(doc, { block, node, rooms, rolled, onOpen, onClose }) {
  const card = doc.createElement('section');
  card.className = 'detail';
  card.dataset.status = node?.status ?? STATUS.NO_DATA;

  const head = doc.createElement('header');
  head.className = 'detail__head';
  const title = doc.createElement('h3');
  title.className = 'detail__title';
  title.textContent = block.label;
  head.append(title, closeButton(doc, block.label, onClose));
  card.appendChild(head);

  card.appendChild(text(doc, 'detail__word', STATUS_WORDS[node?.status ?? STATUS.NO_DATA]));
  card.appendChild(text(
    doc,
    'detail__where',
    `${block.floors} levels · ${node?.rooms ?? rooms.length} rooms · ${node?.devices ?? 0} devices`,
  ));

  const byLevel = new Map();
  for (const room of rooms) {
    const n = rolled.rooms.get(room.id);
    const level = byLevel.get(room.level) ?? { rooms: 0, worst: STATUS.NO_DATA };
    level.rooms += 1;
    if (n && rank(n.status) > rank(level.worst)) level.worst = n.status;
    byLevel.set(room.level, level);
  }
  const list = doc.createElement('dl');
  list.className = 'detail__limits';
  for (const level of [...byLevel.keys()].sort((a, b) => a - b)) {
    const l = byLevel.get(level);
    const dt = doc.createElement('dt');
    dt.textContent = `Level ${level}`;
    const dd = doc.createElement('dd');
    dd.textContent = `${l.rooms} rooms · ${STATUS_WORDS[l.worst]}`;
    list.append(dt, dd);
  }
  card.appendChild(list);

  card.appendChild(openButton(doc, 'Open its floor plan', onOpen));
  return card;
}

/**
 * One room's detail, from the floor plan.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the card
 */
function roomDetail(doc, { room, node, devices, store, onOpen, onClose, onInspectDevice }) {
  const card = doc.createElement('section');
  card.className = 'detail';
  card.dataset.status = node?.status ?? STATUS.NO_DATA;

  const head = doc.createElement('header');
  head.className = 'detail__head';
  const title = doc.createElement('h3');
  title.className = 'detail__title';
  title.textContent = room.label;
  head.append(title, closeButton(doc, room.label, onClose));
  card.appendChild(head);

  card.appendChild(text(doc, 'detail__word', STATUS_WORDS[node?.status ?? STATUS.NO_DATA]));
  card.appendChild(text(
    doc,
    'detail__where',
    `Level ${room.level} · ${room.kind.replace(/-/g, ' ')} · ${room.area} m²`
    + (room.capacity ? ` · seats ${room.capacity}` : ''),
  ));

  if (devices.length === 0) {
    card.appendChild(text(
      doc,
      'empty',
      'Not instrumented — phase one reached the spaces that drive the morning walk.',
    ));
  } else {
    const list = doc.createElement('ul');
    list.className = 'deviceList deviceList--compact';
    for (const device of devices) {
      list.appendChild(deviceRow(doc, {
        device,
        status: store.statusOf(device.topic, device.type),
        store,
        selected: false,
        inspected: false,
        select: () => onInspectDevice(device.id),
      }));
    }
    card.appendChild(list);
  }

  card.appendChild(openButton(doc, 'Open this room', onOpen));
  return card;
}

/** @param {Document} doc the document @param {string} what it closes @param {() => void} onClose what to do @returns {HTMLElement} the control */
function closeButton(doc, what, onClose) {
  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'detail__close';
  close.textContent = 'Close';
  close.setAttribute('aria-label', `Close the detail of ${what}`);
  close.addEventListener('click', onClose);
  return close;
}

/** @param {Document} doc the document @param {string} label what it says @param {() => void} onOpen what to do @returns {HTMLElement} the control */
function openButton(doc, label, onOpen) {
  const open = doc.createElement('button');
  open.type = 'button';
  open.className = 'linkButton detail__open';
  open.textContent = label;
  open.addEventListener('click', onOpen);
  return open;
}

/**
 * A panel heading: a label and its figure, on one line.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} note its figure
 * @returns {HTMLElement} the block
 */
function heading(doc, title, note) {
  const box = doc.createElement('div');
  box.className = 'panelHeading';
  const h = doc.createElement('h2');
  h.textContent = title;
  box.appendChild(h);
  if (note) {
    const p = doc.createElement('p');
    p.textContent = note;
    box.appendChild(p);
  }
  return box;
}

/**
 * What is open against a roll-up node, in the fewest words. Zero is suppressed.
 * @param {{critical: number, stale: number, warning: number}} node the counts
 * @returns {string} the figure
 */
function openCounts(node) {
  return [
    node.critical ? `${node.critical} crit` : null,
    node.stale ? `${node.stale} stale` : null,
    node.warning ? `${node.warning} warning` : null,
  ].filter(Boolean).join(' · ') || 'nothing open';
}

/** @param {Document} doc the document @param {string} className the class @param {string} content the text @returns {HTMLElement} the span */
function text(doc, className, content) {
  const el = doc.createElement('span');
  el.className = className;
  el.textContent = content;
  return el;
}

/** How a status orders in a list. Worst first, from the roll-up's own ordering. */
function rank(status) {
  return STATUS_RANK[status] ?? -1;
}
