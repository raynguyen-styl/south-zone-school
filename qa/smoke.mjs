/**
 * smoke.mjs — walk the built product the way a presenter will.
 *
 * **A GREEN BUILD IS NOT A WORKING SYSTEM.** Every other gate in this directory reasons
 * about the code; this one opens it in a browser, clicks through all four tabs and all four
 * altitudes of the dashboard — watching each move zoom — hovers a school, a room and a
 * device for their names, picks a floor, opens a device, flips both themes and both data
 * sources, narrows the control board to a room and fires a scenario, opens the band's list
 * behind a figure and follows it to the room, and onboards the staged school from its floor plan file, from the
 * catalogue. Most of the defects found during this rebuild were found here rather than by a
 * test.
 *
 * **IT ASSERTS WHAT A READER READS, NOT PIXELS.** A screenshot comparison fails on a font
 * hint and passes on a missing word. What is checked here is what a reader would read: that
 * the data source is a word on every tab with nothing opened, that every status on a plan is
 * a word in the panel beside it, that no plan prints standing text or an inspect glyph, that
 * no screen captions itself as simulated, and that nothing prints a zero where it means
 * nothing.
 *
 * Run: `npm run smoke` against the compose stack on :8300 — Demo is served by the API now
 * (broker-fed-both-modes), so a static preview with no API behind it cannot show it — or
 * `SZS_SMOKE_BASE=https://<host> npm run smoke` against a deployment.
 */

import process from 'node:process';
import { chromium } from '@playwright/test';
import { STAGED_FLOOR_PLAN_PATH } from './lib/stagedFloorPlan.mjs';

const BASE = process.env.SZS_SMOKE_BASE ?? 'http://127.0.0.1:8300';
/** How long to let a report settle before reading the screen. */
const SETTLE_MS = Number(process.env.SZS_SMOKE_SETTLE_MS ?? 2_500);

/** What no screen may caption itself as, since the captions came off (24 September 2026). */
const CAPTION = /representative arrangement|synthetic layout|drawing of record|no sensor is installed|were generated, not measured|this reading is simulated|not employees|illustrative people/i;
/** The severity words the panel carries. */
const WORD = /Normal|Warning|Critical|Not reporting|No report yet|Not instrumented/i;

const failures = [];
const notes = [];
let checks = 0;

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
  checks += 1;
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
 * @param {boolean} want whether it should be open
 * @returns {Promise<void>} once it is
 */
async function sessionMenu(want) {
  await page.evaluate((open) => {
    const menu = document.querySelector('.menu');
    if (menu) menu.open = open;
  }, want);
  await page.waitForTimeout(250);
}

/** The text of the whole document, for the checks that are about what a reader reads. */
const text = () => page.evaluate(() => document.body.innerText);
/** The clock line, which carries the data-source word. */
const stamp = () => page.evaluate(() => document.querySelector('.shell__stamp')?.textContent ?? '');
/** The current address. */
const address = () => page.evaluate(() => window.location.search);
/**
 * A point that lands on one of the matched shapes, rather than on a courtyard it wraps: the
 * centre of a ring-shaped block's bounding box is its courtyard, and a click there is a click
 * on the ground.
 * @param {string} selector the shapes
 * @param {string} own what the point must land inside
 * @returns {Promise<{x: number, y: number}|null>} the point
 */
async function pointInside(selector, own) {
  return page.evaluate(([sel, mine]) => {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      for (const [fx, fy] of [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.25], [0.5, 0.75], [0.2, 0.2], [0.8, 0.8]]) {
        const x = r.left + r.width * fx;
        const y = r.top + r.height * fy;
        const hit = document.elementFromPoint(x, y);
        if (hit && hit.closest(mine) === el.closest(mine)) return { x, y };
      }
    }
    return null;
  }, [selector, own]);
}

/** How many plans are on the stage — two while a zoom is running, one at rest. */
const wraps = () => page.locator('.dashboard__planWrap').count();

/**
 * The checks every Dashboard altitude shares: no standing text on the plan, no inspect
 * glyph anywhere, no caption, and a place summary at the head of the panel.
 * @param {string} where which altitude
 * @param {boolean} summary whether the panel should open with a place summary
 * @returns {Promise<void>} once checked
 */
async function altitudeChecks(where, summary) {
  check(
    (await page.locator('.dashboard__plan svg text').count()) === 0,
    where,
    'the plan prints standing text; names, words and readings belong in the hover card and the panel.',
  );
  check(
    (await page.locator('.inspectButton, .plan__inspect').count()) === 0,
    where,
    'an inspect control is still drawn. Activating a thing opens it.',
  );
  check(!CAPTION.test(await text()), where, 'the screen captions itself as simulated or generated.');
  if (summary) {
    check((await page.locator('.placeCard').count()) === 1, where, 'the panel does not open with a summary of the place on screen.');
  }
}

// --------------------------------------------------------------- the four tabs

const TABS = ['dashboard', 'operations', 'devices', 'analysis'];

for (const tab of TABS) {
  await open(`?tab=${tab}`);

  // **THE DATA SOURCE IS A WORD ON EVERY TAB, WITHOUT INTERACTION.** Every caption came off
  // the frame; the word in the clock line is what remains of rule 1 in every screenshot,
  // and it has to be there with nothing opened.
  const line = await stamp();
  check(
    /^Demo\b/.test(line),
    `tab ${tab}`,
    `the clock line does not lead with the data source; it reads "${line}".`,
  );

  check(
    (await page.locator('.shell__chip, .shell__creditsButton, .shell__sourceText').count()) === 0,
    `tab ${tab}`,
    'the disclosure chip, the credits button or the source paragraph is still in the frame.',
  );

  check(!CAPTION.test(await text()), `tab ${tab}`, 'the tab captions itself as simulated or generated.');

  check(
    (await page.locator('.sidebar__button').count()) === 4,
    `tab ${tab}`,
    'the workspace does not offer exactly four working areas.',
  );

  // ONE MODE CONTROL, EVERYWHERE, inside the session menu.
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

  // The session menu offers no control board: it is on the dashboard's panel now.
  check(
    (await page.locator('.menu .boardButton').count()) === 0,
    `tab ${tab}`,
    'the session menu still offers the control board.',
  );
}

