/**
 * navbar.js — the strip: what is waiting, where the numbers came from, and who they belong to.
 *
 * **THIS REGION CARRIES ONLY WHAT CHANGES.** Identity, the data-source control and the theme
 * moved to the rail, because all three are properties of the session rather than of a screen.
 * What is left is the three things that move underneath a reader while they work: the open
 * counts, the compact statement of where the figures came from, and the control that names
 * the external sources the current screen is drawing from.
 *
 * **NO STANDING PROSE.** An earlier version carried a scope sentence counting the campuses
 * under contract, the campuses onboarded and the clusters — three facts the estate itself
 * draws, restated in the one region visible at every moment of a demonstration. It also
 * carried each data source's full description beside its button. Between them they crowded
 * out the only sentence here that genuinely has to be legible without interaction, which is
 * where the numbers came from.
 *
 * **THE DISCLOSURE IS A CHIP AND THE CHIP IS A CONTROL.** It states the producer, and in
 * live the host, without interaction — that is working-agreement rule 1, and
 * `qa/disclosure.mjs` fails the build without it. Activating it opens the full composed
 * sentence. Short is not the same as optional.
 *
 * @module ui/navbar
 */

import { SOURCE_CREDITS } from '../data/sources.js';

/**
 * Builds the strip.
 *
 * @param {object} options options
 * @param {Document} options.doc the document
 * @param {() => void} options.onSource the disclosure was asked to expand
 * @returns {object} the strip
 */
export function createNavbar({ doc, onSource }) {
  const element = doc.createElement('header');
  element.className = 'navbar';

  const counts = doc.createElement('div');
  counts.className = 'navbar__counts';
  element.appendChild(counts);

  // --- where the numbers came from -------------------------------------------
  const chip = doc.createElement('button');
  chip.type = 'button';
  chip.className = 'navbar__chip';
  chip.setAttribute('aria-live', 'polite');
  chip.setAttribute('aria-expanded', 'false');
  chip.title = 'Where every figure on this screen came from. Open for the full sentence.';
  chip.addEventListener('click', () => onSource());
  element.appendChild(chip);

  // --- what we borrowed, and under what licence --------------------------------
  //
  // TWO OF THESE ARE LICENCE CONDITIONS. OpenStreetMap's ODbL and the Singapore Open Data
  // Licence both require attribution, and a layout decision cannot discharge either — which
  // is why this control is here rather than a line of credits under the stage, and why
  // `qa/attribution.mjs` walks the built bundle to prove it still opens.
  const sourcesWrap = doc.createElement('div');
  sourcesWrap.className = 'navbar__sources';
  element.appendChild(sourcesWrap);

  const sourcesButton = doc.createElement('button');
  sourcesButton.type = 'button';
  sourcesButton.className = 'navbar__sourcesButton';
  sourcesButton.textContent = 'Sources';
  sourcesButton.setAttribute('aria-expanded', 'false');
  sourcesButton.title = 'Every external source this screen draws from, and its licence.';
  sourcesWrap.appendChild(sourcesButton);

  const panel = doc.createElement('div');
  panel.className = 'sourcesPanel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'External sources');
  sourcesWrap.appendChild(panel);

  sourcesButton.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    sourcesButton.setAttribute('aria-expanded', String(!panel.hidden));
  });

  /** What the current screen adds to the standing credits — a package's own provenance. */
  let extra = [];

  /** Rebuilds the panel from the credits plus whatever the current screen draws. */
  function drawPanel() {
    panel.replaceChildren();

    const list = doc.createElement('dl');
    list.className = 'sourcesPanel__list';
    for (const credit of SOURCE_CREDITS) {
      const dt = doc.createElement('dt');
      dt.textContent = credit.what;
      const dd = doc.createElement('dd');
      dd.textContent = `${credit.source} · ${credit.licence}`;
      list.append(dt, dd);
    }
    panel.appendChild(list);

    for (const line of extra) {
      const p = doc.createElement('p');
      p.className = 'sourcesPanel__provenance';
      p.textContent = line;
      panel.appendChild(p);
    }
  }
  drawPanel();

  return {
    element,

    /**
     * Restates where the data comes from, in a clause.
     * @param {string} text the statement
     * @param {boolean} connected whether the stream is delivering
     * @returns {void}
     */
    setChip(text, connected) {
      chip.textContent = text;
      chip.dataset.connected = String(connected);
    },

    /**
     * Says whether the full sentence is currently open, so the chip can announce it.
     * @param {boolean} open whether it is open
     * @returns {void}
     */
    setSourceOpen(open) {
      chip.setAttribute('aria-expanded', String(open));
    },

    /**
     * Adds whatever the current screen draws to the standing credits.
     *
     * The package's provenance is not an attribution — it is the statement that everything
     * inside a real outline was generated — but it belongs beside the licences because a
     * reader opening this panel is asking one question about both.
     *
     * @param {Array<string>} lines the provenance of what is on screen
     * @returns {void}
     */
    setProvenance(lines) {
      const next = lines.filter(Boolean);
      if (next.length === extra.length && next.every((l, i) => l === extra[i])) return;
      extra = next;
      drawPanel();
    },

    /**
     * Restates the two counts, side by side and never summed.
     *
     * An estate with three alarms and two jobs does not have five of anything, and a header
     * that says it does has conflated the two entities in the one place everybody reads.
     *
     * @param {object} c the store's counts
     * @returns {void}
     */
    setCounts(c) {
      counts.replaceChildren();
      const pairs = [
        ['Alarms active', c.alarmsActive, 'alarm'],
        ['Not reporting', c.alarmsStale, 'stale'],
        ['Work open', c.workOpen, 'work'],
        ['Overdue', c.workOverdue, 'overdue'],
      ];
      for (const [label, value, kind] of pairs) {
        // ZERO IS SUPPRESSED, NOT PRINTED. A row of zeros is a row the reader learns to
        // skip, and then misses the one that is not.
        if (!value) continue;
        const item = doc.createElement('p');
        item.className = 'navbar__count';
        item.dataset.kind = kind;
        const n = doc.createElement('span');
        n.className = 'navbar__countValue';
        n.textContent = String(value);
        const t = doc.createElement('span');
        t.className = 'navbar__countLabel';
        t.textContent = label;
        item.append(n, t);
        counts.appendChild(item);
      }
    },
  };
}
