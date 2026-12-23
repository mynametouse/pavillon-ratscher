// natur-pfade: the grid of the feet, forgetting, the lines in it, the ways one would take (viz3/src/gg/gg_pfade_rein.js – pure)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GGPFREIN as R } from '../../src/gg/gg_pfade_rein.js';

const BOX = [-14, 18, -47, 41];
const lauf = (G, P, n = 1, zick = 0.08) => {
  for (let k = 0; k < n; k++)
    for (let i = 1; i < P.length; i++) {
      const f = j => [P[j][0] + zick * Math.sin(j * 1.7 + k * 2.1), P[j][1] + zick * Math.cos(j * 1.3 + k)];
      const [a, b] = [f(i - 1), f(i)];
      R.tritt(G, ...a, ...b);
    }
};
const bogen = Array.from({ length: 61 }, (_, i) => [-6 + i * 0.2, 4 + 2.5 * Math.sin(i / 14)]);

test('one pass counts one, whatever the size of the steps', () => {
  for (const s of [0.03, 0.2, 0.7]) {
    const G = R.gitter(BOX);
    for (let x = 0; x + s <= 6.01; x += s) R.tritt(G, x, 0.1, x + s, 0.1);
    assert.ok(Math.abs(R.wert(G, 3, 0.1) - 1) < 0.12, `${s}: ${R.wert(G, 3, 0.1)}`);
    assert.ok(R.wert(G, 3, 1) < 0.01);
  }
});
test('a jump of the view is no step', () => {
  const G = R.gitter(BOX);
  assert.equal(R.tritt(G, 0, 0, 9, 0), false);
  assert.equal(Math.max(...G.w), 0);
});
test('5, 20, 60 passes: seen, thin, earth', () => {
  assert.ok(R.tret(5) > 0.1 && R.tret(5) < 0.16);
  assert.ok(R.tret(20) > 0.35 && R.tret(20) < 0.5);
  assert.ok(R.tret(60) > 0.75);
});
test('the grass comes back in weeks, faster in May, not in winter; earth more slowly', () => {
  const nach = (w, tage, doy) => {
    const G = R.gitter(BOX);
    G.w[1000] = w;
    R.vergiss(G, tage, doy);
    return G.w[1000] / w;
  };
  assert.ok(nach(5, 21, 135) < 0.35);
  assert.ok(nach(5, 21, 200) > 0.4 && nach(5, 21, 200) < 0.65);
  assert.ok(nach(5, 21, 10) > 0.95);
  assert.ok(nach(150, 21, 135) > nach(5, 21, 135) + 0.1);
});
test('bent blades stand again after a minute and a half', () => {
  const G = R.gitter(BOX);
  lauf(G, bogen);
  assert.ok(G.krumm.size > 50);
  R.richte(G, 10);
  assert.ok(G.krumm.size > 50);
  for (let i = 0; i < 8; i++) R.richte(G, 10);
  assert.equal(G.krumm.size, 0);
});
test('kept small and read back, also into another box; nonsense is refused', () => {
  const G = R.gitter(BOX);
  for (let k = 0; k < 9; k++)
    lauf(
      G,
      Array.from({ length: 300 }, (_, i) => [-13 + k * 3.4 + Math.sin(i / 9), -46 + i * 0.29]),
      10 + k * 9
    );
  const s = R.sichern(G);
  assert.ok(JSON.stringify(s).length < 40000, 'size ' + JSON.stringify(s).length);
  const H = R.gitter([-20, 20, -50, 45]);
  assert.ok(R.laden(H, JSON.parse(JSON.stringify(s))));
  let n = 0;
  for (const [x, y] of [
    [-13, -46],
    [0.6, 10],
    [4, 20],
    [-9.6, 0],
  ]) {
    const a = R.wert(G, x, y),
      b = R.wert(H, x, y);
    assert.ok(Math.abs(a - b) < 0.5 + 0.03 * a, `${a} ${b}`);
    n += a;
  }
  assert.ok(n > 5);
  for (const x of [null, {}, { v: 1, c: 0.2 }, { ...s, d: '§§' }, { ...s, nx: 1e9 }])
    assert.equal(R.laden(R.gitter(BOX), x), false);
});
test('full of feet it still fits', () => {
  const G = R.gitter(BOX);
  for (let z = 0; z < G.w.length; z++) G.w[z] = (z * 7919) % 180;
  assert.ok(JSON.stringify(R.sichern(G)).length < 40000);
});
test('the line lies where one walked', () => {
  const G = R.gitter(BOX);
  lauf(G, bogen, 40);
  const L = R.linien(G);
  assert.equal(L.length, 1);
  assert.ok(Math.abs(L[0].lang - R.lang(bogen)) < 1.2, `${L[0].lang} ${R.lang(bogen)}`);
  for (const p of L[0].P) assert.ok(R.abst(bogen, p[0], p[1], false) < 0.2);
  assert.ok(L[0].breit > 0.3 && L[0].breit < 1);
});
test('a fork gives a line and its branch; a few steps give nothing', () => {
  const G = R.gitter(BOX);
  lauf(G, bogen, 40);
  lauf(
    G,
    Array.from({ length: 30 }, (_, i) => [0 + i * 0.05, 6.4 - i * 0.25]),
    30
  );
  const L = R.linien(G);
  assert.equal(L.length, 2);
  assert.equal(L.filter(l => l.ast).length, 1);
  const H = R.gitter(BOX);
  lauf(H, bogen, 4);
  assert.equal(R.linien(H).length, 0);
});
const S = {
  grenze: [
    [-12, -20],
    [14, -20],
    [14, 20],
    [-12, 20],
  ],
  fest: [
    [
      [-3, -2],
      [5, -2],
      [5, 3],
      [-3, 3],
    ],
  ],
  beete: [
    [
      [6, 6],
      [10, 6],
      [10, 9],
      [6, 9],
    ],
  ],
  baeume: [[-6, 8, 2, 7]],
  ziele: [
    { id: 'tor', art: 'tor', x: 1, y: 19 },
    { id: 'haus', art: 'haus', x: 1, y: 3.6 },
    { id: 'laube', art: 'haus', x: 0, y: -15 },
    { id: 'beet', art: 'beet', x: 8, y: 9.5 },
  ],
};
test('ways round the house, beside the bed, never through a wall', () => {
  const L = R.laeufe(S);
  assert.ok(L.length >= 5);
  assert.equal(L[0].von + L[0].nach, 'torhaus');
  for (const l of L)
    for (const [x, y] of l.P) {
      assert.ok(R.inPoly(S.grenze, x, y));
      assert.ok(!R.inPoly(S.fest[0], x, y), `${l.von}–${l.nach} ${x} ${y}`);
      if (l.von !== 'beet' && l.nach !== 'beet') assert.ok(!R.inPoly(S.beete[0], x, y));
    }
  const um = L.find(l => l.von === 'haus' && l.nach === 'laube');
  assert.ok(um.umweg > 1.05 && um.umweg < 1.6 && um.komfort < 0.95, JSON.stringify([um.umweg, um.komfort]));
  const N = R.netz(L, [-13, 15, -21, 21]);
  assert.ok(N.length >= 3 && N.length <= 9, 'network ' + N.length);
});
