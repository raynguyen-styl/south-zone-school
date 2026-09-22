/**
 * no-topic-literals.mjs — one place builds topics. Task 6.2.
 *
 * A second place that assembles a topic by string concatenation is a second place that
 * can drift from the contract, and it will drift silently: a wrong topic still publishes,
 * still looks like a topic, and simply never arrives where anyone is subscribed.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** Only the data layer may name the topic space. */
const ALLOWED = ['src/data/taxonomy.js'];

/** A string literal that looks like it is building a facilities topic. */
const TOPIC_LITERAL = /['"`]\s*styl\/fm/;

/**
 * A comment may QUOTE the contract; code may not rebuild it.
 *
 * **ADDED WHEN THE BUS ARRIVED, AND THE DISTINCTION IS THE WHOLE POINT OF THE GATE.** The
 * subject here is a second BUILDER — a place that assembles a topic by concatenation and can
 * therefore drift from `topicFor()` silently. A JSDoc line explaining why `styl/fm/+/#`
 * reaches a school-level alarm is the opposite of that: it is the contract being written
 * down where the next reader will find it, and a gate that punishes documenting the rule
 * teaches people to stop documenting it.
 *
 * Every sibling gate in this directory already exempts comments for the same reason —
 * `no-campus-literals`, `no-colour-literals`, `platform-purity`. This one did not, and the
 * inconsistency only surfaced when a module with a long contract comment was written.
 */
const COMMENT = /^\s*(?:\/\*|\*|\/\/)/;

const failures = [];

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
      if (TOPIC_LITERAL.test(line)) {
        failures.push(`  ${rel}:${i + 1}\n      ${line.trim()}`);
      }
    });
  }
}

walk(join(ROOT, 'src'));

if (failures.length > 0) {
  console.error('\ntopic literals found outside the data layer\n');
  console.error(failures.join('\n\n'));
  console.error(
    '\nBuild topics with taxonomy.topicFor() and its siblings. '
    + 'A second builder is a second thing that can drift from the contract.\n',
  );
  process.exit(1);
}

console.log('no-topic-literals OK — topics are built in one place.');
