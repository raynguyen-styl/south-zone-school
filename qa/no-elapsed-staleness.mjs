/**
 * no-elapsed-staleness.mjs — a silent sensor is counted, never timed.
 *
 * CLAUDE.md rule 5 and Definition of Done criterion 3 both say the same thing: a device that
 * has stopped reporting raises an explicit no-report condition, and the count is in MISSED
 * REPORTS rather than elapsed milliseconds. The rule is quoted verbatim in the repository and
 * a reviewer will check it literally.
 *
 * The tempting line is one expression long:
 *
 *     const missed = Math.floor((now - lastSeenAt) / intervalMs);
 *
 * It is correct at one times real time, which is why it survives review. It is wrong the
 * moment anything moves the clock — a demonstration multiplier, a container paused on a
 * laptop lid, an API restarted mid-morning, a host whose clock stepped — and it is wrong in
 * the direction that matters: it invents missed reports that never happened, so a healthy
 * estate goes dark, or it hides real ones behind a clock that ran slow.
 *
 * The defensible arithmetic is a boundary sweep: hold the instant each device is next
 * expected, advance it one interval at a time, and increment when a window closes empty.
 * That number can be explained out loud to somebody who asks why it is what it is, which is
 * the only test that matters in a bid meeting.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const ROOTS = ['src', 'api'];

/**
 * The shapes of dividing a duration by an interval.
 *
 * Deliberately broad. This gate would rather refuse a legitimate line and make somebody
 * rename a variable than let the one arithmetic through that would quietly undo DoD 3.
 */
const PATTERNS = Object.freeze([
  [/\(\s*\w*(?:now|at|current|nowMs|atMs)\w*\s*-\s*\w*(?:last|seen|prev|since)\w*\s*\)\s*\/\s*\w*(?:interval|period|every|cadence)\w*/i,
    'divides an elapsed duration by an interval'],
  [/\b(?:missed|stale)\w*\s*=\s*Math\.(?:floor|round|trunc|ceil)\s*\(\s*\(/i,
    'derives a missed-report count from an arithmetic expression'],
  [/\belapsed\w*\s*\/\s*\w*(?:interval|period|every|cadence)\w*/i,
    'divides an elapsed duration by an interval'],
  [/\b(?:interval|period)\w*\s*\)\s*\)\s*;?\s*\/\/.*missed/i,
    'derives missed reports from an interval division'],
]);

/** A comment may explain the arithmetic this gate forbids. Code may not perform it. */
const COMMENT = /^\s*(?:\/\*|\*|\/\/)/;

/** This file names the patterns it forbids, so it exempts itself. */
const ALLOWED = Object.freeze(['qa/no-elapsed-staleness.mjs']);

const failures = [];
let scanned = 0;

/**
 * Walks a directory tree collecting violations.
 * @param {string} dir the directory
 * @returns {void}
 */
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === 'node_modules' || name === 'dist' || name === '.git' || name === 'fixtures') continue;
      walk(full);
      continue;
    }
    if (!/\.(?:js|mjs)$/.test(name)) continue;
    const rel = relative(ROOT, full).split('\\').join('/');
    if (ALLOWED.includes(rel)) continue;
    scanned += 1;
    readFileSync(full, 'utf8').split(/\r?\n/).forEach((line, i) => {
      if (COMMENT.test(line)) return;
      for (const [pattern, what] of PATTERNS) {
        if (pattern.test(line)) {
          failures.push(`  ${rel}:${i + 1}  ${what}\n      ${line.trim()}`);
          return;
        }
      }
    });
  }
}

for (const r of ROOTS) {
  const dir = join(ROOT, r);
  if (existsSync(dir)) walk(dir);
}

if (failures.length > 0) {
  console.error('\na missed-report count is being derived from elapsed time\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nStaleness advances on REPORT BOUNDARIES. Hold the instant a device is next expected, '
    + 'advance it one expected interval per sweep, and increment when that window closed with '
    + 'nothing in it. DoD 3, and the only version of the number that can be defended out loud '
    + 'when somebody asks how it was arrived at.\n',
  );
  process.exit(1);
}

console.log(
  `no-elapsed-staleness OK — ${scanned} module(s) scanned, none divides elapsed time by an `
  + 'interval; staleness is counted in missed reports.',
);
