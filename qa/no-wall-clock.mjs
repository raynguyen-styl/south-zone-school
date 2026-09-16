/**
 * no-wall-clock.mjs — time enters this application in one place. Task 7.5.
 *
 * `src/main.js` reads the clock and the timer; everything below it takes time as an
 * argument. That is what makes the thresholds, the twin roll-up and the simulation
 * testable in Node without a fake clock — and, more importantly for this demo, it is what
 * lets `?speed=60` work at all. A module that calls `Date.now()` on its own does not know
 * the demo clock exists and will disagree with every timestamp on the screen.
 *
 * DoD 3 depends on this too: staleness is counted in MISSED REPORTS, never in elapsed
 * time. A module that can reach the wall clock is a module that can be tempted to
 * subtract two timestamps, and at 60× that rule declares the whole estate dead in
 * seconds.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** The composition root, and only the composition root. */
const ALLOWED = ['src/main.js'];

/** Wall-clock and timer entry points. */
const CLOCK = /\b(?:Date\.now\s*\(|new\s+Date\s*\(\s*\)|performance\.now\s*\(|setInterval\s*\(|setTimeout\s*\()/;

/** Comments may discuss the rule; they do not call anything. */
const COMMENT = /^\s*(?:\/\*|\*|\/\/)/;

const failures = [];

/**
 * Walks a directory tree collecting violations.
 * @param {string} dir the directory
 * @returns {void}
 */
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === 'node_modules' || name === 'dist' || name === '.git') continue;
      walk(full);
      continue;
    }
    if (!name.endsWith('.js')) continue;
    const rel = relative(ROOT, full).split('\\').join('/');
    if (ALLOWED.includes(rel)) continue;

    const lines = readFileSync(full, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (COMMENT.test(line)) return;
      if (CLOCK.test(line)) {
        failures.push(`  ${rel}:${i + 1}\n      ${line.trim()}`);
      }
    });
  }
}

walk(join(ROOT, 'src'));

if (failures.length > 0) {
  console.error('\nwall-clock or timer access outside src/main.js\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nTake the instant as an argument. main.js is the only module that reads the clock, '
    + 'because the demo clock can run faster than real time and anything that reads the '
    + 'wall clock directly will disagree with every timestamp on the screen.\n',
  );
  process.exit(1);
}

console.log('no-wall-clock OK — time enters through src/main.js only.');
