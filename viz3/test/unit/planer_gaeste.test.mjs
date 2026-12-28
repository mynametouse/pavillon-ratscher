// guests on any property: they come, they celebrate, they go again – on small and large plots, level and steep ones, behind a row house and in a yard (docs/planer/gaeste.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBGAESTE as R } from '../../src/gbau/gb_gaeste_rein.js';
import { lade, schau, welt } from './planer_gaeste_hilfe.mjs';
const FESTE = Object.keys(R.FESTE);
const probe = (name, fest, n) => {
  const L = lade(welt(name).W, fest, n);
  assert.deepEqual(schau(L), [], `${name}, ${fest} für ${n}`);
  return L;
};
test('every occasion on the plots everybody knows: all of them come and go, nobody walks through a wall or into another', () => {
  ['eben', 'hang', 'l-form', 'reihe', 'steil', 'hof', 'teich', 'klein'].forEach((name, i) => {
    for (const j of [0, 3, 6]) {
      const L = probe(name, FESTE[(i + j) % 9], [4, 8, 12, 2][(i + j) % 4]);
      assert.ok(L.P0.tisch, name + ': ein Tisch');
    }
  });
});
test('… and on invented ones, as they come', () => {
  let hungrig = 0,
    alle = 0;
  for (let i = 1; i <= 27; i++) {
    const { F } = probe(i, FESTE[i % 9], [8, 4, 12, 2][i % 4]);
    if (F.D.einzeln) continue;
    alle += F.n;
    hungrig += F.G.filter(a => !a.gegessen).length;
  }
  assert.ok(hungrig <= alle * 0.06, `${hungrig} von ${alle} gingen hungrig`);
});
test('where the garden has no seat yet the house has chairs: in a round, everybody can get to his', () => {
  const { W } = welt('eben'),
    L = lade(W, 'kaffee', 8);
  assert.equal(L.P0.stuehle.length, 6);
  assert.ok(L.N.sitze.filter(s => s.stuhl).every(s => s.zuP));
  const [x, y] = L.P0.m;
  for (const q of L.P0.stuehle) assert.ok(Math.abs(Math.hypot(q.x - x, q.y - y) - 1.4) < 0.01);
  assert.ok(Math.hypot(L.P0.tisch.x - x, L.P0.tisch.y - y) > 2.3, 'der Tisch steht neben der Runde');
  // four seats of its own: two more for six guests, none for four
  const S = [0, 1, 2, 3].map(i => ({ x: -2 + (i % 2) * 1.6, y: 1 + (i >> 1) * 1.6, yaw: i < 2 ? 0 : 180 }));
  assert.equal(lade(welt('eben', { sitze: S }).W, 'kaffee', 6).P0.stuehle.length, 2);
  assert.equal(lade(welt('eben', { sitze: S }).W, 'kaffee', 4).P0.stuehle.length, 0);
});
test('children sit in the back and get out at the kerb', () => {
  const { W } = welt('eben'),
    { F } = lade(W, 'kinder', 8),
    A = F.autos.filter(q => !q.rad && q.sitze);
  assert.ok(A.length > 1);
  for (const q of A)
    q.leute.forEach((i, k) =>
      F.G[i].kind ? assert.ok(q.sitze[k] > 1) : assert.ok(q.sitze[k] < 2 || q.leute.length > 3)
    );
});
test('a shower: whoever has no roof runs into the house', () => {
  const { W } = welt('eben'),
    L = lade(W, 'grill', 8, { schauer: R.FESTE.grill.von + 100 });
  assert.deepEqual(schau(L), []);
  assert.ok(L.F.mess.regen.haus > 3, `${L.F.mess.regen.haus} im Haus`);
});
