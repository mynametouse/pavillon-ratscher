// V53: the two floodlights beside what is built after dark (gg/gg_schau_licht_rein.js): on free ground, in nobody's way, at two sides, with nothing between them and the work
import test from 'node:test';
import assert from 'node:assert/strict';
const { GGSCHREIN: R } = await import('../../src/gg/gg_schau_rein.js'),
  { GGSLREIN: L } = await import('../../src/gg/gg_schau_licht_rein.js');
// a plain frame of w × d metres with a stack of boards
function platz(w, d, frei = () => true) {
  const teile = [],
    ids = [];
  const dazu = (id, a, name, lager) => (ids.push(id), teile.push({ id, name, kg: 12, lager, p: [{ t: 'box', m: 'holz', a }] }));
  for (const x of [-w / 2, 0, w / 2]) for (const y of [-d / 2, d / 2]) dazu(`pf-${x}-${y}`, [x - 0.07, x + 0.07, y - 0.07, y + 0.07, 0, 2.5], 'Pfosten', 'holz');
  for (let i = 0; i < 12; i++) dazu(`brett-${i}`, [-w / 2, w / 2, -d / 2 + (i * d) / 12, -d / 2 + ((i + 1) * d) / 12, 2.5, 2.53], 'Brett', 'bretter');
  const W = { teile, schritte: [{ id: 'a', titel: 'a', setzt: ids, griffe: ids.map((teil, i) => ({ wer: i % 2, art: 'setzen', teil, an: [0, 0, 1], n: [0, 1], dauer: 2, zeit: i })) }] };
  return R.plane(W, { leute: 4, frei });
}
const weg = (P, [x, y]) => Math.hypot(Math.max(P.bauH[0] - x, 0, x - P.bauH[1]), Math.max(P.bauH[2] - y, 0, y - P.bauH[3])),
  mitte = P => [(P.bauH[0] + P.bauH[1]) / 2, (P.bauH[2] + P.bauH[3]) / 2];
const leer = (P, [x, y], r) => {
  for (let u = -r; u <= r; u += 0.1)
    for (let v = -r; v <= r; v += 0.1) {
      const k = R.zelle(P.G, x + u, y + v);
      if (k < 0 || P.G.welt[k] || P.G.lager[k]) return false;
    }
  return true;
};
test('two of them, at opposite sides, two metres off, on free ground', () => {
  for (const [w, d] of [[2, 2], [4, 3], [11, 5.5], [6, 12]]) {
    const P = platz(w, d),
      O = L.plaetze(P),
      m = mitte(P);
    assert.equal(O.length, 2, `${w} × ${d}`);
    for (const o of O) {
      assert.ok(weg(P, o) >= 0.9 && weg(P, o) < 4.7, `${w} × ${d}: ${weg(P, o)} m`);
      assert.ok(leer(P, o, 0.35), 'nothing lies there');
      for (const h of P.heim) assert.ok(Math.hypot(h.x - o[0], h.y - o[1]) > 0.8, 'nobody waits there');
    }
    const [a, b] = O.map(o => [o[0] - m[0], o[1] - m[1]]);
    assert.ok(a[0] * b[0] + a[1] * b[1] < 0, `${w} × ${d}: from two sides`);
  }
});
test('not behind a house, not in a bush', () => {
  const P = platz(8, 5),
    haus = [5.5, 10, -4, 4, 0, 3],
    busch = [-8, -4.2, 2.6, 6.4, 0, 2.4, 1];
  const O = L.plaetze(P, [haus, busch]);
  assert.equal(O.length, 2);
  for (const o of O) {
    assert.ok(Math.hypot(o[0] + 6.1, o[1] - 4.5) > 1.9, 'not in the bush');
    assert.ok(!(o[0] > 5.5 && Math.abs(o[1]) < 4), 'not on the other side of the house');
  }
});
test('from one film to the next they stay, as long as nothing lies there now', () => {
  const P = platz(6, 4),
    O = L.plaetze(P);
  assert.deepEqual(L.plaetze(P, [], 2, O), O);
  // … one of them is in the way now: the other one stays
  const k = R.zelle(P.G, O[0][0], O[0][1]);
  P.G.lager[k] = 1;
  const N = L.plaetze(P, [], 2, O);
  assert.deepEqual(N[0], O[1]);
  assert.ok(N.length === 2 && Math.hypot(N[1][0] - O[0][0], N[1][1] - O[0][1]) > 0.3);
});
test('people go round them, and where there is no room there is none', () => {
  const P = platz(5, 3),
    O = L.plaetze(P);
  L.sperre(P, O);
  for (const o of O) assert.equal(P.G.lager[R.zelle(P.G, o[0], o[1])], 1);
  assert.deepEqual(L.plaetze(platz(5, 3, () => false)), []);
});
