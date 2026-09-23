/**
 * roster-validity.mjs — the roster still describes real schools in the right clusters.
 *
 * The working dataset this replaced looked completely fine. It had 48 plausible school
 * names, addresses that parsed, coordinates inside Singapore and cluster labels that read
 * like cluster labels. Fifteen of the schools were West Zone and every cluster label was
 * invented. NOTHING IN THE DATA ITSELF GAVE THAT AWAY — it took a line-by-line comparison
 * against MOE's published list to find.
 *
 * So this gate does the one thing that would have caught it: it holds an INDEPENDENT
 * statement of what the roster should contain and fails when the two disagree. The
 * manifest below came from that manual cross-match against *School Clusters (SZ) Year
 * 2026*; this file does not re-verify it against MOE, it prevents it from drifting.
 * Re-verification against the published list is a human job and belongs at CP1.
 */

import { readFileSync } from 'node:fs';
import process from 'node:process';
import {
  CAMPUSES, CLUSTERS, COVERAGE, ONBOARDING_CAMPUS_ID, PILOT_CAMPUS_ID, rosterBounds,
  SCENARIO_HOSTS,
} from '../src/data/roster.js';

/**
 * Expected membership, campus id to cluster.
 *
 * Deliberately a second copy. A roster edit that is not also made here fails, which is
 * the point: an accidental cluster change is invisible on screen and catastrophic in a
 * room full of superintendents.
 */
const EXPECTED = {
  'ang-mo-kio-primary': 'S1',
  'ang-mo-kio-secondary': 'S1',
  'mayflower-secondary': 'S1',
  'presbyterian-high': 'S1',
  'serangoon-garden-secondary': 'S1',
  'alexandra-primary': 'S2',
  'blangah-rise-primary': 'S2',
  'fairfield-methodist-primary': 'S2',
  'new-town-primary': 'S2',
  'queenstown-primary': 'S2',
  'bukit-merah-secondary': 'S2',
  'crescent-girls': 'S2',
  'fairfield-methodist-secondary': 'S2',
  'queenstown-secondary': 'S2',
  'queensway-secondary': 'S2',
  'acs-independent': 'S2',
  'acs-primary': 'S3',
  'acs-barker-road': 'S3',
  'national-jc': 'S3',
  'beatty-secondary': 'S3',
  'cantonment-primary': 'S4',
  'chij-kellock': 'S4',
  'gan-eng-seng-primary': 'S4',
  'radin-mas-primary': 'S4',
  'river-valley-primary': 'S4',
  'st-margarets-primary': 'S4',
  'zhangde-primary': 'S4',
  'chij-st-theresas-convent': 'S4',
  'gan-eng-seng-school': 'S4',
  'school-of-the-arts': 'S4',
  'acs-junior': 'S5',
  'farrer-park-primary': 'S5',
  'scgs-primary': 'S5',
  'scgs-secondary': 'S5',
  'st-josephs-institution': 'S5',
  'bendemeer-secondary': 'S5',
  'catholic-jc': 'S5',
  'st-andrews-jc': 'S5',
  'cedar-girls-secondary': 'S6',
  'bartley-secondary': 'S6',
  'zhonghua-secondary': 'S6',
  'st-gabriels-secondary': 'S6',
  'nanyang-jc': 'S6',
  'raffles-girls-school': 'S7',
  'raffles-institution': 'S7',
  'ai-tong-school': 'S7',
  'whitley-secondary': 'S7',
  'deyi-secondary': 'S7',
};

/**
 * Campuses that must NEVER come back.
 *
 * All fifteen are West Zone. Clementi Town Secondary is first because it was the working
 * dataset's PILOT — the school the whole demonstration was built around — and it is in
 * the wrong zone entirely.
 */
const BANNED = [
  'clementi-town-secondary', 'clementi-primary', 'henry-park-primary', 'pei-tong-primary',
  'stamford-primary', 'outram-secondary', 'new-town-secondary',
  'school-of-science-and-technology', 'nus-high', 'nan-hua-high', 'tanglin-secondary',
  'kent-ridge-secondary', 'anglo-chinese-jc', 'hwa-chong-institution', 'uwc-dover',
];

/** Singapore's land extent, generously. Anything outside is a transposed coordinate. */
const SG = Object.freeze({
  minLat: 1.15, maxLat: 1.48, minLng: 103.59, maxLng: 104.09,
});

import { CARETAKERS, CARETAKER_PROVENANCE } from '../src/data/caretakers.js';

/**
 * Patterns that must never appear in a campus record, or in a caretaker record.
 *
 * NRIC/FIN, an email address, and a local phone number. This roster is screen-shared in a
 * bid meeting; a personal identifier in it is a disclosure, not a typo.
 */

const PERSONAL = [
  ['NRIC or FIN', /\b[STFGM]\d{7}[A-Z]\b/],
  ['email address', /[\w.+-]+@[\w-]+\.[\w.]+/],
  ['telephone number', /\b(?:\+65[ -]?)?[689]\d{3}[ -]?\d{4}\b/],
];