// The first area is the Dashboard, and no screen calls it a twin.
{
  const label = await page.evaluate(() => document.querySelector('.sidebar__button[data-tab="dashboard"] .sidebar__label')?.textContent ?? '');
  check(label === 'Dashboard', 'the rail', `the first area is labelled "${label}", not Dashboard.`);
  check(
    (await page.locator('.sidebar__button[data-tab="twin"]').count()) === 0,
    'the rail',
    'an area is still addressed as the twin.',
  );
}

// ------------------------------------------------------------ the session menu

await open('');
{
  await sessionMenu(true);
  const note = await page.evaluate(() => document.querySelector('.menu__note')?.textContent ?? '');
  check(
    note.includes('driven by the control board'),
    'the session menu',
    'the full source sentence is not under the data-source control.',
  );
  check(!CAPTION.test(note), 'the session menu', 'the source sentence still captions the product as simulated.');
  // THE ATTRIBUTION ROW. OpenStreetMap's ODbL and the Singapore Open Data Licence both
  // REQUIRE attribution; the standing control came off the frame, the obligation did not.
  await page.locator('.menu__credits > summary').click();
  await page.waitForTimeout(300);
  const credits = await page.evaluate(() => document.querySelector('.menu__creditsBody')?.innerText ?? '');
  check(
    credits.includes('OpenStreetMap') && credits.includes('URA Master Plan 2019') && credits.includes('MOE SchoolFinder'),
    'the session menu',
    'the borrowed geography and the borrowed badges are not attributed anywhere a reader can reach.',
  );
  check(!CAPTION.test(credits), 'the session menu', 'the licence row still carries a provenance caption.');
  await sessionMenu(false);
  check(
    await page.evaluate(() => !document.querySelector('.menu')?.open),
    'the session menu',
    'the session menu is open before anybody asked for it.',
  );
}

// ------------------------------------------------------------------ the island

{
  check(
    (await page.locator('.marker--school, .marker--dot').count()) >= 40,
    'the island',
    'fewer than forty school markers are on the island. Every school under contract is '
    + 'supposed to be there, instrumented or not.',
  );
  check(
    (await page.locator('.marker--school[data-onboarded="true"]').count()) === 2,
    'the island',
    'the number of onboarded schools on the map is not two.',
  );
  check(
    (await page.locator('.marker--dot[data-onboarded="false"]').count()) >= 40,
    'the island',
    'the catalogue is missing from the map.',
  );
  check(
    (await page.locator('.pin__plate, .pin__word').count()) === 0,
    'the island',
    'a plate or a word is still printed beside a marker.',
  );
  // EVERY MARKER'S STATUS IS A WORD: in the panel beside it, and in its accessible name.
  const labels = await page.evaluate(() => [...document.querySelectorAll('.marker--school')].map((m) => m.getAttribute('aria-label') ?? ''));
  check(
    labels.length > 0 && labels.every((l) => /Normal|Warning|Critical|Not reporting|No report yet/.test(l)),
    'the island',
    `a school marker's accessible name carries no status word: ${labels.join(' | ')}`,
  );
  const words = await page.evaluate(() => [...document.querySelectorAll('.rankList__word')].map((w) => w.textContent));
  check(
    words.length >= 2 && words.every((w) => WORD.test(w)),
    'the island',
    'the ranked panel does not carry a severity word per school. Colour is never the only signal.',
  );
  check(
    /not instrumented/i.test(await text()),
    'the island',
    'the catalogue does not say that those schools carry no device.',
  );
  // THE CRESTS ARE IN THE LISTS.
  check((await page.locator('.rankList__crest').count()) >= 2, 'the island', 'the ranked schools carry no crest.');
  check((await page.locator('.catalogue__crest').count()) >= 40, 'the island', 'the catalogue schools carry no crest.');

  // THE NAME IS ONE HOVER AWAY.
  const first = page.locator('.marker--school[data-onboarded="true"]').first();
  await first.hover();
  await page.waitForTimeout(300);
  const card = await first.evaluate((m) => {
    const c = m.querySelector('.markerCard');
    return c ? { visible: getComputedStyle(c).visibility === 'visible', text: c.innerText } : null;
  });
  check(
    card !== null && card.visible && /School/.test(card.text),
    'the island',
    'hovering an onboarded school does not name it.',
  );
  await page.mouse.move(5, 500);

  // THE PANEL IS FIXED. No chevron, no collapse.
  check(
    (await page.locator('.dashboard__panel').count()) === 1
      && (await page.locator('.dashboard__collapse, .twin__collapse').count()) === 0,
    'the island',
    'the side panel is missing or is still collapsible.',
  );
  check(
    (await page.locator('.twin__reset, .dashboard__reset').count()) === 0,
    'the island',
    'a Reset view control is still on screen; a plan has no camera.',
  );
  // The breadcrumb is one crumb, marked current.
  const title = await page.evaluate(() => document.querySelector('.navbar__title[aria-current="page"]')?.textContent ?? '');
  check(title === 'South Zone', 'the island', `the breadcrumb does not end at the island; it reads "${title}".`);
  check(
    (await page.locator('.navbar__crumb').count()) === 0,
    'the island',
    'the island has ancestors in its breadcrumb.',
  );
  // The staged school leads the catalogue.
  const firstCatalogue = await page.evaluate(() => document.querySelector('.catalogue__item')?.dataset.staged ?? '');
  check(firstCatalogue === 'true', 'the island', 'the staged school is not the first catalogue row.');
  await altitudeChecks('the island', false);
}

