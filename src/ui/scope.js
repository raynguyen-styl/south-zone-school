/**
 * scope.js — which school a working area is about.
 *
 * **ONE QUESTION, ONE ANSWER ACROSS THE PRODUCT.** The school open on the dashboard is the
 * school the device list shows and the school the savings are computed for, because all
 * three read the same selection. This control writes it; it invents nothing of its own.
 *
 * **NO SCHOOL IS NAMED HERE AND NONE EVER MAY BE.** Every option comes from the store's list
 * of onboarded schools and the roster's name for each, so a school onboarded on stage
 * appears in the list in the same frame as its row on the island.
 *
 * @module ui/scope
 */

import { campusById } from '../data/roster.js';

/**
 * Builds the scope control.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {object} options.store the store
 * @param {() => object} options.selection the current selection
 * @param {(patch: object) => void} options.select changes the selection
 * @returns {{element: HTMLElement, render: () => void, scoped: () => string[]}} the control
 */
export function createScope({
  doc, store, selection, select,
}) {
  const label = doc.createElement('label');
  label.className = 'scope';
  const name = doc.createElement('span');
  name.className = 'scope__label';
  name.textContent = 'School';
  const picker = doc.createElement('select');
  picker.className = 'scope__picker';
  picker.setAttribute('aria-label', 'Which school this working area shows');
  label.append(name, picker);

  picker.addEventListener('change', () => {
    // Scoping to a school is choosing a place. Everything below the school is cleared, so a
    // room chosen on another campus cannot survive into this one.
    select({
      school: picker.value || null, block: null, level: null, room: null, device: null, inspect: null,
    });
  });

  /** The onboarded school the selection names, or null for all of them. */
  function scopedSchool() {
    const s = selection();
    return s.school && store.schools().includes(s.school) ? s.school : null;
  }

  return {
    element: label,

    /** The schools the working area should show. */
    scoped() {
      const one = scopedSchool();
      return one ? [one] : store.schools();
    },

    /** Restates the options and the choice from the store and the selection. */
    render() {
      const schools = store.schools();
      const current = scopedSchool() ?? '';
      picker.replaceChildren();
      const all = doc.createElement('option');
      all.value = '';
      all.textContent = schools.length === 0 ? 'No school onboarded' : 'All schools';
      picker.appendChild(all);
      for (const id of schools) {
        const option = doc.createElement('option');
        option.value = id;
        option.textContent = campusById(id).name;
        picker.appendChild(option);
      }
      picker.value = current;
      picker.disabled = schools.length === 0;
    },
  };
}
