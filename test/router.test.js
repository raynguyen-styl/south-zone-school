/**
 * router.test.js — the address grammar, including the floor.
 *
 * A level without a block is not a place, a stale tab name still opens the application, and
 * a selection round-trips through the address without losing its floor.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALTITUDE, EMPTY, altitudeOf, parse, stringify, up,
} from '../src/app/router.js';
import { DEFAULT_TAB } from '../src/ui/tabs.js';

test('the default tab is the dashboard and a stale tab name falls back to it', () => {
  assert.equal(DEFAULT_TAB, 'dashboard');
  assert.equal(parse('?tab=twin').tab, 'dashboard');
  assert.equal(parse('').tab, 'dashboard');
});

test('a school, a block, a level and a room round-trip through the address', () => {
  const s = {
    ...EMPTY, school: 'x-school', block: 'block-a', level: '3', room: 'a3-05-washroom',
  };
  const q = stringify(s);
  assert.ok(q.includes('level=3'), q);
  const back = parse(q);
  assert.equal(back.school, 'x-school');
  assert.equal(back.block, 'block-a');
  assert.equal(back.level, '3');
  assert.equal(back.room, 'a3-05-washroom');
  assert.equal(altitudeOf(back), ALTITUDE.ROOM);
});

test('a level without a block, or a block without a school, is dropped', () => {
  assert.equal(parse('?school=x&level=2').level, null);
  assert.equal(parse('?block=block-a&level=2').block, null);
  assert.equal(parse('?block=block-a&level=2').level, null);
});

test('the block is an altitude of its own', () => {
  assert.equal(altitudeOf({ ...EMPTY, school: 'x' }), ALTITUDE.SCHOOL);
  assert.equal(altitudeOf({ ...EMPTY, school: 'x', block: 'block-a' }), ALTITUDE.BLOCK);
  assert.equal(altitudeOf({ ...EMPTY, school: 'x', block: 'block-a', level: '2' }), ALTITUDE.BLOCK);
  assert.equal(altitudeOf({ ...EMPTY, school: 'x', block: 'block-a', room: 'r' }), ALTITUDE.ROOM);
});

test('going up from a block clears its level', () => {
  const s = { ...EMPTY, school: 'x', block: 'block-a', level: '2' };
  const parent = up(s);
  assert.equal(parent.block, null);
  assert.equal(parent.level, null);
  assert.equal(parent.school, 'x');
});

test('an unsafe identifier from an address is dropped', () => {
  assert.equal(parse('?school=<script>').school, null);
  assert.equal(parse('?school=x&level=Two').level, null);
});
