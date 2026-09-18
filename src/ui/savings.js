/**
 * savings.js — the Estates Leadership screen.
 *
 * **THE HEADLINE IS WASTE, NOT A SAVING, AND THAT IS THE HONEST VERSION.** A monthly
 * consumption figure with a percentage improvement beside it is what every FM platform puts
 * on this screen, and nobody can act on it. What this platform can produce is a circuit, in
 * a named room, on a floor, drawing while the room's own sensor says nobody is in it — and
 * producing that requires two domains to be read together, which is the argument for a
 * taxonomy grouped by operational decision rather than by wiring.
 *
 * **THERE IS NO TARIFF IN THIS FILE OR ANYWHERE BEHIND IT.** A presales saving computed
 * from an assumed rate is the most challengeable number on any bid, and defending it
 * consumes the part of the meeting that should be about the platform. The rate is a field.
 * Empty by default, no money on screen, and the arithmetic appears beside its inputs the
 * moment somebody types their own figure.
 *
 * @module ui/savings
 */

import { createSparkline } from './sparkline.js';
import { createFootnotes } from './footnote.js';
import { NO_CAMERA_NOTE, UTILISATION_BASIS } from '../data/energy.js';

/** Said where the figures are, because they are derived from simulated readings. */
const ENERGY_PROVENANCE = 'Derived from the readings the platform is receiving now. This '
  + 'build simulates those readings; it is not metered consumption, and no historical '
  + 'series exists behind this screen.';

/**
 * Said where a campus figure is shown, because a figure attached to a named school is the
 * one most likely to be quoted back without its basis.
 *
 * Build Brief §19's third acceptance sentence is *"I can show the second school's principal
 * exactly what the first one saved, in the first one's own numbers"* — which is a sentence
 * about a named school, and a named school's number travels further than an estate's.
 */
const CAMPUS_BASIS = 'Same basis as the estate figure: a room counts here only where that '
  + "campus's own people-counting sensor reports nobody in it.";

/** The scope option that is not a campus. Not a campus id, so it can never collide. */
const WHOLE_ESTATE = '';

/** Said beside the rate field. No currency is named, because we do not know theirs. */
const RATE_NOTE = 'Enter your own contracted rate per kWh and the arithmetic is done here. '
  + 'No tariff is shipped with this prototype: a saving computed from a rate we assumed '
  + 'would be the first number in the room worth arguing about.';

/**
 * The one sentence that stays beside the money, whatever else is folded away.
 *
 * **A FIGURE IN MONEY IS THE ONLY NUMBER ON THIS APPLICATION A BUYER COULD BANK**, and it
 * is the one most likely to be photographed and quoted in a meeting nobody here attends.
 * The shell footer carries the simulation claim on every rail, and for this one screen that
 * is not enough: Rule 1 says on the screen where the number appears. So this sits on one
 * line and is not permitted to become shorter than a whole claim.
 */
const RATE_QUALIFIER = 'Your rate, applied to simulated readings — not metered '
  + 'consumption.';

/**
 * The provenance, cut to a line that still makes the whole claim.
 *
 * The full sentence goes into the basis disclosure. What stays has to carry both halves on
 * its own: that the readings are generated, and that nothing here was metered.
 */
const ENERGY_QUALIFIER = 'Simulated readings, not metered consumption.';

/**
 * The spread across campuses, or the one campus, stated in words.
 *
 * **EXPORTED AND PURE, BECAUSE THIS IS COPY BEFORE IT IS CODE.** Build Brief §18 closes
 * the Definition of Done with a habit rather than a feature — *never present the pilot
 * school's numbers as the zone's numbers … quote the range, not the average of one* — and
 * a habit is kept or broken in the wording. Every branch below is a case where a careless
 * sentence would break it, and each one is checked in `test/housekeeping.test.js` against
 * an estate the URL cannot produce.
 *
 * **THE RANGE IS OVER CAMPUSES THAT HAVE A FIGURE, AND THE REST ARE COUNTED SEPARATELY.**
 * Folding a campus with nothing lit and empty into the range as a zero would drag the
 * bottom of the range to nought and make the spread meaningless — and a campus where
 * nobody left anything on is a good outcome, not a measurement of nought.
 *
 * @param {ReadonlyArray<object>} campuses the per-campus energy entries
 * @param {string|null} [campusName] the campus selected, if one is
 * @returns {string} the sentence
 */
