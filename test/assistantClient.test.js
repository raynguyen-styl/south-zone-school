/**
 * assistantClient.test.js — the page's question over the event mesh, and only its own answer back.
 *
 * Against a fake broker session and fake timers: the client publishes what the SAM gateway would
 * receive, and the test publishes what the gateway would send back, in every shape this estate's
 * gateways produce. Changi's wiring (`changi-terminal-demo/src/dashboard/samClient.js`), by Ray's
 * direction of 30 September 2026 — `assistant-direct-to-mesh`.
 */

import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { createAssistantClient, offReason } from '../src/app/assistant/client.js';
import { parseSamReply } from '../src/app/assistant/samReply.js';
import { SAM_SOURCE, SAM_TOPICS } from '../src/data/assistant.js';
import { meshSettings } from '../api/meshConfig.js';

const SETTINGS = Object.freeze({
  mode: 'solace', url: 'wss://broker.example:443', vpn: 'poc-vpn', user: 'poc-user', password: '', timeoutMs: 40_000,
});

/**
 * A broker session that records what the client does and can deliver frames.
 * @param {object} [o] options
 * @param {'up'|'down'|'manual'} [o.opens] what `connect()` does
 * @param {boolean} [o.publishes] whether a publish goes
 * @returns {object} the session
 */
function fakeSession({ opens = 'up', publishes = true } = {}) {
  const listeners = { state: new Set(), message: new Set() };
  const s = {
    sent: [],
    subscribed: [],
    connects: 0,
    state: 'idle',
    detail: '',
    get connected() { return s.state === 'connected'; },
    on(type, fn) {
      listeners[type].add(fn);
      return () => listeners[type].delete(fn);
    },
    come(state, detail = '') {
      s.state = state;
      s.detail = detail;
      for (const fn of [...listeners.state]) fn({ state, detail });
    },
    connect() {
      s.connects += 1;
      if (opens === 'up') s.come('connected', 'poc-vpn');
      else if (opens === 'down') s.come('failed', 'connection refused');
      else s.come('connecting', 'wss://broker.example:443');
    },
    subscribe: (t) => s.subscribed.push({ topic: t, beforeConnect: s.connects === 0 }),
    publish(topic, body) {
      if (!publishes) return false;
      s.sent.push({ topic, body });
      return true;
    },
    deliver: (topic, payload) => { for (const fn of [...listeners.message]) fn({ topic, payload }); },
  };
  return s;
}

/**
 * A client on a fake session, with timers the test fires by hand.
 * @param {object} [settings] overrides of the build's settings
 * @param {object} [sessionOptions] the fake session's options
 * @returns {object} the pieces
 */
function harness(settings = {}, sessionOptions = {}) {
  const session = fakeSession(sessionOptions);
  const timers = new Set();
  let n = 0;
  let created = 0;
  const client = createAssistantClient({
    settings: { ...SETTINGS, ...settings },
    nowMs: () => 1000,
    schedule: (fn, ms) => {
      const handle = { fn, ms };
      timers.add(handle);
      return handle;
    },
    cancel: (handle) => timers.delete(handle),
    newId: () => `szs-${(n += 1)}`,
    createSession: (opts) => {
      created += 1;
      session.opts = opts;
      return session;
    },
  });
  /** Fires every timer that is running. */
  const fire = () => {
    for (const handle of [...timers]) {
      timers.delete(handle);
      handle.fn();
    }
  };
  return {
    client, session, timers, fire, created: () => created,
  };
}

/** The id the client put on its latest question. */
const lastId = (session) => session.sent.at(-1).body.correlationId;

test('the topics are the ones Ray named', () => {
  assert.deepEqual({ ...SAM_TOPICS }, {
    request: 'STYL/iot/south-zone-school/system/shared/v1/sam/chat/request',
    response: 'STYL/iot/south-zone-school/system/shared/v1/sam/chat/response',
    error: 'STYL/iot/south-zone-school/system/shared/v1/sam/chat/error',
  });
});

