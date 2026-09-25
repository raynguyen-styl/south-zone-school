/**
 * deviceEditor.js — fitting a device to a room, or changing one, from the room panel.
 *
 * **ONE FORM FOR BOTH.** Adding chooses a sensor type the room does not yet hold — the types the
 * room's kind reports first — an optional label and the settings that type uses; editing changes
 * the label and the settings and nothing else, because a device's type and room are its name.
 *
 * **THE FORM OFFERS WHAT THE PLATFORM WILL ACCEPT, AND THE PLATFORM STILL CHECKS.** The types on
 * offer are the ones the room lacks, the settings are the ones the type declares with their
 * bounds, and the defaults are the data layer's for the room's kind — but the platform validates
 * every field again, in whichever host applies it, and a refusal comes back as a sentence shown
 * here.
 *
 * @module ui/deviceEditor
 */

import {
  DEVICE_LABEL_MAX, DEVICE_SETTINGS, EXPECTED_LUX, RATED_W, roomKind,
} from '../data/registry.js';
import { SENSOR_TYPES, sensorTypeById } from '../data/taxonomy.js';

/**
 * A setting's starting value: the device's own, else the room's, else the kind's default.
 * @param {object} setting the declared setting
 * @param {object} room the room
 * @param {object|null} device the device being edited, if any
 * @returns {number} the value
 */
function startingValue(setting, room, device) {
  if (device && Number.isFinite(device[setting.key])) return device[setting.key];
  if (setting.key === 'capacity' && Number.isFinite(room.capacity)) return room.capacity;
  if (setting.key === 'ratedW') return RATED_W[room.kind] ?? RATED_W.default;
  if (setting.key === 'expectedLux') return EXPECTED_LUX[room.kind] ?? EXPECTED_LUX.default;
  return setting.fallback;
}

/**
 * Builds the editor.
 *
 * @param {Document} doc the document
 * @param {object} spec what it edits
 * @param {'add'|'edit'} spec.mode which
 * @param {object} spec.room the room
 * @param {object|null} [spec.device] the device being edited
 * @param {ReadonlyArray<string>} spec.installed the types the room already holds
 * @param {(change: {type: string, label: string, settings: Record<string, number>}) => Promise<object>} spec.onSubmit sends the change; resolves to the verdict
 * @param {() => void} spec.onCancel closes the editor
 * @returns {{element: HTMLFormElement}} the editor
 */
