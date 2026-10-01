/**
 * index.js — the API: both data sources, the store, the stream and the door.
 *
 * **BOTH MODES ARE SERVED HERE, BY THE SAME MODULE** (broker-fed-both-modes, Ray, 30 September
 * 2026). The only difference between Demo and Live is where the events come from:
 *
 *     Demo:  generator (here) ─MQTT─► mosquitto ─MQTT─► ingest ─► platform[demo] ─┐
 *     Live:  devices ─► Solace ────────────────────────► ingest ─► platform[live] ─┤
 *                                           ClickHouse szs.*, every row data_source ◄┘
 *                                    /api/*?source=demo|live ─SSE─► the page's toggle
 *
 * `src/platform/platform.js` is imported once per source; `qa/platform-purity.mjs` keeps it free
 * of a DOM, a clock and the network. The rule engine, thresholds, staleness, both ledgers, the
 * assignment rules and the roll-up are not reimplemented here — they are not here at all.
 *
 * **THE ESTATE IS IN THE STORE.** Schools, plans, rooms and devices are read from ClickHouse at
 * start and written by onboarding and every device change (`api/estateStore.js`), so what a
 * presenter onboards or fits survives a reload and a restart. With the store down the API installs
 * the build's own packages, says so, and stores nothing until restarted against a store.
 *
 * **EVERY WRITE IS AUTHORISED.** With the CIAM login on, the reader's token is verified against
 * the realm (`api/verifyToken.js`); with it off, the write token — or `SZS_OPEN_WRITES=1` on a
 * laptop, stated at start.
 *
 * **NO FRAMEWORK.** A dozen routes, two event streams and a JSON body parser.
 *
 * @module api/index
 */

import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import process from 'node:process';

import { createPlatform } from '../src/platform/platform.js';
import {
  installedPlans, installPlan, isInstalled, packageFor,
} from '../src/data/packages/index.js';
import { CAMPUSES, campusById, campusForPlan } from '../src/data/roster.js';
import { roomKind } from '../src/data/registry.js';
import { siteProblems } from '../src/platform/plan/site.js';
import { refusalSentence } from '../src/platform/package/schema.js';
import { checkFloorPlan, FLOOR_PLAN_MAX_BYTES } from '../src/platform/package/floorPlan.js';
import {
  ENGINE_SENTENCE, hostSentence, PRODUCER_SENTENCE, storedHistorySentence,
} from '../src/data/sources.js';
import { createClickHouse } from './clickhouse.js';
import { createEstateStore, roomRows } from './estateStore.js';
import { readingFromFrame, TICK_TOPIC, tickMarkerAt } from './ingest.js';
import { meshSettings } from './meshConfig.js';
import { createMqttBroker } from './mqtt.js';
import { createSolaceTransport } from './solace.js';
import { createSourceHub } from './sourceHub.js';
import {
  authSettings, createTokenProxy, publicAuthSettings, TOKEN_BODY_LIMIT, TOKEN_PATH,
} from './auth.js';
import { createTokenVerifier } from './verifyToken.js';

const env = process.env;
const PORT = Number(env.SZS_API_PORT ?? 8401);
const HOST = env.SZS_API_BIND ?? '0.0.0.0';

/**
 * The reporting interval, in milliseconds.
 *
 * **LIVE RUNS AT ONE TIMES REAL TIME.** Live closes a reporting window every interval of real
 * time; Demo closes one every interval of DEMONSTRATION time, which the screen states.
 */
const INTERVAL_MS = Number(env.SZS_INTERVAL_MS ?? 600_000);

/** How often each stream heartbeats, so a client can tell a quiet estate from a dead feed. */
const HEARTBEAT_MS = 5_000;

/** How often the store is re-checked. A store that comes back has to be noticed. */
const STORE_CHECK_MS = 15_000;

/** The run seed. Fixed, so a rehearsal reproduces exactly. */
const SEED = Number(env.SZS_SEED ?? 7);

/**
 * The demonstration clock: it starts at `SZS_DEMO_START` (hh:mm, Singapore time, today) and runs
 * at `SZS_DEMO_SPEED` times real time. Shared by every viewer, because the demonstration is now
 * the server's, not a tab's.
 */
