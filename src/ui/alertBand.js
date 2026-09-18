/**
 * alertBand.js — the alert space that never moves.
 *
 * Build Brief §5.2 asks for a *"persistent alert band"*. Three properties are the whole
 * design, and each is a rule rather than a preference.
 *
 * **THE SPACE IS RESERVED, NOT ALLOCATED ON DEMAND.** The band holds its height when
 * nothing is wrong. A band that appears when a condition is raised pushes the entire
 * dashboard down at the exact moment the reader is trying to read it, and the reader's
 * eye has never learned where to look because the place keeps moving. The height is
 * `--band-h` in the layout grid, not the height of this element's content.
 *
 * **MISSION-CRITICAL OUTRANKS SEVERITY.** A water leak and an ammonia exceedance come
 * before a burnt corridor lamp even when all three are graded the same. `CRITICAL_RANK`
 * below is that ordering, stated once, rather than implied by whatever order the store
 * happens to return.
 *
 * **THE COUNT IS NEVER HIDDEN.** A band with room for three chips and eleven conditions
 * says so and opens. The one thing an alert surface must never do is know about a
 * condition and not mention it.
 *
 * A fourth, from DoD 3 and 5: every chip states its severity as a WORD. Colour is
 * decoration on top of the word, never the signal itself.
 *
 * @module ui/alertBand
 */

/**
 * Mission-critical condition kinds, most critical first.
 *
 * The reasoning, because it will be questioned and it should be:
 *
 *   water-leak     Water damages the building while nobody is in it. An overnight
 *                  burst is the single most expensive thing on this list.
 *   air-hazard     Ammonia above the statutory short-term exposure level, in a room
 *                  children use. A health exposure outranks an asset one.
 *   sensor-stale   The platform has stopped knowing. DoD 3: a dead sensor must never
 *                  be rendered as safe, and an operator who cannot see the silence
 *                  cannot act on it.
 *   security       A lab or store held open after hours.
 *   asset-health   A pump or motor heading for failure — expensive, but not today.
 *   lighting       A dark corridor is a hazard during hours when the corridor is
 *                  empty, which is why it sorts last despite often being graded HIGH.
 *
 * A kind absent from this map is not unimportant; it is not mission-critical, and it
 * sorts below every entry that appears here.
 *
 * @type {Readonly<Record<string, number>>}
 */
export const CRITICAL_RANK = Object.freeze({
  'water-leak': 0,
  'air-hazard': 1,
  'sensor-stale': 2,
  security: 3,
  'asset-health': 4,
  lighting: 5,
});

/** Severity order, worst first, used as the tie-break within a rank. */
const SEVERITY_ORDER = Object.freeze(['CRITICAL', 'WARNING', 'NORMAL']);

/** How many chips fit before the band overflows. */
const VISIBLE_CHIPS = 3;

/**
 * @typedef {object} Condition
 * @property {string} id
 * @property {string} kind        a key of CRITICAL_RANK, or anything else
 * @property {'CRITICAL'|'WARNING'} severity
 * @property {string} schoolName  the campus, as a reader would name it
 * @property {string} location    where within that campus
 * @property {string} summary     one line
 * @property {boolean} acknowledged
 * @property {boolean} [stale]    true when this is an absence of data, not a reading
 */

/**
 * Orders conditions for display.
 *
 * Mission-critical rank first, severity second, identity third. The last is not
 * decoration: without a total order, two conditions of equal rank and severity could
 * swap places between renders, and a list that reshuffles under the reader is a list
 * they stop trusting.
 *
 * @param {ReadonlyArray<Condition>} conditions the conditions
 * @returns {Condition[]} a new, ordered array
 */
export function orderConditions(conditions) {
  const rankOf = (c) => (c.kind in CRITICAL_RANK
    ? CRITICAL_RANK[c.kind]
    : Object.keys(CRITICAL_RANK).length);
  return [...conditions].sort((a, b) => (
    rankOf(a) - rankOf(b)
    || SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
    || String(a.id).localeCompare(String(b.id))
  ));
}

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
 * @returns {{update: (conditions: ReadonlyArray<Condition>) => void, element: HTMLElement}} the band
 */
