// natur-aussen: which small lamps get a place in the array of lights, how a flame flickers (gg/gg_dinge_abend_rein.js, pure)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGLICHTREIN as R } from '../../src/gg/gg_dinge_abend_rein.js';

const lampe = (x, z, o = {}) => Object.assign({ p: [x, 1, z], c: [1, 0.6, 0.3], cd: 3, w: 4, gr: 0.1, fl: 0, s: x + z }, o);

test('as many lamps as there is room for stand as they are: colour times strength, nothing moved', () => {
  const G = R.gruppen([lampe(0, 0), lampe(5, 0, { cd: 10, fl: 0.5 })], [0, 2, 8], 14);
  assert.equal(G.length, 2);
  assert.deepEqual(G[1].p, [5, 1, 0]);
  assert.deepEqual(G[1].c.map(v => +v.toFixed(3)), [10, 6, 3]);
  assert.equal(G[1].fl, 0.5);
});

test('more lamps than room: the far ones are taken together, the near ones stay; no light is lost', () => {
  const L = [];
  for (let i = 0; i < 10; i++) L.push(lampe(i * 0.9 - 4, 3)); // a string of bulbs in front of the eye
  for (let i = 0; i < 20; i++) L.push(lampe(i * 0.9 - 9, -40)); // path lights far away
  const G = R.gruppen(L, [0, 1.6, 6], 14);
  assert.ok(G.length <= 14 && G.length >= 11, 'groups ' + G.length);
  const nah = G.filter(g => g.p[2] > 0);
  assert.equal(nah.length, 10, 'near ones on their own: ' + nah.length);
  assert.ok(Math.abs(G.reduce((s, g) => s + g.cd, 0) - 90) < 1e-6);
  assert.equal(G.reduce((s, g) => s + g.m, 0), 30);
  // a group reaches at least as far as its lamps did and is softer
  for (const g of G) if (g.m > 1) assert.ok(g.w > 4 && g.gr > 0.1, JSON.stringify(g));
});

test('two hundred lamps: quick, and never more than there is room for', () => {
  const L = [];
  for (let i = 0; i < 200; i++) L.push(lampe((i % 20) * 1.5, Math.floor(i / 20) * 3, { cd: 1 + (i % 5) }));
  const t = process.cpuUsage().user,
    G = R.gruppen(L, [15, 2, 15], 14),
    ms = (process.cpuUsage().user - t) / 1000;
  assert.ok(G.length <= 14 && G.length >= 7, 'groups ' + G.length);
  assert.ok(ms < 80, 'ms ' + ms);
});

test('a flame flickers round its strength and never goes out; a bulb burns still; two flames not in step', () => {
  assert.deepEqual(R.flacker(3, 1.2, 0), { k: 1, x: 0, y: 0, z: 0 });
  let s = 0,
    lo = 9,
    hi = 0,
    gleich = 0;
  const n = 4000;
  for (let i = 0; i < n; i++) {
    const a = R.flacker(0.31, i * 0.033, 0.55),
      b = R.flacker(0.77, i * 0.033, 0.55);
    s += a.k;
    lo = Math.min(lo, a.k);
    hi = Math.max(hi, a.k);
    if (Math.abs(a.k - b.k) < 0.02) gleich++;
    assert.ok(Math.abs(a.x) < 0.1 && Math.abs(a.y) < 0.12 && Math.abs(a.z) < 0.1);
  }
  assert.ok(Math.abs(s / n - 1) < 0.12, 'mean ' + s / n);
  assert.ok(lo > 0.3 && lo < 0.8 && hi > 1.15 && hi < 1.7, lo + ' … ' + hi);
  assert.ok(gleich / n < 0.25, 'in step ' + gleich / n);
});
