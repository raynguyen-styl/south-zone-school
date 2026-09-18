/**
 * footnote.test.js — the label is the whole contract.
 *
 * **THE ONE THING WORTH PINNING WITHOUT A DOM IS THE COUNT.** This change folded five
 * sentences off the Savings screen, three off Housekeeping and one per condition row in the
 * room panel. The only on-screen evidence that they were folded rather than deleted is the
 * number in the collapsed label — so if that number can ever be wrong, the change has
 * become the thing it was built to avoid: text quietly disappearing from a pre-award
 * demonstration.
 *
 * Everything else about the disclosure is a browser property — that it expands, that it
 * reports `aria-expanded`, that it stays bounded, that no note is hover-only — and those
 * live in `qa/smoke.mjs` against the built bundle, because `createFootnotes` needs a DOM
 * and a layout.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { footnoteLabel } from '../src/ui/footnote.js';

/* ------------------------------------------------------------- the count */

test('the label states how many notes were folded away', () => {
  assert.equal(footnoteLabel('Basis', ['one', 'two']), 'Basis (2)');
  assert.equal(footnoteLabel('Basis and assumptions', ['a', 'b', 'c', 'd', 'e']),
    'Basis and assumptions (5)');
});

test('a count of one is not printed, because the label already says it', () => {
  // The room panel mounts one of these per condition row. Three stacked "Basis (1)"
  // triggers in a narrow panel is the visual noise this change exists to remove,
  // reintroduced by its own label.
  assert.equal(footnoteLabel('Basis', ['only one']), 'Basis');
});

test('nothing to hold prints no count, because a zero is suppressed', () => {
  // CLAUDE.md: zero values are suppressed, not printed. "Basis (0)" would be a control
  // advertising that it contains nothing.
  assert.equal(footnoteLabel('Basis', []), 'Basis');
  assert.equal(footnoteLabel('Basis', undefined), 'Basis');
  assert.equal(footnoteLabel('Basis', null), 'Basis');
});

test('an empty or blank note is not counted', () => {
  // A note that renders as nothing must not inflate the count, or the label becomes a
  // claim that four sentences are reachable when three are.
  assert.equal(footnoteLabel('Basis', ['real', 'also real', '', '   ']), 'Basis (2)');
  assert.equal(footnoteLabel('Basis', ['', '']), 'Basis');
});

test('a non-string is not counted', () => {
  assert.equal(footnoteLabel('Basis', ['real', 'also', null, undefined, 7, {}]), 'Basis (2)');
});

test('reading the label does not alter the notes it was given', () => {
  const notes = ['a', 'b'];
  footnoteLabel('Basis', notes);
  assert.deepEqual(notes, ['a', 'b']);
});

/* ------------------------------------------- the rule the module must obey */

test('the disclosure module holds no copy of its own', () => {
  // **THE PRIMITIVE TAKES STRINGS AND NEVER COMPOSES THEM.** Every note keeps living in
  // src/data/ or in the threshold model. A disclosure that owned its own sentences would
  // put UI text inside a ui/ module — the inversion the data rule exists to prevent — and
  // would make one sentence editable in two places, which is how the screen and its
  // footnote come to disagree.
  const text = readFileSync(new URL('../src/ui/footnote.js', import.meta.url), 'utf8');
  const code = text
    .replace(/\/\*\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  // No sentence-length string literal survives outside a comment. THE NEWLINE IN THE
  // CHARACTER CLASS IS LOAD-BEARING: without it a match runs from one quote to a quote
  // several lines below and reports the module's own code as its copy, which is how this
  // assertion first passed for the wrong reason and then failed for it.
  const literals = [...code.matchAll(/'([^'\\\n]{40,})'/g)].map((m) => m[1]);
  assert.deepEqual(literals, [], `footnote.js carries its own copy: ${literals.join(' | ')}`);
});

test('the height bound is a token, not a number in a module', () => {
  // Nothing hardcodes a space. The bound is --footnote-h-expanded, so it is editable where
  // every other value in this project is editable, and open question 2 can be answered by
  // changing one line in tokens.css.
  const js = readFileSync(new URL('../src/ui/footnote.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /\b160\b/, 'the bound leaked back into the module');
  const tokens = readFileSync(new URL('../src/theme/tokens.css', import.meta.url), 'utf8');
  assert.match(tokens, /--footnote-h-expanded:/);
});
