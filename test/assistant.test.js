/**
 * assistant.test.js — the assistant's answer is built as elements. The client that asks for it is
 * tested in assistantClient.test.js.
 *
 * The document here is the smallest one `assistantText.js` can be honest with: elements with
 * children and text, text nodes and fragments. There is deliberately no `innerHTML` on it, so a
 * renderer that reached for one would fail here rather than pass.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { renderAnswer } from '../src/ui/assistantText.js';

/** A document with elements, text nodes and fragments, and no HTML parser. */
function tinyDoc() {
  const node = (tag) => ({
    tagName: tag.toUpperCase(),
    children: [],
    className: '',
    scope: '',
    _text: '',
    get textContent() {
      return this.children.length ? this.children.map((c) => c.textContent).join('') : this._text;
    },
    set textContent(v) { this.children = []; this._text = String(v); },
    appendChild(c) {
      if (c.tagName === '#FRAGMENT') this.children.push(...c.children);
      else this.children.push(c);
      return c;
    },
  });
  return {
    createElement: node,
    createDocumentFragment: () => node('#fragment'),
    createTextNode: (t) => {
      const n = node('#text');
      n.textContent = t;
      return n;
    },
  };
}

/** Every element under a node, depth first. */
const all = (n) => [n, ...n.children.flatMap(all)];
const tags = (frag) => all(frag).map((n) => n.tagName).filter((t) => !t.startsWith('#'));

test('markup in an answer is shown as text, and no element is made from it', () => {
  const frag = renderAnswer(tinyDoc(), 'Look: <img src=x onerror=alert(1)> and <script>x</script>');
  assert.deepEqual(tags(frag), ['P']);
  assert.match(frag.children[0].textContent, /<img src=x onerror=alert\(1\)>/);
});

test('a pipe table is a table with a header row', () => {
  const md = 'Overdue jobs:\n\n| Job | Assignee |\n|---|---|\n| wo-1 | ct-01 |\n| wo-2 | ct-04 |';
  const frag = renderAnswer(tinyDoc(), md);
  const t = tags(frag);
  assert.ok(t.includes('TABLE') && t.includes('THEAD') && t.includes('TBODY'));
  assert.equal(all(frag).filter((n) => n.tagName === 'TH').length, 2);
  assert.equal(all(frag).filter((n) => n.tagName === 'TR').length, 3);
});

test('lists, emphasis, headings and code are their elements', () => {
  const md = '## Why\n\n- **Trade** matches\n- *Cluster* `S4`\n\n1. one\n2. two\n\n```\nSELECT 1\n```';
  const t = tags(renderAnswer(tinyDoc(), md));
  for (const want of ['H3', 'UL', 'LI', 'STRONG', 'EM', 'CODE', 'OL', 'PRE']) {
    assert.ok(t.includes(want), `missing ${want}`);
  }
});
