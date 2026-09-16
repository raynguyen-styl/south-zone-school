/**
 * topic-contract.mjs — the ordering rule, enforced rather than documented. Task 6.1.
 *
 * Wired into `npm run verify`, not only `npm run qa`. The rule that a topic names its
 * school and building before its sensor type IS the commercial argument: it is what
 * makes the portfolio one wildcard subscription instead of one integration per campus,
 * and therefore what makes the 49th school cost configuration rather than code.
 *
 * A rule nobody can violate accidentally is worth more than a rule written down. The
 * first time someone adds a sensor type in a hurry on the Sunday before a Monday pitch,
 * a documented rule loses and this one does not.
 */

import process from 'node:process';

import {
  ROLLUP_WILDCARD,
  SENSOR_TYPES,
  alarmTopicFor,
  assetTopicFor,
  consumableTopicFor,
  occupancyTopicFor,
  parseTopic,
  topicFor,
  workOrderTopicFor,
} from '../src/data/taxonomy.js';

/** Campuses, buildings and rooms spanning the shapes the roster will actually produce. */
const SCHOOLS = ['sz-ges', 'sz-amks', 'sz-rmps', 'sz-ges-pri', 'sz-ri'];
const BUILDINGS = ['blk-a', 'blk-b', 'stair-3', 'library-annex'];
const ROOMS = ['rm-204', 'wr-a202', 'cor-b2', 'lab-sci-03'];

const failures = [];

/** Does a topic match an MQTT-style wildcard subscription? */
function matches(wildcard, topic) {
  const w = wildcard.split('/');
  const t = topic.split('/');
  for (let i = 0; i < w.length; i += 1) {
    if (w[i] === '#') return true;
    if (i >= t.length) return false;
    if (w[i] !== '+' && w[i] !== t[i]) return false;
  }
  return w.length === t.length;
}

function fail(topic, why) {
  failures.push(`  ${topic}\n      ${why}`);
}

/** Every topic this system can generate. */
function* everyTopic() {
  for (const schoolId of SCHOOLS) {
    yield { topic: alarmTopicFor({ schoolId }), pattern: 'alarm', schoolId };
    yield { topic: workOrderTopicFor({ schoolId }), pattern: 'workorder', schoolId };
    yield {
      topic: consumableTopicFor({ schoolId, deviceId: 'disp-a202-soap' }),
      pattern: 'consumable',
      schoolId,
    };
    yield {
      topic: assetTopicFor({ schoolId, assetId: 'pump-roof-01' }),
      pattern: 'asset',
      schoolId,
    };
    for (const buildingId of BUILDINGS) {
      for (const roomId of ROOMS) {
        yield {
          topic: occupancyTopicFor({ schoolId, buildingId, roomId }),
          pattern: 'occupancy',
          schoolId,
        };
        for (const type of SENSOR_TYPES) {
          yield {
            topic: topicFor({ schoolId, buildingId, roomId, type: type.id }),
            pattern: 'telemetry',
            schoolId,
            buildingId,
            typeId: type.id,
          };
        }
      }
    }
  }
}

let checked = 0;
let telemetry = 0;

for (const entry of everyTopic()) {
  checked += 1;
  const { topic, pattern, schoolId, buildingId, typeId } = entry;

  // 1. It parses, and as exactly the pattern that built it.
  const parsed = parseTopic(topic);
  if (!parsed) {
    fail(topic, 'does not parse as any declared pattern');
    continue;
  }
  if (parsed.pattern !== pattern) {
    fail(topic, `built as "${pattern}" but parses as "${parsed.pattern}"`);
  }

  // 2. The rollup wildcard reaches it. This is DoD 2 at the transport layer.
  if (!matches(ROLLUP_WILDCARD, topic)) {
    fail(topic, `not reached by the rollup subscription ${ROLLUP_WILDCARD}`);
  }

  // 3. The school is the first addressable segment, always.
  const segments = topic.split('/');
  if (segments[2] !== schoolId) {
    fail(topic, `school "${schoolId}" is not the first addressable segment`);
  }

  // 4. For telemetry: school AND building both precede the sensor type.
  if (pattern === 'telemetry') {
    telemetry += 1;
    const iSchool = segments.indexOf(schoolId);
    const iBuilding = segments.indexOf(buildingId);
    const iType = segments.indexOf(typeId);
    if (!(iSchool < iType)) fail(topic, 'sensor type precedes the school');
    if (!(iBuilding < iType)) fail(topic, 'sensor type precedes the building');
    if (segments[5] !== 'sensor') {
      fail(topic, 'missing the literal "sensor" segment that disambiguates room telemetry');
    }
  }
}

// 5. No two distinct patterns collide. Generated topics must be a set, and each must
//    resolve to exactly one pattern.
const byTopic = new Map();
for (const { topic, pattern } of everyTopic()) {
  const prior = byTopic.get(topic);
  if (prior && prior !== pattern) {
    fail(topic, `matches two patterns: "${prior}" and "${pattern}"`);
  }
  byTopic.set(topic, pattern);
}

// 6. A type-first hierarchy must not parse. This is the shape someone would produce by
//    "tidying" the topic into what reads more naturally.
for (const bad of [
  'styl/fm/washroom-air/sz-ges/blk-a/wr-a202',
  'styl/fm/sensor/washroom-air/sz-ges/blk-a/wr-a202',
]) {
  if (parseTopic(bad) !== null) fail(bad, 'a type-first topic must not parse');
}

if (failures.length > 0) {
  console.error('\ntopic contract FAILED\n');
  console.error(failures.join('\n\n'));
  console.error(`\n${failures.length} violation(s) across ${checked} generated topics.\n`);
  process.exit(1);
}

console.log(
  `topic contract OK — ${checked} generated topics (${telemetry} telemetry), `
  + `all reached by ${ROLLUP_WILDCARD}, all school-and-building before type.`,
);
