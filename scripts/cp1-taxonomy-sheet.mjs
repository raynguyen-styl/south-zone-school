/**
 * cp1-taxonomy-sheet.mjs — the Checkpoint 1 hand-out, generated from the code.
 *
 * GENERATED, NOT TRANSCRIBED. A page typed out by hand drifts from the module the first
 * time anyone edits either one, and the drift is invisible until someone in the meeting
 * reads a figure the build does not have. Run `npm run docs:cp1` before CP1 and the page
 * is the code by construction.
 *
 * Writes docs/cp1-taxonomy.md.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  DOMAINS,
  ROLLUP_WILDCARD,
  SENSOR_TYPES,
  TOPIC_ROOT,
  domainById,
  sensorTypesInDomain,
} from '../src/data/taxonomy.js';
import { metricsFor, thresholdsFor } from '../src/data/thresholds.js';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** A reporting interval as a short label. */
function interval(ms) {
  if (ms >= 3_600_000) return `${Math.round(ms / 3_600_000)} h`;
  return `${Math.round(ms / 60_000)} min`;
}

const out = [];
const w = (s = '') => out.push(s);

w('# Checkpoint 1 — Sensor taxonomy, topic contract and twin model');
w();
w('**South Zone Schools · WI-037 / ENG-020**  ');
w('Generated from `src/data/taxonomy.js` and `src/data/thresholds.js`.');
w('Do not edit by hand — run `npm run docs:cp1`.');
w();
w('---');
w();

/* ---------------------------------------------------------------- the rule */

w('## The rule the whole platform rests on');
w();
w('> **Build one platform, not one dashboard per school.**  ');
w('> The taxonomy is the product; a school is configuration.');
w();
w('Everything below is built once and instantiated per campus. Only the floor plan and');
w('the device registry change between schools. That is Definition of Done criterion 2,');
w('and it is a property of the naming rather than of anything downstream.');
w();

/* ------------------------------------------------------------------ domains */

w(`## The ${DOMAINS.length} operational domains`);
w();
w('Grouped by the **decision each enables**, not by wiring, protocol or vendor. The');
w('campus twin colours one floor plan by domain — one plan, eight lenses — and a lens');
w('built from wiring groups would mean nothing to an estates manager.');
w();
w('| # | Domain | The question it answers | Sensor types |');
w('| :-: | --- | --- | :-: |');
DOMAINS.forEach((d, i) => {
  w(`| ${i + 1} | **${d.label}** | ${d.question} | ${sensorTypesInDomain(d.id).length} |`);
});
w();

/* ------------------------------------------------------------- sensor types */

w(`## The ${SENSOR_TYPES.length} pilot sensor types`);
w();
w('`Interval` is the **real** reporting interval of the proposed hardware. The demo');
w('clock runs faster than real time and says so on screen; offering an interval the');
w('delivered system cannot achieve would set an expectation we then miss.');
w();
w('`Stale after` is counted in **missed reports, never elapsed time** — anything that');
w('moves the clock makes an elapsed-time rule unreliable, and the demo clock moves.');
w();
w('| # | Sensor type | Domain | Measures | Unit | Interval | Stale after |');
w('| :-: | --- | --- | --- | :-: | :-: | :-: |');
SENSOR_TYPES.forEach((t, i) => {
  const d = domainById(t.domain);
  const unit = t.unit || '—';
  w(
    `| ${i + 1} | **${t.label}** | ${d.label} | ${t.measures} | ${unit} `
    + `| ${interval(t.expectedIntervalMs)} | ${t.staleAfterMissed} missed |`,
  );
});
w();
w('### The decision each one enables');
w();
SENSOR_TYPES.forEach((t) => {
  w(`- **${t.label}** — ${t.decision}`);
});
w();
const counter = SENSOR_TYPES.find((t) => t.id === 'people-count');
w(`> **Privacy.** ${counter.privacyNote} These are schools; this is a constraint, not a`);
w('> tradeoff. `qa/no-camera-types.mjs` fails the build if an imaging type ever appears.');
w();

/* ------------------------------------------------------------------- topics */

w('## The topic contract');
w();
w('```');
w(`${TOPIC_ROOT}/{schoolId}/{buildingId}/{roomId}/sensor/{type}`);
w('```');
w();
w('**A topic names its school and building before it names its sensor type.**');
w();
w('That ordering is the commercial argument. It lets the portfolio consume the whole');
w(`cluster through one subscription — \`${ROLLUP_WILDCARD}\` — instead of one integration`);
w('per campus, so onboarding the 49th school changes no subscription, no rule and no');
w('code. A type-first hierarchy cannot do this, and it is the shape every estate that');
w('ended up with one dashboard per site adopted first.');
w();
w('### The six patterns');
w();
w('| Pattern | Topic |');
w('| --- | --- |');
w(`| Room telemetry | \`${TOPIC_ROOT}/{schoolId}/{buildingId}/{roomId}/sensor/{type}\` |`);
w(`| Room occupancy | \`${TOPIC_ROOT}/{schoolId}/{buildingId}/{roomId}/occupancy\` |`);
w(`| Consumable dispenser | \`${TOPIC_ROOT}/{schoolId}/consumable/{deviceId}\` |`);
w(`| Asset health | \`${TOPIC_ROOT}/{schoolId}/asset/{assetId}/telemetry\` |`);
w(`| Alarms (rule engine) | \`${TOPIC_ROOT}/{schoolId}/alarm\` |`);
w(`| Work orders (dispatch) | \`${TOPIC_ROOT}/{schoolId}/workorder\` |`);
w();
w('The literal `sensor/` segment is not decoration: it is what stops room telemetry');
w('colliding with room occupancy under the rollup wildcard.');
w();
w('Alarms and work orders are **separate topics** because they are separate things.');
w('An alarm is a threshold crossing for the rule engine; a work order is an assignable');
w('human task with a trade, a parts list and a due time. DoD 4 says they are never');
w('conflated — two subscribers with two different jobs is what that means at the');
w('transport layer.');
w();

