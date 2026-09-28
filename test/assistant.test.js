/**
 * assistant.test.js — the assistant's answer is built as elements, and a missing endpoint is a
 * state rather than a failure.
 *
 * The document here is the smallest one `assistantText.js` can be honest with: elements with
 * children and text, text nodes and fragments. There is deliberately no `innerHTML` on it, so a
 * renderer that reached for one would fail here rather than pass.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { renderAnswer } from '../src/ui/assistantText.js';
import { createAssistantClient } from '../src/app/assistant/client.js';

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

test('a missing endpoint, or no API at all, reads as not connected', async () => {
  const notFound = createAssistantClient({ base: '', fetchImpl: async () => ({ ok: false, status: 404 }) });
  const s1 = await notFound.status();
  assert.equal(s1.connected, false);
  assert.match(s1.reason, /not been wired/);

  const noApi = createAssistantClient({
    base: '',
    fetchImpl: async () => { throw new TypeError('Failed to fetch'); },
  });
  assert.equal((await noApi.status()).connected, false);
});

test('asking sends the question, context and history, and returns the answer', async () => {
  let sent = null;
  const client = createAssistantClient({
    base: '',
    fetchImpl: async (url, init) => {
      sent = { url, body: JSON.parse(init.body) };
      return { ok: true, status: 200, json: async () => ({ answer: 'Because.' }) };
    },
  });
  const answer = await client.ask({
    question: 'Why?', context: { roomId: 'r1' }, history: [{ role: 'user', text: 'Hi' }],
  });
  assert.equal(answer, 'Because.');
  assert.equal(sent.url, '/api/assistant/ask');
  assert.deepEqual(sent.body, {
    question: 'Why?', context: { roomId: 'r1' }, history: [{ role: 'user', text: 'Hi' }],
  });
});

test('a failed ask rejects with the API’s sentence', async () => {
  const client = createAssistantClient({
    base: '',
    fetchImpl: async () => ({ ok: false, status: 502, json: async () => ({ error: 'The agent timed out.' }) }),
  });
  await assert.rejects(client.ask({ question: 'x', context: null, history: [] }), /timed out/);
});
