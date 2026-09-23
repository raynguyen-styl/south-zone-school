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
import { sensorTypeById } from '../data/taxonomy.js';

/**
 * Mounts the control board.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.store the store
 * @param {(name: string, args: object) => Promise<object>} options.send sends a command
 * @param {() => void} options.onClose closes the drawer
 * @returns {HTMLElement} the board
 */
export function mountControlBoard({ doc, store, send, onClose }) {
  const root = doc.createElement('section');
  root.className = 'board';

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

  const meter = doc.createElement('p');
  meter.className = 'board__meter';
  meter.setAttribute('aria-live', 'polite');
  root.appendChild(meter);

  // --- the target ---------------------------------------------------------------
  const targetBox = doc.createElement('div');
  targetBox.className = 'board__target';
  root.appendChild(targetBox);

  const targetLabel = doc.createElement('label');
  targetLabel.className = 'board__targetLabel';
  targetLabel.textContent = 'Fire at';
  targetBox.appendChild(targetLabel);

  const picker = doc.createElement('select');
  picker.className = 'board__picker';
  targetLabel.appendChild(picker);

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

  /** Rebuilds the device picker. */
  function renderPicker() {
    const all = devices();
    picker.replaceChildren();
    if (all.length === 0) {
      const option = doc.createElement('option');
      option.textContent = 'no school is onboarded yet';
      option.disabled = true;
      picker.appendChild(option);
      picker.disabled = true;
      targetNote.textContent = 'Onboard a school first — the board fires at a device that '
        + 'exists.';
      return;
    }
    picker.disabled = false;

    // Grouped by school, then by room, because that is how a presenter thinks about where
    // they are pointing — and the group labels carry the school names the views may not.
    const bySchool = new Map();
    for (const d of all) {
      if (!bySchool.has(d.campusId)) bySchool.set(d.campusId, []);
      bySchool.get(d.campusId).push(d);
    }
    for (const [campusId, list] of bySchool) {
      const group = doc.createElement('optgroup');
      group.label = campusById(campusId).name;
      for (const d of list) {
        const type = sensorTypeById(d.type);
        const option = doc.createElement('option');
        option.value = d.topic;
        const registry = store.registryOf(campusId);
        const room = registry.rooms.find((r) => r.id === d.roomId);
        option.textContent = `${room?.label ?? d.roomId} — ${type.label}`;
        group.appendChild(option);
      }
      picker.appendChild(group);
    }
    target = target && all.some((d) => d.topic === target.topic)
      ? target
      : all[0];
    picker.value = target.topic;
    renderTargetNote();
  }

  /** Restates what the chosen device is and what it currently reads. */
  function renderTargetNote() {
    if (!target) return;
    const type = sensorTypeById(target.type);
    const held = store.deviceAt(target.topic);
    const status = store.statusOf(target.topic, target.type);
    targetNote.textContent = held && held.values
      ? `${type.label} · ${status} · reporting every `
        + `${Math.round(type.expectedIntervalMs / 60000)} min · ${target.topic}`
      : `${type.label} · has not reported yet · ${target.topic}`;
  }

  picker.addEventListener('change', () => {
    target = devices().find((d) => d.topic === picker.value) ?? null;
    renderTargetNote();
    renderGroups();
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
    where.textContent = target ? target.topic : '';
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

  /** Rebuilds the tiles. */
  function renderGroups() {
    groups.replaceChildren();
    for (const group of byDomain()) {
      const section = doc.createElement('section');
      section.className = 'board__group';

      const h = doc.createElement('h3');
      h.className = 'board__groupName';
      h.textContent = group.label;
      section.appendChild(h);

      const q = doc.createElement('p');
      q.className = 'board__groupQuestion';
      q.textContent = group.question;
      section.appendChild(q);

      const grid = doc.createElement('div');
      grid.className = 'board__tiles';
      for (const scenario of group.scenarios) {
        grid.appendChild(tile(scenario));
      }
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
    button.disabled = !canFire;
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