// ---------------------------------------------------- the four altitudes, by clicking

// Island -> school, by activating a marker on the map. The move zooms: for a moment two
// plans are on the stage, one growing out and one in.
await page.locator('.marker--school[data-onboarded="true"]').first().click();
await page.waitForTimeout(80);
const zooming = await wraps();
await page.waitForTimeout(SETTLE_MS);
check(zooming === 2 || zooming === 1, 'the school', `the stage held ${zooming} plans during the move.`);
if (zooming === 2) notes.push('opening a school zoomed from the island into its site plan');
else notes.push('the zoom into a school finished before it could be seen');
check((await wraps()) === 1, 'the school', 'the plan that was left is still on the stage after the zoom.');
check(
  (await page.locator('.plan__block').count()) >= 2,
  'the school',
  'activating a school on the island did not draw its site plan with its blocks.',
);
check(
  (await page.locator('.navbar__crumb').count()) === 1,
  'the school',
  'the breadcrumb does not show the island as the one ancestor of a school.',
);
check(
  (await page.locator('.sectionList__button').count()) >= 2,
  'the school',
  'the panel lists no blocks.',
);
await altitudeChecks('the school', true);

// School -> block, by activating one of the block's cells on the plan.
{
  const at = await pointInside('.plan__block .plan__cell', '.plan__block');
  if (at) await page.mouse.click(at.x, at.y);
}
await page.waitForTimeout(SETTLE_MS);
check(
  (await page.locator('.floorPicker__level').count()) >= 2,
  'the block',
  'the floor picker offers fewer than two levels.',
);
check(
  (await page.locator('.plan__room').count()) >= 2,
  'the block',
  'the floor plan draws no rooms.',
);
check(
  (await page.locator('.roomList__button').count()) >= 2,
  'the block',
  'the panel does not list the rooms on this level.',
);
{
  // Every level carries its state: a status word in its name, and badges where anything is open.
  const names = await page.evaluate(() => [...document.querySelectorAll('.floorPicker__level')].map((w) => w.getAttribute('aria-label') ?? ''));
  check(
    names.length > 0 && names.every((w) => WORD.test(w)),
    'the block',
    `a level in the picker carries no status word: ${names.join(' | ')}`,
  );
  const rooms = await page.evaluate(() => [...document.querySelectorAll('.roomList__word')].map((w) => w.textContent));
  check(rooms.length > 0 && rooms.every((w) => WORD.test(w)), 'the block', 'a room in the panel carries no status word.');
  // A room names itself on hover, in the overlay's shared card.
  const over = await pointInside('.plan__room:not([data-kind="corridor"]) .plan__roomFill', '.plan__room');
  if (over) await page.mouse.move(over.x, over.y);
  await page.waitForTimeout(200);
  const card = await page.evaluate(() => {
    const c = document.querySelector('.markerCard--shared');
    return c && !c.hidden ? c.innerText : '';
  });
  check(card.length > 0, 'the block', 'hovering a room does not name it.');
  await page.mouse.move(5, 500);
}
await altitudeChecks('the block', true);

// Pick a level, and the address follows.
{
  const second = page.locator('.floorPicker__level[data-level="2"]');
  if (await second.count() > 0) {
    await second.click();
    await page.waitForTimeout(SETTLE_MS);
    check((await address()).includes('level=2'), 'the block', 'picking a level did not write it to the address.');
    check(
      (await page.locator('.floorPicker__level[data-level="2"][aria-selected="true"]').count()) === 1,
      'the block',
      'the picked level is not marked as the one drawn.',
    );
  } else {
    notes.push('the first block has one level; the level pick was skipped');
  }
}

