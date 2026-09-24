/**
 * taxonomy.js — the canonical names. The product, in one file.
 *
 * Build Brief §2: *"Build ONE platform, NOT one dashboard per school. The taxonomy is
 * the product; a school is configuration."* This module is that sentence made
 * executable. Everything else in the repository consumes it and adds nothing: no other
 * module may define a domain, a sensor type, a topic segment or a unit.
 *
 * Three things live here, in dependency order:
 *
 *   DOMAINS        the eight operational decisions a school estate actually makes
 *   SENSOR_TYPES   the twelve pilot sensors, each classified by the decision it enables
 *   topicFor(...)  the six topic patterns, and the parser that round-trips them
 *
 * @module data/taxonomy
 */

/* ------------------------------------------------------------------ domains */

/**
 * The eight operational domains (Build Brief §4.1).
 *
 * GROUPED BY THE DECISION EACH ENABLES, NOT BY WIRING. This is easy to lose and
 * expensive to lose. A water-flow sensor at a riser and a leak sensor under a cistern
 * are the same physics and different decisions; a PIR in a corridor and a PIR in a
 * cubicle likewise. The dashboard colours its floor plan by domain — one plan, eight
 * lenses — and if the domains were wiring groups that lens would mean nothing to an
 * estates manager, who does not think in circuits.
 *
 * Each carries the question it answers. Four of them are the questions Build Brief §5.3
 * says no school can answer today; the other four are why the platform scales past the
 * pilot.
 *
 * @typedef {object} Domain
 * @property {string} id
 * @property {string} label
 * @property {string} question   the operational question this domain answers
 *
 * @type {ReadonlyArray<Domain>}
 */
export const DOMAINS = Object.freeze([
  Object.freeze({
    id: 'lighting-energy',
    label: 'Lighting & Energy',
    question: 'Where is energy being wasted, and which fitting has failed?',
  }),
  Object.freeze({
    id: 'washroom-hygiene',
    label: 'Washroom & Hygiene',
    question: 'Which toilet block needs attention right now?',
  }),
  Object.freeze({
    id: 'air-comfort',
    label: 'Air Quality & Comfort',
    question: 'Is this room fit to teach in, right now?',
  }),
  Object.freeze({
    id: 'occupancy-space',
    label: 'Occupancy & Space',
    question: 'Is this room being used the way the timetable says it is?',
  }),
  Object.freeze({
    id: 'water-plumbing',
    label: 'Water & Plumbing',
    question: 'Is water escaping anywhere on this campus?',
  }),
  Object.freeze({
    id: 'security-access',
    label: 'Security & Access',
    question: 'Is anything open after hours that should be closed?',
  }),
  Object.freeze({
    id: 'waste-housekeeping',
    label: 'Waste & Housekeeping',
    question: 'Which bins actually need collecting today?',
  }),
  Object.freeze({
    id: 'asset-health',
    label: 'Asset & Building Health',
    question: 'Which asset is about to fail, and where?',
  }),
]);

/** @type {ReadonlySet<string>} */
const DOMAIN_IDS = Object.freeze(new Set(DOMAINS.map((d) => d.id)));

/**
 * A domain by id.
 * @param {string} id the domain id
 * @returns {Domain} the domain
 * @throws {Error} if no such domain exists
 */
export function domainById(id) {
  const d = DOMAINS.find((x) => x.id === id);
  if (!d) throw new Error(`no domain "${id}"`);
  return d;
}

/* ------------------------------------------------------------ sensor types */

/**
 * The twelve pilot sensor types (Build Brief §4.2).
 *
 * `expectedIntervalMs` is MINUTES to HOURS, not seconds, and that is the truth rather
 * than a convenience. A battery-powered environmental sensor is quoted at a ten-minute
 * interval and a door contact at far longer; a LoRaWAN uplink through a shared network
 * server is not a five-second telemetry pipe. The demo clock runs faster than real time
 * and SAYS SO, which is defensible. Quietly offering an interval the delivered system
 * will never achieve is not.
 *
 * `staleAfterMissed` is COUNTED IN MISSED REPORTS, never in elapsed milliseconds.
 * Anything that moves the clock — and the demo clock deliberately does — makes an
 * elapsed-time rule unreliable, while "missed three consecutive reports" holds at any
 * interval and at any multiplier. DoD 3 depends on this being right.
 *
 * @typedef {object} SensorType
 * @property {string} id
 * @property {string} domain            one of DOMAINS
 * @property {string} label
 * @property {string} measures          the measured parameter, as specified
 * @property {string} unit              display unit; '' for discrete types
 * @property {number} dp                decimal places for display
 * @property {'continuous'|'discrete'|'cumulative'} kind
 * @property {ReadonlyArray<string>} [states]  for discrete types, the permitted states
 * @property {number} expectedIntervalMs
 * @property {number} staleAfterMissed  consecutive missed reports before STALE
 * @property {string} decision          the operational decision this enables
 * @property {string} [privacyNote]     stated on screen where it matters
 *
 * @type {ReadonlyArray<SensorType>}
 */
