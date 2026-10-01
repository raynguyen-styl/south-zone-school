/**
 * no-rendered-topics.mjs — the transport is not on the operator's screen.
 *
 * **THE ORDERING RULE INSIDE A TOPIC IS LOAD-BEARING; THE STRING IS NOT FURNITURE.** A topic
 * names its school and its building before it names its sensor type, and that is the reason
 * the whole estate can be consumed through `styl/fm/+/#` instead of through forty-eight
 * point-to-point integrations. An integrator will ask about it, so it stays checkable on
 * screen — in one place, inside a device's own detail, behind a disclosure labelled as
 * integration detail.
 *
 * What it stopped being is a column. It used to appear on the room panel, on every device
 * row, on the platform health table (now removed) and in the control board's target strip and firing log —
 * five operational surfaces, none of whose readers has any use for it. It also worked
 * against the argument it exists to support: an evaluator who sees the transport everywhere
 * reads a system that has leaked its plumbing into its interface, which is the opposite of
 * the claim that the taxonomy is the product.
 *
 * **THIS HAS TO BE A BROWSER GATE.** `no-topic-literals.mjs` proves no second module BUILDS
 * a topic; it cannot see what a module RENDERS, because the string is assembled correctly
 * and then printed. So this one opens the real screens and reads the document.
 */

import { chromium } from '@playwright/test';
import process from 'node:process';

// THE COMPOSE STACK BY DEFAULT (broker-fed-both-modes): Demo is served by the API now, so a static
// preview of dist/ with no API behind it can no longer show it.
const BASE = process.env.SZS_SMOKE_BASE ?? 'http://127.0.0.1:8300';

/** What a rendered topic looks like, wherever it has been printed. */
const TOPIC = /styl\/fm\//;

/** The surfaces a supervisor uses, none of which may print one. */
const SURFACES = [
  ['the island', '/'],
  ['a school', '/?school=gan-eng-seng-school'],
  ['a block', '/?school=gan-eng-seng-school&block=block-a'],
  ['a room', '/?school=gan-eng-seng-school&block=block-a&room=a1-01-corridor'],
  ['the installed device list', '/?tab=devices'],
  ['the sensor-type catalogue, with its contract closed', '/?tab=devices&panel=types'],
  ['the detail of one sensor type', '/?tab=devices&panel=types&inspect=washroom-air'],
  ['the work board', '/?tab=operations'],
  ['the analysis tab', '/?tab=analysis'],
  ['the control board', '/?school=gan-eng-seng-school&panel=board'],
];

const failures = [];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });

for (const [where, url] of SURFACES) {
  await page.goto(`${BASE}${url}`, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  const text = await page.evaluate(() => document.body.innerText);
  if (TOPIC.test(text)) {
    const sample = text.match(/styl\/fm\/\S*/)?.[0] ?? '';
    failures.push(`${where} prints a topic: ${sample}`);
  }
}

// --- and the control board after it has fired, so its log has a row to check ---------
await page.goto(`${BASE}/?school=gan-eng-seng-school&panel=board`, { waitUntil: 'load' });
await page.waitForTimeout(2500);
const tile = await page.$('.board__group[data-working="true"] .tile:not([disabled])');
if (tile) {
  await tile.click();
  await page.waitForTimeout(600);
}
const boardText = await page.evaluate(() => document.body.innerText);
if (TOPIC.test(boardText)) {
  failures.push(`the control board's log prints a topic: ${boardText.match(/styl\/fm\/\S*/)?.[0]}`);
}

// --- THE ONE PLACE IT MUST STILL BE REACHABLE -----------------------------------
//
// Closed by default, rather than absent, because a technical evaluator has to be able to
// check the ordering rule without asking us. A product that hides its topic format has
// something to hide. It is the CONTRACT that is shown — the pattern with its segments named
// — once, at the head of the sensor-type catalogue, the sheet an integrator reads. The
// per-device copy came off at Ray's direction; every device's topic is this pattern with its
// identifiers filled in, so the pattern once verifies what a hundred topics did.
await page.goto(`${BASE}/?tab=devices&panel=types`, { waitUntil: 'load' });
await page.waitForTimeout(2500);
const disclosure = await page.$('.typeCatalogue__contract > summary');
if (!disclosure) {
  failures.push('the sensor-type catalogue carries no topic-contract disclosure, so the ordering rule cannot be verified on screen at all');
} else {
  const beforeOpening = await page.evaluate(() => document.body.innerText);
  if (TOPIC.test(beforeOpening)) {
    failures.push('the topic-contract disclosure is open before it was asked for');
  }

  await disclosure.click();
  await page.waitForTimeout(400);
  const afterOpening = await page.evaluate(() => document.body.innerText);
  if (!TOPIC.test(afterOpening)) {
    failures.push(
      'the topic-contract disclosure does not carry the pattern, so the ordering rule cannot '
      + 'be verified on screen at all',
    );
  } else {
    // AND IT IS THE CONTRACT: school and building before the type.
    const pattern = afterOpening.match(/styl\/fm\/\S*/)?.[0] ?? '';
    const segments = pattern.split('/');
    const school = segments.indexOf('{schoolId}');
    const building = segments.indexOf('{buildingId}');
    const type = segments.indexOf('{type}');
    if (!(school === 2 && building === 3 && type === segments.length - 1 && segments[type - 1] === 'sensor')) {
      failures.push(`the pattern shown does not name school and building before the type: ${pattern}`);
    }
    if (!/\+\/#/.test(afterOpening)) {
      failures.push('the disclosure does not name the wildcard the portfolio subscribes with');
    }
    if (!/[Pp]ayload/.test(afterOpening)) {
      failures.push('the disclosure does not state the payload shape');
    }
  }
}

await browser.close();

if (failures.length > 0) {
  console.error('\nthe transport is on the operator’s screen\n');
  for (const f of failures) console.error(`  ${f}`);
  console.error(
    '\nA topic belongs in one place: the integration disclosure inside a device’s '
    + 'detail, closed until it is asked for. Everywhere else it is the implementation '
    + 'rendered as furniture.\n',
  );
  process.exit(1);
}

console.log(
  `no-rendered-topics OK — ${SURFACES.length} operator surfaces, the control board among them, print `
  + 'no topic, and the topic-contract disclosure on the type catalogue still states the pattern '
  + 'with school and building before the type.',
);
