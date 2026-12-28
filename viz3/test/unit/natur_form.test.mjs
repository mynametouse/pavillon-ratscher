// natur 0 (22.12.2026): free forms (gbau/gb_form.js) – smooth lines through their points, bands, outlines, triangles, strokes by hand, drifts
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const WEG = [[0, 0], [3, 1.5], [6, 0], [9, -2]];
const BEET = F.rund(4, 3, 7);
const flaecheNetz = N => {
  let s = 0;
  for (let i = 0; i < N.tri.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => [N.pos[2 * N.tri[i + j]], N.pos[2 * N.tri[i + j] + 1]]),
      f = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    assert.ok(f > -1e-7, 'counter-clockwise ' + f);
    s += f;
  }
  return s;
};
test('the smooth line runs through its points and has no kink, but a sharp corner stays sharp', () => {
  const L = F.kurve(WEG, false, 0.2);
  for (const p of WEG) assert.ok(L.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6));
  const knick = L => Math.max(...L.slice(1, -1).map((q, i) => {
    const a = Math.atan2(q[1] - L[i][1], q[0] - L[i][0]), b = Math.atan2(L[i + 2][1] - q[1], L[i + 2][0] - q[0]);
    return Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
  }));
  assert.ok(knick(L) < 0.35, String(knick(L)));
  assert.ok(knick(F.kurve([[0, 0], [3, 3, 1], [6, 0]], false, 0.2)) > 1.4);
  for (let i = 1; i < L.length; i++) assert.ok(Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) < 0.3);
});
test('a path is as wide as asked, a natural one swings a little; tight bends do not fold over', () => {
  const L = F.kurve(WEG, false, 0.2), B = F.band(L, 1.2);
  near(F.inhalt(B.P) / F.laenge(L), 1.2, 0.03);
  assert.equal(F.kreuzt(B.P), false);
  const N = F.band(L, 1.2, { natur: 1, k: 3 });
  near(F.inhalt(N.P) / F.laenge(L), 1.2, 0.15);
  assert.notDeepEqual(N.l, B.l);
  assert.equal(F.kreuzt(F.band(F.kurve([[0, 0], [2, 0], [2.4, 1], [0.4, 1.6]], false, 0.15), 1).P), false);
});
test('a natural outline fills the place of a rectangle without its corners, never straight, always the same', () => {
  for (const [w, d] of [[4, 3], [8, 2], [1.2, 1.2], [12, 9]]) {
    const p = F.rund(w, d, 5), P = F.kurve(p, true, 0.2), K = F.kasten(P);
    near(K[1] - K[0], w, 0.12);
    near(K[3] - K[2], d, 0.12);
    assert.ok(F.inhalt(P) > w * d * 0.66 && F.inhalt(P) < w * d * 0.97, String(F.inhalt(P) / w / d));
    assert.equal(F.kreuzt(P), false);
  }
  assert.deepEqual(F.rund(4, 3, 7), BEET);
  assert.notDeepEqual(F.rund(4, 3, 8), BEET);
});
test('triangles cover the outline exactly, with the distance from the edge at every point', () => {
  const L = [[0, 0], [5, 0], [5, 4], [3, 4], [3, 1.5], [2, 1.5], [2, 4], [0, 4]]; // a U
  near(flaecheNetz({ pos: L.flat(), tri: F.dreiecke(L) }), F.inhalt(L), 1e-6);
  for (const P of [L, F.kurve(BEET, true, 0.2), F.umriss({ p: WEG, b: 1 }, { natur: 1 })]) {
    const N = F.netz(P, 0.5, 0.15);
    near(flaecheNetz(N) / F.inhalt(P), 1, 0.01);
    for (let i = 0; i < N.s.length; i++) near(N.s[i], Math.max(0, F.abstand(P, N.pos[2 * i], N.pos[2 * i + 1])), 0.02);
  }
});
test('a shaky stroke by hand becomes a few points of a calm line; a closed one an outline', () => {
  const roh = Array.from({ length: 160 }, (_, i) => [i * 0.06, Math.sin(i * 0.03) * 1.6 + Math.sin(i * 1.7) * 0.05]),
    p = F.strich(roh);
  assert.ok(p.length >= 4 && p.length <= 14, String(p.length));
  const L = F.kurve(p, false, 0.2);
  for (const q of roh) assert.ok(Math.min(...L.slice(1).map((b, i) => F.fuss(q, L[i], b).d)) < 0.32);
  const kreis = Array.from({ length: 90 }, (_, i) => [3 * Math.cos(i * 0.07) + 0.05 * Math.sin(i * 2), 2 * Math.sin(i * 0.07)]),
    z = F.strich(kreis, 0.2, true);
  assert.ok(z.length >= 5 && z.length <= 16, String(z.length));
  near(F.inhalt(F.kurve(z, true, 0.2)), Math.PI * 6, 1.6);
});
test('a way in straight pieces swings and keeps clear of what stands there', () => {
  const haus = (x, y) => !(x > 4 && x < 7 && y > 0.6 && y < 5),
    p = F.schwung([[0, 0], [8, 0], [8, 8]], { frei: haus, k: 2 }),
    L = F.kurve(p, false, 0.2);
  assert.deepEqual(p[0], [0, 0]);
  assert.deepEqual(p[p.length - 1], [8, 8]);
  assert.ok(L.filter(q => !haus(...q)).length === 0);
  assert.ok(p.length > 4);
});
test('scattered points keep apart and inside; drifts give every kind its share', () => {
  const P = F.kurve(F.rund(6, 4, 3), true, 0.2), S = F.streu(P, 0.4, 2, 0.1);
  assert.ok(S.length > 60);
  for (let i = 0; i < S.length; i++) {
    assert.ok(F.abstand(P, S[i][0], S[i][1]) >= 0.1 - 1e-9);
    for (let j = 0; j < i; j++) assert.ok(Math.hypot(S[i][0] - S[j][0], S[i][1] - S[j][1]) > 0.6 * 0.4 * 0.9);
  }
  const g = F.gruppen(P, [3, 2, 1], 4), n = [0, 0, 0];
  for (const q of S) n[g(q[0], q[1])]++;
  assert.ok(n[0] > n[2] && n.every(v => v > S.length * 0.05), n.join());
});
test('a thing’s own frame: as the adviser and the model turn it, there and back', () => {
  const it = { x: 3, y: -2, az: 66 };
  const E = GBREGELN.corners(it, [-1, 2, -0.5, 1.5]),
    W = F.welt(it, [[-1, -0.5], [2, -0.5], [2, 1.5], [-1, 1.5]]);
  E.forEach((q, i) => (near(q[0], W[i][0]), near(q[1], W[i][1])));
  F.eigen(it, W).forEach((q, i) => (near(q[0], [-1, 2, 2, -1][i]), near(q[1], [-0.5, -0.5, 1.5, 1.5][i])));
});
test('points of the site become a thing whose box holds the form', () => {
  const L = [[10, 5], [12, 8, 1], [15, 7], [16, 4]];
  for (const az of [90, 66.5, 200])
    for (const zu of [true, false]) {
      const n = F.legen(L, { zu, b: 1, az });
      F.welt(n, n.o.f.p).forEach((q, i) => (near(q[0], L[i][0], 0.011), near(q[1], L[i][1], 0.011)));
      const K = F.kasten(F.umriss(n.o.f));
      assert.ok(Math.max(-K[0], K[1]) <= n.o.w / 2 + 1e-6 && Math.max(-K[2], K[3]) <= n.o.d / 2 + 1e-6);
      assert.equal(n.o.f.p[1][2], 1);
    }
});
test('what is no form is none', () => {
  for (const f of [null, {}, { p: [] }, { p: [[1, 2]] }, { p: [[0, 0], ['a', 1]] }, { p: 'x' }]) assert.equal(F.ok(f, 'linie'), null);
  assert.equal(F.ok({ p: [[0, 0], [1, 1]] }, 'flaeche'), null);
  assert.deepEqual(F.ok({ p: [[0, 0], [1.004, 1]], b: 99, zu: true, bad: 1 }, 'linie'), { p: [[0, 0], [1, 1]], b: 8 });
});
test('heights along a wall laid calm, as with a string: a slope stays a slope to its ends, over a dip it runs straight, a rise stays', () => {
  const S = Array.from({ length: 65 }, (_, i) => i * 0.25), // 16 m
    hang = S.map(s => 3 + 0.12 * s);
  F.ruhig(S, hang).forEach((v, i) => near(v, hang[i], 1e-6));
  // five metres wide and 45 cm deep, as where a level lawn has been dug into the slope before the wall
  const mulde = S.map((s, i) => hang[i] - 0.45 * Math.cos(Math.min(1, Math.abs(s - 8) / 2.5) * (Math.PI / 2)) ** 2);
  F.ruhig(S, mulde).forEach((v, i) =>
    assert.ok(v <= hang[i] + 1e-6 && v > hang[i] - 0.07, `at ${S[i]} m ${hang[i] - v}`)
  );
  const berg = S.map((s, i) => hang[i] + 0.45 * Math.cos(Math.min(1, Math.abs(s - 8) / 2.5) * (Math.PI / 2)) ** 2),
    R = F.ruhig(S, berg);
  assert.ok(Math.abs(R[32] - berg[32]) < 0.08);
  // a valley as wide as the garden is no dip: the wall goes down into it
  const tal = S.map(s => 2 * Math.cos((s / 16) * Math.PI * 2));
  assert.ok(F.ruhig(S, tal)[32] < -1);
  assert.deepEqual(F.ruhig([0], [7]), [7]);
});
