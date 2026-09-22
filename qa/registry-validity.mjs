/**
 * registry-validity.mjs — the generated estate is valid everywhere, not just at the
 * three campuses anyone looks at. Task 6.1.
 *
 * A generated registry has a failure mode an authored one does not: it is correct at the
 * campus you tested and wrong at the eleventh, and nothing tells you which. So this
 * checks all 48, every room, every device.
 */

import process from 'node:process';
import { CAMPUSES } from '../src/data/roster.js';
import { placedTypes, registryFor } from '../src/data/registry.js';
import { PLAN_HEIGHT, PLAN_WIDTH, planFor } from '../src/data/floorplan.js';
import { inside, roomsOverlap } from '../src/data/sitePlans.js';
import {
  parseTopic, RESERVED_SEGMENTS, ROLLUP_WILDCARD, sensorTypeById, SENSOR_TYPES,
} from '../src/data/taxonomy.js';

const SEED = 7;

/** The plausible span for a phase-one deployment. See registry.js DEVICE_BUDGET. */
const MIN_DEVICES = 35;
const MAX_DEVICES = 85;

/**
 * How far one authored room's vertex may sit inside another before it is an overlap
 * rather than a shared wall, in plan units. About half a metre at the pilot's scale.
 */
const SHARED_WALL_UNITS = 1.8;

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

/** A wrong assumption fails at every campus at once, and a wall of identical lines
 * hides the one line that differs. The count printed is always the true one. */
const MAX_SHOWN = 12;

/**
 * Prints the failures and exits.
 * @param {string} heading what failed
 * @returns {void}
 */
function report(heading) {
  if (failures.length === 0) return;
  console.error(`\n${heading} — ${failures.length} failure(s)\n`);
  console.error(failures.slice(0, MAX_SHOWN).join('\n\n'));
  if (failures.length > MAX_SHOWN) {
    console.error(`\n  ...and ${failures.length - MAX_SHOWN} more of the same shape.`);
  }
  console.error('');
  process.exit(1);
}

let rooms = 0;
let devices = 0;
/** @type {Set<string>} */
const typesSeen = new Set();
/** @type {Set<string>} */
const topicsSeen = new Set();

for (const campus of CAMPUSES) {
  const registry = registryFor(campus.id, SEED);

  if (registry.devices.length < MIN_DEVICES || registry.devices.length > MAX_DEVICES) {
    fail(
      'device count outside the plausible range',
      `${campus.id} has ${registry.devices.length}, expected ${MIN_DEVICES}-${MAX_DEVICES}`,
    );
  }

  if (!registry.provenance || !/synthetic/i.test(registry.provenance)) {
    // The floor plan is the one surface a viewer would otherwise assume was surveyed, so
    // the label travels with the data rather than depending on a view remembering it.
    fail('missing provenance label', campus.id);
  }

  const roomIds = new Set(registry.rooms.map((r) => r.id));
  const blockIds = new Set(registry.blocks.map((b) => b.id));

  for (const room of registry.rooms) {
    rooms += 1;
    if (!blockIds.has(room.blockId)) {
      fail('room in a block that does not exist', `${campus.id} ${room.id} -> ${room.blockId}`);
    }
    if (room.campusId !== campus.id) {
      fail('room belongs to another campus', `${room.id} claims ${room.campusId}`);
    }
  }

  for (const device of registry.devices) {
    devices += 1;
    typesSeen.add(device.type);

    // --- taxonomy ---
    try {
      sensorTypeById(device.type);
    } catch {
      fail('device type is not in the taxonomy', `${campus.id} ${device.id} -> ${device.type}`);
      continue;
    }

    // --- containment ---
    if (device.campusId !== campus.id) {
      fail('device belongs to another campus', `${device.id} claims ${device.campusId}`);
    }
    if (!roomIds.has(device.roomId)) {
      fail('device in a room that does not exist', `${campus.id} ${device.id} -> ${device.roomId}`);
    }

    // --- topic contract ---
    const parsed = parseTopic(device.topic);
    if (!parsed) {
      fail('device topic does not match the contract', `${device.id} -> ${device.topic}`);
      continue;
    }
    if (parsed.parts.schoolId !== campus.id) {
      fail('topic names another school', `${device.topic} at ${campus.id}`);
    }
    if (!device.topic.startsWith('styl/fm/')) {
      fail(`topic not reached by ${ROLLUP_WILDCARD}`, device.topic);
    }
    // GLOBALLY UNIQUE. A device id is only unique within its school — this is the
    // property the simulation keys on, and a collision here would make one scenario fire
    // at several campuses at once.
    if (topicsSeen.has(device.topic)) fail('duplicate topic across the estate', device.topic);
    topicsSeen.add(device.topic);

    for (const segment of device.topic.split('/').slice(2)) {
      if (RESERVED_SEGMENTS.has(segment) && segment !== 'sensor') {
        fail('generated identifier uses a reserved segment', `${device.topic} -> ${segment}`);
      }
    }
  }
}

