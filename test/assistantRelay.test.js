/**
 * assistantRelay.test.js — one question over the event mesh, and only its own answer back.
 *
 * Against a fake broker: the relay publishes what a SAM gateway would receive, and the test
 * publishes what the gateway would send back, in every shape this estate's gateways produce.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createSamRelay, SAM_SOURCE, samTopicsFor } from '../api/sam.js';
import { parseSamReply } from '../api/samReply.js';

const TOPICS = samTopicsFor('south-zone-school');

/** @returns {object} a broker that records publishes and can deliver frames */
function fakeBroker({ up = true, publishes = true } = {}) {
  const sent = [];
  const subscribed = [];
  let listener = null;
  return {
    sent,
    subscribed,
    connect() {},
    connected: () => up,
    detail: () => (up ? 'connected' : 'reconnecting to the event mesh'),
    subscribe: (t) => subscribed.push(t),
    publish(topic, body) {
      if (!publishes) return false;
      sent.push({ topic, body });
      return true;
    },
    onMessage(fn) { listener = fn; },
    deliver: (topic, body) => listener(topic, body),
  };
}

/** Lets the relay's promise settle. */
const tick = () => new Promise((r) => { setImmediate(r); });

test('the topics are the ones Ray named', () => {
  assert.deepEqual(TOPICS, {
    request: 'STYL/iot/south-zone-school/system/shared/v1/sam/chat/request',
    response: 'STYL/iot/south-zone-school/system/shared/v1/sam/chat/response',
    error: 'STYL/iot/south-zone-school/system/shared/v1/sam/chat/error',
  });
});

test('a question is published as the estate\'s flat request, and its own answer comes back', async () => {
  const broker = fakeBroker();
  const relay = createSamRelay({ transport: broker, topics: TOPICS, newId: () => 'szs-1', now: () => 1000 });
  relay.start();
  assert.deepEqual(broker.subscribed, [TOPICS.response, TOPICS.error]);
  const turns = [{ role: 'user', text: 'earlier' }];
  const answer = relay.ask({ question: 'why is it late?', context: { tab: 'operations' }, history: turns });
  await tick();
  assert.equal(broker.sent[0].topic, TOPICS.request);
  // The conversation rides inside context, as iot-platform sends it.
  assert.deepEqual(broker.sent[0].body, {
    correlationId: 'szs-1', text: 'why is it late?', context: { tab: 'operations', history: turns }, ts: 1000, source: SAM_SOURCE,
  });
  broker.deliver(TOPICS.response, { correlationId: 'szs-1', reply: 'Because nobody closed it.' });
  assert.equal(await answer, 'Because nobody closed it.');
});

test('another question\'s answer is never delivered', async () => {
  const broker = fakeBroker();
  let n = 0;
  const relay = createSamRelay({ transport: broker, topics: TOPICS, newId: () => `szs-${(n += 1)}`, timeoutMs: 50 });
  const mine = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.response, { correlationId: 'someone-else', reply: 'not yours' });
  await assert.rejects(mine, /did not answer/);
});

test('strict by default: a reply with no id reaches nobody', async () => {
  const broker = fakeBroker();
  const relay = createSamRelay({ transport: broker, topics: TOPICS, newId: () => 'szs-1', timeoutMs: 30 });
  const q = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.response, 'an answer with no id');
  await assert.rejects(q, (e) => e.status === 504);
});

test('lenient, a reply with no id goes to the single waiting question, and to nobody when two wait', async () => {
  const broker = fakeBroker();
  let n = 0;
  const relay = createSamRelay({
    transport: broker, topics: TOPICS, newId: () => `szs-${(n += 1)}`, timeoutMs: 50, singlePendingFallback: true,
  });
  const only = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.response, 'a bare string answer');
  assert.equal(await only, 'a bare string answer');

  const first = relay.ask({ question: 'b', context: null, history: [] });
  const second = relay.ask({ question: 'c', context: null, history: [] });
  broker.deliver(TOPICS.response, { reply: 'whose is this?' });
  await assert.rejects(first, /did not answer/);
  await assert.rejects(second, /did not answer/);
});

