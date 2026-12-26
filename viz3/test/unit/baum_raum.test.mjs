// V48: no bough in a house – the boxes the leaves keep out of (garden/baum_raum_rein.js), as the shader reads them (garden/baum_licht.js FERN)
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAUMRAUMREIN as R } from '../../src/garden/baum_raum_rein.js';
const dreh = (P, a, m) =>
  P.map(([x, y]) => [m[0] + x * Math.cos(a) - y * Math.sin(a), m[1] + x * Math.sin(a) + y * Math.cos(a)]);
const haus = (hx, hy) => [
  [-hx, -hy],
  [hx, -hy],
  [hx, hy],
  [-hx, hy],
];
// what the vertex shader does with the eight numbers (three's axes: x, height, −y)
const schatten = (Z, i, [x, y, z]) => {
  const [mx, mz, ux, uz, hx, hy, z0, z1] = Z.slice(i * 8, i * 8 + 8),
    wx = x - mx,
    wz = -y - mz;
  return z > z0 && z < z1 && Math.abs(wx * ux + wz * uz) < hx && Math.abs(wz * ux - wx * uz) < hy;
};
test('a box turned with its house, wider by its margin, the same in the shader', () => {
  const a = 0.41,
    m = [-14, -33.4],
    q = R.kasten(dreh(haus(3, 2), a, m), 0, 2.6, 0.45),
    Z = R.zahlen([q]);
  assert.ok(
    Math.abs(q.hx - 3.45) < 1e-9 && Math.abs(q.hy - 2.45) < 1e-9 && Math.hypot(q.m[0] - m[0], q.m[1] - m[1]) < 1e-9
  );
  let n = 0;
  for (let x = -6; x <= 6; x += 0.7)
    for (let y = -6; y <= 6; y += 0.7) {
      const p = [...dreh([[x, y]], a, m)[0], 1.5],
        soll = Math.abs(x) < 3.45 && Math.abs(y) < 2.45;
      assert.equal(R.drin(q, p), soll, `${x} ${y}`);
      assert.equal(schatten(Z, 0, p), soll, `shader ${x} ${y}`);
      n += soll;
    }
  assert.ok(n > 20);
  assert.ok(!R.drin(q, [...m, 2.7]) && !R.drin(q, [...m, -0.1]));
});
test('only houses a crown reaches count, the one deepest in it first, never more than the shader holds', () => {
  const k = { x: 0, y: 0, z: 6, rh: 5, rv: 3 },
    K = [30, 12, 6.8, 4, 0].map(d => R.kasten(dreh(haus(2, 2), 0.2, [d, 0]), 0, 3, 0.45)),
    L = R.wahl(K, [k]);
  assert.deepEqual(
    L.map(q => Math.round(q.m[0] * 10) / 10),
    [0, 4, 6.8]
  );
  assert.equal(R.wahl(K, [k], 2).length, 2);
  assert.equal(R.wahl(K, []).length, 0);
  // a crown high over a low roof leaves it alone
  assert.equal(R.wahl([K[4]], [{ ...k, z: 12 }]).length, 0);
});
