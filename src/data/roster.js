/**
 * roster.js — the 48 campuses under this FM contract, and nothing that is not a fact
 * about a campus.
 *
 * **EVERY ADDRESS, POSTAL CODE AND COORDINATE IN THIS FILE WAS RESOLVED AGAINST ONEMAP**
 * (Singapore Land Authority) by school name, not estimated and not carried over from the
 * working dataset. That matters more than it sounds. The dataset this replaces placed
 * campuses to three decimal places — roughly a hundred metres — and contained fifteen
 * West Zone schools presented as South Zone. An evaluator from MOE will recognise their
 * own estate on the first slide, and a pin in the wrong place or a school in the wrong
 * cluster is the kind of error that makes a room stop listening to everything after it.
 *
 * Clusters are MOE's real administrative groupings, `S1` through `S7`. They are NOT
 * geographic: South Zone reaches from Telok Blangah up to Ang Mo Kio and across to
 * Serangoon. The invented "South Cluster 1 (Clementi/Dover)" labels from the working
 * dataset are gone and nothing may reconstruct them.
 *
 * **NO PERSON IS NAMED IN THIS FILE.** A cluster is identified by its Superintendent
 * OFFICE — `Supt/S1`, the designation MOE's own published list uses — and not by the
 * individual holding it. A prototype that will be screen-shared in a bid meeting is not a
 * place to put a named civil servant's posting.
 *
 * **DoD 2 LIVES HERE.** Onboarding the next campus is an entry in this array. If adding
 * one ever requires a change anywhere else, that is a defect in the view, not a missing
 * feature here — `qa/no-campus-literals.mjs` is the mechanical half of that promise.
 *
 * @module data/roster
 */

import { assertIdentifier } from './taxonomy.js';

/**
 * @typedef {object} Campus
 * @property {string} id          the topic-safe identifier; stable, never displayed
 * @property {string} name        the school's own name, as MOE writes it
 * @property {string} level       Primary, Secondary or Junior College
 * @property {string} cluster     one of CLUSTERS
 * @property {string} street      block and road, as OneMap returns it
 * @property {string} postalCode  six digits; the first two are the postal district
 * @property {string} address     the full line a caretaker would read
 * @property {number} lat         WGS84, five decimal places — about a metre
 * @property {number} lng         WGS84
 */

/**
 * Builds one campus record.
 *
 * The identifier is checked against the topic grammar AT CONSTRUCTION, not at first
 * publish. A campus whose id cannot form a topic is a campus that silently never reports,
 * and the cheapest moment to find that out is now.
 *
 * @param {string} id the identifier
 * @param {string} name the display name
 * @param {string} level the level
 * @param {string} cluster the cluster id
 * @param {string} street the street address
 * @param {string} postalCode the postal code
 * @param {number} lat latitude
 * @param {number} lng longitude
 * @returns {Readonly<Campus>} the campus
 */
function campus(id, name, level, cluster, street, postalCode, lat, lng) {
  assertIdentifier(id, 'campus id');
  return Object.freeze({
    id,
    name,
    level,
    cluster,
    street,
    postalCode,
    address: `${street}, Singapore ${postalCode}`,
    lat,
    lng,
  });
}

/**
 * The seven South Zone clusters.
 *
 * Seven, all non-empty. A cluster with no campus in it is a hole an evaluator will find
 * immediately, because it is their own cluster that is missing — `qa/roster-validity.mjs`
 * fails on an empty one.
 *
 * @type {ReadonlyArray<Readonly<{id: string, office: string, label: string}>>}
 */
export const CLUSTERS = Object.freeze([
  Object.freeze({ id: 'S1', office: 'Supt/S1', label: 'Cluster S1' }),
  Object.freeze({ id: 'S2', office: 'Supt/S2', label: 'Cluster S2' }),
  Object.freeze({ id: 'S3', office: 'Supt/S3', label: 'Cluster S3' }),
  Object.freeze({ id: 'S4', office: 'Supt/S4', label: 'Cluster S4' }),
  Object.freeze({ id: 'S5', office: 'Supt/S5', label: 'Cluster S5' }),
  Object.freeze({ id: 'S6', office: 'Supt/S6', label: 'Cluster S6' }),
  Object.freeze({ id: 'S7', office: 'Supt/S7', label: 'Cluster S7' }),
]);