/* --------------------------------------------------------------- twin model */

w('## The digital twin model');
w();
w('Three thing types, one data model, three zoom levels (Build Brief §5.1):');
w();
w('```');
w('  school:facility:{schoolId}   →  portfolio view is a query over these');
w('  school:room:{roomId}         →  campus twin is a query over these');
w('  school:device:{sensorId}     →  room drill-down is a query over these');
w('```');
w();
w('Ditto-shaped: `attributes` holds durable structure and identity, `features` holds');
w('what telemetry changes. A later migration onto Atlantic\'s twin layer is then a');
w('transport change rather than a remodel.');
w();
w('Roll-up is defined once: a room is the worst of its devices, a facility the worst of');
w('its rooms. **Staleness is carried separately from status**, so a campus cannot render');
w('all-clear while one of its sensors is silent.');
w();

/* --------------------------------------------------------------- thresholds */

w('## Thresholds, and where every figure comes from');
w();
w('Every threshold carries a **basis**. A figure nobody can source is a figure that gets');
w('challenged, and one challenged figure puts every other number on the screen in doubt.');
w();
w('| Metric | Warn | Alarm | Clear | Authority | Basis |');
w('| --- | :-: | :-: | :-: | :-: | --- |');
for (const t of SENSOR_TYPES) {
  if (t.kind === 'discrete' || t.id === 'light-presence') continue;
  for (const metric of metricsFor(t.id)) {
    let th;
    try {
      th = thresholdsFor(t.id, { metric, ratedW: 1200, capacity: 40 });
    } catch {
      continue; // device-dependent and not meaningfully tabulated
    }
    if (th.authority === 'operational' && /derived from this/.test(th.basis)) continue;
    w(
      `| \`${t.id}:${metric}\` | ${th.warn} | ${th.alarm} | ${th.clear} `
      + `| ${th.authority} | ${th.basis} |`,
    );
  }
}
w();
w('### The lighting rule is not a threshold');
w();
w('A burnt lamp is **three signals agreeing**: the schedule says the circuit should be');
w('on, the circuit draws nothing, and the lux sensor reads dark. Any one alone has an');
w('innocent explanation — someone flipped a switch, the sensor is dirty, it is daytime —');
w('and alerting on one would train the caretaker to ignore the system.');
w();
w('| Schedule | Light | Draw | Classification | What the technician packs |');
w('| --- | --- | --- | --- | --- |');
w('| OFF | dark | — | `NORMAL` | nothing — darkness at night is correct |');
w('| ON | lit | normal | `NORMAL` | nothing |');
w('| ON | dark | none | `LAMP_FAULT` | a replacement tube |');
w('| ON | dark | normal | `LUMINAIRE_FAULT` | a driver — and look at the sensor |');
w();

/* ---------------------------------------------------------------- decisions */

w('## Decisions ratified, 16-Sep-2026');
w();
w('1. **Topic root is `styl/fm/`**, exactly as Build Brief §4.3 specifies. No');
w('   estate-reserved prefix substituted.');
w('2. **`schoolId` follows the identifier grammar defined here**, not a ThingsBoard');
w('   tenancy grammar. Should tenancy later impose one, it is translated at that');
w('   boundary — a topic and a history series are keyed on `schoolId`, so renaming it');
w('   afterwards is a migration rather than an edit.');
w('3. **Ammonia thresholds are Singapore statute**: WSH (General Provisions)');
w('   Regulations, First Schedule — PEL(TWA) 25 ppm, PEL(STEL) 35 ppm. The demo');
w('   scenario\'s 38.4 ppm exceeds the short-term limit, so the copy states a legal');
w('   exceedance rather than a comfort judgement.');
w();
w('## Still open');
w();
w('- **Does the pilot registry instantiate all 12 sensor types, or the 6 that carry the');
w('  demo scenarios?** The taxonomy defines 12 regardless — that is the product. The');
w('  question is only how many the pilot campus populates, which affects the credibility');
w('  of its stated device count.');
w();
w('## For Trương — Atlantic reuse');
w();
w('| Atlantic component | Role here | Needed for the pitch? |');
w('| --- | --- | :-: |');
w('| Solace Event Mesh | Transport for the six patterns above | architecture only |');
w('| ThingsBoard CE | Device registry, rule engine, alarms | architecture only |');
w('| Command Central | Digital twin rendering | **library unavailable — 2D SVG instead** |');
w('| ClickHouse + History | Time-series and savings analytics | architecture only |');
w();
w('The demo is self-contained and runs in simulation with no broker, database or login.');
w('That is deliberate: a demo that depends on a reachable platform is a demo that can');
w('fail in front of the buyer.');
w();

const dir = join(ROOT, 'docs');
mkdirSync(dir, { recursive: true });
const path = join(dir, 'cp1-taxonomy.md');
writeFileSync(path, `${out.join('\n')}\n`, 'utf8');

console.log(
  `docs/cp1-taxonomy.md written — ${DOMAINS.length} domains, `
  + `${SENSOR_TYPES.length} sensor types, 6 topic patterns.`,
);