const DEMO_SPEED = Math.max(1, Math.min(600, Number(env.SZS_DEMO_SPEED) || 60));
const BOOT_MS = Date.now();
const DEMO_START_MS = (() => {
  const [h, m] = String(env.SZS_DEMO_START || '07:00').split(':').map(Number);
  const SGT = 8 * 3_600_000;
  const dayStart = Math.floor((BOOT_MS + SGT) / 86_400_000) * 86_400_000 - SGT;
  return dayStart + ((Number.isFinite(h) ? h : 7) * 60 + (Number.isFinite(m) ? m : 0)) * 60_000;
})();
/** @returns {number} the demonstration's now */
const demoNow = () => DEMO_START_MS + (Date.now() - BOOT_MS) * DEMO_SPEED;

/** The local broker the demonstration's events travel through. Empty: Demo has no broker. */
const MQTT_URL = (env.SZS_MQTT_URL ?? '').trim();

/** The token a machine caller may write with. */
const WRITE_TOKEN = env.SZS_WRITE_TOKEN ?? '';

/** Writes open to the page with the login off — a laptop only, stated at start. */
const OPEN_WRITES = env.SZS_OPEN_WRITES === '1';

/** Origins allowed to write. Empty means same-origin only. */
const ALLOWED_ORIGINS = (env.SZS_ALLOWED_ORIGINS ?? '')
  .split(',').map((s) => s.trim()).filter(Boolean);

/** The kill switch. Set it and every write route refuses with a sentence. */
const WRITES_DISABLED = env.SZS_DISABLE_WRITES === '1';

/** What this host calls itself on screen. Never a credential, never an internal address. */
const PUBLIC_NAME = env.SZS_PUBLIC_NAME ?? `localhost:${PORT}`;

/** How this process names itself to the brokers, and marks the demonstration's frames as its own. */
const INSTANCE = `szs-api-${PUBLIC_NAME}-${process.pid}`.replace(/[^A-Za-z0-9._-]/g, '-');

/** The login, and the verifier every write passes through when it is on. */
const AUTH = authSettings(env);
const tokenProxy = createTokenProxy(AUTH);
const verifier = AUTH.enabled ? createTokenVerifier(AUTH) : null;

/**
 * The Solace session's settings. It carries Live's readings; the SAM agent's questions go from the
 * page over its own session since `assistant-direct-to-mesh`.
 */
const { settings: MESH, off: SOLACE_OFF } = meshSettings(env);

/* ------------------------------------------------------------------ the pieces */

const store = createClickHouse(env);
const estate = store ? createEstateStore(store) : null;
let storeReachable = false;
/** Whether the estate on screen was read from the store, and so whether changes are written. */
let estateStored = false;
/** @returns {boolean} whether rows can be written now */
const storeUp = () => Boolean(store) && storeReachable;

/** One platform instance per source, the same module; the Demo calendar is around Demo's clock. */
const hubs = {
  demo: createSourceHub({
    name: 'demo',
    platform: createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs: DEMO_START_MS }),
    store,
    storeUp,
    producer: 'generator',
    log,
  }),
  live: createSourceHub({
    name: 'live',
    platform: createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs: BOOT_MS }),
    store,
    storeUp,
    producer: 'solace',
    log,
  }),
};

/**
 * The hub a request names; Demo unless it says Live.
 * @param {unknown} value the `source` parameter
 * @returns {object} the hub
 */
function hubOf(value) {
  return value === 'live' ? hubs.live : hubs.demo;
}

/**
 * The instant a command on a source happens at: the demonstration's clock, or real time.
 * @param {object} hub the source
 * @returns {number} the instant
 */
function nowOf(hub) {
  return hub === hubs.demo ? demoNow() : Date.now();
}

const mosquitto = MQTT_URL
  ? createMqttBroker({ url: MQTT_URL, clientId: INSTANCE, log: (w, d) => log(`demo broker: ${w}`, d) })
  : null;

const solace = SOLACE_OFF ? null : createSolaceTransport({
  url: MESH.url,
  vpn: MESH.vpn,
  user: MESH.user,
  password: MESH.password,
  clientName: INSTANCE,
  log: (w, d) => log(`event mesh: ${w}`, d),
});

/* ------------------------------------------------------------------ the estate */

/**
 * Installs one school in both sources — the same structure, judged twice.
 * @param {string} campusId the school
 * @param {Readonly<object>} pkg its package
 * @param {object} [options] `devices` as stored, or `fitted`
 * @returns {Readonly<object>} the registry
 */
