// the retaining wall of a level area as a body: it hides the step in the ground, stands on the right side of it, looks the right way (src/grund/formen/formen_mauer.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMENMAUER as W } from '../../src/grund/formen/formen_mauer.js';
import { FORMENREIN as F } from '../../src/grund/formen/formen_rein.js';

const F64 = { p: [[-3, -2, 1], [3, -2, 1], [3, 2, 1], [-3, 2, 1]], zu: true }, // prettier-ignore
  // the walls of a level area 6 × 4 m in a slope that rises 25 cm a metre to the north, in its own frame, heights from its level
  waende = (rand, dick) => {
    const K = F.aus(
      [{ id: 1, typ: 'boden-eben', x: 0, y: 0, az: 90, o: { f: F64, rand, mauer: 'trocken' } }],
      (x, y) => 0.25 * y
    );
    return K.mauern(0).map(M => ({ ...M, p: M.p.map(([x, y, a, b]) => [x, y, a - K.werke[0].z, b - K.werke[0].z]) }));
  };
function bau(art, L) {
  const K = {
      P: [],
      C: [],
      W: [],
      liste: [],
      netz: (m, p) => K.P.push({ m, ...p }),
      fl: (...z) => K.liste.push(z),
      holz: (...z) => K.liste.push(z),
    },
    B = {};
  W.baue(K, { mauer: art }, L, B);
  // every triangle: its middle in the thing's frame (x, y, z up), its area and which way it looks
  const D = K.P.flatMap(({ m, pos, tri, nor, c: ton }) =>
    Array.from({ length: tri.length / 3 }, (_, t) => {
      const [a, b, c] = [0, 1, 2].map(k => (i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]])(tri[t * 3 + k])),
        u = b.map((v, k) => v - a[k]),
        v = c.map((q, k) => q - a[k]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(q => q / 2),
        i = tri[t * 3];
      return {
        m,
        dunkel: ton[i * 3] < 0.14 && ton[i * 3 + 1] === ton[i * 3],
        e: [a, b, c],
        mitte: a.map((q, k) => (q + b[k] + c[k]) / 3),
        n,
        licht: [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]],
      };
    })
  );
  return { K, B, D };
}
const ARTEN = Object.keys(W.ARTEN);
// the southern front of a wall: how many square metres of its foremost triangles look south rather than north
function vorn(D) {
  const L = D.filter(d => Math.abs(d.mitte[0]) < 2.5 && Math.abs(d.n[1]) > 1e-5),
    y0 = Math.min(...L.map(d => d.mitte[1]));
  return L.filter(d => d.mitte[1] < y0 + 0.05).reduce((s, d) => s - d.n[1], 0);
}
test('four kinds of wall, each with a name and a sentence', () => {
  assert.deepEqual(ARTEN, ['trocken', 'beton', 'gabionen', 'palisaden']);
  for (const k of ARTEN) assert.ok(W.ARTEN[k].name && W.ARTEN[k].text && W.ARTEN[k].dick > 0.1);
});
test('where a wall ends in the open it has a face as well: nobody looks into it, no slab hovers', () => {
  for (const seite of ['tal', 'berg'])
    for (const art of ARTEN) {
      // two metres of wall, half a metre high, its foot falling a little
      const L = [{ seite, zu: false, lang: 2, hoch: 0.5, p: [[-1, 0, -0.5, 0], [0, 0, -0.52, 0], [1, 0, -0.55, 0]] }], // prettier-ignore
        T = W.ARTEN[art].dick,
        { D } = bau(art, L);
      for (const hin of [-1, 1]) {
        const E = D.filter(d => !d.dunkel && d.n[0] * hin > 0 && Math.abs(d.mitte[0] - hin) < 0.16 && d.mitte[2] < -0.05 && d.mitte[2] > -0.5), // prettier-ignore
          m2 = E.reduce((s, d) => s + Math.abs(d.n[0]), 0);
        assert.ok(m2 > 0.7 * T * 0.43, `${art}, ${seite}, ${hin}: ${m2.toFixed(3)} of ${(T * 0.43).toFixed(3)} m²`);
        assert.ok(
          E.every(d => d.licht[0] * hin > -0.75),
          'the light falls on its outer side'
        );
      }
    }
});
for (const art of ARTEN) {
  test(`${art}: on the valley side it stands outside of the level area, from below the ground up to its edge`, () => {
    const L = waende('mauer-unten'),
      { D, K } = bau(art, L),
      T = W.ARTEN[art].dick,
      P = D.flatMap(d => d.e);
    assert.equal(L.length, 1);
    assert.ok(P.length > 100);
    for (const [x, y, z] of P) {
      assert.ok(x > -3 - T - 0.08 && x < 3 + T + 0.08 && y > -2 - T - 0.08 && y < 2.1, `${x} ${y}`);
      assert.ok(z < 0.08 && z > 0.25 * -2.6 - 0.5, `height ${z}`);
      assert.ok(!(x > -2.9 && x < 2.9 && y > -1.9), `nothing on the area itself: ${x} ${y}`);
    }
    // in its middle the step is covered from the ground to the edge
    const M = P.filter(p => Math.abs(p[0]) < 0.6 && p[1] < -2);
    assert.ok(Math.min(...M.map(p => p[2])) < 0.25 * -2.4 - 0.05 && Math.max(...M.map(p => p[2])) > -0.03);
    // its face looks down the valley, the light falls on the outer side of every triangle
    assert.ok(vorn(D) > 1, 'towards the valley');
    const falsch = D.filter(d => d.n[0] * d.licht[0] + d.n[1] * d.licht[1] + d.n[2] * d.licht[2] < -1e-6).length;
    assert.ok(falsch < D.length * 0.02, `${falsch} of ${D.length} lit from behind`);
    assert.ok(D.length < 6000 * 6.5, String(D.length));
    // it stops a walker below it, and one can stand on it
    assert.ok(K.C.length >= 6 && K.C.every(c => c[4] < c[5] && c[5] <= 0.08) && K.W.length >= 6);
  });
  test(`${art}: in the hill it looks at the level area and carries the ground behind it`, () => {
    const L = waende('mauer-oben'),
      { D } = bau(art, L),
      P = D.flatMap(d => d.e);
    for (const [x, y, z] of P) {
      assert.ok(!(x > -2.8 && x < 2.8 && y < 1.8), `nothing on the area itself: ${x} ${y}`);
      assert.ok(z > -0.5 && z < 0.25 * 2.6 + 0.2, `height ${z}`);
    }
    assert.ok(vorn(D) > 1, 'towards the area');
    const M = P.filter(p => Math.abs(p[0]) < 0.6);
    assert.ok(Math.max(...M.map(p => p[2])) > 0.25 * 2 + 0.03, 'a hand higher than the ground behind');
  });
}
test('no stone in the air, none buried: where the step ends the wall ends', () => {
  const { D } = bau('trocken', waende('mauer-unten'));
  for (const d of D)
    if (Math.abs(d.mitte[0]) > 3 && d.mitte[1] > 0) assert.ok(d.mitte[1] < 0.3, `a stone at ${d.mitte}`);
});
test('the list: what is to be bought for a wall, more for a longer one', () => {
  const menge = (art, L) =>
      bau(art, L)
        .K.liste.map(z => z.find(v => typeof v === 'number') || 0)
        .reduce((a, b) => a + b, 0),
    kurz = waende('mauer-unten'),
    lang = waende('mauer');
  for (const art of ARTEN) {
    const { K } = bau(art, kurz);
    assert.ok(K.liste.length >= 3, art);
    assert.ok(K.liste.every(z => z.every(v => v !== undefined && !Number.isNaN(v))));
    assert.ok(menge(art, lang) > menge(art, kurz) * 1.3, art);
  }
});
test('no wall, nothing built', () => {
  const { K } = bau('trocken', []);
  assert.deepEqual([K.P.length, K.C.length, K.liste.length], [0, 0, 0]);
});
test('a dry stone wall is dark inside: between its slabs nobody looks down onto the ground', () => {
  const L = waende('mauer-unten'),
    { D, B } = bau('trocken', L),
    dunkel = D.filter(d => d.dunkel && d.n[2] > 1e-6);
  const A = dunkel.reduce((s, d) => s + d.n[2], 0) / B.mauer.lang;
  assert.ok(A > 0.2 && A < 0.4, `${A.toFixed(2)} m of it are covered`);
});
