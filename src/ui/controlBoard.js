/**
 * controlBoard.js — the presenter's instrument, replacing a script nobody could deviate from.
 *
 * **THE OLD DEMONSTRATION COULD SHOW FOUR THINGS.** This can show everything the platform
 * supports, because the tiles are derived from the taxonomy and the published threshold table
 * rather than written by hand — and a build gate proves the catalogue reaches every type,
 * domain and state, so the board does not have to say so on screen.
 *
 * **EVERY TILE SAYS WHAT IT WILL DO BEFORE IT IS PRESSED.** The limit it will cross, where
 * that limit comes from, the severity it expects and how many reports it will take. A
 * presenter who reads a tile aloud and then has the screen agree with them is making a much
 * stronger argument than one who produces a surprise.
 *
 * **THE BOARD INJECTS A DEVIATION. IT DOES NOT WRITE TO A LEDGER.** The alarm that follows
 * is raised by the rule engine reading the deviated value against the same threshold it
 * judges everything else by — which is what makes this a demonstration of the product rather
 * than of a button.
 *
 * **THE TARGET IS PICKED THE WAY THE DASHBOARD DRILLS: SCHOOL, SECTION, LEVEL, ROOM,
 * DEVICE.** One flat list of every device in the estate is the exact failure the target strip
 * was meant to prevent — a presenter hunting a dropdown in front of a buyer reads as somebody
 * who does not know their own product. A presenter describes a target the way the buyer
 * would — *level two, the girls' washroom* — so the choices are the altitudes the Dashboard
 * drills through, each narrowing the next.
 *
 * **THE BOARD NAMES THE ROOM, NEVER THE TOPIC.** A presenter says "the science lab at
 * Henderson Road". The string that addresses it belongs on the screen an integrator opens.
 *
 * **NOTHING FIRES UNLESS A PERSON FIRES IT.** There is no timer here and no opening
 * sequence. A demonstration that starts by producing faults on its own is a demonstration
 * whose faults nobody believes.
 *
 * @module ui/controlBoard
 */

import {
  byDomain, coverage, deviationFor, expectsFor, firesAt, INTENT, promiseFor,
} from '../platform/scenarios.js';
import { campusById } from '../data/roster.js';
import { crestUrl, monogram } from '../data/crests.js';
import { sensorTypeById } from '../data/taxonomy.js';

/**
 * Mounts the control board.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.store the store
 * @param {(name: string, args: object) => Promise<object>} options.send sends a command
 * @param {() => object} [options.selection] what the dashboard currently has open
 * @param {string|null} [options.inert] why the board can do nothing right now, or null when it can
 * @returns {HTMLElement} the board
 */
