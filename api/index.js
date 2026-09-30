/**
 * index.js — the API, hosting the same platform module the browser hosts.
 *
 * **IT IS THE SAME FILE.** `src/platform/platform.js` is imported here and imported by the
 * browser's transport, and `qa/platform-purity.mjs` fails the build if that module ever
 * reaches for a DOM, a clock or the network. So the rule engine, the thresholds, the
 * staleness sweeper, both ledgers, the assignment rules and the roll-up are not
 * reimplemented on this side — they are not on this side at all. What is here is a clock, a
 * store, a stream and a door.
 *
 * **NO FRAMEWORK.** Six routes, an event stream and a JSON body parser. Express would be a
 * dependency, a version to track and a middleware surface to audit, in exchange for about
 * forty lines.
 *
 * **THE WRITE ROUTES FAIL CLOSED AND SAY WHAT THEY ARE.** An origin allow-list and a shared
 * token, both from the runtime environment, plus a kill switch. That is an envelope, not
 * authentication, and the runbook says so in those words: it keeps a passer-by from firing
 * a scenario at a demonstration, and it is not a security control anybody should rely on.
 *
 * **IT COMPOSES ITS OWN SOURCE SENTENCE AND THE BROWSER PRINTS IT VERBATIM.** A client that
 * assembled that sentence from its own assumptions would keep claiming a store after the
 * store had gone away, which is precisely the case the sentence exists for.
 *
 * @module api/index
 */

import { createServer } from 'node:http';
import process from 'node:process';

import {
  alarmTopicFor, SYSTEM_SCHOOL_ID, systemTopicFor, workOrderTopicFor,
} from '../src/data/taxonomy.js';
import { createPlatform } from '../src/platform/platform.js';
import {
  installedPlans, installPlan, isAuthored, isInstalled, packageFor,
} from '../src/data/packages/index.js';
import { campusById, campusForPlan } from '../src/data/roster.js';
import { roomKind } from '../src/data/registry.js';
import { siteProblems } from '../src/platform/plan/site.js';
import { refusalSentence } from '../src/platform/package/schema.js';
import { checkFloorPlan, FLOOR_PLAN_MAX_BYTES } from '../src/platform/package/floorPlan.js';
import { ENGINE_SENTENCE, hostSentence, storedHistorySentence } from '../src/data/sources.js';
import { ASSISTANT_LIMITS } from '../src/data/assistant.js';
import { createClickHouse } from './clickhouse.js';
import { createSamRelay } from './sam.js';
import { assistantSettings } from './samConfig.js';
import { createSolaceTransport } from './solace.js';
import {
  authSettings, createTokenProxy, publicAuthSettings, TOKEN_BODY_LIMIT, TOKEN_PATH,
} from './auth.js';

const env = process.env;
const PORT = Number(env.SZS_API_PORT ?? 8401);
const HOST = env.SZS_API_BIND ?? '0.0.0.0';

/**
 * How often the API produces a report, in milliseconds.
 *
 * **LIVE RUNS AT ONE TIMES REAL TIME AND OFFERS NO MULTIPLIER.** The demonstration clock is
 * a presentation device and it is honest because the screen states it; a live feed running
 * at sixty times real time would be a false statement about the delivered system. So this
 * is the reporting interval itself, and there is no way to ask for it faster.
 */
const INTERVAL_MS = Number(env.SZS_INTERVAL_MS ?? 600_000);

/** How often the stream heartbeats, so a client can tell a quiet estate from a dead feed. */
const HEARTBEAT_MS = 5_000;

/**
 * How often the store is re-checked.
 *
 * **A STORE THAT COMES BACK HAS TO BE NOTICED.** The first version pinged once at boot and
 * never again, so on `docker compose up` — where the API is ready before ClickHouse has
 * finished starting — the API decided there was no store and went on saying so for the rest
 * of its life, with a healthy database sitting beside it on the same network. It is the same
 * defect from the other direction when a store restarts under a running API.
 *
 * The check is cheap (`SELECT 1`) and the interval is short enough that a developer waiting
 * for `up` to settle does not have to restart anything.
 */