export function createAlertBand(mount, { onActivate } = {}) {
  mount.classList.add('alert-band');
  // A live region, so a condition raised while the reader is looking elsewhere is
  // announced rather than silently appearing. `polite` rather than `assertive`: this
  // updates on an interval, and assertive would interrupt on every tick.
  mount.setAttribute('role', 'region');
  mount.setAttribute('aria-label', 'Active conditions');
  mount.setAttribute('aria-live', 'polite');

  let expanded = false;
  /** Whether a mounted twin is scrubbed. The band never replays; it says so instead. */
  let replaying = false;
  /** @type {Condition[]} */
  let current = [];
  /** What is currently painted. Empty means nothing has been painted yet. */
  let painted = '';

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
    const p = document.createElement('p');
    p.className = 'alert-band__quiet';
    // Not an empty strip. An empty region is indistinguishable from a failure to render,
    // and the reader cannot tell "nothing is wrong" from "this did not load".
    p.textContent = 'All campuses within thresholds. No sensor is reporting stale.';
    mount.append(p);
    // The quiet sentence is a claim about NOW too, and a reader who is scrubbing would
    // otherwise read it as a claim about the report on screen. Same caveat, same words.
    if (replaying) mount.append(replayNote());
  }

  /**
   * Builds one chip.
   * @param {Condition} c the condition
   * @returns {HTMLElement} the chip
   */
  function chip(c) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'alert-chip';
    el.dataset.severity = c.severity;
    if (c.stale) el.dataset.stale = 'true';

    // THE WORD, ALWAYS. DoD 5: severity is stated as text, and colour is decoration on
    // top of it. A colour-blind reader and a washed-out projector both need this.
    const sev = document.createElement('span');
    sev.className = 'alert-chip__severity';
    sev.textContent = c.stale ? 'STALE' : c.severity;

    const where = document.createElement('span');
    where.className = 'alert-chip__where';
    where.textContent = `${c.schoolName} · ${c.location}`;

    const what = document.createElement('span');
    what.className = 'alert-chip__what';
    what.textContent = c.summary;

    el.append(sev, where, what);

    if (c.acknowledged) {
      const ack = document.createElement('span');
      ack.className = 'alert-chip__ack';
      // Acknowledged is not cleared. The chip stays; it just stops being unread.
      ack.textContent = 'ACK';
      el.append(ack);
    }

    el.setAttribute(
      'aria-label',
      `${sev.textContent}. ${c.schoolName}, ${c.location}. ${c.summary}.`
      + `${c.acknowledged ? ' Acknowledged.' : ''}`,
    );
    el.addEventListener('click', () => onActivate?.(c));
    return el;
  }

  /** Renders the active state. */
  function renderActive() {
    mount.replaceChildren();
    mount.dataset.state = 'active';
    // Read by the stylesheet: collapsed the chips share one row, expanded they wrap and
    // the band scrolls. The band's height is a fixed grid row either way.
    mount.dataset.expanded = String(expanded);

    const counts = summarise(current);
    const head = document.createElement('div');
    head.className = 'alert-band__head';

    const n = document.createElement('span');
    n.className = 'alert-band__count';
    n.textContent = `${counts.active} ACTIVE`;
    head.append(n);

    // The unacknowledged count is never folded into the total. "Six active" and "six
    // active, none seen" are different operational facts.
    const u = document.createElement('span');
    u.className = 'alert-band__unack';
    u.textContent = counts.unacknowledged > 0
      ? `${counts.unacknowledged} UNACKNOWLEDGED`
      : 'ALL ACKNOWLEDGED';
    head.append(u);

    if (counts.stale > 0) {
      const s = document.createElement('span');
      s.className = 'alert-band__stale';
      s.textContent = `${counts.stale} STALE`;
      head.append(s);
    }

    // THE BAND DOES NOT REPLAY, AND SAYS SO RATHER THAN LOOKING AS THOUGH IT HAD. While a
    // twin is scrubbed, the readings on screen belong to an earlier report and these
    // chips do not: a condition is a breach that has sustained across reports, and that
    // accumulation exists only now. Reconstructing it would put a plausible alarm list
    // beside real numbers, and it would be false.
    if (replaying) head.append(replayNote());

    const list = document.createElement('div');
    list.className = 'alert-band__chips';
    const shown = expanded ? current : current.slice(0, VISIBLE_CHIPS);
    for (const c of shown) list.append(chip(c));

    const hidden = current.length - shown.length;
    if (hidden > 0 || expanded) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'alert-band__more';
      // NEVER just truncate. The band knowing about a condition and not mentioning it
      // is the one failure an alert surface cannot have.
      more.textContent = expanded ? 'Show fewer' : `+${hidden} more`;
      more.setAttribute('aria-expanded', String(expanded));
      more.addEventListener('click', () => {
        expanded = !expanded;
        render();
      });
      head.append(more);
    }

    mount.append(head, list);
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
    return `${expanded}|${replaying}|${current.map(
      (c) => `${c.id}:${c.severity}:${c.stale}:${c.acknowledged}:${c.summary}`,
    ).join('~')}`;
  }

  function render() {
    const next = signature();
    if (next === painted && mount.children.length > 0) return;
    painted = next;
    if (current.length === 0) renderQuiet();
    else renderActive();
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
      if (current.length <= VISIBLE_CHIPS) expanded = false;
      render();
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
    },
  };
}
