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
 * row, on the platform health table and in the control board's target strip and firing log —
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

const BASE = process.env.SZS_SMOKE_BASE ?? 'http://127.0.0.1:4173';

/** What a rendered topic looks like, wherever it has been printed. */
const TOPIC = /styl\/fm\//;

/** The surfaces a supervisor uses, none of which may print one. */
const SURFACES = [
  ['the estate', '/'],
  ['a school', '/?school=gan-eng-seng-school'],
  ['a section', '/?school=gan-eng-seng-school&block=block-a'],
  ['the installed device list', '/?tab=devices'],
  ['the platform health table', '/?tab=devices&panel=health'],
  ['the work board', '/?tab=operations'],
  ['the analysis tab', '/?tab=analysis'],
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

// --- and the control board, which is a drawer rather than an address -------------
await page.goto(`${BASE}/?school=gan-eng-seng-school`, { waitUntil: 'load' });
await page.waitForTimeout(2500);
// The board is a menu item now, and `<details>` toggles — so the menu is opened by state
// rather than by clicking its summary, which would close it on a second pass.
await page.evaluate(() => {
  const menu = document.querySelector('.menu');
  if (menu) menu.open = true;
});
await page.waitForTimeout(250);
await page.click('.boardButton');
await page.waitForTimeout(800);
// Fire something, so the log has a row in it to check.
const tile = await page.$('.board__group[data-working="true"] .tile:not([disabled])');
if (tile) {
  await tile.click();
  await page.waitForTimeout(600);
}
const boardText = await page.evaluate(() => document.body.innerText);
if (TOPIC.test(boardText)) {
  failures.push(`the control board prints a topic: ${boardText.match(/styl\/fm\/\S*/)?.[0]}`);
}

// --- THE ONE PLACE IT MUST STILL BE REACHABLE -----------------------------------
//
// Closed by default, rather than absent, because a technical evaluator has to be able to
// check the ordering rule without asking us. A product that hides its topic format has
// something to hide.
// Navigated rather than addressed, because a room id guessed in a gate is a gate that
// fails when the package changes rather than when the product does.
await page.goto(`${BASE}/?school=gan-eng-seng-school&block=block-a`, { waitUntil: 'load' });
await page.waitForTimeout(3000);
await page.click('.roomList li .roomList__button');
await page.waitForTimeout(3000);
let inspect = await page.$('.deviceList li .inspectButton');
if (!inspect) {
  // The first room in a section may be one the package did not instrument. Walk on until a
  // room with a device is found, rather than declaring the product broken.
  await page.goBack();
  await page.waitForTimeout(2000);
  const rooms = await page.$$('.roomList li .roomList__button');
  for (const room of rooms.slice(0, 6)) {
    await room.click();
    await page.waitForTimeout(2500);
    inspect = await page.$('.deviceList li .inspectButton');
    if (inspect) break;
    await page.goBack();
    await page.waitForTimeout(1500);
  }
}
if (!inspect) {
  failures.push('a device cannot be inspected, so its topic is not reachable at all');
} else {
  await inspect.click();
  await page.waitForTimeout(800);

  const beforeOpening = await page.evaluate(() => document.body.innerText);
  if (TOPIC.test(beforeOpening)) {
    failures.push('the integration disclosure is open before it was asked for');
  }

  await page.click('.detail__integration summary');
  await page.waitForTimeout(400);
  const afterOpening = await page.evaluate(() => document.body.innerText);
  if (!TOPIC.test(afterOpening)) {
    failures.push(
      'the integration disclosure does not carry the topic, so the ordering rule cannot be '
      + 'verified on screen at all',
    );
  } else {
    // AND IT IS A TOPIC THE CONTRACT WOULD RECOGNISE: school and building before the type.
    const topic = afterOpening.match(/styl\/fm\/\S*/)?.[0] ?? '';
    const segments = topic.split('/');
    if (segments.length < 7 || segments[5] !== 'sensor') {
      failures.push(`the disclosed topic does not match the contract: ${topic}`);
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
  `no-rendered-topics OK — ${SURFACES.length} operator surfaces and the control board print `
  + 'no topic, and the integration disclosure still carries one that matches the contract.',
);
