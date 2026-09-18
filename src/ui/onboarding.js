/**
 * onboarding.js — the form that adds a school, and the evidence that it cost nothing.
 *
 * **THIS IS THE ONLY PLACE IN THE PRODUCT WHERE DEFINITION OF DONE CRITERION 2 IS VISIBLE.**
 * The property it demonstrates has held since `szs-campus-model`: the registry generator is
 * a pure function of a campus identifier, a campus's random stream is seeded from that
 * identifier, and every topic names its school before its sensor type so the whole estate
 * rolls up through one subscription. None of that is visible from the buyer's chair, and a
 * claim nobody can see is a claim on a slide.
 *
 * **THE PANEL PROVES RATHER THAN ASSERTS.** Three of its four figures are computed from the
 * campus that was just created — the generated counts, a real topic off one of its devices,
 * and a real match of every one of those topics against the estate subscription. The fourth
 * is the elapsed time, measured in `main.js`, which is the only module allowed to read a
 * clock. There is deliberately no "files changed: 0" line: it would be true, and it would be
 * worth nothing, because it is exactly what a slide says.
 *
 * **NO SCHOOL IS NAMED HERE.** Not as a placeholder, not as a default, not in a comment.
 * `qa/no-campus-literals.mjs` enforces it, and the enforcement is the point: a form that
 * worked because it had been rehearsed with one school would be the precise failure
 * criterion 2 exists to disprove.
 *
 * @module ui/onboarding
 */

import {
  GEOCODING_NOTE, LEVELS, ONBOARDING_PROVENANCE, SESSION_ONLY_NOTE,
} from '../data/onboarding.js';

/**
 * The fields, in reading order.
 *
 * A table rather than markup, for the same reason the room kinds are a table: the order,
 * the labels and which fields are optional are all one thing a reviewer reads once.
 *
 * @type {ReadonlyArray<Readonly<{key: string, label: string, type: string, hint?: string, options?: ReadonlyArray<string>}>>}
 */
const FIELDS = Object.freeze([
  Object.freeze({ key: 'name', label: 'School name', type: 'text' }),
  Object.freeze({ key: 'level', label: 'Level', type: 'select', options: LEVELS }),
  Object.freeze({ key: 'cluster', label: 'Cluster', type: 'select' }),
  Object.freeze({ key: 'street', label: 'Street address', type: 'text' }),
  Object.freeze({ key: 'postalCode', label: 'Postal code', type: 'text' }),
  Object.freeze({
    key: 'lat', label: 'Latitude', type: 'text', hint: 'optional',
  }),
  Object.freeze({
    key: 'lng', label: 'Longitude', type: 'text', hint: 'optional',
  }),
]);

/**
 * Why an onboarded campus is not drawn on the map.
 *
 * **THE MAP IS FITTED TO THE CONTRACT ESTATE AT BOOT AND IS NOT REFITTED.** Refitting it
 * would move all 48 existing pins the moment a campus is added — which looks like the
 * platform reacting to the new school by rearranging everything else, the exact opposite of
 * what this demonstration claims. The campus is ranked in the list like any other; only its
 * pin is missing, and only the pin is cosmetic.
 */
const MAP_NOTE = 'The map is fitted to the campuses under contract and is not refitted '
  + 'mid-session, so an onboarded campus is listed rather than pinned. Everything else '
  + 'about it — estate, readings, ranking, dispatch — is identical to any other campus.';

/**
 * Creates the onboarding panel.
 *
 * @param {HTMLElement} mount where it goes
 * @param {object} options options
 * @param {ReadonlyArray<{id: string, label: string}>} options.clusters selectable clusters
 * @param {(draft: object) => object} options.onSubmit performs the onboarding and returns
 *   either `{ok: false, field, message}` or `{ok: true, evidence}`
 * @returns {{element: HTMLElement, open: () => void, close: () => void}} the panel
 */
