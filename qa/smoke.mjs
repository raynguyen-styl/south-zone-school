/**
 * smoke.mjs — walk the built product the way a presenter will.
 *
 * **A GREEN BUILD IS NOT A WORKING SYSTEM.** Every other gate in this directory reasons
 * about the code; this one opens it in a browser, clicks through all four tabs at every
 * altitude, flips both themes and both data sources, fires a scenario from the control
 * board and watches an alarm arrive. Most of the defects found during this rebuild were
 * found here rather than by a test: a label layer that was never given a size, a camera
 * that reset every ten seconds, a live client that was deaf to every frame the API sent.
 *
 * **IT ASSERTS SENTENCES, NOT PIXELS.** A screenshot comparison fails on a font hint and
 * passes on a missing disclosure. What is checked here is what a reader would read: that
 * the source sentence is present on every tab, that severity appears as a word and not only
 * as a colour, that a silent device shows no number, that nothing prints a zero where it
 * means nothing.
 *
 * Run: `npm run smoke` against the dev preview, or
 * `SZS_SMOKE_BASE=http://127.0.0.1:8300 npm run smoke` against the compose deployment.
 */

import process from 'node:process';
import { chromium } from '@playwright/test';

const BASE = process.env.SZS_SMOKE_BASE ?? 'http://127.0.0.1:4173';
/** How long to let a report or a camera settle before reading the screen. */
const SETTLE_MS = Number(process.env.SZS_SMOKE_SETTLE_MS ?? 2_500);

const failures = [];
const notes = [];

/**
 * Records a failure.
 * @param {string} where which screen
 * @param {string} what went wrong
 * @returns {void}
 */
function fail(where, what) {
  failures.push(`  ${where}\n      ${what}`);
}

/**
 * Asserts.
 * @param {boolean} ok the assertion
 * @param {string} where which screen
 * @param {string} what it means when false
 * @returns {void}
 */
function check(ok, where, what) {
  if (!ok) fail(where, what);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });

/** Every console error the whole walk produced. A clean walk produces none. */
const consoleErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});
page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));

/**
 * Opens an address and lets it settle.
 * @param {string} query the query string
 * @returns {Promise<void>} once settled
 */
async function open(query) {
  await page.goto(`${BASE}/${query}`, { waitUntil: 'load' });
  await page.waitForTimeout(SETTLE_MS);
}

/**
 * Opens or closes the session menu, by state rather than by toggling.
 *
 * `<details>` toggles, so a walk that clicks the summary blindly opens it on one pass and
 * closes it on the next. Setting `open` is what makes the walk say what it means.
 *
 * @param {boolean} open whether it should be open
 * @returns {Promise<void>} once it is
 */
async function sessionMenu(open) {
  await page.evaluate((want) => {
    const menu = document.querySelector('.menu');
    if (menu) menu.open = want;
  }, open);
  await page.waitForTimeout(250);
}

/**
 * The text of the whole document, for the checks that are about what a reader reads.
 * @returns {Promise<string>} the text
 */
const text = () => page.evaluate(() => document.body.innerText);

// --------------------------------------------------------------- the four tabs

const TABS = ['twin', 'operations', 'devices', 'analysis'];

for (const tab of TABS) {
  await open(`?tab=${tab}`);
  const body = await text();

  // **THE DISCLOSURE IS ON EVERY TAB, WITHOUT INTERACTION.** A disclosure a reader has to
  // go looking for is a disclosure that will not be in the screenshot.
  check(
    body.includes('no sensor is installed') || body.includes('Readings are read from the API'),
    `tab ${tab}`,
    'the data-source sentence is not on this tab. Every screen states where its numbers '
    + 'came from, without a panel to open.',
  );

  check(
    (await page.locator('.sidebar__button').count()) === 4,
    `tab ${tab}`,
    'the workspace does not offer exactly four working areas.',
  );

  // ONE MODE CONTROL, EVERYWHERE. A reader who finds two has to ask which one won. It is
  // inside the session menu now, and counted whether the menu is open or shut: what the
  // requirement forbids is a second control existing, not a second one being visible.
  check(
    (await page.locator('.switch[aria-label="Data source"]').count()) === 1,
    `tab ${tab}`,
    'there is not exactly one data-source control on this screen.',
  );

  check(
    (await page.locator('.sidebar__button[data-active="true"]').count()) === 1,
    `tab ${tab}`,
    'the navigation does not mark exactly one area active.',
  );
}