export const SENSOR_TYPES = Object.freeze([
  Object.freeze({
    id: 'light-presence',
    glyph: '◉',
    domain: 'lighting-energy',
    label: 'Occupancy-linked light sensor',
    measures: 'PIR/mmWave presence + ambient illuminance',
    unit: 'lx',
    dp: 1,
    kind: 'continuous',
    expectedIntervalMs: 300_000,
    staleAfterMissed: 4,
    decision:
      'Auto-off in unoccupied corridors, stores and toilets; detection of burnt lamps '
      + 'when the circuit is scheduled ON.',
  }),
  Object.freeze({
    id: 'circuit-energy',
    glyph: '⚡',
    domain: 'lighting-energy',
    label: 'Circuit-level energy sensor',
    measures: 'Non-invasive current clamp per DB way / AC unit',
    unit: 'W',
    dp: 0,
    kind: 'continuous',
    expectedIntervalMs: 60_000,
    staleAfterMissed: 4,
    decision: 'Identify and rank electrical wastage across circuits and campuses.',
  }),
  Object.freeze({
    id: 'people-count',
    glyph: '⁙',
    domain: 'occupancy-space',
    label: 'People-counting sensor',
    measures: 'Thermal or mmWave doorway count',
    unit: 'persons',
    dp: 0,
    kind: 'cumulative',
    expectedIntervalMs: 300_000,
    staleAfterMissed: 4,
    decision:
      'Compare real room utilisation against the timetable without compromising student '
      + 'privacy.',
    // Stated on screen, not merely observed here. An estates manager who has to ASK
    // whether we put cameras in a school is an estates manager who already had the
    // objection, and in a school the objection is the correct one to have.
    privacyNote: 'Doorway thermal/mmWave count. No camera, no image, no recording.',
  }),
  Object.freeze({
    id: 'cubicle-occupancy',
    glyph: '▥',
    domain: 'washroom-hygiene',
    label: 'Toilet cubicle occupancy sensor',
    measures: 'Door contact + PIR per cubicle',
    unit: '',
    dp: 0,
    kind: 'discrete',
    states: Object.freeze(['vacant', 'engaged', 'out-of-service']),
    expectedIntervalMs: 900_000,
    staleAfterMissed: 3,
    decision: 'Live engaged/vacant state; queue visibility during recess.',
  }),
  Object.freeze({
    id: 'consumable-level',
    glyph: '▤',
    domain: 'washroom-hygiene',
    label: 'Consumable level sensor',
    measures: 'Fill level on soap, paper and sanitiser dispensers',
    unit: '%',
    dp: 0,
    kind: 'continuous',
    expectedIntervalMs: 3_600_000,
    staleAfterMissed: 2,
    decision:
      'Dynamic refill dispatch based on actual depletion, eliminating fixed walk rounds.',
  }),
  Object.freeze({
    id: 'washroom-air',
    glyph: '≋',
    domain: 'washroom-hygiene',
    label: 'Washroom air-quality sensor',
    measures: 'VOC index and ammonia (NH₃) concentration',
    unit: 'ppm',
    dp: 1,
    kind: 'continuous',
    expectedIntervalMs: 600_000,
    staleAfterMissed: 3,
    decision:
      'Objective, demand-driven cleaning trigger before odour complaints occur.',
  }),
  Object.freeze({
    id: 'classroom-co2',
    glyph: '◍',
    domain: 'air-comfort',
    label: 'Classroom CO₂ sensor',
    measures: 'NDIR carbon dioxide concentration',
    unit: 'ppm',
    dp: 0,
    kind: 'continuous',
    expectedIntervalMs: 600_000,
    staleAfterMissed: 3,
    decision: 'Verification of room ventilation adequacy before lessons commence.',
  }),
  Object.freeze({
    id: 'temp-humidity',
    glyph: '◐',
    domain: 'air-comfort',
    label: 'Temperature & humidity sensor',
    measures: 'Ambient temperature and relative humidity',
    unit: '°C',
    dp: 1,
    kind: 'continuous',
    expectedIntervalMs: 600_000,
    staleAfterMissed: 3,
    decision: 'Comfort maintenance, mould risk prevention and AC fault detection.',
  }),
  Object.freeze({
    id: 'water-flow',
    glyph: '◇',
    domain: 'water-plumbing',
    label: 'Water leak / flow sensor',
    measures: 'Flow rate at pipe risers and rooftop tanks',
    unit: 'L/min',
    dp: 1,
    kind: 'continuous',
    // The fastest interval in the taxonomy, and the reason is DoD 1: a burst pipe at
    // 02:00 has to produce a work order before anyone could have found it on foot.
    expectedIntervalMs: 60_000,
    staleAfterMissed: 4,
    decision:
      'Immediate alarm on abnormal continuous flow or off-hours pipe bursts.',
  }),
  Object.freeze({
    id: 'door-contact',
    glyph: '▯',
    domain: 'security-access',
    label: 'Door / window contact sensor',
    measures: 'Magnetic contact on labs, stores and perimeter',
    unit: '',
    dp: 0,
    kind: 'discrete',
    states: Object.freeze(['closed', 'open', 'held-open']),
    // Event-driven with a slow heartbeat. The battery is quoted in the hundreds of
    // hours precisely because it does not report on a short interval.
    expectedIntervalMs: 3_600_000,
    staleAfterMissed: 2,
    decision:
      'Security monitoring after hours; held-open alarms on specialised labs.',
  }),
  Object.freeze({
    id: 'bin-level',
    glyph: '▣',
    domain: 'waste-housekeeping',
    label: 'Bin fill-level sensor',
    measures: 'Ultrasonic level on high-traffic waste bins',
    unit: '%',
    dp: 0,
    kind: 'continuous',
    expectedIntervalMs: 3_600_000,
    staleAfterMissed: 2,
    decision:
      'Waste collection routed by actual fill level rather than a rigid schedule.',
  }),
  Object.freeze({
    id: 'asset-vibration',
    glyph: '∿',
    domain: 'asset-health',
    label: 'Asset vibration & run-hour sensor',
    measures: 'Vibration velocity (RMS) and cumulative run-hours',
    unit: 'mm/s',
    dp: 2,
    kind: 'continuous',
    expectedIntervalMs: 900_000,
    staleAfterMissed: 3,
    decision:
      'Predictive maintenance on pumps and motors prior to catastrophic failure.',
  }),
]);

