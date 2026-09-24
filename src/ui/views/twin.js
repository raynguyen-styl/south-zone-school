/**
 * twin.js — the estate, the school and the room, as three altitudes of one selection.
 *
 * **THE BRIEF'S OWN SENTENCE IS THAT THEY ARE THE SAME TWIN AT DIFFERENT DISTANCES.**
 * Splitting them across tabs would make that a claim on a slide rather than something the
 * reader experiences, and it would force them to re-find their school after every move. So
 * there is one tab, one selection, and a path that says how they got here.
 *
 * **LOOKING AT SOMETHING AND COMMITTING TO IT ARE TWO GESTURES.** Picking a thing's body
 * selects it, frames it and shows its overview; the small inspect control beside its name
 * opens its detail and leaves the camera alone. One gesture doing both meant a reader could
 * not examine a room without leaving the floor they were on — and, because detail was only
 * ever rendered for something already wrong, could not open a healthy one at all.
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
import { deviceDetail } from '../deviceDetail.js';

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
 * @param {(name: string, args: object) => Promise<object>} options.send sends a command
 * @returns {object} the view
 */
export function mountTwin(host, {
  doc, store, selection, select, onOnboard, theme, send,
}) {
  host.replaceChildren();
  host.classList.add('twin');

  const stageHost = doc.createElement('div');
  stageHost.className = 'twin__stage';
  host.appendChild(stageHost);

  const panel = doc.createElement('aside');
  panel.className = 'twin__panel';
  panel.setAttribute('aria-label', 'What is here');
  host.appendChild(panel);

  /**
   * Collapses the panel so the scene has the whole area.
   *
   * **IT LIVES ON THE PANEL BECAUSE THAT IS WHAT IT ACTS ON.** It was a button reading
   * "Hide panel" among the scene's own controls, where nobody could tell what it did — a
   * control that acts on one region belongs attached to that region, and there it needs no
   * label at all.
   *
   * The shot it exists for is the estate under forty-eight crests with nothing over it,
   * which is the moment a presenter stops talking about one school and starts talking about
   * the contract.
   */
  const collapse = doc.createElement('button');
  collapse.type = 'button';
  collapse.className = 'twin__collapse';
  collapse.textContent = '›';
  let collapsed = false;
  const setCollapsed = (next) => {
    collapsed = next;
    host.dataset.panel = collapsed ? 'collapsed' : 'open';
    collapse.textContent = collapsed ? '‹' : '›';
    collapse.setAttribute(
      'aria-label',
      collapsed ? 'Show the panel' : 'Collapse the panel and show the scene alone',
    );
    collapse.title = collapse.getAttribute('aria-label');
    if (!flat) {
      stage.resize();
      nudge();
    }
  };
  collapse.addEventListener('click', () => setCollapsed(!collapsed));
  panel.appendChild(collapse);

  // THE ATTRIBUTION IS NOT A CAPTION ANY MORE. OpenStreetMap's ODbL and the Singapore Open
  // Data Licence both require it, so it did not go — it moved to the Sources control in the
  // strip, which names all three sources at every altitude where the line named two at one.
  // What stays inline is the PROVENANCE of what is drawn inside a real outline, because that
  // is not an attribution: it is the statement that the rooms, their use and their sensors
  // were generated. Rule 1, at the altitude where the generated thing is drawn.
  const credit = doc.createElement('p');
  credit.className = 'twin__credit';
  host.appendChild(credit);

  // **EVERY ALTITUDE OFFERS A WAY BACK TO ITS ESTABLISHING SHOT.** The camera stopped
  // following every repaint so that a presenter could orbit a building for longer than one
  // reporting interval — and that removed the only thing that ever recentred the view. A
  // presenter who orbits away, or who opens a section and wants the whole school back, had
  // no way home but to leave the altitude and come back, which loses their place.
  //
  // It does not change the selection. Returning the camera and abandoning what you were
  // looking at are different intentions, and a reader who wanted one and got both will not
  // press it twice.
  const reset = doc.createElement('button');
  reset.type = 'button';
  reset.className = 'twin__reset';
  reset.textContent = 'Reset view';
  reset.title = 'Return the camera to this altitude\u2019s establishing shot. Nothing that '
    + 'is selected changes.';
  reset.addEventListener('click', () => {
    framedKey = null;
    render();
  });
  stageHost.appendChild(reset);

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
    // **PICKING A BODY MEANS GO THERE, AND IT CLOSES WHATEVER DETAIL WAS OPEN.** A detail
    // panel left standing over a place the reader has just left is describing somewhere
    // else, which is the fault the single selection exists to prevent, one level down.
    stage.onPick((picked) => {
      if (!picked) return;
      if (picked.kind === 'school') {
        // The school's mass, not its marker. Only the marker was ever wired, so every click
        // that missed a small piece of HTML did nothing — and a scene where clicking the
        // building does nothing reads as decoration.
        if (store.registryOf(picked.id)) {
          select({
            school: picked.id, block: null, room: null, device: null, inspect: null,
          });
        } else {
          onOnboard(picked.id);
        }
      }
      if (picked.kind === 'block') {
        select({
          block: picked.id, room: null, device: null, inspect: null,
        });
      }
      if (picked.kind === 'room') select({ room: picked.id, device: null, inspect: null });
      if (picked.kind === 'device') select({ device: picked.id, inspect: null });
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

  /**
   * Binds the inspect control on every label the scene has just built.
   *
   * One place, because the gesture means the same thing at every altitude: open this
   * thing's detail, leave the camera where the reader put it. The identifier is enough —
   * ids are unique within a registry, so the panel resolves what it names.
   *
   * @returns {void}
   */
  function wireInspect() {
    for (const control of stageHost.querySelectorAll('.tag__inspect')) {
      control.addEventListener('click', (event) => {
        event.stopPropagation();
        const id = control.dataset.school ?? control.dataset.block
          ?? control.dataset.room ?? control.dataset.device;
        if (id) select({ inspect: id });
      });
    }
  }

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

  // --- the three altitudes -----------------------------------------------------
  //
  // **THE PATH IS NOT DRAWN HERE ANY MORE.** The twin drew its own breadcrumb while the band
  // above it sat half empty, which is two regions competing to answer one question. The
  // shell asks `main.js` where the reader is and the band says so, for every tab rather than
  // for this one.

  /** Draws the estate. */
  function renderEstate() {
    // Nothing inside a footprint is drawn at this altitude, so there is no generated
    // interior to disclose. The map's own sources are in the Sources control.
    credit.textContent = '';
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
            if (known.has(id)) {
              select({
                school: id, block: null, room: null, device: null, inspect: null,
              });
            } else onOnboard(id);
          });
        });
        wireInspect();
      }
      if (frameIfNew('estate')) current.overview();
      nudge();
    }

    // The ranked list beside the map. Read from the store, never recomputed here.
    const ranked = store.ranked();
    panel.replaceChildren(collapse);

    // INSPECTED, NOT ENTERED. A reader comparing two schools should not have to fly into
    // each of them and back out again.
    const s = selection();
    if (s.inspect && known.has(s.inspect)) {
      panel.appendChild(schoolDetail(doc, {
        campus: campusById(s.inspect),
        rolled: store.rollUp(s.inspect),
        registry: store.registryOf(s.inspect),
        onOpen: () => select({
          school: s.inspect, block: null, room: null, device: null, inspect: null,
        }),
        onClose: () => select({ inspect: null }),
      }));
    }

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
      item.appendChild(inspectButton(doc, campus.name, () => select({ inspect: row.campusId })));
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
      panel.replaceChildren(collapse);
      panel.appendChild(heading(doc, 'Nothing here yet', 'This school has not reported.'));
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
            block: tag.dataset.block, room: null, device: null, inspect: null,
          }));
        });
        stageHost.querySelectorAll('.roomTag').forEach((tag) => {
          tag.addEventListener('click', () => select({
            room: tag.dataset.room, device: null, inspect: null,
          }));
        });
        wireInspect();
      }
      if (frameIfNew(`school:${s.school}:${s.block ?? ''}`)) {
        if (s.block) current.focusBlock(s.block);
        else current.overview();
      }
      nudge();
    }

    panel.replaceChildren(collapse);

    if (s.inspect) {
      const block = registry.blocks.find((b) => b.id === s.inspect);
      const room = registry.rooms.find((r) => r.id === s.inspect);
      if (block) {
        panel.appendChild(blockDetail(doc, {
          block,
          node: rolled.blocks.get(block.id),
          rooms: registry.rooms.filter((r) => r.blockId === block.id),
          rolled,
          onOpen: () => select({
            block: block.id, room: null, device: null, inspect: null,
          }),
          onClose: () => select({ inspect: null }),
        }));
      } else if (room) {
        panel.appendChild(roomDetail(doc, {
          room,
          node: rolled.rooms.get(room.id),
          devices: registry.devices.filter((d) => d.roomId === room.id),
          store,
          onOpen: () => select({ room: room.id, device: null, inspect: null }),
          onClose: () => select({ inspect: null }),
          onInspectDevice: (id) => select({ room: room.id, device: id, inspect: id }),
        }));
      }
    }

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
      item.appendChild(inspectButton(doc, block.label, () => select({ inspect: blockId })));
      list.appendChild(item);
    }
    panel.appendChild(list);

    // **EVERY ROOM IN THE OPEN SECTION, WORST FIRST, AND NONE HIDDEN.**
    //
    // This used to be a list filtered to rooms needing attention. The section list above it
    // is already ordered worst-first by the platform's roll-up, so the filter was the same
    // ordering applied a second time — and it meant a room that was fine had no row at all.
    // The only way to open one was to pick its mass in three dimensions, which was the
    // gesture that had never been wired.
    //
    // Definition of Done criterion 6 is that this ordering matches a physical walk. A walk
    // does not skip the rooms that are fine; it passes them, which is what a reader scanning
    // an ordered list does.
    if (s.block) {
      const rooms = registry.rooms
        .filter((r) => r.blockId === s.block)
        .map((r) => ({ room: r, node: rolled.rooms.get(r.id) }))
        .filter((x) => x.node)
        .sort((a, b) => rank(b.node.status) - rank(a.node.status)
          || b.node.critical - a.node.critical
          || a.room.level - b.room.level
          || a.room.label.localeCompare(b.room.label));
      const open = registry.blocks.find((b) => b.id === s.block);
      const wrong = rooms.filter((x) => needsAttention(x.node.status)).length;
      panel.appendChild(heading(
        doc,
        `Rooms in ${open?.label ?? 'this section'}`,
        rooms.length === 0
          ? 'This section has no rooms in the package.'
          : `${rooms.length} · worst first · `
            + (wrong === 0 ? 'none needing attention' : `${wrong} needing attention`),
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
          button.dataset.active = String(room.id === s.inspect);
          button.addEventListener('click', () => select({
            room: room.id, device: null, inspect: null,
          }));
          button.appendChild(text(doc, 'roomList__name', room.label));
          button.appendChild(text(doc, 'roomList__word', STATUS_WORDS[node.status]));
          button.appendChild(text(
            doc,
            'roomList__detail',
            `Level ${room.level} · ${node.devices || 'no'} devices`,
          ));
          item.appendChild(button);
          item.appendChild(inspectButton(doc, room.label, () => select({ inspect: room.id })));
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
          tag.addEventListener('click', () => select({
            device: tag.dataset.device, inspect: null,
          }));
        });
        wireInspect();
      }
      if (frameIfNew(`room:${s.room}`)) current.overview();
      nudge();
    }

    panel.replaceChildren(collapse);
    panel.appendChild(heading(
      doc,
      room.label,
      devices.length === 0
        ? 'Not instrumented — phase one reached the spaces that drive the morning walk.'
        : `${devices.length} devices · ${room.kind.replace(/-/g, ' ')}`
          + (room.capacity ? ` · seats ${room.capacity}` : ''),
    ));

    // **DETAIL FOR A DEVICE, WHATEVER ITS STATUS.** A product where only the broken things
    // can be examined cannot be examined before it breaks, which is precisely the state an
    // evaluator wants to inspect.
    const inspected = devices.find((d) => d.id === s.inspect);
    if (inspected) {
      panel.appendChild(deviceDetail({
        doc,
        store,
        device: inspected,
        room,
        block: registry.blocks.find((b) => b.id === inspected.blockId),
        send,
        // The platform is the publisher of everything in this demonstration, in both
        // sources: DEMO generates in the browser, LIVE generates in the API container. If a
        // third producer ever arrives that we do not publish for, this is the flag that
        // stops the control being offered against somebody else's sensor.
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
      panel.appendChild(list);
    }
  }

  // --- the repaint --------------------------------------------------------------

  /** Redraws whichever altitude is selected. */
  function render() {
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
      panel.replaceChildren(collapse);
      panel.appendChild(heading(doc, 'This altitude did not draw', String(err.message)));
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

  // **NO TOPIC ON THE ROW.** The ordering rule in it is genuinely load-bearing and an
  // integrator will ask about it — so it lives in the device's own detail, behind a
  // disclosure labelled as integration. A supervisor deciding whether a toilet block needs a
  // plumber has no use for it, and a string of that length beside every reading is the
  // transport rendered as furniture.
  if (selected && type.privacyNote) {
    button.appendChild(text(doc, 'deviceList__privacy', type.privacyNote));
  }

  item.appendChild(button);
  item.appendChild(inspectButton(doc, type.label, () => select({ inspect: device.id })));
  return item;
}

/**
 * The inspect control, for a row in a list.
 *
 * The same gesture the scene offers, on the surface beside it — because the panel and
 * the scene are two views of one list, and a reader who would rather read than fly should
 * not lose the second gesture by choosing the first.
 *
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
 * One school's detail, at the estate.
 *
 * **INSPECTED, NOT ENTERED.** A reader comparing two schools should not have to fly into
 * each of them and back out again, and an evaluator asking what a marker means should get an
 * answer without losing the establishing shot.
 *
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
    const counts = [
      rolled.school.critical ? `${rolled.school.critical} critical` : null,
      rolled.school.stale ? `${rolled.school.stale} not reporting` : null,
      rolled.school.warning ? `${rolled.school.warning} warning` : null,
    ].filter(Boolean).join(' · ');
    // ZERO IS SUPPRESSED, NOT PRINTED. A school with nothing open says so in words.
    card.appendChild(text(doc, 'detail__reading', counts || 'nothing open'));
    card.appendChild(text(
      doc,
      'detail__note',
      `${registry.blocks.length} sections · ${rolled.school.rooms} rooms · `
      + `${rolled.school.devices} devices`,
    ));
  }

  card.appendChild(openButton(doc, 'Open its twin', onOpen));
  return card;
}

/**
 * One section's detail, inside a school.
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
    `${block.floors} levels · ${node?.rooms ?? rooms.length} rooms · `
    + `${node?.devices ?? 0} devices`,
  ));

  // EVERY LEVEL, INCLUDING THE QUIET ONES. A summary that lists only the floors with
  // something wrong cannot answer "is the rest of it fine"; it can only fail to mention it.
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

  card.appendChild(openButton(doc, 'Open this section', onOpen));
  return card;
}

/**
 * One room's detail, from the school altitude.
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
    `Level ${room.level} · ${room.kind.replace(/-/g, ' ')}`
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

/**
 * A detail's close control.
 * @param {Document} doc the document
 * @param {string} what it closes
 * @param {() => void} onClose what to do
 * @returns {HTMLElement} the control
 */
function closeButton(doc, what, onClose) {
  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'detail__close';
  close.textContent = 'Close';
  close.setAttribute('aria-label', `Close the detail of ${what}`);
  close.addEventListener('click', onClose);
  return close;
}

/**
 * A detail's "go there" control, which is the other gesture.
 * @param {Document} doc the document
 * @param {string} label what it says
 * @param {() => void} onOpen what to do
 * @returns {HTMLElement} the control
 */
function openButton(doc, label, onOpen) {
  const open = doc.createElement('button');
  open.type = 'button';
  open.className = 'linkButton detail__open';
  open.textContent = label;
  open.addEventListener('click', onOpen);
  return open;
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
