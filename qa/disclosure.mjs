/**
 * disclosure.mjs — the built bundle still admits it is simulated. Task 7.3.
 *
 * CLAUDE.md rule 1: anything simulated says so on screen, permanently, without being
 * asked. The failure mode this guards against is invisible — a refactor drops the status
 * field, or a minifier tree-shakes the constant, and the build looks completely normal.
 * The only thing missing is the sentence that keeps the demonstration honest, and nobody
 * notices until an evaluator believes the readings are real.
 *
 * Checks the DURABLE half of the sentence. The wording will be edited; the claim that no
 * sensor is installed will not.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/**
 * The phrase that must survive to production.
 *
 * A claim about PROVENANCE, not connectivity. "No database is connected" goes stale the
 * first time anything is wired up, and a disclosure that has quietly become false is
 * worse than no disclosure at all.
 */
const REQUIRED = 'no sensor is installed';

const dist = join(ROOT, 'dist');

if (!existsSync(dist)) {
  console.error(
    '\ndist/ is missing. Run `npm run build` before this gate.\n'
    + 'This check exists to catch a disclosure lost during bundling, which means it has '
    + 'to read what was actually bundled.\n',
  );
  process.exit(1);
}

let found = 0;
const scanned = [];

/**
 * Walks the built output looking for the phrase.
 * @param {string} dir the directory
 * @returns {void}
 */
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!/\.(?:js|html|css)$/.test(name)) continue;
    scanned.push(name);
    if (readFileSync(full, 'utf8').includes(REQUIRED)) found += 1;
  }
}

walk(dist);

if (found === 0) {
  console.error(
    `\nthe disclosure is not in the built output\n\n  expected to find: "${REQUIRED}"`
    + `\n  scanned ${scanned.length} built asset(s)\n\n`
    + 'A build that has lost its simulation disclosure looks entirely normal. That is '
    + 'exactly why this gate exists.\n',
  );
  process.exit(1);
}

console.log(
  `disclosure OK — "${REQUIRED}" present in ${found} of ${scanned.length} built assets.`,
);
