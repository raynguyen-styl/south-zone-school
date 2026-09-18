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

  const where = document.createElement('span');
  where.className = 'replay__where mono';

  const liveButton = document.createElement('button');
  liveButton.type = 'button';
  liveButton.className = 'button replay__live';
  liveButton.textContent = 'Live';

  row.append(label, input, where, liveButton);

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
   * @param {number|null} state.at the instant being shown, or null
   * @param {boolean} [state.aged] true when an anchored report has just left memory
   * @returns {void}
   */
  function update({
    offset, depth: d, at, aged = false,
  }) {
    depth = d;
    const usable = depth > 1;

    root.dataset.replaying = String(offset > 0);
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
    where.textContent = offset === 0
      ? `LIVE${at === null ? '' : ` · ${clock(at)}`}`
      : `REPLAY · ${at === null ? '' : `${clock(at)} · `}${offset} report${offset === 1 ? '' : 's'} back`;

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