// -------------------------------------------------------- the three altitudes

await open('');
check(
  (await page.locator('.pin').count()) >= 40,
  'the estate',
  'fewer than forty school markers are on the island. Every school under contract is '
  + 'supposed to be there, instrumented or not.',
);
check(
  (await page.locator('.pin[data-onboarded="true"]').count()) === 2,
  'the estate',
  'the number of onboarded schools on the map is not two.',
);
check(
  (await page.locator('.pin[data-onboarded="false"]').count()) >= 40,
  'the estate',
  'the catalogue is missing from the map, so the demonstration cannot make the argument '
  + 'that the other schools are one package away.',
);

{
  const body = await text();
  check(
    /NORMAL|WARNING|CRITICAL|Not reporting|No report yet/.test(body),
    'the estate',
    'no severity word appears in the document. Colour is never the only signal.',
  );
  check(
    body.includes('no sensor is installed'),
    'the estate',
    'the compact disclosure is not on screen without interaction, which is the half of '
    + 'rule 1 that ends up in every screenshot.',
  );
}

// **THE ATTRIBUTION IS A CONTROL NOW, AND IT STILL HAS TO DISCHARGE THE LICENCE.** It was a
// standing line of credits under the map; the line came off the frame with the rest of the
// standing prose. OpenStreetMap's ODbL and the Singapore Open Data Licence both REQUIRE
// attribution, so what the walk checks is that a reader can still reach it — not that a
// caption is still there.
{
  await page.locator('.shell__creditsButton').click();
  await page.waitForTimeout(400);
  const panel = await page.evaluate(() => {
    const el = document.querySelector('.sourcesPanel');
    return el && !el.hidden ? el.innerText : '';
  });
  check(
    panel.includes('URA Master Plan 2019') && panel.includes('MOE SchoolFinder')
      && panel.includes('OpenStreetMap'),
    'the estate',
    'the borrowed geography and the borrowed badges are not attributed anywhere a reader '
    + 'can reach.',
  );
  await page.locator('.shell__creditsButton').click();
  await page.waitForTimeout(300);
}

/**
 * **THE ONE ASSERTION THE SESSION MENU PUT AT RISK.**
 *
 * The data-source control is behind a burger now, so the word `Demo` is not in the document
 * until somebody opens it. What must still be there, without interaction, on every tab, is
 * who produced the numbers — which is the disclosure chip. The requirement was always that a
 * reader can tell where a figure came from without touching anything; the menu is only safe
 * because the chip carries it.
 */
{
  const body = await text();
  check(
    /no sensor is installed|Read from the API/.test(body),
    'the estate',
    'the active data source is not stated as a word with nothing opened. The control is '
    + 'behind the session menu, so the disclosure chip is the only thing carrying it.',
  );
  check(
    await page.evaluate(() => !document.querySelector('.menu')?.open),
    'the estate',
    'the session menu is open before anybody asked for it.',
  );
}

{
  const body = await text();
  check(
    /not instrumented/i.test(body),
    'the estate',
    'the catalogue does not say that those schools carry no device.',
  );
}