function installBoth(campusId, pkg, options = {}) {
  const onRefused = (r, why) => log(`${campusId}: a stored device was refused (${r.roomId}/${r.type})`, why);
  hubs.live.platform.install(campusId, pkg, { ...options, onRefused: () => {} });
  return hubs.demo.platform.install(campusId, pkg, { ...options, onRefused });
}

/**
 * Seeds an empty store with the build's own schools and the roster. Once, ever.
 * @returns {Promise<void>} once written
 */
async function seedEstate() {
  const version = Date.now();
  await estate.writeRoster(CAMPUSES, version);
  for (const planId of installedPlans()) {
    const campusId = campusForPlan(planId);
    const scratch = createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs: BOOT_MS });
    await estate.writeSchool(scratch.install(campusId, packageFor(planId)), packageFor(planId), 'build', version);
  }
  log('estate: seeded the store with the build\'s schools and the roster');
}

/**
 * Brings every school online: from the store when it answers, else from the build.
 * @returns {Promise<void>} once every school is up
 */
async function bringUpEstate() {
  if (estate && storeUp()) {
    try {
      if (!(await estate.hasPlans())) await seedEstate();
      const plans = await estate.loadPlans();
      const devices = await estate.loadDevices();
      for (const p of plans) {
        installBoth(p.campusId, p.pkg, { devices: devices.get(p.campusId) ?? [] });
        if (!isInstalled(p.pkg.id)) installPlan(p.pkg.id);
      }
      estateStored = true;
      log(`estate: ${plans.length} school(s) read from the store`);
      return;
    } catch (err) {
      log('estate: could not read the store; installing the build\'s own schools', err.message);
    }
  }
  for (const planId of installedPlans()) installBoth(campusForPlan(planId), packageFor(planId));
  estateStored = false;
  log('estate: the build\'s own schools, not stored — restart against a store to keep changes');
}

/* ------------------------------------------------------------ the two sources */

/** The Demo window awaiting its tick marker back from the broker, or null. */
let awaitingMarker = null;

/**
 * Closes one Demo reporting window.
 * @param {number} at the window's instant
 * @returns {Promise<void>} once streamed and written
 */
async function closeDemoWindow(at) {
  awaitingMarker = null;
  await hubs.demo.swept(hubs.demo.platform.sweep(at));
}

/**
 * One Demo report: produce, publish to Mosquitto, and mark the end of the batch.
 *
 * A window whose marker never came back is closed before the next one opens, so a lost marker
 * cannot freeze the staleness count; with no broker at all the window closes with nothing in it,
 * which is what a broker outage is — every device missing its report.
 *
 * @returns {Promise<void>} once published
 */
async function demoReport() {
  if (awaitingMarker !== null) await closeDemoWindow(awaitingMarker);
  const at = demoNow();
  if (!mosquitto || !mosquitto.connected()) {
    await closeDemoWindow(at);
    return;
  }
  const produced = hubs.demo.platform.produce(at);
  for (const r of produced) {
    mosquitto.publish(r.topic, {
      at: r.at, values: r.values, quality: r.quality, publisher: INSTANCE,
    });
  }
  mosquitto.publish(TICK_TOPIC, { at, count: produced.length, publisher: INSTANCE });
  awaitingMarker = at;
}

/**
 * One frame off a broker, judged by a source.
 * @param {object} hub the source
 * @param {string} topic the topic
 * @param {unknown} body the body
 * @param {number} receivedAt when it arrived, on that source's clock
 * @returns {void}
 */
function ingestFrame(hub, topic, body, receivedAt) {
  const frame = readingFromFrame(topic, body, receivedAt);
  if (!frame.ok) {
    hub.refused(frame.reason);
    return;
  }
  const judged = hub.platform.ingest(frame.reading);
  if (!judged) {
    hub.refused('no device publishes on that topic');
    return;
  }
  hub.ingested(judged, frame.reading.quality);
}

if (mosquitto) {
  mosquitto.subscribe('styl/fm/#');
  mosquitto.onMessage((topic, body) => {
    // ONLY THIS PROCESS'S DEMONSTRATION. A second API on the same broker — a laptop running two —
    // would otherwise double every reading and close windows it never opened.
    if (body?.publisher !== INSTANCE) return;
    const markerAt = tickMarkerAt(topic, body);
    if (markerAt !== null) {
      if (markerAt === awaitingMarker) closeDemoWindow(markerAt).catch((err) => log('demo: a window failed to close', err.message));
      return;
    }
    ingestFrame(hubs.demo, topic, body, demoNow());
  });
}

