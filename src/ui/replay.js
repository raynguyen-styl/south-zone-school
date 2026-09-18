/**
 * replay.js — scrubbing back through the reports this browser is holding.
 *
 * Build Brief §13 lists Replay as one of the six elements of the school twin, and §15
 * predicts the question: *"Replay is free — expect that question from an estates director
 * and be ready to answer it live."*
 *
 * **WHAT THIS CONTROL MOVES, AND WHAT IT DELIBERATELY DOES NOT.** It moves readings: the
 * device values, the sparklines, and the colour of the plan, all of which are functions of
 * a reading and nothing else. It does not move the alert band, because a condition is a
 * breach that has SUSTAINED across reports and that accumulation exists only at the live
 * instant — a reconstructed alarm list would be plausible, sitting beside real numbers,
 * and false. It does not move work orders, which are session state with their own
 * timestamps.
 *
 * Nothing here is reconstructed. Anything that cannot be replayed honestly says it is not
 * being replayed.
 *
 * @module ui/replay
 */

/**
 * What the delivered system would do, said where somebody would otherwise assume.
 *
 * **THE FIRST PLACE A REUSED PLATFORM COMPONENT IS NAMED ON SCREEN.** Build Brief §15 says
 * replay is free *because every event lands in ClickHouse* — true of the delivered system,
 * false of a build that holds a window in browser memory. Stating both is the same rule
 * that puts the simulation disclosure in the status bar, applied to the one control whose
 * whole job is to look like a database query.
 */
const EXTENT_TAIL = 'The delivered system replays any day at any school from ClickHouse; '
  + 'this build holds what is in this browser and makes no network request.';

/**
 * Said when there is not yet enough history to draw a shape, let alone scrub one.
 *
 * Stated as a COUNT OF REPORTS rather than a duration, for the same reason staleness is:
 * the demo clock moves, and a sentence about elapsed time would be wrong the moment a
 * presenter changes the interval. Zero and one are different facts and read differently.
 *
 * @param {number} depth reports retained
 * @returns {string} the sentence
 */
function tooLittle(depth) {
  return depth === 0
    ? 'Nothing to replay yet — the estate has not reported.'
    : 'Not enough history to replay yet — the estate has reported once.';
}

/**
 * Said when the report being replayed has fallen out of the window.
 *
 * **THE ALTERNATIVE WOULD HAVE BEEN TO CLAMP, AND CLAMPING WOULD HAVE BEEN A LIE.** The
 * oldest report still held is a different moment from the one the presenter was watching;
 * showing it under an unchanged position label is exactly the class of defect the anchor
 * exists to remove. So the view returns to live and says why.
 *
 * This is also the one moment in the demonstration where the prototype reaches its own
 * limit in front of the room, which makes it the best moment to answer Build Brief §15
 * rather than a moment to hide — hence the extent tail is repeated here rather than left
 * for the reader to have already noticed.
 *
 * @param {number} depth reports retained
 * @returns {string} the sentence
 */
function agedOut(depth) {
  return `The report being replayed has left memory — this build holds ${depth} reports `
    + 'and drops the oldest as each new one arrives. Returned to live. '
    + EXTENT_TAIL;
}

/**
 * Formats a demo instant as a clock time.
 *
 * @param {number} ms the instant
 * @returns {string} hh:mm
 */