/**
 * Every campus under this FM contract.
 *
 * Ordered by cluster for readability only. NOTHING MAY DEPEND ON THIS ORDER — identifiers
 * are assigned by name, never by position, so that reordering this array or inserting a
 * campus in the middle cannot silently repoint a topic, a twin or a work order at a
 * different school.
 *
 * @type {ReadonlyArray<Readonly<Campus>>}
 */
export const CAMPUSES = Object.freeze([
  // --- S1 ---
  campus('ang-mo-kio-primary', 'Ang Mo Kio Primary School', 'Primary', 'S1', '20 Ang Mo Kio Avenue 3', '569920', 1.36932, 103.83963),
  campus('ang-mo-kio-secondary', 'Ang Mo Kio Secondary School', 'Secondary', 'S1', '6 Ang Mo Kio Street 22', '569362', 1.36734, 103.84215),
  campus('mayflower-secondary', 'Mayflower Secondary School', 'Secondary', 'S1', '2 Ang Mo Kio Street 21', '569384', 1.36827, 103.83536),
  campus('presbyterian-high', 'Presbyterian High School', 'Secondary', 'S1', '5209 Ang Mo Kio Avenue 6', '569845', 1.38201, 103.84315),
  campus('serangoon-garden-secondary', 'Serangoon Garden Secondary School', 'Secondary', 'S1', '21 Serangoon North Avenue 1', '555889', 1.36933, 103.86927),

  // --- S2 ---
  campus('alexandra-primary', 'Alexandra Primary School', 'Primary', 'S2', '2A Prince Charles Crescent', '159016', 1.29133, 103.82442),
  campus('blangah-rise-primary', 'Blangah Rise Primary School', 'Primary', 'S2', '91 Telok Blangah Heights', '109100', 1.27612, 103.80863),
  campus('fairfield-methodist-primary', 'Fairfield Methodist School (Primary)', 'Primary', 'S2', '100 Dover Road', '139648', 1.30054, 103.78544),
  campus('new-town-primary', 'New Town Primary School', 'Primary', 'S2', '300 Tanglin Halt Road', '148812', 1.29964, 103.80010),
  campus('queenstown-primary', 'Queenstown Primary School', 'Primary', 'S2', '310 Margaret Drive', '149303', 1.29559, 103.80755),
  campus('bukit-merah-secondary', 'Bukit Merah Secondary School', 'Secondary', 'S2', '10 Lengkok Bahru', '159050', 1.28569, 103.81344),
  campus('crescent-girls', 'Crescent Girls\' School', 'Secondary', 'S2', '357 Tanglin Road', '247961', 1.29332, 103.81754),
  campus('fairfield-methodist-secondary', 'Fairfield Methodist School (Secondary)', 'Secondary', 'S2', '102 Dover Road', '139649', 1.30163, 103.78410),
  campus('queenstown-secondary', 'Queenstown Secondary School', 'Secondary', 'S2', '1 Strathmore Road', '148800', 1.29352, 103.81319),
  campus('queensway-secondary', 'Queensway Secondary School', 'Secondary', 'S2', '2A Margaret Drive', '149295', 1.30022, 103.80221),
  campus('acs-independent', 'Anglo-Chinese School (Independent)', 'Secondary', 'S2', '121 Dover Road', '139650', 1.30370, 103.78036),

  // --- S3 ---
  campus('acs-primary', 'Anglo-Chinese School (Primary)', 'Primary', 'S3', '50 Barker Road', '309918', 1.31837, 103.83561),
  campus('acs-barker-road', 'Anglo-Chinese School (Barker Road)', 'Secondary', 'S3', '60 Barker Road', '309919', 1.31962, 103.83577),
  campus('national-jc', 'National Junior College', 'Junior College', 'S3', '37 Hillcrest Road', '288913', 1.33029, 103.80411),
  campus('beatty-secondary', 'Beatty Secondary School', 'Secondary', 'S3', '1 Toa Payoh North', '318990', 1.34179, 103.85228),

  // --- S4 ---
  campus('cantonment-primary', 'Cantonment Primary School', 'Primary', 'S4', '1 Cantonment Close', '088256', 1.27547, 103.83996),
  campus('chij-kellock', 'CHIJ (Kellock)', 'Primary', 'S4', '1 Bukit Teresa Road', '099757', 1.27502, 103.82816),
  campus('gan-eng-seng-primary', 'Gan Eng Seng Primary School', 'Primary', 'S4', '100 Redhill Close', '158901', 1.28560, 103.81555),
  campus('radin-mas-primary', 'Radin Mas Primary School', 'Primary', 'S4', '1 Bukit Purmei Avenue', '099840', 1.27496, 103.82419),
  campus('river-valley-primary', 'River Valley Primary School', 'Primary', 'S4', '2 River Valley Green', '237993', 1.29422, 103.83582),
  campus('st-margarets-primary', 'St. Margaret\'s School (Primary)', 'Primary', 'S4', '136 Sophia Road', '228197', 1.30390, 103.84596),
  campus('zhangde-primary', 'Zhangde Primary School', 'Primary', 'S4', '51 Jalan Membina', '169485', 1.28421, 103.82595),
  campus('chij-st-theresas-convent', 'CHIJ St. Theresa\'s Convent', 'Secondary', 'S4', '160 Lower Delta Road', '099138', 1.27535, 103.82244),
  campus('gan-eng-seng-school', 'Gan Eng Seng School', 'Secondary', 'S4', '1 Henderson Road', '159561', 1.28907, 103.82373),
  campus('school-of-the-arts', 'School of the Arts, Singapore', 'Secondary', 'S4', '1 Zubir Said Drive', '227968', 1.29936, 103.84869),

  // --- S5 ---
  campus('acs-junior', 'Anglo-Chinese School (Junior)', 'Primary', 'S5', '16 Winstedt Road', '227988', 1.30935, 103.84095),
  campus('farrer-park-primary', 'Farrer Park Primary School', 'Primary', 'S5', '2 Farrer Park Road', '217567', 1.31237, 103.85077),
  campus('scgs-primary', 'Singapore Chinese Girls\' School (Primary)', 'Primary', 'S5', '190 Dunearn Road', '309437', 1.32081, 103.82774),
  campus('scgs-secondary', 'Singapore Chinese Girls\' School', 'Secondary', 'S5', '190 Dunearn Road', '309437', 1.32063, 103.82816),
  campus('st-josephs-institution', 'St. Joseph\'s Institution', 'Secondary', 'S5', '38 Malcolm Road', '308274', 1.32365, 103.82850),
  campus('bendemeer-secondary', 'Bendemeer Secondary School', 'Secondary', 'S5', '1 Saint Wilfred Road', '327919', 1.32461, 103.86097),
  campus('catholic-jc', 'Catholic Junior College', 'Junior College', 'S5', '129 Whitley Road', '297822', 1.32456, 103.83503),
  campus('st-andrews-jc', 'St. Andrew\'s Junior College', 'Junior College', 'S5', '5 Sorby Adams Drive', '357691', 1.33307, 103.86358),

  // --- S6 ---
  campus('cedar-girls-secondary', 'Cedar Girls\' Secondary School', 'Secondary', 'S6', '1 Cedar Avenue', '349692', 1.33376, 103.87393),
  campus('bartley-secondary', 'Bartley Secondary School', 'Secondary', 'S6', '10 Jalan Bunga Rampai', '538403', 1.33995, 103.88281),
  campus('zhonghua-secondary', 'Zhonghua Secondary School', 'Secondary', 'S6', '13 Serangoon Avenue 3', '556123', 1.34841, 103.86943),
  campus('st-gabriels-secondary', 'St. Gabriel\'s Secondary School', 'Secondary', 'S6', '24 Serangoon Avenue 1', '556140', 1.34649, 103.87609),
  campus('nanyang-jc', 'Nanyang Junior College', 'Junior College', 'S6', '128 Serangoon Avenue 3', '556111', 1.35028, 103.86650),

  // --- S7 ---
  campus('raffles-girls-school', 'Raffles Girls\' School (Secondary)', 'Secondary', 'S7', '2 Braddell Rise', '318871', 1.34217, 103.84313),
  campus('raffles-institution', 'Raffles Institution', 'Secondary', 'S7', '1 Lane', '575954', 1.34619, 103.84588),
  campus('ai-tong-school', 'Ai Tong School', 'Primary', 'S7', '100 Bright Hill Drive', '579646', 1.36058, 103.83302),
  campus('whitley-secondary', 'Whitley Secondary School', 'Secondary', 'S7', '30 Bishan Street 24', '579747', 1.35505, 103.84255),
  campus('deyi-secondary', 'Deyi Secondary School', 'Secondary', 'S7', '1 Ang Mo Kio Street 42', '569277', 1.36600, 103.85255),
]);

