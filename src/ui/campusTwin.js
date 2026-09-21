/**
 * campusTwin.js — one campus: its building, its rooms, its devices.
 *
 * The screen the whole demonstration walks to. An alert on the zone map leads here, to
 * this block, this floor, this room, and the reading that crossed a limit — which is the
 * argument that the morning walk can stop.
 *
 * **THE VIEW DERIVES NOTHING.** Room status, device readings and reporting state all come
 * from the store. The only decisions made here are which floor is on screen and which
 * room is selected.
 *
 * @module ui/campusTwin
 */

import { DOMAINS } from '../data/taxonomy.js';
import { createReplay } from './replay.js';
import { createFloorPlan } from './floorPlan.js';
import { createRoomPanel } from './roomPanel.js';
import { createWashroomCluster } from './washroomCluster.js';

/**
 * Creates the campus twin.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {object} options.store the application store
 * @param {string} options.campusId which campus
 * @param {number} options.seed the run seed
 * @param {string|null} [options.roomId] a room to open on
 * @param {(selection: object) => void} [options.onSelect] when the selection changes
 * @param {() => Date} options.now the demo instant, from the one module that holds a clock
 * @param {(alarmId: string) => void} [options.onAcknowledge] acknowledge an alarm
 * @param {(condition: object) => void} [options.onRaise] raise a job from a condition
 * @param {(id: string, status: string) => void} [options.onAdvance] move a job along
 * @returns {{update: () => void, select: (roomId: string) => void}} the view
 */
