// planer: trees, hedges and sheds out of the heights above the ground (grund/karte/wipfel.js). The heights here are made up (planer_karte_boden.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WIPFEL } from '../../src/grund/karte/wipfel.js';
import { boden } from './planer_karte_boden.mjs';

const G = [[-15, -15], [15, -15], [15, 15], [-15, 15]], // prettier-ignore
  finde = (A, o) => WIPFEL.finde(A.R, { grenze: G, ...o }),
  nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a}, should be ${b} ± ${tol}`),
  liste = F => JSON.stringify(F, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
function baumBei(F, x, y, tol = 0.7) {
  const L = F.baeume.filter(k => Math.hypot(k.x - x, k.y - y) < tol);
  assert.equal(L.length, 1, `one tree near ${x}, ${y}: ${liste(F.baeume)}`);
  return L[0];
}

test('a bare tree the laser half falls through is one tree, with its place, crown and height', () => {
  const F = finde(boden().laub(3, -2, 4, 12));
  assert.equal(F.baeume.length, 1, liste(F));
  const k = baumBei(F, 3, -2);
  nah(k.krone, 8, 1, 'crown');
  nah(k.hoehe, 12, 0.4, 'height');
  assert.ok(k.sicher >= 0.8, 'sure');
  assert.deepEqual([F.hecken, F.haeuser], [[], []]);
});

test('two crowns that touch are two trees', () => {
  const F = finde(boden().laub(-3.5, 0, 4, 11).laub(4, 0.5, 4, 9));
  assert.equal(F.baeume.length, 2, liste(F.baeume));
  nah(baumBei(F, -3.5, 0).hoehe, 11, 0.5, 'height');
  nah(baumBei(F, 4, 0.5).hoehe, 9, 0.5, 'height');
});

test('a branch that reaches out of a large crown is no tree of its own', () => {
  const F = finde(
    boden()
      .laub(0, 0, 6, 17)
      .laub(-5.2, 4.4, 1.5, 15)
      .laub(6.6, 1.5, 1.2, 14)
      .laub(0.5, -8.4, 1.6, 12, 0.85)
      .laub(9, -9, 1.2, 6)
  );
  assert.equal(F.baeume.length, 2, liste(F.baeume));
  const k = baumBei(F, 0, 0.3, 1);
  assert.ok(k.krone > 11.5 && k.krone < 14, 'crown ' + k.krone);
  assert.ok(baumBei(F, 9, -9).krone < 3, 'a slim tree that stands free stays');
});

test('what grows at the foot of a conifer is not part of it', () => {
  const F = finde(boden().nadel(-4, 0, 2, 9).laub(-1, 2, 1.6, 2.4).laub(1.8, 3.4, 1.5, 2.2));
  const k = baumBei(F, -4, 0, 0.8);
  nah(k.hoehe, 9, 1, 'height'); // (the very tip is thinner than the hits lie apart)
  assert.ok(k.krone < 5, 'crown ' + k.krone);
  baumBei(F, -1, 2, 1);
  baumBei(F, 1.8, 3.4, 1);
});

test('no tree stands on a house, not even along its eaves', () => {
  // (the roof reaches 60 cm beyond the walls, and the walls are what the map knows)
  const wand = [[-5, -4], [5, -4], [5, 4], [-5, 4]]; // prettier-ignore
  const F = finde(boden().dach(0, 0, 11.2, 9.2, 4, 8.5).laub(9.5, 0, 2.5, 7), { haeuser: [{ grundriss: wand }] });
  assert.equal(F.baeume.length, 1, liste(F));
  baumBei(F, 9.5, 0);
  assert.deepEqual([F.haeuser, F.hecken], [[], []], 'the map knows it already');
});

test('a shed that no map knows is found with its outline and height', () => {
  const F = finde(boden().dach(4, 6, 4, 3, 2.3, 2.6, 25).laub(-6, -6, 3, 8));
  assert.equal(F.haeuser.length, 1, liste(F));
  const [s] = F.haeuser,
    P = s.grundriss,
    l = [0, 1].map(i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])).sort((a, b) => a - b);
  assert.equal(P.length, 4);
  nah(P.reduce((a, p) => a + p[0], 0) / 4, 4, 0.3, 'x');
  nah(P.reduce((a, p) => a + p[1], 0) / 4, 6, 0.3, 'y');
  nah(l[0], 3, 0.5, 'depth');
  nah(l[1], 4, 0.5, 'width');
  const w = [0, 1, 2, 3].map(i => (Math.atan2(P[(i + 1) % 4][1] - P[i][1], P[(i + 1) % 4][0] - P[i][0]) * 180) / Math.PI); // prettier-ignore
  assert.ok(
    w.some(v => Math.abs(((((v - 25) % 90) + 135) % 90) - 45) < 6),
    'its direction: ' + w
  );
  assert.ok(s.first >= 2.3 && s.first <= 2.8 && s.traufe >= 2 && s.traufe <= s.first, liste(s));
  assert.equal(F.baeume.length, 1, 'and no tree on it: ' + liste(F.baeume));
});

test('a small hut with a steep roof is a shed and no tree, a van is at most an unsure one', () => {
  const F = finde(boden().dach(4, 6, 4, 3, 2, 3.9, 70).dach(-6, -6, 5.2, 1.9, 2.2, 2.3, 10));
  assert.deepEqual([F.baeume, F.hecken], [[], []], liste(F));
  const [s, w] = F.haeuser.sort((a, b) => b.sicher - a.sicher);
  assert.ok(s && Math.hypot(s.grundriss[0][0] / 2 + s.grundriss[2][0] / 2 - 4, s.grundriss[0][1] / 2 + s.grundriss[2][1] / 2 - 6) < 0.4, liste(F)); // prettier-ignore
  assert.ok(s.first > 3.4 && s.traufe < 2.8 && s.dach !== 'flach', liste(s));
  assert.ok(!w || w.sicher < 0.5, liste(w));
});

test('what grows beside a small hut does not make it wider', () => {
  const F = finde(boden().dach(5, 5, 3, 2.5, 2, 2.7, 20).laub(7.3, 4.6, 1.1, 2.6));
  assert.equal(F.haeuser.length, 1, liste(F));
  const P = F.haeuser[0].grundriss,
    l = [0, 1].map(i => Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
  nah(Math.max(...l), 3, 0.2, 'width');
  nah(Math.min(...l), 2.5, 0.2, 'depth');
  nah((P[0][0] + P[2][0]) / 2, 5, 0.1, 'x');
});

test('a roof that reaches further than the map says is no row of trees', () => {
  const F = finde(boden().dach(0, 0, 20, 12, 5, 7), { haeuser: [{ grundriss: [[-10, -4], [10, -4], [10, 6], [-10, 6]] }] }); // prettier-ignore
  assert.deepEqual([F.baeume, F.hecken], [[], []], liste(F));
});

test('a shed the map knows is not found a second time, and one next door is not mine', () => {
  const F = finde(boden().dach(4, 6, 4, 3, 2.3, 2.6).dach(18, 0, 4, 3, 2.3, 2.6), { haeuser: [{ grundriss: [[2, 4.5], [6, 4.5], [6, 7.5], [2, 7.5]] }] }); // prettier-ignore
  assert.deepEqual(F, { baeume: [], haeuser: [], hecken: [] });
});

test('a car, a table, a heap of gravel are nothing that grows', () => {
  const A = boden().dach(-5, 0, 4.6, 1.8, 1.45, 1.5, 10).dach(5, 5, 1.6, 0.8, 0.75, 0.75);
  const { b, m, x0, y1, H } = A.R;
  H.forEach((v, i) => {
    const d = Math.hypot(x0 + ((i % b) + 0.5) * m - 6, y1 - (((i / b) | 0) + 0.5) * m + 6);
    if (d < 5) H[i] = 3 * Math.cos((d / 5) * (Math.PI / 2)) ** 2;
  });
  const F = finde(A);
  assert.deepEqual([F.baeume, F.hecken], [[], []], liste(F));
});

test('taller than the picture can say: a tree is told from a roof all the same', () => {
  const F = finde(boden(60, 40, 0.25, 14.96).laub(-14, 0, 6, 22).dach(12, 0, 20, 14, 19, 19)); // (no outline: a new house)
  assert.equal(F.baeume.length, 1, liste(F.baeume));
  const k = baumBei(F, -14, 0, 1.2);
  assert.ok(k.offen, 'its height is not known');
  assert.ok(k.orte.length > 1 && k.orte.every(p => Math.hypot(p[0] + 14, p[1]) < 5), 'where to ask: ' + liste(k.orte));
});

test('a hedge is a line with a width and a height, and no row of trees', () => {
  const F = finde(boden().hecke([-14, -14.5], [2, -13], 1, 1.8));
  assert.equal(F.hecken.length, 1, liste(F));
  const [q] = F.hecken,
    E = q.linie.slice().sort((a, b) => a[0] - b[0]);
  assert.equal(E.length, 2);
  [[-14, -14.5], [2, -13]].forEach((p, i) => assert.ok(Math.hypot(E[i][0] - p[0], E[i][1] - p[1]) < 0.7, liste(E))); // prettier-ignore
  nah(q.breite, 1, 0.3, 'width');
  nah(q.hoehe, 1.7, 0.2, 'height');
  assert.ok(q.sicher >= 0.6);
  assert.deepEqual(F.baeume, []);
});

test('round a corner it stays one hedge', () => {
  const F = finde(boden().hecke([-14, -14], [6, -14], 1.2, 1.6).hecke([-14, -14], [-14, 3], 1.2, 1.6));
  assert.equal(F.hecken.length, 1, liste(F));
  const P = F.hecken[0].linie;
  assert.equal(P.length, 3, liste(P));
  assert.ok(Math.hypot(P[1][0] + 14, P[1][1] + 14) < 0.7, liste(P));
});

test('a tree that stands in a hedge does not cut it in two', () => {
  const F = finde(boden().hecke([-13, 14], [13, 14], 1, 1.7).laub(2, 13, 2.6, 7));
  assert.equal(F.hecken.length, 1, liste(F.hecken));
  nah(Math.abs(F.hecken[0].linie[0][0] - F.hecken[0].linie.at(-1)[0]), 26, 1.5, 'length');
  assert.equal(F.baeume.length, 1, liste(F.baeume));
  baumBei(F, 2, 13, 1.2);
});

test('the rim of a roof is no hedge, nor is a single fence board', () => {
  const F = finde(boden().dach(0, 0, 12, 8, 3, 6).hecke([-14, 12], [14, 12], 0.25, 1.8));
  assert.deepEqual(F.hecken, [], liste(F));
});

test('what is not known is not there', () => {
  const A = boden().laub(5, 5, 3, 8);
  for (let i = 0; i < A.R.H.length; i++) if (i % A.R.b < A.R.b / 2) A.R.H[i] = NaN;
  const F = finde(A);
  assert.equal(F.baeume.length, 1);
  for (const n of [NaN, 0]) assert.deepEqual(finde({ R: { ...A.R, H: A.R.H.map(() => n) } }), { baeume: [], haeuser: [], hecken: [] }); // prettier-ignore
});

test('at one metre a cell trees are still found, and a house without outline is none', () => {
  const F = finde(boden(60, 50, 1).laub(-8, 3, 4, 12).nadel(4.5, -8.5, 2.5, 10).dach(12, 10, 10, 8, 4, 8));
  assert.equal(F.baeume.length, 2, liste(F));
  nah(baumBei(F, -8, 3, 1.2).krone, 8, 2, 'crown');
  nah(baumBei(F, 4.5, -8.5, 1.2).hoehe, 10, 1.6, 'height');
});

test('one metre a cell from the laser (North Rhine-Westphalia): crowns in leaf are smooth there, and still no roofs', () => {
  const A = boden(60, 50, 1).laub(-12, 3, 6, 14, 0).laub(4, -8, 4.5, 9, 0).laub(16, 8, 5, 17, 0),
    F = finde(A);
  assert.equal(F.baeume.length, 3, liste(F));
  nah(baumBei(F, 4, -8, 1).krone, 9, 2, 'crown');
  // (out of photos everything is smooth: there it takes more to be a tree)
  assert.ok(finde({ R: { ...A.R, art: 'bild' } }).baeume.length < 3);
  for (const [first, grad] of [
    [4.4, 0],
    [5, 30],
    [6.5, 12],
    [8, 45],
    [10, 77],
  ])
    // prettier-ignore
    assert.deepEqual(finde(boden(60, 50, 1).dach(3, 2, 11, 9, 4, first, grad)).baeume, [], `a roof up to ${first} m`);
});

test('… and if its cells hold just some hit, a wide bare crown full of holes stays one tree, two side by side two', () => {
  const licht = (A, x0, y0, r, hoch, loch) =>
    A.etwas((x, y, w) => {
      const d = Math.hypot(x - x0, y - y0) / r,
        k = (w * 977) % 1;
      return d > 1 ? null : w < loch ? k * 0.3 * hoch : hoch * (0.75 + 0.25 * Math.sqrt(1 - d * d)) - k * 1.2;
    });
  for (const loch of [0.3, 0.4, 0.5]) {
    const F = finde(licht(boden(60, 50, 1), 1, 2, 8, 14, loch));
    assert.equal(F.baeume.length, 1, `${loch}: ${liste(F.baeume)}`);
    nah(baumBei(F, 1, 2, 1).krone, 16, 2.5, 'crown');
  }
  const F = finde(licht(licht(boden(60, 50, 1), -7, 0, 5, 12, 0.4), 6, 2, 6, 15, 0.4));
  assert.equal(F.baeume.length, 2, liste(F.baeume));
  baumBei(F, -7, 0, 1.2);
  baumBei(F, 6, 2, 1.2);
});

test('the neighbours’ trees are found as far as the heights reach', () => {
  const F = finde(boden(100, 100).laub(-35, 20, 4, 13).laub(10, 5, 3, 7));
  assert.equal(F.baeume.length, 2);
  baumBei(F, -35, 20);
});

test('two tall trees, crown at crown, that both reach the end of the scale: the shaded relief tells them apart', () => {
  // (side by side across the light, along it, and half way)
  for (const [x, y] of [
    [5.4, 0],
    [3.8, -3.8],
    [0, 5.4],
  ]) {
    const A = () => boden(50, 50, 0.25, 15).laub(-x, -y, 5.5, 24).laub(x, y, 5.5, 22),
      ohne = finde(A()).baeume,
      mit = finde(A().schatten());
    assert.equal(ohne.length, 1, liste(ohne));
    assert.equal(mit.baeume.length, 2, liste(mit.baeume));
    for (const s of [-1, 1]) {
      const k = baumBei(mit, s * x, s * y, 1.6);
      nah(k.krone, 10.5, 2.2, 'crown');
      assert.ok(k.offen && k.sicher >= 0.8, liste(k));
    }
  }
});

test('the relief changes nothing about what is lower', () => {
  const A = () => boden(40, 40, 0.25, 15).laub(-7, 0, 4, 11).laub(1, 0.5, 4, 9).nadel(9, -6, 3, 8);
  assert.deepEqual(finde(A().schatten()), finde(A()));
});

test('a tree that leans on a much taller one, and has no top of its own from above, is one all the same', () => {
  // (from the tall crown at the left it only goes down, 11 m to 6 m, over 9 m; a third of the hits falls through)
  const hang = (x, z) => (9.5 - 0.6 * x) * (z < 0.35 ? z : 1 - 0.1 * z),
    F = finde(
      boden(50, 50, 0.25, 15).laub(-11, 0, 9, 25).etwas((x, y, z) => (x > -4 && x < 5 && Math.abs(y) < 4.5 ? hang(x, z) : null)) // prettier-ignore
    ),
    k = F.baeume.filter(k => k.x > -2 && k.x < 4);
  assert.equal(k.length, 1, liste(F.baeume));
  assert.ok(k[0].krone > 5 && k[0].hoehe > 8 && Math.abs(k[0].y) < 1.5, liste(k));
  // the rim that its limited reach leaves of a wide crown is no tree
  assert.equal(finde(boden(50, 50).laub(0, 0, 9.5, 12)).baeume.filter(k => k.sicher >= 0.5).length, 1);
});

test('what stands at one edge of the heights has nothing to do with the other edge', () => {
  // (a slim piece at the right edge is no branch of the wide crown at the left one)
  const links = finde(boden().laub(-17.5, 3, 4, 12)).baeume,
    beide = finde(boden().laub(-17.5, 3, 4, 12).laub(19.6, 3, 0.9, 11)).baeume;
  assert.deepEqual(
    beide.filter(k => k.x < 0),
    links
  );
});

test('a mound of earth or lawn is no hedge, no tree and no shed', () => {
  // [as high as its slopes would meet, as high as it is, how steep]
  const H = [[1.5, 1.5, 0.35], [1.8, 1.4, 0.35], [2.4, 1.4, 0.35], [2, 1.8, 0.25], [2.4, 1.8, 0.35]]; // prettier-ignore
  for (const [spitze, oben, steil] of H) {
    const hang = (x, y, z) => Math.max(0, Math.min(oben, spitze - steil * Math.hypot(x - 2, y + 1))) + 0.03 * z;
    assert.deepEqual(finde(boden(50, 50).etwas((...q) => hang(...q) || null)), { baeume: [], haeuser: [], hecken: [] }, `${spitze} ${oben} ${steil}`); // prettier-ignore
  }
});

test('where to ask how tall it is: near the top, and nowhere in a gap between the twigs', () => {
  // (the crown is not the same on all sides: its top stands 3 m to the north east of its middle)
  const A = boden(50, 50, 0.25, 15).laub(0, 0, 7, 17).laub(2.1, 2.1, 5, 26, 0.45).schatten(),
    [k] = finde(A).baeume;
  assert.ok(k.offen && k.orte.length === 5, liste(k));
  for (const [x, y] of k.orte) assert.ok(A.wahr(x, y) >= 15, `a gap at ${x} ${y}: ${A.wahr(x, y)}`);
  assert.ok(Math.max(...k.orte.map(p => A.wahr(...p))) > 24.5, liste(k.orte.map(p => [...p, A.wahr(...p)])));
  k.orte.forEach((p, i) => k.orte.slice(0, i).forEach(q => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) >= 1)));
});