if (solace) {
  solace.subscribe('styl/fm/>');
  solace.onMessage((topic, body) => {
    // Only the contract's topics are readings; the platform's own `$sys` channel is not.
    if (!topic.startsWith('styl/fm/') || topic.startsWith('styl/fm/$sys/')) return;
    ingestFrame(hubs.live, topic, body, Date.now());
  });
}

/* ------------------------------------------------------------------ the sentence */

/**
 * What the API says about one source, which the browser prints verbatim.
 * @param {object} hub the source
 * @returns {Promise<object>} the description
 */
async function describeSource(hub) {
  const demo = hub === hubs.demo;
  let broker = '';
  if (demo && !mosquitto) broker = 'No local broker is configured (SZS_MQTT_URL), so nothing is reporting.';
  else if (demo && !mosquitto.connected()) broker = `The local broker is not connected (${mosquitto.detail()}), so nothing is reporting.`;
  else if (!demo && !solace) broker = 'No event mesh is configured, so no device can report.';
  else if (!demo && !solace.connected()) broker = `The event mesh is not connected (${solace.detail()}), so no device can report.`;

  const depth = storeUp() ? await store.depth(hub.name) : null;
  const history = depth
    ? storedHistorySentence(depth)
    : 'History is the window held in the API’s memory — there is no store behind it.';
  const kept = estateStored ? '' : ' The estate shown is the build’s own and is not being stored.';

  return {
    mode: hub.name,
    sourceLine: `${PRODUCER_SENTENCE[hub.name]} ${broker ? `${broker} ` : ''}${ENGINE_SENTENCE[hub.name]} `
      + `${hostSentence(PUBLIC_NAME)} ${history}${kept}`,
    quality: demo ? 'simulated' : 'measured',
    rulesHost: 'the API container',
    host: PUBLIC_NAME,
    history: {
      kind: storeUp() ? 'store' : 'memory',
      depth: depth ?? 'the window held in the API’s memory',
    },
    // THE DEMONSTRATION'S CLOCK IS THE SERVER'S. The screen reads it from here.
    clock: demo
      ? { nowMs: demoNow(), speed: DEMO_SPEED, startMs: DEMO_START_MS }
      : { nowMs: Date.now(), speed: 1, startMs: BOOT_MS },
    broker: { configured: demo ? Boolean(mosquitto) : Boolean(solace), connected: demo ? Boolean(mosquitto?.connected()) : Boolean(solace?.connected()) },
    refusedCommands: refusedCommands(hub),
    refusedReason: refusalReason(hub),
  };
}

/** The control board's commands: the demonstration's generator only. */
const BOARD_COMMANDS = new Set(['fireScenario', 'resolveScenario', 'silenceDevice', 'resumeDevice']);

/** The commands that change the estate's structure, for both sources at once. */
const STRUCTURE_COMMANDS = new Set(['onboard', 'addDevice', 'editDevice', 'removeDevice']);

/** Every command that writes. */
const WRITE_COMMANDS = ['acknowledge', 'raiseWorkOrder', 'advanceWorkOrder', 'assignWorkOrder',
  'moveVisit', ...BOARD_COMMANDS, ...STRUCTURE_COMMANDS];

/** @returns {boolean} whether the page can write at all, before any credential is looked at */
function writesPossible() {
  return !WRITES_DISABLED && (Boolean(verifier) || Boolean(WRITE_TOKEN) || OPEN_WRITES);
}

/**
 * The commands a source refuses outright, so the page says so before sending.
 * @param {object} hub the source
 * @returns {string[]} the names
 */
function refusedCommands(hub) {
  // `step` was the browser's demonstration clock; the clock is the server's now.
  const refused = ['step'];
  if (hub === hubs.live) refused.push(...BOARD_COMMANDS);
  if (!writesPossible()) refused.push(...WRITE_COMMANDS);
  return [...new Set(refused)];
}

/**
 * Why, in a sentence fit to show.
 * @param {object} hub the source
 * @returns {string} the reason
 */