export function createOnboarding(mount, { clusters, onSubmit }) {
  const root = document.createElement('section');
  root.className = 'onboard';
  root.hidden = true;
  root.setAttribute('aria-label', 'Add a campus');

  const title = document.createElement('h2');
  title.className = 'onboard__title';
  title.textContent = 'Add a campus';

  const lede = document.createElement('p');
  lede.className = 'onboard__lede';
  lede.textContent = 'Enter a campus and the platform will generate its estate and begin '
    + 'monitoring it. Nothing is rebuilt and the page is not reloaded.';

  const form = document.createElement('form');
  form.className = 'onboard__form';
  form.noValidate = true;

  /** @type {Map<string, {input: HTMLInputElement|HTMLSelectElement, error: HTMLElement}>} */
  const fields = new Map();

  for (const spec of FIELDS) {
    const wrap = document.createElement('div');
    wrap.className = 'onboard__field';

    const id = `onboard-${spec.key}`;
    const label = document.createElement('label');
    label.className = 'onboard__label';
    label.htmlFor = id;
    label.textContent = spec.label;
    if (spec.hint) {
      const hint = document.createElement('span');
      hint.className = 'onboard__hint';
      hint.textContent = spec.hint;
      label.append(' ', hint);
    }

    /** @type {HTMLInputElement|HTMLSelectElement} */
    let input;
    if (spec.type === 'select') {
      input = document.createElement('select');
      const options = spec.options ?? clusters.map((c) => c.id);
      const blank = document.createElement('option');
      blank.value = '';
      blank.textContent = '—';
      input.append(blank);
      for (const value of options) {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = value;
        input.append(opt);
      }
    } else {
      input = document.createElement('input');
      input.type = 'text';
      // Off deliberately: a browser offering the presenter's own address mid-demo is a
      // distraction at best and somebody's home address on a projector at worst.
      input.autocomplete = 'off';
    }
    input.id = id;
    input.className = 'onboard__input';
    input.name = spec.key;

    // THE MESSAGE IS TEXT, NOT A COLOUR. DoD 5 — a red border alone tells a colour-blind
    // reader, or anyone looking at a washed-out projector, nothing at all.
    const error = document.createElement('p');
    error.className = 'onboard__error';
    error.id = `${id}-error`;
    error.hidden = true;
    input.setAttribute('aria-describedby', error.id);

    // EVERY SELECT IN THE PRODUCT WEARS THE SAME CHEVRON. A <select> cannot carry a
    // pseudo-element, so the one the rest of the app draws lives on a shell around it —
    // the same shell the savings scope control uses. The select itself is untouched: it
    // keeps its id, its class, its name and its options.
    if (input.tagName === 'SELECT') {
      const shell = document.createElement('span');
      shell.className = 'select-shell select-shell--block';
      shell.append(input);
      wrap.append(label, shell, error);
    } else {
      wrap.append(label, input, error);
    }
    form.append(wrap);
    fields.set(spec.key, { input, error });
  }

  const geo = document.createElement('p');
  geo.className = 'onboard__note';
  geo.textContent = GEOCODING_NOTE;

  const actions = document.createElement('div');
  actions.className = 'onboard__actions';

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'button button--primary';
  submit.textContent = 'Add campus';
  submit.dataset.action = 'onboard-submit';

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'button';
  cancel.textContent = 'Cancel';
  cancel.dataset.action = 'onboard-cancel';

  actions.append(submit, cancel);
  form.append(geo, actions);

  const evidence = document.createElement('div');
  evidence.className = 'onboard__evidence';
  evidence.hidden = true;

  root.append(title, lede, form, evidence);
  mount.append(root);

  /**
   * Clears every field's error.
   * @returns {void}
   */
  function clearErrors() {
    for (const { input, error } of fields.values()) {
      error.hidden = true;
      error.textContent = '';
      delete input.dataset.invalid;
      input.removeAttribute('aria-invalid');
    }
  }

  /**
   * Shows one field's error and puts the cursor in it.
   *
   * ONE FIELD AT A TIME, the first thing wrong. A form that lights up seven messages under
   * stage pressure is a form nobody reads.
   *
   * @param {string} key the field
   * @param {string} message what is wrong
   * @returns {void}
   */
  function showError(key, message) {
    const entry = fields.get(key) ?? fields.get('name');
    if (!entry) return;
    entry.error.textContent = message;
    entry.error.hidden = false;
    entry.input.dataset.invalid = 'true';
    entry.input.setAttribute('aria-invalid', 'true');
    entry.input.focus();
  }

  /**
   * One line of the evidence block.
   * @param {HTMLElement} parent where it goes
   * @param {string} label the label
   * @param {string} value the value
   * @param {boolean} [mono] whether the value is a figure or an identifier
   * @returns {void}
   */
  function line(parent, label, value, mono = false) {
    const row = document.createElement('p');
    row.className = 'onboard__line';
    const l = document.createElement('span');
    l.className = 'onboard__line-label';
    l.textContent = label;
    const v = document.createElement('span');
    v.className = `onboard__line-value${mono ? ' mono' : ''}`;
    v.textContent = value;
    row.append(l, v);
    parent.append(row);
  }

  /**
   * Draws what was just created, and what was not done.
   * @param {object} ev the evidence from the store
   * @param {number} elapsedMs how long it took, measured by main.js
   * @returns {void}
   */
  function showEvidence(ev, elapsedMs) {
    evidence.replaceChildren();

    const head = document.createElement('h3');
    head.className = 'onboard__evidence-title';
    head.textContent = `${ev.campus.name} is being monitored`;
    evidence.append(head);

    const seconds = Math.max(0.1, elapsedMs / 1000);
    line(evidence, 'Took', `${seconds.toFixed(1)} s`, true);
    line(evidence, 'Estate generated', `${ev.blocks} blocks · ${ev.rooms} rooms · `
      + `${ev.devices} instrumented devices`, true);
    if (ev.exampleTopic) line(evidence, 'A topic it now publishes', ev.exampleTopic, true);
    // THE ONE FIGURE THAT COULD COME BACK SHORT. It is a real match of every generated
    // topic against the wildcard the portfolio consumes — so a break in the topic contract
    // would be visible here, on stage, rather than in a comment.
    line(
      evidence,
      `Reached by ${ev.subscription}`,
      `${ev.matched} of ${ev.tested} topics`,
      true,
    );
    line(evidence, 'Integrations added', 'none — the estate subscription already '
      + 'reaches it');

    for (const note of [ev.provenance, ONBOARDING_PROVENANCE, MAP_NOTE, SESSION_ONLY_NOTE]) {
      const p = document.createElement('p');
      p.className = 'onboard__note';
      p.textContent = note;
      evidence.append(p);
    }

    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'button';
    again.textContent = 'Add another';
    again.dataset.action = 'onboard-again';
    again.addEventListener('click', () => {
      evidence.hidden = true;
      form.hidden = false;
      fields.get('name')?.input.focus();
    });
    evidence.append(again);

    form.hidden = true;
    evidence.hidden = false;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();
    /** @type {Record<string, string>} */
    const draft = {};
    for (const [key, { input }] of fields) draft[key] = input.value;

    const result = onSubmit(draft);
    if (!result || result.ok !== true) {
      showError(result?.field ?? 'name', result?.message ?? 'That campus could not be added.');
      return;
    }
    for (const { input } of fields.values()) input.value = '';
    showEvidence(result.evidence, result.elapsedMs ?? 0);
  });

  cancel.addEventListener('click', () => {
    root.hidden = true;
    clearErrors();
  });

  return {
    element: root,

    /** Opens the panel and puts the cursor in the first field. @returns {void} */
    open() {
      root.hidden = false;
      form.hidden = false;
      evidence.hidden = true;
      clearErrors();
      fields.get('name')?.input.focus();
    },

    /** Closes the panel. @returns {void} */
    close() {
      root.hidden = true;
    },
  };
}