const STORE_CHECK_MS = 15_000;

/** How many events the stream remembers, for a client that reconnects with a Last-Event-ID. */
const RING = 512;

/**
 * Which producer is feeding the platform.
 *
 * `generator` is the platform's own model, running on this server. `mqtt` would be a broker
 * subscription and is a documented stub: the seam is named, the adapter is not written, and
 * the source sentence says which is running rather than letting a reader assume.
 */
const PRODUCER = env.SZS_PRODUCER ?? 'generator';

/** The token a write must present. Absent means writes are refused entirely. */
const WRITE_TOKEN = env.SZS_WRITE_TOKEN ?? '';

/** Origins allowed to write. Empty means same-origin only. */
const ALLOWED_ORIGINS = (env.SZS_ALLOWED_ORIGINS ?? '')
  .split(',').map((s) => s.trim()).filter(Boolean);

/** The kill switch. Set it and every write route refuses with a sentence. */
const WRITES_DISABLED = env.SZS_DISABLE_WRITES === '1';

/** What this host calls itself on screen. Never a credential, never an internal address. */
const PUBLIC_NAME = env.SZS_PUBLIC_NAME ?? `localhost:${PORT}`;

/**
 * The login: CIAM's `demo` realm by default, off unless `SZS_AUTH_ENABLED` says otherwise. The
 * secret stays in this object and in the token proxy; `publicAuthSettings` is what leaves.
 */
const AUTH = authSettings(env);
const tokenProxy = createTokenProxy(AUTH);

/**
 * The assistant: a SAM agent reached over the event mesh, as `iot-platform` reaches it — a
 * request topic, a response topic and an error topic, matched by correlation id.
 *
 * **THE BROKER LOGIN IS THE API'S, NOT THE PAGE'S.** `iot-platform` compiles it into its bundle;
 * here it is runtime environment, read under either repository's names (`api/samConfig.js`), and
 * the browser asks `/api/assistant/*`. Unset, the assistant is not connected and the panel says so.
 */
const { settings: ASSISTANT, off: ASSISTANT_UNCONFIGURED } = assistantSettings(env);

/** A question and its context are a few kilobytes; a body larger than this is not a question. */
const ASSISTANT_BODY_LIMIT = 64 * 1024;

/**
 * A question from a request body, held to the panel's own limits, or a thrown sentence.
 *
 * **ONLY WHAT THE PANEL SENDS IS FORWARDED.** The context is the reader's selection as the panel
 * composed it; the history is role and text, trimmed to the turns the panel keeps. Nothing else
 * in the body reaches the agent.
 *
 * @param {unknown} body the parsed body
 * @returns {{question: string, context: object|null, history: Array<{role: string, text: string}>}} the question
 */
function questionFrom(body) {
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  if (!question) throw new Error('There is no question to ask.');
  if (question.length > ASSISTANT_LIMITS.questionChars) {
    throw new Error(`A question may be at most ${ASSISTANT_LIMITS.questionChars} characters.`);
  }
  const context = body.context && typeof body.context === 'object' && !Array.isArray(body.context)
    ? body.context
    : null;
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((t) => (t?.role === 'user' || t?.role === 'assistant') && typeof t.text === 'string')
    .slice(-ASSISTANT_LIMITS.historyTurns)
    .map((t) => ({ role: t.role, text: t.text.slice(0, ASSISTANT_LIMITS.questionChars * 4) }));
  return { question, context, history };
}

const assistant = ASSISTANT_UNCONFIGURED ? null : createSamRelay({
  transport: createSolaceTransport({
    url: ASSISTANT.url,
    vpn: ASSISTANT.vpn,
    user: ASSISTANT.user,
    password: ASSISTANT.password,
    clientName: `szs-api-${PUBLIC_NAME}-${process.pid}`,
    log: (what, detail) => log(`assistant: ${what}`, detail),
  }),
  topics: ASSISTANT.topics,
  timeoutMs: ASSISTANT.timeoutMs,
  requestShape: ASSISTANT.requestShape,
  singlePendingFallback: ASSISTANT.singlePendingFallback,
});

