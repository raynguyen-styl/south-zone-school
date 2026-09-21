/**
 * washroomCluster.js — every cubicle and every dispenser in one block, at a glance.
 *
 * Build Brief §13 asks for exactly this, and washroom servicing is the lead use case of
 * the brief: it is the round the buyer's staff walk every morning at forty-odd campuses.
 * A supervisor deciding where to send the next cleaner should not have to open eight
 * rooms to find out which one needs them.
 *
 * **BLOCK-SCOPED, AND IN THE TWIN RATHER THAN ON A RAIL OF ITS OWN.** A sixth rail would
 * say that a washroom view is a different product from a campus view. It is not: it is
 * the same campus, read at a different grain. CLAUDE.md rule 2.
 *
 * **NO SCHOOL, BUILDING OR ROOM IDENTIFIER APPEARS IN THIS FILE.** Everything is read
 * from the rows the store hands over for whichever campus and block are selected, which
 * is what makes a second campus cost nothing. DoD 2, and `qa/no-campus-literals.mjs`
 * checks it rather than trusting it.
 *
 * **THIS IS THE SURFACE MOST LIKELY TO BE MISTAKEN FOR A LIVE OPERATIONS BOARD**, because
 * it is modelled on one. It states that its readings are generated, on the surface, with
 * nothing to expand — rule 1.
 *
 * Nothing here watches anybody. A cubicle is available, in use, locked out or not
 * reporting; there is no duration and no history per cubicle, and the engine declines the
 * obvious "engaged too long" rule on privacy grounds rather than deferring it.
 *
 * @module ui/washroomCluster
 */

import {
  CLUSTER_PROVENANCE, CUBICLE_SENSING_BASIS, DISPENSER_BASIS, quietPhrase,
} from '../data/washroom.js';
import { createFootnotes } from './footnote.js';

/** The two device types this surface is built from. */
const CUBICLE_TYPE = 'cubicle-occupancy';
const DISPENSER_TYPE = 'consumable-level';

/**
 * Creates the washroom cluster.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} [options] options
 * @param {(roomId: string) => void} [options.onSelect] open a washroom in the room panel
 * @returns {{update: (rooms: ReadonlyArray<object>, blockLabel: string) => void}} the view
 */
