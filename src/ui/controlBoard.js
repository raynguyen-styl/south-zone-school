/**
 * controlBoard.js — the presenter's instrument, replacing a script nobody could deviate from.
 *
 * **THE OLD DEMONSTRATION COULD SHOW FOUR THINGS.** This can show everything the platform
 * supports, because the tiles are derived from the taxonomy and the published threshold table
 * rather than written by hand. The meter at the top counts what this session has actually
 * fired, against what exists, so a presenter can answer *have we seen everything* with a
 * number rather than a feeling.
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
 * **THE TARGET IS PICKED THE WAY THE DASHBOARD DRILLS: SCHOOL, THEN SECTION, THEN DEVICE.** One
 * flat list of every device in the estate was faster to build and is the exact failure the
 * target strip was meant to prevent — a presenter hunting a dropdown in front of a buyer
 * reads as somebody who does not know their own product. Three narrow choices are quicker
 * than one long one, and they teach the same model the product is arguing for rather than a
 * second, flatter one.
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
 * @param {() => void} options.onClose closes the board
 * @param {string|null} [options.inert] why the board can do nothing right now, or null when it can
 * @returns {HTMLElement} the board
 */
export function mountControlBoard({
  doc, store, send, onClose, selection = () => ({}), inert = null,
}) {
  const root = doc.createElement('section');
  root.className = 'board';
  if (inert) root.dataset.inert = 'true';

  /** What has been fired this session, so the meter counts the truth. */
  const fired = new Set();
  /** Which device the next tile fires at. */
  let target = null;

  const header = doc.createElement('header');
  header.className = 'board__header';
  root.appendChild(header);

  const title = doc.createElement('h2');
  title.textContent = 'Control board';
  header.appendChild(title);

  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'board__close';
  close.textContent = 'Close';
  close.addEventListener('click', onClose);
  header.appendChild(close);

  // The board's own explanation is a tooltip on its heading. The meter below states the
  // fact that matters — what the catalogue reaches — in one line.
  title.title = 'Every condition this platform can raise, derived from the twelve sensor '
    + 'types and the published threshold table. The rule engine does the judging; the board '
    + 'only changes what the sensor reports.';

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

  const meter = doc.createElement('p');
  meter.className = 'board__meter';
  meter.setAttribute('aria-live', 'polite');
  root.appendChild(meter);

  // --- the target ---------------------------------------------------------------
  const targetBox = doc.createElement('div');
  targetBox.className = 'board__target';
  root.appendChild(targetBox);

  const targetHeading = doc.createElement('h3');
  targetHeading.className = 'board__targetHeading';
  targetHeading.textContent = 'Fire at';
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

  const sectionLabel = doc.createElement('label');
  sectionLabel.className = 'board__pickerLabel';
  sectionLabel.textContent = 'Section';
  const sectionPicker = doc.createElement('select');
  sectionPicker.className = 'board__picker';
  sectionLabel.appendChild(sectionPicker);
  narrow.appendChild(sectionLabel);

  const picker = doc.createElement('select');
  picker.className = 'board__picker';
  const deviceLabel = doc.createElement('label');
  deviceLabel.className = 'board__pickerLabel';
  deviceLabel.textContent = 'Device';
  deviceLabel.appendChild(picker);
  narrow.appendChild(deviceLabel);

  /**
   * A random device of a chosen type.
   *
   * **THE ALTERNATIVE TO HUNTING FOR ONE.** A presenter who wants to fire an ammonia
   * scenario wants a washroom air sensor, not a particular washroom air sensor, and making
   * them find one in front of the room is the failure this whole strip exists to avoid. The
   * device it picks is always one the scenario can actually fire at.
   */
  const randomLabel = doc.createElement('label');
  randomLabel.className = 'board__pickerLabel';
  randomLabel.textContent = 'Or any';
  const randomPicker = doc.createElement('select');
  randomPicker.className = 'board__picker board__picker--any';
  randomLabel.appendChild(randomPicker);
  narrow.appendChild(randomLabel);

  const targetNote = doc.createElement('p');
  targetNote.className = 'board__targetNote';
  targetBox.appendChild(targetNote);

  /** Which school and section the three choices have narrowed to. */
  let campusId = null;
  let blockId = null;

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
   * Every device in the estate, for the picker.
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
   * Where one device is, in words a presenter would say out loud.
   * @param {object} device the device
   * @returns {string} the place
   */
  function placeOf(device) {
    const registry = store.registryOf(device.campusId);
    const room = registry?.rooms.find((r) => r.id === device.roomId);
    const block = registry?.blocks.find((b) => b.id === device.blockId);
    return [
      campusById(device.campusId).name,
      block?.label,
      room?.label ?? device.roomId,
    ].filter(Boolean).join(' · ');
  }

  /** Rebuilds all three choices, narrowing each by the one before it. */
  function renderPicker() {
    const all = devices();
    if (all.length === 0) {
      schoolRow.replaceChildren();
      narrow.hidden = true;
      picker.disabled = true;
      target = null;
      targetNote.textContent = 'Onboard a school first — the board fires at a device that '
        + 'exists.';
      return;
    }
    narrow.hidden = false;
    picker.disabled = false;

    // **THE TARGET IS INHERITED FROM THE DASHBOARD.** A presenter who has a room on screen and
    // opens the board should be pointing at that room already; making them find it again in
    // front of the buyer is the hunt this whole strip exists to prevent.
    if (target && !all.some((d) => d.topic === target.topic)) target = null;
    if (!target) {
      const s = selection();
      target = all.find((d) => d.id === s.device)
        ?? all.find((d) => d.roomId === s.room)
        ?? all.find((d) => d.blockId === s.block)
        ?? all.find((d) => d.campusId === s.school)
        ?? all[0];
    }
    campusId = target.campusId;
    blockId = target.blockId;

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

    // --- the section within it --------------------------------------------------
    const registry = store.registryOf(campusId);
    sectionPicker.replaceChildren();
    for (const block of registry.blocks) {
      const option = doc.createElement('option');
      option.value = block.id;
      const count = registry.devices.filter((d) => d.blockId === block.id).length;
      option.textContent = `${block.label} — ${count} devices`;
      option.disabled = count === 0;
      sectionPicker.appendChild(option);
    }
    sectionPicker.value = blockId;

    // --- the device within that --------------------------------------------------
    picker.replaceChildren();
    const here = registry.devices.filter((d) => d.blockId === blockId);
    for (const d of here) {
      const type = sensorTypeById(d.type);
      const room = registry.rooms.find((r) => r.id === d.roomId);
      const option = doc.createElement('option');
      option.value = d.topic;
      option.textContent = `${room?.label ?? d.roomId} — ${type.label}`;
      picker.appendChild(option);
    }
    picker.value = target.topic;

    // --- or any device of a type ---------------------------------------------------
    randomPicker.replaceChildren();
    const blank = doc.createElement('option');
    blank.value = '';
    blank.textContent = 'sensor type…';
    randomPicker.appendChild(blank);
    const types = [...new Set(all.map((d) => d.type))]
      .map((id) => sensorTypeById(id))
      .sort((a, b) => a.label.localeCompare(b.label));
    for (const type of types) {
      const option = doc.createElement('option');
      option.value = type.id;
      option.textContent = `${type.glyph} ${type.label}`;
      randomPicker.appendChild(option);
    }
    randomPicker.value = '';

    renderTargetNote();
  }

  /**
   * Chooses a target and repaints everything that depends on it.
   * @param {object} device the device
   * @returns {void}
   */
  function chooseTarget(device) {
    target = device;
    campusId = device.campusId;
    blockId = device.blockId;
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

  sectionPicker.addEventListener('change', () => {
    const first = devices().find(
      (d) => d.campusId === campusId && d.blockId === sectionPicker.value,
    );
    if (first) chooseTarget(first);
  });

  picker.addEventListener('change', () => {
    const chosen = devices().find((d) => d.topic === picker.value);
    if (chosen) chooseTarget(chosen);
  });

  randomPicker.addEventListener('change', () => {
    if (!randomPicker.value) return;
    const of = devices().filter((d) => d.type === randomPicker.value);
    if (of.length === 0) return;
    chooseTarget(of[Math.floor(Math.random() * of.length)]);
  });

  /** Restates how much of the catalogue this session has fired. */
  function renderMeter() {
    const c = coverage();
    const domains = new Set(
      [...fired].map((id) => byDomain().find((g) => g.scenarios.some((s) => s.id === id))?.id),
    );
    // "all 12 sensor types" is the phrase `qa/smoke.mjs` looks for, and it is also the
    // only claim on this line a reader could not verify by counting the tiles.
    meter.textContent = `${fired.size} of ${c.scenarios} fired this session · `
      + `${domains.size} of ${c.domains.length + 1} groups · reaches all `
      + `${c.types.length} sensor types and all ${c.domains.length} domains`;
    meter.title = 'Nothing in the taxonomy is unreachable from this board, and a build gate '
      + 'fails if that stops being true.';
  }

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
    renderMeter();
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
  renderMeter();

  return root;
}
