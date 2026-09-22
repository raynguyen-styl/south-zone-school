/**
 * platform-purity.mjs — the platform is one module, and both hosts run it.
 *
 * The whole architecture rests on one sentence: the reading generator, the rule engine, the
 * staleness sweeper and both ledgers are the SAME FILE in the browser and in the API
 * container. That sentence is what a technical evaluator will test by asking whether LIVE is
 * really the same system, and it is true only while `src/platform/` can actually run in both
 * places.
 *
 * It stops being true quietly. Somebody imports a view module to reuse a formatter; somebody
 * reaches for `Date.now()` because an instant was not threaded through; somebody touches
 * `document` in a helper that "only runs in the browser anyway". Nothing breaks that day.
 * What breaks is the claim, months later, in front of the buyer — and by then the two hosts
 * have been judging differently for weeks and nobody noticed because only one of them was
 * ever watched.
 *
 * So this gate greps rather than trusts. It is deliberately cruder than a parser: a false
 * positive costs a comment rewrite, a false negative costs the architecture.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PLATFORM = join(ROOT, 'src', 'platform');

/**
 * What the platform may not reach for, and why each one matters.
 *
 * `Date.now`, `new Date()` and `performance.now` are here because time enters the platform
 * as an ARGUMENT on every call. That is what makes the same module testable in Node,
 * replayable from history, and identical under a demonstration clock and a real one — and it
 * is what makes staleness counted in missed reports rather than in elapsed milliseconds.
 */
const FORBIDDEN = Object.freeze([
  [/\bfrom\s+['"][^'"]*\/ui\//, 'imports a view module'],
  [/\bfrom\s+['"][^'"]*\/app\//, 'imports the application layer'],
  [/\bfrom\s+['"][^'"]*\/scene\//, 'imports a scene module'],
  [/\bdocument\./, 'touches the document'],
  [/\bwindow\./, 'touches the window'],
  [/\blocalStorage\b/, 'touches browser storage'],
  [/\bsessionStorage\b/, 'touches browser storage'],
  [/\bDate\.now\s*\(/, 'reads the wall clock; time enters as an argument'],
  [/\bnew\s+Date\s*\(\s*\)/, 'reads the wall clock; time enters as an argument'],
  [/\bperformance\.now\s*\(/, 'reads the wall clock; time enters as an argument'],
  [/\brequestAnimationFrame\b/, 'waits for a frame'],
  [/\bfetch\s*\(/, 'makes a request; the platform is handed data, it does not go and get it'],
]);

/** A comment may discuss any of these. Code may not use them. */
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
      walk(full);
      continue;
    }
    if (!name.endsWith('.js')) continue;
    const rel = relative(ROOT, full).split('\\').join('/');
    readFileSync(full, 'utf8').split(/\r?\n/).forEach((line, i) => {
      if (COMMENT.test(line)) return;
      for (const [pattern, what] of FORBIDDEN) {
        if (pattern.test(line)) {
          failures.push(`  ${rel}:${i + 1}  ${what}\n      ${line.trim()}`);
          return;
        }
      }
    });
  }
}

if (!existsSync(PLATFORM)) {
  // BEFORE THE PLATFORM EXISTS THIS GATE PASSES, AND SAYS SO RATHER THAN PRETENDING.
  // It is written before the code it polices on purpose: a gate added afterwards is a gate
  // written to accept whatever was already there.
  console.log('platform-purity OK — src/platform/ does not exist yet; the gate is armed and waiting.');
  process.exit(0);
}

walk(PLATFORM);

if (failures.length > 0) {
  console.error('\nsrc/platform/ is not host-agnostic any more\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nThe platform is ONE module hosted by the browser in DEMO and by the api container in '
    + 'LIVE. Anything it reaches for has to exist in both. Take the value as an argument, or '
    + 'move the code up into src/app/ where a host is allowed to have opinions.\n',
  );
  process.exit(1);
}

const files = [];
walk2(PLATFORM);
/**
 * Counts the files the gate covered, for the passing line.
 * @param {string} dir the directory
 * @returns {void}
 */
function walk2(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk2(full);
    else if (name.endsWith('.js')) files.push(full);
  }
}

console.log(
  `platform-purity OK — ${files.length} module(s) under src/platform/ import no view, touch `
  + 'no DOM and read no clock, so both hosts run the same file.',
);
