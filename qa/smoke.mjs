/**
 * smoke.mjs — boot it and look at it. Task 7.4.
 *
 * CLAUDE.md rule 6: a green build is not a working system. Every other gate in `qa/`
 * reads source text; this one starts the application in a real browser and checks the
 * five things a presenter would notice within ten seconds of the room going quiet.
 *
 *   1. the shell boots at all
 *   2. the band renders its QUIET state in words, not as an empty strip
 *   3. `T` cycles dark to light to system, and system resolves rather than going white
 *   4. every rail section is reachable from the keyboard
 *   5. the focus ring is actually visible, in both themes
 *
 * It is NOT wired into `npm run verify`, because it needs a browser binary and a dev
 * server and a verify run that needs the network is a verify run people stop running.
 * `npm run smoke` is the command; run it before every rehearsal.
 */

import { spawn } from 'node:child_process';
import { join } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PORT = 4179;
const BASE = `http://127.0.0.1:${PORT}`;

/** @type {Array<{name: string, ok: boolean, detail: string}>} */
const results = [];

/**
 * Records one check.
 * @param {string} name what was checked
 * @param {boolean} ok whether it held
 * @param {string} [detail] what was observed
 * @returns {void}
 */
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
}

/**
 * Waits for the dev server to answer.
 * @param {string} url the URL
 * @param {number} tries how many attempts
 * @returns {Promise<boolean>} whether it came up
 */
async function waitForServer(url, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => { setTimeout(r, 500); });
  }
  return false;
}