export function createWashroomCluster(mount, { onSelect } = {}) {
  mount.replaceChildren();
  mount.classList.add('washrooms');

  const head = document.createElement('div');
  head.className = 'washrooms__head';

  const title = document.createElement('h3');
  title.className = 'washrooms__title';
  title.textContent = 'Washrooms';
  head.append(title);

  const scope = document.createElement('p');
  scope.className = 'washrooms__scope';
  head.append(scope);

  // RULE 1, ON THE SURFACE AND NOT IN THE DISCLOSURE BELOW IT. The disclosure holds
  // methodology; this holds the admission that there is no sensor, and an admission a
  // reader has to click for is not one this project is willing to count.
  const provenance = document.createElement('p');
  provenance.className = 'washrooms__provenance';
  provenance.textContent = CLUSTER_PROVENANCE;
  head.append(provenance);

  const summary = document.createElement('p');
  summary.className = 'washrooms__summary';
  head.append(summary);

  const list = document.createElement('ul');
  list.className = 'washrooms__rooms';

  const footnotes = document.createElement('div');
  footnotes.className = 'washrooms__basis';
  createFootnotes(footnotes, {
    label: 'How this is sensed',
    notes: [CUBICLE_SENSING_BASIS, DISPENSER_BASIS],
  });

  mount.append(head, list, footnotes);

  /**
   * One cubicle, as a cell.
   *
   * The word is not decoration and is not a tooltip: a reviewer may be colour-blind and
   * the pitch room's projector renders green and amber almost identically. DoD 5.
   *
   * @param {object} c the cubicle
   * @returns {HTMLElement} the cell
   */
  function cubicleCell(c) {
    const li = document.createElement('li');
    li.className = 'cubicle';
    li.dataset.severity = c.severity;
    li.dataset.state = c.state;

    const n = document.createElement('span');
    n.className = 'cubicle__index mono';
    n.textContent = String(c.index);
    li.append(n);

    const word = document.createElement('span');
    word.className = 'cubicle__word severity__word';
    word.dataset.severity = c.severity;
    word.textContent = c.word;
    li.append(word);

    li.setAttribute('aria-label', `${c.label}. ${c.word}.`);
    return li;
  }

  /**
   * One dispenser, as a row.
   *
   * A silent gauge has NO LEVEL KEY AT ALL, so there is nothing here that could print a
   * zero by accident. DoD 3, the same rule the device table lives by.
   *
   * @param {object} d the dispenser
   * @returns {HTMLElement} the row
   */
  function dispenserRow(d) {
    const li = document.createElement('li');
    li.className = 'dispenser';
    li.dataset.severity = d.severity;

    const kind = document.createElement('span');
    kind.className = 'dispenser__kind';
    kind.textContent = d.kind;
    li.append(kind);

    const level = document.createElement('span');
    level.className = 'dispenser__level mono';
    // No reading, no number. Not a zero, not a dash pretending to be one.
    level.textContent = d.level === undefined ? '' : `${d.level}%`;
    li.append(level);

    const word = document.createElement('span');
    word.className = 'dispenser__word severity__word';
    word.dataset.severity = d.severity;
    word.textContent = d.word;
    li.append(word);

    li.setAttribute(
      'aria-label',
      d.level === undefined
        ? `${d.kind} dispenser. ${d.word}.`
        : `${d.kind} dispenser. ${d.level} per cent. ${d.word}.`,
    );
    return li;
  }

  /**
   * One washroom.
   *
   * @param {object} row a store room row, with its devices
   * @returns {HTMLElement} the entry
   */
  function washroomEntry(row) {
    const li = document.createElement('li');
    li.className = 'washroom';

    const name = document.createElement('button');
    name.type = 'button';
    name.className = 'washroom__name';
    name.textContent = row.room.label;
    if (onSelect) name.addEventListener('click', () => onSelect(row.room.id));
    li.append(name);

    const cubicles = row.devices.find((d) => d.device.type === CUBICLE_TYPE)?.cubicles ?? [];
    const dispensers = row.devices.find((d) => d.device.type === DISPENSER_TYPE)?.dispensers ?? [];

    if (cubicles.length > 0) {
      const grid = document.createElement('ul');
      grid.className = 'washroom__cubicles';
      grid.setAttribute('aria-label', `${row.room.label} cubicles`);
      for (const c of cubicles) grid.append(cubicleCell(c));
      li.append(grid);
    }

    if (dispensers.length > 0) {
      const ul = document.createElement('ul');
      ul.className = 'washroom__dispensers';
      ul.setAttribute('aria-label', `${row.room.label} dispensers`);
      for (const d of dispensers) ul.append(dispenserRow(d));
      li.append(ul);
    }

    return li;
  }

  return {
    /**
     * Redraws the cluster for one block.
     *
     * @param {ReadonlyArray<object>} rooms the block's washrooms, each with its devices
     * @param {string} blockLabel what the block is called
     * @returns {void}
     */
    update(rooms, blockLabel) {
      scope.textContent = rooms.length === 1
        ? `One washroom in ${blockLabel}.`
        : `${rooms.length} washrooms in ${blockLabel}.`;

      list.replaceChildren();
      for (const row of rooms) list.append(washroomEntry(row));

      const cubicles = rooms.flatMap(
        (r) => r.devices.find((d) => d.device.type === CUBICLE_TYPE)?.cubicles ?? [],
      );
      const dispensers = rooms.flatMap(
        (r) => r.devices.find((d) => d.device.type === DISPENSER_TYPE)?.dispensers ?? [],
      );
      const out = cubicles.filter((c) => c.state === 'out-of-service').length;
      const quiet = cubicles.filter((c) => c.state === 'no-report').length;
      const low = dispensers.filter((d) => d.severity !== 'NORMAL' && d.level !== undefined).length;
      const dark = dispensers.filter((d) => d.level === undefined).length;

      // **ZERO IS SUPPRESSED, NOT PRINTED.** "0 cubicles out of service" is a number a
      // reader has to interpret; a sentence means something on its own. And a count of
      // silent points is never folded into the count of working ones — a washroom the
      // platform cannot see is not a washroom with nothing wrong.
      const parts = [];
      if (out > 0) parts.push(out === 1 ? '1 cubicle out of service' : `${out} cubicles out of service`);
      if (low > 0) parts.push(low === 1 ? '1 dispenser low' : `${low} dispensers low`);
      if (quiet > 0) parts.push(quiet === 1 ? '1 cubicle not reporting' : `${quiet} cubicles not reporting`);
      if (dark > 0) parts.push(dark === 1 ? '1 gauge not reporting' : `${dark} gauges not reporting`);

      summary.textContent = parts.length === 0
        ? quietPhrase(rooms.length)
        : `${parts.join(' · ')}.`;
      summary.dataset.quiet = String(parts.length === 0);
    },
  };
}
