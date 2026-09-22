/**
 * estate.js — the screen the pitch opens on: the contract, on the island, by crest.
 *
 * **IT ANSWERS ONE QUESTION AND ASKS ONE.** Where is this contract — every campus under it,
 * standing on a map of Singapore — and which school shall we open. The portfolio answers
 * what is wrong; the twin answers where in the building; the dispatch answers who goes.
 * This screen is the establishing shot before any of that, and it is deliberately quiet:
 * no severity, no counts, no readings.
 *
 * **THE MAP AND THE LIST ARE THE SAME FORTY-EIGHT, FROM THE SAME DATA.** Hovering a row
 * lights its pin; hovering a pin lights its row; both open the same campus through the
 * same function. Which campuses open is decided by `enabledFor`, handed in from the
 * roster, and the count the note states is derived from that same answer — so the note
 * cannot claim more campuses open than the map lets through.
 *
 * @module ui/estate
 */

import { createEstateMap, pinLabel } from './estateMap.js';

/**
 * Creates the estate screen.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {ReadonlyArray<object>} options.campuses every campus, contract and onboarded
 * @param {ReadonlyArray<{id: string, label: string}>} options.clusters the clusters
 * @param {ReadonlyArray<object>} options.areas the planning areas
 * @param {(campusId: string) => {enabled: boolean, reason?: string}} options.enabledFor
 *   whether a campus opens from here
 * @param {(campusId: string) => string|null} options.crestUrl a campus's crest
 * @param {(name: string) => string} options.monogram letters for a campus without a crest
 * @param {object} options.island the island's bounds
 * @param {object} options.estate the contract estate's bounds
 * @param {string} options.scope the header's scope sentence, from the roster
 * @param {string} options.basis the provenance sentence, from the data
 * @param {(campusId: string) => void} options.onOpen an enabled campus was chosen
 * @returns {{update: () => void}} the view
 */
export function createEstate(mount, {
  campuses, clusters, areas, enabledFor, crestUrl, monogram, island, estate, scope, basis,
  onOpen,
}) {
  mount.replaceChildren();
  const root = document.createElement('div');
  root.className = 'estate';

  // --- header -----------------------------------------------------------------
  const head = document.createElement('div');
  head.className = 'estate__head';

  const title = document.createElement('h1');
  title.className = 'estate__title';
  title.textContent = 'Choose a campus';

  const scopeLine = document.createElement('p');
  scopeLine.className = 'estate__scope';
  scopeLine.textContent = scope;

  head.append(title, scopeLine);
  root.append(head);

  // --- map and list -------------------------------------------------------------
  const split = document.createElement('div');
  split.className = 'estate__split';

  const mapMount = document.createElement('div');
  mapMount.className = 'estate__map';

  const listWrap = document.createElement('div');
  listWrap.className = 'estate__list';

  const openable = campuses.filter((c) => enabledFor(c.id).enabled);

  const listHead = document.createElement('p');
  listHead.className = 'estate__list-head';
  listHead.textContent = 'Every campus, by cluster';
  listWrap.append(listHead);

  // WHAT OPENS, STATED BEFORE THE LIST. A reader who clicks a greyed crest deserves to have
  // been told first, and the count is derived from the same answer that greys them.
  const note = document.createElement('p');
  note.className = 'estate__note';
  note.textContent = openable.length === 1
    ? `${openable.length} campus opens from this screen — the one with an authored site plan. `
      + 'Every campus is live in the Portfolio.'
    : `${openable.length} campuses open from this screen — those with an authored site plan. `
      + 'Every campus is live in the Portfolio.';
  listWrap.append(note);

  /** @type {Map<string, HTMLElement>} */
  const rows = new Map();
  let highlighted = null;

  for (const cluster of clusters) {
    const mine = campuses.filter((c) => c.cluster === cluster.id);
    if (mine.length === 0) continue;
    const section = document.createElement('section');
    section.className = 'estate__cluster';

    const h = document.createElement('h2');
    h.className = 'estate__cluster-head';
    h.textContent = `${cluster.label} · ${mine.length === 1 ? '1 campus' : `${mine.length} campuses`}`;
    section.append(h);

    const ul = document.createElement('ul');
    ul.className = 'estate__rows';
    for (const c of mine) {
      const state = enabledFor(c.id);
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'estate__row';
      b.dataset.campus = c.id;
      b.dataset.enabled = String(state.enabled);
      b.disabled = !state.enabled;
      b.title = state.enabled ? 'Open the campus twin' : (state.reason ?? '');
      b.setAttribute('aria-label', pinLabel(c, state));

      const crest = document.createElement('span');
      crest.className = 'estate__crest';
      const url = crestUrl(c.id);
      if (url) {
        const img = document.createElement('img');
        img.className = 'estate__crest-img';
        img.src = url;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        crest.append(img);
      } else {
        crest.textContent = monogram(c.name);
        crest.dataset.monogram = 'true';
      }

      const text = document.createElement('span');
      text.className = 'estate__row-text';
      const name = document.createElement('span');
      name.className = 'estate__row-name';
      name.textContent = c.name;
      const meta = document.createElement('span');
      meta.className = 'estate__row-meta';
      meta.textContent = state.enabled
        ? `${c.level} · ${c.street}`
        : `${c.level} · ${c.street} · Portfolio only`;
      text.append(name, meta);

      b.append(crest, text);
      b.addEventListener('click', () => { if (state.enabled) onOpen(c.id); });
      b.addEventListener('pointerenter', () => setHighlight(c.id));
      b.addEventListener('pointerleave', () => setHighlight(null));
      b.addEventListener('focus', () => setHighlight(c.id));
      b.addEventListener('blur', () => setHighlight(null));
      li.append(b);
      ul.append(li);
      rows.set(c.id, b);
    }
    section.append(ul);
    listWrap.append(section);
  }

  split.append(mapMount, listWrap);
  root.append(split);
  mount.append(root);

  const map = createEstateMap(mapMount, {
    areas,
    campuses,
    enabledFor,
    crestUrl,
    monogram,
    island,
    estate,
    basis,
    onHighlight: (id) => setHighlight(id),
    onActivate: (id) => onOpen(id),
  });

  /**
   * One place decides what is lit, on the map and in the list.
   * @param {string|null} campusId the campus, or null
   * @returns {void}
   */
  function setHighlight(campusId) {
    if (highlighted === campusId) return;
    highlighted = campusId;
    map.highlight(campusId);
    for (const [id, row] of rows) {
      if (id === campusId) row.dataset.highlight = 'true';
      else delete row.dataset.highlight;
    }
    const c = campusId ? campuses.find((x) => x.id === campusId) : null;
    map.caption(c ? pinLabel(c, enabledFor(c.id)) : '');
  }

  return {
    /** Nothing here ticks; the readings live on the other rails. @returns {void} */
    update() {},
  };
}
