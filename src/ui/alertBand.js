/**
 * alertBand.js — the conditions control, and the drawer behind it.
 *
 * Build Brief §5.2 asks for a *"persistent alert band"*. It was one, literally: a 76px
 * strip across the top of every rail, holding three of twenty-four condition chips, the
 * counts, and a `+N more` that opened the rest. The counts and the drawer are what
 * survived. Four properties are the whole design, and each is a rule rather than a
 * preference.
 *
 * **THE SPACE IS RESERVED, NOT ALLOCATED ON DEMAND.** The header holds the control
 * whether or not anything is wrong — when nothing is, it says so in words. A surface that
 * appears when a condition is raised pushes the dashboard down at the exact moment the
 * reader is trying to read it, and the eye never learns where to look because the place
 * keeps moving. What changed is only WHERE the reservation is: the header was always a
 * fixed row, so it costs nothing, where `--band-h` cost 76px on all five rails.
 *
 * **WHAT IS KEPT VISIBLE IS WHAT IS COMPLETE.** "24 ACTIVE · 24 UNACKNOWLEDGED · 1 STALE"
 * elides nothing. Three chips out of twenty-four could not say that, and the twenty-one
 * they left out were a click away — exactly what the drawer costs from the header. So the
 * strip was buying nothing with the height it spent.
 *
 * **MISSION-CRITICAL OUTRANKS SEVERITY.** A water leak and an ammonia exceedance come
 * before a burnt corridor lamp even when all three are graded the same. `CRITICAL_RANK`
 * is that ordering, stated once, rather than implied by whatever order the store happens
 * to return. It now lives in `data/thresholds.js`, beside the severities it sorts by,
 * and is re-exported from here — see the note on the re-export below.
 *
 * **THE COUNT IS NEVER HIDDEN, AND THE LIST IS ALWAYS ONE ACTIVATION AWAY.** The one
 * thing an alert surface must never do is know about a condition and not mention it. The
 * full list is a panel at the inline end of the shell: one condition per row, ordered by
 * the same `orderConditions`, each row an address into the campus twin.
 *
 * A fourth, from DoD 3 and 5: every severity is stated as a WORD — in the drawer's rows
 * and in the header's counts, which is why they read `23 ACTIVE` and `1 STALE` rather
 * than `23 / 1`. Colour is decoration on top of the word, never the signal itself.
 *
 * @module ui/alertBand
 */

import { orderConditions } from '../data/thresholds.js';

/**
 * THE ORDERING MOVED OUT; ITS NAMES STAYED REACHABLE FROM HERE.
 *
 * `CRITICAL_RANK` and `orderConditions` are what urgency means in this application, and
 * three modules outside this file now need that meaning — the store, the portfolio and
 * the dispatch screen. They lived here because the band was the first thing to draw a
 * condition, which made `state/store.js` import a derivation out of a view. They live in
 * `data/thresholds.js` now, beside the severities they sort by.
 *
 * The band is still where a reader looks for "which condition comes first", so the names
 * are re-exported rather than removed. A move that silently broke every import of them
 * would have been a refactor pretending to be an extraction.
 */
export { CRITICAL_RANK, orderConditions } from '../data/thresholds.js';

/** @typedef {import('../data/thresholds.js').Condition} Condition */


/**
 * Counts for the band's summary.
 * @param {ReadonlyArray<Condition>} conditions the conditions
 * @returns {{active: number, unacknowledged: number, stale: number}} the counts
 */
export function summarise(conditions) {
  return {
    active: conditions.length,
    unacknowledged: conditions.filter((c) => !c.acknowledged).length,
    stale: conditions.filter((c) => c.stale).length,
  };
}

/**
 * Creates the alert band.
 *
 * @param {HTMLElement} mount the reserved region in the shell grid
 * @param {object} [options] options
 * @param {(c: Condition) => void} [options.onActivate] open the thing a chip describes
 * @param {HTMLElement} [options.drawer] the region the full list opens into
 * @returns {{update: (conditions: ReadonlyArray<Condition>) => void, element: HTMLElement}} the band
 */