test('an acknowledgement frame is ignored while the question waits', async () => {
  const broker = fakeBroker();
  const relay = createSamRelay({ transport: broker, topics: TOPICS, newId: () => 'szs-1' });
  const answer = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.response, { correlationId: 'szs-1', status: 'working' });
  broker.deliver(TOPICS.response, { correlationId: 'szs-1', reply: 'done' });
  assert.equal(await answer, 'done');
});

test('the error topic fails the question with the agent\'s reason', async () => {
  const broker = fakeBroker();
  const relay = createSamRelay({ transport: broker, topics: TOPICS, newId: () => 'szs-1' });
  const answer = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.error, { correlationId: 'szs-1', reply: 'The ClickHouse connector timed out.' });
  await assert.rejects(answer, (err) => err.status === 502 && /ClickHouse connector timed out/.test(err.message));
});

test('not connected, not published, too many at once, and too many a minute are refused in words', async () => {
  const down = createSamRelay({ transport: fakeBroker({ up: false }), topics: TOPICS });
  await assert.rejects(down.ask({ question: 'a', context: null, history: [] }), (e) => e.status === 503 && /not connected/.test(e.message));
  assert.equal(down.status().connected, false);

  const stuck = createSamRelay({ transport: fakeBroker({ publishes: false }), topics: TOPICS });
  await assert.rejects(stuck.ask({ question: 'a', context: null, history: [] }), (e) => e.status === 503);

  let n = 0;
  const busy = createSamRelay({
    transport: fakeBroker(), topics: TOPICS, maxInFlight: 1, timeoutMs: 30, newId: () => `szs-${(n += 1)}`,
  });
  const waiting = busy.ask({ question: 'a', context: null, history: [] });
  await assert.rejects(busy.ask({ question: 'b', context: null, history: [] }), (e) => e.status === 429);
  await assert.rejects(waiting, (e) => e.status === 504);

  let t = 0;
  const limited = createSamRelay({
    transport: fakeBroker(), topics: TOPICS, perMinute: 2, maxInFlight: 10, timeoutMs: 10, now: () => t,
  });
  const quick = [limited.ask({ question: 'a', context: null, history: [] }), limited.ask({ question: 'b', context: null, history: [] })];
  await assert.rejects(limited.ask({ question: 'c', context: null, history: [] }), (e) => e.status === 429);
  t = 61_000;
  const later = limited.ask({ question: 'd', context: null, history: [] });
  await Promise.allSettled([...quick, later]);
  await assert.rejects(later, (e) => e.status === 504, 'a minute later a question is accepted again');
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

test('a receipt and unfinished A2A frames are waited through; a template error is a failure', async () => {
  const broker = fakeBroker();
  const relay = createSamRelay({ transport: broker, topics: TOPICS, newId: () => 'szs-1', singlePendingFallback: true });
  const answer = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.response, 'Request received by gateway');
  broker.deliver(TOPICS.response, {
    correlationId: 'szs-1',
    result: { kind: 'status-update', final: false, status: { state: 'working', message: { parts: [{ text: 'thinking' }] } } },
  });
  broker.deliver(TOPICS.response, {
    correlationId: 'szs-1',
    result: { final: true, status: { state: 'completed', message: { parts: [{ text: 'The answer.' }] } } },
  });
  assert.equal(await answer, 'The answer.');

  const broken = relay.ask({ question: 'b', context: null, history: [] });
  broker.deliver(TOPICS.response, { correlationId: 'szs-1', reply: 'x [Template Error: y] z' });
  await assert.rejects(broken, (e) => e.status === 502 && /Ask the whole question again/.test(e.message));
});

test('a mismatched id is not handed to the lone waiting question', async () => {
  const broker = fakeBroker();
  const relay = createSamRelay({ transport: broker, topics: TOPICS, newId: () => 'szs-1', timeoutMs: 40 });
  const mine = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.response, { correlationId: 'szs-999', reply: 'someone else asked this' });
  await assert.rejects(mine, (e) => e.status === 504);
});

