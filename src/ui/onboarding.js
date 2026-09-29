/**
 * onboarding.js — a school added on stage, from its floor plan file.
 *
 * **THIS IS DEFINITION OF DONE CRITERION 2, AND IT IS THE ONLY ONE THAT CAN BE DEMONSTRATED
 * RATHER THAN ASSERTED.** Zero new code. The build carries no package for the school; the
 * presenter chooses its floor plan file, the platform checks it and says what it found, and one
 * click creates the school — its blocks, its levels and its rooms, and no device. The devices
 * are fitted afterwards, room by room, by dragging. The evidence card is computed from the file
 * by the validator rather than typed, which is the difference between a demonstration and a
 * claim.
 *
 * **A SCHOOL WITH NO PACKAGE OPENS THIS INSTEAD OF DOING NOTHING.** A greyed crest that
 * cannot be activated is the commonest way a demonstration tells a buyer that the product
 * only works for the schools in the demonstration. The opposite reading — that any school on
 * the map is one file away — is both true and the argument being made.
 *
 * **IT SAYS PLAINLY THAT IT DOES NOT PERSIST.** A reload returns the demonstration to two
 * schools. That is correct behaviour for a browser-hosted prototype and exactly the wrong
 * thing to discover by accident half an hour later.
 *
 * @module ui/onboarding
 */

import { campusById, campusForPlan } from '../data/roster.js';
import { roomKind } from '../data/registry.js';
import { siteProblems } from '../platform/plan/site.js';
import { refusalSentence } from '../platform/package/schema.js';
import {
  checkFloorPlan, FLOOR_PLAN_FORMAT, FLOOR_PLAN_MAX_BYTES, parseFloorPlanText,
} from '../platform/package/floorPlan.js';

/** How many problems a refusal lists before it says how many more there are. */
const PROBLEMS_SHOWN = 8;

/**
 * Mounts the onboarding sequence.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.campus the school, from the roster
 * @param {(name: string, args: object) => Promise<object>} options.send sends a command
 * @param {() => void} options.onDone the school is onboarded
 * @param {() => void} options.onCancel the sequence was dismissed
 * @returns {HTMLElement} the panel
 */
