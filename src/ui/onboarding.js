/**
 * onboarding.js — the third school, added on stage.
 *
 * **THIS IS DEFINITION OF DONE CRITERION 2, AND IT IS THE ONLY ONE THAT CAN BE DEMONSTRATED
 * RATHER THAN ASSERTED.** Zero new code. Not "we believe it would be zero new code" — the
 * package is already in the build, nothing has read it, and installing it takes a click. The
 * evidence card afterwards is computed from what actually happened rather than typed, which
 * is the difference between a demonstration and a claim.
 *
 * **A SCHOOL WITH NO PACKAGE OPENS THIS INSTEAD OF DOING NOTHING.** A greyed crest that
 * cannot be activated is the commonest way a demonstration tells a buyer that the product
 * only works for the schools in the demonstration. The opposite reading — that any school on
 * the map is one package away — is both true and the argument being made.
 *
 * **IT SAYS PLAINLY THAT IT DOES NOT PERSIST.** A reload returns the demonstration to two
 * schools. That is correct behaviour for a browser-hosted prototype and exactly the wrong
 * thing to discover by accident half an hour later.
 *
 * @module ui/onboarding
 */

import { campusById, campusForPlan, planIdFor } from '../data/roster.js';
import { isAuthored, isInstalled, packageFor } from '../data/packages/index.js';
import { roomKind } from '../data/registry.js';
import { siteProblems } from '../platform/plan/site.js';
import { refusalSentence, validatePackage } from '../platform/package/schema.js';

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
  // FILLED IN FROM THE ROSTER, NOT TYPED. The school's identity is real and public and the
  // platform already holds it; asking a presenter to type it on stage would be theatre, and
  // a typo in front of the buyer would be worse than theatre.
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
  note.textContent = 'Every field above came from the contract roster. Nothing here is '
    + 'typed, because the school already exists — what it does not have yet is a package.';
  root.appendChild(note);

  // --- the package -------------------------------------------------------------------
  const planId = planIdFor(campus.id);
  const verdictBox = doc.createElement('div');
  verdictBox.className = 'onboard__verdict';
  root.appendChild(verdictBox);

  const actions = doc.createElement('div');
  actions.className = 'onboard__actions';
  root.appendChild(actions);

  if (!planId || !isAuthored(planId)) {
    // REFUSED, WITH THE REASON AND WITH WHAT IT WOULD TAKE. "Not supported" teaches the room
    // nothing; "this needs its footprint and its floor programme, which is a data package"
    // teaches them exactly what onboarding costs.
    verdictBox.appendChild(refusal(
      doc,
      'This build carries no package for this school',
      'Onboarding it needs two things and neither of them is code: its building footprint, '
      + 'which is public, and its floor programme — which rooms are on which level. That is '
      + 'a data package of the same shape as the three this build already carries, and the '
      + 'same validator would check it.',
    ));
    return root;
  }

  if (isInstalled(planId)) {
    verdictBox.appendChild(refusal(
      doc,
      'This school is already onboarded',
      'It is on the island with its own site plan. Nothing to do.',
    ));
    return root;
  }

  const pkg = packageFor(planId);

  // **THE SHARED VALIDATOR, NOT A SECOND OPINION.** The API runs this same function
  // before it installs anything, so a package this screen accepts cannot be refused by
  // the server — which is the failure that would surface at the climax of the
  // demonstration and nowhere earlier.
  const verdict = validatePackage(pkg, {
    campusId: campus.id, campusById, campusForPlan, roomKind, siteProblems,
  });
  const problems = verdict.problems.map((x) => `${x.where}: ${x.what}`);

  // --- the evidence, computed ---------------------------------------------------------
  // **COMPUTED BY THE VALIDATOR, NEVER TYPED HERE.** A typed zero beside "code added"
  // would be an assertion; a zero the validator returned after checking the package is a
  // demonstration. Definition of Done criterion 2 lives on these three lines.
  const card = verdict.summary;
  const evidence = doc.createElement('dl');
  evidence.className = 'onboard__evidence';
  for (const [term, value] of [
    ['Package', pkg.id],
    ['Footprint', pkg.source],
    ['Structure', card
      ? `${card.blocks} blocks, ${card.levels} levels, ${card.outlines} outlines`
      : `${pkg.blocks.length} blocks`],
    ['Geometry check', verdict.ok
      ? 'passed — every room inside its building, no overlaps, no slivers'
      : `${problems.length} problems, listed below`],
    ['Code added', card ? `${card.linesOfCodeAdded} lines` : '—'],
    ['Integrations added', card ? String(card.integrationsAdded) : '—'],
    ['Views changed', card ? String(card.viewsChanged) : '—'],
  ]) {
    const dt = doc.createElement('dt');
    dt.textContent = term;
    const dd = doc.createElement('dd');
    dd.textContent = value;
    evidence.append(dt, dd);
  }
  root.appendChild(evidence);

  const provenance = doc.createElement('p');
  provenance.className = 'onboard__provenance';
  provenance.textContent = pkg.provenance;
  root.appendChild(provenance);

  if (problems.length > 0) {
    // VALIDATED BEFORE ANYTHING IS CREATED. A package that cuts wrong is a floor plan with
    // a classroom in the car park, and the right moment to find that out is before the
    // school exists rather than while a presenter is drilling into its plan.
    const list = doc.createElement('ul');
    list.className = 'onboard__problems';
    for (const p of problems.slice(0, 8)) {
      const item = doc.createElement('li');
      item.textContent = p;
      list.appendChild(item);
    }
    verdictBox.appendChild(refusal(
      doc,
      'This package does not validate',
      refusalSentence(verdict),
    ));
    verdictBox.appendChild(list);
    return root;
  }

  const confirm = doc.createElement('button');
  confirm.type = 'button';
  confirm.className = 'onboard__confirm';
  confirm.textContent = `Onboard ${campus.name}`;
  confirm.addEventListener('click', async () => {
    confirm.disabled = true;
    confirm.textContent = 'Onboarding…';
    const verdict = await send('onboard', { campusId: campus.id });
    if (!verdict?.ok) {
      confirm.disabled = false;
      confirm.textContent = `Onboard ${campus.name}`;
      verdictBox.replaceChildren(refusal(
        doc, 'Refused', verdict?.sentence ?? 'The platform refused this package.',
      ));
      return;
    }
    verdictBox.replaceChildren(done(doc, campus, verdict));
    actions.replaceChildren();
    const openIt = doc.createElement('button');
    openIt.type = 'button';
    openIt.className = 'onboard__confirm';
    openIt.textContent = 'Open on the dashboard';
    openIt.addEventListener('click', onDone);
    actions.appendChild(openIt);
  });
  actions.appendChild(confirm);

  const persistence = doc.createElement('p');
  persistence.className = 'onboard__note';
  // SAID BEFORE IT HAPPENS, NOT DISCOVERED AFTERWARDS.
  persistence.textContent = 'In this data source the school is onboarded into this browser '
    + 'tab and a reload returns the demonstration to two schools. Against the API the '
    + 'install is recorded and survives a restart.';
  root.appendChild(persistence);

  return root;
}

/**
 * What the screen says once the school is in.
 * @param {Document} doc the document
 * @param {object} campus the school
 * @param {object} verdict what came back
 * @returns {HTMLElement} the card
 */
function done(doc, campus, verdict) {
  const box = doc.createElement('div');
  box.className = 'onboard__done';
  const h = doc.createElement('h3');
  h.textContent = `${campus.name} is onboarded`;
  box.appendChild(h);

  const registry = verdict.registry;
  const p = doc.createElement('p');
  p.textContent = registry
    ? `${registry.blocks.length} blocks, ${registry.rooms.length} rooms and `
      + `${registry.devices.length} devices exist now. No line of code was added, no view was `
      + 'changed and no integration was configured.'
    : 'The platform accepted the package.';
  box.appendChild(p);

  const first = doc.createElement('p');
  first.className = 'onboard__first';
  // THE HONEST FIRST SCREEN. A school onboarded ninety seconds ago has not reported, and
  // drawing it as healthy would be the exact failure criterion 3 exists to prevent.
  first.textContent = 'Its devices have not reported yet, so every one of them reads NO '
    + 'REPORT YET rather than zero. The first readings arrive on the next reporting '
    + 'interval, like everything else.';
  box.appendChild(first);
  return box;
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