export function createAlertBand(mount, { onActivate, drawer } = {}) {
  mount.classList.add('alert-band');
  // A live region, so a condition raised while the reader is looking elsewhere is
  // announced rather than silently appearing. `polite` rather than `assertive`: this
  // updates on an interval, and assertive would interrupt on every tick.
  mount.setAttribute('role', 'region');
  mount.setAttribute('aria-label', 'Active conditions');
  mount.setAttribute('aria-live', 'polite');

  let drawerOpen = false;
  /** Whether a mounted twin is scrubbed. The band never replays; it says so instead. */
  let replaying = false;
  /** @type {Condition[]} */
  let current = [];
  /** What is currently painted. Empty means nothing has been painted yet. */
  let painted = '';
  /**
   * What the DRAWER last painted, tracked separately from the band's.
   *
   * The drawer holds every condition rather than three, so repainting it on a tick it is
   * not showing is forty-nine nodes rebuilt for nobody. Closed, it records that it is out
   * of date and rebuilds when it is next opened; open, it repaints with the band.
   */
  let drawerPainted = null;

  /**
   * The one sentence the band says while a twin is scrubbed.
   *
   * THE BAND DOES NOT REPLAY, AND SAYS SO RATHER THAN LOOKING AS THOUGH IT HAD. While a
   * twin is scrubbed, the readings on screen belong to an earlier report and these chips
   * do not: a condition is a breach that has sustained across reports, and that
   * accumulation exists only now. Reconstructing it would put a plausible alarm list
   * beside real numbers, and it would be false.
   *
   * @returns {HTMLElement} the marker
   */
  function replayNote() {
    const r = document.createElement('span');
    r.className = 'alert-band__replaying';
    r.textContent = 'SHOWING NOW — not the report being replayed';
    return r;
  }

  /** Renders the quiet state — positively, in words. */
  function renderQuiet() {
    mount.replaceChildren();
    mount.dataset.state = 'quiet';
    // The quiet sentence is a claim about NOW too, and a reader who is scrubbing would
    // otherwise read it as a claim about the report on screen. Same caveat, same words.
    if (replaying) mount.append(replayNote());

    const p = document.createElement('p');
    p.className = 'alert-band__quiet';
    // Not an empty space. An empty region is indistinguishable from a failure to render,
    // and the reader cannot tell "nothing is wrong" from "this did not load". Shorter
    // than it was, because it is in a header now and not across a strip — but still a
    // sentence, and still positive.
    // BOTH CLAIMS STAY VISIBLE. Shorter than the sentence this used to be, because it
    // is in a header now rather than across a strip — but the stale half is NOT moved to
    // a title. DoD 3 is that a silence is stated, and CLAUDE.md names a tooltip as the
    // wrong home for exactly this kind of claim. Two facts, two words each, both read
    // without hovering anything.
    p.textContent = 'ALL WITHIN THRESHOLDS · NONE STALE';
    mount.append(p);
  }

  /**
   * One row of the drawer: the same address a chip is, in a shape a list can be read down.
   *
   * A ROW IS NOT A CHIP. A chip is sized to be recognised in peripheral vision, three at a
   * time, which is why it is a pill carrying its severity tint the whole way round. Forty-
   * nine of those tile into a quilt. A row states the same four facts — severity word,
   * campus, location, reading — in fixed columns, so the eye runs down the severity column
   * instead of hunting each pill for where its word starts.
   *
   * @param {Condition} c the condition
   * @returns {HTMLElement} the row
   */
  function drawerRow(c) {
    const row = document.createElement('li');
    row.className = 'alert-drawer__row';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'alert-drawer__item';
    button.dataset.severity = c.severity;
    if (c.stale) button.dataset.stale = 'true';

    // THE WORD, ALWAYS, exactly as on the chip. DoD 5 does not stop at the band's edge.
    const sev = document.createElement('span');
    sev.className = 'severity__word alert-drawer__severity';
    sev.textContent = c.stale ? 'STALE' : c.severity;

    const where = document.createElement('span');
    where.className = 'alert-drawer__where';
    where.textContent = `${c.schoolName} · ${c.location}`;

    const what = document.createElement('span');
    what.className = 'alert-drawer__what';
    what.textContent = c.summary;

    button.append(sev, where, what);

    if (c.acknowledged) {
      const ack = document.createElement('span');
      ack.className = 'alert-drawer__ack';
      // Acknowledged is not cleared, here either. The row stays; it stops being unread.
      ack.textContent = 'ACK';
      button.append(ack);
    }

    button.setAttribute(
      'aria-label',
      `${sev.textContent}. ${c.schoolName}, ${c.location}. ${c.summary}.`
      + `${c.acknowledged ? ' Acknowledged.' : ''}`,
    );
    // ACTIVATING A ROW NAVIGATES AND CLOSES. A drawer left open over the campus it just
    // opened is a panel covering the answer it was asked for. Closing is not discarding:
    // the band still states the count and `+N more` is in the same place it was.
    button.addEventListener('click', () => {
      setDrawer(false);
      onActivate?.(c);
    });

    row.append(button);
    return row;
  }

  /**
   * Paints the drawer from the current conditions.
   *
   * Skipped entirely while the drawer is shut, which is most of the demonstration.
   *
   * @returns {void}
   */
  function renderDrawer() {
    if (!drawer) return;
    if (!drawerOpen) return;
    const next = signature();
    if (drawerPainted === next && drawer.children.length > 0) return;
    drawerPainted = next;
    drawer.replaceChildren();

    const head = document.createElement('div');
    head.className = 'alert-drawer__head';

    const title = document.createElement('h2');
    title.className = 'alert-drawer__title';
    title.textContent = 'Active conditions';
    head.append(title);

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'alert-drawer__close';
    close.textContent = 'Close';
    close.setAttribute('aria-label', 'Close the conditions list');
    close.addEventListener('click', () => setDrawer(false));
    head.append(close);

    // **THE COUNTS ARE NOT REPRINTED HERE.** They were, and the band is directly above
    // this header still showing them, so `24 active · 24 unacknowledged · 1 not reporting`
    // appeared twice within a hundred pixels of itself — three times counting the status
    // bar. A number printed twice invites a reader to look for the difference between the
    // two printings.
    //
    // The band keeps the copy, because the band is what persists when this panel is shut.
    // The status bar keeps its own, and that is not a third printing in the same sense: it
    // is the ledger that is legible when neither the band nor this drawer has the reader's
    // attention, and it is the line a presenter points at to say the estate is live.

    // THE DRAWER DOES NOT REPLAY EITHER, for the reason the band states at length: a
    // condition is a breach sustained across reports, and that accumulation exists only
    // now. A scrubbed twin beside an unqualified list of alarms would read as one moment.
    if (replaying) head.append(replayNote());

    const list = document.createElement('ul');
    list.className = 'alert-drawer__list';
    for (const c of current) list.append(drawerRow(c));

    drawer.append(head, list);
  }

  /**
   * Opens or closes the drawer, and keeps the band's trigger honest about it.
   *
   * NOT MODAL, AND THE FOCUS HANDLING SAYS SO. There is no trap and no scrim: the rail,
   * the view and the band behind stay operable, because a reader comparing an alarm list
   * against the map it came from should not have to close one to touch the other. Focus
   * moves in on open because a keyboard user who pressed the trigger has nowhere else to
   * be, and returns to the opener on close because that is where they left it.
   *
   * @param {boolean} open whether it should be open
   * @returns {void}
   */
  function setDrawer(open) {
    if (!drawer) return;
    if (drawerOpen === open) return;
    drawerOpen = open;
    drawer.hidden = !open;

    // **THE BAND REPAINTS FIRST, AND THE ORDER IS THE WHOLE BUG.**
    //
    // The trigger is what reports the state, so closing the drawer replaces that button
    // with a new one. Focusing the old node first — which is what this did — put the ring
    // on an element that was discarded a line later, and a keyboard user who pressed
    // Escape was returned to the top of the document instead of to the control they had
    // just operated. So: repaint, then find the control that now exists.
    painted = '';
    render();

    if (open) {
      renderDrawer();
      /** @type {HTMLElement|null} */
      const close = drawer.querySelector('.alert-drawer__close');
      close?.focus();
      return;
    }
    drawerPainted = null;
    /** @type {HTMLElement|null} */
    const trigger = mount.querySelector('.alert-band__more');
    trigger?.focus();
  }

  // ESCAPE CLOSES IT, from anywhere inside, which is the key a presenter reaches for
  // before they hunt for a control they have lost track of. The same gesture the basis
  // disclosure already answers to, so there is one habit rather than two.
  drawer?.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    setDrawer(false);
  });

  /**
   * Renders the active state: the counts, as one control, in the header.
   *
   * **THIS WAS A 76px STRIP ACROSS EVERY RAIL AND IT IS NOW A BUTTON.** The strip showed
   * three of twenty-four conditions beside these counts. Seeing the other twenty-one
   * cost a click — exactly what this control costs — so the strip was spending
   * `--band-h` on all five rails, permanently, to save nothing. On a 720p projector that
   * height is the difference between the ranked list ending above or below the fold.
   *
   * The counts stay, and stay visible without interaction, because they are COMPLETE.
   * There is no elision in "24 ACTIVE · 24 UNACKNOWLEDGED · 1 STALE" and no "and more"
   * — which is precisely what a sample of three chips could never claim.
   */
  function renderActive() {
    mount.replaceChildren();
    mount.dataset.state = 'active';
    mount.dataset.drawerOpen = String(drawerOpen);

    const counts = summarise(current);

    // THE CAVEAT SITS BESIDE THE NUMBERS IT QUALIFIES, NOT INSIDE A PANEL. A scrubbed
    // twin next to an unqualified count reads as one moment and is two. It was on the
    // band; the band is gone; it moved with the counts rather than being dropped, and it
    // is outside the button so it is read rather than operated.
    if (replaying) mount.append(replayNote());

    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'alert-band__more';
    more.setAttribute('aria-expanded', String(drawerOpen));
    if (drawer?.id) more.setAttribute('aria-controls', drawer.id);
    more.addEventListener('click', () => setDrawer(!drawerOpen));

    // EVERY COUNT KEEPS ITS WORD. Not "24 / 24 / 1", and not three coloured numerals:
    // DoD 5 is that a severity is said, and STALE is a severity. A count of silent
    // sensors rendered as a bare digit beside two other bare digits is the exact reading
    // DoD 3 exists to prevent.
    const n = document.createElement('span');
    n.className = 'alert-band__count';
    n.textContent = `${counts.active} ACTIVE`;
    more.append(n);

    // The unacknowledged count is never folded into the total. "Six active" and "six
    // active, none seen" are different operational facts.
    const u = document.createElement('span');
    u.className = 'alert-band__unack';
    u.textContent = counts.unacknowledged > 0
      ? `${counts.unacknowledged} UNACKNOWLEDGED`
      : 'ALL ACKNOWLEDGED';
    more.append(u);

    // Suppressed rather than printed as a zero, which is the rule everywhere here: an
    // absence of silent sensors is not the number nought.
    if (counts.stale > 0) {
      const st = document.createElement('span');
      st.className = 'alert-band__stale';
      st.textContent = `${counts.stale} STALE`;
      more.append(st);
    }

    // A DRAWN SHAPE, NOT A CHARACTER. It was U+2304 and U+2303, whose ink sits
    // off-centre in the em box by different amounts in OPPOSITE directions — so the
    // shut state read low and the open state read high, in a row of capitals that are
    // neither. The reasoning is beside `--chevron-w` in tokens.css; here it is one
    // class and a flip.
    const chev = document.createElement('span');
    chev.className = `chevron alert-band__chevron${drawerOpen ? ' chevron--up' : ''}`;
    chev.setAttribute('aria-hidden', 'true');
    more.append(chev);

    more.setAttribute(
      'aria-label',
      `${drawerOpen ? 'Hide' : 'Show'} all conditions. `
        + `${counts.active} active, `
        + `${counts.unacknowledged > 0 ? `${counts.unacknowledged} unacknowledged` : 'all acknowledged'}`
        + `${counts.stale > 0 ? `, ${counts.stale} not reporting` : ''}.`,
    );

    mount.append(more);
  }

  /**
   * Everything the band puts on screen, as one string.
   *
   * **THE BAND IS REDRAWN EVERY SECOND AND ITS CHIPS ARE NAVIGATION.** Rebuilding an
   * unchanged band tears the chip a presenter has tabbed to out of the document once a
   * second, which takes the focus ring with it and makes the keyboard path unusable. So
   * the band repaints only when what it would paint has actually changed.
   *
   * The replay flag is part of the signature because it is part of what the band paints.
   * A flag that changed the state but not the signature would set the attribute and skip
   * the repaint, which is exactly the shape of bug that leaves an unsaid caveat unsaid.
   *
   * @returns {string} the signature
   */
  function signature() {
    return `${drawerOpen}|${replaying}|${current.map(
      (c) => `${c.id}:${c.severity}:${c.stale}:${c.acknowledged}:${c.summary}`,
    ).join('~')}`;
  }

  /**
   * Whether the drawer's trigger currently holds focus.
   *
   * ONLY THE TRIGGER, AND NOT THE CHIPS. A chip is one particular condition; restoring
   * focus to "the chip at the same index" after a repaint that reordered the band would
   * put the ring on a different school without saying so, which is worse than losing it.
   * The trigger is the one control in here that means the same thing on both sides of a
   * repaint, so it is the one that can be given back.
   *
   * @returns {boolean} true when the band's own trigger is focused
   */
  function triggerHasFocus() {
    try {
      const active = document.activeElement;
      return !!active && String(active.className).split(/\s+/).includes('alert-band__more');
    } catch {
      // No activeElement to read — a stub document, or a detached one. Nothing to restore.
      return false;
    }
  }

  function render() {
    const next = signature();
    if (next === painted && mount.children.length > 0) return;
    painted = next;
    // A REPAINT MUST NOT COST A KEYBOARD USER THEIR PLACE. The band redraws whenever a
    // reading changes, which is every report, and `renderActive` builds a new trigger each
    // time — so a presenter who had tabbed to `+N more` and waited ten seconds was quietly
    // returned to the top of the document. The signature guard above stops the repaints
    // that change nothing; this handles the ones that legitimately change something.
    const restore = triggerHasFocus();
    if (current.length === 0) renderQuiet();
    else renderActive();
    if (restore) {
      /** @type {HTMLElement|null} */
      const trigger = mount.querySelector('.alert-band__more');
      trigger?.focus();
    }
  }

  render();

  return {
    element: mount,
    /**
     * Replaces the band's contents.
     *
     * Takes conditions from application STATE, never from whichever view is mounted. A
     * condition raised at a campus the reader is not looking at still belongs here.
     *
     * @param {ReadonlyArray<Condition>} conditions the active conditions
     * @returns {void}
     */
    update(conditions) {
      current = orderConditions(conditions);
      // Nothing left to open the drawer FOR. Closing it is not hiding anything: every
      // condition there is is already on the band.
      if (current.length === 0) setDrawer(false);
      render();
      renderDrawer();
    },

    /**
     * Tells the band a mounted view is showing an earlier report.
     *
     * @param {boolean} flag whether a twin is scrubbed
     * @returns {void}
     */
    setReplaying(flag) {
      if (replaying === flag) return;
      replaying = flag;
      mount.dataset.replaying = String(flag);
      render();
      renderDrawer();
    },
  };
}