function refusalReason(hub) {
  if (WRITES_DISABLED) return 'Writes are switched off on this deployment. The screen is read-only and says so.';
  if (!writesPossible()) {
    return 'Writes are closed on this deployment: the sign-in is off, and neither a write token nor '
      + 'open writes is configured.';
  }
  return hub === hubs.live
    ? 'The control board drives the demonstration’s generator; Live readings come from devices.'
    : 'That command is not part of this demonstration.';
}

/* -------------------------------------------------------------------- the door */

/**
 * Whether two strings are equal, in constant time.
 * @param {string} a one
 * @param {string} b the other
 * @returns {boolean} yes
 */
function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Whether a request may write, and as whom.
 *
 * **FAIL CLOSED, AND THE SENTENCE SAYS WHICH RULE REFUSED.** With the login on, the reader's token
 * must verify; a machine caller may still present the write token. With it off, the write token,
 * or open writes on a laptop.
 *
 * @param {object} req the request
 * @returns {Promise<{ok: boolean, sentence?: string, actor?: string}>} the verdict
 */
async function mayWrite(req) {
  if (WRITES_DISABLED) return { ok: false, sentence: 'Writes are switched off on this deployment.' };
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.length > 0 && !ALLOWED_ORIGINS.includes(origin)) {
    return { ok: false, sentence: `Requests from ${origin} are not accepted here.` };
  }
  const presented = req.headers['x-szs-token'];
  if (WRITE_TOKEN && typeof presented === 'string' && same(presented, WRITE_TOKEN)) return { ok: true };
  if (verifier) {
    const who = await verifier.verify(req.headers.authorization);
    return who.ok ? { ok: true, actor: who.name } : { ok: false, sentence: who.sentence };
  }
  if (OPEN_WRITES) return { ok: true };
  return {
    ok: false,
    sentence: WRITE_TOKEN
      ? 'That token is not the one this deployment expects.'
      : 'Writes are closed on this deployment: the sign-in is off, and neither a write token nor open writes is configured.',
  };
}

/* -------------------------------------------------------------------- commands */

/**
 * A structure change, applied to both sources and written to the store.
 * @param {object} cmd the command
 * @param {string} actor who
 * @returns {Promise<object>} the answer
 */
async function structureCommand(cmd, actor) {
  if (cmd.name === 'onboard') {
    const campusId = cmd.args?.campusId;
    if (hubs.demo.platform.installed().includes(campusId)) {
      return { ok: false, sentence: 'That school is already onboarded.' };
    }
    // THE SAME CHECK THE BROWSER RAN, BEFORE ANYTHING IS CREATED.
    const checked = checkFloorPlan(cmd.args?.floorPlan, {
      campusId, campusById, campusForPlan, roomKind, siteProblems,
    });
    if (!checked.ok) return { ok: false, sentence: refusalSentence(checked), problems: checked.problems };
    const args = { campusId, pkg: checked.pkg };
    const live = hubs.live.platform.apply({ ...cmd, args, at: Date.now() });
    const out = hubs.demo.platform.apply({ ...cmd, args, at: demoNow() });
    if (!out.ok || !live.ok) return { ok: false, sentence: out.sentence ?? live.sentence };
    if (!isInstalled(checked.pkg.id)) installPlan(checked.pkg.id);
    if (estateStored && storeUp()) {
      const version = Date.now();
      try {
        await estate.writeSchool(hubs.demo.platform.registryOf(campusId), checked.pkg, 'upload', version);
        await estate.logInstall(campusId, checked.pkg.id, actor, version);
      } catch (err) {
        log(`estate: ${campusId} was onboarded but not stored`, err.message);
      }
    }
    for (const hub of Object.values(hubs)) hub.announceStructure(campusId, nowOf(hub));
    return { ok: true, campusId, registry: describeSchool(hubs.demo, campusId) };
  }

  // A device: added, edited or removed — in both sources, then stored.
  const campusId = cmd.args?.campusId;
  const before = hubs.demo.platform.registryOf(campusId);
  const live = hubs.live.platform.apply({ ...cmd, at: Date.now(), actor });
  const out = hubs.demo.platform.apply({ ...cmd, at: demoNow(), actor });
  if (!out.ok) return out;
  if (!live.ok) log(`${campusId}: Live refused a device change Demo took`, live.sentence);
  if (estateStored && storeUp()) {
    const version = Date.now();
    try {
      if (cmd.name === 'removeDevice') {
        await estate.writeDevice(out.device, before, version, true);
      } else {
        // A room-scoped setting (a room's capacity) changes the room and every device in it, so
        // every device in that room is written, and the room.
        const registry = out.registry;
        for (const d of registry.devices.filter((x) => x.roomId === out.device.roomId)) {
          await estate.writeDevice(d, registry, version);
        }
        const roomRow = roomRows(registry, version).filter((r) => r.room_id === out.device.roomId);
        if (roomRow.length > 0) await store.insert('rooms', roomRow);
      }
    } catch (err) {
      log(`estate: a device change at ${campusId} was applied but not stored`, err.message);
    }
  }
  for (const hub of Object.values(hubs)) hub.announceStructure(campusId, nowOf(hub));
  return {
    ok: true, campusId, device: out.device, registry: describeSchool(hubs.demo, campusId),
  };
}

