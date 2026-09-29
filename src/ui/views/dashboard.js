/**
 * dashboard.js — the island, the school, the block and the room, as four altitudes of one
 * selection, drawn flat.
 *
 * **THE BRIEF'S OWN SENTENCE IS THAT THEY ARE THE SAME MODEL AT DIFFERENT DISTANCES.**
 * Splitting them across tabs would make that a claim on a slide rather than something the
 * reader experiences, and it would force them to re-find their school after every move. So
 * there is one tab, one selection, a breadcrumb in the band that says how they got here — and
 * a zoom between altitudes, so the reader watches the distance change rather than being told.
 *
 * **A PLAN, NOT A RENDER.** `brief.md Part 02 — Per-school digital twin scene` names the
 * floor plan first. A plan is what a facilities manager already reads, it draws on every
 * laptop the pitch might be given, and it has no camera to lose the reader's place.
 *
 * **ACTIVATING A THING OPENS IT.** A school, a block, a room, a device and every row in the
 * panel do one thing when activated. The panel opens with a summary of the place on screen,
 * so everything an inspect card used to say is one glance away without a second gesture.
 *
 * **THE PLAN AND THE PANEL ARE TWO VIEWS OF ONE LIST.** The plan carries status as colour,
 * counts as badges and names on hover; the panel, which cannot be hidden, carries every one
 * of those things as a row with its severity word. The panel's second tab is the control
 * board, beside the place it fires at.
 *
 * **NOTHING HERE JUDGES ANYTHING.** Every status is read from the store, which read it from
 * the platform, which decided it against the published thresholds. This module chooses
 * geometry and words.
 *
 * @module ui/views/dashboard
 */

import { crestUrl, monogram } from '../../data/crests.js';
import { isInstalled } from '../../data/packages/index.js';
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
import { badgeRow, countsInWords } from '../plan/markers.js';
import { animateChange, reducedMotion, relativeRect } from '../plan/motion.js';
import { deviceDetail } from '../deviceDetail.js';
import { deviceEditor } from '../deviceEditor.js';
import { carriesType, devicePalette, typeOfDrop } from '../devicePalette.js';
import { mountControlBoard } from '../controlBoard.js';

/** The panel's two tabs. The first is the default and is not written to the address. */
const PANEL_BOARD = 'board';

/** How deep each altitude is, so a change of place knows whether it zooms in or out. */
const DEPTH = Object.freeze({
  [ALTITUDE.ESTATE]: 0,
  [ALTITUDE.SCHOOL]: 1,
  [ALTITUDE.BLOCK]: 2,
  [ALTITUDE.ROOM]: 3,
});

/**
 * Which thing one altitude down a place names, at a given altitude.
 * @param {string} altitude the altitude being looked at
 * @param {object} place the place
 * @returns {string|null} the identifier of the thing drawn at that altitude
 */
