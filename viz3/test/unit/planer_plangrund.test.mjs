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