const store = createClickHouse(env);
const platform = createPlatform({
  seed: Number(env.SZS_SEED ?? 7),
  intervalMs: INTERVAL_MS,
  startMs: Date.now(),
});

/** @type {Set<object>} Every open stream. */
const clients = new Set();
/** @type {Array<{id: number, event: string, data: string}>} The replay ring. */
const ring = [];
let nextEventId = 1;
let storeReachable = false;

/* ------------------------------------------------------------------ the estate */

/**
 * Brings the installed schools online, restoring anything a previous run onboarded.
 * @returns {Promise<void>} once every school is up
 */
async function bringUp() {
  const plans = new Set(installedPlans());

  // **AN ONBOARDING SURVIVES A RESTART ON THIS SIDE.** The browser cannot persist one and
  // says so; the API can, and a demonstration that added a school before lunch should still
  // have it after the container was restarted.
  if (store) {
    try {
      const rows = await store.query('SELECT plan_id FROM installs');
      for (const row of rows) if (!plans.has(row.plan_id)) plans.add(row.plan_id);
    } catch (err) {
      log('could not read the install log', err.message);
    }
  }

  for (const planId of plans) {
    const campusId = campusForPlan(planId);
    if (!campusId) continue;
    // **AN UPLOADED SCHOOL LASTS AS LONG AS THIS PROCESS.** The log says a floor plan was
    // uploaded; the file itself is not kept, so there is nothing to rebuild it from. The
    // onboarding screen says so before the upload, and this line says so afterwards.
    if (!isAuthored(planId)) {
      log(`${campusId} was onboarded from an uploaded floor plan, which is not kept across a restart`);
      continue;
    }
    if (!isInstalled(planId)) {
      try {
        installPlan(planId);
      } catch {
        // Already installed at boot; nothing to do.
      }
    }
    platform.install(campusId, packageFor(planId));
  }
}

/* -------------------------------------------------------------------- the stream */

/**
 * Sends one event to every open stream and remembers it for a reconnection.
 * @param {string} event the event name
 * @param {object} payload the body
 * @returns {void}
 */
function emit(event, payload) {
  const id = nextEventId;
  nextEventId += 1;
  const data = JSON.stringify(payload);
  ring.push({ id, event, data });
  if (ring.length > RING) ring.shift();
  for (const res of clients) {
    try {
      res.write(`id: ${id}\nevent: ${event}\ndata: ${data}\n\n`);
    } catch {
      clients.delete(res);
    }
  }
}

/**
 * An envelope, as the browser's bus expects it.
 * @param {object} spec the envelope
 * @returns {object} the envelope
 */
function envelopeOf(spec) {
  return { ...spec, source: PRODUCER, emittedAtMs: Date.now() };
}

/**
 * A school's structure as a client describes it: its registry and its maintenance year.
 * @param {string} campusId the school
 * @returns {object} the description
 */
function describeSchool(campusId) {
  return { ...platform.registryOf(campusId), visits: platform.visits(campusId) };
}

/**
 * Tells every connected client that a school's structure changed, so each fetches it again.
 *
 * **ON THE PLATFORM'S OWN CHANNEL.** A second screen that went on drawing a device somebody had
 * removed would be drawing a sensor that no longer exists; the announcement names the school
 * and nothing else, and each client asks for the structure itself.
 *
 * @param {string} campusId the school
 * @param {number} at the instant of the command
 * @returns {void}
 */
function announceStructure(campusId, at) {
  emit('sys', envelopeOf({
    kind: 'sys',
    topic: systemTopicFor('registry'),
    at: Number.isFinite(at) ? at : Date.now(),
    schoolId: SYSTEM_SCHOOL_ID,
    body: { registry: campusId },
  }));
}

/**
 * Produces one report and publishes everything it produced.
 * @returns {Promise<void>} once written and streamed
 */
