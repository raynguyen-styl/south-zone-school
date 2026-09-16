/**
 * savings.js — the Estates Leadership screen.
 *
 * **THE HEADLINE IS WASTE, NOT A SAVING, AND THAT IS THE HONEST VERSION.** A monthly
 * consumption figure with a percentage improvement beside it is what every FM platform puts
 * on this screen, and nobody can act on it. What this platform can produce is a circuit, in
 * a named room, on a floor, drawing while the room's own sensor says nobody is in it — and
 * producing that requires two domains to be read together, which is the argument for a
 * taxonomy grouped by operational decision rather than by wiring.
 *
 * **THERE IS NO TARIFF IN THIS FILE OR ANYWHERE BEHIND IT.** A presales saving computed
 * from an assumed rate is the most challengeable number on any bid, and defending it
 * consumes the part of the meeting that should be about the platform. The rate is a field.
 * Empty by default, no money on screen, and the arithmetic appears beside its inputs the
 * moment somebody types their own figure.
 *
 * @module ui/savings
 */

import { createSparkline } from './sparkline.js';
import { NO_CAMERA_NOTE, UTILISATION_BASIS } from '../data/energy.js';

/** Said where the figures are, because they are derived from simulated readings. */
const ENERGY_PROVENANCE = 'Derived from the readings the platform is receiving now. This '
  + 'build simulates those readings; it is not metered consumption, and no historical '
  + 'series exists behind this screen.';

/** Said beside the rate field. No currency is named, because we do not know theirs. */
const RATE_NOTE = 'Enter your own contracted rate per kWh and the arithmetic is done here. '
  + 'No tariff is shipped with this prototype: a saving computed from a rate we assumed '
  + 'would be the first number in the room worth arguing about.';

/**
 * Creates the savings view.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {object} options.store the application store
 * @param {(campusId: string, roomId: string) => void} [options.onOpenRoom] open a room
 * @returns {{update: () => void}} the view
 */
