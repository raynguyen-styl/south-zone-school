/**
 * disclosure.mjs — the built bundle still says where its numbers come from.
 *
 * CLAUDE.md rule 1: the screen states its data source. The failure mode this guards against
 * is invisible — a refactor drops a constant, or a minifier tree-shakes it, and the build
 * looks completely normal. The only thing missing is the sentence that says what drives the
 * readings, and nobody notices until an evaluator reads a demonstration as a live estate.
 *
 * **WHAT IT CHECKS CHANGED WITH WHAT THE SCREEN SAYS.** Every caption describing the
 * product as simulated came off the screen at Ray's direction of 24 September 2026. What
 * remains, and what this gate requires, is the data source's sentence in each mode, the
 * stream's state, and the licence attributions a layout decision cannot discharge.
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
  // WHAT DRIVES THE DEMONSTRATION'S READINGS. A claim about the producer rather than about
  // connectivity: "no database is connected" goes stale the first time anything is wired
  // up, and a sentence that has quietly become false is worse than none.
  ['the demonstration source sentence', 'driven by the control board'],

  // THE OTHER MODE HAS TO BE ABLE TO SAY THE SAME THING. In live the sentence is composed
  // by the API and printed verbatim, so what has to survive bundling is the machinery that
  // prints it rather than the words themselves.
  ['the live source sentence', 'Readings are read from the API'],

  // A FROZEN SCREEN LOOKS EXACTLY LIKE A QUIET ESTATE, which is the whole reason this one
  // exists: the last paint stays up, every number still reads as current, and nothing about
  // the picture says the feed died four minutes ago.
  ['the stopped-stream sentence', 'The stream has stopped'],

  // A SCHOOL THAT HAS NOT REPORTED MUST NOT BE DRAWN AS HEALTHY. Criterion 3, at the moment
  // it is most visible: the climax of the onboarding demonstration.
  ['the awaiting-first-report sentence', 'Waiting for the first report'],

  // THE TWO THINGS ON SCREEN THAT ARE REAL AND BORROWED. Unattributed borrowed data is the
  // mirror image of undisclosed simulated data, and the estate map is where both live.
  ['the estate map boundaries', 'URA Master Plan 2019'],
  ['the estate map crests', 'as published on MOE SchoolFinder'],

  // THE FOOTPRINT'S LICENCE. OpenStreetMap's ODbL requires the attribution; it is on the
  // session menu's licence row at every altitude.
  ['the school plan footprint', 'Building footprint from OpenStreetMap'],


  // **THE CLOCK LINE'S STATE WORDS.** Every caption came off the frame at Ray's direction;
  // what is on screen without interaction is the data source's name in the clock line, and when
  // the stream has stopped or has not yet reported, these two phrases after it. The name
  // itself is a mode label the seam owns and is too short to grep for meaningfully; the
  // browser walk in `qa/smoke.mjs` asserts it is in the document with nothing opened.
  ['the stopped-stream word', 'stream stopped'],
  ['the awaiting-first-report word', 'waiting for the first report'],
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
 * meta tag. CLAUDE.md rule 1 says the screen states its data source, and invisible metadata
 * is not a screen.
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
    + 'A build that has lost its data-source statement looks entirely normal. That is '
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
    + 'CLAUDE.md rule 1: the screen states its data source.\n',
  );
  process.exit(1);
}

console.log(
  `disclosure OK — "${REQUIRED}" present in ${found} of ${scanned.length} built assets, `
  + `${foundInScript} of them a script.`,
);