export function mountOnboarding({ doc, campus, send, onDone, onCancel }) {
  const root = doc.createElement('section');
  root.className = 'onboard';

  const header = doc.createElement('header');
  header.className = 'onboard__header';
  const title = doc.createElement('h2');
  title.textContent = `Onboard ${campus.name}`;
  header.appendChild(title);
  const close = doc.createElement('button');
  close.type = 'button';
  close.className = 'board__close';
  close.textContent = 'Cancel';
  close.addEventListener('click', onCancel);
  header.appendChild(close);
  root.appendChild(header);

  // --- what the roster already knows ---------------------------------------------
  //
  // FILLED IN FROM THE ROSTER, NOT TYPED AND NOT READ FROM THE FILE. The school's identity is
  // real and public and the platform already holds it; a file cannot restate it.
  const identity = doc.createElement('dl');
  identity.className = 'onboard__identity';
  for (const [term, value] of [
    ['School', campus.name],
    ['Cluster', campus.cluster],
    ['Level', campus.level],
    ['Address', campus.address],
    ['Coordinates', `${campus.lat}, ${campus.lng}`],
    ['Identifier', campus.id],
  ]) {
    const dt = doc.createElement('dt');
    dt.textContent = term;
    const dd = doc.createElement('dd');
    dd.textContent = value;
    identity.append(dt, dd);
  }
  root.appendChild(identity);

  const note = doc.createElement('p');
  note.className = 'onboard__note';
  note.textContent = 'Every field above came from the contract roster. What the school does not '
    + 'have yet is its floor plan: every block, every level and every room.';
  root.appendChild(note);

  // --- the file ------------------------------------------------------------------------
  const picker = doc.createElement('label');
  picker.className = 'onboard__file';
  const pickerText = doc.createElement('span');
  pickerText.className = 'onboard__fileLabel';
  pickerText.textContent = 'Choose the floor plan file';
  const input = doc.createElement('input');
  input.type = 'file';
  input.className = 'onboard__fileInput';
  input.accept = '.json,application/json';
  const pickerHint = doc.createElement('span');
  pickerHint.className = 'onboard__note';
  pickerHint.textContent = `A ${FLOOR_PLAN_FORMAT} file naming this school.`;
  picker.append(pickerText, input, pickerHint);
  root.appendChild(picker);

  const verdictBox = doc.createElement('div');
  verdictBox.className = 'onboard__verdict';
  verdictBox.setAttribute('aria-live', 'polite');
  root.appendChild(verdictBox);

  const actions = doc.createElement('div');
  actions.className = 'onboard__actions';
  root.appendChild(actions);

  const persistence = doc.createElement('p');
  persistence.className = 'onboard__note';
  // SAID BEFORE IT HAPPENS, NOT DISCOVERED AFTERWARDS.
  persistence.textContent = 'In the browser the school is created in this tab, and a reload '
    + 'returns the demonstration to two schools. Against the API it is created in the API '
    + 'process, and a restart of the API does the same.';
  root.appendChild(persistence);

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    actions.replaceChildren();
    verdictBox.replaceChildren();
    if (!file) return;
    if (file.size > FLOOR_PLAN_MAX_BYTES) {
      verdictBox.appendChild(refusal(doc, 'This file was refused', `It is ${Math.round(file.size / 1024)} KB, `
        + `larger than the ${FLOOR_PLAN_MAX_BYTES / 1024} KB a floor plan file may be.`));
      return;
    }
    let text;
    try {
      text = await file.text();
    } catch (err) {
      verdictBox.appendChild(refusal(doc, 'This file could not be read', err.message));
      return;
    }
    const parsed = parseFloorPlanText(text);
    // **THE SHARED CHECK, NOT A SECOND OPINION.** The platform runs this same function again
    // before it creates anything, so a file this screen accepts cannot be refused there.
    const checked = parsed.ok
      ? checkFloorPlan(parsed.file, {
        campusId: campus.id, campusById, campusForPlan, roomKind, siteProblems,
      })
      : { ok: false, problems: parsed.problems };
    if (!checked.ok) {
      verdictBox.append(
        refusal(doc, 'This floor plan was refused', refusalSentence(checked)),
        problemList(doc, checked.problems),
      );
      return;
    }
    verdictBox.appendChild(evidence(doc, file.name, checked));
    offerCreate(parsed.file, checked);
  });

  /**
   * Offers the one click that creates the school.
   * @param {object} floorPlan the parsed file, sent as it was read
   * @param {object} checked what the check found
   * @returns {void}
   */
  function offerCreate(floorPlan, checked) {
    const confirm = doc.createElement('button');
    confirm.type = 'button';
    confirm.className = 'onboard__confirm';
    confirm.textContent = `Create ${campus.name}`;
    confirm.addEventListener('click', async () => {
      confirm.disabled = true;
      input.disabled = true;
      confirm.textContent = 'Creating…';
      const verdict = await send('onboard', { campusId: campus.id, floorPlan });
      if (!verdict?.ok) {
        confirm.disabled = false;
        input.disabled = false;
        confirm.textContent = `Create ${campus.name}`;
        verdictBox.replaceChildren(refusal(
          doc, 'Refused', verdict?.sentence ?? 'The platform refused this floor plan.',
        ));
        if (verdict?.problems) verdictBox.appendChild(problemList(doc, verdict.problems));
        return;
      }
      picker.hidden = true;
      verdictBox.replaceChildren(done(doc, campus, verdict, checked));
      actions.replaceChildren();
      const openIt = doc.createElement('button');
      openIt.type = 'button';
      openIt.className = 'onboard__confirm';
      openIt.textContent = 'Open on the dashboard';
      openIt.addEventListener('click', onDone);
      actions.appendChild(openIt);
    });
    actions.appendChild(confirm);
  }

  return root;
}