/**
 * Construction-time validation.
 *
 * Fails the MODULE, not the first lookup. A taxonomy with a type pointing at a
 * nonexistent domain, or a domain with no types, renders as a blank tile on a floor
 * plan — and a blank tile looks exactly like a healthy quiet one, which is the worst
 * possible failure for this product.
 */
{
  const seen = new Set();
  for (const t of SENSOR_TYPES) {
    if (seen.has(t.id)) throw new Error(`duplicate sensor type "${t.id}"`);
    seen.add(t.id);
    if (!DOMAIN_IDS.has(t.domain)) {
      throw new Error(`sensor type "${t.id}" names unknown domain "${t.domain}"`);
    }
    if (t.kind === 'discrete' && (!t.states || t.states.length === 0)) {
      throw new Error(`discrete sensor type "${t.id}" declares no states`);
    }
    if (!Number.isFinite(t.expectedIntervalMs) || t.expectedIntervalMs <= 0) {
      throw new Error(`sensor type "${t.id}" has no expected reporting interval`);
    }
    if (!Number.isInteger(t.staleAfterMissed) || t.staleAfterMissed < 1) {
      throw new Error(`sensor type "${t.id}" has no missed-report tolerance`);
    }
  }
  for (const d of DOMAINS) {
    if (!SENSOR_TYPES.some((t) => t.domain === d.id)) {
      throw new Error(`domain "${d.id}" has no sensor types`);
    }
  }
}

/** @type {ReadonlySet<string>} */
const TYPE_IDS = Object.freeze(new Set(SENSOR_TYPES.map((t) => t.id)));

