// echt-bauen: a hole in the ground seen from the camera (gg/gg_loch_rein.js): the picture in its opening is the inside, line of sight by
// line of sight
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGLOCHREIN } from '../../src/gg/gg_loch_rein.js';

const L = { x0: -0.2, x1: 0.2, y0: 1, y1: 1.4, z: 0, tief: 0.9, voll: 0, stoff: null },
  A = P => P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) / 2,
  summe = S => S.reduce((s, e) => s + A(e.p), 0);

test('from every side the pieces fill the opening exactly, once, and stay in it', () => {
  for (const c of [[0, 1.2, 3], [2, 0, 1.7], [-3, 5, 1.7], [0.1, -4, 0.6], [6, 1.1, 8]]) {
    const S = GGLOCHREIN.sicht(L, c);
    assert.ok(Math.abs(summe(S) - 0.16) < 1e-6, `area ${summe(S)} from ${c}`);
    for (const e of S) {
      assert.ok(A(e.p) > 0, 'counter-clockwise');
      for (const [x, y, t] of e.p) assert.ok(x > L.x0 - 1e-9 && x < L.x1 + 1e-9 && y > L.y0 - 1e-9 && y < L.y1 + 1e-9 && t >= -1e-9 && t <= 0.9 + 1e-9);
      // a point of the picture lies on the line from the camera to the point of the hole it stands for
      for (const [x, y, t] of e.p) {
        const k = (c[2] + t) / c[2],
          px = c[0] + (x - c[0]) * k,
          py = c[1] + (y - c[1]) * k;
        assert.ok(px > L.x0 - 1e-6 && px < L.x1 + 1e-6 && py > L.y0 - 1e-6 && py < L.y1 + 1e-6, 'inside the hole');
      }
    }
  }
});

test('straight from above one sees the bottom, flat over the ground only the far wall; concrete rises', () => {
  const oben = GGLOCHREIN.sicht(L, [0, 1.2, 50]),
    b = oben.find(e => e.wand === 4);
  assert.ok(b && A(b.p) > 0.15);
  const flach = GGLOCHREIN.sicht(L, [0, -8, 0.8]);
  assert.ok(!flach.some(e => e.wand === 4) && flach.some(e => e.wand === 3), 'the wall opposite');
  assert.equal(GGLOCHREIN.sicht(L, [0, -8, -0.1]).length, 0);
  const voll = GGLOCHREIN.sicht(Object.assign({}, L, { voll: 0.86, stoff: 'beton' }), [0, -2, 1.7]);
  assert.ok(voll.some(e => e.stoff === 'beton' && A(e.p) > 0.12), 'nearly full: concrete to be seen');
  assert.ok(Math.abs(summe(voll) - 0.16) < 1e-6);
});