async function tick() {
  const at = Date.now();
  const out = platform.tick(at);

  const rows = [];
  for (const r of out.readings) {
    emit('reading', envelopeOf({
      kind: 'reading',
      topic: r.topic,
      at: out.at,
      schoolId: r.campusId,
      body: {
        deviceId: r.deviceId,
        blockId: r.blockId,
        roomId: r.roomId,
        type: r.type,
        values: r.values,
        state: r.state,
        missedReports: 0,
      },
      // THE PRODUCER DECIDES THE QUALITY AND THE ROUTE REFUSES A PAYLOAD WITHOUT ONE. With
      // the generator running these are simulated, and the store, the stream and the screen
      // all say so.
      quality: PRODUCER === 'generator' ? 'simulated' : 'measured',
    }));
    for (const [metric, value] of Object.entries(r.values)) {
      if (typeof value !== 'number') continue;
      rows.push({
        at: new Date(out.at).toISOString().replace('T', ' ').replace('Z', ''),
        school_id: r.campusId,
        building_id: r.blockId,
        room_id: r.roomId,
        device_id: r.deviceId,
        sensor_type: r.type,
        metric,
        value,
        quality: PRODUCER === 'generator' ? 'simulated' : 'measured',
        source: PRODUCER,
        seeded: 0,
        topic: r.topic,
      });
    }
  }

  // A SILENT DEVICE IS ANNOUNCED AS SILENT AND WRITES NO ROW. There is deliberately no
  // branch that could give the store a value for something that did not report.
  for (const s of out.silent) {
    emit('sys', envelopeOf({
      kind: 'sys',
      topic: s.topic,
      at: out.at,
      schoolId: s.topic.split('/')[2],
      body: { silenced: s.topic, missedReports: s.missedReports },
    }));
  }

  for (const e of out.alarmEvents) {
    emit('alarm', envelopeOf({
      kind: 'alarm',
      topic: alarmTopicFor({ schoolId: e.alarm.campusId }),
      at: out.at,
      schoolId: e.alarm.campusId,
      body: { event: e.status, alarm: e.alarm },
    }));
  }
  for (const e of out.workOrderEvents) {
    emit('workorder', envelopeOf({
      kind: 'workorder',
      topic: workOrderTopicFor({ schoolId: e.workOrder.campusId }),
      at: out.at,
      schoolId: e.workOrder.campusId,
      body: { event: e.status, workOrder: e.workOrder },
    }));
  }

  if (store && rows.length > 0) {
    try {
      await store.insert('readings', rows);
      storeReachable = true;
    } catch (err) {
      // **A STORE THAT HAS GONE AWAY DOES NOT STOP THE STREAM, AND IT DOES NOT PRETEND.**
      // The screen keeps working on what it has, the source sentence changes to say history
      // is unavailable, and the log says why.
      storeReachable = false;
      log('the store refused a write', err.message);
    }
  }

  if (out.alarmEvents.length > 0 && store) {
    try {
      await store.insert('alarms', out.alarmEvents.map((e) => alarmRow(e, out.at)));
    } catch (err) {
      log('the store refused an alarm', err.message);
    }
  }
}

/**
 * One alarm, as a stored row.
 * @param {object} e the alarm event
 * @param {number} at the instant
 * @returns {object} the row
 */
function alarmRow(e, at) {
  const a = e.alarm;
  return {
    at: new Date(at).toISOString().replace('T', ' ').replace('Z', ''),
    alarm_id: a.id,
    status: e.status,
    school_id: a.campusId,
    building_id: a.blockId ?? '',
    room_id: a.roomId,
    device_id: a.deviceId ?? '',
    kind: a.kind,
    severity: a.severity,
    stale: a.stale ? 1 : 0,
    metric: a.metric ?? '',
    value: a.value,
    threshold: a.threshold,
    unit: a.unit ?? '',
    summary: a.summary ?? '',
    basis: a.basis ?? '',
    actor: a.acknowledgedBy ?? 'rules',
  };
}

/* ------------------------------------------------------------------ the sentence */

