/**
 * floorPlan.test.js — the uploaded floor plan file: what is accepted, and every reason it is not.
 *
 * The prepared file is read from disk, so these are claims about the file the presenter will
 * upload, not about a fixture that resembles it.
 */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import process from 'node:process';
import test from 'node:test';

import { canonicalJson, digestOf, sha256Text } from '../src/platform/package/sha256.js';
import {
  FLOOR_PLAN_LIMITS, FLOOR_PLAN_MAX_BYTES, parseFloorPlanText,
} from '../src/platform/package/floorPlan.js';
import { checkStaged, stagedFloorPlan, stagedFloorPlanText } from '../qa/lib/stagedFloorPlan.mjs';

/** @returns {object} a deep copy of the prepared file, to be damaged */
const copy = () => structuredClone(stagedFloorPlan());

/**
 * Re-signs a file after an edit, as a careful author would, so the check reaches the geometry.
 * @param {object} file the file
 * @returns {object} the file
 */
function resign(file) {
  file.manifest.files[0].sha256 = digestOf(file.plan);
  const blocks = file.plan.blocks;
  file.manifest.counts = {
    blocks: blocks.length,
    levels: blocks.reduce((n, b) => n + b.storeys.length, 0),
    rooms: blocks.reduce((n, b) => n + b.storeys.reduce((m, s) => m + s.rooms.length, 0), 0),
    devices: 0,
  };
  return file;
}

/** @param {object} verdict the verdict @returns {string} every problem, as one line */
const said = (verdict) => verdict.problems.map((p) => `${p.where}: ${p.what}`).join(' | ');

test('sha256 agrees with node:crypto', () => {
  for (const text of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(119), 'năm — ₫'.repeat(500)]) {
    assert.equal(sha256Text(text), createHash('sha256').update(text, 'utf8').digest('hex'));
  }
  assert.equal(canonicalJson({ b: 1, a: [1, { d: 2, c: 3 }] }), '{"a":[1,{"c":3,"d":2}],"b":1}');
});

test('the prepared file validates for its school and states no device', () => {
  const verdict = checkStaged();
  assert.equal(verdict.ok, true, verdict.ok ? '' : said(verdict));
  assert.equal(verdict.summary.school, 'Radin Mas Primary School');
  assert.equal(verdict.summary.devices, 0);
  assert.equal(verdict.summary.rooms, stagedFloorPlan().manifest.counts.rooms);
});

test('a re-indented file still verifies', () => {
  const text = JSON.stringify(JSON.parse(stagedFloorPlanText()), null, 4);
  const parsed = parseFloorPlanText(text);
  assert.equal(checkStaged(parsed.file).ok, true);
});

test('a file that is not a floor plan is refused in words', () => {
  assert.match(parseFloorPlanText('not json').problems[0].what, /not JSON/);
  assert.match(parseFloorPlanText('').problems[0].what, /empty/);
  assert.match(parseFloorPlanText('x'.repeat(FLOOR_PLAN_MAX_BYTES + 1)).problems[0].what, /larger/);
  const file = copy();
  file.format = 'something-else/2';
  assert.match(said(checkStaged(file)), /this platform reads szs-floor-plan\/1/);
});

test('a file for another school is refused, and both are named', () => {
  const verdict = checkStaged(copy(), 'ang-mo-kio-primary');
  assert.equal(verdict.ok, false);
  assert.match(said(verdict), /Radin Mas Primary School.*Ang Mo Kio Primary School/);
});

test('an edited value without an updated manifest is refused', () => {
  const file = copy();
  file.plan.blocks[0].storeys[0].rooms[1].polygon[0][0] += 0.5;
  assert.match(said(checkStaged(file)), /does not match the digest/);
});

test('a declared count that disagrees with the rooms is refused with both figures', () => {
  const file = copy();
  file.manifest.counts.rooms += 1;
  const held = stagedFloorPlan().manifest.counts.rooms;
  assert.match(said(checkStaged(file)), new RegExp(`declares ${held + 1} rooms and the plan holds ${held}`));
});