/**
 * A sensor type by id.
 *
 * THROWS rather than returning undefined. A silently absent type is a blank tile that
 * looks like a healthy quiet one.
 *
 * @param {string} id the type id
 * @returns {SensorType} the type
 * @throws {Error} if no such type exists
 */
export function sensorTypeById(id) {
  const t = SENSOR_TYPES.find((x) => x.id === id);
  if (!t) throw new Error(`no sensor type "${id}"`);
  return t;
}

/**
 * Every sensor type in a domain.
 * @param {string} domainId the domain
 * @returns {ReadonlyArray<SensorType>} its types
 */
export function sensorTypesInDomain(domainId) {
  domainById(domainId);
  return Object.freeze(SENSOR_TYPES.filter((t) => t.domain === domainId));
}

/* ----------------------------------------------------------- topic contract */

/** The root of the facilities topic space on the event mesh (Build Brief §4.3). */
export const TOPIC_ROOT = 'styl/fm';

/**
 * The subscription that reaches every campus.
 *
 * THIS IS THE COMMERCIAL ARGUMENT IN ONE STRING. Because every topic names its school
 * and building before it names its type, the portfolio consumes the entire cluster
 * through this one wildcard — so onboarding the 49th school changes no subscription,
 * no rule and no code. That is Definition of Done criterion 2, and it is a property of
 * the topic ORDER rather than of anything clever downstream.
 */
export const ROLLUP_WILDCARD = `${TOPIC_ROOT}/+/#`;

/**
 * The shape of a room telemetry topic, with its segments named.
 *
 * **THE ONE PLACE THE CONTRACT IS SHOWN ON SCREEN.** An integrator checks the ordering rule
 * — school and building before the sensor type — against this pattern, behind a closed
 * disclosure on the platform-health panel. Every device's topic is this pattern with its
 * identifiers filled in, so the pattern once says what a hundred topics said.
 */
export const TELEMETRY_PATTERN = `${TOPIC_ROOT}/{schoolId}/{buildingId}/{roomId}/sensor/{type}`;

/**
 * Whether a topic is reached by the estate subscription.
 *
 * **THE COMMERCIAL ARGUMENT, MADE CHECKABLE.** `ROLLUP_WILDCARD` has been a documented
 * string since the taxonomy was written, and a documented string is something a reader has
 * to take on trust. This makes it something the product can be held to: the onboarding
 * screen runs every topic it generates for a new campus through here and reports how many
 * matched, so a break in the topic contract would be visible on stage rather than in a
 * comment.
 *
 * Implemented as MQTT wildcards are actually defined rather than as a `startsWith`:
 * `+` matches exactly one level, `#` matches the remainder and must be last. A prefix
 * check would happily accept `styl/fmx/...` and would reject nothing that matters.
 *
 * @param {string} topic the topic
 * @param {string} [filter] the subscription filter
 * @returns {boolean} true if a subscriber on the filter would receive it
 */
export function matchesRollup(topic, filter = ROLLUP_WILDCARD) {
  if (typeof topic !== 'string' || topic === '') return false;
  const t = topic.split('/');
  const f = filter.split('/');
  for (let i = 0; i < f.length; i += 1) {
    if (f[i] === '#') return i === f.length - 1 && t.length >= i;
    if (i >= t.length) return false;
    if (f[i] !== '+' && f[i] !== t[i]) return false;
  }
  return t.length === f.length;
}

/**
 * Segments that may never be used as an identifier.
 *
 * Without this the patterns below are ALMOST disjoint, which is not the same as
 * disjoint. A building genuinely called `asset`, or a room called `sensor`, would
 * produce a topic that parses as two different things depending on who is reading it.
 * Reserving the structural words makes "no generated topic matches two patterns" a
 * property we can prove rather than one we hope for.
 *
 * @type {ReadonlySet<string>}
 */
export const RESERVED_SEGMENTS = Object.freeze(new Set([
  'styl', 'fm', 'sensor', 'occupancy', 'consumable', 'asset', 'telemetry',
  'alarm', 'workorder',
  // THE PLATFORM'S OWN CHANNEL. A school could not be called `$sys` — the identifier
  // grammar forbids the dollar — but reserving it states the intent and keeps the
  // "no topic matches two patterns" proof complete.
  '$sys',
]));