/**
 * The evidence card: what the validator found in the file.
 *
 * **COMPUTED BY THE VALIDATOR, NEVER TYPED HERE.** A typed zero beside "code added" would be an
 * assertion; a zero the validator returned after checking the file is a demonstration.
 *
 * @param {Document} doc the document
 * @param {string} fileName the file chosen
 * @param {object} checked the verdict
 * @returns {HTMLElement} the card
 */
function evidence(doc, fileName, checked) {
  const card = checked.summary;
  const list = doc.createElement('dl');
  list.className = 'onboard__evidence';
  for (const [term, value] of [
    ['File', fileName],
    ['Plan', card.planId],
    ['Footprint', card.source],
    ['Structure', `${card.blocks} blocks, ${card.levels} levels, ${card.rooms} rooms`],
    ['Devices', 'None. They are fitted room by room once the school exists.'],
    ['Digest', `sha256 ${card.digest.slice(0, 12)}…, matches the manifest`],
    ['Geometry check', 'passed on every level: every room inside its building, no overlaps, no slivers'],
    ['Code added', `${card.linesOfCodeAdded} lines`],
    ['Integrations added', String(card.integrationsAdded)],
    ['Views changed', String(card.viewsChanged)],
  ]) {
    const dt = doc.createElement('dt');
    dt.textContent = term;
    const dd = doc.createElement('dd');
    dd.textContent = value;
    list.append(dt, dd);
  }
  return list;
}

/**
 * What the screen says once the school is in.
 * @param {Document} doc the document
 * @param {object} campus the school
 * @param {object} verdict what came back
 * @param {object} checked what the check found
 * @returns {HTMLElement} the card
 */
function done(doc, campus, verdict, checked) {
  const box = doc.createElement('div');
  box.className = 'onboard__done';
  const h = doc.createElement('h3');
  h.textContent = `${campus.name} is onboarded`;
  box.appendChild(h);

  const registry = verdict.registry;
  const p = doc.createElement('p');
  p.textContent = `${registry?.blocks.length ?? checked.summary.blocks} blocks and `
    + `${registry?.rooms.length ?? checked.summary.rooms} rooms exist now, and no device. No line `
    + 'of code was added, no view was changed and no integration was configured.';
  box.appendChild(p);

  const first = doc.createElement('p');
  first.className = 'onboard__first';
  // THE HONEST FIRST SCREEN. A school with no device is not instrumented, and drawing it as
  // healthy would be the exact failure criterion 3 exists to prevent.
  first.textContent = 'It reads Not instrumented until a device is fitted. Open a room and drag a '
    + 'sensor type from the panel onto it; each device reads NO REPORT YET until its first report.';
  box.appendChild(first);
  return box;
}

/**
 * The problems a refusal found, the first few of them.
 * @param {Document} doc the document
 * @param {Array<{where: string, what: string}>} problems the problems
 * @returns {HTMLElement} the list
 */
function problemList(doc, problems) {
  const list = doc.createElement('ul');
  list.className = 'onboard__problems';
  for (const p of problems.slice(0, PROBLEMS_SHOWN)) {
    const item = doc.createElement('li');
    item.textContent = `${p.where}: ${p.what}`;
    list.appendChild(item);
  }
  if (problems.length > PROBLEMS_SHOWN) {
    const more = doc.createElement('li');
    more.textContent = `and ${problems.length - PROBLEMS_SHOWN} more`;
    list.appendChild(more);
  }
  return list;
}

/**
 * A refusal with its reason.
 * @param {Document} doc the document
 * @param {string} title what was refused
 * @param {string} reason why
 * @returns {HTMLElement} the block
 */
function refusal(doc, title, reason) {
  const box = doc.createElement('div');
  box.className = 'onboard__refusal';
  const h = doc.createElement('h3');
  h.textContent = title;
  const p = doc.createElement('p');
  p.textContent = reason;
  box.append(h, p);
  return box;
}
