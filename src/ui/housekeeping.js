/**
 * housekeeping.js — the Cleaning Contractor's screen.
 *
 * **A ROUND, NOT AN ESTATE.** Every other view in this product ranks campuses, because an
 * estates manager thinks in sites. A cleaning supervisor thinks in a flat list of things to
 * do with an address beside each — so this is one ranking across the whole contract, worst
 * first, and a campus appears in it as many times as it has something needing attention.
 *
 * Ranking campuses here would hide a single empty dispenser at an otherwise healthy school,
 * which is exactly what the fixed round misses today and the reason the screen exists.
 *
 * **THE CLEANING CONTRACTOR IS A DIFFERENT PARTY WITH A DIFFERENT CONTRACT.** Build Brief
 * §5.2 names them as their own audience; this is their view of the same platform rather
 * than a report somebody emails them.
 *
 * @module ui/housekeeping
 */

import { DISPATCH_PROVENANCE } from '../data/dispatch.js';
import { createFootnotes } from './footnote.js';

/** How many rows the round shows before it stops being a round. */
const VISIBLE_ROWS = 40;

/**
 * Said on this screen, beside the figures it produces.
 *
 * **THE LEVELS REST ON AN ASSUMPTION AND THE ASSUMPTION IS ON THE SCREEN.** The dispatch
 * board's walk-time figure is treated the same way, and for the same reason: a number that
 * rests on an assumption must carry it, or it will be quoted back without it.
 */
const SERVICE_ASSUMPTION = 'Levels are modelled from a service history for this '
  + 'demonstration — most dispensers and bins were done yesterday, a few were missed — not '
  + 'from a measurement of any current round. The thresholds they are judged against are '
  + 'the operational levels stated in the platform.';

/**
 * The simulation claim for these levels, cut to a line.
 *
 * **"MODELLED" IS A RULE 1 WORD, NOT A METHODOLOGY WORD.** A dispenser reading that a
 * reader takes for a measurement of this morning's round is the misrepresentation the rule
 * exists to prevent. The rest of the sentence — which dispensers, judged against what — is
 * methodology and folds away.
 */
const SERVICE_BRIEF = 'Levels are modelled from a service history for this demonstration, '
  + 'not measured on a round.';

/** What the ranking means, said once rather than implied by the order. */
const RANK_BASIS = 'Ranked by how close each is to failing its purpose: a dispenser by how '
  + 'empty it is, a bin by how full. A device that has stopped reporting ranks with the '
  + 'worst of them, because a bin nobody can see is not a bin nobody needs to visit.';

/**
 * Creates the housekeeping view.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {object} options.store the application store
 * @param {(campusId: string, roomId: string) => void} [options.onOpenRoom] open a room
 * @param {(rows: ReadonlyArray<object>) => void} [options.onRaiseRound] raise the round
 * @returns {{update: () => void}} the view
 */