test('a build that cannot reach the agent says why, and opens no session', async () => {
  const cases = [
    [{ mode: '' }, /not switched on.*VITE_SAM_MODE/],
    [{ mode: 'mock' }, /switched off.*"mock"/],
    [{ url: '' }, /VITE_SOLACE_URL not set/],
    [{ url: '', user: '' }, /VITE_SOLACE_URL and VITE_SOLACE_USER not set/],
    [{ url: 'tcps://broker.example:55443' }, /WebSocket only.*wss:\/\//],
  ];
  for (const [settings, reason] of cases) {
    const { client, created } = harness(settings);
    const status = await client.status();
    assert.equal(status.connected, false);
    assert.match(status.reason, reason);
    assert.equal(created(), 0, 'a session was opened for a build that cannot use one');
    await assert.rejects(client.ask({ question: 'a', context: null, history: [] }), reason);
  }
  assert.equal(offReason(SETTINGS), null);
  assert.equal(offReason({ ...SETTINGS, url: 'ws://localhost:8008' }), null);
});

test('the first check opens the session, subscribed before it connects, and names the agent', async () => {
  const { client, session } = harness();
  assert.deepEqual(await client.status(), { connected: true, name: 'South Zone Schools Analyst' });
  assert.deepEqual(session.subscribed, [
    { topic: SAM_TOPICS.response, beforeConnect: true },
    { topic: SAM_TOPICS.error, beforeConnect: true },
  ]);
  assert.equal(session.opts.url, SETTINGS.url);
  assert.equal(session.opts.vpn, 'poc-vpn');
  assert.equal(session.opts.user, 'poc-user');
  assert.match(session.opts.clientName, /^szs-page-/);
  await client.status();
  assert.equal(session.connects, 1, 'a second check opened a second session');
});

test('the first check waits for a slow session, and gives up in words', async () => {
  const slow = harness({}, { opens: 'manual' });
  const waiting = slow.client.status();
  slow.session.come('connected', 'poc-vpn');
  assert.equal((await waiting).connected, true);

  const never = harness({}, { opens: 'manual' });
  const giving = never.client.status();
  never.fire();
  const status = await giving;
  assert.equal(status.connected, false);
  assert.match(status.reason, /still connecting/);

  const refused = harness({}, { opens: 'down' });
  const down = await refused.client.status();
  assert.equal(down.connected, false);
  assert.match(down.reason, /not connected: connection refused/);
});

test('a question is published as the estate\'s flat request, and its own answer comes back', async () => {
  const { client, session } = harness();
  await client.status();
  const turns = [
    { role: 'user', text: 'earlier' },
    { role: 'system', text: 'not a turn the panel sends' },
    { role: 'assistant', text: 'an answer' },
  ];
  const answer = client.ask({ question: '  why is it late?  ', context: { tab: 'operations' }, history: turns });
  assert.equal(session.sent.length, 1);
  assert.equal(session.sent[0].topic, SAM_TOPICS.request);
  assert.deepEqual(session.sent[0].body, {
    correlationId: lastId(session),
    text: 'why is it late?',
    context: { tab: 'operations', history: [turns[0], turns[2]] },
    ts: 1000,
    source: SAM_SOURCE,
  });
  session.deliver(SAM_TOPICS.response, { correlationId: lastId(session), reply: 'Because nobody closed it.' });
  assert.equal(await answer, 'Because nobody closed it.');
});

test('every question carries its own id', async () => {
  const { client, session, fire } = harness();
  await client.status();
  const a = client.ask({ question: 'a', context: null, history: [] });
  const b = client.ask({ question: 'b', context: null, history: [] });
  assert.notEqual(session.sent[0].body.correlationId, session.sent[1].body.correlationId);
  fire();
  await Promise.allSettled([a, b]);
});

test('another question\'s answer is never delivered, and no reply means a timeout in words', async () => {
  const { client, session, fire } = harness();
  await client.status();
  const mine = client.ask({ question: 'a', context: null, history: [] });
  session.deliver(SAM_TOPICS.response, { correlationId: 'szs-someone-else', reply: 'not yours' });
  fire();
  await assert.rejects(mine, /did not answer within 40 seconds/);
});

test('an answer with no id reaches the one waiting question, and nobody when two wait', async () => {
  const { client, session, fire } = harness();
  await client.status();
  const only = client.ask({ question: 'a', context: null, history: [] });
  session.deliver(SAM_TOPICS.response, 'a bare string answer');
  assert.equal(await only, 'a bare string answer');

  const first = client.ask({ question: 'b', context: null, history: [] });
  const second = client.ask({ question: 'c', context: null, history: [] });
  session.deliver(SAM_TOPICS.response, { reply: 'whose is this?' });
  fire();
  await assert.rejects(first, /did not answer/);
  await assert.rejects(second, /did not answer/);
});

test('a receipt and unfinished A2A frames are waited through; a template error is a failure', async () => {
  const { client, session } = harness();
  await client.status();
  const answer = client.ask({ question: 'a', context: null, history: [] });
  const id = lastId(session);
  session.deliver(SAM_TOPICS.response, 'Request received by gateway');
  session.deliver(SAM_TOPICS.response, { correlationId: id, status: 'working' });
  session.deliver(SAM_TOPICS.response, {
    correlationId: id,
    result: { kind: 'status-update', final: false, status: { state: 'working', message: { parts: [{ text: 'thinking' }] } } },
  });
  session.deliver(SAM_TOPICS.response, {
    correlationId: id,
    result: { final: true, status: { state: 'completed', message: { parts: [{ text: 'The answer.' }] } } },
  });
  assert.equal(await answer, 'The answer.');

  const broken = client.ask({ question: 'b', context: null, history: [] });
  session.deliver(SAM_TOPICS.response, { correlationId: lastId(session), reply: 'x [Template Error: y] z' });
  await assert.rejects(broken, /Ask the whole question again/);
});

test('the error topic fails the question with the agent\'s reason', async () => {
  const { client, session } = harness();
  await client.status();
  const answer = client.ask({ question: 'a', context: null, history: [] });
  session.deliver(SAM_TOPICS.error, { correlationId: lastId(session), reply: 'The ClickHouse connector timed out.' });
  await assert.rejects(answer, /ClickHouse connector timed out/);

  const bare = client.ask({ question: 'b', context: null, history: [] });
  session.deliver(SAM_TOPICS.error, { correlationId: lastId(session) });
  await assert.rejects(bare, /gave no reason/);
});

test('a late answer is discarded, and a stopped question is forgotten', async () => {
  const { client, session, fire, timers } = harness();
  await client.status();
  const timedOut = client.ask({ question: 'a', context: null, history: [] });
  const lateId = lastId(session);
  fire();
  await assert.rejects(timedOut, /did not answer/);
  // Nothing is waiting, so the late answer has nowhere to go — including the no-id fallback.
  session.deliver(SAM_TOPICS.response, { correlationId: lateId, reply: 'too late' });

  const controller = new AbortController();
  const asked = client.ask({
    question: 'b', context: null, history: [], signal: controller.signal,
  });
  controller.abort();
  await assert.rejects(asked, (err) => err.name === 'AbortError');
  assert.equal(timers.size, 0, 'a stopped question left its timer running');

  const again = new AbortController();
  again.abort();
  await assert.rejects(client.ask({
    question: 'c', context: null, history: [], signal: again.signal,
  }), (err) => err.name === 'AbortError');
});

test('an empty, an overlong, an unconnected or an unpublished question is refused in words', async () => {
  const { client } = harness();
  await client.status();
  await assert.rejects(client.ask({ question: '   ', context: null, history: [] }), /no question/);
  await assert.rejects(client.ask({ question: 'x'.repeat(2001), context: null, history: [] }), /at most 2000 characters/);

  const down = harness({}, { opens: 'down' });
  await down.client.status();
  await assert.rejects(down.client.ask({ question: 'a', context: null, history: [] }), /not connected/);

  const stuck = harness({}, { publishes: false });
  await stuck.client.status();
  await assert.rejects(stuck.client.ask({ question: 'a', context: null, history: [] }), /could not be published/);
  assert.equal(stuck.timers.size, 0);
});

test('the reply parser takes every shape the estate\'s gateways produce', () => {
  const a2a = (final, state, text) => ({
    correlationId: 'x',
    result: { kind: 'status-update', final, status: { state, message: { parts: text ? [{ text }] : [] } } },
  });
  const cases = [
    [{ correlationId: 'x', reply: 'plain' }, 'x', 'plain', 'answer'],
    ['```json\n{"correlationId":"x","reply":"fenced"}\n```', 'x', 'fenced', 'answer'],
    ['Here you go: {"correlationId":"x","answer":"prose around it"} thanks', 'x', 'prose around it', 'answer'],
    [{ payload: { correlationId: 'x', text: 'wrapped' } }, 'x', 'wrapped', 'answer'],
    [{ correlationId: 'x', reply: '{"correlationId":"x","reply":"nested"}' }, 'x', 'nested', 'answer'],
    ['«correlationId: x» «reply: template form»', 'x', 'template form', 'answer'],
    [{ correlation_id: 'x', reply: 'snake-case id' }, 'x', 'snake-case id', 'answer'],
    ['just words', undefined, 'just words', 'answer'],
    [{ correlationId: 'x', status: 'working' }, 'x', '', 'waiting'],
    ['Request received by gateway, task 42', undefined, 'Request received by gateway, task 42', 'waiting'],
    [a2a(false, 'working', 'Looking at the work orders…'), 'x', 'Looking at the work orders…', 'waiting'],
    [a2a(true, 'completed', 'Two jobs are overdue.'), 'x', 'Two jobs are overdue.', 'answer'],
    [{ correlationId: 'x', reply: '[Template Error: missing data]' }, 'x', '[Template Error: missing data]', 'templateError'],
  ];
  for (const [input, id, reply, kind] of cases) {
    assert.deepEqual(parseSamReply(input), { correlationId: id, reply, kind }, JSON.stringify(input));
  }
});

test('a raw line break inside the agent\'s JSON is repaired, and result/body wrappers are read', () => {
  // A literal newline (char 10) inside the reply string: invalid JSON as the model wrote it.
  const raw = `{"correlationId":"x","reply":"line one${String.fromCharCode(10)}line two","actions":[]}`;
  assert.throws(() => JSON.parse(raw));
  assert.deepEqual(parseSamReply(raw), { correlationId: 'x', reply: `line one${String.fromCharCode(10)}line two`, kind: 'answer' });
  assert.deepEqual(parseSamReply({ body: { correlationId: 'x', reply: 'in body' } }), { correlationId: 'x', reply: 'in body', kind: 'answer' });
  assert.deepEqual(parseSamReply({ result: { correlationId: 'x', answer: 'in result' } }), { correlationId: 'x', reply: 'in result', kind: 'answer' });
  const huge = 'x'.repeat(300 * 1024);
  assert.equal(parseSamReply(huge).reply.length, 256 * 1024);
});

test('the broker library is imported by one browser module, lazily, and the API\'s names by none', () => {
  const importers = [];
  const apiNames = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) {
        walk(p);
        continue;
      }
      if (!/\.(js|mjs|html)$/.test(name)) continue;
      const text = readFileSync(p, 'utf8');
      if (/['"]solclientjs['"]/.test(text)) importers.push({ p: p.split('\\').join('/'), text });
      if (/SZS_SOLACE_|SZS_SAM_/.test(text)) apiNames.push(p);
    }
  };
  walk('src');
  assert.deepEqual(importers.map((i) => i.p), ['src/app/assistant/solaceSession.js']);
  assert.match(importers[0].text, /import\(\s*'solclientjs'\s*\)/, 'the broker library is imported eagerly');
  assert.doesNotMatch(importers[0].text, /^import .*solclientjs/m);
  assert.deepEqual(apiNames, [], 'a browser module reads the API\'s own broker settings');
});

test('the API\'s session reads iot-platform\'s env names as they are, and this repository\'s win', () => {
  const pasted = meshSettings({
    VITE_SOLACE_URL: 'wss://broker.example:443', VITE_SOLACE_VPN: 'poc-vpn', VITE_SOLACE_USER: 'poc-user',
  });
  assert.equal(pasted.off, null);
  assert.deepEqual(
    { url: pasted.settings.url, vpn: pasted.settings.vpn, user: pasted.settings.user },
    { url: 'wss://broker.example:443', vpn: 'poc-vpn', user: 'poc-user' },
  );
  // The API keeps the SMF address while the page is built with the WebSocket one.
  const both = meshSettings({
    SZS_SOLACE_URL: 'tcps://b:55443', VITE_SOLACE_URL: 'wss://b:443', SOLACE_USER: 'svc', SZS_SOLACE_USER: 'szs',
  });
  assert.equal(both.settings.url, 'tcps://b:55443');
  assert.equal(both.settings.user, 'szs');
  assert.equal(both.settings.vpn, 'default');
  assert.match(meshSettings({}).off, /not set/);
  assert.match(meshSettings({ SOLACE_URL: 'broker:55555', SOLACE_USER: 'u' }).off, /must start with/);
});