/** @returns {Promise<void>} */
async function main() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    console.error(
      '\nplaywright is not installed.\n\n'
      + '  npm i -D playwright && npx playwright install chromium\n\n'
      + 'This gate boots a real browser on purpose. It is not skipped when the browser '
      + 'is missing, because a skipped smoke test reports success for a page nobody '
      + 'opened.\n',
    );
    process.exit(1);
    return;
  }

  // Spawned as `node node_modules/vite/bin/vite.js`, not as `npx vite`. On Windows the
  // latter is a .cmd shim, and spawning a shim without a shell fails with EINVAL on
  // current Node — while spawning it *with* a shell puts the arguments through cmd.exe
  // quoting rules. Running the JS entry point directly avoids both.
  const server = spawn(
    process.execPath,
    [
      join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'),
      '--port', String(PORT), '--strictPort', '--host', '127.0.0.1',
    ],
    { cwd: ROOT, stdio: 'ignore' },
  );

  let browser;
  try {
    const up = await waitForServer(BASE);
    if (!up) throw new Error(`dev server did not answer on ${BASE}`);

    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

    /** @type {string[]} */
    const consoleErrors = [];
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });

    await page.goto(BASE, { waitUntil: 'networkidle' });

    // 1 — the shell boots.
    const regions = await page.evaluate(() => ({
      header: !!document.querySelector('.shell__header'),
      rail: !!document.querySelector('.shell__rail'),
      band: !!document.querySelector('.shell__band'),
      view: !!document.querySelector('.shell__view'),
      status: !!document.querySelector('.shell__status'),
    }));
    const missing = Object.entries(regions).filter(([, v]) => !v).map(([k]) => k);
    check('shell renders all five regions', missing.length === 0, missing.join(', '));
    check('no console errors on boot', consoleErrors.length === 0, consoleErrors.join(' | '));

    // 2 — the band's quiet state is words, and the band holds its height.
    const band = await page.evaluate(() => {
      const el = document.querySelector('.alert-band');
      const quiet = el?.querySelector('.alert-band__quiet');
      return {
        state: el?.getAttribute('data-state') ?? '',
        text: quiet?.textContent?.trim() ?? '',
        height: el ? Math.round(el.getBoundingClientRect().height) : 0,
      };
    });
    check('band is in its quiet state', band.state === 'quiet', band.state);
    check('quiet state says so in words', band.text.length > 10, band.text);
    check('band holds reserved height while quiet', band.height >= 40, `${band.height}px`);

    // 3 — the disclosure is on screen without being asked for.
    const disclosure = await page.textContent('.status-field--disclosure');
    check(
      'simulation disclosure visible at rest',
      (disclosure ?? '').includes('no sensor is installed'),
      (disclosure ?? '').trim(),
    );

    // 4 — T cycles three themes, and system resolves rather than going white.
    /** @returns {Promise<{attr: string|null, bg: string, label: string}>} */
    const themeState = () => page.evaluate(() => ({
      attr: document.documentElement.getAttribute('data-theme'),
      bg: getComputedStyle(document.body).backgroundColor,
      label: document.querySelector('.status-field--theme .status-field__value')
        ?.textContent?.trim() ?? '',
    }));

    const seen = [await themeState()];
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('t');
      await page.waitForTimeout(80);
      seen.push(await themeState());
    }
    check('T starts on dark', seen[0].attr === 'dark', String(seen[0].attr));
    check('T reaches light', seen[1].attr === 'light', String(seen[1].attr));
    check(
      'T reaches system, and system removes the attribute',
      seen[2].attr === null,
      String(seen[2].attr),
    );
    check(
      'system resolves to a real theme in the label',
      /SYSTEM \((?:DARK|LIGHT)\)/.test(seen[2].label),
      seen[2].label,
    );
    check('T cycles back to dark', seen[3].attr === 'dark', String(seen[3].attr));
    check(
      'each theme paints a different background',
      seen[0].bg !== seen[1].bg,
      `${seen[0].bg} vs ${seen[1].bg}`,
    );

    // 5 — every rail section is reachable from the keyboard.
    const sectionIds = await page.evaluate(
      () => [...document.querySelectorAll('.rail__item')].map((b) => b.dataset.section),
    );
    check('rail declares its sections', sectionIds.length >= 5, sectionIds.join(', '));

    /** @type {string[]} */
    const reached = [];
    await page.evaluate(() => document.body.focus());
    for (let i = 0; i < 40 && reached.length < sectionIds.length; i += 1) {
      await page.keyboard.press('Tab');
      const id = await page.evaluate(
        () => document.activeElement?.dataset?.section ?? null,
      );
      if (id && !reached.includes(id)) reached.push(id);
    }
    const unreachable = sectionIds.filter((id) => !reached.includes(id));
    check(
      'every rail section is reachable by Tab',
      unreachable.length === 0,
      unreachable.join(', '),
    );

    // Activation by keyboard, not only by pointer.
    await page.keyboard.press('Enter');
    const active = await page.evaluate(
      () => document.querySelector('.rail__item[data-active="true"]')?.dataset?.section ?? '',
    );
    check('Enter activates the focused section', active.length > 0, active);

    // 6 — the focus ring is visible in BOTH themes. The whole case for shipping two
    // palettes is a room we have not seen; an invisible ring in one of them is the
    // failure that case cannot survive.
    for (const t of ['dark', 'light']) {
      await page.evaluate((v) => document.documentElement.setAttribute('data-theme', v), t);
      await page.focus('.rail__item');
      const ring = await page.evaluate(() => {
        const el = document.querySelector('.rail__item');
        if (!el) return { width: '0px', color: '' };
        const s = getComputedStyle(el);
        return { width: s.outlineWidth, color: s.outlineColor };
      });
      check(
        `focus ring has width in ${t} theme`,
        Number.parseFloat(ring.width) >= 2,
        `${ring.width} ${ring.color}`,
      );
    }
  } finally {
    await browser?.close();
    server.kill();
  }

  const failed = results.filter((r) => !r.ok);
  for (const r of results) {
    console.log(`${r.ok ? '  ok  ' : '  FAIL'}  ${r.name}${r.detail ? `  — ${r.detail}` : ''}`);
  }
  console.log('');
  if (failed.length > 0) {
    console.error(`smoke FAILED — ${failed.length} of ${results.length} checks\n`);
    process.exit(1);
  }
  console.log(`smoke OK — ${results.length} checks against a real browser.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
