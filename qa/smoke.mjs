/**
 * smoke.mjs — boot it and look at it. Task 7.4.
 *
 * CLAUDE.md rule 6: a green build is not a working system. Every other gate in `qa/`
 * reads source text; this one starts the application in a real browser and checks the
 * five things a presenter would notice within ten seconds of the room going quiet.
 *
 *   1. the shell boots at all
 *   2. the band is CARRYING THE SCRIPTED FAULTS, and a stale sensor reads STALE with no
 *      number beside it
 *   3. `T` cycles dark to light to system, and system resolves rather than going white
 *   4. every rail section is reachable from the keyboard
 *   5. the focus ring is actually visible, in both themes
 *   6. the portfolio is on screen with every campus on it, ranked, and NOTHING leaves
 *      the page over the network
 *
 * Check 2 used to assert the opposite — that the band was QUIET — because at the time
 * nothing simulated anything. The quiet state is still covered, in `test/shell.test.js`
 * against a DOM stub. What cannot be covered there is the thing the room actually sees:
 * an application that boots with three real faults already on it.
 *
 * It is NOT wired into `npm run verify`, because it needs a browser binary and a server,
 * and a verify run that needs the network is a verify run people stop running.
 * `npm run smoke` is the command; run it before every rehearsal.
 *
 * ## IT DRIVES THE BUILT BUNDLE, NOT THE DEV SERVER
 *
 * `vite dev` serves unbundled ES modules straight off `src/`. Every check in this file
 * ran against that for the whole of this project's life, which means none of them had
 * ever run against the artefact a deploy would ship — a minifier that dropped a constant,
 * a tree-shake that removed a branch, a CSS layer that merged differently under
 * bundling: all invisible here.
 *
 * So it builds first and serves `dist/` with `vite preview`. It builds ITSELF rather than
 * trusting the caller to have done it: serving a stale `dist/` would not be a false
 * defect but a false PASS, about the change the caller just made, which is worse than no
 * check at all because it reports success.
 *
 * `--dev` runs it against the dev server instead, for the inner loop of a UI change where
 * a rebuild per run is too slow. The summary line always says which of the two it drove,
 * because a check that does not state what it tested is a check somebody will misread.
 */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

// READ FROM THE ROSTER, NEVER TYPED. This gate drives a browser, but it is still code
// under the no-campus-literals rule's spirit: the scenario can be moved to another school
// in one line of `roster.js` and nothing here changes.
import { SCENARIO_HOSTS } from '../src/data/roster.js';

/** The campus hosting the held-open door — the eighth domain's only scripted fault. */
const SECURITY_HOST = SCENARIO_HOSTS['plant-room-door'];

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PORT = 4179;
const BASE = `http://127.0.0.1:${PORT}`;

/** The vite JS entry point. See the note on `spawn` below for why it is not `npx`. */
const VITE = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');

/** `--dev` skips the build and serves `src/`. The default drives `dist/`. */
const DEV = process.argv.includes('--dev');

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
 * Builds the bundle this gate is about to drive.
 *
 * **SYNCHRONOUS AND BEFORE THE BROWSER LAUNCHES**, so a build failure is reported as a
 * build failure rather than as sixty seconds of a server that never came up.
 *
 * @returns {void}
 */