export function createHousekeeping(mount, { store, onOpenRoom, onRaiseRound }) {
  mount.replaceChildren();
  const root = document.createElement('div');
  root.className = 'hk';

  // --- the figures ----------------------------------------------------------
  const head = document.createElement('div');
  head.className = 'hk__head';

  /** @type {Map<string, {value: HTMLElement, item: HTMLElement}>} */
  const figures = new Map();
  for (const [key, label] of [
    ['due', 'Need attention'],
    ['dispensers', 'Dispensers'],
    ['bins', 'Bins'],
    ['silent', 'Not reporting'],
  ]) {
    const item = document.createElement('div');
    item.className = 'hk__figure';
    const value = document.createElement('span');
    value.className = 'hk__figure-value mono';
    const text = document.createElement('span');
    text.className = 'hk__figure-label';
    text.textContent = label;
    item.append(value, text);
    head.append(item);
    figures.set(key, { value, item });
  }

  const raise = document.createElement('button');
  raise.type = 'button';
  raise.className = 'button button--primary hk__raise';
  raise.dataset.action = 'raise-round';
  head.append(raise);

  root.append(head);

  // THE RANKING BASIS MOVES OFF THE SURFACE; THE SIMULATION CLAIM DOES NOT. Three
  // paragraphs were taking 351px on this rail — a cleaning supervisor's whole action list
  // plus the button that dispatches it — to explain a ranking whose first row already names
  // a school, a washroom and a severity word. What stays is the one line saying these
  // levels are modelled rather than measured, because that is Rule 1 and not methodology.
  const brief = document.createElement('p');
  brief.className = 'hk__note';
  brief.textContent = SERVICE_BRIEF;
  root.append(brief);

  // --- the round ------------------------------------------------------------
  const list = document.createElement('ol');
  list.className = 'hk__rows';
  list.setAttribute('aria-label', 'Dispensers and bins ranked by what needs attention');

  const empty = document.createElement('p');
  empty.className = 'hk__empty';
  empty.hidden = true;

  root.append(list, empty);

  // All three methodology notes behind one control, at the foot of the round rather than
  // above it. The count in the label is what says three sentences were folded and not
  // dropped, and the control is on this screen — not in a tooltip, and not in a README.
  createFootnotes(root, {
    label: 'Ranking basis and assumptions',
    notes: [RANK_BASIS, SERVICE_ASSUMPTION, DISPATCH_PROVENANCE],
  });

  mount.append(root);

  /** @type {Array<object>} */
  let due = [];

  /**
   * Draws one row.
   * @param {object} row a housekeeping row
   * @returns {HTMLElement} the row
   */
  function buildRow(row) {
    const item = document.createElement('li');
    item.className = 'hk__row';
    item.dataset.severity = row.severity;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hk__row-button';

    // THE WORD, ALWAYS. This screen ranks by a continuous quantity, which is exactly where
    // a gradient replaces language — and a gradient tells a colour-blind reader nothing.
    const severity = document.createElement('span');
    severity.className = 'severity__word';
    severity.textContent = row.severity;

    const what = document.createElement('span');
    what.className = 'hk__row-what';
    what.textContent = row.what;

    const level = document.createElement('span');
    level.className = 'hk__row-level mono';
    // A STALE DEVICE CARRIES NO LEVEL. Not the last one, not a zero, not a dash that a
    // reader could mistake for a measurement. DoD 3.
    level.textContent = row.reporting ? `${Math.round(row.level)}%` : 'no report';

    const where = document.createElement('span');
    where.className = 'hk__row-where';
    where.textContent = `${row.campusName} — ${row.location}`;

    const state = document.createElement('span');
    state.className = 'hk__row-state';
    state.textContent = row.hasWorkOrder ? 'on the round' : '';

    button.append(severity, what, level, where, state);
    button.setAttribute(
      'aria-label',
      `${row.severity}. ${row.what} at ${row.campusName}, ${row.location}. `
      + `${row.reporting ? `${Math.round(row.level)} per cent` : 'not reporting'}.`,
    );
    button.addEventListener('click', () => onOpenRoom?.(row.campusId, row.roomId));

    item.append(button);
    return item;
  }

  /**
   * Repaints everything from the store.
   * @returns {void}
   */
  function paint() {
    const rows = store.housekeeping();
    due = rows.filter((r) => r.severity !== 'NORMAL');

    const counts = {
      due: due.length,
      dispensers: due.filter((r) => r.type === 'consumable-level').length,
      bins: due.filter((r) => r.type === 'bin-level').length,
      silent: due.filter((r) => !r.reporting).length,
    };
    for (const [key, entry] of figures) {
      const n = counts[key] ?? 0;
      // ZERO IS SUPPRESSED, NOT PRINTED.
      entry.item.hidden = n === 0;
      entry.value.textContent = String(n);
    }

    const raisable = due.filter((r) => !r.hasWorkOrder);
    raise.hidden = raisable.length === 0;
    raise.textContent = `Raise the round — ${raisable.length} `
      + `${raisable.length === 1 ? 'stop' : 'stops'}`;

    list.replaceChildren();
    for (const row of due.slice(0, VISIBLE_ROWS)) list.append(buildRow(row));

    // AN EMPTY STATE IS A SENTENCE, NOT A ZERO. "0" on a mission-control surface reads as
    // a value that has not loaded.
    const nothing = due.length === 0;
    empty.hidden = !nothing;
    list.hidden = nothing;
    if (nothing) {
      empty.textContent = `Nothing needs collecting or refilling across ${rows.length} `
        + 'dispensers and bins under the contract.';
    }
  }

  raise.addEventListener('click', () => {
    onRaiseRound?.(due.filter((r) => !r.hasWorkOrder));
  });

  paint();

  return {
    /** Re-reads the store. @returns {void} */
    update: paint,
  };
}