/**
 * The pilot campus.
 *
 * Gan Eng Seng School. Chosen because it is genuinely South Zone, because it carries the
 * washroom scenario the Build Brief says to lead with, and because Gan Eng Seng PRIMARY
 * is in the same cluster with almost the same name — which makes the zero-code onboarding
 * demonstration land without anyone having to explain why those two schools go together.
 *
 * RECORDED AS DATA, NOT AS A CONSTANT IN A VIEW. Moving the pilot is an edit here.
 */
export const PILOT_CAMPUS_ID = 'gan-eng-seng-school';

/**
 * The zero-new-code onboarding target — DoD 2.
 *
 * Gan Eng Seng Primary: same cluster, same name, next door. The demonstration adds it
 * without a deployment, and the point of naming it HERE is that the onboarding flow reads
 * it from the roster rather than hardcoding the one school it was rehearsed with.
 */
export const ONBOARDING_CAMPUS_ID = 'gan-eng-seng-primary';

/**
 * Where each demonstration scenario happens.
 *
 * Scenario 1 is at Ang Mo Kio Secondary ON PURPOSE. It is the only cluster that would
 * otherwise be dark, and putting the opening fault there forces the presenter to say out
 * loud that South Zone runs from Telok Blangah up to Ang Mo Kio — which is the fact the
 * room most needs and least expects. It also makes the morning route a real journey
 * rather than three faults in one neighbourhood.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const SCENARIO_HOSTS = Object.freeze({
  /** Three burnt LED luminaires found before anyone walked the corridor. */
  'burnt-lighting': 'ang-mo-kio-secondary',
  /** Washroom water leak with ammonia above the short-term exposure limit. */
  'washroom-hazard': 'gan-eng-seng-school',
  /** A sensor that stopped reporting — DoD 3, and never rendered as a zero. */
  'silent-sensor': 'radin-mas-primary',
  /** A plant room door propped open — the eighth domain, in cluster S6. */
  'plant-room-door': 'bartley-secondary',
});