export function createCampusTwin(mount, {
  store, campusId, seed, roomId = null, onSelect,
  now, onAcknowledge, onRaise, onAdvance, onReplay,
}) {
  mount.replaceChildren();

  const root = document.createElement('div');
  root.className = 'twin';

  // --- header ---------------------------------------------------------------
  const head = document.createElement('div');
  head.className = 'twin__head';

  const identity = document.createElement('div');
  identity.className = 'twin__identity';

  const name = document.createElement('h1');
  name.className = 'twin__name';

  const address = document.createElement('p');
  address.className = 'twin__address';

  identity.append(name, address);

  const status = document.createElement('div');
  status.className = 'twin__status';

  const statusWord = document.createElement('span');
  statusWord.className = 'severity__word';

  const statusCount = document.createElement('span');
  statusCount.className = 'twin__status-count mono';

  // A SECOND COUNT, NEVER FOLDED INTO THE FIRST. A campus with three open jobs and no
  // live alarm is within thresholds; saying otherwise would make the portfolio's ranking
  // disagree with what a person would find walking the school. DoD 4 and DoD 6.
  const jobCount = document.createElement('span');
  jobCount.className = 'twin__job-count mono';

  status.append(statusWord, statusCount, jobCount);
  head.append(identity, status);
  root.append(head);

  // --- body: selector, plan, room -------------------------------------------
  const split = document.createElement('div');
  split.className = 'twin__split';

  const aside = document.createElement('div');
  aside.className = 'twin__aside';

  const floorsHead = document.createElement('p');
  floorsHead.className = 'twin__aside-head';
  floorsHead.textContent = 'Blocks and floors';

  const floorList = document.createElement('ul');
  floorList.className = 'twin__floors';

  const domainHead = document.createElement('p');
  domainHead.className = 'twin__aside-head';
  domainHead.textContent = 'Domain';

  const domainList = document.createElement('ul');
  domainList.className = 'twin__domains';

  aside.append(floorsHead, floorList, domainHead, domainList);

  // **THE MIDDLE COLUMN IS A SURFACE WITH MODES, NOT A PLAN WITH THINGS UNDER IT.**
  //
  // The washroom cluster was first appended below the plan in this column, and measuring
  // it settled the question: the floor plan fell from 399px to 176px, less than half its
  // natural height at a 1000x620 viewBox. The plan is the centrepiece of the campus twin
  // and the thing a presenter points at; halving it to make room for a second surface
  // trades the important view for the new one.
  //
  // So the two surfaces take turns, under one control that says what the column is
  // showing. Conditions and Energy are the same plan with a different encoding — Build
  // Brief §13 asks for energy "switchable over the same plan" — and Washrooms is the
  // block's cluster, which §13 asks for at a glance and which needs the whole column to
  // manage it.
  const planColumn = document.createElement('div');
  planColumn.className = 'twin__column';

  const modeBar = document.createElement('div');
  modeBar.className = 'twin__modes';
  modeBar.setAttribute('role', 'group');
  modeBar.setAttribute('aria-label', 'What this column shows');
  planColumn.append(modeBar);

  const planMount = document.createElement('div');
  planMount.className = 'twin__plan';

  const panelMount = document.createElement('div');
  panelMount.className = 'twin__room';

  split.append(aside, planColumn, panelMount);
  root.append(split);
  mount.append(root);

  planColumn.append(planMount);

  const plan = createFloorPlan(planMount, {
    campusId,
    seed,
    onSelect: (id) => select(id),
  });

  // BENEATH THE PLAN, WHERE THE THING BEING SCRUBBED IS VISIBLE. Build Brief §13 places
  // Replay inside the school twin rather than over the estate, and a portfolio of 48
  // campuses has no single trace to scrub.
  const replay = createReplay(planMount, {
    onScrub: (next) => {
      // THE ANCHOR IS SET HERE, ONCE, FROM THE COUNT OF REPORTS TAKEN. `next` is where
      // the presenter has just asked to be, measured from the report that is newest at
      // this instant — so the report they mean is `reportsTaken - next`, and that number
      // does not change when the next report lands.
      anchor = next <= 0 ? null : store.reportsTaken() - next;
      aged = false;
      update();
    },
  });
  // BENEATH THE PLAN, IN THE SAME COLUMN, BECAUSE IT IS A VIEW OF THE SAME BLOCK.
  //
  // Build Brief §13 asks for every cubicle and every dispenser for one block at a glance,
  // and washroom servicing is the lead use case of the brief — it is the round the
  // buyer's staff walk every morning at forty-odd campuses. It is NOT a sixth rail: a
  // rail of its own would say a washroom view is a different product from a campus view,
  // and it is not. It is the same campus read at a different grain. CLAUDE.md rule 2.
  //
  // The block is whichever block the selected floor is in, so walking the floor selector
  // walks the cluster with it and there is no second control to keep in step.
  const clusterMount = document.createElement('div');
  clusterMount.className = 'twin__washrooms';
  planColumn.append(clusterMount);
  const cluster = createWashroomCluster(clusterMount, { onSelect: (id) => select(id) });

  const panel = createRoomPanel(panelMount, { onAcknowledge, onRaise, onAdvance });

  const floors = plan.floors();
  let floorId = floors.length > 0 ? floors[0].id : null;
  /** @type {string|null} */
  let selected = roomId;
  /** @type {string|null} */
  let domain = null;
  /**
   * What the middle column is showing.
   *
   * `conditions` is the plan encoding severity and is the mode the twin OPENS IN — the
   * first thing a room sees has to be what is wrong, not what a sub-mode of the plan can
   * also do. `energy` is the same plan with a different encoding, which is what Build
   * Brief §13 means by switchable over the same plan. `washrooms` is the block's cluster.
   *
   * Transient interface state, not derived state: it is a choice a person made, and a
   * repaint must not take it back off them.
   *
   * @type {'conditions'|'energy'|'washrooms'}
   */
  let columnMode = 'conditions';
  /**
   * The report the view is anchored to, as a count of reports taken. Null is live.
   *
   * **AN INDEX, NEVER A TIME — AND AN ABSOLUTE ONE, WHICH IS THE PART THAT WAS MISSING.**
   * `main.js` is the only module in this application that reads a clock, and replay does
   * not get to be the exception: the position is a count of reports, which is also how
   * staleness and the sustain rule are counted.
   *
   * It used to be a count of reports *back from the newest*, and the newest changes on
   * every tick — so a presenter who parked the control and started talking watched the
   * readings and the stated instant walk away from them, having touched nothing. An
   * anchor is the same integer measured from a fixed end instead of a moving one.
   *
   * @type {number|null}
   */
  let anchor = null;

  /**
   * How many reports back the view is showing. Zero is live.
   *
   * **DERIVED, NEVER THE SOURCE OF TRUTH.** Recomputed from the anchor on every repaint,
   * because "three reports back" is a fact about the distance between a fixed report and
   * a moving present, and that distance grows as the estate reports. It is held in a
   * variable only so the keyboard step has something to step from.
   *
   * @type {number}
   */
  let offset = 0;

  /**
   * True once an anchored report has dropped out of the retained window.
   *
   * Held here rather than derived, because the view returns to live in the same repaint
   * that discovers it — so a notice conditioned on "are we replaying" would be cleared
   * before it could be read. Cleared when the presenter scrubs again.
   *
   * @type {boolean}
   */
  let aged = false;

  // If a room was asked for, open the floor it is actually on rather than the first.
  if (selected) {
    const where = store.locate(campusId, selected);
    if (where) floorId = `${where.blockId}-l${where.level}`;
  }

  // --- what the column is showing ---------------------------------------------
  //
  // A GROUP OF BUTTONS WITH `aria-pressed`, NOT A SELECT. Three options that are all
  // visible is one glance and one click; a select is one click to find out what the
  // options even are. Each reports its own state, so assistive technology is told which
  // mode is active without the group having to narrate it.
  /** @type {ReadonlyArray<{id: string, label: string, hint: string}>} */
  const COLUMN_MODES = Object.freeze([
    Object.freeze({
      id: 'conditions',
      label: 'Conditions',
      hint: 'Floor plan, coloured and worded by what is wrong',
    }),
    Object.freeze({
      id: 'energy',
      label: 'Energy',
      hint: 'The same floor plan, banded by circuit load',
    }),
    Object.freeze({
      id: 'washrooms',
      label: 'Washrooms',
      hint: 'Every cubicle and every dispenser in this block',
    }),
  ]);
  /** @type {Map<string, HTMLElement>} */
  const modeButtons = new Map();
  for (const m of COLUMN_MODES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'twin__mode';
    b.textContent = m.label;
    b.title = m.hint;
    b.setAttribute('aria-pressed', String(columnMode === m.id));
    b.addEventListener('click', () => {
      columnMode = /** @type {'conditions'|'energy'|'washrooms'} */ (m.id);
      update();
    });
    modeBar.append(b);
    modeButtons.set(m.id, b);
  }

  // --- the floor selector ----------------------------------------------------
  /** @type {Map<string, HTMLElement>} */
  const floorButtons = new Map();
  for (const floor of floors) {
    const item = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'twin__floor';
    b.textContent = floor.label;
    b.addEventListener('click', () => {
      floorId = floor.id;
      // Changing floor DOES NOT clear the selection. A presenter who has walked to a
      // room and then looked at the floor above should come back to the same room, not
      // to an empty panel.
      update();
    });
    item.append(b);
    floorList.append(item);
    floorButtons.set(floor.id, b);
  }

  // --- the domain filter -----------------------------------------------------
  /** @type {Map<string, HTMLElement>} */
  const domainButtons = new Map();
  /** @type {Array<{id: string|null, label: string}>} */
  const domainChoices = [
    { id: null, label: 'All domains' },
    ...DOMAINS.map((d) => ({ id: d.id, label: d.label })),
  ];
  for (const choice of domainChoices) {
    const item = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'twin__domain';
    b.textContent = choice.label;
    b.addEventListener('click', () => {
      domain = choice.id;
      update();
    });
    item.append(b);
    domainList.append(item);
    domainButtons.set(choice.id ?? 'all', b);
  }

  /**
   * Selects a room.
   * @param {string} id the room
   * @returns {void}
   */
  function select(id) {
    selected = id;
    const where = store.locate(campusId, id);
    if (where) floorId = `${where.blockId}-l${where.level}`;
    onSelect?.({ campusId, roomId: id });
    update();
  }

  /**
   * Re-reads the store and repaints.
   * @returns {void}
   */
  function update() {
    const depth = store.retained(campusId);

    // DERIVE THE POSITION FROM THE ANCHOR, AND DO NOT CLAMP IT.
    //
    // This used to clamp: a position past the end of the window was pulled back to the
    // oldest retained report. That is the one thing this must not do. The oldest report
    // is a DIFFERENT MOMENT from the one the presenter was watching, and showing it under
    // an unchanged position is a substitution the screen would never admit to. So an
    // anchor that has fallen off the back returns to live and says so instead.
    offset = 0;
    if (anchor !== null) {
      const back = store.reportsTaken() - anchor;
      if (back > Math.max(0, depth - 1)) {
        anchor = null;
        aged = true;
      } else {
        offset = back;
      }
    }

    const rows = store.rooms(campusId, offset);
    const twin = store.campus(campusId);
    const room = selected ? store.room(campusId, selected, offset) : null;

    // THE REAL IDENTITY, READ FROM THE TWIN'S OWN ATTRIBUTES. Name, address, postal code
    // and cluster are the only things about a campus that are not synthetic, and they
    // travel on the facility thing rather than being looked up by a view — which is also
    // what keeps every school name out of this file. DoD 2.
    if (twin) {
      const a = twin.attributes;
      name.textContent = a.name;
      address.textContent = `${a.address} · cluster ${a.cluster} · ${a.level}`;
    }

    const state = twin ? twin.features.status : 'NORMAL';
    statusWord.textContent = state;
    statusWord.dataset.severity = state;
    if (twin && (twin.features.devicesStale ?? 0) > 0) statusWord.dataset.stale = 'true';
    else statusWord.removeAttribute('data-stale');

    if (twin) {
      const total = twin.features.devicesTotal ?? 0;
      const stale = twin.features.devicesStale ?? 0;
      statusCount.textContent = stale > 0
        ? `${total - stale} of ${total} devices reporting`
        : `${total} devices reporting`;

      // ZERO IS SUPPRESSED, NOT PRINTED. "0 open work orders" is noise on 45 of 48
      // campuses; the empty state that matters is stated in the room panel instead.
      const open = twin.features.openWorkOrders ?? 0;
      jobCount.textContent = open === 0 ? ''
        : `${open} open work order${open === 1 ? '' : 's'}`;
      jobCount.hidden = open === 0;
    }

    for (const [id, b] of floorButtons) {
      const active = id === floorId;
      b.dataset.active = String(active);
      if (active) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
    for (const [id, b] of domainButtons) {
      const active = (domain ?? 'all') === id;
      b.dataset.active = String(active);
      if (active) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }

    replay.update({
      offset, depth, capacity: store.capacity(), at: store.tickAt(offset), aged,
    });
    onReplay?.(offset > 0);
    // The marker on the twin itself, so a screenshot taken mid-scrub cannot be mistaken
    // for a screenshot of the estate now.
    root.dataset.replaying = String(offset > 0);

    // CONDITIONS AND ENERGY ARE THE SAME PLAN WITH A DIFFERENT ENCODING — Build Brief
    // §13 asks for energy "switchable over the same plan", and two plans side by side
    // would halve the width each gets on a projector and make the viewer match one
    // geometry against another. Same rooms, same positions, a different answer painted
    // into them.
    plan.show({
      floorId, rows, selectedRoom: selected, domain,
      overlay: columnMode === 'energy' ? 'energy' : 'severity',
    });

    // The block the current floor belongs to. A floor id is a block and a level, so the
    // block is what is left when the level is taken off — no second lookup, and no room
    // for the two controls to disagree about which building is on screen.
    const floor = floors.find((f) => f.id === floorId) ?? null;
    const blockId = floor ? floor.blockId : null;
    // The floor is labelled "Block B · Level 2"; the block is what comes before the
    // separator. Read from the plan's own label rather than rebuilt from the id, so the
    // cluster and the floor selector cannot end up calling the same building two things.
    const blockLabel = floor ? floor.label.split(' · ')[0] : 'this block';
    const washrooms = rows
      .filter((r) => r.room.kind === 'washroom' && r.room.blockId === blockId && r.instrumented)
      .map((r) => store.room(campusId, r.room.id, offset))
      .filter(Boolean);
    // A BLOCK WITH NO INSTRUMENTED WASHROOM CANNOT OFFER THE MODE AT ALL, rather than
    // offering it and then showing an empty panel. An control that leads somewhere empty
    // is worse than an absent one, and on stage it is a dead end a presenter walks into.
    const hasWashrooms = washrooms.length > 0;
    modeButtons.get('washrooms').disabled = !hasWashrooms;
    if (!hasWashrooms && columnMode === 'washrooms') columnMode = 'conditions';

    const showing = columnMode;
    planMount.hidden = showing === 'washrooms';
    clusterMount.hidden = showing !== 'washrooms';
    for (const [id, b] of modeButtons) {
      b.setAttribute('aria-pressed', String(id === showing));
      b.dataset.active = String(id === showing);
    }
    if (showing === 'washrooms') cluster.update(washrooms, blockLabel);
    panel.update(room, {
      now: now ? now().getTime() : 0,
      nextFor: (id) => store.nextForWorkOrder(id),
    });
  }

  update();

  return {
    update,
    select,
    /**
     * Moves the replay position from the keyboard.
     *
     * @param {number} by reports to move; positive goes further back
     * @returns {void}
     */
    scrub(by) { replay.step(by, offset); },
    /** @returns {void} back to the live instant */
    live() { replay.live(); },
  };
}
