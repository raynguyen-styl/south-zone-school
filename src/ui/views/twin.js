/**
 * twin.js — the estate, the school and the room, as three altitudes of one selection.
 *
 * **THE BRIEF'S OWN SENTENCE IS THAT THEY ARE THE SAME TWIN AT DIFFERENT DISTANCES.**
 * Splitting them across tabs would make that a claim on a slide rather than something the
 * reader experiences, and it would force them to re-find their school after every move. So
 * there is one tab, one selection, and a path that says how they got here.
 *
 * **THE SCENE AND THE PANEL ARE TWO VIEWS OF ONE LIST.** Everything pickable in three
 * dimensions is also a row beside it, cross-highlighted. That is not redundancy: it is what
 * makes the twin work on a machine with WebGL disabled, on a keyboard, and for a reader who
 * would rather read a list than fly a camera — and all three of those describe somebody who
 * might be in the room.
 *
 * **NOTHING HERE JUDGES ANYTHING.** Every status is read from the store, which read it from
 * the platform, which decided it against the published thresholds. This module chooses
 * geometry and words.
 *
 * @module ui/views/twin
 */

import { BOUNDARY_ATTRIBUTION, CREST_ATTRIBUTION } from '../../data/sources.js';
import { crestUrl, monogram } from '../../data/crests.js';
import { CAMPUSES, campusById } from '../../data/roster.js';
import { sensorTypeById } from '../../data/taxonomy.js';
import { STATUS, STATUS_WORDS, needsAttention } from '../../platform/rollup.js';
import { reportsRemaining } from '../../platform/staleness.js';
import { ALTITUDE, altitudeOf } from '../../app/router.js';
import { buildEstate } from '../../scene/estateScene.js';
import { buildRoom } from '../../scene/roomScene.js';
import { buildSchool } from '../../scene/schoolScene.js';
import { canRender, createStage } from '../../scene/stage.js';

/**
 * Mounts the twin.
 *
 * @param {HTMLElement} host where it goes
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.store the store
 * @param {() => object} options.selection the current selection
 * @param {(patch: object) => void} options.select changes the selection
 * @param {(campusId: string) => void} options.onOnboard a school with no package was chosen
 * @param {object} options.theme the theme control
 * @returns {object} the view
 */