export function mountControlBoard({
  doc, store, send, selection = () => ({}), inert = null,
}) {
  const root = doc.createElement('section');
  root.className = 'board';
  if (inert) root.dataset.inert = 'true';

  /** What has been fired this session, so a tile drawn afterwards can say it has been. */
  const fired = new Set();
  /** Which device the next tile fires at. */
  let target = null;

  // NO HEADING AND NO CLOSE. The panel's tab says what this is, and the panel's other tab is
  // how it is left; a close button on a panel tab is a leftover of the drawer it used to be.

  // **INERT, AND SAYING WHY.** In the live source the readings come from the API and there is
  // no generator here to drive, so every tile is disabled and this sentence says so. The
  // board is still on screen: a missing control reads as a different product, and an
  // evaluator who asks what those buttons were should be able to see them.
  if (inert) {
    const why = doc.createElement('p');
    why.className = 'board__inert';
    why.setAttribute('role', 'status');
    why.textContent = inert;
    root.appendChild(why);
  }

  // --- the target ---------------------------------------------------------------
  const targetBox = doc.createElement('div');
  targetBox.className = 'board__target';
  root.appendChild(targetBox);

  const targetHeading = doc.createElement('h3');
  targetHeading.className = 'board__targetHeading';
  targetHeading.textContent = 'Fire at';
  targetHeading.title = 'Every condition this platform can raise, derived from the twelve sensor '
    + 'types and the published threshold table. The rule engine does the judging; the board '
    + 'only changes what the sensor reports.';
  targetBox.appendChild(targetHeading);

  /** The school, as a list of crests. A presenter finds a school without reading. */
  const schoolRow = doc.createElement('div');
  schoolRow.className = 'board__schools';
  schoolRow.setAttribute('role', 'radiogroup');
  schoolRow.setAttribute('aria-label', 'School');
  targetBox.appendChild(schoolRow);

  const narrow = doc.createElement('div');
  narrow.className = 'board__narrow';
  targetBox.appendChild(narrow);

  /**
   * One narrowing choice: a labelled select.
   * @param {string} label what it chooses
   * @param {string} key its name, for the stylesheet and the walk
   * @returns {HTMLSelectElement} the select
   */
  function choice(label, key) {
    const wrap = doc.createElement('label');
    wrap.className = 'board__pickerLabel';
    wrap.textContent = label;
    const select = doc.createElement('select');
    select.className = `board__picker board__picker--${key}`;
    wrap.appendChild(select);
    narrow.appendChild(wrap);
    return select;
  }
  const sectionPicker = choice('Section', 'section');
  const levelPicker = choice('Level', 'level');
  const roomPicker = choice('Room', 'room');
  const devicePicker = choice('Device', 'device');

  const targetNote = doc.createElement('p');
  targetNote.className = 'board__targetNote';
  targetBox.appendChild(targetNote);

  const log = doc.createElement('ul');
  log.className = 'board__log';
  log.setAttribute('aria-label', 'What has been fired this session');

  const groups = doc.createElement('div');
  groups.className = 'board__groups';
  root.appendChild(groups);

  const logHeading = doc.createElement('h3');
  logHeading.className = 'board__logHeading';
  logHeading.textContent = 'Fired this session';
  root.append(logHeading, log);

  /**
   * Every device in the estate, for the choices.
   * @returns {Array<object>} the devices
   */
  function devices() {
    const out = [];
    for (const campusId of store.schools()) {
      const registry = store.registryOf(campusId);
      for (const device of registry.devices) out.push(device);
    }
    return out;
  }

  /**
   * The room a device is in.
   * @param {object} device the device
   * @returns {object|null} the room
   */
  function roomOf(device) {
    return store.registryOf(device.campusId)?.rooms.find((r) => r.id === device.roomId) ?? null;
  }

  /**
   * Where one device is, in words a presenter would say out loud.
   * @param {object} device the device
   * @returns {string} the place
   */
  function placeOf(device) {
    const registry = store.registryOf(device.campusId);
    const room = roomOf(device);
    const block = registry?.blocks.find((b) => b.id === device.blockId);
    return [
      campusById(device.campusId).name,
      block?.label,
      room ? `Level ${room.level}` : null,
      room?.label ?? device.roomId,
    ].filter(Boolean).join(' · ');
  }

  /**
   * The default target: what the Dashboard has open, most particular first.
   * @param {Array<object>} all every device
   * @returns {object} the device
   */
  function inherited(all) {
    const s = selection();
    const level = Number(s.level);
    return all.find((d) => d.id === s.device)
      ?? all.find((d) => d.roomId === s.room)
      ?? all.find((d) => d.blockId === s.block && roomOf(d)?.level === level)
      ?? all.find((d) => d.blockId === s.block)
      ?? all.find((d) => d.campusId === s.school)
      ?? all[0];
  }

  /**
   * Fills one select, disabling what holds nothing, and sets its value.
   * @param {HTMLSelectElement} select the select
   * @param {Array<{value: string, label: string, count: number}>} options its options
   * @param {string} value what is chosen
   * @returns {void}
   */
  function fill(select, options, value) {
    select.replaceChildren();
    for (const o of options) {
      const option = doc.createElement('option');
      option.value = o.value;
      option.textContent = o.label;
      option.disabled = o.count === 0;
      select.appendChild(option);
    }
    select.value = value;
  }

  /** Rebuilds all five choices, narrowing each by the one before it. */
  function renderPicker() {
    const all = devices();
    if (all.length === 0) {
      schoolRow.replaceChildren();
      narrow.hidden = true;
      target = null;
      targetNote.textContent = 'Onboard a school first — the board fires at a device that '
        + 'exists.';
      return;
    }
    narrow.hidden = false;

    // **THE TARGET IS INHERITED FROM THE DASHBOARD.** A presenter who has a room on screen and
    // opens the board should be pointing at that room already; making them find it again in
    // front of the buyer is the hunt this whole strip exists to prevent.
    if (target && !all.some((d) => d.topic === target.topic)) target = null;
    if (!target) target = inherited(all);
    const campusId = target.campusId;
    const blockId = target.blockId;
    const here = roomOf(target);

    // --- the school, under its own crest -------------------------------------
    schoolRow.replaceChildren();
    for (const id of store.schools()) {
      const campus = campusById(id);
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'board__school';
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', String(id === campusId));
      button.dataset.active = String(id === campusId);

      const badge = doc.createElement('span');
      badge.className = 'board__crest';
      const url = crestUrl(id);
      if (url) {
        const img = doc.createElement('img');
        img.src = url;
        img.alt = '';
        badge.appendChild(img);
      } else {
        badge.classList.add('board__crest--monogram');
        badge.textContent = monogram(campus.name);
      }
      const name = doc.createElement('span');
      name.className = 'board__schoolName';
      name.textContent = campus.name;
      button.append(badge, name);
      button.addEventListener('click', () => {
        const first = devices().find((d) => d.campusId === id);
        if (first) chooseTarget(first);
      });
      schoolRow.appendChild(button);
    }

    // --- the section, the level, the room, the device -----------------------------
    const registry = store.registryOf(campusId);
    fill(sectionPicker, registry.blocks.map((block) => {
      const count = registry.devices.filter((d) => d.blockId === block.id).length;
      return { value: block.id, label: `${block.label} — ${count} devices`, count };
    }), blockId);

    const block = registry.blocks.find((b) => b.id === blockId);
    const inBlock = registry.devices.filter((d) => d.blockId === blockId);
    const levels = [];
    for (let level = 1; level <= (block?.floors ?? 0); level += 1) {
      const count = inBlock.filter((d) => roomOf(d)?.level === level).length;
      levels.push({ value: String(level), label: `Level ${level} — ${count} devices`, count });
    }
    fill(levelPicker, levels, String(here?.level ?? 1));

    const rooms = registry.rooms
      .filter((r) => r.blockId === blockId && r.level === here?.level)
      .map((r) => ({ room: r, count: inBlock.filter((d) => d.roomId === r.id).length }))
      .sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || a.room.label.localeCompare(b.room.label));
    fill(roomPicker, rooms.map(({ room, count }) => ({
      value: room.id, label: count > 0 ? `${room.label} — ${count}` : `${room.label} — no device`, count,
    })), target.roomId);

    fill(devicePicker, registry.devices.filter((d) => d.roomId === target.roomId).map((d) => ({
      value: d.topic, label: sensorTypeById(d.type).label, count: 1,
    })), target.topic);

    renderTargetNote();
  }

  /**
   * Chooses a target and repaints everything that depends on it.
   * @param {object} device the device
   * @returns {void}
   */
  function chooseTarget(device) {
    target = device;
    renderPicker();
    renderGroups();
  }

  /** Restates what the chosen device is and what it currently reads. */
  function renderTargetNote() {
    if (!target) return;
    const type = sensorTypeById(target.type);
    const held = store.deviceAt(target.topic);
    const status = store.statusOf(target.topic, target.type);
    // NAMED BY ITS PLACE, NEVER BY ITS TOPIC. The presenter reads this line aloud.
    targetNote.textContent = held && held.values
      ? `${placeOf(target)} · ${type.label} · ${status} · reporting every `
        + `${Math.round(type.expectedIntervalMs / 60000)} min`
      : `${placeOf(target)} · ${type.label} · has not reported yet`;
  }

  /**
   * The first device a narrowing choice leads to.
   * @param {(d: object) => boolean} where which devices qualify
   * @returns {void}
   */
  function narrowTo(where) {
    const first = devices().find((d) => d.campusId === target?.campusId && where(d));
    if (first) chooseTarget(first);
  }

  sectionPicker.addEventListener('change', () => narrowTo((d) => d.blockId === sectionPicker.value));
  levelPicker.addEventListener('change', () => narrowTo((d) => d.blockId === target.blockId
    && roomOf(d)?.level === Number(levelPicker.value)));
  roomPicker.addEventListener('change', () => narrowTo((d) => d.roomId === roomPicker.value));
  devicePicker.addEventListener('change', () => narrowTo((d) => d.topic === devicePicker.value));

  /**
   * Fires one scenario at the chosen device.
   * @param {object} scenario the scenario
   * @returns {Promise<void>} once the command has been answered
   */
  async function fire(scenario) {
    if (!target) return;
    let verdict;
    if (scenario.intent === INTENT.SILENCE) {
      verdict = await send('silenceDevice', { topic: target.topic });
    } else if (scenario.intent === INTENT.RESTORE) {
      await send('resolveScenario', { topic: target.topic });
      verdict = await send('resumeDevice', { topic: target.topic });
    } else {
      // RESOLVED AGAINST THE DEVICE ON SCREEN, not against the representative one the
      // catalogue was built from. A circuit is judged against its own rating.
      verdict = await send('fireScenario', {
        scenarioId: scenario.id,
        topic: target.topic,
        deviation: deviationFor(scenario, target),
      });
    }
    fired.add(scenario.id);
    appendLog(scenario, verdict);
    renderTargetNote();
  }

  /**
   * Records a firing, so the board can say what it did rather than only what it can do.
   * @param {object} scenario the scenario
   * @param {object} verdict what came back
   * @returns {void}
   */
  function appendLog(scenario, verdict) {
    const item = doc.createElement('li');
    item.className = 'board__logItem';
    item.dataset.ok = String(Boolean(verdict?.ok));
    const what = doc.createElement('span');
    what.className = 'board__logWhat';
    what.textContent = scenario.label;
    const where = doc.createElement('span');
    where.className = 'board__logWhere';
    // WHERE IT LANDED, IN WORDS. A presenter answering "what did that just do" needs the
    // room, not the string that addresses it.
    where.textContent = target ? placeOf(target) : '';
    const outcome = doc.createElement('span');
    outcome.className = 'board__logOutcome';
    const severity = target ? expectsFor(scenario, target) : scenario.expects;
    outcome.textContent = verdict?.ok
      ? `armed — expect ${severity === 'NORMAL' ? 'no alarm' : severity} after `
        + `${scenario.reports} report${scenario.reports === 1 ? '' : 's'}`
      : (verdict?.sentence ?? 'refused');
    item.append(what, where, outcome);
    log.prepend(item);
  }

  /**
   * Rebuilds the tiles.
   *
   * **WHAT THE CHOSEN DEVICE CAN DO COMES FIRST, AND THE REST STAYS ON SCREEN.** A presenter
   * who has just picked a device wants that device's scenarios in front of them rather than
   * scattered through thirty-two tiles of which most are grey. But removing the others would
   * make the catalogue look smaller than it is, and a presenter cannot answer a question
   * about a capability they can no longer see — so the remainder is grouped under a
   * heading that says why it does not apply, and each tile still names the type it needs.
   *
   * @returns {void}
   */
  function renderGroups() {
    groups.replaceChildren();
    const fireable = [];
    const rest = [];
    for (const group of byDomain()) {
      for (const scenario of group.scenarios) {
        (target && firesAt(scenario, target) ? fireable : rest).push({ group, scenario });
      }
    }

    if (target && fireable.length > 0) {
      const type = sensorTypeById(target.type);
      const section = doc.createElement('section');
      section.className = 'board__group';
      section.dataset.working = 'true';
      const h = doc.createElement('h3');
      h.className = 'board__groupName';
      h.textContent = `${type.glyph} ${type.label}`;
      section.appendChild(h);
      const q = doc.createElement('p');
      q.className = 'board__groupQuestion';
      q.textContent = `${fireable.length} of the ${coverage().scenarios} scenarios can fire `
        + 'at the device you have chosen.';
      section.appendChild(q);
      const grid = doc.createElement('div');
      grid.className = 'board__tiles';
      for (const { scenario } of fireable) grid.appendChild(tile(scenario));
      section.appendChild(grid);
      groups.appendChild(section);
    }

    // THE REST OF THE CATALOGUE, BY DOMAIN, STILL VISIBLE AND STILL SAYING WHY.
    for (const group of byDomain()) {
      const mine = rest.filter((x) => x.group.id === group.id);
      if (mine.length === 0) continue;
      const section = doc.createElement('section');
      section.className = 'board__group';

      const h = doc.createElement('h3');
      h.className = 'board__groupName';
      h.textContent = group.label;
      section.appendChild(h);

      const q = doc.createElement('p');
      q.className = 'board__groupQuestion';
      q.textContent = target
        ? `${group.question} Not applicable to the device you have chosen.`
        : group.question;
      section.appendChild(q);

      const grid = doc.createElement('div');
      grid.className = 'board__tiles';
      for (const { scenario } of mine) grid.appendChild(tile(scenario));
      section.appendChild(grid);
      groups.appendChild(section);
    }
  }

  /**
   * One tile.
   * @param {object} scenario the scenario
   * @returns {HTMLElement} the tile
   */
  function tile(scenario) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    button.dataset.expects = target ? expectsFor(scenario, target) : scenario.expects;
    button.dataset.fired = String(fired.has(scenario.id));

    const canFire = target ? firesAt(scenario, target) : false;
    button.disabled = !canFire || Boolean(inert);
    // WHERE IT CANNOT FIRE, IT STAYS ON SCREEN AND SAYS WHY. A tile that disappears when
    // the wrong device is chosen makes the catalogue look smaller than it is, and a
    // presenter cannot answer a question about a capability they cannot see.
    if (!canFire && scenario.typeId) {
      button.title = `Choose a ${sensorTypeById(scenario.typeId).label} to fire this.`;
    }

    const label = doc.createElement('span');
    label.className = 'tile__label';
    label.textContent = scenario.label;
    button.appendChild(label);

    const promise = doc.createElement('span');
    promise.className = 'tile__promise';
    // The sentence a presenter reads aloud is about the device they are pointing at.
    promise.textContent = target ? promiseFor(scenario, target) : scenario.promise;
    button.appendChild(promise);

    const expects = doc.createElement('span');
    expects.className = 'tile__expects';
    // RESOLVED AGAINST THE ROOM. A door held open is a warning on a staircase and critical
    // on a plant room, and the presenter is pointing at one of them.
    const severity = target ? expectsFor(scenario, target) : scenario.expects;
    expects.textContent = severity === 'NORMAL'
      ? 'Expects no alarm'
      : `Expects ${severity}`;
    button.appendChild(expects);

    // THE PUBLISHED BASIS, ON THE BUTTON. A presenter asked "where does 25 ppm come from"
    // should be reading the answer off the thing they just pressed.
    const basis = doc.createElement('span');
    basis.className = 'tile__basis';
    basis.textContent = scenario.basis;
    button.appendChild(basis);

    button.addEventListener('click', () => fire(scenario));
    return button;
  }

  renderPicker();
  renderGroups();

  return root;
}