/**
 * What the API says about itself, which the browser prints verbatim.
 * @returns {Promise<object>} the description
 */
async function describeSource() {
  const producing = PRODUCER === 'generator'
    ? 'Readings are read from the API’s store, produced by the platform’s own model.'
    : 'Readings are read from the API’s store, fed by the configured broker.';

  const depth = store && storeReachable
    ? await store.depth()
    : null;

  const history = depth
    ? storedHistorySentence(depth)
    : 'History is the window held in the API’s memory — there is no store behind it.';

  return {
    // THE ONE PLACE THE WORD APPEARS ON THIS SIDE. The browser reads it back and prints it.
    mode: 'live',
    sourceLine: `${producing} ${ENGINE_SENTENCE.live} ${hostSentence(PUBLIC_NAME)} ${history}`,
    quality: PRODUCER === 'generator' ? 'simulated' : 'measured',
    rulesHost: 'the API container',
    host: PUBLIC_NAME,
    history: {
      kind: store && storeReachable ? 'store' : 'memory',
      depth: depth ?? 'the window held in the API’s memory',
    },
    // **A COMMAND THIS SIDE CANNOT HONOUR IS REFUSED IN WORDS, NEVER HIDDEN.**
    refusedCommands: refusedCommands(),
    refusedReason: refusalReason(),
  };
}

/** @returns {string[]} the commands this configuration refuses */
function refusedCommands() {
  const refused = [
    // The demonstration clock does not exist on this side. Live is real time.
    'step',
    // The board drives the in-browser generator; this side has its own producer.
    'fireScenario',
    'resolveScenario',
  ];
  if (WRITES_DISABLED || !WRITE_TOKEN) {
    refused.push('acknowledge', 'raiseWorkOrder', 'advanceWorkOrder', 'assignWorkOrder',
      'moveVisit', 'silenceDevice', 'resumeDevice', 'onboard',
      'addDevice', 'editDevice', 'removeDevice');
  }
  return refused;
}

/** @returns {string} why, in a sentence fit to show */
function refusalReason() {
  if (WRITES_DISABLED) {
    return 'Writes are switched off on this deployment. The screen is read-only and says so.';
  }
  if (!WRITE_TOKEN) {
    return 'No write token is configured, so every write route fails closed. That is the '
      + 'intended state for a deployment nobody should be able to change from a browser.';
  }
  return 'Live runs at real time and has no control board: the board drives the in-browser '
    + 'generator, and here the readings come from the API’s own producer.';
}

/* -------------------------------------------------------------------- the door */

/**
 * Whether a request may write.
 *
 * **FAIL CLOSED, AND THE MESSAGE SAYS WHICH RULE REFUSED.** An envelope that refuses
 * silently is an envelope somebody works around by guessing.
 *
 * @param {object} req the request
 * @returns {{ok: boolean, sentence?: string}} the verdict
 */
function mayWrite(req) {
  if (WRITES_DISABLED) {
    return { ok: false, sentence: 'Writes are switched off on this deployment.' };
  }
  if (!WRITE_TOKEN) {
    return {
      ok: false,
      sentence: 'No write token is configured, so writes fail closed. This is an envelope '
        + 'around a demonstration, not authentication.',
    };
  }
  const presented = req.headers['x-szs-token'];
  if (presented !== WRITE_TOKEN) {
    return { ok: false, sentence: 'That token is not the one this deployment expects.' };
  }
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.length > 0 && !ALLOWED_ORIGINS.includes(origin)) {
    return { ok: false, sentence: `Requests from ${origin} are not accepted here.` };
  }
  return { ok: true };
}

/* -------------------------------------------------------------------- the routes */

/**
 * Sends a JSON response.
 * @param {object} res the response
 * @param {number} status the status
 * @param {object} body the body
 * @returns {void}
 */
