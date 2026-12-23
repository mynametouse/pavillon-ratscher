// garten-buendel-fern (16.12.2026): how big a small thing is on screen (render/fern_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { FERNREIN as F } from '../../src/render/fern_rein.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

test('pixel scale: half the buffer height over tan(half the field of view)', () => {
  // the orbit view (45°) on a picture 760 px high: 917 px per metre at 1 m
  assert.ok(near(F.skala(760, 45), 380 / Math.tan((22.5 * Math.PI) / 180)));
  assert.ok(near(F.skala(760, 45), 917.4, 0.1));
  // the plan (30°): 1418 px per metre at 1 m
  assert.ok(near(F.skala(760, 30), 1418.2, 0.1));
  // nonsense field of view: kept inside 1°…170°, never infinite
  assert.ok(Number.isFinite(F.skala(760, 0)) && Number.isFinite(F.skala(760, 180)));
});

test('the radius on screen; the eye inside the sphere: huge', () => {
  const sk = F.skala(760, 45);
  assert.ok(near(F.pixel(0.1, 74, sk), (0.1 * sk) / 74));
  assert.ok(F.pixel(0.5, 0.3, sk) >= 1e9);
});

// (v26-fluss: 1.9 px instead of 1.5 – a finished garden from above had 617 calls)
test('the Vogelblick at 74 m: under 15 cm radius is not drawn, a chair is; the plan at 92 m (172 m above): under 23 cm', () => {
  const sk = F.skala(760, 45);
  assert.ok(near(F.grenze(74, sk), 0.153, 0.001));
  assert.equal(F.klein(0.05, 74, sk, false), true); // a cup
  assert.equal(F.klein(0.11, 74, sk, false), true); // a hinge, a guide
  assert.equal(F.klein(0.5, 74, sk, false), false); // a chair
  // closer the same cup is drawn: at 24 m from 5 cm on (1.9 px)
  assert.equal(F.klein(0.05, 24, sk, false), false);
  // what glows is seen down to a quarter of the pixels
  assert.equal(F.klein(0.05, 74, sk, true), false);
  assert.equal(F.klein(0.02, 74, sk, true), true);
  const skp = F.skala(760, 30),
    h = 92 / (2 * Math.tan((15 * Math.PI) / 180));
  assert.ok(near(F.grenze(h, skp), 0.23, 0.002));
});

test('the largest piece of each thing stays (one per key; pieces without a key never)', () => {
  const L = [
    { k: 'a', r: 0.1 },
    { k: 'a', r: 0.3 },
    { k: null, r: 5 },
    { k: 'b', r: 0.05 },
    { k: 'a', r: 0.3 },
  ];
  assert.deepEqual([...F.groesste(L)].sort(), [1, 3]);
  assert.equal(F.groesste([]).size, 0);
});

test('inside a building: every corner of the box inside one footprint, between the floor and furniture height', () => {
  const R = [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ];
  assert.equal(F.inPoly(2, 1.5, R), true);
  assert.equal(F.inPoly(4.1, 1.5, R), false);
  assert.equal(F.inPoly(2, 1.5, [...R].reverse()), true); // either turning sense
  assert.equal(F.innen([1, 2, 1, 2, 0, 0.9], [R], 0), true); // a table inside
  assert.equal(F.innen([3.5, 4.5, 1, 2, 0, 0.9], [R], 0), false); // a bench half outside
  assert.equal(F.innen([1, 2, 1, 2, 2.2, 3.1], [R], 0), false); // the roof
  assert.equal(F.innen([1, 2, 1, 2, -1.2, 0.2], [R], 0), false); // below the floor
  // a house of two footprints (an L): a box in the second one is inside
  const R2 = [
    [4, 0],
    [6, 0],
    [6, 1],
    [4, 1],
  ];
  assert.equal(F.innen([4.5, 5.5, 0.2, 0.8, 0, 1], [R, R2], 0), true);
});
