/**
 * no-mode-literals.mjs — no view knows which mode it is in.
 *
 * The claim on stage is that DEMO and LIVE are one working system with a different data
 * source. That claim is checkable, and this is the check: if no module above the transport
 * layer can name a mode, then no module above it can behave differently in one, and the
 * screens a presenter rehearses are the screens a buyer would run.
 *
 * The way the claim dies is small and reasonable-looking. A chip needs to render the word, so
 * somebody writes it. Then a panel hides a control "just in LIVE". Then a view computes a
 * slightly different number because in DEMO the history is shallower. None of it breaks a
 * test. All of it means the two modes are drifting apart, and the drift is invisible until
 * somebody demonstrates one and ships the other.
 *
 * So the words live in exactly two places: the transports, which are the seam, and the data
 * layer, which owns the sentences the screen prints. Everything else receives a
 * `SourceDescription` and renders what it is handed.
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SRC = join(ROOT, 'src');

/**
 * Where a mode may be named.
 *
 * `src/app/transport/` is the seam itself. `src/data/` owns the copy — including the source
 * sentences — because the data directory is the one place a reviewer reads to find out what
 * the application claims. `src/config/env.js` resolves the requested mode from the URL, which
 * is the one place a mode is chosen rather than described.
 */
const ALLOWED_PREFIXES = Object.freeze([
  'src/app/transport/',
  'src/data/',
  'src/config/env.js',
]);

/**
 * The literals that give a data-source mode away.
 *
 * **NAMED VALUES, NOT THE WORD `mode`.** An earlier version of this gate matched any
 * `mode === '...'` comparison and immediately caught `frame(mode)` on the estate map, where
 * the modes are `estate` and `island` and the camera is the only thing being switched. A
 * gate that cries wolf about a camera is a gate somebody adds an exemption to, and the
 * exemption is what lets the real thing through later. So it matches the four literals that
 * actually name a data source, and a comparison only when one of those is on the other side
 * of it.
 */
const MODE_WORDS = String.raw`DEMO|LIVE|demo|live`;
const PATTERNS = Object.freeze([
  [new RegExp(String.raw`(['"\`])(${MODE_WORDS})\1`), 'names a data-source mode'],
  [new RegExp(String.raw`mode\s*[!=]==?\s*(['"\`])(${MODE_WORDS})\1`), 'branches on the data-source mode'],
]);

/** A comment may discuss the modes; code may not branch on them. */
const COMMENT = /^\s*(?:\/\*|\*|\/\/)/;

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
      if (name === 'node_modules' || name === 'assets') continue;
      walk(full);
      continue;
    }
    if (!name.endsWith('.js')) continue;
    const rel = relative(ROOT, full).split('\\').join('/');
    if (ALLOWED_PREFIXES.some((p) => rel.startsWith(p))) continue;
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

if (!existsSync(SRC)) {
  console.log('no-mode-literals OK — no src/ to scan.');
  process.exit(0);
}

walk(SRC);

if (failures.length > 0) {
  console.error('\na module outside the transport and data layers names a mode\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nDEMO and LIVE are one system with two data sources. A view that can name a mode is a '
    + 'view that can behave differently in one of them, and then the screens rehearsed are not '
    + 'the screens shipped. Take what you need from the SourceDescription the transport hands '
    + `you. The words belong in ${ALLOWED_PREFIXES.join(', ')} and nowhere else.\n`,
  );
  process.exit(1);
}

console.log(
  `no-mode-literals OK — ${scanned} module(s) outside the seam name no mode, so no view can `
  + 'behave differently in one.',
);