function childAt(altitude, place) {
  if (altitude === ALTITUDE.ESTATE) return place.school;
  if (altitude === ALTITUDE.SCHOOL) return place.block;
  if (altitude === ALTITUDE.BLOCK) return place.room;
  return null;
}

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

  // THE FLOOR PICKER IS HTML: real buttons, above the drawing, one per level, each carrying
  // its level's badges. It exists only at the block altitude.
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

  /** What the stage is drawing: its key, the plan, its wrapper and the place it shows. */
  let current = null;
  /** The plan on its way out, while its animation runs. */
  let leaving = null;

  /**
   * The device editor open in a room's panel, if any: its room, the device it edits (null to
   * add one) and its form. Held here so it outlives the repaints a report brings.
   * @type {{roomId: string, deviceId: string|null, element: HTMLElement}|null}
   */
  let editor = null;
  /** The removal waiting for confirmation, and the refusal if one came back. */
  let confirming = null;
  /**
   * What the last fit from the palette said, and the place it was said at — so the sentence
   * stays under the palette through the repaints a report brings, and not anywhere else.
   * @type {{place: string, text: string, refused: boolean}|null}
   */
  let fitNote = null;
  /** The room a drag is over, marked on the plan while it is. */
  let dropRoom = null;

  /** @returns {string} the place a fit note belongs to */
  const placeKey = () => {
    const s = selection();
    return [s.school, s.block, levelKey(s), s.room].join(':');
  };
  /** @param {object} s the selection @returns {string} its level, as the plan shows it */
  const levelKey = (s) => String(s.level ?? '');

  // --- fitting a device by dropping a type onto a room ----------------------------------
  //
  // **ONE LISTENER ON THE STAGE, NOT ONE PER ROOM.** The plan is redrawn when a report lands,
  // and the badge overlay sits above the drawing in pixels; asking the document what is under
  // the pointer finds the room whatever is on top of it.

  /**
   * The room a drop at a point would fit, or null.
   * @param {DragEvent} event the drag
   * @returns {{roomId: string, node: Element|null}|null} the room, and the drawing to mark
   */
  function roomUnder(event) {
    const s = selection();
    if (!s.school) return null;
    const altitude = altitudeOf(s);
    if (altitude === ALTITUDE.ROOM && s.room) return { roomId: s.room, node: planHost };
    if (altitude !== ALTITUDE.BLOCK) return null;
    const hit = doc.elementsFromPoint(event.clientX, event.clientY)
      .map((el) => el.closest?.('[data-room]'))
      .find((el) => el && planHost.contains(el));
    return hit ? { roomId: hit.getAttribute('data-room'), node: hit } : null;
  }

  /**
   * Marks, or stops marking, the room a drag is over.
   * @param {{roomId: string, node: Element|null}|null} next the room
   * @returns {void}
   */
  function markDrop(next) {
    if (dropRoom?.node === next?.node) return;
    dropRoom?.node?.removeAttribute('data-drop');
    dropRoom = next;
    dropRoom?.node?.setAttribute('data-drop', 'true');
  }

  planHost.addEventListener('dragover', (event) => {
    if (!carriesType(event.dataTransfer)) return;
    const target = roomUnder(event);
    markDrop(target);
    if (!target) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  planHost.addEventListener('dragleave', (event) => {
    if (!planHost.contains(event.relatedTarget)) markDrop(null);
  });
  planHost.addEventListener('drop', (event) => {
    const target = roomUnder(event);
    const type = typeOfDrop(event.dataTransfer);
    markDrop(null);
    if (!target || !type) return;
    event.preventDefault();
    fit(target.roomId, type);
  });

  /**
   * Fits a sensor type to a room: the room panel's own add, with no label and the defaults.
   * @param {string} roomId the room
   * @param {string} type the sensor type
   * @returns {Promise<void>} once the platform has answered
   */
  async function fit(roomId, type) {
    const s = selection();
    const place = placeKey();
    const registry = store.registryOf(s.school);
    const room = registry?.rooms.find((r) => r.id === roomId);
    const label = sensorTypeById(type).label;
    let verdict;
    try {
      verdict = await send('addDevice', { campusId: s.school, roomId, type });
    } catch (err) {
      verdict = { ok: false, sentence: `That device could not be sent: ${err.message}` };
    }
    fitNote = verdict?.ok
      ? { place, text: `Fitted a ${label.toLowerCase()} to ${room?.label ?? roomId}. It has no report yet.`, refused: false }
      : { place, text: verdict?.sentence ?? 'That device was not accepted.', refused: true };
    // AT A ROOM, THE NEW DEVICE IS SELECTED, so its detail — no report yet — is what is read.
    if (verdict?.ok && altitudeOf(s) === ALTITUDE.ROOM && verdict.device) {
      select({ device: verdict.device.id, inspect: null });
      return;
    }
    render();
  }

  /**
   * The palette for the place on screen.
   * @param {object|null} room the room at room altitude, else null
   * @param {ReadonlyArray<string>} installed the types that room holds
   * @returns {HTMLElement} the palette
   */
  function palette(room, installed) {
    const note = fitNote && fitNote.place === placeKey() ? fitNote : null;
    return devicePalette(doc, {
      room,
      installed,
      note,
      onFit: (type) => fit(room.id, type),
    });
  }

  /**
   * Removes a plan and stops its overlay following the window.
   * @param {object|null} drawn what was drawn
   * @returns {void}
   */
  function discard(drawn) {
    if (!drawn) return;
    drawn.wrap.remove();
    drawn.plan.destroy?.();
  }

  /**
   * How to move from one place to the next: zoom in, zoom out, or cross-fade.
   * @param {object} before what was drawn
   * @param {object} after what is being drawn
   * @returns {object} the motion
   */
  function motionFor(before, after) {
    // The wrapper's box, not the host's: the wrapper is what the transforms move, and it
    // stops where the panel begins.
    const box = after.wrap.getBoundingClientRect();
    const size = { w: box.width, h: box.height };
    const fade = { direction: 'fade', rect: null, stage: size };
    const from = DEPTH[before.place.altitude];
    const to = DEPTH[after.place.altitude];
    if (from === to) return fade;
    // In: the thing opened, as it was drawn in the plan being left. Out: the place just left,
    // as it is drawn in the plan arriving.
    const target = to > from
      ? before.plan.targetOf?.(childAt(before.place.altitude, after.place))
      : after.plan.targetOf?.(childAt(after.place.altitude, before.place));
    if (!target) return fade;
    return {
      direction: to > from ? 'in' : 'out',
      rect: relativeRect(target.getBoundingClientRect(), box),
      stage: size,
    };
  }

  /**
   * Draws a plan when the place changes and updates it in place when a report arrives.
   *
   * **BUILT ONCE PER PLACE, UPDATED ON EVERY REPORT.** Rebuilding forty rooms ten times a
   * minute is a plan that flickers and a focused room that loses its focus. A severity
   * changing is a colour and a badge written onto elements that exist.
   *
   * @param {string} key what is being drawn
   * @param {object} place the altitude and the identifiers it was drawn for
   * @param {() => object} build how to draw it fresh
   * @param {object} ctx what to update it with
   * @returns {void}
   */
  function draw(key, place, build, ctx) {
    if (current && key === current.key) {
      current.plan.update(ctx);
      return;
    }
    // A change arriving mid-zoom finishes the last one at once.
    discard(leaving);
    leaving = null;

    const plan = build();
    const wrap = doc.createElement('div');
    wrap.className = 'dashboard__planWrap';
    wrap.appendChild(plan.element);
    planHost.appendChild(wrap);
    plan.mount?.();

    const before = current;
    current = {
      key, plan, wrap, place,
    };
    if (!before) return;
    if (reducedMotion(doc.defaultView)) {
      discard(before);
      return;
    }
    before.wrap.dataset.leaving = 'true';
    leaving = before;
    animateChange({ outgoing: before.wrap, incoming: wrap, ...motionFor(before, current) })
      .then(() => {
        if (leaving === before) leaving = null;
        discard(before);
      });
  }

  /** Clears the stage, for when there is nothing to draw. */
  function clear() {
    discard(leaving);
    discard(current);
    leaving = null;
    current = null;
    planHost.replaceChildren();
  }

  // --- the four altitudes -----------------------------------------------------------

  /** Draws the island. */
  function renderEstate() {
    picker.hidden = true;
    const known = new Set(store.schools());
    const rollUpOf = (id) => store.rollUp(id);
    draw(`estate:${[...known].sort().join(',')}`, { altitude: ALTITUDE.ESTATE }, () => buildEstatePlan({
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
    }), { rollUpOf });

    // --- the panel ----------------------------------------------------------------
    const body = [];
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
        school: row.campusId, block: null, level: null, room: null, device: null, inspect: null,
      }));
      const devices = store.rollUp(row.campusId)?.school.devices;
      button.appendChild(crest(doc, campus, 'rankList__crest'));
      button.appendChild(text(doc, 'rankList__name', campus.name));
      button.appendChild(text(doc, 'rankList__word', STATUS_WORDS[row.status]));
      button.appendChild(text(
        doc,
        'rankList__detail',
        `Cluster ${campus.cluster}` + (devices ? ` · ${devices} devices` : ''),
      ));
      button.appendChild(text(doc, 'rankList__cluster', openCounts(row)));
      item.appendChild(button);
      list.appendChild(item);
    }
    body.push(list);

    // The catalogue: real schools, under contract, carrying nothing — and something to do
    // about it. The school whose floor plan file is prepared is listed first and says so: it
    // is the one a presenter onboards on stage.
    const staged = (c) => {
      const plan = planIdFor(c.id);
      return Boolean(plan && !isInstalled(plan));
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
        button.appendChild(crest(doc, c, 'catalogue__crest'));
        button.appendChild(text(doc, 'catalogue__name', c.name));
        button.appendChild(text(doc, 'catalogue__word', ready ? 'Staged' : 'Not instrumented'));
        button.appendChild(text(
          doc,
          'catalogue__sub',
          `Cluster ${c.cluster}` + (ready ? ' · floor plan prepared' : ''),
        ));
        button.appendChild(text(doc, 'catalogue__detail', ready ? 'one file' : 'no device'));
        button.setAttribute('aria-label', `${c.name}, cluster ${c.cluster}. `
          + (ready ? 'Floor plan prepared. Start onboarding.' : 'No device. Start onboarding.'));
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
    const statusOf = (blockId) => rolled.blocks.get(blockId) ?? null;
    draw(`school:${s.school}`, { altitude: ALTITUDE.SCHOOL, school: s.school }, () => buildSitePlan({
      doc,
      registry,
      statusOf,
      onOpen: (blockId) => select({
        block: blockId, level: null, room: null, device: null, inspect: null,
      }),
    }), { statusOf });

    const campus = campusById(s.school);
    const body = [placeCard(doc, {
      campus,
      title: campus.name,
      where: `Cluster ${campus.cluster} · ${campus.address}`,
      node: rolled.school,
      note: `${registry.blocks.length} blocks · ${rolled.school.rooms} rooms · `
        + devicesPhrase(rolled.school.devices),
    })];
    body.push(heading(
      doc,
      'Blocks',
      `${registry.blocks.length} · worst first`,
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
      button.append(name, badgeRow(doc, entry));
      const open = countsInWords(entry);
      button.setAttribute('aria-label', `Level ${entry.level}. ${STATUS_WORDS[entry.status]}`
        + `${open ? `: ${open}` : ''}. ${entry.rooms} rooms.`);
      button.title = `${entry.rooms} rooms · ${STATUS_WORDS[entry.status]}`;
      button.addEventListener('click', () => select({
        level: String(entry.level), room: null, device: null, inspect: null,
      }));
      picker.appendChild(button);
    }

    draw(
      `block:${s.school}:${block.id}:${level}`,
      {
        altitude: ALTITUDE.BLOCK, school: s.school, block: block.id, level,
      },
      () => buildFloorPlan({
        doc,
        block,
        outline,
        courtyard,
        rooms,
        statusOf,
        onOpen: (roomId) => select({ room: roomId, device: null, inspect: null }),
      }),
      { statusOf },
    );

    // --- the panel: the block, then every room on this level, worst first ---------------
    const node = rolled.blocks.get(block.id) ?? null;
    const body = [placeCard(doc, {
      title: block.label,
      where: `${block.floors} levels · Level ${level} on screen`,
      node,
      note: node ? `${node.rooms} rooms · ${devicesPhrase(node.devices)}` : '',
    }), palette(null, [])];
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
      for (const { room, node: roomNode } of ordered) {
        const status = roomNode?.status ?? (room.instrumented === false ? STATUS.NOT_INSTRUMENTED : STATUS.NO_DATA);
        const item = doc.createElement('li');
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'roomList__button';
        button.dataset.status = status;
        button.dataset.room = room.id;
        button.dataset.active = String(room.id === s.room);
        button.addEventListener('click', () => select({ room: room.id, device: null, inspect: null }));
        button.appendChild(text(doc, 'roomList__name', room.label));
        button.appendChild(text(doc, 'roomList__word', STATUS_WORDS[status]));
        button.appendChild(text(
          doc,
          'roomList__detail',
          `${roomNode?.devices ? `${roomNode.devices} devices` : 'no device'} · ${room.area} m²`,
        ));
        button.appendChild(text(doc, 'roomList__counts', roomNode ? openCounts(roomNode) : ''));
        item.appendChild(button);
        list.appendChild(item);
      }
      body.push(list);
    }
    panelBody.replaceChildren(...body);
  }

  /** Draws one room. */
  function renderRoom(s, registry, rolled) {
    const room = registry.rooms.find((r) => r.id === s.room);
    if (!room) {
      select({ room: null, device: null });
      return;
    }
    picker.hidden = true;
    const devices = registry.devices.filter((d) => d.roomId === room.id);
    // THE EDITOR BELONGS TO ONE ROOM, AND A PENDING REMOVAL TO ONE DEVICE.
    if (editor && editor.roomId !== room.id) editor = null;
    if (confirming && !devices.some((d) => d.id === confirming.deviceId)) confirming = null;

    const corridor = registry.rooms.find((r) => r.blockId === room.blockId && r.level === room.level
      && r.kind === 'corridor' && r.id !== room.id) ?? null;
    const readingOf = (topic) => store.deviceAt(topic);
    const statusOf = (topic, type) => store.statusOf(topic, type);
    draw(
      // THE ROOM'S DEVICES ARE PART OF WHAT IS DRAWN: one added or taken out redraws the plan.
      `room:${s.school}:${room.id}:${devices.map((d) => `${d.id}=${d.label ?? ''}`).join(',')}`,
      {
        altitude: ALTITUDE.ROOM, school: s.school, block: room.blockId, level: room.level, room: room.id,
      },
      () => buildRoomPlan({
        doc,
        room,
        corridor,
        devices,
        readingOf,
        statusOf,
        selectedDevice: s.device,
        onOpen: (id) => select({ device: id, inspect: null }),
      }),
      { readingOf, statusOf, selectedDevice: s.device },
    );

    // **WHILE THE READER IS TYPING, THE PANEL IS LEFT ALONE.** A report arrives every few
    // seconds; rebuilding the panel under a focused field would take the field away mid-word.
    if (editor?.element.contains(doc.activeElement)) return;

    const node = rolled.rooms.get(room.id) ?? null;
    const body = [placeCard(doc, {
      title: room.label,
      where: `Level ${room.level} · ${room.kind.replace(/-/g, ' ')} · ${room.area} m²`
        + (room.capacity ? ` · seats ${room.capacity}` : ''),
      node,
      quiet: devices.length === 0 ? 'Not instrumented' : null,
      note: devices.length === 0 ? 'No device is fitted in this room yet.' : devicesPhrase(devices.length),
    })];

    // THE PALETTE STAYS WHERE IT IS: above the detail a fit opens, so fitting one type does not
    // move the next one out from under the pointer.
    const installed = devices.map((d) => d.type);
    body.push(palette(room, installed));

    // **DETAIL FOR A DEVICE, WHATEVER ITS STATUS.** A product where only the broken things
    // can be examined cannot be examined before it breaks.
    const chosen = devices.find((d) => d.id === s.device);
    if (chosen) {
      body.push(deviceDetail({
        doc,
        store,
        device: chosen,
        room,
        block: registry.blocks.find((b) => b.id === chosen.blockId),
        send,
        canSilence: true,
        onClose: () => select({ device: null }),
      }));
    }

    body.push(heading(doc, 'Devices', devices.length === 0 ? 'none fitted' : `${devices.length} · worst first`));
    if (devices.length > 0) {
      const list = doc.createElement('ul');
      list.className = 'deviceList';
      const rows = devices
        .map((d) => ({ device: d, status: store.statusOf(d.topic, d.type) }))
        .sort((a, b) => rank(b.status) - rank(a.status));
      for (const { device, status } of rows) {
        if (editor?.deviceId === device.id) {
          const li = doc.createElement('li');
          li.className = 'deviceList__editing';
          li.appendChild(editor.element);
          list.appendChild(li);
          continue;
        }
        const item = deviceRow(doc, {
          device,
          status,
          store,
          selected: device.id === s.device,
          select,
        });
        item.appendChild(deviceControls(device, room, installed));
        if (confirming?.deviceId === device.id) item.appendChild(removalStrip(device, room));
        list.appendChild(item);
      }
      body.push(list);
    }

    // ADDING A DEVICE: the form in place of the control that opened it.
    if (editor && editor.deviceId === null) {
      body.push(editor.element);
    } else {
      const add = doc.createElement('button');
      add.type = 'button';
      add.className = 'linkButton deviceList__add';
      add.textContent = '+ Add a device';
      add.setAttribute('aria-label', `Add a device to ${room.label}`);
      add.addEventListener('click', () => openEditor(room, null, installed));
      body.push(add);
    }
    panelBody.replaceChildren(...body);
  }

  /**
   * Opens the editor for a room: adding a device, or editing one.
   * @param {object} room the room
   * @param {object|null} device the device to edit, or null to add one
   * @param {string[]} installed the types the room holds
   * @returns {void}
   */
  function openEditor(room, device, installed) {
    const campusId = selection().school;
    const built = deviceEditor(doc, {
      mode: device ? 'edit' : 'add',
      room,
      device,
      installed,
      onSubmit: async (change) => {
        const verdict = device
          ? await send('editDevice', {
            campusId, deviceId: device.id, label: change.label, settings: change.settings,
          })
          : await send('addDevice', {
            campusId, roomId: room.id, type: change.type, label: change.label, settings: change.settings,
          });
        if (verdict?.ok) {
          editor = null;
          // A NEW DEVICE IS SELECTED, so its detail — no report yet — is what the reader sees.
          if (!device && verdict.device) select({ device: verdict.device.id, inspect: null });
          else render();
        }
        return verdict;
      },
      onCancel: () => {
        editor = null;
        render();
      },
    });
    editor = { roomId: room.id, deviceId: device?.id ?? null, element: built.element };
    confirming = null;
    render();
    built.element.querySelector('select, input')?.focus();
  }

  /**
   * A device's Edit and Remove controls, beside its row.
   * @param {object} device the device
   * @param {object} room its room
   * @param {string[]} installed the types the room holds
   * @returns {HTMLElement} the controls
   */
  function deviceControls(device, room, installed) {
    const type = sensorTypeById(device.type);
    const box = doc.createElement('div');
    box.className = 'deviceList__controls';
    const edit = doc.createElement('button');
    edit.type = 'button';
    edit.className = 'linkButton';
    edit.textContent = 'Edit';
    edit.setAttribute('aria-label', `Edit the ${type.label}`);
    edit.addEventListener('click', () => openEditor(room, device, installed));
    const remove = doc.createElement('button');
    remove.type = 'button';
    remove.className = 'linkButton deviceList__remove';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove the ${type.label}`);
    remove.addEventListener('click', () => {
      confirming = { deviceId: device.id, sentence: null };
      editor = null;
      render();
    });
    box.append(edit, remove);
    return box;
  }

  /**
   * The confirmation a removal waits for.
   * @param {object} device the device
   * @param {object} room its room
   * @returns {HTMLElement} the strip
   */
  function removalStrip(device, room) {
    const type = sensorTypeById(device.type);
    const strip = doc.createElement('div');
    strip.className = 'deviceList__confirm';
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', `Confirm removing the ${type.label}`);
    const ask = doc.createElement('p');
    ask.className = 'deviceList__confirmText';
    // WHAT REMOVING DOES, BEFORE IT IS DONE: the device stops, its alarm closes through the
    // rule engine, and no work order moves — a work order is not an alarm.
    ask.textContent = `Remove the ${type.label.toLowerCase()}${device.label ? ` (${device.label})` : ''} `
      + `from ${room.label}? It stops reporting now, and any alarm it raised clears on the next `
      + 'report. Work orders are not changed.';
    strip.appendChild(ask);
    if (confirming?.sentence) {
      const refused = doc.createElement('p');
      refused.className = 'deviceEditor__error';
      refused.setAttribute('role', 'alert');
      refused.textContent = confirming.sentence;
      strip.appendChild(refused);
    }
    const yes = doc.createElement('button');
    yes.type = 'button';
    yes.className = 'deviceEditor__submit deviceEditor__submit--danger';
    yes.textContent = 'Remove';
    yes.addEventListener('click', async () => {
      const verdict = await send('removeDevice', { campusId: selection().school, deviceId: device.id });
      if (!verdict?.ok) {
        confirming = { deviceId: device.id, sentence: verdict?.sentence ?? 'That device was not removed.' };
        render();
        return;
      }
      confirming = null;
      if (selection().device === device.id) select({ device: null });
      else render();
    });
    const no = doc.createElement('button');
    no.type = 'button';
    no.className = 'linkButton';
    no.textContent = 'Keep it';
    no.addEventListener('click', () => {
      confirming = null;
      render();
    });
    const actions = doc.createElement('div');
    actions.className = 'deviceEditor__actions';
    actions.append(yes, no);
    strip.appendChild(actions);
    return strip;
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
        clear();
        panelBody.replaceChildren(heading(doc, 'Nothing here yet', 'This school has not reported.'));
        return;
      }
      const rolled = registry ? store.rollUp(s.school) : null;

      if (altitude === ALTITUDE.ESTATE) renderEstate();
      else if (altitude === ALTITUDE.SCHOOL) renderSchool(s, registry, rolled);
      else if (altitude === ALTITUDE.BLOCK) renderBlock(s, registry, rolled);
      else renderRoom(s, registry, rolled);

      if (onBoard) renderBoard();
    } catch (err) {
      panelBody.replaceChildren(heading(doc, 'This altitude did not draw', String(err.message)));
    }
  }

  return {
    render,
    /** Stops the plan's overlay following the window. */
    destroy() {
      clear();
      host.classList.remove('dashboard');
    },
  };
}

/* ------------------------------------------------------------------ pieces */

/**
 * A device count in words, with none said as a word rather than printed as a zero.
 * @param {number|undefined} n the count
 * @returns {string} the phrase
 */
function devicesPhrase(n) {
  if (!n) return 'no device yet';
  return n === 1 ? '1 device' : `${n} devices`;
}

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
 * A school's crest, or its monogram where no crest file exists.
 * @param {Document} doc the document
 * @param {object} campus the school
 * @param {string} className the class
 * @returns {HTMLElement} the crest
 */
function crest(doc, campus, className) {
  const url = crestUrl(campus.id);
  if (url) {
    const img = doc.createElement('img');
    img.className = `crest ${className}`;
    img.src = url;
    img.alt = '';
    return img;
  }
  const mono = doc.createElement('span');
  mono.className = `crest crest--monogram ${className}`;
  mono.setAttribute('aria-hidden', 'true');
  mono.textContent = monogram(campus.name);
  return mono;
}

/**
 * The summary of the place on screen, at the top of the panel.
 *
 * Everything an inspect card said about the place, standing — so looking at a place and
 * knowing about it are the same gesture.
 *
 * @param {Document} doc the document
 * @param {object} spec what to say
 * @param {object} [spec.campus] the school, for its crest
 * @param {string} spec.title the place's name
 * @param {string} spec.where where or what it is
 * @param {object|null} spec.node its roll-up node
 * @param {string|null} [spec.quiet] what to say in place of the status when it has no device
 * @param {string} [spec.note] one line of figures
 * @returns {HTMLElement} the card
 */
function placeCard(doc, {
  campus = null, title, where, node, quiet = null, note = '',
}) {
  const status = node?.status ?? STATUS.NO_DATA;
  const card = doc.createElement('section');
  card.className = 'detail placeCard';
  card.dataset.status = status;

  const head = doc.createElement('header');
  head.className = 'detail__head';
  if (campus) head.appendChild(crest(doc, campus, 'placeCard__crest'));
  const name = doc.createElement('h3');
  name.className = 'detail__title';
  name.textContent = title;
  head.appendChild(name);
  card.appendChild(head);

  card.appendChild(text(doc, 'detail__where', where));
  card.appendChild(text(doc, 'detail__word', quiet ?? STATUS_WORDS[status]));
  if (node && !quiet) {
    // ZERO IS SUPPRESSED, NOT PRINTED. A place with nothing open says so in words.
    card.appendChild(text(doc, 'placeCard__open', countsInWords(node) || 'nothing open'));
  }
  if (note) card.appendChild(text(doc, 'detail__note', note));
  return card;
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
    button.dataset.block = blockId;
    button.addEventListener('click', () => select({
      block: blockId, level: null, room: null, device: null, inspect: null,
    }));
    button.appendChild(text(doc, 'sectionList__name', block.label));
    button.appendChild(text(doc, 'sectionList__word', STATUS_WORDS[node.status]));
    button.appendChild(text(
      doc,
      'sectionList__detail',
      `${block.floors} levels · ${node.rooms} rooms · ${devicesPhrase(node.devices)}`,
    ));
    button.appendChild(text(doc, 'sectionList__counts', openCounts(node)));
    item.appendChild(button);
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
function deviceRow(doc, {
  device, status, store, selected, select,
}) {
  const type = sensorTypeById(device.type);
  const held = store.deviceAt(device.topic);
  const item = doc.createElement('li');
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'deviceList__button';
  button.dataset.status = status;
  button.dataset.device = device.id;
  button.dataset.active = String(selected);
  button.addEventListener('click', () => select({ device: device.id, inspect: null }));

  button.appendChild(text(doc, 'deviceList__name', type.label));
  // THE OPERATOR'S NAME FOR IT, where it has one.
  if (device.label) button.appendChild(text(doc, 'deviceList__label', device.label));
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
  return item;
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
