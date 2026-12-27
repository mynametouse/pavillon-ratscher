// the walls of a house as the walker meets them (src/grund/welt/haus_rein.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HAUSREIN } from '../../src/grund/welt/haus_rein.js';
// a point in the frame of a box (game/walkable.js toLocal) and whether the box holds it
const drin = (c, x, y) => {
  const r = c[9],
    dx = x - r.cx,
    dy = y - r.cy,
    u = dx * r.c + dy * r.s,
    v = -dx * r.s + dy * r.c;
  return u >= c[0] && u <= c[1] && v >= c[2] && v <= c[3];
};
const L = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 9], [0, 9]]; // prettier-ignore

test('every wall has its box: its middle and its two corners lie in it, a step beside it does not', () => {
  for (const F of [L, L.slice().reverse(), L.map(([x, y]) => [x * 0.8 - y * 0.6, x * 0.6 + y * 0.8])]) {
    const W = HAUSREIN.waende(F, 0, 3);
    assert.equal(W.length, F.length);
    F.forEach((a, i) => {
      const b = F[(i + 1) % F.length],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      for (const q of [a, m, b]) assert.ok(drin(W[i], ...q));
      for (const s of [-1, 1]) assert.ok(!drin(W[i], m[0] + n[0] * s * 0.6, m[1] + n[1] * s * 0.6));
    });
  }
});
test('a wall reaches from the ground to its height and says what it is', () => {
  const [c] = HAUSREIN.waende(L, 1.2, 4.6);
  assert.deepEqual([c[4], c[5], c[6], c[7], c[8]], [1.2, 4.6, 'haus', null, null]);
});
test('a wall along a line is as thick as it is wide and has an end', () => {
  const W = HAUSREIN.mauer([[0, 0], [5, 0], [5, 5]], 0.5, q => q[0] * 0.1, 0.9); // prettier-ignore
  assert.equal(W.length, 2);
  assert.ok(drin(W[0], 2, 0.24) && !drin(W[0], 2, 0.3) && !drin(W[0], -0.4, 0));
  assert.ok(Math.abs(W[0][5] - (0.5 + 0.9)) < 1e-9, 'its top lies the height above the higher end');
  assert.ok(W[0][4] <= 0, 'its foot below the lower end');
});