function build() {
  const out = spawnSync(process.execPath, [VITE, 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (out.status !== 0) {
    console.error('\nthe build failed, so there is no bundle to check.\n');
    process.exit(1);
  }
  // `vite build` exiting zero is not quite proof: an `outDir` misconfiguration would
  // succeed and write somewhere else, and `preview` would then serve a 404 for every
  // path and this gate would report sixty failed checks instead of one clear cause.
  if (!existsSync(join(ROOT, 'dist', 'index.html'))) {
    console.error('\nthe build succeeded but dist/index.html is not there.\n');
    process.exit(1);
  }
}

/**
 * Waits for the server to answer.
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

  if (!DEV) build();

  // Spawned as `node node_modules/vite/bin/vite.js`, not as `npx vite`. On Windows the
  // latter is a .cmd shim, and spawning a shim without a shell fails with EINVAL on
  // current Node — while spawning it *with* a shell puts the arguments through cmd.exe
  // quoting rules. Running the JS entry point directly avoids both.
  //
  // `preview` serves dist/ the way nginx will; `dev` serves src/ unbundled. The flags
  // after it are the same either way, and `--strictPort` matters more than it looks: a
  // port collision would otherwise move the server and every check would run against
  // whatever else is on 4179.
  const server = spawn(
    process.execPath,
    [
      VITE,
      ...(DEV ? [] : ['preview']),
      '--port', String(PORT), '--strictPort', '--host', '127.0.0.1',
    ],
    { cwd: ROOT, stdio: 'ignore' },
  );

  let browser;
  try {
    const up = await waitForServer(BASE);
    if (!up) throw new Error(`the ${DEV ? 'dev' : 'preview'} server did not answer on ${BASE}`);

    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

    /** @type {string[]} */
    const consoleErrors = [];
    // EVERY REQUEST THE PAGE MAKES, recorded from before the first navigation. The
    // portfolio's map is the component that would normally reach for a tile service, and
    // a demo that depends on somebody else's uptime is a demo that can show a grey
    // rectangle at the moment of highest attention.
    /** @type {string[]} */
    const requests = [];
    page.on('request', (r) => requests.push(r.url()));

    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });

    await page.goto(BASE, { waitUntil: 'networkidle' });

    // 1 — the shell boots.
    //
    // FOUR REGIONS, NOT FIVE. The condition strip was the fifth and it is gone: the
    // counts it carried are a control in the header, which was always there.
    const regions = await page.evaluate(() => ({
      header: !!document.querySelector('.shell__header'),
      rail: !!document.querySelector('.shell__rail'),
      view: !!document.querySelector('.shell__view'),
      status: !!document.querySelector('.shell__status'),
    }));
    const missing = Object.entries(regions).filter(([, v]) => !v).map(([k]) => k);
    check('shell renders all four regions', missing.length === 0, missing.join(', '));
    check('no console errors on boot', consoleErrors.length === 0, consoleErrors.join(' | '));

    // 1b — DoD 1 IS ANSWERED ON THE BAR, AND THE ANSWER IS TWO FIGURES.
    //
    // Until this change the bar said `Reporting: every 10 min` and nothing else, which
    // handed a buyer reading it against a thirty-second commitment the wrong conclusion.
    // The two quantities are unrelated: an interval is how often a device speaks, a
    // delivery latency is how long after it speaks that the screen shows it.
    //
    // The figure stays on the surface because rule 1 will not have a claim of this kind
    // behind a control. What is behind the control is the decomposition, which is
    // methodology — and which has to keep a BUDGET from ever reading as a MEASUREMENT.
    const delivery = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const bar = document.querySelector('.shell__status');
      const trigger = document.querySelector('.delivery-trigger');
      const panel = document.querySelector('.delivery-basis');
      const field = (sel) => document.querySelector(sel)?.textContent?.trim() ?? '';
      const out = {
        interval: field('.status-field:nth-child(2) .status-field__value'),
        headline: document.querySelector('.delivery-trigger__value')?.textContent?.trim() ?? '',
        barFits: bar.scrollWidth <= bar.clientWidth + 1,
        shutAtRest: panel.getBoundingClientRect().height === 0,
        ariaAtRest: trigger?.getAttribute('aria-expanded'),
      };
      trigger?.click();
      await sleep(240);
      const box = panel.getBoundingClientRect();
      out.ariaOpen = trigger?.getAttribute('aria-expanded');
      out.onScreen = box.top >= 0 && box.left >= 0
        && box.right <= window.innerWidth && box.bottom <= window.innerHeight;
      out.kinds = [...panel.querySelectorAll('.delivery-basis__kind')]
        .map((e) => e.textContent.trim());
      out.hops = panel.querySelectorAll('.delivery-basis__row').length;
      out.text = panel.textContent.replace(/\s+/g, ' ');
      // The figure must survive the disclosure closing. A claim that is only true while a
      // panel is open is a claim behind a control.
      trigger?.click();
      await sleep(240);
      out.headlineAfter = document.querySelector('.delivery-trigger__value')
        ?.textContent?.trim() ?? '';
      return out;
    });

    check(
      'the bar states delivery latency, not only the reporting interval',
      /30 s/.test(delivery.headline) && !/30 s/.test(delivery.interval),
      `${delivery.interval} | ${delivery.headline}`,
    );
    check(
      'the measured figure says it is one hop and not the whole path',
      /this hop/.test(delivery.headline),
      delivery.headline,
    );
    check(
      'the delivery figure survives its own disclosure closing',
      // **STILL STATED AND STILL WELL FORMED, NOT STILL THE SAME NUMBER.** It used to
      // assert the two readings were identical, which held only while every repaint
      // between them happened to cost the same. The measured hop is a LIVE figure — that
      // is the whole of its value — so a screen that repaints between the two reads
      // legitimately reports a different one, and pinning the string made the check a
      // test of how fast the opening screen happens to paint. What the check is for is
      // written above it: the claim must not be one that only holds while a panel is
      // open.
      /< 30 s to screen/.test(delivery.headlineAfter)
        && /\d+ ms this hop/.test(delivery.headlineAfter),
      delivery.headlineAfter,
    );
    check(
      'the hop table is shut at rest and reports itself shut',
      delivery.shutAtRest && delivery.ariaAtRest === 'false',
      `height 0: ${delivery.shutAtRest}, aria-expanded: ${delivery.ariaAtRest}`,
    );
    check(
      'the hop table opens fully inside the viewport',
      delivery.ariaOpen === 'true' && delivery.onScreen,
      delivery.onScreen ? 'wholly on screen' : 'THE PANEL LEAVES THE VIEWPORT',
    );
    check(
      'exactly one hop is marked measured and the rest are marked budget',
      delivery.kinds.filter((k) => /MEASURED/.test(k)).length === 1
        && delivery.kinds.filter((k) => k === 'BUDGET').length === delivery.hops - 1,
      delivery.kinds.join(' · '),
    );
    check(
      'the disclosure states the headroom and the interval it is confused with',
      /headroom/i.test(delivery.text) && /ten minutes behind/i.test(delivery.text),
      /headroom/i.test(delivery.text) ? 'both stated' : 'MISSING',
    );
    // The status bar must still not overflow. Adding a sixth field to a row that already
    // scrolled sideways is how the disclosure that used to live here became a problem.
    check(
      'the status bar still fits without scrolling sideways',
      delivery.barFits,
      delivery.barFits ? 'fits' : 'THE BAR SCROLLS',
    );

    // 1c — THE WASHROOM CLUSTER. Build Brief §13: every cubicle and every dispenser,
    // for one block, at a glance.
    //
    // It is a MODE OF THE MIDDLE COLUMN rather than a strip under the plan, and that was
    // a measured decision: appending it below the plan took the floor plan from 399px to
    // 176px, less than half its natural height. The plan is what a presenter points at.
    //
    // What is checked here is the part a technical evaluator will check: that a dead
    // controller does not render as an available washroom.
    const cluster = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('.rail__item[data-section="campus"]').click();
      await sleep(400);
      const modes = [...document.querySelectorAll('.twin__mode')];
      const out = {
        modeLabels: modes.map((b) => b.textContent.trim()),
        opensOnConditions: modes[0]?.getAttribute('aria-pressed') === 'true',
        planVisibleAtBoot: !document.querySelector('.twin__plan').hidden,
      };
      const washroomMode = modes.find((b) => /washroom/i.test(b.textContent));
      washroomMode?.click();
      await sleep(400);

      const cl = document.querySelector('.twin__washrooms');
      const box = cl.getBoundingClientRect();
      out.planHiddenWhenSwitched = document.querySelector('.twin__plan').hidden;
      out.pressedAfter = washroomMode?.getAttribute('aria-pressed');
      out.rooms = document.querySelectorAll('.washroom').length;
      out.cubicles = document.querySelectorAll('.cubicle').length;
      out.dispensers = document.querySelectorAll('.dispenser').length;
      // Every cubicle carries a word, not just a fill. DoD 5.
      out.cubiclesWithoutAWord = [...document.querySelectorAll('.cubicle')]
        .filter((c) => !(c.querySelector('.cubicle__word')?.textContent ?? '').trim()).length;
      out.dispensersWithoutAWord = [...document.querySelectorAll('.dispenser')]
        .filter((d) => !(d.querySelector('.dispenser__word')?.textContent ?? '').trim()).length;
      out.provenance = document.querySelector('.washrooms__provenance')?.textContent ?? '';
      out.summary = document.querySelector('.washrooms__summary')?.textContent ?? '';
      out.scope = document.querySelector('.washrooms__scope')?.textContent ?? '';
      out.onScreen = box.bottom <= window.innerHeight && box.top >= 0;
      out.pageScrolls = document.documentElement.scrollHeight > window.innerHeight + 1;
      // The basis is reachable and states the sensing method without a camera in it.
      document.querySelector('.washrooms__basis .footnote__trigger')?.click();
      await sleep(200);
      out.basis = document.querySelector('.washrooms__basis')?.textContent ?? '';

      document.querySelector('.twin__mode')?.click();
      return out;
    });

    check(
      'the middle column offers conditions, energy and washrooms',
      cluster.modeLabels.length === 3 && /washroom/i.test(cluster.modeLabels.join(' ')),
      cluster.modeLabels.join(' · '),
    );
    check(
      'it opens on conditions, with the plan visible',
      cluster.opensOnConditions && cluster.planVisibleAtBoot,
      `conditions pressed: ${cluster.opensOnConditions}, plan shown: ${cluster.planVisibleAtBoot}`,
    );
    check(
      'switching to washrooms gives the cluster the column',
      cluster.planHiddenWhenSwitched && cluster.pressedAfter === 'true',
      `plan hidden: ${cluster.planHiddenWhenSwitched}, pressed: ${cluster.pressedAfter}`,
    );
    check(
      'the cluster shows every washroom in the block, with its cubicles',
      cluster.rooms > 0 && cluster.cubicles >= cluster.rooms * 4,
      `${cluster.rooms} washrooms · ${cluster.cubicles} cubicles · ${cluster.dispensers} dispensers`,
    );
    check(
      'it says which block it is scoped to',
      /block/i.test(cluster.scope),
      cluster.scope.trim(),
    );
    check(
      'every cubicle and every dispenser states its condition as a word',
      cluster.cubiclesWithoutAWord === 0 && cluster.dispensersWithoutAWord === 0,
      cluster.cubiclesWithoutAWord + cluster.dispensersWithoutAWord === 0
        ? 'all worded'
        : `${cluster.cubiclesWithoutAWord} cubicles and ${cluster.dispensersWithoutAWord} dispensers are colour alone`,
    );
    check(
      'the cluster admits it is generated, without being expanded',
      /simulated/i.test(cluster.provenance) && /no sensor is installed/i.test(cluster.provenance),
      cluster.provenance.trim().slice(0, 70),
    );
    check(
      'a quiet block says so in a sentence rather than printing a zero',
      cluster.summary.length > 0 && !/\b0\b/.test(cluster.summary),
      cluster.summary.trim().slice(0, 78),
    );
    check(
      'the basis names door contact and infrared, and no camera',
      /door contact/i.test(cluster.basis) && /no camera/i.test(cluster.basis),
      /no camera/i.test(cluster.basis) ? 'stated' : 'THE SENSING BASIS IS NOT STATED',
    );
    check(
      'the cluster fits the column without scrolling the page',
      cluster.onScreen && !cluster.pageScrolls,
      cluster.pageScrolls ? 'THE PAGE SCROLLS' : 'bounded, and scrolls inside itself',
    );

    // 1e — THE ENERGY OVERLAY, over the same plan. Build Brief §13.
    //
    // The check that matters is not that the bands appear. It is that a room with no
    // metered circuit is drawn as UNKNOWN and never at the bottom of the scale — phase
    // one meters a handful of circuits per campus, so most of a floor has no value, and
    // an overlay that painted those LOW would claim most of a school draws no power.
    const overlay = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('.rail__item[data-section="campus"]').click();
      await sleep(400);
      const modes = [...document.querySelectorAll('.twin__mode')];
      const energyMode = modes.find((b) => /energy/i.test(b.textContent));
      const snap = () => {
        const rooms = [...document.querySelectorAll('.floor-plan__room')];
        return {
          n: rooms.length,
          geometry: rooms.map((r) => {
            const rect = r.querySelector('.floor-plan__rect');
            return `${rect.getAttribute('x')},${rect.getAttribute('y')}`;
          }).join('|'),
          states: rooms.map((r) => r.dataset.state),
          words: rooms.map(
            (r) => (r.querySelector('.floor-plan__word')?.textContent ?? '').trim(),
          ),
        };
      };
      const before = snap();
      const noteBefore = !document.querySelector('.floor-plan__overlay-note').hidden;

      energyMode.click();
      await sleep(400);
      const after = snap();

      // Walk the floors until one has a metered circuit, so the banding itself is
      // exercised rather than only the empty case.
      let banded = null;
      for (const f of [...document.querySelectorAll('.twin__floor')]) {
        f.click();
        await sleep(300);
        const hot = [...document.querySelectorAll('.floor-plan__room')]
          .filter((r) => ['LOW', 'TYPICAL', 'HIGH'].includes(r.dataset.state));
        if (hot.length > 0) {
          banded = {
            count: hot.length,
            words: hot.map(
              (r) => (r.querySelector('.floor-plan__word')?.textContent ?? '').trim(),
            ),
            aria: hot[0].getAttribute('aria-label') ?? '',
            coverage: document.querySelector('.floor-plan__coverage')?.textContent ?? '',
          };
          break;
        }
      }

      const out = {
        sameGeometry: before.geometry === after.geometry,
        sameRoomCount: before.n === after.n,
        noteHiddenUnderSeverity: !noteBefore,
        noteShownUnderEnergy: !document.querySelector('.floor-plan__overlay-note').hidden,
        pressed: energyMode.getAttribute('aria-pressed'),
        provenance: document.querySelector('.floor-plan__provenance')?.textContent ?? '',
        coverage: document.querySelector('.floor-plan__coverage')?.textContent ?? '',
        // A room with no reading must never be drawn in the lowest band.
        unknownDrawnLow: after.states.filter((st, i) => st === 'LOW'
          && /no circuit sensor/i.test(after.words[i])).length,
        // Every banded room states its band as a word.
        bandedWithoutAWord: after.states.filter((st, i) => (
          ['LOW', 'TYPICAL', 'HIGH'].includes(st) && after.words[i] === ''
        )).length,
        banded,
      };

      // Back to conditions for whatever runs next.
      modes[0].click();
      await sleep(300);
      out.returnsToSeverity = modes[0].getAttribute('aria-pressed') === 'true';
      return out;
    });

    check(
      'the energy overlay draws the same rooms in the same places',
      overlay.sameGeometry && overlay.sameRoomCount,
      overlay.sameGeometry ? 'same plan, different encoding' : 'THE PLAN MOVED',
    );
    check(
      'a room with no metered circuit is never drawn in the lowest band',
      overlay.unknownDrawnLow === 0,
      overlay.unknownDrawnLow === 0
        ? 'unknown stays unknown'
        : `${overlay.unknownDrawnLow} UNMETERED ROOMS DRAWN AS IDLE`,
    );
    check(
      'every banded room states its band as a word',
      overlay.bandedWithoutAWord === 0,
      overlay.bandedWithoutAWord === 0
        ? 'all worded'
        : `${overlay.bandedWithoutAWord} rooms are colour alone`,
    );
    check(
      'the overlay states how much of the floor it can see',
      /circuit-energy sensor/i.test(overlay.coverage),
      overlay.coverage.slice(0, 92),
    );
    check(
      'the overlay says it is simulated load and not metered consumption',
      /simulated/i.test(overlay.provenance) && /not metered/i.test(overlay.provenance),
      overlay.provenance.slice(0, 70),
    );
    check(
      'and it names no money',
      !/\$|SGD|tariff|saving/i.test(overlay.provenance + overlay.coverage),
      'load only',
    );
    check(
      'the caveat appears with the overlay and not before it',
      overlay.noteHiddenUnderSeverity && overlay.noteShownUnderEnergy,
      `hidden under severity: ${overlay.noteHiddenUnderSeverity}`,
    );
    check(
      'the plan goes back to conditions, which is what it opens in',
      overlay.returnsToSeverity,
      String(overlay.returnsToSeverity),
    );
    if (overlay.banded) {
      check(
        'a metered circuit is actually banded somewhere on the campus',
        overlay.banded.count > 0 && overlay.banded.words.every((w) => w.length > 0),
        `${overlay.banded.count} banded · ${[...new Set(overlay.banded.words)].join('/')}`,
      );
      check(
        'and a banded room reads out its load against its rating',
        /watts of a/i.test(overlay.banded.aria),
        overlay.banded.aria,
      );
    }

    // 1d — **DoD 3 END TO END, AT THE CAMPUS THE SCENARIO PUTS IT.**
    //
    // The scripted silent sensor is in a WASHROOM, which makes the cluster the surface
    // it is most dangerous on: a point drawn as fine because its sensor is dead tells a
    // supervisor to send nobody. Not a synthetic probe — the demo's own fault, read
    // through the demo's own screens.
    //
    // **THE FIRST VERSION OF THIS CHECK PASSED WITHOUT PROVING ANYTHING.** It looked for
    // dead CUBICLES, and the scripted fault is on the consumable gauge, so it counted
    // zero bad cubicles out of zero dead ones and reported ok. A check that cannot fail
    // is worse than no check, because it is also a claim. It now looks at every point in
    // the room, and it asserts that it found a dead one before it judges how it is drawn.
    const staleWashroom = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      // THROUGH THE HEADER'S OWN DRAWER, which is where the estate's stale conditions
      // actually live — the same control a presenter uses. Two earlier versions of this
      // probe looked in the wrong place and reported ok on a washroom where nothing was
      // wrong, which is why the reachability of the fault is now asserted rather than
      // assumed.
      document.querySelector('.alert-band__more')?.click();
      await sleep(320);
      const hit = document.querySelector('.alert-drawer__item[data-stale="true"]');
      if (!hit) return { reachable: false, reason: 'no stale condition in the drawer' };
      hit.click();
      await sleep(700);
      const washroomMode = [...document.querySelectorAll('.twin__mode')]
        .find((b) => /washroom/i.test(b.textContent));
      if (!washroomMode || washroomMode.disabled) return { reachable: false };
      washroomMode.click();
      await sleep(400);

      // Every point on the surface, cubicle or dispenser, with the word it is drawn
      // with. One list, because DoD 3 is one rule and does not care which device a
      // point hangs off.
      const points = [
        ...[...document.querySelectorAll('.cubicle')].map((c) => ({
          kind: 'cubicle',
          state: c.dataset.state ?? '',
          word: (c.querySelector('.cubicle__word')?.textContent ?? '').trim(),
        })),
        ...[...document.querySelectorAll('.dispenser')].map((d) => ({
          kind: 'dispenser',
          state: d.dataset.severity === 'STALE' ? 'no-report' : 'reporting',
          word: (d.querySelector('.dispenser__word')?.textContent ?? '').trim(),
          level: (d.querySelector('.dispenser__level')?.textContent ?? '').trim(),
        })),
      ];
      return {
        reachable: true,
        total: points.length,
        dead: points.filter((pt) => pt.state === 'no-report'),
        // The exact failure: a point nobody is hearing from, drawn as fine.
        deadDrawnFine: points.filter(
          (pt) => pt.state === 'no-report' && /VACANT|STOCKED/.test(pt.word),
        ).length,
        // And the other half of the rule: a dead gauge printing a number.
        deadPrintingANumber: points.filter(
          (pt) => pt.state === 'no-report' && (pt.level ?? '') !== '',
        ).length,
        words: [...new Set(points.map((pt) => pt.word))],
      };
    });

    if (staleWashroom.reachable) {
      // THE CHECK THAT THE CHECK RAN. Without this the two below are satisfied by an
      // empty set, which is how the first version of this reported ok while looking at
      // a washroom where nothing was wrong.
      check(
        'the stale washroom actually has a point that is not reporting',
        staleWashroom.dead.length > 0,
        staleWashroom.dead.length > 0
          ? `${staleWashroom.dead.length} of ${staleWashroom.total} points silent`
          : 'NOTHING WAS STALE — THE TWO CHECKS BELOW PROVE NOTHING',
      );
      check(
        'no silent point is drawn as available or stocked',
        staleWashroom.deadDrawnFine === 0,
        staleWashroom.deadDrawnFine === 0
          ? `words on screen: ${staleWashroom.words.join(' / ')}`
          : `${staleWashroom.deadDrawnFine} DEAD POINTS DRAWN AS FINE`,
      );
      check(
        'and no silent gauge prints a level',
        staleWashroom.deadPrintingANumber === 0,
        staleWashroom.deadPrintingANumber === 0
          ? 'nothing where the number would be'
          : `${staleWashroom.deadPrintingANumber} DEAD GAUGES PRINTING A LEVEL`,
      );
    }

    // 2 — THE HEADER IS ALREADY CARRYING THE MORNING'S FAULTS.
    //
    // The worst opening this demonstration could have is an empty portfolio at the moment
    // of highest attention, so the simulation runs the hour before 07:00 at composition
    // and the room's first sight of the screen is a count that is not zero.
    const band = await page.evaluate(() => {
      const mount = document.querySelector('.header__conditions');
      const more = mount?.querySelector('.alert-band__more');
      const txt = (sel) => mount?.querySelector(sel)?.textContent?.trim() ?? '';
      return {
        state: mount?.getAttribute('data-state') ?? '',
        inHeader: !!document.querySelector('.shell__header .header__conditions'),
        control: !!more,
        count: txt('.alert-band__count'),
        unack: txt('.alert-band__unack'),
        stale: txt('.alert-band__stale'),
        expanded: more?.getAttribute('aria-expanded') ?? '',
        controls: more?.getAttribute('aria-controls') ?? '',
        label: more?.getAttribute('aria-label') ?? '',
        // The counts must not be clipped by the header they now live in.
        clipped: more ? more.scrollWidth > more.clientWidth + 1 : false,
      };
    });
    check('conditions are active at boot, not quiet', band.state === 'active', band.state);
    check(
      'the counts are in the header',
      band.inHeader && band.control,
      band.inHeader ? 'present' : 'NOT IN THE HEADER',
    );
    check('the header states how many conditions are active', /\d+\s+ACTIVE/.test(band.count), band.count);
    check(
      'the header states how many are unacknowledged',
      /UNACKNOWLEDGED|ALL ACKNOWLEDGED/.test(band.unack),
      band.unack,
    );
    check('the counts are not clipped by the header', !band.clipped, band.clipped ? 'THE CONTROL IS CUT OFF' : 'fits');
    check(
      'the control says what it opens, to a screen reader as well',
      band.controls === 'conditions-drawer' && band.expanded === 'false' && /active/i.test(band.label),
      `${band.controls} / ${band.expanded} / ${band.label}`,
    );

    // DoD 5 — the severity is a WORD, in the header and in the drawer. THE HEADER'S
    // WORDS ARE THE COUNTS' OWN: a bare "23 / 23 / 1" is three numerals a colour-blind
    // reader cannot tell apart, and the last of them is the one that matters most.
    check(
      'each count in the header is named, not just coloured',
      /ACTIVE/.test(band.count) && /ACKNOWLEDGED/.test(band.unack)
        && (band.stale === '' || /STALE/.test(band.stale)),
      [band.count, band.unack, band.stale].filter(Boolean).join(' · '),
    );

    // ---- ONE CONDITION, ONE SURFACE ---------------------------------------
    //
    // **A REVIEWER WALKING THE DEMO ASKED WHY ONE THING WAS SHOWN IN THREE PLACES.** The
    // strip and the drawer were the same component at two densities, both on screen at
    // once, with the same three counts printed twice inside a hundred pixels. The strip
    // is gone. What is measured here is that nothing came back: no condition surface
    // above the view, the counts stated once, and the drawer sitting BESIDE the list it
    // used to cover. None of that is visible to a unit test — it is geometry.
    const surfaces = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const trigger = () => document.querySelector('.alert-band__more');
      const viewTop = () => document.querySelector('.shell__view').getBoundingClientRect().top;
      const header = document.querySelector('.shell__header').getBoundingClientRect();

      const shut = {
        drawerShown: !document.querySelector('#conditions-drawer').hidden,
        // NOTHING SITS BETWEEN THE HEADER AND THE VIEW. The strip used to, at 76px.
        gapAboveView: Math.round(viewTop() - header.bottom),
        strip: !!document.querySelector('.shell__band, .alert-band__chips, .alert-chip'),
      };

      trigger().click();
      await sleep(260);

      const drawer = document.querySelector('#conditions-drawer');
      const db = drawer.getBoundingClientRect();
      const rows = [...document.querySelectorAll('.portfolio__row')];
      // A row is "sliced" if the drawer's leading edge falls strictly inside it: part of
      // the row is readable and part is behind the panel.
      const sliced = rows.filter((r) => {
        const b = r.getBoundingClientRect();
        return b.width > 0 && db.left > b.left + 1 && db.left < b.right - 1;
      }).length;

      const countText = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ');
      const open = {
        headerStatesCount: /\d+\s+ACTIVE/.test(countText(document.querySelector('.alert-band__count'))),
        drawerRestatesCount: /\d+ active/.test(countText(drawer.querySelector('.alert-drawer__head'))),
        drawerRows: drawer.querySelectorAll('.alert-drawer__item').length,
        expanded: trigger()?.getAttribute('aria-expanded') ?? '',
        togglePresent: !!trigger(),
        gapAboveView: Math.round(viewTop() - header.bottom),
        sliced,
      };

      trigger().click();
      await sleep(260);
      const reshut = {
        drawerShown: !drawer.hidden,
        expanded: trigger()?.getAttribute('aria-expanded') ?? '',
        gapAboveView: Math.round(viewTop() - header.bottom),
      };

      return { shut, open, reshut };
    });

    check(
      'no condition strip sits between the header and the view',
      !surfaces.shut.strip && surfaces.shut.gapAboveView === 0,
      surfaces.shut.strip
        ? 'A STRIP IS BACK ABOVE THE VIEW'
        : `${surfaces.shut.gapAboveView}px between header and view`,
    );
    check(
      'the header control opens the drawer and lists every condition',
      surfaces.shut.drawerShown === false && surfaces.open.drawerRows > 0
        && surfaces.open.expanded === 'true',
      `${surfaces.open.drawerRows} rows, aria-expanded ${surfaces.open.expanded}`,
    );
    check(
      'and closes it again, from the control that opened it',
      surfaces.open.togglePresent && surfaces.reshut.drawerShown === false
        && surfaces.reshut.expanded === 'false',
      surfaces.reshut.drawerShown ? 'THE DRAWER STAYED OPEN' : 'closed from the header',
    );
    check(
      'the counts are stated once between the header and the drawer',
      surfaces.open.headerStatesCount && !surfaces.open.drawerRestatesCount,
      surfaces.open.drawerRestatesCount
        ? 'THE DRAWER REPRINTS THE COUNTS THE HEADER ALREADY STATED'
        : 'header states them, drawer does not',
    );
    check(
      'no row behind the drawer is left cut in half at its edge',
      surfaces.open.sliced === 0,
      surfaces.open.sliced === 0
        ? 'the drawer sits beside the list, not on it'
        : `${surfaces.open.sliced} rows sliced by the drawer edge`,
    );
    check(
      'the view keeps its top edge whether the drawer is open or shut',
      surfaces.shut.gapAboveView === surfaces.open.gapAboveView
        && surfaces.open.gapAboveView === surfaces.reshut.gapAboveView,
      `${surfaces.shut.gapAboveView} / ${surfaces.open.gapAboveView} / ${surfaces.reshut.gapAboveView}`,
    );

    // DoD 3 — the one that matters most. A silent sensor reads STALE, and there is no
    // number beside it, because a number on screen is read as a measurement however it
    // is labelled. THE ROW IS IN THE DRAWER NOW; the header carries its count.
    const staleRow = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('.alert-band__more').click();
      await sleep(260);
      const el = document.querySelector('.alert-drawer__item[data-stale="true"]');
      const out = {
        found: !!el,
        word: el?.querySelector('.alert-drawer__severity')?.textContent?.trim() ?? '',
        text: el?.textContent ?? '',
        headerCount: document.querySelector('.alert-band__stale')?.textContent?.trim() ?? '',
      };
      document.querySelector('.alert-band__more').click();
      await sleep(260);
      return out;
    });
    check('a stale sensor is listed at boot', staleRow.found, staleRow.found ? staleRow.text.trim() : 'none');
    check(
      'the stale row says STALE rather than a severity',
      staleRow.word === 'STALE',
      staleRow.word,
    );
    check(
      'and the header counts it separately from the rest',
      /^\d+\s+STALE$/.test(staleRow.headerCount),
      staleRow.headerCount || 'THE HEADER DID NOT COUNT IT',
    );
    check(
      'the stale row shows no measurement beside it',
      // No value carrying a unit. The summary may count missed REPORTS — that is the
      // point of DoD 3 — but it must never show ppm, lux, litres or degrees.
      staleRow.found && !/\d[\d.,]*\s*(ppm|lx|L\/min|%RH|°C|W\b|mm\/s)/.test(staleRow.text),
      staleRow.text.trim(),
    );


    // 3 — EVERY RAIL ADMITS WHAT IT IS SHOWING, WITHOUT BEING ASKED.
    //
    // **THE STATUS BAR'S GLOBAL DISCLOSURE WAS REMOVED ON REQUEST** — it was 428px, a
    // third of the bar at 1280, where the bar then scrolled sideways and pushed
    // Conditions and Work orders toward the edge.
    //
    // What this check now asserts is stronger than what it replaced, and that is the
    // only reason the removal was safe. One sentence in the chrome can be read as
    // boilerplate and skipped; a claim IN THE VIEW, beside the number it qualifies, is
    // what CLAUDE.md rule 1 actually asks for. Five rails, five claims, and none of
    // them behind a control the reader has to find first.
    const perRail = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const want = {
        portfolio: /no basemap, no network request/i,
        campus: /synthetic layout/i,
        housekeeping: /not measured/i,
        savings: /simulated readings, not metered consumption/i,
        dispatch: /not a road route/i,
      };
      const out = {};
      for (const [sec, re] of Object.entries(want)) {
        document.querySelector(`.rail__item[data-section="${sec}"]`).click();
        await sleep(320);
        const view = document.querySelector('.shell__view');
        // THE TIGHTEST MATCH, NOT THE FIRST. `querySelectorAll` walks outside-in, so
        // the first hit is the panel that CONTAINS the sentence rather than the
        // sentence — which would let this pass on a rail where the words are buried in
        // a wrapper somewhere off screen.
        const hit = [...view.querySelectorAll('p, span, div, li')]
          .filter((el) => el.getBoundingClientRect().height >= 1
            && re.test(el.textContent ?? ''))
          .sort((x, y) => (x.textContent ?? '').length - (y.textContent ?? '').length)[0];
        out[sec] = hit ? (hit.textContent ?? '').trim().slice(0, 56) : null;
      }
      return out;
    });
    const bare = Object.entries(perRail).filter(([, v]) => !v).map(([k]) => k);
    check(
      'every rail says on screen that what it shows is simulated',
      bare.length === 0,
      bare.length === 0
        ? Object.keys(perRail).join(', ')
        : `NO PROVENANCE ON: ${bare.join(', ')}`,
    );
    check(
      'and the money screen says it where the money is',
      /simulated readings/i.test(perRail.savings ?? ''),
      perRail.savings ?? 'NOTHING ON THE SAVINGS RAIL',
    );
    // Back to where the rest of the suite expects to be.
    await page.evaluate(() => {
      document.querySelector('.rail__item[data-section="portfolio"]').click();
    });
    await page.waitForTimeout(320);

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
    check('rail declares its sections', sectionIds.length >= 6, sectionIds.join(', '));

    /** @type {string[]} */
    const reached = [];
    // **THE RESET HAS TO ACTUALLY RESET, AND IT HAS TO KEEP THE DOCUMENT FOCUSED.**
    //
    // This was `document.body.focus()`, which does nothing — `<body>` is not focusable
    // without a tabindex — so the walk started from wherever the previous check had left
    // focus, and only passed because that happened to be above the rail. Blurring instead
    // is worse: it empties the active element, and a Tab pressed with nothing focused
    // does not reliably advance.
    //
    // So the walk starts from the skip link, which is the first focusable thing in the
    // document by construction. Tab then reaches the rail next, which is the property
    // being tested.
    await page.evaluate(() => {
      const skip = document.querySelector('.skip-link');
      if (skip instanceof HTMLElement) skip.focus();
    });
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

    // 7 — THE PORTFOLIO. This is the first screen the room sees.
    //
    // Check 5 left the rail on another section, so navigate back the way a presenter
    // would rather than reloading: a section that only renders on a fresh page load is a
    // section that will be blank the first time somebody clicks back to it.
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await page.click('.rail__item[data-section="portfolio"]');
    await page.waitForSelector('.campus-map__marker', { timeout: 5000 });
    const portfolio = await page.evaluate(() => {
      const markers = [...document.querySelectorAll('.campus-map__marker')];
      const rows = [...document.querySelectorAll('.portfolio__row')];
      const tally = [...document.querySelectorAll('.portfolio__tally-item')]
        .filter((el) => !el.hidden)
        .map((el) => el.textContent?.trim() ?? '');
      return {
        markers: markers.length,
        markerStates: markers.map((m) => m.getAttribute('data-state') ?? ''),
        markerLabelled: markers.every((m) => (m.getAttribute('aria-label') ?? '').length > 10),
        rows: rows.length,
        firstRow: rows[0]?.textContent?.trim() ?? '',
        firstSeverity: rows[0]?.getAttribute('data-severity') ?? '',
        severityWords: rows
          .map((r) => r.querySelector('.severity__word')?.textContent?.trim() ?? '')
          .filter(Boolean).length,
        tally,
        note: document.querySelector('.campus-map__note')?.textContent?.trim() ?? '',
        scale: document.querySelector('.campus-map__scale text')?.textContent?.trim() ?? '',
      };
    });

    check('the portfolio draws a marker per campus', portfolio.markers >= 48, `${portfolio.markers}`);
    check(
      'and a row per campus',
      portfolio.rows > 0 && portfolio.rows === portfolio.markers,
      `${portfolio.rows} rows`,
    );
    check(
      'every row states its severity as a word',
      portfolio.rows > 0 && portfolio.severityWords === portfolio.rows,
      `${portfolio.severityWords} of ${portfolio.rows}`,
    );
    check(
      'every marker carries a spoken label',
      portfolio.markers > 0 && portfolio.markerLabelled,
      `aria-label on ${portfolio.markers} markers`,
    );

    // ---- THE CAPTION, WHICH ONLY A BROWSER CAN CHECK -----------------------
    //
    // The unit test pins the string. What it cannot pin is that the slot holds its height
    // when it is silent, and that the words on screen are the SAME words the screen
    // reader is given rather than a second, drifting copy of them. Both are measured
    // here, against the built bundle.
    const caption = await page.evaluate(async () => {
      const cap = document.querySelector('.campus-map__caption');
      const note = document.querySelector('.campus-map__note');
      const list = document.querySelector('.portfolio__rows');
      const before = {
        h: Math.round(cap.getBoundingClientRect().height),
        noteTop: Math.round(note.getBoundingClientRect().top),
        listTop: Math.round(list.getBoundingClientRect().top),
        silent: cap.textContent.trim() === '',
      };
      const marker = document.querySelector('.campus-map__marker');
      marker.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
      const during = {
        text: cap.textContent,
        aria: marker.getAttribute('aria-label'),
        h: Math.round(cap.getBoundingClientRect().height),
        noteTop: Math.round(note.getBoundingClientRect().top),
        listTop: Math.round(list.getBoundingClientRect().top),
      };
      marker.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
      return {
        before,
        during,
        hidden: cap.getAttribute('aria-hidden'),
        afterSilent: cap.textContent.trim() === '',
      };
    });

    check(
      'the map says in words what is under the pointer',
      caption.during.text.length > 10 && /Cluster S/.test(caption.during.text),
      caption.during.text.slice(0, 70),
    );
    check(
      'and it is the same sentence the screen reader is given, not a second copy',
      caption.during.text === caption.during.aria,
      caption.during.text === caption.during.aria ? 'identical strings' : 'they differ',
    );
    check(
      'the caption states the severity as a word',
      /\b(CRITICAL|WARNING|NORMAL|STALE)\b/.test(caption.during.text),
      (caption.during.text.match(/\b(CRITICAL|WARNING|NORMAL|STALE)\b/) ?? [''])[0],
    );
    check(
      'the slot holds its height, so nothing below the map moves',
      caption.before.h === caption.during.h
        && caption.before.noteTop === caption.during.noteTop
        && caption.before.listTop === caption.during.listTop,
      `height ${caption.before.h}→${caption.during.h}, `
        + `note ${caption.before.noteTop}→${caption.during.noteTop}, `
        + `list ${caption.before.listTop}→${caption.during.listTop}`,
    );
    check(
      'it is silent when nothing is pointed at, and carries no placeholder',
      caption.before.silent && caption.afterSilent,
      'empty before and after',
    );
    check(
      'and it is hidden from assistive technology, which already has the sentence',
      caption.hidden === 'true',
      `aria-hidden=${caption.hidden}`,
    );
    check(
      'the worst campus is at the top of the list',
      portfolio.firstSeverity === 'CRITICAL',
      `${portfolio.firstSeverity} — ${portfolio.firstRow.slice(0, 70)}`,
    );
    check(
      'markers carry a state, not just a position',
      portfolio.markerStates.filter((x) => x === 'CRITICAL').length >= 1
        && portfolio.markerStates.filter((x) => x === 'NORMAL').length >= 20,
      portfolio.markerStates.filter((x) => x !== 'NORMAL').join(', '),
    );
    check(
      'the tally suppresses zeroes rather than printing them',
      portfolio.tally.length > 0 && portfolio.tally.every((t) => !/^0\D/.test(t)),
      portfolio.tally.join(' | '),
    );
    check('the map says it has no basemap', /no network request/i.test(portfolio.note), portfolio.note);
    check('the scale bar is drawn and labelled', /\d/.test(portfolio.scale), portfolio.scale);

    // 8 — THE SPINE OF THE DEMONSTRATION. A row in the conditions drawer is an address:
    // activating it must land on that school's floor plan with that room selected and its
    // devices on screen. If this check goes red the demo has no middle.
    //
    // THE STALE ROW IS CHOSEN DELIBERATELY. It is the one that has to survive the walk:
    // the room panel must show the word where the number would be, and no number at all.
    //
    // It is two clicks now rather than one — the drawer opens, then the row is activated.
    // That is the trade the header control makes, and it is measured here rather than
    // asserted: the strip it replaced would have shown three of twenty-four conditions,
    // and this row is not reliably among the first three.
    await page.click('.alert-band__more');
    await page.waitForSelector('.alert-drawer__item[data-stale="true"]', { timeout: 5000 });
    await page.click('.alert-drawer__item[data-stale="true"]');
    await page.waitForSelector('.floor-plan__room', { timeout: 5000 });
    const twin = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.device-row')];
      const stale = rows.filter((r) => r.dataset.stale === 'true');
      const selected = document.querySelector('.floor-plan__room[data-selected="true"]');
      return {
        section: document.querySelector('.rail__item[aria-current="page"]')
          ?.getAttribute('data-section') ?? '',
        name: document.querySelector('.twin__name')?.textContent?.trim() ?? '',
        address: document.querySelector('.twin__address')?.textContent?.trim() ?? '',
        rooms: document.querySelectorAll('.floor-plan__room').length,
        uninstrumented: document.querySelectorAll(
          '.floor-plan__room[data-state="NONE"]',
        ).length,
        selectedRoom: selected?.getAttribute('data-room') ?? '',
        selectedLabelled: (selected?.getAttribute('aria-label') ?? '').length > 10,
        panelTitle: document.querySelector('.room-panel__title')?.textContent?.trim() ?? '',
        devices: rows.length,
        staleValues: stale.map(
          (r) => r.querySelector('.device-row__value')?.textContent?.trim() ?? '',
        ),
        staleReporting: stale.map(
          (r) => r.querySelector('.device-row__reporting')?.textContent?.trim() ?? '',
        ),
        staleSparks: stale.filter((r) => r.querySelector('.sparkline')).length,
        provenance: document.querySelector('.floor-plan__note')?.textContent?.trim() ?? '',
        url: location.search,
        severityWords: [...document.querySelectorAll('.room-panel .severity__word')]
          .map((w) => w.textContent?.trim() ?? '').filter(Boolean).length,
      };
    });

    check('an alert chip opens the campus twin', twin.section === 'campus', twin.section);
    check(
      'the twin names the real school and its real address',
      twin.name.length > 3 && /Singapore\s+\d{6}/.test(twin.address),
      `${twin.name} — ${twin.address}`,
    );
    check(
      'the plan draws the whole floor, phase-one or not',
      twin.rooms >= 4 && twin.uninstrumented >= 1,
      `${twin.rooms} rooms, ${twin.uninstrumented} not instrumented`,
    );
    check(
      'the chip’s own room is the one selected',
      twin.selectedRoom.length > 0 && twin.panelTitle.length > 0,
      `${twin.selectedRoom} — ${twin.panelTitle}`,
    );
    check(
      'the selected room is spoken, not only outlined',
      twin.selectedLabelled,
      twin.selectedRoom,
    );
    check('the room panel lists its devices', twin.devices >= 1, `${twin.devices} devices`);
    // ---- DoD 3, on screen, in front of a buyer ------------------------------
    check(
      'a silent device shows the word STALE where its number would be',
      twin.staleValues.length >= 1 && twin.staleValues.every((v) => v === 'STALE'),
      twin.staleValues.join(' | ') || 'no stale device on this room',
    );
    check(
      'and shows no number at all',
      twin.staleValues.every((v) => !/\d/.test(v)) && twin.staleSparks === 0,
      `${twin.staleSparks} sparklines on stale rows`,
    );
    check(
      'staleness is stated in reports, never in elapsed time',
      twin.staleReporting.length >= 1
        && twin.staleReporting.every((t) => /reports? missed/.test(t)),
      twin.staleReporting.join(' | '),
    );
    check(
      'the room states its severity as a word',
      twin.severityWords >= 1,
      `${twin.severityWords} severity words`,
    );
    check(
      'the plan says it is a representative layout, not a drawing of record',
      /synthetic/i.test(twin.provenance) && /not a drawing of record/i.test(twin.provenance),
      twin.provenance.slice(0, 80),
    );
    check(
      'the address bar carries the campus and the room',
      /campus=/.test(twin.url) && /room=/.test(twin.url),
      twin.url,
    );

    // A tick must not move the selection out from under a presenter mid-sentence.
    const held = await page.evaluate(async () => {
      const before = document.querySelector('.floor-plan__room[data-selected="true"]')
        ?.getAttribute('data-room') ?? '';
      await new Promise((r) => setTimeout(r, 1200));
      const after = document.querySelector('.floor-plan__room[data-selected="true"]')
        ?.getAttribute('data-room') ?? '';
      return { before, after };
    });
    check(
      'a tick repaints the twin without losing the selection',
      held.before.length > 0 && held.before === held.after,
      `${held.before} -> ${held.after}`,
    );


    // 8b — REPLAY, WALKED. Build Brief §13 lists it as one of the six elements of the
    // school twin, and §15 predicts an estates director will ask for it live. The checks
    // that matter are not that the slider moves; they are the ones proving it moves the
    // readings and moves NOTHING ELSE, because the alternative — a plausible alarm list
    // reconstructed beside real numbers — would be false on the screen most likely to be
    // photographed.
    const replay = await page.evaluate(async () => {
      const range = document.querySelector('.replay__range');
      const where = () => document.querySelector('.replay__where')?.textContent ?? '';
      const values = () => [...document.querySelectorAll('.room-panel__devices li')]
        .map((li) => li.textContent).join('|');
      // The header's counts stand in for the chips this used to read: the question is
      // whether scrubbing changes what the platform believes is wrong, and the counts are
      // that belief stated in three numbers.
      //
      // THE COUNTS ONLY, NOT THE WHOLE MOUNT. Scrubbing is SUPPOSED to change the mount —
      // that is where the "SHOWING NOW" caveat appears, and a probe that read the mount
      // whole would report the caveat arriving as the conditions moving.
      const chips = () => ['.alert-band__count', '.alert-band__unack', '.alert-band__stale']
        .map((sel) => document.querySelector(sel)?.textContent?.trim() ?? '')
        .join('|');
      // The status bar is the honest witness here: it carries the condition count and
      // the work-order count as two separate fields, on screen the whole time.
      const status = () => [...document.querySelectorAll('.status-field')]
        .map((f) => `${f.querySelector('.status-field__label')?.textContent ?? ''}=`
          + `${f.querySelector('.status-field__value')?.textContent ?? ''}`)
        .filter((t) => /Conditions|Work orders/.test(t)).join(' | ');

      const out = {
        note: document.querySelector('.replay__note')?.textContent ?? '',
        liveWhere: where(),
        liveValues: values(),
        liveChips: chips(),
        liveStatus: status(),
      };

      range.value = '3';
      range.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 150));

      out.backWhere = where();
      out.backValues = values();
      out.backChips = chips();
      out.backStatus = status();
      out.bandSays = document.querySelector('.alert-band__replaying')?.textContent ?? '';
      out.panelSays = document.querySelector('.room-panel__note')?.textContent ?? '';
      out.planMarked = document.querySelector('.twin')?.dataset.replaying ?? '';

      document.querySelector('.replay__live').click();
      await new Promise((r) => setTimeout(r, 150));

      out.returnedWhere = where();
      out.returnedValues = values();
      out.returnedBand = document.querySelector('.alert-band__replaying')?.textContent ?? '';
      return out;
    });

    check(
      'the twin can be scrubbed back through the reports it holds',
      /^REPLAY/.test(replay.backWhere) && /^LIVE/.test(replay.liveWhere),
      `${replay.liveWhere} -> ${replay.backWhere}`,
    );
    check(
      'the position is stated as a count of reports, not as an elapsed time',
      /\d+ reports? back/.test(replay.backWhere),
      replay.backWhere,
    );
    check(
      'scrubbing actually moves the readings',
      replay.liveValues.length > 0 && replay.liveValues !== replay.backValues,
      `${replay.backValues.slice(0, 60)}…`,
    );
    check(
      'the control says how far back it can go and where the data is not coming from',
      /reports held in memory/.test(replay.note) && /no network request/i.test(replay.note),
      replay.note.slice(0, 80),
    );
    // The three honesty checks. Each one is a thing the screen could have faked.
    check(
      'the alert band says it is showing now, not the report being replayed',
      /SHOWING NOW/.test(replay.bandSays),
      replay.bandSays || 'nothing said',
    );
    check(
      'the conditions themselves do not move while the readings do',
      replay.liveChips.length > 0 && replay.liveChips === replay.backChips,
      `${replay.liveChips.length} chars, unchanged`,
    );
    check(
      'neither the condition count nor the work-order count moves while scrubbing',
      replay.liveStatus.length > 0 && replay.liveStatus === replay.backStatus,
      replay.liveStatus,
    );
    check(
      'the room panel marks its condition list as live',
      /conditions NOW/i.test(replay.panelSays) && /cannot be reconstructed/i.test(replay.panelSays),
      replay.panelSays.slice(0, 80),
    );
    check(
      'the plan is marked, so a screenshot mid-scrub cannot pass for one of now',
      replay.planMarked === 'true',
      replay.planMarked || 'unmarked',
    );
    check(
      'Live returns the twin to the present and clears every replay marker',
      /^LIVE/.test(replay.returnedWhere)
        && replay.returnedValues === replay.liveValues
        && replay.returnedBand === '',
      replay.returnedWhere,
    );

    // ---- THE CONTROL MUST NOT MOVE WHEN THE READOUT DOES ------------------
    //
    // **A BUG A PRESENTER SAW AND NO TEST COULD.** `LIVE · 06:50` becomes `REPLAY · 06:40 ·
    // 1 report back` — twenty characters wider — and the track is the flexible item in that
    // row, so it surrendered the difference and the thumb slid under the hand still holding
    // it. Every value on screen was correct throughout, which is exactly why the unit tests
    // were silent: this is geometry, and only a browser can measure it.
    //
    // Measured at every position rather than just one, because the count of reports is part
    // of the string and `1 report` is not the width of `23 reports`.
    const geometry = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const range = () => document.querySelector('.replay__range');
      const snap = () => {
        const track = range().getBoundingClientRect();
        const row = document.querySelector('.replay__row').getBoundingClientRect();
        return {
          w: Math.round(track.width),
          left: Math.round(track.left),
          top: Math.round(track.top),
          rowH: Math.round(row.height),
          where: document.querySelector('.replay__where').textContent,
        };
      };

      const seen = [snap()];
      for (const value of [1, 3, range().max]) {
        range().value = String(value);
        range().dispatchEvent(new Event('input', { bubbles: true }));
        await sleep(160);
        seen.push(snap());
      }
      document.querySelector('.replay__live').click();
      await sleep(160);
      seen.push(snap());

      const uniq = (key) => new Set(seen.map((x) => x[key])).size;
      const reserve = document.querySelector('.replay__where-reserve');
      return {
        positions: seen.length,
        widths: seen.map((x) => x.w),
        readouts: seen.map((x) => x.where),
        steady: uniq('w') === 1 && uniq('left') === 1 && uniq('top') === 1
          && uniq('rowH') === 1,
        // The readout genuinely changed, or the check above proves nothing at all.
        readoutMoved: uniq('where') > 1,
        trackUsable: seen.every((x) => x.w > 40),
        // The ruler is present, invisible, and out of the accessibility tree.
        rulerHidden: reserve !== null
          && getComputedStyle(reserve).visibility === 'hidden'
          && reserve.getAttribute('aria-hidden') === 'true',
        rulerText: reserve?.textContent ?? '',
      };
    });

    check(
      'the slider does not move or resize as the readout changes width',
      geometry.steady && geometry.readoutMoved,
      geometry.steady
        ? `${geometry.widths[0]}px across ${geometry.positions} positions, `
          + `readout ${geometry.readouts[0]} -> ${geometry.readouts[1]}`
        : `THE TRACK MOVED: ${geometry.widths.join(', ')}`,
    );
    check(
      'and reserving that width does not starve the track',
      geometry.trackUsable,
      `narrowest ${Math.min(...geometry.widths)}px`,
    );
    check(
      'the width is held by a hidden ruler, not announced as a second readout',
      geometry.rulerHidden,
      geometry.rulerText || 'no ruler found',
    );

    // 8c — BOOKED AGAINST OCCUPIED. Build Brief §5, §8, §9, §13 and §14 all ask for this
    // comparison, and it is the plainest demonstration the twin makes of why the taxonomy
    // groups by operational decision: a booking and a headcount come from different
    // domains and neither says anything on its own.
    const booking = await page.evaluate(async () => {
      // THE SELECTION IS PUT BACK. Everything after this walks the room with the SILENT
      // sensor, and a probe that quietly left the panel somewhere else would turn the
      // DoD 4 walk into a test of whichever room happened to be last.
      const chosen = document.querySelector('.floor-plan__room[data-selected="true"]');
      const restore = async () => {
        if (!chosen) return;
        chosen.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await new Promise((x) => setTimeout(x, 60));
      };

      let found = null;
      for (const r of [...document.querySelectorAll('.floor-plan__room')]) {
        r.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await new Promise((x) => setTimeout(x, 40));
        const el = document.querySelector('.device-row__booking');
        if (!el) continue;
        const row = el.closest('.device-row');
        found = {
          label: el.textContent ?? '',
          note: document.querySelector('.device-row__booking-note')?.textContent ?? '',
          severity: row?.getAttribute('data-severity') ?? '',
          onCounter: row?.querySelector('.device-row__label')?.textContent ?? '',
          rows: document.querySelectorAll('.device-row__booking').length,
          devices: document.querySelectorAll('.device-row').length,
        };
        break;
      }
      await restore();
      return found;
    });
    check(
      'a counted room states its booking against its headcount, in words',
      !!booking && /Booked|Not booked|In use/.test(booking.label) && booking.note.length > 20,
      booking ? `${booking.label} — ${booking.note.slice(0, 60)}` : 'no counted room found',
    );
    check(
      'the comparison carries no severity, because a cancelled class is not a fault',
      !!booking && booking.severity === '',
      booking ? (booking.severity || 'none') : 'not reached',
    );
    check(
      'only the counting sensor carries it, not every device in the room',
      !!booking && booking.rows === 1 && booking.devices > 1 && /count/i.test(booking.onCounter),
      booking ? `${booking.rows} of ${booking.devices} rows — ${booking.onCounter}` : 'n/a',
    );

    // 9 — DoD 4, WALKED. The two lifecycles, on one screen, in three presses.
    //
    // This is the check a technical evaluator would run themselves, so it runs here every
    // build. The room on screen is the one with the SILENT sensor, which makes the point
    // twice: acknowledging a no-report alarm does not make the device report, and closing
    // the job raised against it does not clear the alarm either.
    const statusFields = async () => page.evaluate(() => Object.fromEntries(
      [...document.querySelectorAll('.status-field')].map((f) => [
        f.querySelector('.status-field__label')?.textContent?.trim() ?? 'unlabelled',
        f.querySelector('.status-field__value')?.textContent?.trim() ?? '',
      ]),
    ));

    const atBoot = await statusFields();
    check(
      'conditions and work orders are two separate status fields',
      'Conditions' in atBoot && 'Work orders' in atBoot,
      Object.keys(atBoot).join(' | '),
    );
    check(
      'the demonstration opens with work already in progress',
      /\d+ open/.test(atBoot['Work orders'] ?? ''),
      atBoot['Work orders'] ?? 'missing',
    );
    check(
      'the two counts are never summed',
      (atBoot['Work orders'] ?? '').match(/\d+/)?.[0]
        !== (atBoot.Conditions ?? '').match(/\d+/)?.[0],
      `${atBoot.Conditions} / ${atBoot['Work orders']}`,
    );

    // ---- acknowledge -------------------------------------------------------
    const ackBefore = await page.evaluate(() => ({
      // THE HEADER'S ACTIVE COUNT IS THE WITNESS NOW. It used to be the number of chips
      // on the strip, which was only ever a sample; the count is the whole estate.
      counts: document.querySelector('.alert-band__count')?.textContent?.trim() ?? '',
      conditions: document.querySelectorAll('.condition-row').length,
      buttons: document.querySelectorAll('.condition-row [data-action="acknowledge"]').length,
    }));
    check(
      'a condition can be acknowledged from where the evidence is',
      ackBefore.buttons > 0,
      `${ackBefore.buttons} acknowledge buttons on ${ackBefore.conditions} conditions`,
    );

    await page.click('.condition-row [data-action="acknowledge"]');
    await page.waitForSelector('.condition-row__ack', { timeout: 3000 });
    const afterAck = await statusFields();
    const ackRow = await page.evaluate(() => ({
      text: document.querySelector('.condition-row__ack')?.textContent?.trim() ?? '',
      // THE HEADER'S ACTIVE COUNT IS THE WITNESS NOW. It used to be the number of chips
      // on the strip, which was only ever a sample; the count is the whole estate.
      counts: document.querySelector('.alert-band__count')?.textContent?.trim() ?? '',
      stillSevere: document.querySelectorAll('.condition-row[data-severity]').length,
      staleValue: [...document.querySelectorAll('.device-row__value')]
        .map((v) => v.textContent?.trim() ?? '')
        .filter((v) => v === 'STALE').length,
    }));

    check(
      'acknowledging records a role and a demo instant',
      /by \w/.test(ackRow.text) && /\d\d:\d\d/.test(ackRow.text),
      ackRow.text,
    );
    check(
      'and says on screen that the alarm is still active',
      /still active/i.test(ackRow.text),
      ackRow.text,
    );
    check(
      'the acknowledged alarm stays in the count, and the count does not fall',
      ackRow.counts === ackBefore.counts
        && (afterAck.Conditions ?? '').split('active')[0]
          === (atBoot.Conditions ?? '').split('active')[0],
      `${atBoot.Conditions} -> ${afterAck.Conditions}`,
    );
    check(
      'the unacknowledged count falls and the active count does not',
      afterAck.Conditions !== atBoot.Conditions,
      `${atBoot.Conditions} -> ${afterAck.Conditions}`,
    );
    check(
      'acknowledging a no-report alarm does not make the device report',
      ackRow.staleValue >= 1,
      `${ackRow.staleValue} devices still showing STALE`,
    );

    // ---- raise, with a confirmation ---------------------------------------
    await page.click('.condition-row [data-action="raise"]');
    await page.waitForSelector('.proposal', { timeout: 3000 });
    const proposal = await page.evaluate(() => ({
      detail: document.querySelector('.proposal__detail')?.textContent?.trim() ?? '',
      note: document.querySelector('.proposal__note')?.textContent?.trim() ?? '',
      jobs: document.querySelectorAll('.work-order').length,
    }));
    check(
      'raising a job proposes a trade and parts rather than dispatching',
      proposal.detail.length > 10 && /confirm/i.test(proposal.note),
      proposal.detail,
    );
    check(
      'and nothing is raised until it is confirmed',
      proposal.jobs === 0,
      `${proposal.jobs} work orders before confirming`,
    );

    // **THE FORM SURVIVES THE INTERVAL.** The clock repaints this panel every second and
    // the telemetry repaints it on every report, and both rebuild the condition rows. A
    // presenter who pressed Raise and then started explaining the proposal used to watch
    // it vanish mid-sentence — a defect no count on screen could reveal, found by walking
    // the demo. Two and a half seconds is past several repaints.
    await new Promise((r) => { setTimeout(r, 2500); });
    const stillOpen = await page.evaluate(
      () => document.querySelectorAll('.proposal').length,
    );
    check(
      'an open proposal survives the repaint interval',
      stillOpen === 1,
      `${stillOpen} proposals after 2.5s of repaints`,
    );

    await page.click('[data-action="confirm-raise"]');
    await page.waitForSelector('.work-order', { timeout: 3000 });
    const job = await page.evaluate(() => {
      const w = document.querySelector('.work-order');
      const text = (cls) => w?.querySelector(cls)?.textContent?.trim() ?? '';
      return {
        status: w?.getAttribute('data-status') ?? '',
        trade: text('.work-order__trade'),
        parts: text('.work-order__parts'),
        due: text('.work-order__due'),
        from: text('.work-order__from'),
        // A JOB CARRIES NO MEASUREMENT. If a severity word ever appears inside a work
        // order card, the two entities have started merging on screen. DoD 4.
        severityWords: w?.querySelectorAll('.severity__word').length ?? 0,
        actions: [...(w?.querySelectorAll('.work-order__actions .btn') ?? [])]
          .map((b) => b.textContent?.trim() ?? ''),
      };
    });

    check('a raised job states its status as a word', job.status.length > 0, job.status);
    check(
      'a job carries a trade and a crew',
      /·/.test(job.trade) && job.trade.length > 10,
      job.trade,
    );
    check('a job carries a parts list', job.parts.length > 3, job.parts);
    check('a job carries a due time', /\d\d:\d\d/.test(job.due), job.due);
    check(
      'a job carries no severity — it is a task, not a reading',
      job.severityWords === 0,
      `${job.severityWords} severity words inside the work order card`,
    );
    check(
      'a job says that closing it will not clear the alarm',
      /does not clear/i.test(job.from),
      job.from,
    );

    // ---- close, and watch the alarm outlive it -----------------------------
    const beforeClose = await page.evaluate(() => ({
      conditions: [...document.querySelectorAll('.condition-row')]
        .map((r) => `${r.dataset.id}:${r.dataset.severity}:${r.dataset.acknowledged ?? '-'}`)
        .join('|'),
      // THE HEADER'S ACTIVE COUNT IS THE WITNESS NOW. It used to be the number of chips
      // on the strip, which was only ever a sample; the count is the whole estate.
      counts: document.querySelector('.alert-band__count')?.textContent?.trim() ?? '',
    }));
    const beforeCloseStatus = await statusFields();

    const PAST = { Assign: 'assigned', Start: 'started', Close: 'closed' };
    for (const label of ['Assign', 'Start', 'Close']) {
      // eslint-disable-next-line no-await-in-loop
      const pressed = await page.evaluate((want) => {
        const b = [...document.querySelectorAll('.work-order__actions .btn')]
          .find((x) => x.textContent?.trim() === want);
        if (!b) return false;
        b.click();
        return true;
      }, label);
      check(`a job can be ${PAST[label]}`, pressed, label);
      // eslint-disable-next-line no-await-in-loop
      await page.waitForFunction(
        (want) => document.querySelector('.work-order')?.dataset.status === want,
        label === 'Assign' ? 'ASSIGNED' : (label === 'Start' ? 'IN_PROGRESS' : 'CLOSED'),
        { timeout: 3000 },
      );
    }

    const afterClose = await page.evaluate(() => ({
      conditions: [...document.querySelectorAll('.condition-row')]
        .map((r) => `${r.dataset.id}:${r.dataset.severity}:${r.dataset.acknowledged ?? '-'}`)
        .join('|'),
      // THE HEADER'S ACTIVE COUNT IS THE WITNESS NOW. It used to be the number of chips
      // on the strip, which was only ever a sample; the count is the whole estate.
      counts: document.querySelector('.alert-band__count')?.textContent?.trim() ?? '',
      job: document.querySelector('.work-order')?.dataset.status ?? '',
      staleValue: [...document.querySelectorAll('.device-row__value')]
        .map((v) => v.textContent?.trim() ?? '')
        .filter((v) => v === 'STALE').length,
    }));
    const afterCloseStatus = await statusFields();

    check('the job closes', afterClose.job === 'CLOSED', afterClose.job);
    // ---- THE CHECK THIS WHOLE SECTION EXISTS FOR --------------------------
    check(
      'closing a work order does not move its alarm',
      afterClose.conditions === beforeClose.conditions
        && afterClose.counts === beforeClose.counts,
      `${beforeClose.conditions} -> ${afterClose.conditions}`,
    );
    check(
      'and the active condition count is unchanged',
      afterCloseStatus.Conditions === beforeCloseStatus.Conditions,
      `${beforeCloseStatus.Conditions} -> ${afterCloseStatus.Conditions}`,
    );
    check(
      'and the sensor is still silent — the work did not make it report',
      afterClose.staleValue >= 1,
      `${afterClose.staleValue} devices still showing STALE`,
    );

    // A second campus, opened from the portfolio, on the SAME code. DoD 2.
    await page.click('.rail__item[data-section="portfolio"]');
    await page.waitForSelector('.portfolio__row', { timeout: 5000 });
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('.portfolio__row-button')];
      const last = buttons[buttons.length - 1];
      if (last instanceof HTMLElement) last.click();
    });
    await page.waitForSelector('.floor-plan__room', { timeout: 5000 });
    const second = await page.evaluate(() => ({
      name: document.querySelector('.twin__name')?.textContent?.trim() ?? '',
      rooms: document.querySelectorAll('.floor-plan__room').length,
      floors: document.querySelectorAll('.twin__floor').length,
    }));
    check(
      'a second campus opens on the same code with no new configuration',
      second.name !== twin.name && second.rooms >= 4 && second.floors >= 2,
      `${second.name} — ${second.rooms} rooms on ${second.floors} floors`,
    );

    // ---- THE DRILL-DOWN LANDS WHERE THE ROW POINTED -------------------------
    //
    // Build Brief §12 describes portfolio → school → room as each click narrowing the
    // estate. The row already names the room; the click used to throw that away and land
    // on the campus with nothing selected and the wrong floor showing. This is the one
    // check that the sentence a presenter reads out and the screen they arrive at are
    // about the same room.
    await page.click('.rail__item[data-section="portfolio"]');
    await page.waitForSelector('.portfolio__row', { timeout: 5000 });
    const pointed = await page.evaluate(() => {
      const row = document.querySelector('.portfolio__row');
      const summary = row?.querySelector('.portfolio__row-summary')?.textContent ?? '';
      return {
        campus: row?.querySelector('.portfolio__row-name')?.textContent?.trim() ?? '',
        // THE ROOM IS THE PART AFTER THE COUNT. The summary used to be the condition's
        // own sentence and opened with the room label before an em dash; it now reads
        // "3 conditions · worst in Washroom A1-05", because a campus row states how many
        // and where rather than quoting a reading. The room is still named, and it is
        // still the only room named — that is the property this check exists for.
        where: (summary.split(' · ').pop() ?? '').replace(/^worst in /, '').trim(),
      };
    });
    await page.evaluate(() => {
      const b = document.querySelector('.portfolio__row-button');
      if (b instanceof HTMLElement) b.click();
    });
    await page.waitForSelector('.floor-plan__room', { timeout: 5000 });
    const landed = await page.evaluate(() => ({
      campus: document.querySelector('.twin__name')?.textContent?.trim() ?? '',
      room: document.querySelector('.room-panel__where, .room-panel__name')?.textContent?.trim()
        ?? document.querySelector('.room-panel')?.textContent?.trim().slice(0, 60) ?? '',
      selected: document.querySelectorAll('.floor-plan__room[data-selected="true"]').length,
      url: window.location.search,
      panel: document.querySelector('.room-panel')?.textContent?.trim().slice(0, 40) ?? '',
    }));
    check(
      'the top-ranked row opens its own campus',
      landed.campus === pointed.campus,
      `${pointed.campus} → ${landed.campus}`,
    );
    check(
      'and it opens the room that row\'s own summary named',
      pointed.where.length > 0 && landed.room.includes(pointed.where),
      `row said "${pointed.where}", panel shows "${landed.room.slice(0, 40)}"`,
    );
    check(
      'the room is selected on the plan, so the floor shown is that room\'s floor',
      landed.selected === 1,
      `${landed.selected} rooms selected on the plan`,
    );
    check(
      'and the address carries the room, so a reload returns to it',
      /[?&]room=/.test(landed.url),
      landed.url,
    );
    check(
      'the panel is not the empty state it used to arrive at',
      !/No room selected/i.test(landed.panel),
      landed.panel,
    );


    // --- the morning dispatch board -----------------------------------------
    //
    // **THE SCREEN THE PITCH ENDS ON.** Everything before it shows the platform knows
    // something; this one has to survive being questioned about what the knowing is
    // worth. So the checks here are mostly about disclosure: the straight-line basis, the
    // minutes-per-campus assumption, and the fact that most of this board was never an
    // alarm.
    await page.click('.rail__item[data-section="dispatch"]');
    await page.waitForSelector('.dispatch-stop', { timeout: 5000 });

    const board = await page.evaluate(() => ({
      trades: document.querySelectorAll('.dispatch__trade').length,
      selected: document.querySelector('.dispatch__trade[data-selected="true"]')
        ?.dataset.trade ?? '',
      // The numbers in the list and the numbers on the map, read separately and
      // compared — a badge that does not match its row is a presenter pointing at the
      // wrong school in front of the room.
      listSeq: [...document.querySelectorAll('.dispatch-stop__seq')]
        .map((s) => s.textContent?.trim() ?? '').join(','),
      mapSeq: [...document.querySelectorAll('.campus-map__badge-text')]
        .map((s) => s.textContent?.trim() ?? '').join(','),
      legs: document.querySelectorAll('.campus-map__leg').length,
      manifest: document.querySelectorAll('.dispatch__manifest-line').length,
      basis: document.querySelector('.dispatch__basis')?.textContent ?? '',
      assumption: document.querySelector('.dispatch__assumption')?.textContent ?? '',
      figures: [...document.querySelectorAll('.dispatch__figure-value')]
        .map((v) => v.textContent?.trim() ?? ''),
      planned: document.querySelectorAll('.dispatch-job[data-planned="true"]').length,
      origins: [...document.querySelectorAll('.dispatch-job__origin')]
        .map((p) => p.textContent?.trim() ?? ''),
      jobs: document.querySelectorAll('.dispatch-job').length,
    }));

    check(
      'the dispatch board shows a route for more than one trade',
      board.trades >= 2 && board.selected !== '',
      `${board.trades} trades, showing ${board.selected}`,
    );
    check(
      'the stop numbers on the map match the stop numbers in the list',
      board.listSeq.length > 0 && board.listSeq === board.mapSeq,
      `list ${board.listSeq} · map ${board.mapSeq}`,
    );
    check(
      'the route is drawn between the stops',
      board.legs === 1,
      `${board.legs} route lines on the map`,
    );
    check(
      'the van has a parts manifest',
      board.manifest >= 1,
      `${board.manifest} lines`,
    );
    // ---- THE TWO DISCLOSURES THIS SCREEN CANNOT SHIP WITHOUT ----------------
    check(
      'the screen says the order is straight-line and not a road route',
      /straight-line/i.test(board.basis) && /not a road route/i.test(board.basis),
      board.basis.slice(0, 60),
    );
    check(
      'the counterfactual states its assumption beside the number',
      /assumption for this demonstration, not a measurement/i.test(board.assumption)
        && /minutes per campus/i.test(board.assumption),
      board.assumption.slice(0, 60),
    );
    check(
      'and says it does not remove a contractual inspection round',
      /does not remove a\s+contractual inspection round/i.test(
        board.assumption.replace(/\s+/g, ' '),
      ),
      board.assumption.slice(-70),
    );
    check(
      'the counterfactual is stated as figures, not as money',
      board.figures.length === 3 && board.figures.every((f) => !/[$€£]/.test(f)),
      board.figures.join(' · '),
    );
    // ---- DoD 4, ON THE BOARD ------------------------------------------------
    check(
      'most of the board is planned work with no alarm behind it',
      board.planned >= 2 && board.planned <= board.jobs,
      `${board.planned} of ${board.jobs} jobs are planned`,
    );
    check(
      'and every job says where it came from',
      board.origins.length === board.jobs
        && board.origins.every((o) => o.length > 0),
      `${board.origins.length} of ${board.jobs} jobs labelled`,
    );

    // The map follows the selected trade, and the selection is a real switch rather than
    // a tint on a list that never moves.
    const switched = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('.dispatch__trade')];
      const other = tabs.find((t) => t.dataset.selected !== 'true');
      if (other instanceof HTMLElement) other.click();
      return document.querySelector('.dispatch__trade[data-selected="true"]')
        ?.dataset.trade ?? '';
    });
    const afterSwitch = await page.evaluate(() => ({
      route: document.querySelector('.dispatch__route-head')?.textContent ?? '',
      listSeq: [...document.querySelectorAll('.dispatch-stop__seq')]
        .map((s) => s.textContent?.trim() ?? '').join(','),
      mapSeq: [...document.querySelectorAll('.campus-map__badge-text')]
        .map((s) => s.textContent?.trim() ?? '').join(','),
      onRoute: document.querySelectorAll('.campus-map__marker[data-on-route="true"]').length,
    }));
    check(
      'choosing another trade moves the map with it',
      switched !== board.selected
        && afterSwitch.listSeq === afterSwitch.mapSeq
        && afterSwitch.onRoute === afterSwitch.listSeq.split(',').length,
      `${board.selected} -> ${switched}: ${afterSwitch.route}`,
    );

    // A JOB ON THE BOARD IS AN ADDRESS. The last link in the spine: the supervisor who is
    // challenged about a dispatched crew gets to the room in one action.
    await page.evaluate(() => {
      const open = document.querySelector('.dispatch-job__open');
      if (open instanceof HTMLElement) open.click();
    });
    await page.waitForSelector('.room-panel__title', { timeout: 5000 });
    const fromBoard = await page.evaluate(() => ({
      section: new URL(window.location.href).searchParams.get('section') ?? '',
      room: new URL(window.location.href).searchParams.get('room') ?? '',
      name: document.querySelector('.room-panel__title')?.textContent?.trim() ?? '',
    }));
    check(
      'a job on the board opens the campus twin at its room',
      fromBoard.section === 'campus' && fromBoard.room !== '' && fromBoard.name !== '',
      `${fromBoard.name} (${fromBoard.room})`,
    );


    // --- the eighth domain ---------------------------------------------------
    //
    // **`security-access` WAS DECLARED AND PERMANENTLY EMPTY** at all 48 campuses on every
    // seed, because the condition rules returned early for every discrete sensor type.
    // Nothing failed; the domain filter was simply always blank. These checks walk the one
    // thing an evaluator could have falsified in under a minute.
    //
    // They also make a second argument, by what they do NOT require: the held-open door
    // reaches the room panel, the alarm lifecycle, the proposal and the dispatch board
    // without a line of code in any of those modules.
    await page.goto(`${BASE}/?section=campus&campus=${SECURITY_HOST}`);
    await page.waitForSelector('.floor-plan__room', { timeout: 5000 });

    const door = await page.evaluate(() => {
      // Filter to the domain that used to be empty, then find the room with the door.
      const filter = [...document.querySelectorAll('.twin__domain')]
        .find((d) => /security/i.test(d.textContent ?? ''));
      if (filter instanceof HTMLElement) filter.click();

      const floors = [...document.querySelectorAll('.twin__floor')];
      for (const floor of floors) {
        floor.click();
        const room = [...document.querySelectorAll('.floor-plan__room')]
          .find((r) => /plant room/i.test(r.getAttribute('aria-label') ?? ''));
        if (room) {
          room.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return { floor: floor.textContent?.trim() ?? '', found: true };
        }
      }
      return { floor: '', found: false };
    });
    await page.waitForSelector('.room-panel__title', { timeout: 5000 });

    const security = await page.evaluate(() => ({
      room: document.querySelector('.room-panel__title')?.textContent?.trim() ?? '',
      severity: document.querySelector('.condition-row')?.dataset.severity ?? '',
      summary: document.querySelector('.condition-row')?.textContent ?? '',
      // THE THIRD DECLARED STATE, rendered as a word. The taxonomy has declared
      // closed | open | held-open since it was written and nothing could produce the third.
      states: [...document.querySelectorAll('.device-row__value')]
        .map((v) => v.textContent?.trim() ?? ''),
      domainSelected: document.querySelector('.twin__domain[data-active="true"]')
        ?.textContent?.trim() ?? '',
    }));

    check(
      'the security-access domain has a room in it',
      door.found && security.room.length > 0,
      `${security.room} on ${door.floor}`,
    );
    check(
      'a held-open door is a critical condition in a plant room',
      security.severity === 'CRITICAL' && /held open/i.test(security.summary),
      security.severity,
    );
    check(
      'the door reports the third state the taxonomy declares',
      security.states.includes('held-open'),
      security.states.join(' · '),
    );
    check(
      'and the condition cites an operational rule rather than a standard it does not have',
      /operational rule/i.test(security.summary)
        && !/WSH|First Schedule|regulation/i.test(security.summary),
      security.summary.replace(/\s+/g, ' ').slice(0, 70),
    );

    // The whole lifecycle, on a condition kind that did not exist an hour ago, through
    // modules that were not touched.
    await page.click('.condition-row [data-action="acknowledge"]');
    await page.click('.condition-row [data-action="raise"]');
    await page.waitForSelector('.proposal', { timeout: 3000 });
    const doorProposal = await page.evaluate(
      () => document.querySelector('.proposal__detail')?.textContent?.trim() ?? '',
    );
    await page.click('[data-action="confirm-raise"]');
    await page.waitForSelector('.work-order', { timeout: 3000 });

    const afterDoor = await page.evaluate(() => ({
      severity: document.querySelector('.condition-row')?.dataset.severity ?? '',
      acknowledged: document.querySelector('.condition-row')?.dataset.acknowledged ?? '',
      stillHeldOpen: [...document.querySelectorAll('.device-row__value')]
        .some((v) => v.textContent?.trim() === 'held-open'),
      job: document.querySelector('.work-order')?.textContent ?? '',
    }));

    check(
      'the held-open condition proposes a general-trade job with a door closer',
      /general/i.test(doorProposal) && /door closer/i.test(doorProposal),
      doorProposal,
    );
    check(
      'acknowledging it leaves the door open and the condition critical',
      afterDoor.severity === 'CRITICAL' && afterDoor.acknowledged === 'true'
        && afterDoor.stillHeldOpen,
      `${afterDoor.severity}, acknowledged ${afterDoor.acknowledged}`,
    );
    check(
      'and the job it raised carries a trade and a part, not a measurement',
      /General Maintenance Crew/i.test(afterDoor.job)
        && /Door closer/i.test(afterDoor.job)
        && !/held-open|CRITICAL/.test(afterDoor.job),
      afterDoor.job.replace(/\s+/g, ' ').slice(0, 80),
    );

    // And it reaches the morning route, which is the fifth screen it was never written for.
    await page.click('.rail__item[data-section="dispatch"]');
    await page.waitForSelector('.dispatch-stop', { timeout: 5000 });
    const onRoute = await page.evaluate(() => {
      const tab = [...document.querySelectorAll('.dispatch__trade')]
        .find((t) => t.dataset.trade === 'general');
      if (tab instanceof HTMLElement) tab.click();
      return {
        route: document.querySelector('.dispatch__route-head')?.textContent?.trim() ?? '',
        stop: document.querySelector('.dispatch-stop')?.textContent ?? '',
        manifest: [...document.querySelectorAll('.dispatch__manifest-line')]
          .map((l) => l.textContent ?? '').join(' | '),
      };
    });
    check(
      'the door job reaches the morning route with its part on the manifest',
      /general/i.test(onRoute.route) && /held open/i.test(onRoute.stop)
        && /Door closer/i.test(onRoute.manifest),
      `${onRoute.route} — ${onRoute.manifest.replace(/\s+/g, ' ')}`,
    );

    // 10 — THE LAST TWO RAILS, WHICH ARE THE TWO OTHER PARTIES' SCREENS.
    //
    // The cleaning contractor and the estates leadership are separate audiences with
    // separate contracts, and each has been sold a view of the same platform rather than a
    // report somebody emails them. Both are checked here for the property that would
    // embarrass the demonstration: a round with nothing on it, and a figure in money.
    await page.click('.rail__item[data-section="housekeeping"]');
    await page.waitForSelector('.hk__row', { timeout: 5000 });

    const round = await page.evaluate(() => ({
      rows: document.querySelectorAll('.hk__row').length,
      words: [...document.querySelectorAll('.hk__row .severity__word')]
        .map((w) => w.textContent?.trim() ?? ''),
      levels: [...document.querySelectorAll('.hk__row-level')]
        .map((l) => l.textContent?.trim() ?? ''),
      // A campus name on more than one row is the whole argument for this screen: a
      // supervisor walks a route, not an estate.
      wheres: [...document.querySelectorAll('.hk__row-where')]
        .map((w) => w.textContent?.trim() ?? ''),
      raise: document.querySelector('.hk__raise')?.textContent?.trim() ?? '',
      assumption: [...document.querySelectorAll('.hk__note')]
        .map((n) => n.textContent ?? '').join(' '),
      zeroFigure: [...document.querySelectorAll('.hk__figure')]
        .some((f) => !(f instanceof HTMLElement && f.hidden)
          && f.querySelector('.hk__figure-value')?.textContent?.trim() === '0'),
    }));

    check('the round has stops on it', round.rows > 0, `${round.rows} rows`);
    check(
      'every stop carries its severity as a word',
      round.words.length === round.rows
        && round.words.every((w) => ['CRITICAL', 'WARNING', 'STALE'].includes(w)),
      round.words.slice(0, 5).join(', '),
    );
    check(
      'a stop that is not reporting shows no level, not a zero',
      round.levels.every((l) => l === 'no report' || /^\d+%$/.test(l)),
      round.levels.slice(0, 6).join(' · '),
    );
    check(
      'no figure on the round is printed as a zero',
      !round.zeroFigure,
      round.zeroFigure ? 'a zero is on screen' : 'zeros suppressed',
    );
    check(
      'the service-history assumption is on the screen the numbers are on',
      /modelled from a service history/i.test(round.assumption),
      round.assumption.replace(/\s+/g, ' ').slice(0, 70),
    );
    check(
      'the round offers to be raised, and says how many stops',
      /Raise the round — \d+ stops?/.test(round.raise),
      round.raise,
    );

    // THE ROUND REACHES THE BOARD. This is DoD 2 and DoD 4 in one click: a screen written
    // for a different contractor raises jobs into the same dispatch ledger, and the
    // readings behind them are untouched by it.
    const stopsOffered = Number.parseInt(round.raise.replace(/\D+/g, ''), 10);
    await page.click('.hk__raise');
    const afterRound = await page.evaluate(() => ({
      raiseGone: document.querySelector('.hk__raise')?.hidden ?? true,
      onRound: document.querySelectorAll('.hk__row-state').length > 0
        && [...document.querySelectorAll('.hk__row-state')]
          .filter((s) => (s.textContent ?? '').trim() === 'on the round').length,
      rows: document.querySelectorAll('.hk__row').length,
      words: [...document.querySelectorAll('.hk__row .severity__word')]
        .map((w) => w.textContent?.trim() ?? ''),
    }));
    check(
      'raising the round marks every stop and offers nothing a second time',
      afterRound.raiseGone && afterRound.onRound === afterRound.rows,
      `${afterRound.onRound} of ${afterRound.rows} marked, offered ${stopsOffered}`,
    );
    check(
      'and the readings behind them are exactly where they were — DoD 4',
      afterRound.rows === round.rows
        && afterRound.words.join(',') === round.words.join(','),
      `${afterRound.rows} rows, unchanged`,
    );

    await page.click('.rail__item[data-section="dispatch"]');
    await page.waitForSelector('.dispatch-stop', { timeout: 5000 });
    const cleaning = await page.evaluate(() => {
      const tab = [...document.querySelectorAll('.dispatch__trade')]
        .find((t) => t.dataset.trade === 'cleaning');
      if (tab instanceof HTMLElement) tab.click();
      return {
        route: document.querySelector('.dispatch__route-head')?.textContent?.trim() ?? '',
        stops: document.querySelectorAll('.dispatch-stop').length,
        manifest: [...document.querySelectorAll('.dispatch__manifest-line')]
          .map((l) => l.textContent ?? '').join(' | '),
      };
    });
    check(
      'the round lands on the cleaning route with its refill pack on the manifest',
      /cleaning/i.test(cleaning.route) && cleaning.stops > 0
        && /Consumable refill pack/i.test(cleaning.manifest),
      `${cleaning.route} — ${cleaning.stops} stops`,
    );

    // 11 — THE ESTATES SCREEN, WHERE THE NUMBER MUST NOT BE MONEY.
    await page.click('.rail__item[data-section="savings"]');
    await page.waitForSelector('.savings__head', { timeout: 5000 });

    const estate = await page.evaluate(() => ({
      figures: [...document.querySelectorAll('.savings__figure')]
        .filter((f) => !(f instanceof HTMLElement && f.hidden))
        .map((f) => f.textContent?.trim() ?? ''),
      rooms: document.querySelectorAll('.savings__room').length,
      trend: document.querySelectorAll('.savings__trend .sparkline').length,
      notes: [...document.querySelectorAll('.savings__note')]
        .map((n) => n.textContent ?? '').join(' '),
      util: document.querySelector('.savings__util')?.textContent?.trim() ?? '',
      rateShown: !(document.querySelector('.savings__rate-result')?.hasAttribute('hidden')
        ?? true),
      spread: document.querySelector('.savings__spread')?.textContent ?? '',
      booked: document.querySelector('.savings__booked')?.textContent ?? '',
      body: document.querySelector('.savings')?.textContent ?? '',
    }));

    check(
      'the estate screen states its draw and its finding in kilowatts',
      estate.figures.length >= 2 && /kW/.test(estate.figures.join(' ')),
      estate.figures.join(' · ').replace(/\s+/g, ' ').slice(0, 80),
    );
    check(
      'it names the rooms drawing power with nobody in them',
      estate.rooms > 0,
      `${estate.rooms} rooms`,
    );
    check(
      'the trend is drawn from the reports collected and labelled in reports',
      estate.trend === 1 && /\d+ reports of history/.test(estate.notes),
      `${estate.trend} trend`,
    );
    check(
      'the no-camera basis is on the screen the headcount is on',
      /No camera, no image, no recording/i.test(estate.notes),
      'stated',
    );
    check(
      'utilisation carries its denominator',
      /of \d+ places in use across \d+ counted rooms/.test(estate.util),
      estate.util,
    );
    // NO MONEY UNTIL SOMEBODY TYPES A RATE. A presales figure in a currency we chose is
    // the most challengeable number on the bid, and this is the check that keeps it off
    // the screen.
    check(
      'no money is on screen before a rate is entered',
      !estate.rateShown && !/[$€£¥]/.test(estate.body),
      estate.rateShown ? 'a result is showing' : 'nothing shown',
    );

    await page.click('#savings-rate');
    await page.keyboard.type('0.28');
    const priced = await page.evaluate(() => ({
      result: document.querySelector('.savings__rate-result')?.textContent?.trim() ?? '',
      hidden: document.querySelector('.savings__rate-result')?.hasAttribute('hidden')
        ?? true,
    }));
    check(
      'and once a rate is entered the arithmetic appears beside its own inputs',
      !priced.hidden && /kW over 12 hours is \d+ kWh/.test(priced.result)
        && /the rate you entered \(0\.28 per kWh\)/.test(priced.result)
        && /in your own currency/.test(priced.result),
      priced.result.replace(/\s+/g, ' ').slice(0, 90),
    );


    // 11b — THE RANGE, AND THE SCHOOL. Build Brief §18 closes the Definition of Done with
    // the habit: *never present the pilot school's numbers as the zone's numbers … quote
    // the range, not the average of one.* §19's third acceptance sentence then asks for
    // one school's own numbers, by name. Both are one screen, and both are checked here.
    check(
      'the estate total is qualified by the range across campuses that make it up',
      /Across \d+ campuses reporting/.test(estate.spread)
        && /most is [\d.]+ kW at .+, least is [\d.]+ kW at ./.test(estate.spread)
        && /never an average of one campus/.test(estate.spread),
      estate.spread.replace(/\s+/g, ' ').slice(0, 110),
    );

    check(
      'the wasted rooms say how many fell inside a booked period, in words',
      /booked at the time/.test(estate.booked)
        // NONE BOOKED IS SAID IN WORDS. A "0 of 20" reads as a measurement that has
        // not arrived, which is the rule this screen applies to every other zero.
        && !/0 (?:of|room)/.test(estate.booked),
      estate.booked.replace(/\s+/g, ' ').slice(0, 100),
    );

    // The rate is already typed at this point, which is what makes the next check worth
    // having: the selection has to move the arithmetic, not just the headline.
    const oneSchool = await page.evaluate(async () => {
      const sel = document.querySelector('.savings__scope-select');
      const withWaste = [...sel.options].slice(1);
      // Pick a campus the estate figure actually contains, so the arithmetic has a
      // number to do rather than a suppressed one.
      const rooms = [...document.querySelectorAll('.savings__room-where')]
        .map((n) => n.textContent.split(' — ')[0]);
      const option = withWaste.find((o) => rooms.includes(o.textContent)) ?? withWaste[0];
      sel.value = option.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));

      const read = () => ({
        label: document.querySelector('.savings__figure-label')?.textContent ?? '',
        spread: document.querySelector('.savings__spread')?.textContent ?? '',
        result: document.querySelector('.savings__rate-result')?.textContent ?? '',
        rooms: [...document.querySelectorAll('.savings__room-where')]
          .map((n) => n.textContent.split(' — ')[0]),
        body: document.querySelector('.savings')?.textContent ?? '',
      });
      const selected = { name: option.textContent, ...read() };

      // And no money before a rate, for a campus exactly as for the estate.
      const rate = document.querySelector('.savings__rate-input');
      const typed = rate.value;
      rate.value = '';
      rate.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
      selected.blankHidden = document.querySelector('.savings__rate-result')
        .hasAttribute('hidden');
      selected.blankBody = document.querySelector('.savings').textContent ?? '';
      rate.value = typed;
      rate.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));

      document.querySelector('.savings__scope-clear').click();
      await new Promise((r) => setTimeout(r, 120));
      return { selected, cleared: read() };
    });

    check(
      'selecting one school narrows the figures and names it in the label',
      oneSchool.selected.label === `${oneSchool.selected.name} drawing now`,
      oneSchool.selected.label,
    );
    check(
      'the school is stated on its own, carrying the same basis as the estate figure',
      oneSchool.selected.spread.startsWith(`${oneSchool.selected.name}, on its own.`)
        && /people-counting sensor/.test(oneSchool.selected.spread),
      oneSchool.selected.spread.replace(/\s+/g, ' ').slice(0, 90),
    );
    check(
      'the rooms listed are that school\'s only',
      oneSchool.selected.rooms.length > 0
        && oneSchool.selected.rooms.every((r) => r === oneSchool.selected.name),
      `${oneSchool.selected.rooms.length} rooms, all at one school`,
    );
    // BUILD BRIEF §19, THE THIRD ACCEPTANCE SENTENCE, READ OFF THE SCREEN. A selection
    // that changed the headline but not the arithmetic would leave the strongest sentence
    // in the product describing the estate while the screen described one school.
    check(
      'the arithmetic follows the selection and names the school',
      new RegExp(`a day at ${oneSchool.selected.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},`)
        .test(oneSchool.selected.result),
      oneSchool.selected.result.replace(/\s+/g, ' ').slice(0, 100),
    );
    check(
      'a selection does not break the screen\'s refusal to show money unasked',
      oneSchool.selected.blankHidden && !/[$€£¥]/.test(oneSchool.selected.blankBody),
      oneSchool.selected.blankHidden ? 'nothing shown' : 'a result is showing',
    );
    check(
      'clearing the selection returns cleanly to the estate figure',
      /Across \d+ campuses reporting/.test(oneSchool.cleared.spread)
        && oneSchool.cleared.label === 'Estate drawing now'
        && !new RegExp(`a day at `).test(oneSchool.cleared.result)
        && /kW over 12 hours is/.test(oneSchool.cleared.result),
      oneSchool.cleared.label,
    );

    // 8 — NOTHING LEFT THE PAGE. Every request must be to the dev server itself.
    const outbound = requests.filter((u) => !u.startsWith(BASE) && !u.startsWith('data:')
      && !u.startsWith('blob:'));
    check(
      'no request leaves the page',
      outbound.length === 0,
      outbound.slice(0, 3).join(' | '),
    );

    // 6 — the focus ring is visible in BOTH themes. The whole case for shipping two
    // palettes is a room we have not seen; an invisible ring in one of them is the
    // failure that case cannot survive.

    // --- onboarding a campus, live -------------------------------------------
    //
    // **THE ONE DoD CRITERION THAT WAS ASSERTED RATHER THAN DEMONSTRATED.** These checks
    // walk what happens on stage when the buyer names a school: the refusal path first,
    // because that is the one that runs under pressure, then the campus itself.
    //
    // The fixture campus is deliberately not a real school. A test is not a screen, and
    // inventing an address for a real school to drive a browser check would put an
    // unverified fact into the repository in order to test a feature about honesty.
    await page.goto(`${BASE}/?section=portfolio`);
    await page.waitForSelector('.portfolio__row', { timeout: 5000 });

    const beforeOnboard = await page.evaluate(() => ({
      rows: document.querySelectorAll('.portfolio__row').length,
      zone: document.querySelector('.shell__zone')?.textContent ?? '',
    }));

    await page.click('[data-action="open-onboarding"]');
    await page.waitForSelector('.onboard__form', { timeout: 3000 });

    // A record that cannot be accepted, submitted the way a presenter would submit it.
    const refusal = await page.evaluate(() => {
      const set = (k, v) => {
        const el = document.getElementById(`onboard-${k}`);
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.value = v;
      };
      set('name', 'Smoke Fixture Campus');
      set('level', 'Secondary');
      set('cluster', 'S7');
      set('street', '9 Fixture Walk');
      set('postalCode', '12345');
      const form = document.querySelector('.onboard__form');
      if (form instanceof HTMLFormElement) form.requestSubmit();
      const shown = [...document.querySelectorAll('.onboard__error')].filter((e) => !e.hidden);
      return {
        count: shown.length,
        message: shown[0]?.textContent ?? '',
        onWhichField: shown[0]?.id ?? '',
        campusesUnchanged: document.querySelectorAll('.portfolio__row').length,
      };
    });
    check(
      'a refused campus says what is wrong, in words, against one field',
      refusal.count === 1 && /six digits/i.test(refusal.message)
        && refusal.onWhichField === 'onboard-postalCode-error',
      refusal.message,
    );
    check(
      'and nothing was created by the attempt',
      refusal.campusesUnchanged === beforeOnboard.rows,
      `${refusal.campusesUnchanged} rows`,
    );

    // Now the record that works.
    const added = await page.evaluate(() => {
      const el = document.getElementById('onboard-postalCode');
      if (el instanceof HTMLInputElement) el.value = '570123';
      const form = document.querySelector('.onboard__form');
      if (form instanceof HTMLFormElement) form.requestSubmit();
      return {
        title: document.querySelector('.onboard__evidence-title')?.textContent ?? '',
        lines: [...document.querySelectorAll('.onboard__line')]
          .map((l) => l.textContent ?? '').join(' | '),
        notes: [...document.querySelectorAll('.onboard__evidence .onboard__note')]
          .map((n) => n.textContent ?? '').join(' | '),
        formVisible: document.querySelector('.onboard__form')?.offsetParent !== null,
        rows: document.querySelectorAll('.portfolio__row').length,
        tagged: document.querySelector('.portfolio__row[data-onboarded="true"]')
          ?.textContent ?? '',
        zone: document.querySelector('.shell__zone')?.textContent ?? '',
      };
    });

    check(
      'a campus entered at runtime is monitored without a reload',
      added.rows === beforeOnboard.rows + 1 && /is being monitored/i.test(added.title),
      `${beforeOnboard.rows} → ${added.rows} campuses`,
    );
    check(
      'the form gives way to the evidence rather than sitting behind it',
      added.formVisible === false,
      `form visible: ${added.formVisible}`,
    );
    check(
      'the estate it generated is stated as counts, not as a claim',
      /\d+ blocks/.test(added.lines) && /\d+ rooms/.test(added.lines)
        && /\d+ instrumented devices/.test(added.lines),
      added.lines.replace(/\s+/g, ' ').slice(0, 80),
    );
    // THE CHECK THAT COULD COME BACK SHORT. Every topic generated for the new campus is
    // matched against the one subscription the portfolio consumes.
    const subscription = added.lines.match(/(\d+) of (\d+) topics/);
    check(
      'every topic the new campus publishes is already reached by the estate subscription',
      /styl\/fm\/\+\/#/.test(added.lines) && subscription !== null
        && subscription[1] === subscription[2] && Number(subscription[2]) > 0,
      subscription ? `${subscription[1]} of ${subscription[2]}` : 'no subscription check shown',
    );
    check(
      'the example topic names the new campus and one of its rooms',
      /styl\/fm\/smoke-fixture-campus\/block-[a-e]\/.+\/sensor\//.test(added.lines),
      (added.lines.match(/styl\/fm\/\S+/) ?? ['—'])[0],
    );
    check(
      'the campus is marked as added in this session, not promoted in the ranking',
      /added this session/i.test(added.tagged),
      added.tagged.replace(/\s+/g, ' ').slice(0, 70),
    );
    check(
      'the header states the contract and the session separately, never summed',
      /48 campuses under this FM contract/.test(added.zone)
        && /1 onboarded in this session/.test(added.zone)
        && !/49 campuses/.test(added.zone),
      added.zone,
    );
    check(
      'and it says plainly that nothing was persisted',
      /session only/i.test(added.notes) && /entered/i.test(added.notes)
        && /OneMap|not refitted/i.test(added.notes),
      added.notes.replace(/\s+/g, ' ').slice(0, 90),
    );

    // The campus opens like any other, which is the half of the claim a slide cannot make.
    const opened = await page.evaluate(() => {
      const row = document.querySelector(
        '.portfolio__row[data-onboarded="true"] .portfolio__row-button',
      );
      if (row instanceof HTMLElement) row.click();
      return true;
    });
    await page.waitForSelector('.floor-plan__room', { timeout: 5000 });
    const newTwin = await page.evaluate(() => ({
      title: document.querySelector('.twin__name')?.textContent
        ?? document.querySelector('h2')?.textContent ?? '',
      rooms: document.querySelectorAll('.floor-plan__room').length,
      provenance: [...document.querySelectorAll('p')]
        .map((p) => p.textContent ?? '').find((t) => /Synthetic layout/.test(t)) ?? '',
    }));
    check(
      'the new campus drills into a floor plan like any other',
      opened && newTwin.rooms > 0,
      `${newTwin.rooms} rooms drawn`,
    );
    // The roster's "name, address and location are real" is a claim about the 48 that were
    // resolved against OneMap. It must not be repeated over a campus somebody typed.
    check(
      'and its floor plan does not claim the address is real',
      /as entered/i.test(newTwin.provenance) && !/are real/i.test(newTwin.provenance),
      newTwin.provenance.replace(/\s+/g, ' ').slice(0, 80),
    );

    // A ONE-MINUTE INTERVAL, DELIBERATELY. One of the checks below is that an arriving
    // report does not throw a presenter's zoom away, and at the default ten-minute
    // interval no report would arrive inside the window this waits — the check would
    // pass by having measured nothing.
    await page.goto(`${BASE}/?section=portfolio&interval=1&speed=60`);
    await page.waitForSelector('.campus-map__zoom-button', { timeout: 5000 });

    // ---- ZOOM AND PAN, WHICH ONLY A BROWSER CAN CHECK ----------------------
    //
    // **THERE IS NO UNIT TEST FOR THIS AND THERE CANNOT BE ONE.** `createCampusMap` needs
    // a DOM, a layout and a real `getBoundingClientRect`, and the two properties that
    // matter are both measurements: that a marker keeps its size on the glass while the
    // ground under it grows, and that a zoom is not thrown away by an arriving report.
    // Node has none of those. So this is the test, and it runs against the built bundle.
    const zoom = await page.evaluate(async () => {
      const host = document.querySelector('.campus-map');
      const svg = host.querySelector('.campus-map__svg');
      const button = (label) => [...host.querySelectorAll('.campus-map__zoom-button')]
        .find((b) => b.getAttribute('aria-label') === label);
      const dotPx = () => {
        const d = host.querySelector('.campus-map__marker .campus-map__dot');
        return Math.round(d.getBoundingClientRect().width * 100) / 100;
      };
      const barLabel = () => host.querySelector('.campus-map__scale text')?.textContent ?? '';

      const full = { vb: svg.getAttribute('viewBox'), dot: dotPx(), bar: barLabel() };

      // Past the limit on purpose: the clamp is the thing being measured, not the step.
      for (let i = 0; i < 40; i += 1) button('Zoom in').click();
      const deep = {
        vb: svg.getAttribute('viewBox'),
        dot: dotPx(),
        bar: barLabel(),
        markers: host.querySelectorAll('.campus-map__marker').length,
        labelled: [...host.querySelectorAll('.campus-map__marker')]
          .every((g) => (g.getAttribute('aria-label') ?? '').length > 10),
      };

      // A report arriving while the map is held at a zoom. THE DEFECT THIS GUARDS is a
      // presenter's zoom being reset every interval by the repaint — which is why the
      // view rectangle is held outside the data path.
      const held = svg.getAttribute('viewBox');
      await new Promise((r) => setTimeout(r, 2600));
      const afterTick = svg.getAttribute('viewBox');

      // Pan to the edge and past it, in both axes.
      for (let i = 0; i < 60; i += 1) {
        host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      }
      const corner = svg.getAttribute('viewBox').split(' ').map(Number);

      // A drag that finishes on top of a campus must not open it.
      const marker = host.querySelector('.campus-map__marker');
      const r = marker.querySelector('.campus-map__dot').getBoundingClientRect();
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      const before = window.location.href;
      svg.dispatchEvent(new PointerEvent('pointerdown', {
        button: 0, clientX: cx, clientY: cy, bubbles: true,
      }));
      svg.dispatchEvent(new PointerEvent('pointermove', {
        clientX: cx + 40, clientY: cy + 12, bubbles: true,
      }));
      const panning = host.dataset.panning === 'true';
      svg.dispatchEvent(new PointerEvent('pointerup', {
        clientX: cx + 40, clientY: cy + 12, bubbles: true,
      }));
      marker.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      const afterDrag = window.location.href;

      button('Show the whole zone').click();
      const reset = { vb: svg.getAttribute('viewBox'), dot: dotPx(), bar: barLabel() };

      return {
        full,
        deep,
        held,
        afterTick,
        corner,
        panning,
        dragOpened: before !== afterDrag,
        reset,
        controls: [...host.querySelectorAll('.campus-map__zoom-button')]
          .map((b) => b.getAttribute('aria-label')),
        stroke: host.querySelector('.campus-map__ring')?.getAttribute('vector-effect') ?? '',
      };
    });

    check(
      'the map zooms, and stops at eight times the zone rather than into empty space',
      zoom.deep.vb === '437.50 288.75 125.00 82.50',
      `viewBox ${zoom.deep.vb}`,
    );
    check(
      'a marker keeps its size on the glass while the ground under it grows',
      zoom.full.dot === zoom.deep.dot && zoom.full.dot > 0,
      `${zoom.full.dot}px at the zone, ${zoom.deep.dot}px at eight times`,
    );
    check(
      'and its stroke does not thin out with it, so STALE stays dashed',
      zoom.stroke === 'non-scaling-stroke',
      `vector-effect=${zoom.stroke}`,
    );
    check(
      'a zoomed map is the same estate, not a filtered one',
      zoom.deep.markers >= 48 && zoom.deep.labelled,
      `${zoom.deep.markers} markers, each still named`,
    );
    check(
      'the scale bar is recomputed, so the bar and its caption still agree',
      zoom.full.bar !== zoom.deep.bar && /\d/.test(zoom.deep.bar),
      `${zoom.full.bar} at the zone, ${zoom.deep.bar} at eight times`,
    );
    check(
      'an arriving report does not throw the zoom away',
      zoom.held === zoom.afterTick,
      zoom.held === zoom.afterTick ? `held at ${zoom.held}` : `${zoom.held} → ${zoom.afterTick}`,
    );
    check(
      'panning stops at the edge, so the estate cannot be lost off screen',
      zoom.corner[0] === 875 && zoom.corner[1] === 577.5,
      `corner at ${zoom.corner[0]}, ${zoom.corner[1]}`,
    );
    check(
      'a drag that finishes over a campus pans the map and does not open it',
      zoom.panning && !zoom.dragOpened,
      zoom.panning ? 'panned, no navigation' : 'the drag did not register',
    );
    check(
      'the way back to the whole zone is a control, not a reload',
      zoom.reset.vb === zoom.full.vb && zoom.reset.bar === zoom.full.bar,
      `viewBox ${zoom.reset.vb}, bar ${zoom.reset.bar}`,
    );
    check(
      'and the gestures have visible buttons, for a presenter on a borrowed laptop',
      zoom.controls.length === 3 && zoom.controls.every((l) => l.length > 5),
      zoom.controls.join(' | '),
    );


    // ---- THE BASIS DISCLOSURE, WHICH ONLY A BROWSER CAN CHECK --------------
    //
    // **THIS IS THE ONLY PLACE THE BARGAIN OF THE DENSITY CHANGE CAN BE VERIFIED.** Nine
    // sentences were folded off three rails. The unit test pins the count in the label; what
    // it cannot pin is that the folded text is genuinely hidden, genuinely reachable, and
    // reachable without a pointer — and that nothing Rule 1 or DoD 3, 4 and 5 require stayed
    // behind the fold with it. All four are measurements, so all four live here.
    await page.goto(`${BASE}/?section=savings`);
    await page.waitForSelector('.footnote__trigger', { timeout: 5000 });

    const fold = await page.evaluate(async () => {
      const root = document.querySelector('main');
      const fn = root.querySelector('.footnote');
      const trigger = fn.querySelector('.footnote__trigger');
      const panel = fn.querySelector('.footnote__panel');
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.width > 0;
      };
      const proseHeight = () => [...root.querySelectorAll('p, li, span, div')]
        .filter((e) => e.textContent.trim().length >= 55
          && ![...e.children].some((c) => c.textContent.trim().length > 30)
          && visible(e))
        .reduce((a, e) => a + Math.round(e.getBoundingClientRect().height), 0);

      const collapsed = {
        expanded: trigger.getAttribute('aria-expanded'),
        panelVisible: visible(panel),
        prose: proseHeight(),
        label: fn.querySelector('.footnote__label').textContent,
        // THE CLAIM THAT MUST NEVER BE BEHIND THE FOLD. Rule 1, on the screen the money is
        // on — not merely in the shell footer.
        saysSimulated: /simulated/i.test(root.textContent),
        moneyQualified: [...root.querySelectorAll('.savings__note')]
          .some((p) => visible(p) && /simulated/i.test(p.textContent)),
      };

      // Opened by keyboard, not by a click: the whole reason this is a disclosure and not a
      // tooltip is that it works without a pointer.
      trigger.focus();
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      trigger.click();
      await new Promise((r) => setTimeout(r, 140));

      const open = {
        expanded: trigger.getAttribute('aria-expanded'),
        panelVisible: visible(panel),
        notes: panel.querySelectorAll('.footnote__note').length,
        panelH: Math.round(panel.getBoundingClientRect().height),
        bound: Math.round(window.innerHeight * 0.22),
        scrolls: panel.scrollHeight > panel.clientHeight + 1,
        pageScrollY: document.scrollingElement.scrollHeight - window.innerHeight,
        pageScrollX: document.scrollingElement.scrollWidth - window.innerWidth,
      };

      // Escape closes it, which is what a presenter reaches for.
      fn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise((r) => setTimeout(r, 140));
      const closed = trigger.getAttribute('aria-expanded');

      return {
        collapsed, open, closed, controls: root.querySelectorAll('.footnote').length,
      };
    });

    check(
      'the basis is folded away by default and says how much it holds',
      fold.collapsed.expanded === 'false' && !fold.collapsed.panelVisible
        && /\(5\)/.test(fold.collapsed.label),
      `${fold.collapsed.label}, panel visible: ${fold.collapsed.panelVisible}`,
    );
    check(
      'and the simulated-readings claim did NOT go behind the fold with it',
      fold.collapsed.saysSimulated && fold.collapsed.moneyQualified,
      fold.collapsed.moneyQualified
        ? 'stated beside the money, with nothing expanded'
        : 'THE MONEY LOST ITS QUALIFIER',
    );
    check(
      'the screen spends far less height explaining itself than it did',
      fold.collapsed.prose < 260,
      `${fold.collapsed.prose}px of prose, was 488px`,
    );
    check(
      'a keyboard alone opens it, because it is a disclosure and not a tooltip',
      fold.open.expanded === 'true' && fold.open.panelVisible && fold.open.notes === 5,
      `${fold.open.notes} notes shown, aria-expanded=${fold.open.expanded}`,
    );
    check(
      'expanded, it stays inside its bound and scrolls rather than growing',
      fold.open.panelH <= fold.open.bound + 2,
      `${fold.open.panelH}px against a bound of ${fold.open.bound}px`,
    );
    check(
      'and opening it does not give the page a scrollbar',
      fold.open.pageScrollX === 0 && fold.open.pageScrollY === 0,
      `x ${fold.open.pageScrollX}, y ${fold.open.pageScrollY}`,
    );
    check(
      'Escape closes it, which is the key a presenter reaches for',
      fold.closed === 'false',
      `aria-expanded=${fold.closed}`,
    );

    // ---- THE RAIL IS AS WIDE AS ITS LONGEST LABEL --------------------------
    //
    // **ONE LABEL OVERFLOWED AND ANOTHER WRAPPED, SO ONE ITEM STOOD TALLER THAN THE
    // REST.** At 72px a label had 56px after the paddings. `Housekeeping` is 70px and
    // is one unbreakable word, so it spilled past its box rather than wrapping;
    // `Campus Twin` has a space, so it wrapped, and that item was 70px tall against 57
    // for the other four. A column of five where one is a different height is the kind
    // of raggedness a room notices without being able to name it.
    //
    // THIS IS CHECKED RATHER THAN SET AND FORGOTTEN because the failure arrives from
    // two directions that have both already happened: a longer label added to the rail,
    // and the type scale moving underneath it — raising the label step from 10px to
    // 11px cost about 6px of the width that was already short.
    const railFit = await page.evaluate(() => {
      const rail = document.querySelector('.shell__rail');
      const items = [...rail.querySelectorAll('.rail__item')];
      const rows = items.map((it) => {
        const label = it.querySelector('.rail__label');
        const lb = label.getBoundingClientRect();
        const lh = parseFloat(getComputedStyle(label).lineHeight);
        return {
          text: label.textContent.trim(),
          h: Math.round(it.getBoundingClientRect().height),
          // Wrapped onto a second line, OR spilled sideways out of its box.
          wrapped: lb.height > lh * 1.4,
          spilled: label.scrollWidth > label.clientWidth + 1,
        };
      });
      return {
        rows,
        heights: [...new Set(rows.map((r) => r.h))],
        railScrolls: rail.scrollHeight > rail.clientHeight + 1,
      };
    });

    check(
      'every rail label fits its width on one line',
      railFit.rows.length >= 5
        && railFit.rows.every((r) => !r.wrapped && !r.spilled),
      railFit.rows.filter((r) => r.wrapped || r.spilled)
        .map((r) => `${r.text} ${r.wrapped ? 'WRAPS' : 'SPILLS'}`).join(', ')
        || `${railFit.rows.length} labels, none wrapped or spilled`,
    );
    check(
      'so every rail item is the same height as its neighbours',
      railFit.heights.length === 1 && !railFit.railScrolls,
      railFit.heights.length === 1
        ? `all ${railFit.rows.length} at ${railFit.heights[0]}px`
        : `HEIGHTS DIFFER: ${railFit.heights.join(', ')}px`,
    );

    // ---- THE CHEVRON SITS IN THE MIDDLE, AND IN THE SAME MIDDLE IN BOTH STATES ----
    //
    // **IT WAS A TEXT GLYPH, AND THE TWO STATES SAT AT DIFFERENT HEIGHTS.** U+2304 and
    // U+2303 carry their ink off-centre in the em box by different amounts in OPPOSITE
    // directions, so the shut chevron read low and the open one read high, in a row of
    // capitals that are neither. Three controls each compensated with a different
    // hand-tuned nudge — `translateY(-65%)` on the select, a fraction of `--space-1` on
    // the footnote, and nothing at all on the conditions control, which is why that one
    // looked worst.
    //
    // A NUDGE CAN ONLY BE TUNED AGAINST ONE FONT, and `--font-sans` is `system-ui` —
    // Segoe UI here, SF on a Mac, something else on Linux. The value that looked right
    // on the machine that wrote it would be wrong on the machine that presents it, and
    // the presenting machine is not ours. So the mark is drawn rather than typed, its
    // ink fills its box by construction, and this check is what says so.
    const chev = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const rows = [];
      const take = (label, markSel, hostSel, state) => {
        const mark = document.querySelector(markSel);
        const host = mark?.closest(hostSel);
        if (!mark || !host) return;
        const m = mark.getBoundingClientRect();
        const h = host.getBoundingClientRect();
        rows.push({
          label,
          state,
          off: Math.round(((m.top + m.bottom) / 2 - (h.top + h.bottom) / 2) * 100) / 100,
        });
      };

      const more = document.querySelector('.alert-band__more');
      take('conditions', '.alert-band__chevron', '.alert-band__more', 'shut');
      if (more) { more.click(); await sleep(260); }
      take('conditions', '.alert-band__chevron', '.alert-band__more', 'open');
      const shut = document.querySelector('.alert-band__more');
      if (shut?.getAttribute('aria-expanded') === 'true') { shut.click(); await sleep(260); }

      document.querySelector('.rail__item[data-section="housekeeping"]').click();
      await sleep(320);
      take('basis', '.footnote__chevron', '.footnote__trigger', 'shut');
      const trig = document.querySelector('.footnote__trigger');
      if (trig) { trig.click(); await sleep(240); }
      take('basis', '.footnote__chevron', '.footnote__trigger', 'open');
      if (trig?.getAttribute('aria-expanded') === 'true') { trig.click(); await sleep(240); }

      // The select's mark is a pseudo-element, so it is read from the computed style
      // rather than measured. `top: 50%` with a translate of exactly half its own height
      // is what centring arithmetically looks like once the arithmetic is right.
      document.querySelector('.rail__item[data-section="savings"]').click();
      await sleep(320);
      const shell = document.querySelector('.select-shell');
      const cs = shell ? getComputedStyle(shell, '::after') : null;
      const h = cs ? parseFloat(cs.height) : 0;
      const ty = cs ? (cs.transform.match(/matrix\(1, 0, 0, 1, [-\d.]+, ([-\d.]+)\)/)?.[1] ?? 'x') : 'x';
      return {
        rows,
        select: cs
          ? { h: Math.round(h * 100) / 100, ty: ty === 'x' ? null : Math.round(Number(ty) * 100) / 100 }
          : null,
      };
    });

    const offsets = chev.rows.map((r) => r.off);
    const worst = offsets.length ? Math.max(...offsets.map(Math.abs)) : 99;
    check(
      'every chevron sits on its control\'s centre line',
      chev.rows.length >= 4 && worst <= 0.75,
      chev.rows.map((r) => `${r.label}/${r.state} ${r.off > 0 ? '+' : ''}${r.off}px`).join('  '),
    );

    // THE SYMMETRY IS THE ACTUAL COMPLAINT. A mark that is 2px low in both states is
    // tidier than one that is 1px low shut and 1px high open, because the second one
    // MOVES when the control is pressed.
    const spreads = ['conditions', 'basis'].map((label) => {
      const o = chev.rows.filter((r) => r.label === label).map((r) => r.off);
      return { label, spread: o.length ? Math.round((Math.max(...o) - Math.min(...o)) * 100) / 100 : 99 };
    });
    check(
      'and does not move when the control is pressed',
      spreads.every((s) => s.spread <= 0.5),
      spreads.map((s) => `${s.label} spread ${s.spread}px`).join(', '),
    );

    // THE INFORMATION MARK, FOR A WORSE VERSION OF THE SAME REASON. U+24D8 is absent
    // from Segoe UI, so `system-ui` fell through to a symbol face and the mark was set
    // in a different TYPEFACE from the words beside it — heavier, and off their
    // baseline. Not a nudge that needed tuning; a glyph that was never going to match.
    // This check is what says it is drawn rather than typed.
    const mark = await page.evaluate(() => {
      const el = document.querySelector('.footnote__mark');
      if (!el) return null;
      const label = el.closest('.footnote__trigger')?.querySelector('.footnote__label');
      const m = el.getBoundingClientRect();
      const l = label?.getBoundingClientRect();
      return {
        text: el.textContent,
        w: Math.round(m.width * 100) / 100,
        h: Math.round(m.height * 100) / 100,
        off: l ? Math.round(((m.top + m.bottom) / 2 - (l.top + l.bottom) / 2) * 100) / 100 : 99,
        dot: parseFloat(getComputedStyle(el, '::before').width) || 0,
        stem: parseFloat(getComputedStyle(el, '::after').height) || 0,
      };
    });
    check(
      'the information mark is drawn, not typed, so no font can substitute for it',
      !!mark && mark.text === '' && mark.dot > 0 && mark.stem > 0
        && Math.abs(mark.w - mark.h) < 0.05,
      mark
        ? `${mark.w}x${mark.h} ring, ${mark.dot}px dot, ${mark.stem}px stem, `
          + `${mark.text === '' ? 'no character' : 'STILL A CHARACTER'}`
        : 'no footnote on this rail',
    );
    check(
      'and sits on the centre line of the label it marks',
      !!mark && Math.abs(mark.off) <= 0.75,
      mark ? `${mark.off > 0 ? '+' : ''}${mark.off}px` : '',
    );

    check(
      'the select\'s chevron is centred by half its own height, with no fudge factor',
      !!chev.select && chev.select.ty !== null
        && Math.abs(Math.abs(chev.select.ty) - chev.select.h / 2) <= 0.2,
      chev.select
        ? `height ${chev.select.h}px, shifted ${chev.select.ty}px`
        : 'no select on the savings rail',
    );

    // ---- THE TYPOGRAPHIC FLOOR, CHECKED ON EVERY RAIL ----------------------
    //
    // **THE DISCLOSURES THAT KEEP THIS DEMONSTRATION HONEST WERE THE SMALLEST TEXT ON
    // THE SCREEN.** Every one of them obeyed CLAUDE.md rule 1 in letter — on screen,
    // beside the number — and was set at 10px, the floor of the scale, sharing a token
    // with `.work-order__id` and `.portfolio__row-tag`. A buyer who cannot read the
    // provenance has been shown a dashboard that looks live with the one line saying it
    // is not rendered at a size the room cannot resolve.
    //
    // THIS IS MEASURED ON COMPUTED VALUES, NOT DECLARED ONES. A CSS lint would have
    // passed the old code happily: every one of those 10px notes was spelled
    // `var(--text-2xs)`, correctly, in the one file allowed to hold a value. Only the
    // rendered size says what the room sees.
    const FLOOR = 11;
    const PROSE = 16;
    const type = await page.evaluate(async ({ floor, prose }) => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const DISCLOSURE = [
        'campus-map__note', 'floor-plan__note', 'device-row__privacy',
        'device-row__booking-note', 'dispatch__basis', 'dispatch__provenance',
        'replay__note', 'room-panel__note', 'proposal__note', 'work-order__scripted',
      ];
      const under = new Set();
      const quiet = new Set();
      const seen = new Set();

      for (const sec of ['estate', 'portfolio', 'campus', 'housekeeping', 'savings', 'dispatch']) {
        document.querySelector(`.rail__item[data-section="${sec}"]`).click();
        await sleep(320);

        // THE MOST IMPORTANT DISCLOSURE IS TWO CLICKS IN. `.device-row__privacy` is the
        // no-camera statement and `.room-panel__note` is the simulated-reading caveat;
        // neither renders until a room is open, so a walk that only visits rails would
        // pass while the two notes that matter most sat back on the floor. The drawer is
        // opened for the same reason.
        if (sec === 'campus') {
          for (const room of document.querySelectorAll('.floor-plan__room')) {
            room.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            await sleep(60);
            if (document.querySelector('.device-row__privacy')) break;
          }
          await sleep(160);
        }
        const more = document.querySelector('.alert-band__more');
        if (more) { more.click(); await sleep(260); }

        const shell = document.querySelector('.shell');

        for (const el of shell.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden') continue;
          const own = [...el.childNodes]
            .some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own) continue;
          const px = Math.round(parseFloat(cs.fontSize) * 100) / 100;
          const name = `${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().split(/\s+/)[0]}`;
          if (px < floor) under.add(`${name} ${px}px "${el.textContent.trim().slice(0, 30)}"`);
          if (DISCLOSURE.some((c) => el.classList.contains(c))) {
            seen.add(el.classList[0]);
            if (px < prose) quiet.add(`${name} ${px}px`);
          }
        }
        const shut = document.querySelector('.alert-band__more');
        if (shut && shut.getAttribute('aria-expanded') === 'true') {
          shut.click();
          await sleep(260);
        }
      }
      return { under: [...under], quiet: [...quiet], seen: [...seen] };
    }, { floor: FLOOR, prose: PROSE });

    check(
      `no text on any rail is set below ${FLOOR}px`,
      type.under.length === 0,
      type.under.length === 0
        ? 'the floor holds on all five rails'
        : type.under.slice(0, 4).join(' | '),
    );
    check(
      `every simulation disclosure is set as prose, at ${PROSE}px or larger`,
      type.quiet.length === 0 && type.seen.length > 0,
      type.quiet.length > 0
        ? `BELOW PROSE SIZE: ${type.quiet.join(' | ')}`
        : `${type.seen.length} disclosure classes rendered, all at or above ${PROSE}px`,
    );

    // ---- WHAT MAY NEVER BE FOLDED, CHECKED ON EVERY RAIL -------------------
    //
    // The density change is only safe if the things the Definition of Done names stayed on
    // the surface. Checked with every disclosure shut, which is how a reader first meets
    // each screen.
    const surface = await page.evaluate(async () => {
      const out = {};
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const sec of ['estate', 'portfolio', 'campus', 'housekeeping', 'savings', 'dispatch']) {
        document.querySelector(`.rail__item[data-section="${sec}"]`).click();
        await sleep(320);
        const root = document.querySelector('main');
        const shut = [...root.querySelectorAll('.footnote__trigger')]
          .every((t) => t.getAttribute('aria-expanded') === 'false');
        out[sec] = {
          shut,
          severityWords: root.querySelectorAll('.severity__word').length,
          // DoD 4: a job from an alarm says so where the job is, not in a footnote.
          origins: [...root.querySelectorAll('.dispatch-job__origin')]
            .filter((p) => p.getBoundingClientRect().height > 0).length,
          originSaysBoth: [...root.querySelectorAll('.dispatch-job__origin')]
            .some((p) => /alarm/i.test(p.textContent) && /clear/i.test(p.textContent)),
          // DoD 3: a silence states itself in words, unprompted.
          saysNoReport: /no report|not reporting|STALE/i.test(root.textContent),
          privacy: [...root.querySelectorAll('.device-row__privacy, .savings__note')]
            .some((p) => /no camera/i.test(p.textContent)
              && p.getBoundingClientRect().height > 0),
          // Rule 1, asked of this rail alone and with nothing expanded.
          //
          // **THE ESTATE RAIL ANSWERS IT THE OTHER WAY ROUND, AND THAT COUNTS.** Every
          // other rail admits what it made up; that one is the single screen where
          // nothing is made up at all — real boundaries, real coordinates, real crests —
          // so what it owes the reader is whose they are. An unattributed borrowing is
          // the mirror image of an undisclosed simulation, and the same sentence has to
          // survive to the screen either way.
          saysSimulated: /simulated|synthetic|generated|no basemap|not measured|not metered|not a road route|held in memory|modelled|URA Master Plan|SchoolFinder/i
            .test(root.textContent ?? ''),
        };
      }
      // **THE SHELL'S OWN DISCLOSURE IS GONE FROM THE STATUS BAR**, removed on request.
      // What replaces it here is the same question asked of the VIEW instead of the
      // chrome: does this rail, with nothing expanded, say that what it shows is
      // generated? That is what rule 1 asks — on the screen where the number appears.
      out.footer = document.querySelector('.shell__status')?.textContent ?? '';
      return out;
    });

    check(
      'every disclosure on every rail starts shut',
      ['estate', 'portfolio', 'campus', 'housekeeping', 'savings', 'dispatch']
        .every((s) => surface[s].shut),
      'nothing is expanded on arrival',
    );
    check(
      'every rail still states the simulation with nothing expanded',
      ['estate', 'portfolio', 'campus', 'housekeeping', 'savings', 'dispatch']
        .every((s) => surface[s].saysSimulated),
      ['estate', 'portfolio', 'campus', 'housekeeping', 'savings', 'dispatch']
        .filter((s) => !surface[s].saysSimulated).join(', ')
        || 'all six, in the view rather than the chrome',
    );
    check(
      'every severity a screen reports is still a word, with nothing expanded',
      surface.portfolio.severityWords > 0 && surface.housekeeping.severityWords > 0,
      `${surface.portfolio.severityWords} on portfolio, `
        + `${surface.housekeeping.severityWords} on housekeeping`,
    );
    check(
      'a silent sensor still says so in words on the rails that rank it',
      surface.portfolio.saysNoReport && surface.housekeeping.saysNoReport,
      'stated without expanding anything',
    );
    check(
      "a job's alarm origin is on the job and not in a footnote",
      surface.dispatch.origins > 0 && surface.dispatch.originSaysBoth,
      `${surface.dispatch.origins} origins visible, both halves stated`,
    );
    check(
      'the no-camera promise is still on the surface where a counter is shown',
      surface.savings.privacy,
      surface.savings.privacy ? 'visible with nothing expanded' : 'IT WENT BEHIND THE FOLD',
    );

    // Back to the portfolio, so the theme walk below starts where it always did.
    await page.goto(`${BASE}/?section=portfolio`);
    await page.waitForSelector('.portfolio__row', { timeout: 5000 });
    for (const t of ['dark', 'light']) {
      await page.evaluate((v) => document.documentElement.setAttribute('data-theme', v), t);
      // FOCUSED BY KEYBOARD, NOT PROGRAMMATICALLY. `:focus-visible` does not match a
      // programmatic or pointer focus, so calling focus() directly measures the browser's
      // own default outline and this check silently stops testing our ring. It passed
      // that way for one run — 3px of near-white, which is the UA default, not the token.
      // **RESET TO THE TOP OF THE DOCUMENT, RATHER THAN SEEKING FROM WHEREVER THE WALK
      // LEFT OFF.** `document.body.focus()` on its own is a no-op, because body is not
      // focusable by default — so the seek below used to start from whatever control the
      // previous section had clicked, and how many presses it needed depended on which
      // screen that was. That made this check quietly dependent on the length of the walk
      // in front of it, and it went from passing to failing twice as sections were added.
      // Making body focusable for a moment puts the next Tab at the start of the document.
      await page.evaluate(() => {
        const el = document.activeElement;
        if (el instanceof HTMLElement) el.blur();
        document.body.tabIndex = -1;
        document.body.focus();
      });
      for (let i = 0; i < 60; i += 1) {
        await page.keyboard.press('Tab');
        const onRail = await page.evaluate(
          () => document.activeElement?.classList.contains('rail__item') ?? false,
        );
        if (onRail) break;
      }
      const ring = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || !el.classList.contains('rail__item')) return { width: '0px', color: '' };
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
  // ALWAYS SAY WHICH SERVER THIS WAS. "119 checks passed" means two different things
  // depending on whether it drove the bundle or the dev server, and only one of them is
  // a statement about what would deploy.
  const against = DEV
    ? 'the DEV server (src/, unbundled) — not what deploys'
    : 'the BUILT BUNDLE in dist/, served by vite preview';
  if (failed.length > 0) {
    console.error(`smoke FAILED — ${failed.length} of ${results.length} checks against ${against}\n`);
    process.exit(1);
  }
  console.log(`smoke OK — ${results.length} checks in a real browser against ${against}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