export function mountTwin(host, { doc, store, selection, select, onOnboard, theme }) {
  host.replaceChildren();
  host.classList.add('twin');

  const path = doc.createElement('nav');
  path.className = 'twin__path';
  path.setAttribute('aria-label', 'Where you are');
  host.appendChild(path);

  const stageHost = doc.createElement('div');
  stageHost.className = 'twin__stage';
  host.appendChild(stageHost);

  const panel = doc.createElement('aside');
  panel.className = 'twin__panel';
  panel.setAttribute('aria-label', 'What is here');
  host.appendChild(panel);

  const credit = doc.createElement('p');
  credit.className = 'twin__credit';
  host.appendChild(credit);

  const stage = createStage({ host: stageHost, doc });
  const flat = stage === null;

  if (flat) {
    // A MACHINE THAT REFUSES WebGL STILL GETS THE WHOLE DEMONSTRATION. A locked-down
    // laptop, a remote desktop or a meeting-room virtual machine are all real, and a pitch
    // that cannot happen on the buyer's own hardware is not a pitch.
    const note = doc.createElement('p');
    note.className = 'twin__flat';
    note.textContent = 'This browser will not draw three-dimensional scenes, so the twin is '
      + 'shown as lists. Every altitude, every section and every device is still reachable.';
    stageHost.appendChild(note);
  } else {
    stageHost.addEventListener('click', (event) => {
      if (event.target !== stage.renderer.domElement) return;
      stage.pick(event);
    });
    stage.onPick((picked) => {
      if (!picked) return;
      if (picked.kind === 'block') select({ block: picked.id, room: null, device: null });
      if (picked.kind === 'room') select({ room: picked.id, device: null });
      if (picked.kind === 'device') select({ device: picked.id });
    });
  }

  let current = null;
  let frame = null;
  /**
   * What the scene is currently drawing, so a repaint can tell a new place from new data.
   *
   * **THE CAMERA MOVES WHEN THE READER MOVES, NEVER WHEN A REPORT ARRIVES.** A report lands
   * every interval and each one repaints; framing the scene on every repaint threw the
   * camera back to its establishing shot every few seconds, so a presenter could not orbit a
   * building for longer than one reporting interval. The geometry is still rebuilt — the
   * colours have to be current — but the viewpoint is the reader's.
   */
  let framedKey = null;
  /**
   * What the scene is currently MADE OF, as opposed to what it is showing.
   *
   * **THE SCENE IS BUILT ONCE PER PLACE AND UPDATED ON EVERY REPORT.** Rebuilding it on
   * every repaint tore down and recreated every mesh and every label ten times a minute —
   * forty-eight crest elements removed from the document and put back, which is precisely
   * what a blinking map is. It also churned GPU buffers through a demonstration that has to
   * stay smooth for twenty minutes.
   *
   * The key changes when the reader moves or the estate changes. A severity changing is not
   * either of those: it is a colour and two words, written onto objects that already exist.
   */
  let builtKey = null;
  const untheme = theme.onChange(() => {
    if (!flat) stage.retheme();
    // Every material was built from the old palette, so the scene is no longer what its key
    // says it is. Forgetting the key is what makes the next repaint rebuild it.
    builtKey = null;
    render();
  });

  /** Keeps the scene drawing while the camera is moving. */
  function loop() {
    if (flat) return;
    const moving = stage.render();
    frame = moving ? doc.defaultView.requestAnimationFrame(loop) : null;
  }

  /**
   * Whether the reader has moved somewhere new, and the camera should follow.
   * @param {string} key what is on screen
   * @returns {boolean} true when this is a new place
   */
  function frameIfNew(key) {
    if (framedKey === key) return false;
    framedKey = key;
    return true;
  }

  /** Starts the render loop if it is not already running. */
  function nudge() {
    if (flat || frame !== null) return;
    frame = doc.defaultView.requestAnimationFrame(loop);
  }

  // --- the path ---------------------------------------------------------------

  /** Rebuilds the breadcrumb. */
  function renderPath() {
    const s = selection();
    path.replaceChildren();
    const crumbs = [{ label: 'South Zone', patch: { school: null, block: null, room: null, device: null } }];
    if (s.school) {
      crumbs.push({
        label: campusById(s.school).name,
        patch: { block: null, room: null, device: null },
      });
    }
    if (s.room) {
      const registry = store.registryOf(s.school);
      const room = registry?.rooms.find((r) => r.id === s.room);
      if (room) crumbs.push({ label: room.label, patch: {} });
    }
    crumbs.forEach((crumb, i) => {
      const last = i === crumbs.length - 1;
      const node = doc.createElement(last ? 'span' : 'button');
      node.className = 'twin__crumb';
      node.textContent = crumb.label;
      if (last) node.setAttribute('aria-current', 'true');
      else {
        node.type = 'button';
        node.addEventListener('click', () => select(crumb.patch));
      }
      path.appendChild(node);
      if (!last) {
        const sep = doc.createElement('span');
        sep.className = 'twin__crumbSep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '›';
        path.appendChild(sep);
      }
    });
  }

  // --- the three altitudes -----------------------------------------------------

  /** Draws the estate. */
  function renderEstate() {
    credit.textContent = `${BOUNDARY_ATTRIBUTION} ${CREST_ATTRIBUTION}`;
    const known = new Set(store.schools());

    if (!flat) {
      const statusOf = (id) => store.rollUp(id)?.school ?? null;
      // The estate's GEOMETRY depends only on which schools are onboarded. A school
      // arriving rebuilds it; a school turning amber does not.
      const key = `estate:${[...known].sort().join(',')}`;
      if (key === builtKey && current?.update) {
        current.update({ statusOf });
      } else {
        builtKey = key;
        current = buildEstate({
          stage,
          doc,
          schools: CAMPUSES,
          statusOf,
          isOnboarded: (id) => known.has(id),
          crestUrl,
          monogram,
        });
        stageHost.querySelectorAll('.pin').forEach((pin) => {
          pin.addEventListener('click', () => {
            const id = pin.dataset.school;
            if (known.has(id)) select({ school: id, block: null, room: null, device: null });
            else onOnboard(id);
          });
        });
      }
      if (frameIfNew('estate')) current.overview();
      nudge();
    }

    // The ranked list beside the map. Read from the store, never recomputed here.
    const ranked = store.ranked();
    panel.replaceChildren();
    panel.appendChild(heading(doc, 'Needs attention', ranked.length === 0
      ? 'No school has reported yet.'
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
        school: row.campusId, block: null, room: null, device: null,
      }));

      button.appendChild(text(doc, 'rankList__name', campus.name));
      button.appendChild(text(doc, 'rankList__word', STATUS_WORDS[row.status]));
      const detail = [
        row.critical ? `${row.critical} critical` : null,
        row.stale ? `${row.stale} not reporting` : null,
        row.warning ? `${row.warning} warning` : null,
      ].filter(Boolean).join(' · ');
      if (detail) button.appendChild(text(doc, 'rankList__detail', detail));
      else button.appendChild(text(doc, 'rankList__detail', 'nothing open'));
      button.appendChild(text(doc, 'rankList__cluster', `Cluster ${campus.cluster}`));
      item.appendChild(button);
      list.appendChild(item);
    }
    panel.appendChild(list);

    // The catalogue: real schools, under contract, carrying nothing — and something to do
    // about it. A greyed row with no action is how a demonstration says "only these
    // schools work".
    const others = CAMPUSES.filter((c) => !known.has(c.id));
    if (others.length > 0) {
      panel.appendChild(heading(
        doc,
        'Under contract, not instrumented',
        `${others.length} schools · no device at any of them · choose one to onboard`,
      ));
      const grid = doc.createElement('div');
      grid.className = 'catalogue';
      for (const c of others) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'catalogue__item';
        button.textContent = c.name;
        button.setAttribute('aria-label', `${c.name}, cluster ${c.cluster}. Start onboarding.`);
        button.addEventListener('click', () => onOnboard(c.id));
        grid.appendChild(button);
      }
      panel.appendChild(grid);
    }
  }

  /** Draws one school. */
  function renderSchool(s) {
    const registry = store.registryOf(s.school);
    if (!registry) {
      panel.replaceChildren(heading(doc, 'Nothing here yet', 'This school has not reported.'));
      return;
    }
    // THE PACKAGE'S OWN PROVENANCE ALREADY OPENS WITH THE ATTRIBUTION. Printing the
    // constant beside it said "Building footprint from OpenStreetMap (ODbL)." twice in one
    // line, which reads as a templating mistake and undermines the sentence it is making.
    credit.textContent = registry.provenance;
    const rolled = store.rollUp(s.school);

    if (!flat) {
      // Which section is open changes the geometry — the floors separate. Which room is
      // selected and what every status is do not.
      const key = `school:${s.school}:${s.block ?? ''}:${s.room ?? ''}`;
      if (key === builtKey && current?.update) {
        current.update(rolled);
      } else {
        builtKey = key;
        current = buildSchool({
          stage, doc, registry, rolled, selectedBlock: s.block, selectedRoom: s.room,
        });
        stageHost.querySelectorAll('.sectionTag').forEach((tag) => {
          tag.addEventListener('click', () => select({
            block: tag.dataset.block, room: null, device: null,
          }));
        });
        stageHost.querySelectorAll('.roomTag').forEach((tag) => {
          tag.addEventListener('click', () => select({ room: tag.dataset.room, device: null }));
        });
      }
      if (frameIfNew(`school:${s.school}:${s.block ?? ''}`)) {
        if (s.block) current.focusBlock(s.block);
        else current.overview();
      }
      nudge();
    }

    panel.replaceChildren();
    panel.appendChild(heading(
      doc,
      'Sections',
      `${registry.blocks.length} · ${rolled.school.rooms} rooms · `
      + `${rolled.school.devices} devices`,
    ));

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
      button.dataset.active = String(blockId === s.block);
      button.addEventListener('click', () => select({
        block: blockId, room: null, device: null,
      }));
      button.appendChild(text(doc, 'sectionList__name', block.label));
      button.appendChild(text(doc, 'sectionList__word', STATUS_WORDS[node.status]));
      button.appendChild(text(
        doc,
        'sectionList__detail',
        `${block.floors} levels · ${node.rooms} rooms · ${node.devices} devices`,
      ));
      item.appendChild(button);
      list.appendChild(item);
    }
    panel.appendChild(list);

    // The rooms in the open section that have something wrong, so a reader who opened a
    // section does not then have to hunt across four floors for the red one.
    if (s.block) {
      const rooms = registry.rooms
        .filter((r) => r.blockId === s.block)
        .map((r) => ({ room: r, node: rolled.rooms.get(r.id) }))
        .filter((x) => x.node && needsAttention(x.node.status))
        .sort((a, b) => b.node.critical - a.node.critical);
      panel.appendChild(heading(
        doc,
        'Rooms needing attention',
        rooms.length === 0 ? 'None here.' : '',
      ));
      if (rooms.length > 0) {
        const roomList = doc.createElement('ul');
        roomList.className = 'roomList';
        for (const { room, node } of rooms) {
          const item = doc.createElement('li');
          const button = doc.createElement('button');
          button.type = 'button';
          button.className = 'roomList__button';
          button.dataset.status = node.status;
          button.addEventListener('click', () => select({ room: room.id, device: null }));
          button.appendChild(text(doc, 'roomList__name', room.label));
          button.appendChild(text(doc, 'roomList__word', STATUS_WORDS[node.status]));
          button.appendChild(text(doc, 'roomList__detail', `Level ${room.level}`));
          item.appendChild(button);
          roomList.appendChild(item);
        }
        panel.appendChild(roomList);
      }
    }
  }

  /** Draws one room. */
  function renderRoom(s) {
    const registry = store.registryOf(s.school);
    const room = registry?.rooms.find((r) => r.id === s.room);
    if (!room) {
      select({ room: null, device: null });
      return;
    }
    credit.textContent = registry.provenance;
    const devices = registry.devices.filter((d) => d.roomId === room.id);

    if (!flat) {
      const readingOf = (topic) => store.deviceAt(topic);
      const statusOf = (topic, type) => store.statusOf(topic, type);
      const key = `room:${s.room}:${s.device ?? ''}`;
      // A device going silent changes its SHAPE, and a shape cannot be recoloured. The
      // scene says so and the rebuild happens here rather than inside it.
      const staleChanged = key === builtKey && current?.update
        ? current.update({ readingOf, statusOf })
        : true;
      if (key !== builtKey || staleChanged) {
        builtKey = key;
        current = buildRoom({
          stage, doc, room, devices, readingOf, statusOf, selectedDevice: s.device,
        });
        stageHost.querySelectorAll('.deviceTag').forEach((tag) => {
          tag.addEventListener('click', () => select({ device: tag.dataset.device }));
        });
      }
      if (frameIfNew(`room:${s.room}`)) current.overview();
      nudge();
    }

    panel.replaceChildren();
    panel.appendChild(heading(
      doc,
      room.label,
      devices.length === 0
        ? 'Not instrumented — phase one reached the spaces that drive the morning walk.'
        : `${devices.length} devices · ${room.kind.replace(/-/g, ' ')}`
          + (room.capacity ? ` · seats ${room.capacity}` : ''),
    ));

    if (devices.length > 0) {
      const list = doc.createElement('ul');
      list.className = 'deviceList';
      const rows = devices
        .map((d) => ({ device: d, status: store.statusOf(d.topic, d.type) }))
        .sort((a, b) => rank(b.status) - rank(a.status));
      for (const { device, status } of rows) {
        list.appendChild(deviceRow(doc, { device, status, store, selected: device.id === s.device, select }));
      }
      panel.appendChild(list);
    }
  }

  // --- the repaint --------------------------------------------------------------

  /** Redraws whichever altitude is selected. */
  function render() {
    renderPath();
    // The stage is created before the shell has finished laying out, so its first size can
    // be zero. Re-measuring on every repaint costs a layout read and removes a whole class
    // of "the scene is there but nothing is where it should be" faults.
    if (!flat) stage.resize();
    const s = selection();
    try {
      const altitude = altitudeOf(s);
      if (altitude === ALTITUDE.ESTATE) renderEstate();
      else if (altitude === ALTITUDE.SCHOOL) renderSchool(s);
      else renderRoom(s);
    } catch (err) {
      panel.replaceChildren(heading(doc, 'This altitude did not draw', String(err.message)));
    }
  }

  const resize = () => {
    if (!flat) {
      stage.resize();
      nudge();
    }
  };
  doc.defaultView.addEventListener('resize', resize);

  return {
    render,
    /** @returns {boolean} whether a scene is being drawn at all */
    rendering: () => !flat,
    /** Releases the stage, the listeners and the render loop. */
    destroy() {
      untheme();
      doc.defaultView.removeEventListener('resize', resize);
      if (frame !== null) doc.defaultView.cancelAnimationFrame(frame);
      if (!flat) stage.destroy();
      host.classList.remove('twin');
    },
  };
}