/**
 * The identifier grammar: lowercase, digits, single hyphens between them.
 *
 * Deliberately narrow. An identifier containing the topic separator would silently add
 * a level to the hierarchy, and an identifier that differs only by case would produce
 * two history series for one room.
 */
const IDENTIFIER = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates an identifier, throwing with the field name on failure.
 *
 * @param {string} value the candidate
 * @param {string} field what it is, for the error message
 * @returns {string} the value, unchanged
 * @throws {Error} if it is not a legal identifier
 */
export function assertIdentifier(value, field) {
  if (typeof value !== 'string' || !IDENTIFIER.test(value)) {
    throw new Error(
      `${field} "${value}" is not a legal identifier `
      + '(lowercase alphanumerics separated by single hyphens)',
    );
  }
  if (RESERVED_SEGMENTS.has(value)) {
    throw new Error(
      `${field} "${value}" is a reserved topic segment and would make the topic `
      + 'ambiguous',
    );
  }
  return value;
}

/**
 * The canonical room-telemetry topic.
 *
 * `styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}`
 *
 * THE ORDER IS THE POINT. School and building precede the sensor type, so the cluster
 * rolls up by wildcard. A type-first hierarchy would force one integration per campus,
 * which is the thing every estate that ended up with one dashboard per site did first.
 *
 * The literal `sensor` segment is not decoration either: it is what keeps this pattern
 * from colliding with `.../{roomId}/occupancy` under the rollup wildcard.
 *
 * @param {object} parts the addressing parts
 * @param {string} parts.schoolId
 * @param {string} parts.buildingId
 * @param {string} parts.roomId
 * @param {string} parts.type   a sensor type id
 * @returns {string} the topic
 */
export function topicFor({ schoolId, buildingId, roomId, type }) {
  assertIdentifier(schoolId, 'schoolId');
  assertIdentifier(buildingId, 'buildingId');
  assertIdentifier(roomId, 'roomId');
  if (!TYPE_IDS.has(type)) throw new Error(`no sensor type "${type}"`);
  return `${TOPIC_ROOT}/${schoolId}/${buildingId}/${roomId}/sensor/${type}`;
}

/**
 * Room occupancy: `styl/fm/{schoolId}/{buildingId}/{roomId}/occupancy`
 * @param {object} parts the addressing parts
 * @param {string} parts.schoolId
 * @param {string} parts.buildingId
 * @param {string} parts.roomId
 * @returns {string} the topic
 */
export function occupancyTopicFor({ schoolId, buildingId, roomId }) {
  assertIdentifier(schoolId, 'schoolId');
  assertIdentifier(buildingId, 'buildingId');
  assertIdentifier(roomId, 'roomId');
  return `${TOPIC_ROOT}/${schoolId}/${buildingId}/${roomId}/occupancy`;
}

/**
 * Consumable dispenser: `styl/fm/{schoolId}/consumable/{deviceId}`
 * @param {object} parts the addressing parts
 * @param {string} parts.schoolId
 * @param {string} parts.deviceId
 * @returns {string} the topic
 */
export function consumableTopicFor({ schoolId, deviceId }) {
  assertIdentifier(schoolId, 'schoolId');
  assertIdentifier(deviceId, 'deviceId');
  return `${TOPIC_ROOT}/${schoolId}/consumable/${deviceId}`;
}

/**
 * Asset health: `styl/fm/{schoolId}/asset/{assetId}/telemetry`
 * @param {object} parts the addressing parts
 * @param {string} parts.schoolId
 * @param {string} parts.assetId
 * @returns {string} the topic
 */
export function assetTopicFor({ schoolId, assetId }) {
  assertIdentifier(schoolId, 'schoolId');
  assertIdentifier(assetId, 'assetId');
  return `${TOPIC_ROOT}/${schoolId}/asset/${assetId}/telemetry`;
}

/**
 * Alarms out of the rule engine: `styl/fm/{schoolId}/alarm`
 * @param {object} parts the addressing parts
 * @param {string} parts.schoolId
 * @returns {string} the topic
 */
export function alarmTopicFor({ schoolId }) {
  assertIdentifier(schoolId, 'schoolId');
  return `${TOPIC_ROOT}/${schoolId}/alarm`;
}