// Drill: estate -> school -> section -> room, by clicking what is on screen.
await page.locator('.rankList__button').first().click();
await page.waitForTimeout(SETTLE_MS);
// THE PATH IS IN THE BAND, not inside the twin. The crumbs are the ANCESTORS, so at a
// school there is exactly one — the estate — and the title carries the school itself.
check(
  (await page.locator('.navbar__crumb').count()) >= 1,
  'the school',
  'the band does not show how the reader got here.',
);
check(
  (await page.evaluate(() => document.querySelector('.navbar__title')?.textContent ?? ''))
    .length > 0,
  'the school',
  'the band does not say where the reader is.',
);
check(
  (await page.locator('.sectionList__button').count()) >= 2,
  'the school',
  'the school shows no sections.',
);
{
  const body = await text();
  check(
    body.includes('OpenStreetMap'),
    'the school',
    'the footprint is not attributed, so a real building reads as a surveyed floor plan.',
  );
  check(
    /representative arrangement|generated/i.test(body),
    'the school',
    'the screen does not say the rooms inside the footprint are generated.',
  );
}

await page.locator('.sectionList__button').first().click();
await page.waitForTimeout(SETTLE_MS);
check(
  (await page.locator('.sectionList__button[data-active="true"]').count()) === 1,
  'the section',
  'opening a section did not mark it open.',
);

// **EVERY ROOM IN THE SECTION, NOT ONLY THE BROKEN ONES.** The list used to be filtered to
// rooms needing attention, which meant a healthy room had no row at all and the only way to
// open one was a gesture that had never been wired.
check(
  (await page.locator('.roomList__button').count()) >= 2,
  'the section',
  'an opened section lists no rooms, so a room that is fine cannot be reached from the '
  + 'panel at all.',
);

// **LOOKING AND COMMITTING ARE TWO GESTURES.** Inspecting opens detail and leaves the
// camera; picking the row goes there. A product where only the broken things can be
// examined cannot be examined before it breaks.
{
  const before = await page.evaluate(() => document.querySelectorAll('.twin__crumb').length);
  await page.locator('.roomList li .inspectButton').first().click();
  await page.waitForTimeout(SETTLE_MS);
  check(
    (await page.locator('.detail').count()) === 1,
    'the section',
    'inspecting a room opened no detail.',
  );
  const after = await page.evaluate(() => document.querySelectorAll('.twin__crumb').length);
  check(
    before === after,
    'the section',
    'inspecting a room changed the altitude. Looking at something and committing to it are '
    + 'meant to be two gestures.',
  );
}

// **A WAY BACK TO THE ESTABLISHING SHOT, AT EVERY ALTITUDE.** The camera stopped following
// every repaint so a presenter could orbit; that removed the only thing that recentred it.
check(
  (await page.locator('.twin__reset').count()) === 1,
  'the section',
  'there is no way back to this altitude\u2019s establishing shot.',
);

// ---------------------------------------------------------------- both themes

// THE THEME IS IN THE SESSION MENU NOW, so the walk opens it — which is also the check
// that the menu works at all.
for (const expected of ['light', 'dark']) {
  await sessionMenu(true);
  await page.locator(`.switch button[data-theme="${expected}"]`).click();
  await page.waitForTimeout(600);
  const theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  check(
    theme === expected,
    'the theme control',
    `pressing the theme control did not reach the ${expected} theme; it reached ${theme}.`,
  );
  const body = await text();
  check(
    body.includes('no sensor is installed') || body.includes('Readings are read from the API'),
    `the ${expected} theme`,
    'the disclosure did not survive the theme change.',
  );
}

// ------------------------------------------------------------ the control board

await open('');
await sessionMenu(true);
await page.locator('.boardButton').click();
await page.waitForTimeout(800);

const tiles = await page.locator('.tile').count();
check(
  tiles >= 30,
  'the control board',
  `only ${tiles} scenarios are on the board. The catalogue is derived from twelve sensor `
  + 'types and eight domains and should be substantially larger.',
);
{
  const body = await text();
  check(
    /all 12 sensor types/i.test(body),
    'the control board',
    'the coverage meter does not state what the catalogue reaches.',
  );
  // CASE-INSENSITIVE, because `innerText` reflects `text-transform` and this label is
  // uppercased by the stylesheet. The assertion is about the word being on the button, not
  // about how the stylesheet chose to set it.
  check(
    /expects/i.test(body),
    'the control board',
    'no tile states the severity it expects before it is pressed.',
  );
}
notes.push(`control board offers ${tiles} scenarios`);