/* ------------------------------------------------------------------ pieces */

/**
 * One device's row, with its reading, its limit and its reporting state.
 * @param {Document} doc the document
 * @param {object} spec what to draw
 * @returns {HTMLElement} the row
 */
function deviceRow(doc, { device, status, store, selected, select }) {
  const type = sensorTypeById(device.type);
  const held = store.deviceAt(device.topic);
  const item = doc.createElement('li');
  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'deviceList__button';
  button.dataset.status = status;
  button.dataset.active = String(selected);
  button.addEventListener('click', () => select({ device: device.id }));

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

  if (selected) {
    const basis = doc.createElement('span');
    basis.className = 'deviceList__basis';
    basis.textContent = `${device.topic}`;
    button.appendChild(basis);
    if (type.privacyNote) {
      button.appendChild(text(doc, 'deviceList__privacy', type.privacyNote));
    }
  }

  item.appendChild(button);
  return item;
}

/**
 * A panel heading with an optional note.
 * @param {Document} doc the document
 * @param {string} title the heading
 * @param {string} note the note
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
 * A span with a class and text.
 * @param {Document} doc the document
 * @param {string} className the class
 * @param {string} content the text
 * @returns {HTMLElement} the span
 */
function text(doc, className, content) {
  const el = doc.createElement('span');
  el.className = className;
  el.textContent = content;
  return el;
}

/**
 * How a status orders in a list. Worst first.
 * @param {string} status the status
 * @returns {number} the rank
 */
function rank(status) {
  return { CRITICAL: 5, STALE: 4, WARNING: 3, NORMAL: 2, NO_DATA: 1 }[status] ?? 0;
}