const failures = [];

/**
 * Records a failure.
 * @param {string} rule which rule
 * @param {string} detail what was observed
 * @returns {void}
 */
function fail(rule, detail) {
  failures.push(`  ${rule}\n      ${detail}`);
}

// --- counts ----------------------------------------------------------------
if (CAMPUSES.length !== 48) fail('campus count', `expected 48, found ${CAMPUSES.length}`);
if (CLUSTERS.length !== 7) fail('cluster count', `expected 7, found ${CLUSTERS.length}`);
if (COVERAGE.campusesShown !== CAMPUSES.length) {
  fail('coverage sentence', `claims ${COVERAGE.campusesShown}, roster holds ${CAMPUSES.length}`);
}

// --- membership ------------------------------------------------------------
const seen = new Set();
for (const c of CAMPUSES) {
  if (seen.has(c.id)) fail('duplicate campus id', c.id);
  seen.add(c.id);

  if (!(c.id in EXPECTED)) {
    fail('campus not in the verified South Zone manifest', `${c.id} (${c.name})`);
  } else if (EXPECTED[c.id] !== c.cluster) {
    fail('wrong cluster', `${c.id} is ${c.cluster}, manifest says ${EXPECTED[c.id]}`);
  }

  if (BANNED.includes(c.id)) fail('West Zone campus has returned', `${c.id} (${c.name})`);

  // --- geometry ---
  if (c.lat < SG.minLat || c.lat > SG.maxLat || c.lng < SG.minLng || c.lng > SG.maxLng) {
    fail('coordinate outside Singapore', `${c.id} at ${c.lat},${c.lng}`);
  }
  if (!/^\d{6}$/.test(c.postalCode)) {
    fail('postal code', `${c.id} has "${c.postalCode}"`);
  }

  if (!CLUSTERS.some((x) => x.id === c.cluster)) {
    fail('unknown cluster', `${c.id} references ${c.cluster}`);
  }

  // --- disclosure ---
  const blob = JSON.stringify(c);
  for (const [what, re] of PERSONAL) {
    if (re.test(blob)) fail(`${what} in a campus record`, c.id);
  }
}

for (const id of Object.keys(EXPECTED)) {
  if (!seen.has(id)) fail('manifest campus missing from the roster', id);
}

// --- every cluster is lit --------------------------------------------------
for (const cluster of CLUSTERS) {
  const n = CAMPUSES.filter((c) => c.cluster === cluster.id).length;
  if (n === 0) {
    fail('empty cluster', `${cluster.id} has no campus — its superintendent will notice`);
  }
  // No person is named. The office designation is what MOE's own list publishes.
  for (const [what, re] of PERSONAL) {
    if (re.test(JSON.stringify(cluster))) fail(`${what} in a cluster record`, cluster.id);
  }
}

// --- the coordinates were resolved, not estimated --------------------------
//
// Checked against the SOURCE TEXT rather than the parsed numbers, because 1.36600 and
// 1.366 are the same value at runtime and completely different claims about provenance.
// Five decimal places is about a metre; three — which is what the working dataset had —
// is about a hundred, the difference between a campus and the road outside it.
const source = readFileSync(new URL('../src/data/roster.js', import.meta.url), 'utf8');
// Line-anchored: a school name may itself contain brackets — CHIJ (Kellock), Fairfield
// Methodist School (Primary) — so the match cannot be bounded by the closing paren.
const ENTRY = /^\s*campus\(.*'(\d{6})',\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)\),\s*$/gm;
let entries = 0;
for (const m of source.matchAll(ENTRY)) {
  entries += 1;
  for (const [i, label] of [[2, 'latitude'], [3, 'longitude']]) {
    const dp = m[i].split('.')[1].length;
    if (dp !== 5) {
      fail(
        'coordinate precision',
        `postal ${m[1]}: ${label} literal ${m[i]} has ${dp} decimal places, expected 5 — `
        + 'resolve it against OneMap rather than estimating it',
      );
    }
  }
}
if (entries !== CAMPUSES.length) {
  fail('roster parse', `matched ${entries} campus literals for ${CAMPUSES.length} campuses`);
}

// --- postal sector agrees with position ------------------------------------
// Campuses sharing a postal sector are in the same part of the island. If two of them are
// more than 6 km apart, one of the two coordinates is wrong — which is the failure mode
// a bounds check alone cannot see.
const SECTOR_SPREAD_KM = 6;
/** @type {Map<string, Array<object>>} */
const bySector = new Map();
for (const c of CAMPUSES) {
  const sector = c.postalCode.slice(0, 2);
  if (!bySector.has(sector)) bySector.set(sector, []);
  bySector.get(sector).push(c);
}

/**
 * Great-circle distance in kilometres.
 * @param {object} a first campus
 * @param {object} b second campus
 * @returns {number} kilometres
 */