/**
 * What each scenario says on screen, and what that claim rests on.
 *
 * **THE COPY IS DATA BECAUSE THE COPY IS THE PITCH.** These three sentences are what the
 * room hears; leaving them as string literals inside whichever view renders them means
 * the wording that was agreed with the client is scattered across the codebase and
 * nobody can read the demonstration without running it.
 *
 * The ammonia line in particular was rewritten. It used to read "exceeded safety comfort
 * threshold", which sounds authoritative and means nothing — there is no such threshold
 * and a facilities manager cannot act on it. It now cites the actual instrument:
 * Singapore's Workplace Safety and Health (General Provisions) Regulations, First
 * Schedule, which sets ammonia at a 25 ppm long-term and 35 ppm short-term permissible
 * exposure level. 38.4 ppm is above the short-term limit, which is a fact the client can
 * check and a reason to send someone now.
 *
 * `headline` is what the alert band shows; `detail` is the drill-down; `basis` is the
 * citation that must survive any rewording.
 *
 * @type {ReadonlyArray<Readonly<object>>}
 */
export const SCENARIOS = Object.freeze([
  Object.freeze({
    id: 'burnt-lighting',
    campusId: SCENARIO_HOSTS['burnt-lighting'],
    domain: 'lighting-energy',
    severity: 'WARNING',
    headline: 'Three luminaires drawing no current on a lit schedule',
    detail: 'Circuit is energised and the fixtures report under 20% of expected lux while '
      + 'drawing under 10% of expected watts — lamp failure, not a driver fault. '
      + 'Three 28W LED tubes on the morning manifest.',
    basis: 'Lamp-versus-luminaire discrimination per src/data/thresholds.js',
  }),
  Object.freeze({
    id: 'washroom-hazard',
    campusId: SCENARIO_HOSTS['washroom-hazard'],
    domain: 'washroom-hygiene',
    severity: 'CRITICAL',
    headline: 'Ammonia at 38.4 ppm, above the 35 ppm short-term exposure limit',
    detail: 'Continuous water flow with no cubicle occupancy for 40 minutes indicates a '
      + 'leak; ammonia has risen past the short-term permissible exposure level. '
      + 'Isolate the supply and ventilate before the school opens.',
    basis: 'Singapore WSH (General Provisions) Regulations, First Schedule: ammonia '
      + 'PEL-TWA 25 ppm, PEL-STEL 35 ppm',
  }),
  Object.freeze({
    id: 'silent-sensor',
    campusId: SCENARIO_HOSTS['silent-sensor'],
    domain: 'asset-health',
    severity: 'CRITICAL',
    stale: true,
    headline: 'Sensor has missed its last three reports — reading unknown, not zero',
    detail: 'The device stopped transmitting. Nothing is being measured in this room, so '
      + 'the platform reports silence rather than a value. Battery replacement on the '
      + 'morning manifest.',
    basis: 'DoD 3 — staleness counted in missed reports, never in elapsed time',
  }),
  Object.freeze({
    id: 'plant-room-door',
    campusId: SCENARIO_HOSTS['plant-room-door'],
    domain: 'security-access',
    severity: 'CRITICAL',
    headline: 'Plant room door held open past the held-open period',
    detail: 'A magnetic contact on a room holding switchgear and water plant has reported '
      + 'held open across consecutive reports — a propped door rather than one in use. '
      + 'An adjustable door closer on the morning manifest.',
    // NO REGULATION CITED, ON PURPOSE. There is no published Singapore limit on how long
    // a plant room door may stand open, and a fabricated citation sitting beside the WSH
    // one above would devalue the citation that is real.
    basis: 'Operational rule — severity from the room kind, not from a published standard',
  }),
]);