test('the request can be wrapped for a gateway that reads it one level down', async () => {
  for (const shape of ['payload', 'message']) {
    const broker = fakeBroker();
    const relay = createSamRelay({
      transport: broker, topics: TOPICS, newId: () => 'szs-1', requestShape: shape, timeoutMs: 20,
    });
    const q = relay.ask({ question: 'a', context: null, history: [] });
    assert.equal(broker.sent[0].body[shape].correlationId, 'szs-1');
    broker.deliver(TOPICS.response, { correlationId: 'szs-1', reply: 'ok' });
    assert.equal(await q, 'ok');
  }
});

test('the browser side never imports the broker library or names its settings', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const offenders = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(js|mjs|html)$/.test(name) && /solclientjs|SZS_SOLACE_|SZS_SAM_TOPIC/.test(readFileSync(p, 'utf8'))) offenders.push(p);
    }
  };
  walk('src');
  assert.deepEqual(offenders, [], 'a browser module reaches for the broker');
});

test('iot-platform\'s env names are read as they are, and this repository\'s win', async () => {
  const { assistantSettings } = await import('../api/samConfig.js');
  // Pasted from iot-platform's front end, unchanged.
  const pasted = assistantSettings({
    VITE_SAM_MODE: 'solace',
    VITE_SOLACE_URL: 'wss://broker.example:443',
    VITE_SOLACE_VPN: 'poc-vpn',
    VITE_SOLACE_USER: 'poc-user',
    VITE_SAM_TIMEOUT_MS: '20000',
    VITE_SAM_SOLACE_REQUEST_SHAPE: 'payload',
    // iot-platform's switch defaults ON there, so it is not read here; farm's is.
    VITE_SAM_SINGLE_PENDING_FALLBACK: 'true',
    // Its topics name ITS agent, and are not followed here.
    VITE_SOLACE_TOPIC_DOMAIN: 'patient-rtls',
    VITE_SAM_SOLACE_TOPIC_REQUEST: 'STYL/iot/patient-rtls/system/shared/v1/sam/chat/request',
  });
  assert.equal(pasted.off, null);
  assert.equal(pasted.settings.url, 'wss://broker.example:443');
  assert.equal(pasted.settings.vpn, 'poc-vpn');
  assert.equal(pasted.settings.user, 'poc-user');
  assert.equal(pasted.settings.timeoutMs, 20000);
  assert.equal(pasted.settings.requestShape, 'payload');
  assert.equal(pasted.settings.singlePendingFallback, false);
  assert.equal(assistantSettings({ VITE_SAM_LENIENT_CORRELATION: 'true' }).settings.singlePendingFallback, true);
  assert.equal(assistantSettings({}).settings.timeoutMs, 40_000);
  assert.equal(pasted.settings.topics.request, 'STYL/iot/south-zone-school/system/shared/v1/sam/chat/request');

  // Its back-end services' names work too; SZS_* wins over both.
  const backend = assistantSettings({ SOLACE_URL: 'tcps://b:55443', SOLACE_USER: 'svc', SZS_SOLACE_USER: 'szs' });
  assert.equal(backend.settings.url, 'tcps://b:55443');
  assert.equal(backend.settings.user, 'szs');
  assert.equal(backend.settings.vpn, 'default');

  // Its default mode is mock, which answers in the agent's voice — here that means off, in words.
  assert.match(assistantSettings({ VITE_SAM_MODE: 'mock', VITE_SOLACE_URL: 'ws://b', VITE_SOLACE_USER: 'u' }).off, /switched off.*"mock"/);
  assert.match(assistantSettings({}).off, /not set/);
  assert.match(assistantSettings({ SOLACE_URL: 'broker:55555', SOLACE_USER: 'u' }).off, /must start with/);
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

test('with the single-pending fallback off, a reply with no id reaches nobody', async () => {
  const broker = fakeBroker();
  const relay = createSamRelay({
    transport: broker, topics: TOPICS, newId: () => 'szs-1', timeoutMs: 30, singlePendingFallback: false,
  });
  const q = relay.ask({ question: 'a', context: null, history: [] });
  broker.deliver(TOPICS.response, 'an answer with no id');
  await assert.rejects(q, (e) => e.status === 504);
});