export function spreadSentence(campuses, campusName = null) {
  if (campusName) return `${campusName}, on its own. ${CAMPUS_BASIS}`;
  if (campuses.length === 0) return 'No campus is reporting a circuit right now.';
  if (campuses.length === 1) {
    // ONE CAMPUS IS A CAMPUS, NOT A ZONE. Presenting a single school's figure as the
    // zone's is the exact habit this line exists to break, so the one case where it would
    // be easiest to do accidentally is the case that says so loudest.
    return `${campuses[0].campusName} is the only campus reporting. `
      + "This is that school's own figure, not a figure for the zone.";
  }

  const withWaste = [...campuses]
    .filter((c) => c.wastedW !== null)
    .sort((a, b) => b.wastedW - a.wastedW);
  if (withWaste.length === 0) {
    return `Across ${campuses.length} campuses reporting, no room is drawing power with `
      + 'nobody in it.';
  }

  const most = withWaste[0];
  const least = withWaste[withWaste.length - 1];
  const quiet = campuses.length - withWaste.length;
  const range = withWaste.length === 1
    ? `${most.campusName} is the only one with a room lit and empty, at `
      + `${(most.wastedW / 1000).toFixed(1)} kW`
    : `most is ${(most.wastedW / 1000).toFixed(1)} kW at ${most.campusName}, least is `
      + `${(least.wastedW / 1000).toFixed(1)} kW at ${least.campusName}`;
  return `Across ${campuses.length} campuses reporting, ${withWaste.length} have a room `
    + `lit with nobody in it: ${range}. `
    + `${quiet === 0 ? 'Every campus has at least one.' : `The other ${quiet} have none.`} `
    + 'The estate figure is a sum, never an average of one campus.';
}

/**
 * How many of the wasted rooms fell inside a booked period.
 *
 * **TWO DIFFERENT CONVERSATIONS, AND THE SCREEN SHOULD NOT MERGE THEM.** A room drawing
 * power outside its booked periods is a switch nobody turned off, and it is a caretaker's
 * job. A room drawing power INSIDE a booked period with nobody in it is a class that did
 * not happen, and that is a conversation with the school. The kilowatts are identical; who
 * to talk to is not.
 *
 * **NONE BOOKED IS SAID IN WORDS.** "0 of 20 were booked" is a count that reads as a
 * measurement that has not arrived; the rule everywhere else on this screen is that a zero
 * is suppressed and an empty state says what it means, and it applies here too.
 *
 * @param {ReadonlyArray<object>} rooms the wasted rooms in scope
 * @returns {string} the sentence
 */
export function bookedSentence(rooms) {
  if (rooms.length === 0) return '';
  const n = rooms.filter((r) => r.booked).length;
  const room = (count) => `${count} room${count === 1 ? '' : 's'}`;
  if (n === 0) {
    return `None of these were booked at the time — every one is a fitting left on in a `
      + 'room the timetable had already released.';
  }
  if (n === rooms.length) {
    return `All ${room(n)} here ${n === 1 ? 'was' : 'were'} booked at the time: the `
      + 'timetable had the room in use and its own counter reports nobody in it. That is a '
      + 'conversation with the school, not a job for a caretaker.';
  }
  return `${room(n)} of ${rooms.length} ${n === 1 ? 'was' : 'were'} booked at the time — `
    + 'the timetable had them in use and nobody is in them. The other '
    + `${rooms.length - n} ${rooms.length - n === 1 ? 'is a fitting' : 'are fittings'} `
    + 'left on outside any booking.';
}

/**
 * Creates the savings view.
 *
 * @param {HTMLElement} mount where to render
 * @param {object} options options
 * @param {object} options.store the application store
 * @param {(campusId: string, roomId: string) => void} [options.onOpenRoom] open a room
 * @returns {{update: () => void}} the view
 */