/**
 * Work orders out of dispatch: `styl/fm/{schoolId}/workorder`
 *
 * A SEPARATE TOPIC FROM `alarm`, and that separation is the contract rather than a
 * filing convenience. An alarm is a threshold crossing for the rule engine; a work
 * order is an assignable human task. DoD 4 says they are never conflated, and two
 * subscribers with two different jobs is what "never conflated" means at the transport.
 *
 * @param {object} parts the addressing parts
 * @param {string} parts.schoolId
 * @returns {string} the topic
 */
export function workOrderTopicFor({ schoolId }) {
  assertIdentifier(schoolId, 'schoolId');
  return `${TOPIC_ROOT}/${schoolId}/workorder`;
}

/**
 * @typedef {object} ParsedTopic
 * @property {'telemetry'|'occupancy'|'consumable'|'asset'|'alarm'|'workorder'} pattern
 * @property {Record<string, string>} parts
 */

/**
 * The platform's own channel, for what it says about itself.
 *
 * **NOT A SCHOOL, AND DELIBERATELY UNABLE TO LOOK LIKE ONE.** The stream opening, the
 * history depth and the host are facts about the platform rather than about a building, and
 * an earlier draft published them on `styl/fm/stream` — where `stream` sits in the segment
 * every other topic uses for a school identifier. A subscriber matching school-level traffic
 * would have picked it up as a forty-ninth school.
 *
 * The `$` prefix is outside the identifier grammar, so no school can ever collide with it,
 * and it is the convention every MQTT broker already uses for its own metrics. Traffic here
 * is still reached by the roll-up wildcard, which is intentional: a client subscribed to the
 * estate should learn that the estate's feed has stopped.
 *
 * @param {string} channel what the platform is talking about
 * @returns {string} the topic
 */
export function systemTopicFor(channel) {
  assertIdentifier(channel, 'system channel');
  return `${TOPIC_ROOT}/$sys/${channel}`;
}

/** The school identifier system traffic carries, so a consumer can filter it out by name. */
export const SYSTEM_SCHOOL_ID = '$sys';

/**
 * Parses a topic back into its pattern and parts.
 *
 * Returns null rather than throwing: a subscriber on a wildcard will legitimately see
 * traffic it does not recognise, and that is not an error on its part.
 *
 * @param {string} topic the topic
 * @returns {ParsedTopic|null} the parse, or null if it matches no pattern
 */
export function parseTopic(topic) {
  if (typeof topic !== 'string') return null;
  const s = topic.split('/');
  if (s.length < 4 || s[0] !== 'styl' || s[1] !== 'fm') return null;
  const schoolId = s[2];
  if (!IDENTIFIER.test(schoolId) || RESERVED_SEGMENTS.has(schoolId)) return null;

  // Seven segments: room telemetry. The only pattern with a `sensor` segment.
  if (s.length === 7 && s[5] === 'sensor' && TYPE_IDS.has(s[6])) {
    return okParts('telemetry', { schoolId, buildingId: s[3], roomId: s[4], type: s[6] });
  }
  // Six segments, ending `occupancy`: room occupancy.
  if (s.length === 6 && s[5] === 'occupancy') {
    return okParts('occupancy', { schoolId, buildingId: s[3], roomId: s[4] });
  }
  // Six segments, `asset` then `telemetry`: asset health.
  if (s.length === 6 && s[3] === 'asset' && s[5] === 'telemetry') {
    return okParts('asset', { schoolId, assetId: s[4] });
  }
  // Five segments beginning `consumable`: a dispenser.
  if (s.length === 5 && s[3] === 'consumable') {
    return okParts('consumable', { schoolId, deviceId: s[4] });
  }
  // Four segments: the two campus-level streams.
  if (s.length === 4 && s[3] === 'alarm') return okParts('alarm', { schoolId });
  if (s.length === 4 && s[3] === 'workorder') return okParts('workorder', { schoolId });

  return null;
}

/**
 * Builds a parse result, rejecting it if any identifier part is illegal.
 *
 * A topic containing an uppercase room or a reserved segment did not come from
 * `topicFor`, and accepting it here would let a malformed publisher create a second
 * history series for a room that already has one.
 *
 * @param {string} pattern the pattern name
 * @param {Record<string, string>} parts its parts
 * @returns {ParsedTopic|null} the parse, or null
 */
function okParts(pattern, parts) {
  for (const [k, v] of Object.entries(parts)) {
    if (k === 'type') continue;
    if (!IDENTIFIER.test(v) || RESERVED_SEGMENTS.has(v)) return null;
  }
  return { pattern, parts };
}