/** Campuses in MOE's South Zone as a whole, for the coverage sentence. */
const SOUTH_ZONE_TOTAL = 83;

/**
 * What the portfolio header says about scope.
 *
 * **THE SENTENCE IS DATA, NOT A STRING IN A VIEW.** It is the one claim on the screen
 * that an evaluator can check against their own contract, so it is stated once, with its
 * basis attached, rather than retyped in whichever header happens to need it.
 *
 * Note the framing, which was a decision and not an accident: the FM contractor's awarded
 * scope is 40 to 50 campuses, so 48 IS the contract rather than a sample of a larger
 * estate. "48 of the 83" would understate the deployment and invite the wrong question.
 */
export const COVERAGE = Object.freeze({
  campusesShown: CAMPUSES.length,
  southZoneTotal: SOUTH_ZONE_TOTAL,
  clusters: CLUSTERS.length,
  sentence: `${CAMPUSES.length} campuses under this FM contract across South Zone`,
  basis: 'Awarded FM scope of 40–50 campuses; clusters per MOE School Clusters (SZ) 2026',
});

/** @type {Map<string, Readonly<Campus>>} */
const BY_ID = new Map(CAMPUSES.map((c) => [c.id, c]));

/**
 * One campus by identifier.
 *
 * Throws rather than returning undefined. A view that renders an undefined campus shows
 * a blank panel that looks like a loading state, and the presenter finds out in the room.
 *
 * @param {string} id the campus id
 * @returns {Readonly<Campus>} the campus
 */
export function campusById(id) {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`unknown campus "${id}"`);
  return found;
}

/**
 * Every campus in a cluster, in roster order.
 * @param {string} clusterId the cluster
 * @returns {Array<Readonly<Campus>>} the campuses
 */
export function campusesInCluster(clusterId) {
  return CAMPUSES.filter((c) => c.cluster === clusterId);
}

/**
 * The bounding box of every campus, for fitting the map.
 *
 * DERIVED, NEVER STATED. A hardcoded box goes wrong the moment a campus is added outside
 * it, and the symptom is a pin that is simply not on the map — which nobody notices until
 * someone asks where their school is.
 *
 * @returns {{minLat: number, maxLat: number, minLng: number, maxLng: number}} the bounds
 */
export function rosterBounds() {
  return CAMPUSES.reduce((b, c) => ({
    minLat: Math.min(b.minLat, c.lat),
    maxLat: Math.max(b.maxLat, c.lat),
    minLng: Math.min(b.minLng, c.lng),
    maxLng: Math.max(b.maxLng, c.lng),
  }), {
    minLat: Infinity, maxLat: -Infinity, minLng: Infinity, maxLng: -Infinity,
  });
}
