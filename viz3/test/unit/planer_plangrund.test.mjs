// The plan over ground that is not flat (world/siteplan.js): the pointer meets the ground from high above, a picture in one piece lies on
// the plane of the garden (world/plan_grund.js).
import assert from 'node:assert/strict';
import test from 'node:test';
import { GGGRIFFREIN } from '../../src/gg/gg_griff_rein.js';
import { PLANGRUND } from '../../src/world/plan_grund.js';

const AUGE = [4, -3, 75], // the eye of a plan 40 m tall
  treffer = (x, y, z, hoehe) =>
    GGGRIFFREIN.bodenpunkt(AUGE, [x - AUGE[0], y - AUGE[1], z - AUGE[2]], hoehe, { max: 900, st: 1 }), // the ray through a point
  nah = (a, b, tol = 0.005) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < tol, `${a} is not ${b}`);

test('from the eye of the plan the pointer meets the ground of a slope, not the level of 0', () => {
  const hang = (x, y) => 0.18 * x - 0.07 * y + 1.5;
  for (const [x, y] of [
    [20, 10],
    [-18, 12],
    [15, -14],
  ])
    nah(treffer(x, y, hang(x, y), hang), [x, y]);
  // (what it was before: the level of 0 – more than a hand's length off at the edge of a plot)
  const z = hang(20, 10),
    k = AUGE[2] / (AUGE[2] - z);
  assert.ok(Math.hypot((20 - AUGE[0]) * (k - 1), (10 - AUGE[1]) * (k - 1)) > 0.3);
});

test('beside a planned wall it takes the side that is seen', () => {
  const stufe = x => (x < 14 ? 1.2 : 0); // seen from the left: right behind the crown the lower land is hidden
  const hinter = treffer(14.02, -3, 0, stufe);
  assert.ok(hinter[0] < 14 && hinter[0] > 13.8, String(hinter));
  nah(treffer(15, -3, 0, stufe), [15, -3]);
  nah(treffer(13, -3, 1.2, stufe), [13, -3]);
});

test('the plane of a slope is the slope, of a hollow its mean height', () => {
  const hang = (x, y) => 2 + 0.1 * x - 0.05 * y,
    E = PLANGRUND.ebene(hang, [-20, -10, 30, 25]);
  for (const [x, y] of [
    [-20, -10],
    [30, 25],
    [0, 0],
  ])
    assert.ok(Math.abs(E(x, y) - hang(x, y)) < 1e-9);
  const mulde = PLANGRUND.ebene((x, y) => (Math.hypot(x, y) < 5 ? -1 : 0), [-10, -10, 10, 10], 40);
  assert.ok(Math.abs(mulde(9, 9) - mulde(-9, -9)) < 1e-9, 'no tilt');
  assert.ok(Math.abs(mulde(0, 0) + (Math.PI * 25) / 400) < 0.01);
});

// a CSS transform applied to the point (x, y) of the picture
const wende = (t, x, y) => {
  const m = t.match(/[-\d.]+(?=[,)])/g).map(Number);
  if (t.startsWith('matrix(')) return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const n = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / n, (m[1] * x + m[5] * y + m[13]) / n];
};
// the plan's picture: 16 pixels per metre at the level of 0
const pr = (x, y, z) => [
  640 + ((x - AUGE[0]) * 16 * AUGE[2]) / (AUGE[2] - z),
  315 - ((y - AUGE[1]) * 16 * AUGE[2]) / (AUGE[2] - z),
];

test('a picture lies on a slope as the slope is seen, in the middle and at all four corners', () => {
  const hang = (x, y) => 0.12 * x - 0.08 * y + 1,
    [x0, y0, x1, y1] = [-20, -18, 24, 16],
    [w, h] = [880, 680],
    E = PLANGRUND.ebene(hang, [x0, y0, x1, y1]),
    ecke = (x, y) => pr(x, y, E(x, y)),
    t = PLANGRUND.auflage([ecke(x0, y1), ecke(x1, y1), ecke(x1, y0), ecke(x0, y0)], w, h);
  assert.match(t, /^matrix3d\(/);
  for (const [x, y] of [
    [x0, y1],
    [x1, y1],
    [x1, y0],
    [x0, y0],
    [2, -1],
    [-13, 9],
    [21, -4],
  ])
    nah(wende(t, ((x - x0) / (x1 - x0)) * w, ((y1 - y) / (y1 - y0)) * h), pr(x, y, hang(x, y)), 0.05);
});

test('on level ground it is the plain matrix it always was, and without a place there is none', () => {
  const ecke = (x, y) => pr(x, y, 0.05),
    [a, b, c, d] = [ecke(-20, 16), ecke(24, 16), ecke(24, -18), ecke(-20, -18)],
    alt = [(b[0] - a[0]) / 880, (b[1] - a[1]) / 880, (d[0] - a[0]) / 680, (d[1] - a[1]) / 680, a[0], a[1]];
  assert.equal(PLANGRUND.auflage([a, b, c, d], 880, 680), `matrix(${alt.map(v => v.toFixed(5)).join(',')})`);
  assert.equal(PLANGRUND.auflage([a, b, [NaN, 1], d], 880, 680), '');
});