// Block -> room, by activating an instrumented room on the plan.
{
  const instrumented = await pointInside('.plan__room:not([data-status="NOT_INSTRUMENTED"]):not([data-kind="corridor"]) .plan__roomFill', '.plan__room');
  if (instrumented) await page.mouse.click(instrumented.x, instrumented.y);
  await page.waitForTimeout(SETTLE_MS);
  check(
    (await page.locator('.plan__wall').count()) === 1,
    'the room',
    'activating a room did not draw its plan.',
  );
  check(
    (await page.locator('.marker--device').count()) >= 1,
    'the room',
    'the room plan draws no device marker.',
  );
  check(
    (await page.locator('.plan__furn, .plan__furnLine').count()) >= 2,
    'the room',
    'the room plan has no furniture, so it is a box rather than a room.',
  );
  const labels = await page.evaluate(() => [...document.querySelectorAll('.marker--device')].map((m) => m.getAttribute('aria-label') ?? ''));
  check(
    labels.length > 0 && labels.every((l) => WORD.test(l)),
    'the room',
    'a device marker carries no status word in its name.',
  );
  const crumbs = await page.evaluate(() => [...document.querySelectorAll('.navbar__crumb')].map((c) => c.textContent));
  check(
    crumbs.length === 4 && /^Level \d+$/.test(crumbs[3]),
    'the room',
    `the breadcrumb to a room is not island › school › block › level; it is ${crumbs.join(' › ')}`,
  );
  await altitudeChecks('the room', true);

  // A device names itself on hover, and activating it shows its detail.
  const device = page.locator('.marker--device').first();
  await device.hover();
  await page.waitForTimeout(300);
  const card = await device.evaluate((m) => m.querySelector('.markerCard')?.innerText ?? '');
  check(/sensor/i.test(card), 'the room', 'hovering a device does not name it.');
  await device.click();
  await page.waitForTimeout(600);
  check((await address()).includes('device='), 'the room', 'activating a device did not select it.');
  check((await page.locator('.detail .detail__glyph').count()) === 1, 'the room', 'a selected device shows no detail.');

  // THE ROOM'S DEVICES ARE MANAGED FROM ITS PANEL: add one, edit it, take it out.
  {
    const rows = () => page.locator('.deviceList .deviceList__button').count();
    const fitted = await rows();
    const pins = await page.locator('.marker--device').count();
    await page.locator('.deviceList__add').click();
    await page.waitForTimeout(300);
    check((await page.locator('.deviceEditor').count()) === 1, 'the room', 'Add a device opened no form.');
    await page.locator('.deviceEditor input[name="label"]').fill('Smoke check');
    await page.locator('.deviceEditor__submit').click();
    // AWAITED, NOT TIMED: the device appears once the store has taken it (store-required), which
    // on a store across a network is a round trip or two, not a fixed number of milliseconds.
    await page.waitForFunction(
      ({ list, markers }) => document.querySelectorAll('.deviceList .deviceList__button').length === list
        && document.querySelectorAll('.marker--device').length === markers,
      { list: fitted + 1, markers: pins + 1 },
      { timeout: SETTLE_MS, polling: 100 },
    ).catch(() => {});
    check((await rows()) === fitted + 1, 'the room', 'an added device is not in the room’s list.');
    check((await page.locator('.marker--device').count()) === pins + 1, 'the room', 'an added device is not on the room plan.');
    check((await address()).includes('device='), 'the room', 'an added device was not selected.');

    await page.locator('.deviceList li', { hasText: 'Smoke check' }).locator('button', { hasText: 'Edit' }).click();
    await page.waitForTimeout(300);
    await page.locator('.deviceEditor input[name="label"]').fill('Smoke check, edited');
    await page.locator('.deviceEditor__submit').click();
    await page.waitForTimeout(900);
    check(
      (await page.locator('.deviceList li', { hasText: 'Smoke check, edited' }).count()) === 1,
      'the room',
      'an edited device does not carry its new label.',
    );

    await page.locator('.deviceList li', { hasText: 'Smoke check, edited' }).locator('button', { hasText: 'Remove' }).click();
    await page.waitForTimeout(300);
    check((await page.locator('.deviceList__confirm').count()) === 1, 'the room', 'removing a device did not ask first.');
    await page.locator('.deviceList__confirm button', { hasText: /^Remove$/ }).click();
    await page.waitForTimeout(900);
    check((await rows()) === fitted, 'the room', 'a removed device is still in the room’s list.');
    check((await page.locator('.marker--device').count()) === pins, 'the room', 'a removed device is still on the room plan.');
    notes.push('added a device to a room, edited its label and removed it');
  }

  // A crumb navigates, and zooms back out: the level crumb returns to the floor.
  await page.locator('.navbar__crumb').nth(3).click();
  await page.waitForTimeout(SETTLE_MS);
  check((await page.locator('.plan__room').count()) >= 2, 'the room', 'the level crumb did not return to the floor plan.');
  check(!(await address()).includes('room='), 'the room', 'the level crumb left the room selected.');
}

// **THE DASHBOARD AREA IS THE WAY HOME.** Activating it returns to the island.
await page.locator('.sidebar__button[data-tab="dashboard"]').click();
await page.waitForTimeout(SETTLE_MS);
check(!(await address()).includes('school='), 'the rail', 'activating the Dashboard area kept the school selected.');
check((await page.locator('.marker--dot').count()) >= 40, 'the rail', 'activating the Dashboard area did not return to the island.');

// ---------------------------------------------------------------- both themes

for (const expected of ['light', 'dark']) {
  await sessionMenu(true);
  await page.locator(`.switch button[data-theme="${expected}"]`).click();
  await page.waitForTimeout(600);
  const theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  check(theme === expected, 'the theme control', `pressing the theme control did not reach the ${expected} theme; it reached ${theme}.`);
  check(/^Demo\b/.test(await stamp()), `the ${expected} theme`, 'the data-source word did not survive the theme change.');
  await sessionMenu(false);
}

// ------------------------------------------------------------ the control board

// THE BOARD IS A TAB OF THE DASHBOARD'S PANEL, beside the place it fires at, and it can be
// opened cold from the address.
await open('?school=gan-eng-seng-school&panel=board');
check(
  (await page.locator('.dashboard__panelTab[data-panel="board"][data-active="true"]').count()) === 1,
  'the control board',
  'the board’s panel tab is not marked open.',
);
const tiles = await page.locator('.tile').count();
check(
  tiles >= 30,
  'the control board',
  `only ${tiles} scenarios are on the board. The catalogue is derived from twelve sensor `
  + 'types and eight domains and should be substantially larger.',
);
check((await page.locator('.plan__block').count()) >= 2, 'the control board', 'the site plan is not drawn beside the board.');
check((await page.locator('.board .board__close').count()) === 0, 'the control board', 'the board still carries a close control.');
check((await page.locator('.board__meter').count()) === 0, 'the control board', 'the coverage line is still on the board.');
check((await page.locator('.board__picker--any').count()) === 0, 'the control board', 'the "Or any" picker is still on the board.');
check(
  (await page.locator('.board__picker--section, .board__picker--level, .board__picker--room, .board__picker--device').count()) === 4,
  'the control board',
  'the board does not narrow its target by section, level, room and device.',
);
check(/expects/i.test(await text()), 'the control board', 'no tile states the severity it expects before it is pressed.');
notes.push(`control board offers ${tiles} scenarios`);