export function createSavings(mount, { store, onOpenRoom }) {
  mount.replaceChildren();
  const root = document.createElement('div');
  root.className = 'savings';

  // --- the scope ------------------------------------------------------------
  //
  // BUILD BRIEF §18 CLOSES THE DEFINITION OF DONE WITH THIS HABIT: *never present the
  // pilot school's numbers as the zone's numbers … quote the range, not the average of
  // one.* A single estate figure invites the question "is that typical?" and cannot
  // answer it; a figure that can be narrowed to one named school can.
  const scope = document.createElement('div');
  scope.className = 'savings__scope';

  const scopeLabel = document.createElement('label');
  scopeLabel.className = 'savings__scope-label';
  scopeLabel.htmlFor = 'savings-scope';
  scopeLabel.textContent = 'Showing';

  const scopeSelect = document.createElement('select');
  scopeSelect.className = 'savings__scope-select';
  scopeSelect.id = 'savings-scope';

  // NO CAMPUS IS NAMED IN THIS FILE. The options are built from whatever the store is
  // reporting, which is what makes a campus onboarded on stage appear here with no new
  // code — DoD 2, on a screen nobody thinks of as an onboarding screen.
  const scopeClear = document.createElement('button');
  scopeClear.type = 'button';
  scopeClear.className = 'button savings__scope-clear';
  scopeClear.textContent = 'Whole estate';

  // A SHELL AROUND THE SELECT, AND NOTHING ELSE CHANGES. The chevron is drawn on this
  // wrapper because a <select> cannot carry a pseudo-element of its own. The select keeps
  // its id, its class and its options, so every label, query and handler still finds it.
  const scopeShell = document.createElement('span');
  scopeShell.className = 'select-shell';
  scopeShell.append(scopeSelect);

  scope.append(scopeLabel, scopeShell, scopeClear);

  // --- the figures ----------------------------------------------------------
  const head = document.createElement('div');
  head.className = 'savings__head';

  /** @type {Map<string, {value: HTMLElement, unit: HTMLElement, item: HTMLElement}>} */
  const figures = new Map();
  for (const [key, label, unit] of [
    ['draw', 'Estate drawing now', 'kW'],
    ['wasted', 'Lit with nobody in it', 'kW'],
    ['rooms', 'Rooms', ''],
  ]) {
    const item = document.createElement('div');
    item.className = 'savings__figure';
    const value = document.createElement('span');
    value.className = 'savings__figure-value mono';
    const u = document.createElement('span');
    u.className = 'savings__figure-unit mono';
    u.textContent = unit;
    const text = document.createElement('span');
    text.className = 'savings__figure-label';
    text.textContent = label;
    item.append(value, u, text);
    head.append(item);
    figures.set(key, { value, unit: u, item });
  }

  // THE SELECTOR IS THE CAPTION FOR THESE THREE FIGURES, SO IT LIVES ON THEIR CARD. It
  // was a separate row above them, which read as a page-level control and took a row of
  // height to say so. On the card, pushed to the end of the row the figures are on, it
  // is unmistakably the thing that decides what they count — and it takes no height at
  // all, because the row was half empty.
  head.append(scope);
  root.append(head);

  // The range, beside the total it qualifies.
  const spread = document.createElement('p');
  spread.className = 'savings__spread';
  // THE THREE SENTENCES THAT QUALIFY THE FIGURES SHARE ONE ROW, DIRECTLY UNDER THEM.
  // Each is a claim about the numbers above — the spread across campuses, the booked
  // share, and what "empty" is allowed to mean — so all three have to be here rather
  // than further down. Stacked they took a hundred and seventy pixels off the evidence
  // below; side by side they take sixty-six and are no less legible, because the space
  // to the right of an 88ch paragraph on a 1336px screen was empty.
  const qualifiers = document.createElement('div');
  qualifiers.className = 'notes-strip savings__qualifiers';
  qualifiers.append(spread);

  // The sentence that was only ever a comment in the reading model.
  const booked = document.createElement('p');
  booked.className = 'savings__booked';
  qualifiers.append(booked);

  // THE COUNTING RULE MOVES; THE TWO FINDINGS DO NOT. The spread across campuses and the
  // booked share are things this platform discovered, and Build Brief §18's habit — never
  // present one school's numbers as the zone's — is why the spread in particular is not
  // foldable. What counts as an empty room is methodology, and it goes below with the rest
  // of the methodology.
  const EMPTY_ROOM_RULE = 'A room counts as empty only where its own people-counting '
    + 'sensor says so. A room with no counter, or one whose counter has gone quiet, is '
    + 'not reported as empty — absence of a report is not a report of absence.';
  root.append(qualifiers);

  // --- the rolling window ---------------------------------------------------
  const trendWrap = document.createElement('section');
  trendWrap.className = 'savings__panel';
  const trendHead = document.createElement('h2');
  trendHead.className = 'savings__panel-title';
  trendHead.textContent = 'Estate draw across the reporting window';
  // THE EXISTING SPARKLINE RATHER THAN A NEW CHART. It already returns null when there is
  // nothing to draw — which forces this screen to say so in words — and it is already in
  // the contrast audit. A second charting component would be a second thing to audit for
  // no argument gained.
  const trendHolder = document.createElement('div');
  trendHolder.className = 'savings__trend';
  const trendNote = document.createElement('p');
  trendNote.className = 'savings__note';
  trendWrap.append(trendHead, trendHolder, trendNote);

  // **THE BODY IS TWO COLUMNS, AND WHICH PANEL GOES WHERE IS AN ARGUMENT ABOUT THE
  // PITCH, NOT ABOUT LAYOUT.** Stacked, this screen was 1572px tall in a 710px view: the
  // rate field — the moment the buyer types their own number and the platform does the
  // arithmetic in front of them — was two screens below the fold, and the room list that
  // justifies it was one.
  //
  // So: the evidence on the left, where a list belongs and where it can scroll on its
  // own without moving anything else; the arithmetic first on the right, because it is
  // the thing worth arriving at. The trend and utilisation are support and sit under it.
  const body = document.createElement('div');
  body.className = 'savings__body';
  const main = document.createElement('div');
  main.className = 'savings__main';
  const side = document.createElement('div');
  side.className = 'savings__side';
  body.append(main, side);

  // --- the rooms ------------------------------------------------------------
  const roomsWrap = document.createElement('section');
  roomsWrap.className = 'savings__panel';
  const roomsHead = document.createElement('h2');
  roomsHead.className = 'savings__panel-title';
  roomsHead.textContent = 'Drawing with nobody in the room';
  const roomsList = document.createElement('ol');
  roomsList.className = 'savings__rooms';
  const roomsEmpty = document.createElement('p');
  roomsEmpty.className = 'savings__empty';
  roomsEmpty.hidden = true;
  roomsWrap.append(roomsHead, roomsList, roomsEmpty);
  main.append(roomsWrap);

  // --- utilisation ----------------------------------------------------------
  const utilWrap = document.createElement('section');
  utilWrap.className = 'savings__panel';
  const utilHead = document.createElement('h2');
  utilHead.className = 'savings__panel-title';
  // ESTATE-WIDE, AND IT SAYS SO. The figures above this panel can be narrowed to one
  // school; this one cannot, and a title that did not say which it was would be read as
  // whichever the reader last selected.
  utilHead.textContent = 'Room utilisation across the estate';
  const utilValue = document.createElement('p');
  utilValue.className = 'savings__util mono';
  // THE NO-CAMERA LINE IS NOT A DISCLAIMER AND IS NOT FOLDED. It is a promise about
  // children in a school — doorway thermal or mmWave, no image, no recording — and it is
  // sixty-four characters. The counting basis it used to travel with is methodology and
  // goes into the disclosure; this stays where the utilisation figure is.
  const utilPrivacy = document.createElement('p');
  utilPrivacy.className = 'savings__note';
  utilPrivacy.textContent = NO_CAMERA_NOTE;
  utilWrap.append(utilHead, utilValue, utilPrivacy);

  // --- the buyer's own rate -------------------------------------------------
  const rateWrap = document.createElement('section');
  rateWrap.className = 'savings__panel';
  const rateHead = document.createElement('h2');
  rateHead.className = 'savings__panel-title';
  rateHead.textContent = 'At your rate';

  const rateField = document.createElement('div');
  rateField.className = 'savings__rate-field';
  const rateLabel = document.createElement('label');
  rateLabel.className = 'savings__rate-label';
  rateLabel.htmlFor = 'savings-rate';
  rateLabel.textContent = 'Your rate per kWh';
  const rateInput = document.createElement('input');
  rateInput.type = 'text';
  rateInput.id = 'savings-rate';
  rateInput.className = 'savings__rate-input';
  rateInput.autocomplete = 'off';
  rateInput.inputMode = 'decimal';
  rateField.append(rateLabel, rateInput);

  const rateResult = document.createElement('p');
  rateResult.className = 'savings__rate-result';
  // NOTHING UNTIL A RATE IS TYPED, and an empty result is absent rather than zero.
  rateResult.hidden = true;

  const rateNote = document.createElement('p');
  rateNote.className = 'savings__note';
  rateNote.textContent = RATE_QUALIFIER;

  rateWrap.append(rateHead, rateField, rateResult, rateNote);
  // **THE SPLIT IS "WHAT IS TRUE" ON THE LEFT, "WHAT IT IS WORTH" ON THE RIGHT.** The
  // left column is evidence a reader checks: the named rooms, and how full the estate's
  // rooms actually are. The right column is the ask: the buyer's own rate doing its own
  // arithmetic, with the reporting window underneath it as the honest caveat on the
  // figure above.
  //
  // Utilisation sits left rather than right because it is a measurement, not an
  // argument — and because three panels in the right-hand column did not fit the row and
  // put a scrollbar inside a column, which hides a panel with nothing on screen to say
  // that it is hiding one.
  main.append(utilWrap);
  side.append(rateWrap, trendWrap);
  root.append(body);

  const provenance = document.createElement('p');
  provenance.className = 'savings__note';
  provenance.textContent = ENERGY_QUALIFIER;

  // **THIS SCREEN WAS SPENDING 488 PIXELS ON SEVEN PARAGRAPHS**, three of them variants of
  // the same claim, in the space the rate field and the room list needed on a 720p
  // projector. What stays visible is the two findings, the no-camera promise, the money's
  // own qualifier and the provenance cut to a line. The five methodology notes are one
  // control away, on this screen, reachable by pointer and by keyboard alike.
  const footer = document.createElement('div');
  footer.className = 'notes-strip savings__footer';
  footer.append(provenance);
  root.append(footer);

  const footnotes = createFootnotes(root, { label: 'Basis and assumptions', notes: [] });

  /**
   * Every methodology note this screen holds, in reading order.
   *
   * **ASSEMBLED PER RENDER, BECAUSE ONE OF THEM COUNTS SOMETHING.** The history note names
   * how many reports are held, which changes on every interval — a disclosure built once at
   * mount would state a stale count while the figure above it moved.
   *
   * @param {string} history the rolling-window sentence, which depends on the window
   * @returns {string[]} the notes
   */
  function basisNotes(history) {
    return [
      EMPTY_ROOM_RULE,
      RATE_NOTE,
      UTILISATION_BASIS,
      history,
      ENERGY_PROVENANCE,
    ];
  }

  mount.append(root);

  /** @type {object} */
  let energy = store.energy();

  /** Which campus is being shown, or `WHOLE_ESTATE`. */
  let selected = WHOLE_ESTATE;

  /**
   * The figures the screen is currently showing, and the name of what they describe.
   *
   * **ONE FUNCTION, SO THE HEADLINE AND THE ARITHMETIC CANNOT DISAGREE.** A selection that
   * moved the figures but not the money would leave the strongest sentence in the product
   * describing the estate while the screen described one school — which is the exact
   * failure Build Brief §18 warns about, with the labels swapped.
   *
   * @returns {{drawW: number, wastedW: number, rooms: object[], campusName: string|null}}
   *   the scope
   */
  function inScope() {
    const entry = selected === WHOLE_ESTATE
      ? null
      : energy.campuses.find((c) => c.campusId === selected);
    if (!entry) {
      return {
        drawW: energy.drawW,
        wastedW: energy.wastedW,
        rooms: energy.wasted,
        campusName: null,
      };
    }
    return {
      drawW: entry.drawW,
      wastedW: entry.wastedW ?? 0,
      rooms: energy.wasted.filter((w) => w.campusId === entry.campusId),
      campusName: entry.campusName,
    };
  }

  /**
   * Draws the money line, or nothing.
   *
   * **THE FIGURE CARRIES ITS INPUTS.** "1,240 a day" is a number to argue with; "117.3 kW
   * for twelve hours at the rate you entered" is an arithmetic anybody in the room can
   * check, and the rate in it is theirs.
   *
   * **AND IT CARRIES ITS SUBJECT.** When one school is selected the sentence names that
   * school, because this is the sentence somebody repeats in a corridor afterwards and it
   * has to survive being repeated.
   *
   * @returns {void}
   */
  function paintRate() {
    const raw = rateInput.value.trim();
    const rate = Number(raw);
    if (raw === '' || !Number.isFinite(rate) || rate <= 0) {
      rateResult.hidden = true;
      rateResult.textContent = '';
      return;
    }
    const { wastedW, campusName } = inScope();
    const kw = wastedW / 1000;
    if (kw <= 0) {
      rateResult.hidden = true;
      rateResult.textContent = '';
      return;
    }
    // Twelve hours, stated. Not a guess at a year: an annualised figure is where a
    // demonstration stops being arithmetic and starts being a projection.
    const hours = 12;
    const kwh = kw * hours;
    rateResult.textContent = `${kw.toFixed(1)} kW over ${hours} hours is `
      + `${kwh.toFixed(0)} kWh, which at the rate you entered (${raw} per kWh) is `
      + `${(kwh * rate).toFixed(0)} a day${campusName ? ` at ${campusName}` : ''}, `
      + 'in your own currency.';
    rateResult.hidden = false;
  }

  /**
   * Rebuilds the scope options from whatever the store is reporting.
   *
   * A campus that stops reporting between two paints must not leave the screen showing a
   * school it can no longer compute, so a selection that has disappeared falls back to the
   * estate rather than to an empty figure.
   *
   * @returns {void}
   */
  function paintScope() {
    const options = [
      { id: WHOLE_ESTATE, label: `Whole estate — ${energy.campuses.length} campuses` },
      ...energy.campuses
        .map((c) => ({ id: c.campusId, label: c.campusName }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    ];
    const signature = options.map((o) => o.id).join('~');
    if (scopeSelect.dataset.signature !== signature) {
      scopeSelect.dataset.signature = signature;
      scopeSelect.replaceChildren();
      for (const o of options) {
        const el = document.createElement('option');
        el.value = o.id;
        el.textContent = o.label;
        scopeSelect.append(el);
      }
    }
    if (selected !== WHOLE_ESTATE && !options.some((o) => o.id === selected)) {
      selected = WHOLE_ESTATE;
    }
    scopeSelect.value = selected;
    scopeClear.disabled = selected === WHOLE_ESTATE;
  }

  /**
   * The range across campuses, or the one campus, stated in words.
   * @returns {void}
   */
  function paintSpread() {
    spread.textContent = spreadSentence(energy.campuses, inScope().campusName);
  }

  /**
   * How many of the wasted rooms were inside a booked period.
   * @returns {void}
   */
  function paintBooked() {
    booked.textContent = bookedSentence(inScope().rooms);
  }

  /**
   * Repaints everything from the store.
   * @returns {void}
   */
  function paint() {
    energy = store.energy();
    paintScope();
    const showing = inScope();
    paintSpread();
    paintBooked();

    const set = (key, text) => {
      const entry = figures.get(key);
      if (!entry) return;
      entry.value.textContent = text;
    };
    set('draw', (showing.drawW / 1000).toFixed(1));

    // The labels name what they are counting. A figure headed "Estate drawing now" while
    // one school is selected would be the misattribution §18 warns about, printed.
    const drawLabel = figures.get('draw')?.item.querySelector('.savings__figure-label');
    if (drawLabel) {
      drawLabel.textContent = showing.campusName
        ? `${showing.campusName} drawing now`
        : 'Estate drawing now';
    }

    const wasted = figures.get('wasted');
    const rooms = figures.get('rooms');
    // ZERO IS SUPPRESSED. An estate with nothing wasted says nothing rather than "0 kW",
    // which reads as a value that has not arrived.
    if (wasted) wasted.item.hidden = showing.wastedW <= 0;
    if (rooms) rooms.item.hidden = showing.rooms.length === 0;
    set('wasted', (showing.wastedW / 1000).toFixed(1));
    set('rooms', String(showing.rooms.length));

    // The trend, drawn from the window that exists and labelled in REPORTS — never in
    // minutes, because the demo clock moves and a minutes label would be wrong at any
    // other speed.
    const spark = createSparkline(
      energy.window.map((w) => w / 1000),
      `Estate draw over the last ${energy.window.length} reports, most recent on the right`,
    );
    trendHolder.replaceChildren();
    if (spark) trendHolder.append(spark);
    // TOO LITTLE TO DRAW IS STILL SAID OUT LOUD. An empty chart whose explanation was
    // folded away would read as a broken chart, so that one case stays on the panel and
    // only the full provenance sentence goes into the disclosure.
    // **THE WINDOW'S SIZE STAYS ON THE PANEL, IN REPORTS.** A chart with no stated extent
    // reads as a time series, and this build has none — that is a Rule 1 claim about what
    // exists behind the screen, not methodology about how it was counted. One line here;
    // what a delivered system would keep instead, in the control at the foot.
    const tooLittle = energy.window.length < 2;
    trendNote.hidden = false;
    trendNote.textContent = tooLittle
      ? `${energy.window.length} reports collected so far — not enough to draw a shape yet.`
      : `${energy.window.length} reports of history — the window held in memory.`;
    footnotes.update(basisNotes(`${energy.window.length} `
      + `${energy.window.length === 1 ? 'report' : 'reports'} of history, which is the `
      + 'rolling window this build holds in memory. The delivered system keeps a series '
      + 'in a time-series store; this one does not, and nothing here is drawn from a '
      + 'period it has no readings for.'));

    roomsList.replaceChildren();
    for (const room of showing.rooms.slice(0, 12)) {
      const item = document.createElement('li');
      item.className = 'savings__room';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'savings__room-button';
      const watts = document.createElement('span');
      watts.className = 'savings__room-watts mono';
      watts.textContent = `${Math.round(room.watts)} W`;
      const where = document.createElement('span');
      where.className = 'savings__room-where';
      where.textContent = `${room.campusName} — ${room.location}`;
      button.append(watts, where);
      button.addEventListener('click', () => onOpenRoom?.(room.campusId, room.roomId));
      item.append(button);
      roomsList.append(item);
    }
    const none = showing.rooms.length === 0;
    roomsEmpty.hidden = !none;
    roomsList.hidden = none;
    if (none) {
      roomsEmpty.textContent = showing.campusName
        ? `No room at ${showing.campusName} is drawing power with nobody in it right now.`
        : 'No room is drawing power with nobody in it right now.';
    }

    if (energy.utilisation) {
      const { seats, occupied, rooms: counted } = energy.utilisation;
      const pct = seats === 0 ? 0 : Math.round((occupied / seats) * 100);
      utilValue.textContent = `${occupied} of ${seats} places in use across ${counted} `
        + `counted rooms — ${pct}%`;
    } else {
      utilValue.textContent = 'No room is reporting a count right now.';
    }

    paintRate();
  }

  rateInput.addEventListener('input', paintRate);
  scopeSelect.addEventListener('change', () => {
    selected = scopeSelect.value;
    paint();
  });
  scopeClear.addEventListener('click', () => {
    selected = WHOLE_ESTATE;
    paint();
  });
  paint();

  return {
    /** Re-reads the store. @returns {void} */
    update: paint,
  };
}