export function createSavings(mount, { store, onOpenRoom }) {
  mount.replaceChildren();
  const root = document.createElement('div');
  root.className = 'savings';

  // --- the figures ----------------------------------------------------------
  const head = document.createElement('div');
  head.className = 'savings__head';

  /** @type {Map<string, {value: HTMLElement, unit: HTMLElement, item: HTMLElement}>} */
  const figures = new Map();
  for (const [key, label, unit] of [
    ['draw', 'Estate drawing now', 'kW'],
    ['wasted', 'Lit with nobody in it', 'kW'],
    ['rooms', 'Rooms', ''],
  ]) {
    const item = document.createElement('div');
    item.className = 'savings__figure';
    const value = document.createElement('span');
    value.className = 'savings__figure-value mono';
    const u = document.createElement('span');
    u.className = 'savings__figure-unit mono';
    u.textContent = unit;
    const text = document.createElement('span');
    text.className = 'savings__figure-label';
    text.textContent = label;
    item.append(value, u, text);
    head.append(item);
    figures.set(key, { value, unit: u, item });
  }
  root.append(head);

  const finding = document.createElement('p');
  finding.className = 'savings__note';
  finding.textContent = 'A room counts as empty only where its own people-counting sensor '
    + 'says so. A room with no counter, or one whose counter has gone quiet, is not '
    + 'reported as empty — absence of a report is not a report of absence.';
  root.append(finding);

  // --- the rolling window ---------------------------------------------------
  const trendWrap = document.createElement('section');
  trendWrap.className = 'savings__panel';
  const trendHead = document.createElement('h2');
  trendHead.className = 'savings__panel-title';
  trendHead.textContent = 'Estate draw across the reporting window';
  // THE EXISTING SPARKLINE RATHER THAN A NEW CHART. It already returns null when there is
  // nothing to draw — which forces this screen to say so in words — and it is already in
  // the contrast audit. A second charting component would be a second thing to audit for
  // no argument gained.
  const trendHolder = document.createElement('div');
  trendHolder.className = 'savings__trend';
  const trendNote = document.createElement('p');
  trendNote.className = 'savings__note';
  trendWrap.append(trendHead, trendHolder, trendNote);
  root.append(trendWrap);

  // --- the rooms ------------------------------------------------------------
  const roomsWrap = document.createElement('section');
  roomsWrap.className = 'savings__panel';
  const roomsHead = document.createElement('h2');
  roomsHead.className = 'savings__panel-title';
  roomsHead.textContent = 'Drawing with nobody in the room';
  const roomsList = document.createElement('ol');
  roomsList.className = 'savings__rooms';
  const roomsEmpty = document.createElement('p');
  roomsEmpty.className = 'savings__empty';
  roomsEmpty.hidden = true;
  roomsWrap.append(roomsHead, roomsList, roomsEmpty);
  root.append(roomsWrap);

  // --- utilisation ----------------------------------------------------------
  const utilWrap = document.createElement('section');
  utilWrap.className = 'savings__panel';
  const utilHead = document.createElement('h2');
  utilHead.className = 'savings__panel-title';
  utilHead.textContent = 'Room utilisation';
  const utilValue = document.createElement('p');
  utilValue.className = 'savings__util mono';
  const utilNote = document.createElement('p');
  utilNote.className = 'savings__note';
  utilNote.textContent = `${UTILISATION_BASIS} ${NO_CAMERA_NOTE}`;
  utilWrap.append(utilHead, utilValue, utilNote);
  root.append(utilWrap);

  // --- the buyer's own rate -------------------------------------------------
  const rateWrap = document.createElement('section');
  rateWrap.className = 'savings__panel';
  const rateHead = document.createElement('h2');
  rateHead.className = 'savings__panel-title';
  rateHead.textContent = 'At your rate';

  const rateField = document.createElement('div');
  rateField.className = 'savings__rate-field';
  const rateLabel = document.createElement('label');
  rateLabel.className = 'savings__rate-label';
  rateLabel.htmlFor = 'savings-rate';
  rateLabel.textContent = 'Your rate per kWh';
  const rateInput = document.createElement('input');
  rateInput.type = 'text';
  rateInput.id = 'savings-rate';
  rateInput.className = 'savings__rate-input';
  rateInput.autocomplete = 'off';
  rateInput.inputMode = 'decimal';
  rateField.append(rateLabel, rateInput);

  const rateResult = document.createElement('p');
  rateResult.className = 'savings__rate-result';
  // NOTHING UNTIL A RATE IS TYPED, and an empty result is absent rather than zero.
  rateResult.hidden = true;

  const rateNote = document.createElement('p');
  rateNote.className = 'savings__note';
  rateNote.textContent = RATE_NOTE;

  rateWrap.append(rateHead, rateField, rateResult, rateNote);
  root.append(rateWrap);

  const provenance = document.createElement('p');
  provenance.className = 'savings__note';
  provenance.textContent = ENERGY_PROVENANCE;
  root.append(provenance);

  mount.append(root);

  /** @type {object} */
  let energy = store.energy();

  /**
   * Draws the money line, or nothing.
   *
   * **THE FIGURE CARRIES ITS INPUTS.** "1,240 a day" is a number to argue with; "117.3 kW
   * for twelve hours at the rate you entered" is an arithmetic anybody in the room can
   * check, and the rate in it is theirs.
   *
   * @returns {void}
   */
  function paintRate() {
    const raw = rateInput.value.trim();
    const rate = Number(raw);
    if (raw === '' || !Number.isFinite(rate) || rate <= 0) {
      rateResult.hidden = true;
      rateResult.textContent = '';
      return;
    }
    const kw = energy.wastedW / 1000;
    if (kw <= 0) {
      rateResult.hidden = true;
      return;
    }
    // Twelve hours, stated. Not a guess at a year: an annualised figure is where a
    // demonstration stops being arithmetic and starts being a projection.
    const hours = 12;
    const kwh = kw * hours;
    rateResult.textContent = `${kw.toFixed(1)} kW over ${hours} hours is `
      + `${kwh.toFixed(0)} kWh, which at the rate you entered (${raw} per kWh) is `
      + `${(kwh * rate).toFixed(0)} a day, in your own currency.`;
    rateResult.hidden = false;
  }

  /**
   * Repaints everything from the store.
   * @returns {void}
   */
  function paint() {
    energy = store.energy();

    const set = (key, text) => {
      const entry = figures.get(key);
      if (!entry) return;
      entry.value.textContent = text;
    };
    set('draw', (energy.drawW / 1000).toFixed(1));

    const wasted = figures.get('wasted');
    const rooms = figures.get('rooms');
    // ZERO IS SUPPRESSED. An estate with nothing wasted says nothing rather than "0 kW",
    // which reads as a value that has not arrived.
    if (wasted) wasted.item.hidden = energy.wastedW <= 0;
    if (rooms) rooms.item.hidden = energy.wasted.length === 0;
    set('wasted', (energy.wastedW / 1000).toFixed(1));
    set('rooms', String(energy.wasted.length));

    // The trend, drawn from the window that exists and labelled in REPORTS — never in
    // minutes, because the demo clock moves and a minutes label would be wrong at any
    // other speed.
    const spark = createSparkline(
      energy.window.map((w) => w / 1000),
      `Estate draw over the last ${energy.window.length} reports, most recent on the right`,
    );
    trendHolder.replaceChildren();
    if (spark) trendHolder.append(spark);
    trendNote.textContent = energy.window.length < 2
      ? `${energy.window.length} reports collected so far — not enough to draw a shape yet.`
      : `${energy.window.length} `
        + `${energy.window.length === 1 ? 'report' : 'reports'} of history, which is the `
        + 'rolling window this build holds in memory. The delivered system keeps a series '
        + 'in a time-series store; this one does not, and nothing here is drawn from a '
        + 'period it has no readings for.';

    roomsList.replaceChildren();
    for (const room of energy.wasted.slice(0, 12)) {
      const item = document.createElement('li');
      item.className = 'savings__room';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'savings__room-button';
      const watts = document.createElement('span');
      watts.className = 'savings__room-watts mono';
      watts.textContent = `${Math.round(room.watts)} W`;
      const where = document.createElement('span');
      where.className = 'savings__room-where';
      where.textContent = `${room.campusName} — ${room.location}`;
      button.append(watts, where);
      button.addEventListener('click', () => onOpenRoom?.(room.campusId, room.roomId));
      item.append(button);
      roomsList.append(item);
    }
    const none = energy.wasted.length === 0;
    roomsEmpty.hidden = !none;
    roomsList.hidden = none;
    if (none) {
      roomsEmpty.textContent = 'No room is drawing power with nobody in it right now.';
    }

    if (energy.utilisation) {
      const { seats, occupied, rooms: counted } = energy.utilisation;
      const pct = seats === 0 ? 0 : Math.round((occupied / seats) * 100);
      utilValue.textContent = `${occupied} of ${seats} places in use across ${counted} `
        + `counted rooms — ${pct}%`;
    } else {
      utilValue.textContent = 'No room is reporting a count right now.';
    }

    paintRate();
  }

  rateInput.addEventListener('input', paintRate);
  paint();

  return {
    /** Re-reads the store. @returns {void} */
    update: paint,
  };
}