// --- no cameras ------------------------------------------------------------
for (const type of typesSeen) {
  const t = sensorTypeById(type);
  if (/camera|image|video|cctv/i.test(`${t.label} ${t.measures}`)) {
    // This is a school. Student privacy is not a tradeoff being offered.
    fail('an image-capturing device type is in the registry', type);
  }
}

// --- every declared type is actually deployed somewhere ---------------------
const declared = SENSOR_TYPES.map((t) => t.id);
const placed = placedTypes();
for (const id of declared) {
  if (!placed.includes(id)) {
    fail(
      'a declared sensor type is never placed in any room kind',
      `${id} — the taxonomy sheet claims it and the estate would never show it`,
    );
  }
  if (!typesSeen.has(id)) {
    fail('a declared sensor type appears at no campus', id);
  }
}

// --- report ----------------------------------------------------------------
// --- floor geometry --------------------------------------------------------
//
// EVERY ROOM HAS GEOMETRY AND NO GEOMETRY EXISTS WITHOUT A ROOM. A plan that quietly
// drops a room produces the worst moment this demo has: a condition in the alert band
// with nothing on the plan to click.
let placedRooms = 0;
let overlaps = 0;

for (const campus of CAMPUSES) {
  const registry = registryFor(campus.id, SEED);
  const plan = planFor(campus.id, SEED);

  if (!plan.provenance || !/synthetic/i.test(plan.provenance)) {
    fail('floor plan carries no synthetic-layout label', campus.id);
  }

  const known = new Set(registry.rooms.map((r) => r.id));
  const drawn = new Set();

  for (const floor of plan.floors) {
    for (const rect of floor.rooms) {
      placedRooms += 1;
      if (!known.has(rect.roomId)) {
        fail('the plan draws a room the registry does not have', `${campus.id} ${rect.roomId}`);
      }
      if (drawn.has(rect.roomId)) {
        fail('the plan draws a room twice', `${campus.id} ${rect.roomId}`);
      }
      drawn.add(rect.roomId);

      if (rect.width <= 0 || rect.height <= 0
        || rect.x < 0 || rect.y < 0
        || rect.x + rect.width > PLAN_WIDTH
        || rect.y + rect.height > PLAN_HEIGHT) {
        fail('a room is drawn outside the plan box', `${campus.id} ${rect.roomId}`);
      }
    }

    // Rooms that overlap read as a mistake rather than as a simplification, and the whole
    // value of the plan is that a technician recognises the building in it.
    //
    // A GENERATED ROOM IS A RECTANGLE; AN AUTHORED ROOM IS A POLYGON CUT FROM A FOOTPRINT,
    // and two sectors of a ring have boxes that overlap while the rooms do not. So a pair
    // is judged by its polygons when it has them, with a margin for the wall they share,
    // and by its boxes otherwise.
    for (let i = 0; i < floor.rooms.length; i += 1) {
      for (let j = i + 1; j < floor.rooms.length; j += 1) {
        const a = floor.rooms[i];
        const b = floor.rooms[j];
        const collide = a.points && b.points
          ? roomsOverlap(
            { polygon: a.points, hole: a.hole ?? undefined },
            { polygon: b.points, hole: b.hole ?? undefined },
            SHARED_WALL_UNITS,
          )
          : a.x < b.x + b.width && b.x < a.x + a.width
            && a.y < b.y + b.height && b.y < a.y + a.height;
        if (collide) {
          overlaps += 1;
          fail('two rooms overlap on a floor', `${campus.id} ${a.roomId} / ${b.roomId}`);
        }
      }
    }
    // And an authored room stays inside its own building, and out of its courtyard — the
    // one promise a real footprint lets the plan make that a generated one cannot.
    if (plan.site) {
      for (const rect of floor.rooms) {
        if (!rect.points) continue;
        const inBuilding = plan.site.outlines.some(
          (o) => rect.points.every((p) => inside(p, o)),
        );
        if (!inBuilding) fail('an authored room leaves its building outline', `${campus.id} ${rect.roomId}`);
        const anchorInCourtyard = plan.site.courtyards.some((c) => inside(rect.anchor, c));
        if (anchorInCourtyard) fail('an authored room is labelled inside a courtyard', `${campus.id} ${rect.roomId}`);
      }
    }
  }

  for (const room of registry.rooms) {
    if (!drawn.has(room.id)) {
      fail('a room in the registry has no geometry', `${campus.id} ${room.id}`);
    }
  }
}

report('registry validity failures');

console.log(
  `registry-validity OK — ${CAMPUSES.length} campuses, ${rooms} rooms, ${devices} devices, `
  + `${typesSeen.size} of ${declared.length} sensor types deployed, all topics unique and `
  + 'contract-conformant, no camera; '
  + `${placedRooms} rooms drawn with no gap and ${overlaps} overlaps.`,
);
