// what the ready-made gardens are told about a property (src/grund/entwuerfe/entw_lage.js → grund_ideen.js): which door leads into the garden, what is paved today, where the
// ground is not level – on five invented properties that could not be more different
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTWMUSTER, GBIDEEN, GBREGELN, GRUND, grundstueck, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const NAMEN = Object.keys(ENTWMUSTER.ORTE);

test('five properties: row of houses, slope, farmyard, L with a pond, allotment', () => {
  assert.deepEqual(NAMEN.sort(), ['hof', 'klein', 'reihe', 'steil', 'teich']);
  for (const n of NAMEN) assert.deepEqual(GRUND.lies(ENTWMUSTER.ORTE[n].paket()).hinweise, [], n);
});
test('the first door is the one from the main house into the garden, not that of a shed or a garage', () => {
  for (const n of NAMEN) {
    const p = grundstueck(n),
      [t] = ideenOrt(p).doors,
      haupt = p.bestand.filter(d => d.typ === 'haus').sort((a, b) => Math.abs(GRUND.inhalt(b.grundriss)) - Math.abs(GRUND.inhalt(a.grundriss)));
    assert.equal(p.bestand.find(d => d.id === t.key).funktion, n === 'klein' ? 'laube' : 'wohnhaus', `${n}: ${t.key}`);
    if (n === 'reihe') assert.ok(t.y > haupt[0].grundriss[2][1] - 0.5, 'the row house: on the garden side');
    assert.ok(Number.isFinite(t.az), n + ': where it looks');
  }
});
test('what is paved today: the terrace of the allotment, the yard of the farm, ways with their width', () => {
  const S = Object.fromEntries(NAMEN.map(n => [n, ideenOrt(grundstueck(n))]));
  assert.deepEqual(S.klein.belag.map(b => b.art), ['terrasse']); // prettier-ignore
  assert.deepEqual(S.hof.belag.map(b => b.art), ['hof']); // prettier-ignore
  assert.deepEqual(S.reihe.belag, []);
  assert.ok(S.hof.wege.some(w => w.b === 3), 'the drive is three metres wide');
  for (const n of NAMEN) assert.equal(S[n].wege.length, S[n].paths.length, n);
});
test('on a yard or a way of today nothing new is planted or built: the raster of the generator knows it', () => {
  const site = ideenOrt(grundstueck('hof')),
    L = GBIDEEN.lies(site),
    WEG = 4;
  let da = 0;
  for (let k = 0; k < L.n; k++) {
    const q = [L.cx(k), L.cy(k)];
    if (!L.inn[k] || !site.belag.some(b => GBREGELN.inP(q, b.P)) || site.buildings.some(b => GBREGELN.inP(q, b.foot))) continue;
    da++;
    assert.ok(L.blk[k] & WEG, 'the yard at ' + q);
  }
  assert.ok(da > 100, 'cells of the yard: ' + da);
});
test('the slope comes along as heights, a level property needs none', () => {
  const s = ideenOrt(grundstueck('steil'));
  assert.ok(s.boden && s.boden.z.length === s.boden.nx * s.boden.ny && s.boden.z.length < 20000);
  assert.equal(ideenOrt(grundstueck('reihe')).boden, null);
});
test('all of it may be sent to the worker', () => {
  for (const n of NAMEN) {
    const s = ideenOrt(grundstueck(n));
    assert.deepEqual(structuredClone(s), s, n);
  }
});
