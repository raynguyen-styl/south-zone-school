/**
 * attribution.mjs — the licences are still discharged on screen, at every altitude.
 *
 * **TWO OF THE THREE SOURCES ON THESE SCREENS ARE LICENCE CONDITIONS, NOT COURTESIES.**
 * OpenStreetMap's ODbL requires attribution for the building footprints, and the Singapore
 * Open Data Licence requires it for anything published through data.gov.sg, which is where
 * the planning-area boundaries come from. The third — the school crests — is not openly
 * licensed at all, and naming MOE as their publisher is the minimum.
 *
 * Those obligations used to be discharged by a line of standing credits under the estate
 * map. That line came off the frame with the rest of the standing prose, and the attribution
 * moved into a control reachable at every altitude — which states MORE than the line did,
 * because the line named two of the three and appeared at one altitude only.
 *
 * **BUT A CONTROL CAN BE DELETED BY A LAYOUT DECISION AND A LINE CANNOT.** That is the
 * whole reason this gate exists. `qa/disclosure.mjs` proves the phrases survived bundling;
 * it cannot prove anybody can reach them. This one opens the control in a real browser, at
 * the estate, at a school and in a room, and reads what is actually on screen.
 *
 * It is deliberately an ARGUMENT rather than an assertion: it drives the product the way an
 * evaluator would, and a grep could not have replaced it — the phrases were in the bundle
 * throughout the afternoon the control was broken.
 */

import { chromium } from '@playwright/test';
import process from 'node:process';

const BASE = process.env.SZS_SMOKE_BASE ?? 'http://127.0.0.1:4173';

/**
 * What must be named, whatever altitude the reader is at.
 *
 * Each entry is the obligation rather than the wording, so an edit to the sentence does not
 * quietly become an edit to the licence.
 */
const REQUIRED = [
  ['the footprint source', 'OpenStreetMap'],
  ['the footprint licence', 'ODbL'],
  ['the boundary source', 'URA Master Plan 2019'],
  ['the crest source', 'MOE SchoolFinder'],
];

/** Where the reader might be when they ask. */
const ALTITUDES = [
  ['the island', '/'],
  ['a school', '/?school=gan-eng-seng-school'],
  ['a block', '/?school=gan-eng-seng-school&block=block-a'],
  ['a room', '/?school=gan-eng-seng-school&block=block-a&room=a1-01-corridor'],
];

const failures = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

for (const [where, url] of ALTITUDES) {
  await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
  await page.waitForTimeout(2500);

  // THE ATTRIBUTION IS A ROW IN THE SESSION MENU. It came off the frame as a standing
  // control at Ray's direction; the licence obligation moved rather than going away, and
  // this gate is what proves it is still one interaction from every altitude.
  const control = await page.$('.menu__credits > summary');
  if (!control) {
    failures.push(`${where}: there is no attribution row in the session menu at all`);
    continue;
  }

  // CLOSED UNTIL IT IS ASKED FOR, AND IT HAS TO ACTUALLY OPEN. A row that is present and
  // inert discharges nothing. The menu is opened by state, because `<details>` toggles.
  await page.evaluate(() => {
    const menu = document.querySelector('.menu');
    if (menu) menu.open = true;
  });
  await page.waitForTimeout(150);
  await control.click();
  await page.waitForTimeout(300);

  const text = await page.evaluate(() => {
    const body = document.querySelector('.menu__credits[open] .menu__creditsBody');
    return body ? body.innerText : '';
  });

  if (!text) {
    failures.push(`${where}: the attribution row is in the menu but opens nothing`);
    continue;
  }

  for (const [what, phrase] of REQUIRED) {
    if (!text.includes(phrase)) {
      failures.push(`${where}: ${what} is not named — expected "${phrase}"`);
    }
  }
}

// **AND THE GENERATED INTERIOR IS STILL LABELLED WITHOUT INTERACTION**, at every altitude
// that draws one. That one is not an attribution: it is the statement that the rooms inside
// a real outline were made up, which is rule 1 at the altitude where the made-up thing is
// drawn. It must not need a click.
for (const [where, url] of ALTITUDES.slice(1)) {
  await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const inline = await page.evaluate(() => document.body.innerText);
  if (!/representative arrangement/i.test(inline)) {
    failures.push(
      `${where}: the generated interior is not labelled as a representative arrangement `
      + 'without interaction',
    );
  }
}

await browser.close();

if (failures.length > 0) {
  console.error('\nattribution is no longer discharged on screen\n');
  for (const f of failures) console.error(`  ${f}`);
  console.error(
    '\nOpenStreetMap’s ODbL and the Singapore Open Data Licence both REQUIRE '
    + 'attribution. This is not a style rule and it cannot be dropped by a layout change.\n',
  );
  process.exit(1);
}

console.log(
  `attribution OK — ${REQUIRED.length} sources named at ${ALTITUDES.length} altitudes from the `
  + 'session menu, and the generated interior still says so without interaction.',
);
