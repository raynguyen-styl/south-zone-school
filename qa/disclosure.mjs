/**
 * disclosure.mjs — the built bundle still admits it is simulated. Task 7.3.
 *
 * CLAUDE.md rule 1: anything simulated says so on screen, permanently, without being
 * asked. The failure mode this guards against is invisible — a refactor drops the status
 * field, or a minifier tree-shakes the constant, and the build looks completely normal.
 * The only thing missing is the sentence that keeps the demonstration honest, and nobody
 * notices until an evaluator believes the readings are real.
 *
 * **IT USED TO CHECK ONE SENTENCE AND NOW CHECKS FIVE.** The status bar's global
 * disclosure — "SIMULATED — no sensor is installed; every reading is generated in the
 * browser" — was removed on request: it was 428px, a third of the bar at 1280, where the
 * bar then scrolled sideways.
 *
 * Deleting this gate with it would have been the wrong move. Its subject was never that
 * ONE sentence; it is that provenance reaches the built screen. Each rail already makes
 * the claim for itself, in the view rather than the chrome and without being asked,
 * which is what rule 1 asks for — on the screen where the number appears. So the gate
 * now requires all five, and a build that loses any one of them fails.
 *
 * EACH PHRASE IS THE DURABLE HALF OF ITS SENTENCE. The wording around them will be
 * edited; the claims will not.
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
 * The phrases that must survive to production — one per rail, so no screen can lose its
 * provenance while the others carry the build.
 *
 * Claims about PROVENANCE, not connectivity. "No database is connected" goes stale the
 * first time anything is wired up, and a disclosure that has quietly become false is
 * worse than no disclosure at all.
 *
 * Savings is in this list twice over in spirit: it is the rail where the number is
 * MONEY, and a simulated saving read as a metered one is the single most expensive
 * misunderstanding this demonstration could leave in the room.
 */
const REQUIRED_PHRASES = [
  ['portfolio + dispatch map', 'no basemap, no network request'],
  ['campus floor plan', 'Synthetic layout'],
  ['housekeeping levels', 'not measured'],
  ['savings, beside the money', 'Simulated readings, not metered consumption'],
  ['dispatch route', 'not a road route'],
  // The two surfaces added for the brief's §13 gaps. Both are places a reader could
  // most easily mistake generated data for telemetry: a washroom board looks exactly
  // like an operations board, and a coloured floor plan is the likeliest thing in this
  // prototype to be photographed.
  ['washroom cluster', 'no sensor is installed at this campus'],
  ['energy overlay', 'not metered consumption — no meter is installed'],
  // The estate map. Two claims of PROVENANCE rather than of simulation — whose
  // boundaries, whose crests — because this is the one screen where everything drawn
  // is real and borrowed, and a borrowed thing unattributed is the mirror-image failure
  // of a simulated thing undisclosed.
  ['estate map boundaries', 'URA Master Plan 2019'],
  ['estate map crests', 'as published on MOE SchoolFinder'],
  // The authored floor plan: a real footprint, and the sentence that says the rooms in it
  // are not.
  ['authored site plan', 'Building footprint from OpenStreetMap'],
];

/** Kept for the messages, which read better naming one thing. */
const REQUIRED = REQUIRED_PHRASES.map(([, p]) => p).join('" / "');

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
    const text = readFileSync(full, 'utf8');
    // EVERY phrase, not any of them. A build that keeps four and drops the fifth has a
    // screen that no longer says what it is showing.
    if (!REQUIRED_PHRASES.every(([, phrase]) => text.includes(phrase))) continue;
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