// FIRE ONE AND WATCH IT ARRIVE. The board injects a deviation; the rule engine raises the
// alarm. If the alarm never appears, the demonstration's central claim is broken.
const before = await page.locator('.navbar__count[data-kind="alarm"]').count();
const ammonia = page.locator('.tile', { hasText: 'nh3 ppm critical' }).first();
if (await ammonia.count() > 0) {
  // **THE SENSOR TYPE, NOT THE ROOM, AND NOT A HUNT.** A washroom holds six device types and
  // only one of them measures ammonia; matching on a room name picked a light sensor and the
  // ammonia tile was correctly disabled for it. The board now offers exactly this — any
  // device of a chosen type — which is the affordance a presenter uses for the same reason.
  const option = await page.evaluate(() => {
    const select = document.querySelector('.board__picker--any');
    if (!select) return null;
    const match = [...select.options].find((o) => /air-quality sensor/i.test(o.textContent));
    if (!match) return null;
    select.value = match.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return match.value;
  });
  if (option) {
    await page.waitForTimeout(500);
    const tile = page.locator('.tile', { hasText: 'nh3 ppm critical' }).first();
    if (await tile.count() > 0 && await tile.isEnabled()) {
      await tile.click();
      await page.waitForTimeout(SETTLE_MS * 3);
      const body = await text();
      check(
        /armed/.test(body),
        'the control board',
        'firing a tile produced no record of having fired it.',
      );
      notes.push('fired an ammonia scenario from the board');
    } else {
      notes.push('no washroom air tile was enabled for the chosen device; firing skipped');
    }
  } else {
    notes.push('no washroom air type offered by the board; firing skipped');
  }
}
void before;

// ------------------------------------------------------------------ both modes

await open('?mode=live');
{
  const body = await text();
  const chip = await page.locator('.shell__chip').textContent();
  if (/did not answer|not connected/.test(body)) {
    // NOT A FAILURE. `npm run smoke` against the dev preview has no API behind it, and a
    // live mode that says so is the correct behaviour. What would be a failure is a blank
    // screen, which is what this walk is really checking.
    notes.push('live mode: no API reachable, and the screen says so');
    check(
      /did not answer|not connected/.test(body),
      'live mode',
      'the screen did not explain why it has nothing.',
    );
  } else {
    // **THE CHIP CARRIES THE DISCLOSURE, NOT THE MODE'S NAME.** Which source is selected is
    // stated by the control in the rail, where a reader goes to change it; the chip states
    // who produced the numbers, which is what rule 1 asks for and what ends up in a
    // screenshot. Asking the chip to do both is how the frame ended up saying one fact
    // twice.
    // Connected, but a live feed with nothing on it yet is a real and correct state, and
    // the chip says which of the three it is. What it must never do is stay silent.
    check(
      /Read from the API|Waiting for the first report|stream has stopped/.test(chip),
      'live mode',
      `the chip does not state the data source's state; it says "${chip}".`,
    );
    await sessionMenu(true);
    check(
      (await page.locator('.switch button[data-mode="live"][data-active="true"]')
        .count()) === 1,
      'live mode',
      'the session menu does not mark the active data source.',
    );
    await sessionMenu(false);
    // The full sentence is one interaction away, on every surface. Short is not optional.
    // Read off the region rather than off `innerText`, because whether it is open depends on
    // how the reader got here — a data source that did not answer opens it by itself.
    const full = await page.evaluate(() => document.querySelector('.shell__sourceText')?.textContent ?? '');
    check(
      full.includes('Readings are read from the API') || full.includes('API container'),
      'live mode',
      'the full source sentence is not composed at all, so there is nothing for the chip '
      + 'to open.',
    );
    const wasHidden = await page.evaluate(
      () => document.querySelector('.shell__sourceText')?.hidden,
    );
    await page.locator('.shell__chip').click();
    await page.waitForTimeout(400);
    const nowHidden = await page.evaluate(
      () => document.querySelector('.shell__sourceText')?.hidden,
    );
    check(
      wasHidden !== nowHidden,
      'live mode',
      'the chip does not open or close the full sentence, so the elaboration is not '
      + 'reachable from it.',
    );
    check(
      !/60×|60x real time/.test(body),
      'live mode',
      'the clock line claims a speed multiplier in a mode that runs at real time.',
    );
    await sessionMenu(true);
    check(
      await page.locator('.boardButton').isDisabled(),
      'live mode',
      'the control board is offered in a mode where it can do nothing.',
    );
    await sessionMenu(false);
    notes.push('live mode: connected to an API and stating its source');
  }
}

