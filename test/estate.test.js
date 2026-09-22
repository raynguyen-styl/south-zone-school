/**
 * estate.test.js — the island is real, the crests are on disk, and the pins do not pile up.
 *
 * Three claims are worth a test here and the rest are worth none.
 *
 * **THE ISLAND IS THE ISLAND.** A boundary file that has been resampled or re-projected by
 * hand is one nobody would notice was wrong until a Singaporean looks at it, so the shape
 * is checked against things anybody can verify: the number of planning areas, the bounds
 * of the country, and the fact that every campus in the roster lands inside one of them.
 *
 * **EVERY CAMPUS HAS A CREST ON DISK.** The manifest is empty under `node --test` on
 * purpose — see `data/crests.js` — so this reads the directory instead, which is also the
 * check that matters: a campus whose crest file is missing gets a monogram and nothing
 * anywhere fails.
 *
 * **THE DISC STACK TERMINATES.** `liftDiscs` settles overlapping crests by lifting them,
 * and the first version of it could retrigger on its own rounding and spin forever, which
 * is a hung tab in front of the buyer rather than a crooked pin. The test that would have
 * caught it is the degenerate one: every campus at the same point.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  islandBounds, planningAreaAt, PLANNING_AREAS, ringContains, BOUNDARY_SOURCE,
} from '../src/data/singapore.js';
import { CREST_SOURCE, crestUrl, hasCrest, monogram } from '../src/data/crests.js';
import { CAMPUSES, PILOT_CAMPUS_ID, sitePlanIdFor } from '../src/data/roster.js';
import { liftDiscs, oblique, pinLabel, sideFaces, topFace } from '../src/ui/estateMap.js';

/** Singapore's own extent, to the nearest tenth of a degree. */
const SG = Object.freeze({
  minLat: 1.15, maxLat: 1.48, minLng: 103.6, maxLng: 104.1,
});

// --- the island -------------------------------------------------------------

test('the map carries all 55 planning areas and no more', () => {
  // URA's Master Plan 2019 divides Singapore into 55 planning areas. A file that has
  // gained or lost one has been edited by something other than URA.
  assert.equal(PLANNING_AREAS.length, 55);
  assert.equal(new Set(PLANNING_AREAS.map((a) => a.code)).size, 55, 'codes are unique');
  for (const area of PLANNING_AREAS) {
    assert.ok(area.name.length > 0, `${area.code} has a name`);
    assert.ok(area.rings.length > 0, `${area.name} has at least one ring`);
    for (const ring of area.rings) {
      assert.ok(ring.length >= 4, `${area.name} has a ring with fewer than four points`);
    }
  }
});

test('the island sits where Singapore sits', () => {
  const b = islandBounds();
  assert.ok(b.minLat >= SG.minLat && b.maxLat <= SG.maxLat, `latitude ${b.minLat}–${b.maxLat}`);
  assert.ok(b.minLng >= SG.minLng && b.maxLng <= SG.maxLng, `longitude ${b.minLng}–${b.maxLng}`);
});

test('every campus under contract stands on land', () => {
  // The whole argument of the screen is that a school is somewhere. A campus the boundary
  // data puts in the sea is either a bad coordinate or a bad boundary, and both are
  // recognised instantly by anybody in the room who lives there.
  const adrift = CAMPUSES.filter((c) => planningAreaAt(c) === null);
  assert.deepEqual(adrift.map((c) => c.id), [], 'every campus falls inside a planning area');
});

test('the pilot is in the planning area its address is in', () => {
  const pilot = CAMPUSES.find((c) => c.id === PILOT_CAMPUS_ID);
  assert.equal(planningAreaAt(pilot).name, 'Bukit Merah');
});

test('a point in the sea is in no planning area', () => {
  // South of Sentosa, in the Singapore Strait.
  assert.equal(planningAreaAt({ lat: 1.18, lng: 103.82 }), null);
});

test('ring containment is even-odd and closes the ring', () => {
  const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(ringContains({ lng: 5, lat: 5 }, square), true);
  assert.equal(ringContains({ lng: 15, lat: 5 }, square), false);
  // The ring is not repeated at the end, so a naive loop would miss the closing edge and
  // call this point outside.
  assert.equal(ringContains({ lng: 1, lat: 5 }, square), true);
});

test('the boundary source is named, and names the licence', () => {
  assert.match(BOUNDARY_SOURCE, /URA Master Plan 2019/);
  assert.match(BOUNDARY_SOURCE, /data\.gov\.sg/);
  assert.match(BOUNDARY_SOURCE, /Open Data Licence/);
});

// --- the crests --------------------------------------------------------------

test('every campus under contract has a crest file on disk', () => {
  const dir = fileURLToPath(new URL('../src/assets/crests/', import.meta.url));
  const onDisk = new Set(readdirSync(dir)
    .filter((f) => f.endsWith('.png'))
    .map((f) => f.replace(/\.png$/, '')));
  const missing = CAMPUSES.filter((c) => !onDisk.has(c.id)).map((c) => c.id);
  assert.deepEqual(missing, [], 'a campus with no crest file falls back to a monogram silently');
});

