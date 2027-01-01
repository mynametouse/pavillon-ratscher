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
test('a wall along a line is as thick as it is wide, has an end and comes in pieces of at most three metres, so that it follows a slope', () => {
  const W = HAUSREIN.mauer([[0, 0], [5, 0], [5, 5]], 0.5, q => q[0] * 0.1, 0.9); // prettier-ignore
  assert.equal(W.length, 4);
  assert.ok(drin(W[0], 2, 0.24) && !drin(W[0], 2, 0.3) && !drin(W[0], -0.4, 0));
  for (const x of [0, 2.4, 2.6, 5])
    assert.ok(
      W.some(c => drin(c, x, 0)),
      'no gap at ' + x
    );
  assert.ok(Math.abs(W[0][5] - (0.25 + 0.9)) < 1e-9, 'its top lies the height above the higher end of the piece');
  assert.ok(Math.abs(W[1][5] - (0.5 + 0.9)) < 1e-9, 'and the next piece stands higher');
  assert.ok(W[0][4] <= 0, 'its foot below the lower end');
  assert.equal(HAUSREIN.mauer([[0, 0], [3, 0]], 0.5, () => 0, 1).length, 1); // prettier-ignore
});
test('an open gate stops a walker at its leaves, and between them one goes through', () => {
  const T = [{ hoch: 1, fluegel: [{ von: [0.1, 0], bis: [0.1, 1] }, { von: [2.9, 0], bis: [2.9, 1] }] }], // prettier-ignore
    K = HAUSREIN.fluegel(T, q => q[0]);
  assert.equal(K.length, 2);
  for (const y of [0, 0.5, 1]) assert.ok(drin(K[0], 0.1, y) && drin(K[1], 2.9, y));
  assert.ok(!K.some(c => drin(c, 1.5, 0.5) || drin(c, 0.2, 0.5) || drin(c, 2.8, 0.5)));
  assert.ok(Math.abs(K[1][5] - 3.9) < 1e-9 && K[1][4] < 2.9 && K[1][6] === 'fence'); // (as high as the leaf, on its ground)
  assert.deepEqual(
    HAUSREIN.fluegel([], () => 0),
    []
  );
});
test('built again, a line gives its places in the list back: nothing invisible stays, and the list does not grow while a way is dragged about', () => {
  const COL = [[0, 1, 0, 1, 0, 1, 'haus']],
    wand = (...L) => L.flatMap(P => HAUSREIN.mauer(P, 0.4, () => 0, 1)),
    an = c => c[5] > c[4];
  const eins = HAUSREIN.tausche(COL, null, wand([[0, 0], [10, 0]])); // prettier-ignore
  assert.equal(COL.filter(an).length, 1 + 4);
  const zwei = HAUSREIN.tausche(COL, eins, wand([[0, 0], [4, 0]], [[6, 0], [10, 0]])); // prettier-ignore
  assert.equal(COL.filter(an).length, 1 + 2 + 2);
  // the opening is free: no piece holds its middle
  assert.ok(!COL.filter(c => c[9] && an(c)).some(c => Math.abs(c[9].cx - 5) < (c[1] - c[0]) / 2));
  const n = COL.length;
  let da = zwei;
  for (let i = 0; i < 20; i++) da = HAUSREIN.tausche(COL, da, i % 2 ? wand([[0, 0], [10, 0]]) : wand([[0, 0], [3, 0]], [[5, 0], [10, 0]])); // prettier-ignore
  assert.equal(COL.length, n);
  assert.equal(COL.filter(an).length, 1 + 4);
  HAUSREIN.tausche(COL, da, []);
  assert.equal(COL.filter(an).length, 1);
});