/**
 * A school as a client describes it: its registry and, for this source, its maintenance year.
 * @param {object} hub the source
 * @param {string} campusId the school
 * @returns {object} the description
 */
function describeSchool(hub, campusId) {
  return { ...hub.platform.registryOf(campusId), visits: hub.platform.visits(campusId) };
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

/**
 * Reads a command body — a few hundred bytes, or one floor plan file for an onboarding.
 * @param {object} req the request
 * @returns {Promise<object>} the body
 */
async function readBody(req) {
  const text = await readText(req, FLOOR_PLAN_MAX_BYTES + 64 * 1024);
  try {
    return JSON.parse(text || '{}');
  } catch {
    throw new Error('that request body is not JSON');
  }
}

/**
 * Handles one request.
 * @param {object} req the request
 * @param {object} res the response
 * @returns {Promise<void>} once answered
 */
async function route(req, res) {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const path = url.pathname;
  const hub = hubOf(url.searchParams.get('source'));

  if (path === '/api/health') {
    json(res, 200, {
      ok: true,
      schools: hubs.demo.platform.installed().length,
      reports: { demo: hubs.demo.platform.ticks(), live: hubs.live.platform.ticks() },
      ingested: { demo: hubs.demo.counts.ingested, live: hubs.live.counts.ingested },
      refused: { demo: hubs.demo.counts.refused, live: hubs.live.counts.refused },
      brokers: { mosquitto: Boolean(mosquitto?.connected()), solace: Boolean(solace?.connected()) },
      store: store ? (storeReachable ? 'reachable' : 'unreachable') : 'none',
      estate: estateStored ? 'stored' : 'build',
    });
    return;
  }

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
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Pragma: 'no-cache',
    });
    res.end(out.body);
    return;
  }

  if (path === '/api/config') {
    json(res, 200, {
      source: await describeSource(hub),
      schools: hub.platform.installed(),
      intervalMs: INTERVAL_MS,
    });
    return;
  }

  if (path.startsWith('/api/school/')) {
    const campusId = decodeURIComponent(path.slice('/api/school/'.length));
    if (!hub.platform.registryOf(campusId)) {
      json(res, 404, { error: `no school "${campusId}" is online here` });
      return;
    }
    json(res, 200, describeSchool(hub, campusId));
    return;
  }

  if (path === '/api/snapshot') {
    json(res, 200, hub.platform.snapshot());
    return;
  }

  if (path === '/api/ledgers') {
    json(res, 200, { events: hub.ledgerEnvelopes() });
    return;
  }

  if (path === '/api/history') {
    if (!storeUp()) {
      // NOT AN EMPTY ARRAY ALONE: the note says why, so a chart never reads "nothing happened".
      json(res, 200, {
        series: [],
        note: 'There is no store behind this API, so no history can be served. The screen states the depth it actually has.',
      });
      return;
    }
    const school = String(url.searchParams.get('school') ?? '').replace(/[^a-z0-9-]/g, '');
    const from = Number(url.searchParams.get('from') ?? 0) || 0;
    const to = Number(url.searchParams.get('to') ?? 0) || nowOf(hub);
    // Aliased `at_ms`, not `at`: ClickHouse resolves WHERE against SELECT aliases first.
    const rows = await store.query(
      'SELECT device_id, metric, toUnixTimestamp64Milli(at) AS at_ms, value, quality '
      + `FROM readings WHERE data_source = '${hub.name}' AND school_id = '${school}' `
      + `AND at BETWEEN fromUnixTimestamp64Milli(${Math.trunc(from)}) `
      + `AND fromUnixTimestamp64Milli(${Math.trunc(to)}) ORDER BY at LIMIT 20000`,
    );
    json(res, 200, { series: rows.map((r) => ({ ...r, at: Number(r.at_ms) })) });
    return;
  }

  if (path === '/api/stream') {
    hub.attach(req, res);
    return;
  }

  if (path === '/api/command' && req.method === 'POST') {
    const verdict = await mayWrite(req);
    if (!verdict.ok) {
      json(res, 403, verdict);
      return;
    }
    const cmd = await readBody(req);
    const target = hubOf(cmd.source);
    if (refusedCommands(target).includes(cmd.name)) {
      json(res, 200, { ok: false, sentence: refusalReason(target) });
      return;
    }
    const actor = verdict.actor ?? (typeof cmd.actor === 'string' && cmd.actor ? cmd.actor.slice(0, 80) : 'unknown');

    if (STRUCTURE_COMMANDS.has(cmd.name)) {
      json(res, 200, await structureCommand(cmd, actor));
      return;
    }

    // A LEDGER OR BOARD COMMAND belongs to one source, at that source's own instant.
    const at = nowOf(target);
    const out = target.platform.apply({ ...cmd, at, actor });
    await target.commanded(out.events, at, actor);
    const { events: _events, ...answer } = out;
    json(res, 200, answer);
    return;
  }

  json(res, 404, { error: `no route ${path}` });
}