test('no crest file belongs to a campus that is not in the roster', () => {
  const dir = fileURLToPath(new URL('../src/assets/crests/', import.meta.url));
  const ids = new Set(CAMPUSES.map((c) => c.id));
  const orphans = readdirSync(dir)
    .filter((f) => f.endsWith('.png'))
    .map((f) => f.replace(/\.png$/, ''))
    .filter((id) => !ids.has(id));
  assert.deepEqual(orphans, [], 'an orphan crest is a school this demonstration does not cover');
});

test('the crest manifest is empty outside the bundler, and says nothing false', () => {
  // `import.meta.glob` is Vite's. Under the test runner it does not exist, the manifest is
  // empty, and `hasCrest` must therefore answer no rather than throw — the screen falls
  // back to monograms and the test above is what guards the files.
  assert.equal(hasCrest(PILOT_CAMPUS_ID), false);
  assert.equal(crestUrl(PILOT_CAMPUS_ID), null);
});

test('a monogram is the initials a person would pick', () => {
  assert.equal(monogram('Gan Eng Seng School'), 'GES');
  assert.equal(monogram('Anglo-Chinese School (Independent)'), 'AI');
  assert.equal(monogram("Crescent Girls' School"), 'CG');
  assert.equal(monogram('School of the Arts, Singapore'), 'AS');
  // A name made entirely of the words a monogram drops still gets letters, because a pin
  // with no mark on it is a pin nobody can tell from a missing one.
  assert.equal(monogram('The School'), 'TS');
});

test('the crests are attributed, and not claimed', () => {
  assert.match(CREST_SOURCE, /MOE SchoolFinder/);
  assert.match(CREST_SOURCE, /property of its school/);
});

// --- the drawing -------------------------------------------------------------

test('the tilt foreshortens north-south and leaves east-west alone', () => {
  const a = oblique({ x: 100, y: 100 }, 0);
  const b = oblique({ x: 100, y: 200 }, 0);
  assert.equal(a.x, 100, 'x is untouched by the tilt');
  const drop = b.y - a.y;
  assert.ok(drop > 0 && drop < 100, `100 units of north-south became ${drop}`);
});

test('height lifts a face straight up the screen', () => {
  const ground = oblique({ x: 10, y: 10 }, 0);
  const raised = oblique({ x: 10, y: 10 }, 20);
  assert.equal(raised.x, ground.x);
  assert.equal(ground.y - raised.y, 20);
});

test('an extruded ring has one side face per edge, and a closed top', () => {
  const ring = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
  const sides = sideFaces(ring, 5);
  assert.equal(sides.match(/M /g).length, 4, 'four edges, four quads');
  const top = topFace(ring, 5);
  assert.equal(top.match(/M /g).length, 1);
  assert.match(top, /Z$/, 'the top face is closed');
});

test('overlapping crests are lifted apart, and never pushed down', () => {
  const pins = [
    { id: 'a', x: 0, y: 100 },
    { id: 'b', x: 0, y: 100 },
    { id: 'c', x: 0, y: 100 },
  ];
  const placed = liftDiscs(pins, 17, 22);
  const ys = [...placed.values()].sort((m, n) => n - m);
  // Every disc is above its ground point, and no two are within a diameter of each other.
  for (const y of ys) assert.ok(y < 100, `a disc at ${y} is not above its campus`);
  for (let i = 1; i < ys.length; i += 1) {
    assert.ok(ys[i - 1] - ys[i] >= 34, `discs ${ys[i - 1]} and ${ys[i]} overlap`);
  }
});

test('the stack settles for every campus at one point, rather than spinning', () => {
  // THE TEST THAT WOULD HAVE CAUGHT THE HANG. Forty-eight identical ground points is the
  // worst case the settle can be handed, and the first version of it never returned: a
  // disc lifted to exactly clear another measured itself a rounding error short and
  // lifted again, forever.
  const pins = CAMPUSES.map((c) => ({ id: c.id, x: 0, y: 0 }));
  const placed = liftDiscs(pins, 17, 22);
  assert.equal(placed.size, CAMPUSES.length);
  for (const [id, y] of placed) assert.ok(Number.isFinite(y), `${id} settled at ${y}`);
});

test('a pin says whether it opens, and why it does not', () => {
  const campus = CAMPUSES.find((c) => c.id === PILOT_CAMPUS_ID);
  const open = pinLabel(campus, { enabled: true });
  assert.match(open, /Gan Eng Seng School/);
  assert.match(open, /Opens the campus twin/);

  const shut = pinLabel(campus, { enabled: false, reason: 'No authored site plan.' });
  assert.match(shut, /No authored site plan\./);
  assert.doesNotMatch(shut, /Opens the campus twin/);
});

test('exactly the campuses with an authored site plan are the ones that open', () => {
  // The estate map asks the roster and nothing else. If this ever disagrees with what is
  // on screen, the view has grown an opinion it is not entitled to.
  const openable = CAMPUSES.filter((c) => sitePlanIdFor(c.id) !== null).map((c) => c.id);
  assert.deepEqual(openable, [PILOT_CAMPUS_ID]);
});