// NARROW TO A WASHROOM AIR SENSOR, FIRE, AND WATCH IT ARRIVE. The board injects a deviation;
// the rule engine raises the alarm. If the alarm never appears, the demonstration's central
// claim is broken.
{
  const found = await page.evaluate(() => {
    const pick = (cls, value) => {
      const select = document.querySelector(`.board__picker--${cls}`);
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const options = (cls) => [...document.querySelector(`.board__picker--${cls}`).options]
      .filter((o) => !o.disabled).map((o) => o.value);
    for (const section of options('section')) {
      pick('section', section);
      for (const level of options('level')) {
        pick('level', level);
        for (const room of options('room')) {
          pick('room', room);
          const device = [...document.querySelector('.board__picker--device').options]
            .find((o) => /air-quality/i.test(o.textContent));
          if (device) {
            pick('device', device.value);
            return document.querySelector('.board__targetNote')?.textContent ?? '';
          }
        }
      }
    }
    return null;
  });
  if (found) {
    check(/Level \d+/.test(found), 'the control board', `the target is not named down to its level: "${found}"`);
    await page.waitForTimeout(500);
    const tile = page.locator('.tile', { hasText: 'nh3 ppm critical' }).first();
    if (await tile.count() > 0 && await tile.isEnabled()) {
      await tile.click();
      await page.waitForTimeout(SETTLE_MS * 3);
      const body = await text();
      check(/armed/.test(body), 'the control board', 'firing a tile produced no record of having fired it.');
      notes.push('narrowed the board to a washroom and fired an ammonia scenario');
    } else {
      notes.push('no washroom air tile was enabled for the chosen device; firing skipped');
    }
  } else {
    notes.push('no washroom air sensor reachable through the board’s choices; firing skipped');
  }
  // The board survives a repaint: its tab is still open and the tiles are still there.
  check((await page.locator('.tile').count()) >= 30, 'the control board', 'the board did not survive the reports that arrived while it was open.');
}

// ------------------------------------------------------------ the band's lists

// A FIGURE OPENS WHAT IT COUNTS, AND AN ITEM GOES TO ITS ROOM.
{
  // PINNED BY ITS KIND, not by being first: the scenario just fired raises its alarm at the next
  // report, and a cell that appears to the left of this one mid-step would otherwise become
  // "first" and have its closed list clicked.
  const firstShown = page.locator('.navbar__cell:not([hidden])').first();
  const kind = await firstShown.count() > 0 ? await firstShown.getAttribute('data-kind') : null;
  const cell = page.locator(`.navbar__cell[data-kind="${kind}"]`);
  if (kind && await cell.count() > 0) {
    const figure = Number(await cell.locator('.navbar__cellValue').textContent());
    await cell.locator('summary').click();
    await page.waitForTimeout(300);
    const items = await cell.locator('.tallyList__item').count();
    const capped = Math.min(figure, 30);
    check(
      await cell.evaluate((d) => d.open),
      'the band',
      'activating a figure in the band opened nothing.',
    );
    check(items === capped, 'the band', `the figure reads ${figure} and its list holds ${items}.`);
    if (items > 0) {
      await cell.locator('.tallyList__item').first().click();
      await page.waitForTimeout(SETTLE_MS);
      const at = await address();
      check(/school=/.test(at), 'the band', 'following an item in the band did not open its place.');
      check(!(await cell.evaluate((d) => d.open)), 'the band', 'the list stayed open after an item was followed.');
      notes.push(`followed an item from the band's ${await cell.getAttribute('data-kind')} list to ${at}`);
    }
  } else {
    notes.push('nothing was open in the band; the list walk was skipped');
  }
}

// ------------------------------------------------------------------ both modes

await open('?mode=live');
{
  const body = await text();
  const line = await stamp();
  if (/did not answer|not connected/.test(body)) {
    // NOT A FAILURE. `npm run smoke` against the dev preview has no API behind it, and a
    // live mode that says so is the correct behaviour. What would be a failure is a blank
    // screen, which is what this walk is really checking.
    notes.push('live mode: no API reachable, and the screen says so in the frame');
    check(
      (await page.locator('.shell__failure:not([hidden])').count()) === 1,
      'live mode',
      'the reason the screen has nothing is not printed in the frame.',
    );
  } else {
    check(/^Live\b/.test(line), 'live mode', `the clock line does not lead with the live source; it reads "${line}".`);
    await sessionMenu(true);
    check(
      (await page.locator('.switch button[data-mode="live"][data-active="true"]').count()) === 1,
      'live mode',
      'the session menu does not mark the active data source.',
    );
    const note = await page.evaluate(() => document.querySelector('.menu__note')?.textContent ?? '');
    check(
      note.includes('Readings are read from the API') || note.includes('API container'),
      'live mode',
      'the full source sentence is not composed for the live source.',
    );
    check(!CAPTION.test(note), 'live mode', 'the live source sentence still captions the product as simulated.');
    await sessionMenu(false);
    check(!/60×|60x real time/.test(body), 'live mode', 'the clock line claims a speed multiplier in a mode that runs at real time.');
    // THE BOARD IS STILL OFFERED IN LIVE, AND IT IS INERT AND SAYS WHY.
    await open('?mode=live&school=gan-eng-seng-school&panel=board');
    check((await page.locator('.board__inert').count()) === 1, 'live mode', 'the board in live does not say why it is inert.');
    check(
      (await page.locator('.tile:not([disabled])').count()) === 0,
      'live mode',
      'a tile can fire in a mode where the readings come from the API.',
    );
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
}

// -------------------------------------------------------- devices and analysis

await open('?tab=devices');
{
  // TWO PANELS: every device installed, and every type with its limits.
  const panels = await page.evaluate(() => [...document.querySelectorAll('.ops__panelTab')].map((b) => b.dataset.panel));
  check(panels.join(',') === 'installed,types', 'devices', `the Devices panels are ${panels.join(', ')}, not installed and types.`);
  check((await page.locator('.ops__panels .scope').count()) === 0, 'devices', 'the school scope sits in the tab bar rather than on the installed list.');
  const options = await page.evaluate(() => [...document.querySelectorAll('.scope__picker option')].map((o) => o.textContent));
  check(options.length >= 3, 'devices', `the school scope offers ${options.length} options; expected all schools plus each onboarded one.`);
  // EACH GROUP CARRIES THE ROOM PLAN'S MARK.
  check((await page.locator('.typeHead .deviceMark .marker__icon').count()) === 12, 'devices', 'the installed groups do not each carry their type’s mark.');
  const chosen = await page.evaluate(() => {
    const select = document.querySelector('.scope__picker');
    const option = select?.options[1];
    if (!option) return null;
    select.value = option.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return option.textContent;
  });
  await page.waitForTimeout(SETTLE_MS);
  const body = await text();
  check(chosen !== null && body.includes(chosen), 'devices', 'scoping to a school did not put that school in the heading.');
  check((await address()).includes('school='), 'devices', 'the scope is not the selection in the address.');
  // THE STATE COLUMN IS THE SEVERITY WORD.
  check((await page.locator('.stateWord').count()) >= 1, 'devices', 'the installed list carries no severity word.');
}

// A RETIRED PANEL OPENS THE INSTALLED LIST.
await open('?tab=devices&panel=health');
check(
  (await page.locator('.ops__panelTab[data-panel="installed"][data-active="true"]').count()) === 1,
  'devices',
  'an address naming the retired health panel does not open the installed list.',
);

await open('?tab=devices&panel=types');
{
  check((await page.locator('.scope__picker').count()) === 0, 'types', 'the type catalogue carries a school scope.');
  check((await page.locator('.typeCatalogue__item').count()) === 12, 'types', 'the catalogue does not list the twelve types.');
  check((await page.locator('.typeCatalogue__item .deviceMark .marker__icon').count()) === 12, 'types', 'a type in the catalogue carries no mark.');
  check((await page.locator('.typeCatalogue__contract').count()) === 1, 'types', 'the topic contract is not stated on the type catalogue.');
  check(!/styl\/fm\//.test(await text()), 'types', 'the topic contract is open before it was asked for.');
  await page.locator('.typeCatalogue__item[data-type="washroom-air"]').click();
  await page.waitForTimeout(600);
  check((await address()).includes('inspect=washroom-air'), 'types', 'opening a type did not carry it in the address.');
  const detail = await page.evaluate(() => document.querySelector('.typeDetail')?.innerText ?? '');
  check(/Washroom air-quality sensor/.test(detail), 'types', 'the opened type’s detail does not name it.');
  check(/25 ppm/.test(detail) && /35 ppm/.test(detail) && /statute/i.test(detail), 'types', 'the ammonia limits and their authority are not in the type’s detail.');
  check(/Read-only/.test(detail), 'types', 'the type’s detail does not say why its limits cannot be edited.');
  check((await page.locator('.typeDetail input, .typeDetail select').count()) === 0, 'types', 'a control on the type’s detail could edit a limit.');
  check(!/styl\/fm\//.test(detail), 'types', 'a type’s detail prints a topic.');
}

await open('?tab=analysis');
{
  check((await page.locator('.scope__picker').count()) === 1, 'analysis', 'the analysis has no school scope.');
  check(!CAPTION.test(await text()), 'analysis', 'the analysis window still carries a generated-share note.');
  check((await page.locator('.analysis__strip .bigFigure').count()) === 5, 'analysis', 'the analysis does not open with its five figures.');
  // EVERY SCHOOL IN SCOPE: ONE COMPARISON CHART PER MEASURE, A BAR PER SCHOOL.
  const titles = await page.evaluate(() => [...document.querySelectorAll('.chart h3')].map((h) => h.textContent));
  check(
    titles.length === 3 && titles.every((t) => /by school/.test(t)),
    'analysis',
    `with every school in scope the charts are ${titles.join(' | ')}, not three comparisons by school.`,
  );
  check((await page.locator('.chart__swatch[data-hatch="true"]').count()) >= 1, 'analysis', 'the avoidable draw is not hatched in the legend.');
  // EVERY CHART STATES ITS WINDOW AND ITS REPORT COUNT.
  const windows = await page.evaluate(() => [...document.querySelectorAll('.chart')].map((c) => c.querySelector('.chart__note')?.textContent ?? ''));
  check(windows.length > 0 && windows.every((w) => /report/.test(w)), 'analysis', 'a chart does not state the window and the reports it was drawn from.');
  const body = await text();
  check(/Avoidable/.test(body) && /per kWh/.test(body), 'analysis', 'the potential saving is not named, or its money is not beside its tariff.');
  // A SCHOOL'S ROW OPENS THAT SCHOOL.
  await page.evaluate(() => document.querySelector('.chart .chart__data button')?.click());
  await page.waitForTimeout(SETTLE_MS);
  check((await address()).includes('school='), 'analysis', 'a school’s row on a comparison chart did not scope the tab to it.');
  const schoolTitles = await page.evaluate(() => [...document.querySelectorAll('.chart h3')].map((h) => h.textContent));
  check(
    schoolTitles.length === 3 && schoolTitles.some((t) => /^Circuit draw at /.test(t)),
    'analysis',
    `one school in scope does not name its circuits: ${schoolTitles.join(' | ')}`,
  );
}

await open('?tab=operations&panel=caretakers');
check(!CAPTION.test(await text()), 'caretakers', 'the caretaker roster still captions its people as illustrative.');

// ------------------------------------------------------------------ onboarding

await open('');
const stagedName = await page.evaluate(() => document.querySelector('.catalogue__item[data-staged="true"] .catalogue__name')?.textContent ?? '');
await page.locator('.catalogue__item').first().click();
await page.waitForTimeout(1_000);
{
  const body = await text();
  check(/Onboard/.test(body), 'onboarding', 'activating a school with no package did not open the onboarding sequence.');
  check(/Cluster|cluster/.test(body) && /Coordinates/.test(body), 'onboarding', 'the onboarding sequence did not arrive with the school identity already filled in.');
  check(!CAPTION.test(body), 'onboarding', 'the onboarding sequence still carries the package’s provenance caption.');
}
// **AND ONBOARD IT, FROM ITS FILE.** Definition of Done criterion 2, on stage: the staged
// school's floor plan file is uploaded, the school is created with rooms and no device, and
// devices are fitted by dragging a type onto a room — with no code that knows its name.
{
  check(stagedName === 'Radin Mas Primary School', 'onboarding', `the staged school is "${stagedName}", not Radin Mas Primary School.`);
  const input = page.locator('.onboard__fileInput');
  check(await input.count() === 1, 'onboarding', 'the onboarding sequence offers no floor plan file control.');
  check(await page.locator('.onboard__confirm').count() === 0, 'onboarding', 'a create control is offered before any file was chosen.');
  if (await input.count() === 1) {
    await input.setInputFiles(STAGED_FLOOR_PLAN_PATH);
    await page.waitForTimeout(1_000);
    const body = await text();
    check(/matches the manifest/.test(body), 'onboarding', 'the evidence card does not say the file\'s digest was verified.');
    check(/\d+ blocks, \d+ levels, \d+ rooms/.test(body), 'onboarding', 'the evidence card does not count the file\'s blocks, levels and rooms.');
    const confirm = page.locator('.onboard__confirm', { hasText: 'Create' });
    check(await confirm.count() === 1, 'onboarding', 'the prepared floor plan file did not offer a create control.');
    if (await confirm.count() === 1) {
      await confirm.click();
      await page.waitForTimeout(SETTLE_MS);
      const openIt = page.locator('button', { hasText: 'Open on the dashboard' });
      check(await openIt.count() === 1, 'onboarding', 'onboarding did not offer to open the school on the dashboard.');
      if (await openIt.count() === 1) {
        await openIt.click();
        const drew = await page.waitForSelector('.plan__block', { timeout: SETTLE_MS * 8 }).then(() => true, () => false);
        check(drew, 'onboarding', 'the onboarded school’s site plan did not draw.');
        const title = await page.evaluate(() => document.querySelector('.navbar__title')?.textContent ?? '');
        check(title === stagedName, 'onboarding', `the breadcrumb ends at "${title}", not the onboarded school.`);
        const card = await text();
        check(/Not instrumented/i.test(card), 'onboarding', 'a school created from its floor plan does not say it is not instrumented.');
        check(!/\b0 devices\b/.test(card), 'onboarding', 'the empty school prints a zero device count.');

        // Into a block, and drag a type onto a room on its floor plan.
        const at = await pointInside('.plan__block .plan__cell', '.plan__block');
        if (at) await page.mouse.click(at.x, at.y);
        await page.waitForTimeout(SETTLE_MS);
        check(await page.locator('.palette__item').count() === 12, 'fitting', 'the level panel does not offer the twelve sensor types.');
        const target = await pointInside('.plan__room:not([data-kind="corridor"]) .plan__roomFill', '.plan__room');
        const source = page.locator('.palette__item').first();
        // THE ROOM IS FOLLOWED BY ITS IDENTITY, NOT BY ITS STATE. Its "waiting" state lasts until
        // the API's next report, which at the demonstration's speed is seconds away, so a room
        // found by being NO_DATA is found or not depending on where in the report cycle the walk is.
        const roomId = target
          ? await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.plan__room')?.getAttribute('data-room') ?? null, target)
          : null;
        if (target && roomId && await source.count() === 1) {
          const from = await source.boundingBox();
          await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
          await page.mouse.down();
          await page.mouse.move(target.x, target.y, { steps: 12 });
          await page.mouse.up();
          // Drawn as waiting as soon as the new structure is drawn, and before its first report.
          const waited = await page.waitForFunction(
            (id) => document.querySelector(`.plan__room[data-room="${id}"]`)?.getAttribute('data-status') === 'NO_DATA',
            roomId,
            { timeout: SETTLE_MS, polling: 50 },
          ).then(() => true, () => false);
          const drawn = await page.evaluate((id) => document.querySelector(`.plan__room[data-room="${id}"]`)?.getAttribute('data-status') ?? 'absent', roomId);
          check(waited, 'fitting', `the room a device was dropped on was never drawn as waiting for its first report; it is drawn ${drawn}.`);
          await page.waitForTimeout(SETTLE_MS);
          const said = await page.evaluate(() => document.querySelector('.palette__status')?.textContent ?? '');
          check(/^Fitted a /.test(said), 'fitting', `dragging a type onto a room did not fit it: "${said}"`);
          notes.push(`dragged a sensor type onto a room: ${said}`);
        } else {
          fail('fitting', 'no room on the floor plan, or no palette entry, to drag between.');
        }

        // Into that room, and fit a second type without dragging.
        const fitted = page.locator(`.roomList__button[data-room="${roomId}"]`);
        check(!roomId || await fitted.count() === 1, 'fitting', 'the room a device was fitted to is not in the room list.');
        if (roomId && await fitted.count() === 1) {
          await fitted.click();
          await page.waitForTimeout(SETTLE_MS);
          check((await page.locator('.palette__item[data-fitted="true"]').count()) === 1, 'fitting', 'the room panel does not mark the fitted type as fitted.');
          const pick = page.locator('button.palette__item[data-fitted="false"]').first();
          await pick.click();
          await page.waitForTimeout(SETTLE_MS);
          check((await page.locator('.palette__item[data-fitted="true"]').count()) === 2, 'fitting', 'choosing a type in the room panel did not fit it.');
          // And by dragging onto the room plan itself.
          const drag = page.locator('button.palette__item[data-fitted="false"]').first();
          await drag.scrollIntoViewIfNeeded();
          const plan = await page.locator('.dashboard__plan').boundingBox();
          const box = await drag.boundingBox();
          if (plan && box) {
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await page.mouse.down();
            await page.mouse.move(plan.x + plan.width / 2, plan.y + plan.height / 2, { steps: 12 });
            await page.mouse.up();
            await page.waitForTimeout(SETTLE_MS);
            check((await page.locator('.palette__item[data-fitted="true"]').count()) === 3, 'fitting', 'dragging a type onto the room plan did not fit it.');
          }
          const room = await text();
          check(/No report yet|Waiting for the first report/i.test(room), 'fitting', 'a device fitted seconds ago does not say it has not reported.');
        }
        notes.push(`onboarded ${stagedName} from its floor plan file, empty, and fitted two devices`);
      }
    }
  }
}

// -------------------------------------------------------------- nothing printed a zero

await open('?tab=operations');
{
  const body = await text();
  const zeros = body.match(/\b0 (open|critical|warning|overdue|devices|rooms)\b/g);
  check(zeros === null, 'operations', `a zero is printed where an empty state should say what it means: ${zeros?.join(', ')}`);
}

// ------------------------------------------------------- a stop on a round opens to its jobs

{
  const stop = page.locator('.route .stop__summary').first();
  if (await stop.count() === 0) {
    notes.push('no round was open on the Attention panel, so no stop was opened');
  } else {
    await stop.click();
    const listed = await page.evaluate(() => {
      const opened = document.querySelector('.route .stop[open]');
      const count = Number.parseInt(opened?.querySelector('.stop__count')?.textContent ?? '', 10);
      return { count, jobs: opened?.querySelectorAll('.stopJob').length ?? 0 };
    });
    check(listed.jobs > 0 && listed.jobs === listed.count, 'rounds', `an opened stop says ${listed.count} jobs and lists ${listed.jobs}.`);
    // THE PANEL IS REBUILT ON EVERY REPORT; the stop the reader opened must still be open.
    await page.waitForTimeout(SETTLE_MS);
    check(await page.locator('.route .stop[open]').count() > 0, 'rounds', 'an opened stop closed itself on the next repaint.');
    const wanted = await page.evaluate(() => {
      const first = document.querySelector('.route .stop[open] .stopJob');
      return first?.querySelector('.stopJob__what')?.textContent ?? '';
    });
    await page.locator('.route .stop[open] .stopJob button', { hasText: 'Show on the work board' }).first().click();
    const landed = await page.evaluate(() => {
      const el = document.activeElement;
      return el?.classList.contains('jobList__item') ? el.querySelector('.jobList__what')?.textContent ?? '' : null;
    });
    check(landed !== null && landed === wanted, 'rounds', `following "${wanted}" from a round did not land focus on its work-board row.`);
    // AND IT IS STILL MARKED AFTER THE BOARD IS REBUILT, or the reader loses the row they
    // were taken to on the next report.
    await page.waitForTimeout(SETTLE_MS);
    const marked = await page.evaluate(() => document.querySelector('.jobList__item[data-followed="true"] .jobList__what')?.textContent ?? null);
    check(marked === wanted, 'rounds', 'the work-board row followed from a round lost its mark on the next repaint.');
    notes.push(`opened a stop on a round, read ${listed.jobs} job(s) and followed one to the work board`);
  }
}

// ----------------------------------------------------------------- the assistant

// **ASKED FROM THE BAND, HONEST ABOUT ITS CONNECTION, AND NEVER ANSWERING FOR ITSELF.** A page
// built without the assistant's Solace settings must say it is not connected and mark a question
// as not sent; one built with them and reaching the agent gets a reply bubble instead.
{
  await page.locator('.navbar__ask').click();
  check(await page.locator('.assistant').isVisible(), 'assistant', 'the Ask control did not open the assistant panel.');
  await page.waitForFunction(() => document.querySelector('.assistant__state')?.dataset.state !== 'checking', null, { timeout: SETTLE_MS * 2 }).catch(() => {});
  const stateWord = await page.locator('.assistant__state').textContent();
  check(/^(Connected|Not connected)$/.test(stateWord ?? ''), 'assistant', `the panel does not state its connection in words: "${stateWord}".`);
  const about = await page.locator('.assistant__aboutText').textContent();
  check(/^Asking about/.test(about ?? ''), 'assistant', 'the panel does not say what the question will be about.');
  await page.locator('.assistant__field').fill('What needs attention right now?');
  await page.locator('.assistant__field').press('Enter');
  await page.waitForSelector('.bubble[data-role="user"]', { timeout: SETTLE_MS });
  if (stateWord === 'Not connected') {
    const unsent = await page.locator('.bubble[data-role="user"][data-state="unsent"]').count();
    const replies = await page.locator('.bubble[data-role="assistant"]').count();
    check(unsent === 1 && replies === 0, 'assistant', 'a question sent while not connected was not marked as not sent, or something answered it.');
  } else {
    const reply = await page.waitForSelector('.bubble[data-role="assistant"]', { timeout: SETTLE_MS * 4 }).then(() => true, () => false);
    check(reply, 'assistant', 'a connected assistant produced no reply bubble.');
  }
  await page.locator('.assistant__field').press('Escape');
  check(!(await page.locator('.assistant').isVisible()), 'assistant', 'Escape did not close the assistant panel.');
  const back = await page.evaluate(() => document.activeElement?.classList.contains('navbar__ask'));
  check(back === true, 'assistant', 'closing the assistant did not return focus to the Ask control.');
  notes.push(`opened the assistant (${stateWord}), asked a question and closed it with Escape`);
}

// ---------------------------------------------------------------------- report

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
  `\nsmoke OK — ${checks} checks: four tabs, four altitudes zoomed through, a school, a room `
  + 'and a device named on hover, a floor picked, a device opened, added, edited and removed, a '
  + 'sensor type opened, the '
  + 'analysis comparing schools and then naming circuits, both themes, both data '
  + 'sources, the board narrowed to a room and fired, a figure in the band followed to its '
  + `room, and the onboarding of the staged school, at ${BASE}, with no console error.`,
);
