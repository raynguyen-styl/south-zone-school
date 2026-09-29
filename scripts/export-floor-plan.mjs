/**
 * export-floor-plan.mjs — writes the third school's floor plan file from its source programme.
 *
 *   npm run floor-plan            writes onboarding/radin-mas-primary.floorplan.json
 *   npm run floor-plan -- --check exits 1 if the committed file is not what it would write
 *
 * **THE FILE STATES ITS ROOMS; THE SOURCE PROGRAMMES THEM.** The source names a cutter per
 * block, which only means something to this codebase. The file is what a contractor would hand
 * over: every block, every level with its elevation, every room's kind and polygon. So this
 * runs the platform's own cutters over the programme, level by level, and writes what they cut
 * — which is why the school draws exactly as it did when its package was in the build.
 *
 * **BYTE FOR BYTE.** Same source, same file. `qa/package-validity.mjs` runs the check.
 *
 * @module scripts/export-floor-plan
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import SOURCE from '../onboarding/source/bukit-purmei.js';
import { campusForPlan } from '../src/data/roster.js';
import { digestOf } from '../src/platform/package/sha256.js';
import { FLOOR_PLAN_FORMAT } from '../src/platform/package/floorPlan.js';
import { floorRooms } from '../src/platform/plan/site.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Where the file is written. */
export const FLOOR_PLAN_PATH = join(ROOT, 'onboarding', 'radin-mas-primary.floorplan.json');

/** Millimetres: finer than any drawing, and short enough to read. */
const round = (x) => Math.round(x * 1000) / 1000;
const point = ([x, y]) => [round(x), round(y)];

/**
 * The file's plan part: the source's footprint, and every room the cutters produce.
 * @returns {object} the plan
 */
function planOf() {
  return {
    id: SOURCE.id,
    source: SOURCE.source,
    provenance: SOURCE.provenance,
    centre: SOURCE.centre,
    northDeg: SOURCE.northDeg,
    footprint: SOURCE.footprint,
    blocks: SOURCE.blocks.map((block) => ({
      letter: block.letter,
      label: block.label,
      outline: block.outline,
      floors: block.floors,
      floorHeightM: SOURCE.floorHeightM,
      storeys: Array.from({ length: block.floors }, (_, i) => ({
        level: i + 1,
        elevationM: round(i * SOURCE.floorHeightM),
        rooms: floorRooms(block, i + 1).map((room) => ({
          kind: room.kind,
          polygon: room.polygon.map(point),
          ...(room.hole ? { hole: room.hole.map(point) } : {}),
          anchor: point(room.anchor),
        })),
      })),
    })),
  };
}

/**
 * JSON with two-space indentation, but a list of numbers — a point, or a polygon of points —
 * kept on one line, so a level reads as a list of rooms rather than a column of digits.
 * @param {unknown} value the value
 * @param {string} indent the current indentation
 * @returns {string} the text
 */
function format(value, indent = '') {
  const flat = (v) => typeof v === 'number' || (Array.isArray(v) && v.every(flat));
  if (Array.isArray(value)) {
    if (value.every(flat)) return JSON.stringify(value);
    const inner = `${indent}  `;
    return `[\n${value.map((v) => inner + format(v, inner)).join(',\n')}\n${indent}]`;
  }
  if (value && typeof value === 'object') {
    const inner = `${indent}  `;
    const rows = Object.entries(value).map(([k, v]) => `${inner}${JSON.stringify(k)}: ${format(v, inner)}`);
    return `{\n${rows.join(',\n')}\n${indent}}`;
  }
  return JSON.stringify(value);
}

/**
 * The whole file, as text.
 * @returns {string} the file
 */
export function floorPlanText() {
  const plan = planOf();
  const schoolId = campusForPlan(plan.id);
  if (!schoolId) throw new Error(`the roster gives the plan "${plan.id}" to no school`);
  const levels = plan.blocks.reduce((n, b) => n + b.storeys.length, 0);
  const rooms = plan.blocks.reduce((n, b) => n + b.storeys.reduce((m, s) => m + s.rooms.length, 0), 0);
  const file = {
    format: FLOOR_PLAN_FORMAT,
    schoolId,
    manifest: {
      files: [{ name: 'plan', sha256: digestOf(plan) }],
      counts: {
        blocks: plan.blocks.length, levels, rooms, devices: 0,
      },
    },
    plan,
  };
  return `${format(file)}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const text = floorPlanText();
  if (process.argv.includes('--check')) {
    const committed = readFileSync(FLOOR_PLAN_PATH, 'utf8');
    if (committed !== text) {
      console.error(`${FLOOR_PLAN_PATH} is not what npm run floor-plan writes. Run it and commit the result.`);
      process.exit(1);
    }
    console.log('floor plan file is current');
  } else {
    writeFileSync(FLOOR_PLAN_PATH, text);
    console.log(`wrote ${FLOOR_PLAN_PATH} (${Buffer.byteLength(text)} bytes)`);
  }
}
