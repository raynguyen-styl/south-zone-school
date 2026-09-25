/**
 * wcag-contrast.mjs — AA in both themes, measured rather than asserted. Task 7.2.
 *
 * DoD 5 requires WCAG AA and requires severity to be legible "in bright office lighting
 * and on mobile screens". We ship two themes, so BOTH are checked — a light theme that
 * nobody audited is a light theme that fails in front of the buyer at the exact moment
 * somebody reaches for it because the projector washed out the dark one.
 *
 * Parses `src/theme/tokens.css` directly rather than taking a copy of the palette. A
 * checker with its own copy of the colours is a checker that passes after someone edits
 * the real ones.
 *
 * AA thresholds: 4.5:1 for body text, 3:1 for large text and non-text indicators.
 */

import { readFileSync } from 'node:fs';
import process from 'node:process';

const TOKENS = new URL('../src/theme/tokens.css', import.meta.url);
const css = readFileSync(TOKENS, 'utf8');

const AA_TEXT = 4.5;
const AA_NON_TEXT = 3.0;

/* ----------------------------------------------------------------- parsing */

/**
 * Extracts the custom properties declared inside a block, given the text that opens it.
 * @param {string} openerPattern a regex source matching the selector
 * @returns {Record<string, string>} property -> value
 */
function blockVars(openerPattern) {
  const re = new RegExp(`${openerPattern}\\s*\\{`, 'm');
  const m = re.exec(css);
  if (!m) throw new Error(`no block matching ${openerPattern} in tokens.css`);
  // Walk braces from the opener so a nested block cannot truncate the capture.
  let depth = 0;
  let i = m.index + m[0].length - 1;
  const start = i + 1;
  for (; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  const body = css.slice(start, i);
  const vars = {};
  for (const line of body.split(/\r?\n/)) {
    const d = /^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/i.exec(line);
    if (d) vars[d[1]] = d[2].trim();
  }
  return vars;
}

const dark = blockVars('^:root(?!\\[)(?!:not)');
const light = { ...dark, ...blockVars('^:root\\[data-theme="light"\\]') };

/* -------------------------------------------------------------- arithmetic */

/** @param {string} hex a #rrggbb literal @returns {number[]} sRGB 0..255 */
function rgb(hex) {
  const h = hex.trim().replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`not a hex colour: "${hex}"`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** Relative luminance, per WCAG 2.x. */
function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between two hex colours. */
function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/* ---------------------------------------------------------------- pairings */

/**
 * Every foreground/background pairing the interface can actually produce.
 *
 * `--text-tertiary` is checked against every surface rather than only the page. It was
 * drafted darker, would have failed on the raised surfaces, and was lightened until it
 * cleared AA everywhere — which is a better answer than documenting a restriction and
 * hoping the next person reads it.
 */
const TEXT_PAIRS = [
  ['--text-primary', '--surface-page'],
  ['--text-primary', '--surface-card'],
  ['--text-primary', '--surface-raised'],
  ['--text-secondary', '--surface-page'],
  ['--text-secondary', '--surface-card'],
  ['--text-secondary', '--surface-raised'],
  ['--text-tertiary', '--surface-page'],
  ['--text-tertiary', '--surface-card'],
  ['--text-tertiary', '--surface-raised'],
  ['--status-ok', '--surface-page'],
  ['--status-ok', '--surface-card'],
  ['--status-ok', '--status-ok-bg'],
  ['--status-warn', '--surface-page'],
  ['--status-warn', '--surface-card'],
  ['--status-warn', '--status-warn-bg'],
  ['--status-alarm', '--surface-page'],
  ['--status-alarm', '--surface-card'],
  ['--status-alarm', '--status-alarm-bg'],
  ['--status-stale', '--surface-page'],
  ['--status-stale', '--surface-card'],
  ['--status-stale', '--status-stale-bg'],
  ['--status-idle', '--surface-page'],
  ['--status-idle', '--surface-card'],
  ['--accent', '--surface-page'],
  ['--accent', '--surface-card'],
  ['--accent', '--accent-bg'],
  ['--accent-contrast', '--accent'],
  ['--sim-fg', '--surface-page'],
  ['--sim-fg', '--surface-card'],
  ['--sim-fg', '--sim-bg'],
  ['--text-inverse', '--status-ok'],
  ['--text-inverse', '--status-warn'],
];

/**
 * Non-text indicators: 3:1 is the AA requirement.
 *
 * WCAG 1.4.11 governs anything needed to IDENTIFY a component or its state — a focus
 * ring, the outline of an input, a selected chip. It does NOT govern dividers between
 * regions that are already distinguishable by their surface.
 *
 * So `--border-subtle` and `--border-strong` are deliberately absent: they are card
 * outlines and rules, and holding them to 3:1 would make every edge on the page shout
 * without making anything more identifiable. `--border-interactive` is here instead,
 * and it is the token any control whose border IS its affordance must use.
 *
 * This is a reading of the standard rather than an exemption from it. If a future
 * change gives a border a job — a selected state, an input outline — that border uses
 * `--border-interactive` and this list already covers it.
 */
const NON_TEXT_PAIRS = [
  ['--focus-ring', '--surface-page'],
  ['--focus-ring', '--surface-card'],
  ['--focus-ring', '--surface-raised'],
  ['--border-interactive', '--surface-page'],
  ['--border-interactive', '--surface-card'],
  ['--border-interactive', '--surface-raised'],

  // The portfolio's map markers. A campus marker is a NON-TEXT INDICATOR drawn on the
  // sunken surface, and it is the only place in the product where a status is carried by
  // a shape on a field rather than by a word on a chip. If one of these falls below the
  // non-text floor, the pin for a school in trouble is a pin nobody sees on a projector.
  ['--status-alarm', '--surface-sunken'],
  ['--status-warn', '--surface-sunken'],
  ['--status-stale', '--surface-sunken'],
  ['--status-idle', '--surface-sunken'],
  ['--border-interactive', '--surface-sunken'],
  ['--accent', '--surface-sunken'],
];

/**
 * The work order card, added with the alarm and work order lifecycles.
 *
 * A JOB'S STATUS IS TEXT, and it sits on the sunken surface inside a card rather than on
 * the card surface everything else uses. It is also the one place a status word is
 * coloured by its own lifecycle rather than by a severity, so none of the pairings above
 * covers it.
 */
const JOB_TEXT_PAIRS = [
  ['--text-primary', '--surface-sunken'],
  ['--text-secondary', '--surface-sunken'],
  ['--text-tertiary', '--surface-sunken'],
  // The lifecycle words: OPEN, IN PROGRESS, CLOSED.
  ['--status-ok', '--surface-sunken'],
  ['--status-warn', '--surface-sunken'],
  ['--accent', '--surface-sunken'],
  // The buttons that move it. `btn--primary` is the only filled control in the product.
  ['--text-primary', '--surface-raised'],
  ['--accent-contrast', '--accent'],
];

/**
 * The morning dispatch board.
 *
 * Two surfaces arrive with it that nothing above covers. A stop sits on the sunken
 * surface and states its severity AS A WORD there, which is the first time a severity
 * word appears anywhere other than on a card. And the selected trade is drawn on the
 * accent wash — the only tinted control background in the product — with a count and an
 * overdue warning inside it.
 *
 * **THIS IS THE SCREEN THE PITCH ENDS ON AND THE ONE MOST LIKELY TO BE PROJECTED.** An
 * overdue count that disappears into the accent wash is the failure DoD 5 is named for,
 * on the slide where it would cost the most.
 */
const DISPATCH_TEXT_PAIRS = [
  // A stop's severity, stated as a word on the sunken surface.
  ['--status-alarm', '--surface-sunken'],
  // The selected trade, on the accent wash.
  ['--text-primary', '--accent-bg'],
  ['--text-secondary', '--accent-bg'],
  ['--text-tertiary', '--accent-bg'],
  ['--status-alarm', '--accent-bg'],
  // An unselected trade under the pointer.
  ['--text-primary', '--surface-hover'],
  ['--text-secondary', '--surface-hover'],
  ['--text-tertiary', '--surface-hover'],
  ['--status-alarm', '--surface-hover'],
];

/**
 * The onboarding panel, which is the one screen a buyer may be looking at while typing.
 *
 * **ITS REFUSAL MESSAGE IS THE PAIRING THAT MATTERS.** A campus is refused on stage, the
 * reason is a sentence under the field, and if that sentence is unreadable on a projector
 * the presenter is left explaining a form instead of a platform. The field label and the
 * notes sit on a raised surface rather than the card, which is a pairing nothing else on
 * the product uses for small text.
 */
const ONBOARD_TEXT_PAIRS = [
  // The refusal, and the input's own text, on the raised panel and its sunken field.
  ['--status-alarm', '--surface-raised'],
  ['--text-primary', '--surface-sunken'],
  ['--text-secondary', '--surface-sunken'],
];

/**
 * The two screens that carry a severity word or a measurement on a card.
 *
 * **THE ROUND IS READ STANDING UP.** A cleaning supervisor reads this on a phone or a
 * wall screen in a plant room, not at a desk — the level beside each stop is the whole
 * point of the line, and a stale row is distinguished by a word rather than a hue, so
 * that word has to clear AA on the card it sits on.
 *
 * The wasted-energy figure and the per-room watts are the only places the warning hue
 * carries a number rather than a state, which is a pairing worth measuring rather than
 * assuming from the alert band.
 */
const ROUND_TEXT_PAIRS = [
  // The severity word on a housekeeping row, all three values it takes.
  ['--status-alarm', '--surface-card'],
  ['--status-warn', '--surface-card'],
  ['--status-stale', '--surface-card'],
  // The level, the address and the "on the round" marker on the same row.
  ['--text-primary', '--surface-card'],
  ['--text-secondary', '--surface-card'],
  ['--text-tertiary', '--surface-card'],
  // The row under the cursor, where the card lightens and the text must hold.
  ['--text-primary', '--surface-hover'],
  ['--status-warn', '--surface-hover'],
  // The buyer's own rate, typed into a sunken field on a card.
  ['--text-primary', '--surface-sunken'],
  ['--text-secondary', '--surface-sunken'],
  // THE SPREAD SENTENCE AND THE SCOPE CONTROL, Build Brief §18's closing habit. The
  // sentence is body weight rather than a footnote because it is the line that stops one
  // school's figure being read as the zone's, and the school name in the select is the
  // only place a campus is named on this screen before the arithmetic quotes it.
  ['--text-primary', '--surface-page'],
  ['--text-tertiary', '--surface-page'],
  // The booked-against-occupied sentence, under the spread. It changes who the reader
  // should talk to rather than how urgent the figure is, so it carries no status hue and
  // has to hold at body weight on the page itself.
  ['--text-secondary', '--surface-page'],
];

/**
 * The booked-against-occupied row on the campus twin, Build Brief §5, §8, §9, §13 and §14.
 *
 * **NO STATUS HUE IS MEASURED HERE, BECAUSE NONE IS USED.** A room booked and empty is a
 * timetabling observation and not a fault; colouring it would teach a reader to discount
 * the colour that does mean something. The state and its explanation are therefore plain
 * text on the room panel's card, which is the pairing that has to clear AA.
 */
const BOOKING_TEXT_PAIRS = [
  ['--text-primary', '--surface-card'],
  ['--text-secondary', '--surface-card'],
];

/**
 * The replay control, which is the one element on the twin whose job is to be read from
 * the back of the room while somebody is talking over it.
 *
 * **THE CONTROL CHANGES COLOUR WHEN IT IS SCRUBBED, AND THE WORD IT CARRIES CHANGES WITH
 * IT.** `REPLAY` is drawn in the warning hue on the warning-tinted panel, which is the
 * one pairing in this application where a hue sits on its own tint and still has to carry
 * a WORD rather than a state. If that combination fails, DoD 5 fails on the screen a
 * buyer is most likely to photograph.
 *
 * The extent sentence underneath it — the one naming ClickHouse — is the disclosure that
 * keeps the control honest, so it is measured on both the resting panel and the scrubbed
 * one rather than assumed from the resting case.
 */
const REPLAY_TEXT_PAIRS = [
  // Resting: the label, the position and the note on the sunken panel.
  ['--text-tertiary', '--surface-sunken'],
  ['--text-secondary', '--surface-sunken'],
  // Scrubbed: the panel takes the warning tint and every word on it moves with it.
  ['--status-warn', '--status-warn-bg'],
  ['--text-tertiary', '--status-warn-bg'],
  ['--text-secondary', '--status-warn-bg'],
  ['--text-primary', '--status-warn-bg'],
  // "SHOWING NOW — not the report being replayed", which is in the HEADER now, beside
  // the counts it qualifies, rather than on a strip with a surface of its own.
  ['--status-warn', '--surface-raised'],
  // The room panel's caveat, under the condition list on a card.
  ['--text-secondary', '--surface-card'],
];

/**
 * The map's caption slot, which states what is under the pointer.
 *
 * **IT CARRIES A SEVERITY WORD, SO IT IS A DoD 5 SURFACE AND NOT DECORATION.** The
 * sentence is the same string served to a screen reader as the marker's accessible name —
 * campus, cluster, severity word, counts — which means the sighted reader's copy of it has
 * to be legible to the same standard, on a projector, from the back of the room.
 *
 * Both states are measured rather than only the loud one: the slot holds its height when
 * it is silent, and a quiet slot still sits on the same surface.
 */
const MAP_CAPTION_TEXT_PAIRS = [
  // Saying something: the reading colour on the map's own card surface.
  ['--text-primary', '--surface-card'],
  // Silent, and the existing provenance note beneath it.
  ['--text-tertiary', '--surface-card'],
  // The dispatch rail mounts its map on the sunken panel instead.
  ['--text-primary', '--surface-sunken'],
  ['--text-tertiary', '--surface-sunken'],
  // A highlighted stop in the route panel, which the caption is the map-side twin of.
  ['--text-primary', '--surface-hover'],
  ['--text-secondary', '--surface-hover'],
];

/**
 * The basis disclosure, which is the app's only collapsed text.
 *
 * **A CONTROL NOBODY CAN READ IS A CONTROL NOBODY OPENS**, and the whole bargain of this
 * change is that five folded sentences stay reachable. So the collapsed trigger is audited
 * on every surface a rail mounts it on, and so is the note text inside the expanded panel —
 * which sits on the sunken surface and is therefore a different pairing from the trigger
 * above it.
 */
const FOOTNOTE_TEXT_PAIRS = [
  // The trigger at rest, on the card and on the sunken panel.
  ['--text-tertiary', '--surface-card'],
  ['--text-tertiary', '--surface-sunken'],
  // The trigger under the pointer, which lifts both the surface and the ink.
  ['--text-secondary', '--surface-hover'],
  // The notes themselves, inside the expanded panel.
  ['--text-secondary', '--surface-sunken'],
  // The room panel mounts one per condition row, on the raised surface.
  ['--text-tertiary', '--surface-raised'],
  ['--text-secondary', '--surface-raised'],
];

/**
 * The conditions drawer, which is where the band's overflow went.
 *
 * **A SEVERITY WORD ON A HOVERED ROW IS STILL A SEVERITY WORD.** The drawer is a list of
 * rows and every row highlights under the pointer, so each of the four severity hues has
 * to clear AA on the hover surface as well as on the card it rests on — and the hover
 * surface is the one no previous screen put a severity word on. `--status-warn` in the
 * light theme is the tight one; it is audited here rather than assumed.
 */
const DRAWER_TEXT_PAIRS = [
  ['--text-primary', '--surface-hover'],
  ['--status-alarm', '--surface-hover'],
  ['--status-warn', '--surface-hover'],
  ['--status-ok', '--surface-hover'],
  ['--status-stale', '--surface-hover'],
  // The head sits on the raised surface and states the counts in the tertiary ink.
  ['--text-tertiary', '--surface-raised'],
];

/**
 * The energy overlay's bands, on the floor plan.
 *
 * **AN OVERLAY EXEMPT FROM THIS AUDIT WOULD LET THE DEFECT BACK IN THROUGH A MODE
 * SWITCH, AND THE AUDIT WOULD STILL READ AS PASSING.** The accessibility evidence this
 * prototype carries is its strongest claim in the room; it has to cover every colour
 * the plan can draw, not only the encoding it opens in.
 *
 * Each band's word is drawn in the band's own ink on the band's own fill — that is the
 * pairing a reader actually has to resolve. The bands also appear against the plan's
 * sunken surface at the edges of a room, and the coverage sentence beneath the plan sits
 * on the same surface.
 *
 * The scale is cool where the severity scale is warm, which is a legibility decision as
 * well as a semantic one: a circuit at 90 per cent of rating is a headroom question, not
 * an alarm, and it must not be read as one.
 */
const ENERGY_TEXT_PAIRS = [
  // The band word on the band fill — the pairing on the plan itself.
  ['--energy-low', '--energy-low-bg'],
  ['--energy-typical', '--energy-typical-bg'],
  ['--energy-high', '--energy-high-bg'],
  // And against the surfaces the plan is mounted on, where a room meets the field.
  ['--energy-low', '--surface-sunken'],
  ['--energy-typical', '--surface-sunken'],
  ['--energy-high', '--surface-sunken'],
  // The coverage sentence and the provenance under the plan.
  ['--text-primary', '--surface-sunken'],
  ['--text-secondary', '--surface-sunken'],
];

/**
 * The washroom cluster, which is a whole surface of severity words at small sizes.
 *
 * Every cubicle and every dispenser states its condition as a word, so every one of
 * those words is a DoD 5 surface. The cluster sits on the sunken panel and its rooms on
 * cards, so both grounds are measured.
 */
const WASHROOM_TEXT_PAIRS = [
  ['--status-ok', '--surface-card'],
  ['--status-warn', '--surface-card'],
  ['--status-alarm', '--surface-card'],
  ['--status-stale', '--surface-card'],
  // The cubicle cells are drawn on the sunken fill inside those cards.
  ['--status-ok', '--surface-sunken'],
  ['--status-warn', '--surface-sunken'],
  ['--status-alarm', '--surface-sunken'],
  ['--status-stale', '--surface-sunken'],
  // The provenance sentence and the block scope line.
  ['--text-secondary', '--surface-sunken'],
  ['--text-primary', '--surface-card'],
];

/**
 * The delivery hop table, where a BUDGET must never be mistaken for a MEASUREMENT.
 *
 * The distinction is carried by a word, and the word has to be legible — including the
 * measured row, which sits on a card inside the raised panel rather than on the panel.
 */
const DELIVERY_TEXT_PAIRS = [
  ['--text-primary', '--surface-raised'],
  ['--text-secondary', '--surface-raised'],
  ['--text-tertiary', '--surface-raised'],
  // The measured row's own ground, and the accent that marks it.
  ['--text-primary', '--surface-card'],
  ['--accent', '--surface-card'],
  ['--text-tertiary', '--surface-card'],
];

/**
 * The plans' markers, cards and the band's lists.
 *
 * **NOTHING ON A PLAN IS STANDING TEXT NOW; THE FIGURES ARE IN BADGES.** A critical badge's
 * figure is the inverse ink on the alarm hue; a warning badge's is the warn hue on its wash;
 * a not-reporting badge's is the stale hue on its wash. The card that names a thing on hover
 * sits on the raised surface, and carries the status word in its own hue — Normal in the ok
 * hue, No report yet in the idle hue. The band's lists sit on the same raised surface.
 */
const PLAN_TEXT_PAIRS = [
  // The three badge figures, on the badge itself.
  ['--text-inverse', '--status-alarm'],
  ['--status-warn', '--status-warn-bg'],
  ['--status-stale', '--status-stale-bg'],
  // The hover card: name, meta, reading line, and the status word when nothing is open.
  ['--text-primary', '--surface-raised'],
  ['--text-secondary', '--surface-raised'],
  ['--text-tertiary', '--surface-raised'],
  ['--status-ok', '--surface-raised'],
  ['--status-idle', '--surface-raised'],
  ['--status-alarm', '--surface-raised'],
  ['--status-warn', '--surface-raised'],
  ['--status-stale', '--surface-raised'],
  // The band's list: what, where, and the way to Operations.
  ['--accent', '--surface-raised'],
  // A device's removal waiting for confirmation: the question on the alarm tint, and the
  // editor's fields and hints on the raised card.
  ['--text-primary', '--status-alarm-bg'],
  ['--text-secondary', '--surface-raised'],
  // The board's inert notice: the warning hue on its own tint.
  ['--status-warn', '--status-warn-bg'],
];

/**
 * A badge and a ring are non-text indicators: each must stand apart from the surface it is
 * drawn on — the island's estate tint and land, and the slab a block or a room is drawn in.
 */
NON_TEXT_PAIRS.push(
  ['--status-alarm', '--map-estate'],
  ['--status-warn', '--map-estate'],
  ['--status-stale', '--map-estate'],
  ['--status-ok', '--map-estate'],
  ['--status-alarm', '--scene-slab'],
  ['--status-warn', '--scene-slab'],
  ['--status-stale', '--scene-slab'],
);

TEXT_PAIRS.push(
  ...PLAN_TEXT_PAIRS,
  ...ENERGY_TEXT_PAIRS,
  ...WASHROOM_TEXT_PAIRS,
  ...DELIVERY_TEXT_PAIRS,
  ...DRAWER_TEXT_PAIRS,
  ...JOB_TEXT_PAIRS,
  ...DISPATCH_TEXT_PAIRS,
  ...ONBOARD_TEXT_PAIRS,
  ...ROUND_TEXT_PAIRS,
  ...REPLAY_TEXT_PAIRS,
  ...BOOKING_TEXT_PAIRS,
  ...MAP_CAPTION_TEXT_PAIRS,
  ...FOOTNOTE_TEXT_PAIRS,
);

/**
 * The stop badges drawn on the map, which are non-text indicators carrying a number.
 *
 * The disc is stroked with the map's own surface so it stays legible where it overlaps a
 * marker, and the route line is the only dashed path on the field.
 */
NON_TEXT_PAIRS.push(
  ['--accent', '--surface-sunken'],
  ['--accent-contrast', '--accent'],
  // The replay outline around the floor plan, and the border of the scrubbed control.
  // Both exist so a screenshot taken mid-scrub cannot be mistaken for one of the estate
  // now, which only works if the boundary is actually visible.
  ['--status-warn', '--surface-card'],
  ['--status-warn', '--status-warn-bg'],
);

/*
 * THE HOVER AND PRESSED STATES, WHICH ARE STATES AND THEREFORE 1.4.11's BUSINESS.
 *
 * WCAG 1.4.11 governs anything that identifies a component OR ITS STATE, and a hover
 * edge is exactly that: on the controls below it is the only thing that changes, so if
 * it is invisible the control has no hover state at all. These were being drawn before
 * this pass in one or two places and audited in none of them.
 *
 * The alert chip's hover halo is the interesting one. It is drawn in the chip's own
 * severity hue, against the BAND's surface rather than a card's, because that is where a
 * ring around a chip actually lands — and the band is the darkest tinted surface in the
 * dark theme and the lightest in the light one.
 */
NON_TEXT_PAIRS.push(
  // A hovered button's edge, over its resting fill and over the fill hover gives it.
  ['--accent', '--surface-raised'],
  ['--accent', '--surface-hover'],
  ['--border-interactive', '--surface-hover'],
  // THE CONDITIONS CONTROL'S EDGE, resting and hovered, on the header it sits in. It
  // replaces the chips' severity halos: the chips are gone with the strip, and the
  // control's own edge is one colour rather than four, because the severities inside it
  // are words on a fixed surface now instead of tinted pills.
  ['--border-interactive', '--surface-raised'],
);

// THE QUIET STATE'S SENTENCE, which sits directly on the header rather than inside the
// control — there is no control when there is nothing to open. `--status-ok` had never
// been audited against `--surface-raised` because nothing had put it there before.
TEXT_PAIRS.push(['--status-ok', '--surface-raised']);

// The map's zoom buttons tint to the accent well while held. The glyph on them is text.
TEXT_PAIRS.push(['--text-primary', '--accent-bg']);

// THE ESTATE MAP. A monogram is text on the crest plate; a planning area's name is text
// on the raised estate face; the enabled campus's name sits on a label plate that is the
// raised surface. The ring that says a crest opens is a non-text indicator on the plate,
// and the stem is a non-text mark on both kinds of land.
TEXT_PAIRS.push(
  ['--crest-ink', '--crest-plate'],
  ['--map-label', '--map-estate'],
  ['--map-label', '--map-land'],
);
// The ring's job is against the plate it encloses; the plate itself is the mark against
// the land, at a contrast no ring could add to.
NON_TEXT_PAIRS.push(
  ['--crest-ring-open', '--crest-plate'],
  ['--pin-stem', '--map-estate'],
  ['--pin-stem', '--map-land'],
);

/**
 * The trade palette: five colours drawn as filled swatches, with a word beside each.
 *
 * **A TRADE SWATCH IS A FILLED MARK, SO ITS INK IS WHAT HAS TO BE LEGIBLE ON IT** — the
 * monogram disc is initials on that fill, which is text on a coloured ground rather than
 * coloured text on a ground. The swatch itself is a non-text indicator against the surface
 * it sits on, and it is how a reader follows one trade across four screens without reading.
 */
const TRADES = ['electrical', 'plumbing', 'cleaning', 'mechanical', 'general'];

for (const trade of TRADES) {
  TEXT_PAIRS.push(['--trade-ink', `--trade-${trade}`]);
  NON_TEXT_PAIRS.push([`--trade-${trade}`, '--surface-card']);
  NON_TEXT_PAIRS.push([`--trade-${trade}`, '--surface-sunken']);
}

// The avoidable mark on a chart is a filled bar, which is a non-text indicator, and the
// sentence beside it is text on the page.
NON_TEXT_PAIRS.push(['--avoidable', '--surface-card']);
TEXT_PAIRS.push(['--avoidable', '--surface-page']);
TEXT_PAIRS.push(['--avoidable', '--surface-card']);

/* ------------------------------------------------------------------- check */

const failures = [];
const measured = [];
let checked = 0;

for (const [themeName, vars] of [['dark', dark], ['light', light]]) {
  for (const [pairs, floor, kind] of [
    [TEXT_PAIRS, AA_TEXT, 'text'],
    [NON_TEXT_PAIRS, AA_NON_TEXT, 'non-text'],
  ]) {
    for (const [fg, bg] of pairs) {
      const fgv = vars[fg];
      const bgv = vars[bg];
      if (!fgv || !bgv) {
        failures.push(`  ${themeName}: ${fg} or ${bg} is not declared`);
        continue;
      }
      checked += 1;
      const r = ratio(fgv, bgv);
      measured.push(`  ${themeName.padEnd(5)} ${fg.padEnd(20)} on ${bg.padEnd(20)} ${r.toFixed(2)}`);
      if (r < floor) {
        failures.push(
          `  ${themeName}: ${fg} (${fgv}) on ${bg} (${bgv})\n`
          + `      ${r.toFixed(2)}:1 — below the ${floor}:1 AA floor for ${kind}`,
        );
      }
    }
  }
}

/* ------------------------------------ the two palettes must stay apart */

/*
 * **A TRADE COLOUR THAT READS AS A SEVERITY IS WORSE THAN NO TRADE COLOUR.**
 *
 * A plumbing job tinted amber beside a WARNING badge says "urgent" to every reader who is
 * scanning rather than reading, and then this palette has silently become a second severity
 * vocabulary meaning something nobody chose. Contrast alone cannot catch that: two colours
 * can both clear AA against the same background and still be the same colour to a reader at
 * four metres.
 *
 * So the separation is measured in CIELAB, where distance is roughly how different two
 * colours look, rather than in the sRGB values that produced them. The floor of 15 is about
 * three times the threshold at which a difference is noticeable at all, which is the margin
 * a washed-out projector eats.
 */
const SEVERITIES = [
  '--status-ok', '--status-warn', '--status-alarm', '--status-stale', '--status-idle',
];
const SEPARATION_FLOOR = 15;

/**
 * CIELAB coordinates of an sRGB colour, D65.
 * @param {string} hex the colour
 * @returns {number[]} L*, a*, b*
 */
function lab(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const fx = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const fy = f(y);
  const fz = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** How far apart two colours look. CIE76, which is plenty at this floor. */
function separation(a, b) {
  const A = lab(a);
  const B = lab(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

let separations = 0;
for (const [themeName, vars] of [['dark', dark], ['light', light]]) {
  for (const trade of TRADES) {
    const t = vars[`--trade-${trade}`];
    for (const sev of SEVERITIES) {
      separations += 1;
      const d = separation(t, vars[sev]);
      if (d < SEPARATION_FLOOR) {
        failures.push(
          `  ${themeName}: --trade-${trade} (${t}) and ${sev} (${vars[sev]})\n`
          + `      ${d.toFixed(1)} apart in CIELAB — under the ${SEPARATION_FLOOR} floor. A `
          + 'trade that reads as a severity is a second severity vocabulary nobody chose.',
        );
      }
    }
  }
  // And the trades must be distinguishable from EACH OTHER, or following one across four
  // screens is following a guess.
  for (let i = 0; i < TRADES.length; i += 1) {
    for (let j = i + 1; j < TRADES.length; j += 1) {
      separations += 1;
      const d = separation(vars[`--trade-${TRADES[i]}`], vars[`--trade-${TRADES[j]}`]);
      if (d < SEPARATION_FLOOR) {
        failures.push(
          `  ${themeName}: --trade-${TRADES[i]} and --trade-${TRADES[j]} are `
          + `${d.toFixed(1)} apart in CIELAB — under the ${SEPARATION_FLOOR} floor.`,
        );
      }
    }
  }
}

if (process.argv.includes('--report')) console.log(measured.join('\n'));

if (failures.length > 0) {
  console.error('\nWCAG AA contrast FAILED\n');
  console.error(failures.join('\n\n'));
  console.error(`\n${failures.length} failing pairing(s) of ${checked} checked.\n`);
  process.exit(1);
}

const lowest = measured
  .map((l) => Number.parseFloat(l.slice(l.lastIndexOf(' ') + 1)))
  .reduce((a, b) => Math.min(a, b), Infinity);

console.log(
  `wcag-contrast OK — ${checked} pairings across both themes, all at or above AA. `
  + `Lowest ${lowest.toFixed(2)}:1. ${separations} colour separations checked; no trade `
  + 'reads as a severity.',
);