export function deviceEditor(doc, {
  mode, room, device = null, installed, onSubmit, onCancel,
}) {
  const form = doc.createElement('form');
  form.className = 'deviceEditor';
  form.noValidate = true;
  const kind = roomKind(room.kind);

  const title = doc.createElement('h3');
  title.className = 'deviceEditor__title';
  title.textContent = mode === 'add'
    ? `Add a device to ${room.label}`
    : `Edit the ${sensorTypeById(device.type).label.toLowerCase()}`;
  form.appendChild(title);

  // --- the type: only what the room does not hold -------------------------------------
  let typeSelect = null;
  const free = SENSOR_TYPES.filter((t) => !installed.includes(t.id));
  if (mode === 'add') {
    if (free.length === 0) {
      const full = doc.createElement('p');
      full.className = 'deviceEditor__note';
      full.textContent = `${room.label} already holds one of every sensor type.`;
      form.appendChild(full);
    } else {
      typeSelect = doc.createElement('select');
      typeSelect.className = 'deviceEditor__input';
      typeSelect.name = 'type';
      const suited = free.filter((t) => kind.types.includes(t.id));
      const other = free.filter((t) => !kind.types.includes(t.id));
      for (const [label, list] of [[`Suited to a ${kind.label.toLowerCase()}`, suited], ['Other types', other]]) {
        if (list.length === 0) continue;
        const group = doc.createElement('optgroup');
        group.label = label;
        for (const t of list) {
          const option = doc.createElement('option');
          option.value = t.id;
          option.textContent = t.label;
          group.appendChild(option);
        }
        typeSelect.appendChild(group);
      }
      form.appendChild(field(doc, 'Sensor type', typeSelect));
    }
  }

  // --- the label ------------------------------------------------------------------------
  const labelInput = doc.createElement('input');
  labelInput.type = 'text';
  labelInput.className = 'deviceEditor__input';
  labelInput.name = 'label';
  labelInput.maxLength = DEVICE_LABEL_MAX;
  labelInput.placeholder = 'Optional — for example, east wall';
  labelInput.value = device?.label ?? '';
  form.appendChild(field(doc, 'Label', labelInput));

  // --- the settings the type uses --------------------------------------------------------
  const settingsHost = doc.createElement('div');
  settingsHost.className = 'deviceEditor__settings';
  form.appendChild(settingsHost);

  /** @returns {string|null} the type the form is about */
  const typeId = () => (mode === 'add' ? typeSelect?.value ?? null : device.type);

  /** Redraws the settings for the chosen type. */
  function drawSettings() {
    settingsHost.replaceChildren();
    const id = typeId();
    if (!id) return;
    for (const setting of DEVICE_SETTINGS[id] ?? []) {
      const input = doc.createElement('input');
      input.type = 'number';
      input.className = 'deviceEditor__input deviceEditor__number';
      input.name = setting.key;
      input.min = String(setting.min);
      input.max = String(setting.max);
      input.step = '1';
      input.value = String(startingValue(setting, room, device));
      const hint = `${setting.min}–${setting.max} ${setting.unit}`
        + (setting.scope === 'room' ? '. Applies to the room and every device in it.' : '.');
      settingsHost.appendChild(field(doc, `${setting.label} (${setting.unit})`, input, hint));
    }
  }
  typeSelect?.addEventListener('change', drawSettings);
  drawSettings();

  const error = doc.createElement('p');
  error.className = 'deviceEditor__error';
  error.setAttribute('role', 'alert');
  error.hidden = true;
  form.appendChild(error);

  const actions = doc.createElement('div');
  actions.className = 'deviceEditor__actions';
  const submit = doc.createElement('button');
  submit.type = 'submit';
  submit.className = 'deviceEditor__submit';
  submit.textContent = mode === 'add' ? 'Add device' : 'Save changes';
  submit.disabled = mode === 'add' && !typeSelect;
  const cancel = doc.createElement('button');
  cancel.type = 'button';
  cancel.className = 'linkButton';
  cancel.textContent = 'Cancel';
  cancel.addEventListener('click', onCancel);
  actions.append(submit, cancel);
  form.appendChild(actions);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const id = typeId();
    if (!id) return;
    const settings = {};
    for (const input of settingsHost.querySelectorAll('input')) {
      settings[input.name] = Number(input.value);
    }
    submit.disabled = true;
    error.hidden = true;
    try {
      const verdict = await onSubmit({ type: id, label: labelInput.value, settings });
      // A REFUSAL IS SAID HERE, IN THE PLATFORM'S OWN WORDS, and the form stays open.
      if (!verdict?.ok) {
        error.textContent = verdict?.sentence ?? 'That change was not accepted.';
        error.hidden = false;
      }
    } catch (err) {
      error.textContent = `That change could not be sent: ${err.message}`;
      error.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });

  return { element: form };
}

/**
 * A labelled field.
 * @param {Document} doc the document
 * @param {string} label what it is
 * @param {HTMLElement} input the control
 * @param {string} [hint] a line under it
 * @returns {HTMLElement} the field
 */
function field(doc, label, input, hint = '') {
  const box = doc.createElement('label');
  box.className = 'deviceEditor__field';
  const name = doc.createElement('span');
  name.className = 'deviceEditor__label';
  name.textContent = label;
  box.append(name, input);
  if (hint) {
    const small = doc.createElement('span');
    small.className = 'deviceEditor__hint';
    small.textContent = hint;
    box.appendChild(small);
  }
  return box;
}