function json(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

/**
 * Reads a JSON request body, refusing anything oversized.
 * @param {object} req the request
 * @returns {Promise<object>} the body
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      // A COMMAND IS A FEW HUNDRED BYTES, and an onboarding carries one floor plan file.
      // Anything larger is neither. Only reached after the write check.
      if (size > FLOOR_PLAN_MAX_BYTES + 64 * 1024) {
        reject(new Error('that request body is too large to be a command'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('that request body is not JSON'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Reads a request body as text, refusing anything over a limit.
 * @param {object} req the request
 * @param {number} limit the most bytes accepted
 * @returns {Promise<string>} the body
 */
function readText(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('that request body is too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const path = url.pathname;

  try {
    if (path === '/api/health') {
      json(res, 200, {
        ok: true,
        schools: platform.installed().length,
        reports: platform.ticks(),
        store: store ? (storeReachable ? 'reachable' : 'unreachable') : 'none',
      });
      return;
    }

    // THE LOGIN'S SETTINGS, asked for before the page builds anything, in either mode.
    if (path === '/api/auth/config') {
      json(res, 200, publicAuthSettings(AUTH));
      return;
    }

    if (path === TOKEN_PATH) {
      if (req.method !== 'POST') {
        json(res, 405, { error: 'method_not_allowed' });
        return;
      }
      const body = await readText(req, TOKEN_BODY_LIMIT);
      const out = await tokenProxy.forward(req.headers['content-type'] ?? '', body)
        .catch((err) => {
          log('token proxy failed', err.message);
          return { status: 502, body: JSON.stringify({ error: 'temporarily_unavailable', error_description: 'The sign-in service could not be reached.' }) };
        });
      res.writeHead(out.status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        Pragma: 'no-cache',
      });
      res.end(out.body);
      return;
    }

    // THE ASSISTANT. Whether it can be asked, and one question at a time over the event mesh.
    if (path === '/api/assistant/status') {
      json(res, 200, assistant
        ? { ...assistant.status(), name: ASSISTANT.name }
        : { connected: false, reason: ASSISTANT_UNCONFIGURED });
      return;
    }

    if (path === '/api/assistant/ask') {
      if (req.method !== 'POST') {
        json(res, 405, { error: 'Ask with POST.' });
        return;
      }
      if (!assistant) {
        json(res, 503, { error: ASSISTANT_UNCONFIGURED });
        return;
      }
      const origin = req.headers.origin;
      if (origin && ALLOWED_ORIGINS.length > 0 && !ALLOWED_ORIGINS.includes(origin)) {
        json(res, 403, { error: `Requests from ${origin} are not accepted here.` });
        return;
      }
      let asked;
      try {
        asked = questionFrom(JSON.parse(await readText(req, ASSISTANT_BODY_LIMIT) || '{}'));
      } catch (err) {
        json(res, 400, { error: err.message });
        return;
      }
      try {
        const answer = await assistant.ask(asked);
        json(res, 200, { answer });
      } catch (err) {
        json(res, err.status ?? 502, { error: err.message });
      }
      return;
    }

    if (path === '/api/config') {
      json(res, 200, {
        source: await describeSource(),
        schools: platform.installed(),
        intervalMs: INTERVAL_MS,
      });
      return;
    }

    if (path.startsWith('/api/school/')) {
      const campusId = decodeURIComponent(path.slice('/api/school/'.length));
      const registry = platform.registryOf(campusId);
      if (!registry) {
        json(res, 404, { error: `no school "${campusId}" is online here` });
        return;
      }
      // THE SAME SHAPE THE BROWSER-HOSTED TRANSPORT DESCRIBES, which is what lets the twin
      // be written once and fed by either.
      json(res, 200, { ...registry, visits: platform.visits(campusId) });
      return;
    }

    if (path === '/api/snapshot') {
      json(res, 200, platform.snapshot());
      return;
    }

    if (path === '/api/ledgers') {
      // Both ledgers as envelopes, so a reconnecting client republishes them through the
      // same path every other event takes.
      const events = [
        ...platform.alarms.all().map((a) => envelopeOf({
          kind: 'alarm',
          topic: alarmTopicFor({ schoolId: a.campusId }),
          at: a.raisedAt,
          schoolId: a.campusId,
          body: { event: a.status, alarm: a },
        })),
        ...platform.workOrders.all().map((w) => envelopeOf({
          kind: 'workorder',
          topic: workOrderTopicFor({ schoolId: w.campusId }),
          at: w.raisedAt,
          schoolId: w.campusId,
          body: { event: w.status, workOrder: w },
        })),
      ];
      json(res, 200, { events });
      return;
    }

    if (path === '/api/history') {
      const school = url.searchParams.get('school');
      if (!store || !storeReachable) {
        // NOT AN EMPTY ARRAY. A client that received one would draw an empty chart, which
        // reads as "nothing happened" rather than as "there is no store".
        json(res, 200, {
          series: [],
          note: 'There is no store behind this API, so no history can be served. The screen '
            + 'states the depth it actually has.',
        });
        return;
      }
      const from = Number(url.searchParams.get('from') ?? 0);
      const to = Number(url.searchParams.get('to') ?? Date.now());
      // **THE PROJECTION IS ALIASED `at_ms`, NOT `at`, AND THAT IS NOT A STYLE CHOICE.**
      // ClickHouse resolves an identifier in WHERE against the SELECT aliases first, so
      // `toUnixTimestamp64Milli(at) AS at` made the filter compare a millisecond integer
      // against a DateTime64 and match nothing at all. No error, no warning: a route that
      // returned an empty series over a store holding a hundred thousand rows, which on
      // screen is a chart politely saying there is no history.
      const rows = await store.query(
        'SELECT device_id, metric, toUnixTimestamp64Milli(at) AS at_ms, value, quality '
        + 'FROM readings WHERE school_id = '
        + `'${school.replace(/'/g, '')}' `
        + `AND at BETWEEN fromUnixTimestamp64Milli(${from}) `
        + `AND fromUnixTimestamp64Milli(${to}) ORDER BY at LIMIT 20000`,
      );
      json(res, 200, { series: rows.map((r) => ({ ...r, at: Number(r.at_ms) })) });
      return;
    }

    if (path === '/api/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        // Without this a proxy buffers the stream and every event arrives at once, at the
        // end, which looks exactly like a frozen screen.
        'X-Accel-Buffering': 'no',
      });
      clients.add(res);

      // A RECONNECTING CLIENT SAYS WHERE IT GOT TO, AND THE STREAM RESUMES. Without this a
      // dropped connection silently loses every event in the gap, and the screen is wrong
      // in a way nothing on it indicates.
      const resumeFrom = Number(req.headers['last-event-id'] ?? 0);
      if (resumeFrom > 0) {
        for (const e of ring) {
          if (e.id <= resumeFrom) continue;
          res.write(`id: ${e.id}\nevent: ${e.event}\ndata: ${e.data}\n\n`);
        }
      }

      req.on('close', () => clients.delete(res));
      return;
    }

    if (path === '/api/command' && req.method === 'POST') {
      const verdict = mayWrite(req);
      if (!verdict.ok) {
        json(res, 403, verdict);
        return;
      }
      const cmd = await readBody(req);
      if (refusedCommands().includes(cmd.name)) {
        json(res, 200, { ok: false, sentence: refusalReason() });
        return;
      }

      if (cmd.name === 'onboard') {
        const campusId = cmd.args?.campusId;
        if (platform.installed().includes(campusId)) {
          json(res, 200, { ok: false, sentence: 'That school is already onboarded.' });
          return;
        }
        // **THE SAME CHECK THE BROWSER RAN, BEFORE ANYTHING IS CREATED.** A server that trusted
        // the client here would install a file the client had not actually checked, and the
        // command route is reachable by anything holding the token.
        const checked = checkFloorPlan(cmd.args?.floorPlan, {
          campusId, campusById, campusForPlan, roomKind, siteProblems,
        });
        if (!checked.ok) {
          json(res, 200, {
            ok: false,
            sentence: refusalSentence(checked),
            problems: checked.problems,
          });
          return;
        }
        const out = platform.apply({ ...cmd, args: { campusId, pkg: checked.pkg } });
        if (out.ok && !isInstalled(checked.pkg.id)) installPlan(checked.pkg.id);
        if (out.ok && store) {
          await store.insert('installs', [{
            at: new Date().toISOString().replace('T', ' ').replace('Z', ''),
            school_id: campusId,
            plan_id: checked.pkg.id,
            actor: cmd.actor ?? 'unknown',
          }]).catch((err) => log('could not record the install', err.message));
        }
        if (out.ok) announceStructure(campusId, cmd.at);
        json(res, 200, {
          ok: out.ok,
          sentence: out.sentence,
          campusId,
          registry: out.ok ? describeSchool(campusId) : undefined,
        });
        return;
      }

      const out = platform.apply(cmd);
      for (const e of out.events ?? []) {
        if (e.alarm) {
          emit('alarm', envelopeOf({
            kind: 'alarm',
            topic: alarmTopicFor({ schoolId: e.alarm.campusId }),
            at: cmd.at,
            schoolId: e.alarm.campusId,
            body: { event: e.status, alarm: e.alarm },
          }));
        }
        if (e.workOrder) {
          emit('workorder', envelopeOf({
            kind: 'workorder',
            topic: workOrderTopicFor({ schoolId: e.workOrder.campusId }),
            at: cmd.at,
            schoolId: e.workOrder.campusId,
            body: { event: e.status, workOrder: e.workOrder },
          }));
        }
      }
      // A CHANGE TO A SCHOOL'S STRUCTURE answers the sender with the school and tells every
      // other client to fetch it again.
      if (out.ok && out.registry) {
        announceStructure(out.campusId, cmd.at);
        json(res, 200, {
          ok: true, campusId: out.campusId, device: out.device, registry: describeSchool(out.campusId),
        });
        return;
      }
      json(res, 200, { ok: out.ok, sentence: out.sentence });
      return;
    }

    json(res, 404, { error: `no route ${path}` });
  } catch (err) {
    log('a request failed', err.message);
    json(res, 500, { error: err.message });
  }
});

