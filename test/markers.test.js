/**
 * markers.test.js — the rules a badge, a collision and a zoom follow, without a browser.
 *
 * The overlay itself needs a document; what is tested here is everything it decides: which
 * counts draw a badge and what they print, how colliding heads separate while their ground
 * points stay put, and the arithmetic that grows a rectangle to fill the stage and back.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  badgeFigure, badgesFor, countsInWords, separate,
} from '../src/ui/plan/markers.js';
import { grow, relativeRect, shrink } from '../src/ui/plan/motion.js';

test('a zero draws no badge, and badges come worst first', () => {
  assert.deepEqual(badgesFor({ critical: 0, stale: 0, warning: 0 }), []);
  assert.deepEqual(badgesFor(null), []);
  const order = badgesFor({ warning: 3, critical: 2, stale: 1 }).map((b) => b.key);
  assert.deepEqual(order, ['critical', 'stale', 'warning']);
});

test('a badge stops counting at 99', () => {
  assert.equal(badgeFigure(1), '1');
  assert.equal(badgeFigure(99), '99');
  assert.equal(badgeFigure(100), '99+');
  assert.equal(badgeFigure(128), '99+');
});

test('what is open is written out, and nothing open is an empty phrase', () => {
  assert.equal(countsInWords({ critical: 2, stale: 1, warning: 5 }), '2 critical, 1 not reporting, 5 warning');
  assert.equal(countsInWords({ critical: 0, stale: 0, warning: 0 }), '');
});

test('colliding heads separate and their ground points do not move', () => {
  const heads = [
    { gx: 100, gy: 100, px: 100, py: 100 },
    { gx: 118, gy: 108, px: 118, py: 108 },
    { gx: 101, gy: 132, px: 101, py: 132 },
  ];
  separate(heads, 72);
  for (let i = 0; i < heads.length; i += 1) {
    for (let j = i + 1; j < heads.length; j += 1) {
      const d = Math.hypot(heads[i].px - heads[j].px, heads[i].py - heads[j].py);
      assert.ok(d >= 71, `heads ${i} and ${j} still overlap: ${d.toFixed(1)} px apart`);
    }
  }
  assert.deepEqual(heads.map((h) => [h.gx, h.gy]), [[100, 100], [118, 108], [101, 132]]);
});

test('heads that do not collide stay on their ground points', () => {
  const heads = [{ gx: 0, gy: 0, px: 0, py: 0 }, { gx: 200, gy: 0, px: 200, py: 0 }];
  separate(heads, 72);
  assert.deepEqual(heads.map((h) => [h.px, h.py]), [[0, 0], [200, 0]]);
});

test('the same collision always resolves the same way', () => {
  const make = () => [{ gx: 50, gy: 50, px: 50, py: 50 }, { gx: 50, gy: 50, px: 50, py: 50 }];
  const a = make();
  const b = make();
  separate(a, 60);
  separate(b, 60);
  assert.deepEqual(a, b);
});

test('a small target grows to a quarter of the stage before it is zoomed into', () => {
  const stage = {
    left: 0, top: 0, width: 1000, height: 600,
  };
  const r = relativeRect({
    left: 480, top: 280, width: 40, height: 40,
  }, stage);
  assert.equal(r.w, 250);
  assert.equal(r.h, 150);
  assert.equal(r.x + r.w / 2, 500);
  assert.equal(r.y + r.h / 2, 300);
});

test('growing a rectangle and shrinking the stage into it are inverse moves', () => {
  const s = { w: 1000, h: 600 };
  const r = {
    x: 100, y: 100, w: 250, h: 150,
  };
  const g = grow(r, s).match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/).slice(1).map(Number);
  const k = shrink(r, s).match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/).slice(1).map(Number);
  // Grow scales by 4 and puts the rectangle's centre on the stage's centre.
  assert.equal(g[2], 4);
  assert.equal(g[0] + 4 * (r.x + r.w / 2), 500);
  // Shrink scales by a quarter and puts the stage's centre on the rectangle's centre.
  assert.equal(k[2], 0.25);
  assert.equal(k[0] + 0.25 * 500, r.x + r.w / 2);
});