function clock(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * The readout, as a pure function of the position and a formatted instant.
 *
 * **EXTRACTED SO THE CONTROL CAN RESERVE ITS OWN WIDEST WIDTH FROM THE SAME FUNCTION THAT
 * WRITES IT.** The readout used to be composed inline, which left nothing able to answer
 * "how wide can this get?" — so the slot was content-sized, the track absorbed the
 * difference, and leaving live moved the thumb the presenter was holding. A reservation
 * derived from a hand-counted string would have been a second copy of this format, wrong
 * the first time the wording changed.
 *
 * Takes a formatted time rather than an instant, so the reservation can ask for the widest
 * case without this module constructing a date — `main.js` is the only module that reads a
 * clock, and a width shim is not a reason to break that.
 *
 * @param {number} offset reports back; 0 is live
 * @param {string} time the instant as hh:mm, or empty when there is none
 * @returns {string} the readout
 */
export function whereText(offset, time) {
  if (offset === 0) return `LIVE${time ? ` · ${time}` : ''}`;
  return `REPLAY · ${time ? `${time} · ` : ''}`
    + `${offset} report${offset === 1 ? '' : 's'} back`;
}

/**
 * Builds the replay control.
 *
 * @param {HTMLElement} mount where to put it
 * @param {object} options options
 * @param {(offset: number) => void} options.onScrub called with reports-back
 * @returns {{update: (state: object) => void, step: (by: number) => void, live: () => void}}
 *   the control
 */
export function createReplay(mount, { onScrub }) {
  const root = document.createElement('div');
  root.className = 'replay';

  const row = document.createElement('div');
  row.className = 'replay__row';

  const label = document.createElement('label');
  label.className = 'replay__label';
  label.textContent = 'Replay';
  label.htmlFor = 'replay-scrub';

  const input = document.createElement('input');
  input.type = 'range';
  input.className = 'replay__range';
  input.id = 'replay-scrub';
  input.min = '0';
  input.step = '1';
  // THE SLIDER RUNS BACKWARDS ON PURPOSE. Its value is reports-back, and the rightmost
  // position is live — which is where a reader of any chart in this application expects
  // the present to be.
  input.dir = 'rtl';

  // **THE READOUT SITS IN A SLOT WIDE ENOUGH FOR ITS OWN WORST CASE.** "LIVE · 06:50" is
  // twenty characters narrower than "REPLAY · 06:40 · 23 reports back", and the track is
  // the flexible item in this row — so leaving live used to shrink the track under the
  // thumb the presenter was still holding, and the thumb jumped. Reserving the width here
  // is what makes the track a fixed length, which is the only way the thumb can mean a
  // position rather than a fraction of whatever the label happens to be saying.
  //
  // A HIDDEN TWIN RATHER THAN A `min-width` IN `ch`. The row is monospace with tabular
  // figures, so a character count would very nearly work — and would be wrong by a hair
  // because of `letter-spacing`, wrong again in the light theme if a font ever differs,
  // and wrong entirely the first time somebody rewords the readout. The twin is measured
  // by the browser in the real font, and it is built by the same function as the readout.
  const slot = document.createElement('span');
  slot.className = 'replay__where-slot';

  const reserve = document.createElement('span');
  reserve.className = 'replay__where-reserve mono';
  // Hidden from assistive technology: it is a ruler, not a reading. The readout beside it
  // carries the real string, and a screen reader announcing both would report the twin's
  // placeholder instant as though it were the one on screen.
  reserve.setAttribute('aria-hidden', 'true');

  const where = document.createElement('span');
  where.className = 'replay__where mono';

  slot.append(reserve, where);

  const liveButton = document.createElement('button');
  liveButton.type = 'button';
  liveButton.className = 'button replay__live';
  liveButton.textContent = 'Live';

  row.append(label, input, slot, liveButton);

  const note = document.createElement('p');
  note.className = 'replay__note';

  root.append(row, note);
  mount.append(root);

  let depth = 0;

  input.addEventListener('input', () => {
    onScrub(Math.max(0, Math.min(Math.max(0, depth - 1), Number(input.value) || 0)));
  });
  liveButton.addEventListener('click', () => onScrub(0));

  // ESCAPE HAS TO WORK *HERE* OF ALL PLACES. The global handler in `main.js` steps and
  // returns to live, but it correctly refuses to act while focus is inside an input — and
  // a range IS an input, so the one moment a presenter is most likely to press Escape is
  // the one moment the global handler is deaf to it. The arrows need no such help: the
  // range moves itself and fires `input`.
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    onScrub(0);
  });

  /**
   * Steps the position, clamped.
   *
   * @param {number} by reports to move; positive goes further back
   * @param {number} from the current offset
   * @returns {void}
   */
  function step(by, from) {
    onScrub(Math.max(0, Math.min(Math.max(0, depth - 1), from + by)));
  }

  /**
   * Repaints the control.
   *
   * @param {object} state the state
   * @param {number} state.offset reports back; 0 is live
   * @param {number} state.depth reports retained
   * @param {number} [state.capacity] the most reports that can ever be retained
   * @param {number|null} state.at the instant being shown, or null
   * @param {boolean} [state.aged] true when an anchored report has just left memory
   * @returns {void}
   */
  function update({
    offset, depth: d, capacity, at, aged = false,
  }) {
    depth = d;
    const usable = depth > 1;

    root.dataset.replaying = String(offset > 0);
    // **THE RESERVATION IS THE CEILING, NOT THE CURRENT DEPTH.** The widest readout this
    // control can ever show is the deepest offset the window allows, which is a fact known
    // before the first report lands. Sizing from `depth` instead would have been right at
    // every instant and wrong between two of them: the slot would gain a character the
    // moment the count crossed from `9 reports back` to `10`, and the track — this row's
    // flexible item — would give up that character while somebody was holding the thumb.
    //
    // `00:00` is a stand-in of the correct width because the row is tabular: every hh:mm
    // occupies the same space, so the only part that has to be real is the digit count.
    // Falls back to the depth when no ceiling is passed, which keeps the control usable
    // on its own; the application always passes one.
    const widest = Math.max(1, (capacity ?? depth) - 1);
    reserve.textContent = whereText(widest, '00:00');
    input.disabled = !usable;
    input.max = String(Math.max(0, depth - 1));
    input.value = String(offset);
    liveButton.disabled = offset === 0;

    if (!usable) {
      where.textContent = '';
      note.textContent = tooLittle(depth);
      root.removeAttribute('data-aged');
      return;
    }

    // A WORD, NOT A COLOUR. DoD 5, and this is the one element on the twin whose entire
    // job is to be read from the back of the room.
    where.textContent = whereText(offset, at === null ? '' : clock(at));

    // THE AGED-OUT SENTENCE OUTLIVES THE REPAINT THAT RAISED IT. The view returns to live
    // in the same repaint, so a notice derived from "are we replaying" would be gone
    // before anybody read it. The twin holds the flag until the presenter scrubs again.
    if (aged) root.dataset.aged = 'true';
    else root.removeAttribute('data-aged');

    note.textContent = aged
      ? agedOut(depth)
      : `${depth} reports held in memory. ${EXTENT_TAIL}`;
  }

  return { update, step, live: () => onScrub(0) };
}
