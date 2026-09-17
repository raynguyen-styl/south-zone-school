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
 *
 * AND IT CHECKS THAT THE SCRIPT CARRIES IT, not merely that the output does. `index.html`
 * has the same phrase in a `<meta name="description">` tag, which is enough to satisfy a
 * naive "is it in there anywhere" check while the on-screen disclosure has been deleted.
 * That gap was live until `szs-uat-deployment` moved this gate into the image build and
 * tested it by actually breaking the constant. See the note beside `foundInScript`.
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
/**
 * Counted separately, and this is the whole point of the gate.
 *
 * **THE SCRIPT BUNDLE IS WHAT PUTS THE SENTENCE ON SCREEN.** `index.html` also carries the
 * phrase, in a `<meta name="description">` tag that no visitor ever sees — so a build
 * whose on-screen disclosure had been deleted outright still satisfied a check that merely
 * asked whether the phrase appeared *somewhere* in the output.
 *
 * That was not hypothetical. It was found by deleting `DISCLOSURE` from
 * `src/config/env.js`, replacing it with "Live facilities telemetry", and watching
 * `docker compose build` succeed with `present in 1 of 3 built assets`. The one was the
 * meta tag. CLAUDE.md rule 1 says anything simulated says so **on screen**, and invisible
 * metadata is not a screen.
 */
let foundInScript = 0;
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
    if (!readFileSync(full, 'utf8').includes(REQUIRED)) continue;
    found += 1;
    if (name.endsWith('.js')) foundInScript += 1;
  }
}

walk(dist);

if (found === 0) {
  console.error(
    `\nthe disclosure is not in the built output at all\n\n  expected to find: "${REQUIRED}"`
    + `\n  scanned ${scanned.length} built asset(s)\n\n`
    + 'A build that has lost its simulation disclosure looks entirely normal. That is '
    + 'exactly why this gate exists.\n',
  );
  process.exit(1);
}

if (foundInScript === 0) {
  console.error(
    `\nthe disclosure is in the built output but NOT in any script\n\n`
    + `  expected to find: "${REQUIRED}"\n`
    + `  found in ${found} of ${scanned.length} asset(s), none of them a script\n\n`
    + 'The status bar is drawn by the bundle, so the sentence has to survive into the\n'
    + 'JavaScript. `index.html` carries the same phrase in a <meta name="description">\n'
    + 'tag that nobody ever sees — if that is all this gate found, the disclosure is gone\n'
    + 'from the screen and only the metadata is left.\n\n'
    + 'CLAUDE.md rule 1: anything simulated says so ON SCREEN.\n',
  );
  process.exit(1);
}

console.log(
  `disclosure OK — "${REQUIRED}" present in ${found} of ${scanned.length} built assets, `
  + `${foundInScript} of them a script.`,
);