const server = createServer((req, res) => {
  route(req, res).catch((err) => {
    log('a request failed', err.message);
    if (!res.headersSent) json(res, 500, { error: err.message });
  });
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

/* ---------------------------------------------------------------------- start */

// THE STORE FIRST, WITH A FEW TRIES, because on `docker compose up` ClickHouse may still be
// starting — and the estate is read from it.
if (store) {
  for (let i = 0; i < 6 && !storeReachable; i += 1) {
    storeReachable = await store.ping();
    if (!storeReachable) await new Promise((r) => { setTimeout(r, 2000); });
  }
  log(storeReachable ? `store reachable at ${store.describe()}` : 'store did not answer');
} else {
  log('no store configured; history is the window held in memory');
}

await bringUpEstate();

mosquitto?.connect();
solace?.connect();
log(`demo: generator → ${MQTT_URL || 'no broker'} at ${DEMO_SPEED}× real time, from ${new Date(DEMO_START_MS).toISOString()}`);
log(`live: ${solace ? `devices on ${MESH.url} (styl/fm/>)` : SOLACE_OFF}`);
if (!writesPossible()) log('writes: closed — no sign-in, no write token, no open writes');
else if (OPEN_WRITES && !verifier) log('writes: OPEN to the page (SZS_OPEN_WRITES=1) — a laptop only');
else log(`writes: ${verifier ? 'signed-in readers' : 'the write token'}${WRITE_TOKEN ? ' and the write token' : ''}`);

// THE DEMONSTRATION'S REPORTS, on its own clock; the first one straight away.
setTimeout(() => { demoReport().catch((err) => log('demo: a report failed', err.message)); }, 1500);
setInterval(() => { demoReport().catch((err) => log('demo: a report failed', err.message)); },
  Math.max(250, Math.round(INTERVAL_MS / DEMO_SPEED)));

// LIVE'S WINDOWS, on real time: a device that sent nothing in one misses a report.
setInterval(() => {
  hubs.live.swept(hubs.live.platform.sweep(Date.now())).catch((err) => log('live: a window failed to close', err.message));
}, INTERVAL_MS);

if (store) {
  setInterval(async () => {
    const was = storeReachable;
    storeReachable = await store.ping();
    if (was !== storeReachable) {
      log(storeReachable
        ? `store came back at ${store.describe()}${estateStored ? '' : ' — restart the API to read the stored estate'}`
        : 'store stopped answering; history is the window held in memory until it returns');
    }
  }, STORE_CHECK_MS);
}
setInterval(() => { for (const h of Object.values(hubs)) h.heartbeat(); }, HEARTBEAT_MS);

server.listen(PORT, HOST, () => {
  log(`listening on ${HOST}:${PORT} · ${hubs.demo.platform.installed().length} schools · reports every ${Math.round(INTERVAL_MS / 60000)} min`);
});