/**
 * Logs one line.
 * @param {string} what happened
 * @param {string} [detail] why
 * @returns {void}
 */
function log(what, detail) {
  // eslint-disable-next-line no-console
  console.log(`[szs-api] ${what}${detail ? `: ${detail}` : ''}`);
}

await bringUp();
if (assistant) {
  assistant.start();
  log('assistant: asking over the event mesh', `${ASSISTANT.topics.request} → ${ASSISTANT.topics.response}`);
} else {
  log('assistant: not connected', ASSISTANT_UNCONFIGURED);
}
if (store) {
  storeReachable = await store.ping();
  log(storeReachable ? `store reachable at ${store.describe()}` : 'store did not answer');
} else {
  log('no store configured; history is the window held in memory');
}

// The first report goes out immediately, so a client connecting at boot does not wait a
// reporting interval to see anything.
await tick();
setInterval(() => { tick().catch((err) => log('a report failed', err.message)); }, INTERVAL_MS);

if (store) {
  setInterval(async () => {
    const was = storeReachable;
    storeReachable = await store.ping();
    // LOGGED ON THE TRANSITION ONLY. A line every fifteen seconds saying the database is
    // still there is a line nobody reads, and then nobody reads the one that matters.
    if (was !== storeReachable) {
      log(storeReachable
        ? `store came back at ${store.describe()}`
        : 'store stopped answering; history is the window held in memory until it returns');
    }
  }, STORE_CHECK_MS);
}
setInterval(() => {
  for (const res of clients) {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      clients.delete(res);
    }
  }
}, HEARTBEAT_MS);

server.listen(PORT, HOST, () => {
  log(
    `listening on ${HOST}:${PORT} · ${platform.installed().length} schools · `
    + `producer ${PRODUCER} · reports every ${Math.round(INTERVAL_MS / 60000)} min · `
    + `writes ${WRITE_TOKEN && !WRITES_DISABLED ? 'enabled' : 'refused'}`,
  );
});