function km(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

for (const [sector, group] of bySector) {
  for (let i = 0; i < group.length; i += 1) {
    for (let j = i + 1; j < group.length; j += 1) {
      const d = km(group[i], group[j]);
      if (d > SECTOR_SPREAD_KM) {
        fail(
          'postal sector disagrees with position',
          `sector ${sector}: ${group[i].id} and ${group[j].id} are ${d.toFixed(1)} km apart`,
        );
      }
    }
  }
}

// --- designations ----------------------------------------------------------
const ids = new Set(CAMPUSES.map((c) => c.id));
if (!ids.has(PILOT_CAMPUS_ID)) fail('pilot campus', `${PILOT_CAMPUS_ID} is not in the roster`);
if (!ids.has(ONBOARDING_CAMPUS_ID)) {
  fail('onboarding target', `${ONBOARDING_CAMPUS_ID} is not in the roster`);
}
if (PILOT_CAMPUS_ID === ONBOARDING_CAMPUS_ID) {
  // DoD 2 is "a second school with no new code". Onboarding the school already on screen
  // would prove nothing.
  fail('onboarding target', 'the onboarding target must not be the pilot');
}

const hosts = Object.entries(SCENARIO_HOSTS);
if (hosts.length !== 4) fail('scenario hosts', `expected 4, found ${hosts.length}`);
for (const [scenario, id] of hosts) {
  if (!ids.has(id)) fail('scenario host', `${scenario} points at unknown campus ${id}`);
}
// ONE SCENARIO PER CAMPUS. Two scripted faults at one school would make the portfolio's
// ranking look like a property of that school rather than of what is wrong at it, and the
// morning route would lose a stop it should have had.
const hostIds = hosts.map(([, id]) => id);
if (new Set(hostIds).size !== hostIds.length) {
  fail('scenario hosts', 'two scenarios share a campus — each needs its own');
}
// The opening scenario is at Ang Mo Kio on purpose: it is the fact the room least expects
// about South Zone, and it is the only thing lighting cluster S1.
if (SCENARIO_HOSTS['burnt-lighting'] !== 'ang-mo-kio-secondary') {
  fail(
    'scenario placement',
    'the lighting scenario must stay at Ang Mo Kio Secondary — it is what forces the '
    + 'sentence "South Zone runs from Telok Blangah up to Ang Mo Kio"',
  );
}

// --- the map actually spreads ----------------------------------------------
const b = rosterBounds();
if (b.maxLat < 1.37) {
  fail(
    'map spread',
    `northernmost campus is at ${b.maxLat.toFixed(3)} — the additions did not land, the `
    + 'estate should reach Ang Mo Kio',
  );
}
if (b.maxLng < 103.86) {
  fail('map spread', `easternmost campus is at ${b.maxLng.toFixed(3)} — Serangoon is missing`);
}

// --- the caretaker roster ---------------------------------------------------
//
// **THE SAME RULE, POINTED AT THE OTHER ROSTER.** The schools are real and public; the
// caretakers are invented and must stay that way. A record that looks like exported staff
// data raises the question of whose data it is, in front of the contractor who employs the
// real ones.
// `capacity` is how many open jobs this person is ROSTERED to carry. It is a property of
// the shift pattern rather than of the human being — it identifies nobody, it is not
// derived from anything they did, and it is the figure auto-assign proposes against, so
// the screen and the rule use one quantity rather than two.
const ALLOWED_CARETAKER_FIELDS = new Set([
  'id', 'name', 'trade', 'clusters', 'shift', 'days', 'capacity',
]);

for (const c of CARETAKERS) {
  for (const field of Object.keys(c)) {
    if (!ALLOWED_CARETAKER_FIELDS.has(field)) {
      fail(
        'a caretaker record grew a field',
        `"${field}" on ${c.id}. A dispatch decision needs a trade, a coverage list, a `
        + 'shift and a rostered capacity. Anything else is personal data this '
        + 'demonstration has no reason to hold.',
      );
    }
  }
  const text = JSON.stringify(c);
  for (const [what, pattern] of PERSONAL) {
    if (pattern.test(text)) fail(`caretaker carries a ${what}`, `${c.id}: ${text}`);
  }
}

if (!CARETAKER_PROVENANCE || !/illustrative|not employees/i.test(CARETAKER_PROVENANCE)) {
  fail(
    'the caretaker roster does not say its people are invented',
    'the screen that lists them has to say so, and the sentence lives with the data.',
  );
}

// --- report ----------------------------------------------------------------
if (failures.length > 0) {
  console.error('\nroster validity failures\n');
  console.error(failures.join('\n\n'));
  console.error('');
  process.exit(1);
}

const perCluster = CLUSTERS
  .map((c) => `${c.id}:${CAMPUSES.filter((x) => x.cluster === c.id).length}`)
  .join(' ');
console.log(
  `roster-validity OK — ${CAMPUSES.length} campuses, ${CLUSTERS.length} clusters all `
  + `non-empty (${perCluster}), spread ${b.minLat.toFixed(2)}–${b.maxLat.toFixed(2)}N `
  + `${b.minLng.toFixed(2)}–${b.maxLng.toFixed(2)}E, ${CARETAKERS.length} caretakers, `
  + 'no personal identifier in either roster.',
);