test('a changed file changes the card', () => {
  const file = copy();
  file.plan.blocks[0].storeys[2].rooms.pop();
  const verdict = checkStaged(resign(file));
  assert.equal(verdict.ok, true, verdict.ok ? '' : said(verdict));
  assert.equal(verdict.summary.rooms, stagedFloorPlan().manifest.counts.rooms - 1);
});

test('a room outside its outline on an upper level is refused, naming block, level and room', () => {
  const file = copy();
  const block = file.plan.blocks[0];
  block.storeys[2].rooms[3].polygon[0] = [500, 500];
  const verdict = checkStaged(resign(file));
  assert.equal(verdict.ok, false);
  assert.match(
    said(verdict),
    new RegExp(`Block ${block.letter.toUpperCase()} level 3 \\S+ #\\d+ has a corner at 500, 500 outside`),
  );
});

test('overlapping rooms on a level are refused', () => {
  const file = copy();
  const rooms = file.plan.blocks[0].storeys[1].rooms;
  const first = rooms.findIndex((r) => r.kind !== 'corridor' && r.kind !== 'staircase');
  const second = rooms.findIndex((r, i) => i > first && r.kind !== 'corridor');
  rooms[second] = { ...rooms[second], polygon: rooms[first].polygon, anchor: rooms[first].anchor };
  assert.match(said(checkStaged(resign(file))), /overlaps/);
});

test('levels must be exactly one to the declared floor count', () => {
  const file = copy();
  file.plan.blocks[0].storeys.pop();
  assert.match(said(checkStaged(resign(file))), /must state each of 1 to/);
});

test('bounds and shapes are held: unknown kind, a bad polygon, too many rooms, a control character', () => {
  let file = copy();
  file.plan.blocks[0].storeys[0].rooms[1].kind = 'helipad';
  assert.match(said(checkStaged(resign(file))), /helipad/);

  file = copy();
  file.plan.blocks[0].storeys[0].rooms[1].polygon = [[0, 0], [1, 1]];
  assert.match(said(checkStaged(resign(file))), /not a polygon/);

  file = copy();
  const storey = file.plan.blocks[0].storeys[0];
  while (storey.rooms.length <= FLOOR_PLAN_LIMITS.roomsPerLevel) storey.rooms.push(storey.rooms[1]);
  assert.match(said(checkStaged(resign(file))), /between 1 and 60 rooms/);

  file = copy();
  file.plan.blocks[0].label = 'Block\u0007A';
  assert.match(said(checkStaged(resign(file))), /unprintable/);
});

test('nothing outside the whitelist reaches the package', () => {
  const file = copy();
  file.plan.blocks[0].cut = 'ring';
  file.plan.blocks[0].storeys[0].rooms[0].id = 'forged';
  file.plan.extra = { script: 'alert(1)' };
  const verdict = checkStaged(resign(file));
  assert.equal(verdict.ok, true, verdict.ok ? '' : said(verdict));
  assert.equal('cut' in verdict.pkg.blocks[0], false);
  assert.equal('id' in verdict.pkg.blocks[0].storeys[0].rooms[0], false);
  assert.equal('extra' in verdict.pkg, false);
});

test('the worst case the bounds allow is checked in reasonable time', () => {
  // Every block at the floor limit, every storey at the room limit: the geometry check's
  // worst case. A refusal is fine; a hang in front of the room is not.
  const file = copy();
  const L = FLOOR_PLAN_LIMITS;
  for (const block of file.plan.blocks) {
    const room = block.storeys[0].rooms[1];
    block.floors = L.floors;
    block.storeys = Array.from({ length: L.floors }, (_, i) => ({
      level: i + 1, elevationM: i * 3.6, rooms: Array.from({ length: L.roomsPerLevel }, () => room),
    }));
  }
  const t = process.hrtime.bigint();
  checkStaged(resign(file));
  const ms = Number(process.hrtime.bigint() - t) / 1e6;
  assert.ok(ms < 2_000, `the worst case took ${ms.toFixed(0)} ms`);
});
