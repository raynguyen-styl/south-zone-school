/**
 * footnote.js — the one place the platform folds its methodology away.
 *
 * **THERE ARE TWO KINDS OF SENTENCE ON THESE SCREENS AND THEY HAD BEEN TREATED AS ONE.**
 *
 * The first is the simulation claim — *nothing here is measured*. That is CLAUDE.md Rule 1
 * and Definition of Done criterion 1, it lives in the shell footer on every rail, and
 * nothing in this module can reach it. It is not a footnote and must never become one.
 *
 * The second is methodology: how a figure was derived, what counts as an empty room, which
 * regulation a band came from, what a walking time assumes, where a service history came
 * from. That text exists for a technical evaluator who asks where a number came from. It
 * has to be reachable on the screen the number is on. It does not have to be read aloud to
 * everybody who merely glances at the screen — and printed all at once it was costing 488
 * pixels on Savings, which is most of a projector's vertical budget, taken from the two
 * things that screen exists to show.
 *
 * **A DISCLOSURE, DELIBERATELY NOT A TOOLTIP.** A hover has no keyboard and no touch, and
 * hover text cannot be found by search or read by a screen reader out of band — so an
 * evaluator hunting for the ammonia basis with Ctrl+F would find nothing. Rule 1 also
 * names a tooltip as the wrong home for a disclosure, and building this app's only
 * disclosure primitive as the exact mechanism the working agreement calls out is how the
 * next note, which *is* a Rule 1 note, quietly ends up in one too.
 */

/**
 * Folds a set of methodology notes behind one labelled line.
 *
 * **TAKES STRINGS AND NEVER COMPOSES THEM.** Every note keeps living where it lives now —
 * `src/data/dispatch.js`, `src/data/energy.js`, the threshold model — because a disclosure
 * that owned its own copy would put UI text inside a `ui/` module, which is the inversion
 * the data rule exists to prevent, and would make one sentence editable in two places.
 *
 * @param {HTMLElement} mount where it goes
 * @param {object} options the notes and what to call them
 * @param {string} options.label what this holds, in two or three words
 * @param {ReadonlyArray<string>} options.notes the notes themselves
 * @returns {{update: (notes: ReadonlyArray<string>) => void, close: () => void,
 *   isOpen: () => boolean}} the handle
 */
export function createFootnotes(mount, { label, notes }) {
  const root = document.createElement('div');
  root.className = 'footnote';

  const id = `footnote-${Math.random().toString(36).slice(2, 9)}`;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'footnote__trigger';
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', id);

  // DRAWN IN CSS, NOT TYPED. It was `ⓘ`, which Segoe UI does not contain — so
  // `system-ui` fell through to a symbol face and the mark was set in a different
  // TYPEFACE from the label beside it, heavier and off its baseline. It is a ring, a dot
  // and a stem now. Hidden from the accessibility tree either way: the label says
  // "Basis and assumptions" in words, which is what a screen reader needs.
  const mark = document.createElement('span');
  mark.className = 'footnote__mark';
  mark.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'footnote__label';

  // THE CHEVRON IS THE ONLY PART THAT MOVES. The trigger stays exactly where it was so a
  // presenter who opened one mid-sentence reaches back to the same place to close it.
  const chevron = document.createElement('span');
  chevron.className = 'chevron footnote__chevron';
  chevron.setAttribute('aria-hidden', 'true');

  trigger.append(mark, text, chevron);

  const panel = document.createElement('div');
  panel.className = 'footnote__panel';
  panel.id = id;
  panel.hidden = true;

  root.append(trigger, panel);
  mount.append(root);

  /** @type {ReadonlyArray<string>} */
  let held = [];

  /**
   * Writes the notes and the count that says how many were folded away.
   *
   * **THE COUNT IS NOT DECORATION.** A disclosure that does not say how much it holds is a
   * disclosure nobody opens, and the number is also the honest signal that five sentences
   * were folded rather than deleted.
   *
   * @param {ReadonlyArray<string>} next the notes
   * @returns {void}
   */
  function paint(next) {
    held = (next ?? []).filter((n) => typeof n === 'string' && n.trim().length > 0);
    text.textContent = footnoteLabel(label, held);
    trigger.setAttribute(
      'aria-label',
      held.length > 0
        ? `${label} — ${held.length} note${held.length === 1 ? '' : 's'}`
        : label,
    );
    panel.replaceChildren();
    for (const note of held) {
      const p = document.createElement('p');
      p.className = 'footnote__note';
      p.textContent = note;
      panel.append(p);
    }
    // Nothing to hold is not an empty control. Zero values are suppressed, not printed.
    root.hidden = held.length === 0;
  }

  /**
   * Opens or closes it.
   * @param {boolean} open whether it should be open
   * @returns {void}
   */
  function set(open) {
    trigger.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    root.dataset.open = String(open);
    chevron.classList.toggle('chevron--up', open);
  }

  trigger.addEventListener('click', () => {
    set(trigger.getAttribute('aria-expanded') !== 'true');
  });

  // ESCAPE CLOSES IT, from anywhere inside. A presenter who opened one in front of the
  // room reaches for Escape before they reach for the control they cannot find again.
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (trigger.getAttribute('aria-expanded') !== 'true') return;
    e.stopPropagation();
    set(false);
    trigger.focus();
  });

  paint(notes);
  set(false);

  return {
    /**
     * Replaces the notes, keeping the open state.
     * @param {ReadonlyArray<string>} next the notes
     * @returns {void}
     */
    update(next) {
      const open = trigger.getAttribute('aria-expanded') === 'true';
      paint(next);
      set(open && held.length > 0);
    },
    /**
     * Closes it.
     * @returns {void}
     */
    close() {
      set(false);
    },
    /**
     * Whether it is open.
     * @returns {boolean} true when expanded
     */
    isOpen() {
      return trigger.getAttribute('aria-expanded') === 'true';
    },
  };
}

/**
 * The collapsed label for a set of notes, as a pure function.
 *
 * Exported so the count can be asserted without a DOM — the label is the whole contract
 * between "five sentences are still here" and "five sentences are gone".
 *
 * @param {string} label what this holds
 * @param {ReadonlyArray<string>} notes the notes
 * @returns {string} the collapsed label
 */
export function footnoteLabel(label, notes) {
  const kept = (notes ?? []).filter((n) => typeof n === 'string' && n.trim().length > 0);
  // **THE COUNT APPEARS ONLY WHEN IT TELLS THE READER SOMETHING.** Five folded sentences
  // need announcing, because the whole bargain of this change is that they are still
  // reachable. One does not: "Basis" already promises exactly one thing, and the room panel
  // mounts one of these per condition row — three "Basis (1)" triggers stacked in a narrow
  // panel is the visual noise this change exists to remove, reintroduced by its own label.
  return kept.length > 1 ? `${label} (${kept.length})` : label;
}
