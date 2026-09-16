/**
 * no-colour-literals.mjs — one place defines what things look like. Task 7.1.
 *
 * A hex colour, a radius or a type size written outside `src/theme/tokens.css` is a hole
 * in the light theme. It will not fail a build, it will not throw, and nobody will find
 * it until the projector is on and one panel in the room is the wrong colour.
 *
 * The check is deliberately narrow — colours, radii and font sizes — because those are
 * the three that must flip between themes. Spacing does not change with the theme, so a
 * stray `padding: 3px` is a style review comment, not a build failure.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** The only file allowed to state a raw appearance value. */
const ALLOWED = ['src/theme/tokens.css'];

/**
 * @typedef {object} Rule
 * @property {string} what   what was found
 * @property {RegExp} test   how it is recognised
 * @property {RegExp} [skip] a line that matches this is exempt
 */

/** @type {Rule[]} */
const RULES = [
  {
    what: 'colour literal',
    // #abc, #aabbcc, #aabbccdd, rgb(), rgba(), hsl(), hsla().
    test: /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/,
  },
  {
    what: 'border radius literal',
    test: /border-radius\s*:\s*[^;]*\b\d*\.?\d+(?:px|rem|em)/,
    // A pill is a shape, not a token: 9999px and 50% mean "fully rounded" and do not
    // vary by theme. Naming them would be a token that never changes.
    skip: /border-radius\s*:\s*(?:9999px|50%|999px)/,
  },
  {
    what: 'font size literal',
    test: /font-size\s*:\s*[^;]*\b\d*\.?\d+(?:px|rem|em|pt)/,
  },
];

/** Lines that are comments or contain a recorded measurement are not declarations. */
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
    if (!/\.(?:css|js|html)$/.test(name)) continue;
    const rel = relative(ROOT, full).split('\\').join('/');
    if (ALLOWED.includes(rel)) continue;

    const lines = readFileSync(full, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (COMMENT.test(line)) return;
      for (const rule of RULES) {
        if (rule.skip?.test(line)) continue;
        if (rule.test.test(line)) {
          failures.push(`  ${rel}:${i + 1}  ${rule.what}\n      ${line.trim()}`);
        }
      }
    });
  }
}

/**
 * Checks one file outside the tree walk.
 * @param {string} rel repository-relative path
 * @returns {void}
 */
function checkFile(rel) {
  const lines = readFileSync(join(ROOT, rel), 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (COMMENT.test(line)) return;
    for (const rule of RULES) {
      if (rule.skip?.test(line)) continue;
      if (rule.test.test(line)) {
        failures.push(`  ${rel}:${i + 1}  ${rule.what}\n      ${line.trim()}`);
      }
    }
  });
}

walk(join(ROOT, 'src'));
// index.html sits outside src and is exactly where an inline style would hide.
checkFile('index.html');

if (failures.length > 0) {
  console.error('\nappearance literals found outside src/theme/tokens.css\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nEvery colour, radius and type size is a token. A literal here is a hole in the '
    + 'light theme that nobody finds until the projector is on.\n',
  );
  process.exit(1);
}

console.log('no-colour-literals OK — appearance is defined in one file.');
