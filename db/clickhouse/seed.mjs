/**
 * seed.mjs — a plausible past, so a trend card has something to draw on a laptop.
 *
 * **IT REFUSES A POPULATED STORE.** A seeder that appends on every `docker compose up` gives
 * you five copies of Tuesday, and the first symptom is an energy total that has quietly
 * quintupled. Refusing is not defensive coding: it is the difference between a store you can
 * reason about and one you have to remember the history of.
 *
 * **EVERY ROW IT WRITES IS MARKED AS SEEDED.** A demonstration store with history in it is
 * fine. A demonstration store that cannot tell you which rows were received and which were
 * written by this script is not, because the first question anybody asks of a chart is where
 * the numbers came from.
 *
 * **IT USES THE PLATFORM'S OWN GENERATOR, NOT A SECOND MODEL.** The readings it writes are
 * the readings the platform would have produced, at the same thresholds, from the same seed.
 * A hand-written fixture is a second opinion about the product, and it is always the more
 * flattering one.
 *
 * **IT IS BOUNDED.** Three days by default. A seeder with no ceiling is a way to fill a
 * developer's disk while they are at lunch.
 *
 * Run: `docker compose --profile local run --rm seed`, or `npm run seed` against a local
 * store.
 *
 * @module db/clickhouse/seed
 */

import process from 'node:process';

import { createPlatform } from '../../src/platform/platform.js';
import { installedPlans, packageFor } from '../../src/data/packages/index.js';
import { campusForPlan } from '../../src/data/roster.js';
import { createClickHouse } from '../../api/clickhouse.js';

const env = process.env;
const SEED = Number(env.SZS_SEED ?? 7);
const INTERVAL_MS = Number(env.SZS_INTERVAL_MS ?? 600_000);

/** How many days back to write. Bounded on purpose; see the module note. */
const DAYS = Math.min(14, Math.max(1, Number(env.SZS_SEED_DAYS ?? 3)));

/** How many rows go in one insert. Large enough to be fast, small enough to be watchable. */
const BATCH = 5_000;

const store = createClickHouse(env);
if (!store) {
  console.error(
    'No store is configured, so there is nothing to seed. Set SZS_CLICKHOUSE_URL, or run '
    + 'the local compose profile which sets it for you.',
  );
  process.exit(1);
}

if (!await store.ping()) {
  console.error(`The store at ${store.describe()} did not answer.`);
  process.exit(1);
}

// --- refuse a populated store -------------------------------------------------
const [existing] = await store.query('SELECT count() AS rows FROM readings');
if (existing && Number(existing.rows) > 0) {
  console.error(
    `The store already holds ${Number(existing.rows).toLocaleString('en-SG')} readings. `
    + 'Seeding again would append a second copy of the same days and quietly double every '
    + 'total on the analysis tab.\n\n'
    + 'To start over:\n'
    + '  docker compose exec clickhouse clickhouse-client --query "TRUNCATE TABLE szs.readings"\n',
  );
  process.exit(1);
}

// --- produce the past ----------------------------------------------------------
const ticks = Math.floor((DAYS * 86_400_000) / INTERVAL_MS);
const startMs = Date.now() - DAYS * 86_400_000;

const platform = createPlatform({ seed: SEED, intervalMs: INTERVAL_MS, startMs });
for (const planId of installedPlans()) {
  platform.install(campusForPlan(planId), packageFor(planId));
}

console.log(
  `Seeding ${DAYS} day(s) — ${ticks} reports at ${Math.round(INTERVAL_MS / 60_000)}-minute `
  + `intervals across ${platform.installed().length} schools, into ${store.describe()}.`,
);

let rows = [];
let written = 0;

/**
 * Flushes the pending rows.
 * @returns {Promise<void>} once written
 */
async function flush() {
  if (rows.length === 0) return;
  written += await store.insert('readings', rows);
  rows = [];
  process.stdout.write(`\r  ${written.toLocaleString('en-SG')} readings written`);
}

for (let i = 0; i < ticks; i += 1) {
  const at = startMs + i * INTERVAL_MS;
  const out = platform.tick(at);
  const stamp = new Date(at).toISOString().replace('T', ' ').replace('Z', '');

  for (const r of out.readings) {
    for (const [metric, value] of Object.entries(r.values)) {
      if (typeof value !== 'number') continue;
      rows.push({
        at: stamp,
        school_id: r.campusId,
        building_id: r.blockId,
        room_id: r.roomId,
        device_id: r.deviceId,
        sensor_type: r.type,
        metric,
        value,
        // GENERATED, AND THE ROW SAYS SO. Every aggregate built over this window reports
        // the simulated share, because a total that loses the distinction will eventually
        // be quoted as if it had been measured.
        quality: 'simulated',
        source: 'seed',
        seeded: 1,
        topic: r.topic,
      });
    }
  }
  if (rows.length >= BATCH) await flush();
}
await flush();

console.log(
  `\nDone. ${written.toLocaleString('en-SG')} readings over ${DAYS} day(s), every one of `
  + 'them marked seeded and simulated.',
);
