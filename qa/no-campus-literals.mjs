/**
 * no-campus-literals.mjs — the mechanical half of DoD 2. Task 6.2.
 *
 * DoD 2 is the promise that onboarding the next campus needs no new code. The way that
 * promise dies is small and invisible: a view special-cases the pilot to get a screenshot
 * right, a scenario is keyed on a school id "just for the demo", a header hardcodes the
 * one school it was rehearsed with. None of it breaks anything. All of it means the
 * forty-ninth campus needs a developer.
 *
 * So no module outside `src/data/` may name a campus. Views take a campus object and
 * render whatever is in it; if a view needs to know which campus is the pilot, it reads
 * `PILOT_CAMPUS_ID` from the roster, which is a designation the client can move.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';
import { CAMPUSES } from '../src/data/roster.js';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** Only the data layer may name a school. */
const ALLOWED = ['src/data/roster.js'];

/** Every campus id, and every campus name, as things that must not appear elsewhere. */
const FORBIDDEN = CAMPUSES.flatMap((c) => [
  [c.id, `campus id "${c.id}"`],
  [c.name, `campus name "${c.name}"`],
]);

/** Comments may discuss a school; they do not couple code to one. */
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
    if (!/\.(?:js|css|html)$/.test(name)) continue;
    const rel = relative(ROOT, full).split('\\').join('/');
    if (ALLOWED.includes(rel)) continue;

    const lines = readFileSync(full, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (COMMENT.test(line)) return;
      for (const [needle, what] of FORBIDDEN) {
        if (line.includes(needle)) {
          failures.push(`  ${rel}:${i + 1}  ${what}\n      ${line.trim()}`);
          return;
        }
      }
    });
  }
}

walk(join(ROOT, 'src'));

if (failures.length > 0) {
  console.error('\na campus is named outside src/data/\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nDoD 2: onboarding the next campus must need no new code. Take the campus as data '
    + 'and render what is in it; read PILOT_CAMPUS_ID or SCENARIO_HOSTS from the roster '
    + 'if the view genuinely needs a designation.\n',
  );
  process.exit(1);
}

console.log(
  `no-campus-literals OK — none of ${CAMPUSES.length} campuses is named outside the data layer.`,
);