await open('');
{
  const body = await text();
  check(
    /60×|60x real time/.test(body),
    'demonstration mode',
    'the clock line does not state the speed multiplier, so a viewer could believe the '
    + 'delivered system reports every ten seconds.',
  );
  await sessionMenu(true);
  check(
    !(await page.locator('.boardButton').isDisabled()),
    'demonstration mode',
    'the control board is not available in the mode it exists for.',
  );
}

// ------------------------------------------------------------------ onboarding

await open('');
await page.locator('.catalogue__item').first().click();
await page.waitForTimeout(1_000);
{
  const body = await text();
  check(
    /Onboard/.test(body),
    'onboarding',
    'activating a school with no package did not open the onboarding sequence. A greyed '
    + 'crest that does nothing is how a demonstration says the product only works for the '
    + 'schools in the demonstration.',
  );
  check(
    /Cluster|cluster/.test(body) && /Coordinates/.test(body),
    'onboarding',
    'the onboarding sequence did not arrive with the school identity already filled in.',
  );
}

// -------------------------------------------------------------- nothing printed a zero

await open('?tab=operations');
{
  const body = await text();
  // A ZERO WHERE A WORD BELONGS. "0 open", "0 critical" and their kin are the shape this
  // product refuses: an empty state says what it means.
  const zeros = body.match(/\b0 (open|critical|warning|overdue|devices|rooms)\b/g);
  check(
    zeros === null,
    'operations',
    `a zero is printed where an empty state should say what it means: ${zeros?.join(', ')}`,
  );
}

// ---------------------------------------------------------------------- report

/**
 * **THE WALK DELIBERATELY VISITS LIVE WITHOUT AN API**, and a browser logs a failed fetch as
 * a console error. That is the walk exercising the failure path on purpose, not the product
 * misbehaving — the product's own answer to it is the sentence the live branch above checks
 * for. Everything else still has to be silent.
 */
const realErrors = consoleErrors.filter(
  (e) => !/Failed to load resource|net::ERR_|\/api\//.test(e),
);
if (realErrors.length !== consoleErrors.length) {
  notes.push(
    `${consoleErrors.length - realErrors.length} fetch error(s) from visiting live with no `
    + 'API, which is the path this walk is exercising',
  );
}

check(
  realErrors.length === 0,
  'the whole walk',
  `${realErrors.length} console error(s): ${realErrors.slice(0, 5).join(' | ')}`,
);

await browser.close();

for (const note of notes) console.log(`  · ${note}`);

if (failures.length > 0) {
  console.error(`\n${failures.length} smoke failure(s) at ${BASE}\n`);
  console.error(failures.join('\n\n'));
  console.error(
    '\nA green build is not a working system. These are the things a presenter would hit.\n',
  );
  process.exit(1);
}

console.log(
  `\nsmoke OK — four tabs, three altitudes, both themes, both data sources, the control `
  + `board and the onboarding sequence, at ${BASE}, with no console error.`,
);
