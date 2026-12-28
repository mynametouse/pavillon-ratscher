// what the ready-made gardens are told about a property (src/grund/entwuerfe/entw_lage.js → grund_ideen.js): which door leads into the garden, what is paved today, where the
// ground is not level – on five invented properties that could not be more different
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ENTWHANG,
  ENTWLAGE,
  ENTWMUSTER,
  ENTWPRUEF,
  GBFORM,
  GBIDEEN,
  GBREGELN,
  GRUND,
  grundstueck,
  ideenOrt,
} from './planer_entwuerfe_hilfe.mjs';
const NAMEN = Object.keys(ENTWMUSTER.ORTE);

test('five properties: row of houses, slope, farmyard, L with a pond, allotment', () => {
  assert.deepEqual(NAMEN.sort(), ['hof', 'klein', 'reihe', 'steil', 'teich']);
  for (const n of NAMEN) assert.deepEqual(GRUND.lies(ENTWMUSTER.ORTE[n].paket()).hinweise, [], n);
});
test('the first door is the one from the main house into the garden, not that of a shed or a garage', () => {
  for (const n of NAMEN) {
    const p = grundstueck(n),
      [t] = ideenOrt(p).doors;
    assert.equal(p.bestand.find(d => d.id === t.key).funktion, n === 'klein' ? 'laube' : 'wohnhaus', `${n}: ${t.key}`);
    if (n === 'reihe') assert.equal(t.y, 1.5, 'the row house: at its back, where the garden is, not at the street');
    assert.ok(Number.isFinite(t.az), n + ': where it looks');
  }
});
test('what is paved today: the terrace of the allotment, the yard of the farm, ways with their width', () => {
  const S = Object.fromEntries(NAMEN.map(n => [n, ideenOrt(grundstueck(n))]));
  assert.deepEqual(S.klein.belag.map(b => b.art), ['terrasse']); // prettier-ignore
  assert.deepEqual(S.hof.belag.map(b => b.art), ['hof']); // prettier-ignore
  assert.deepEqual(S.reihe.belag, []);
  assert.ok(
    S.hof.wege.some(w => w.b === 3),
    'the drive is three metres wide'
  );
  for (const n of NAMEN) assert.equal(S[n].wege.length, S[n].paths.length, n);
});
test('on a yard or a way of today nothing new is planted or built: the raster of the generator knows it', () => {
  const site = ideenOrt(grundstueck('hof')),
    L = GBIDEEN.lies(site),
    WEG = 4;
  let da = 0;
  for (let k = 0; k < L.n; k++) {
    const q = [L.cx(k), L.cy(k)];
    if (!L.inn[k] || !site.belag.some(b => GBREGELN.inP(q, b.P)) || site.buildings.some(b => GBREGELN.inP(q, b.foot)))
      continue;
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
test('a brook is near where a brook runs; a pond is none', () => {
  const p = grundstueck('teich'),
    b = { id: 'w9', typ: 'wasser', art: 'bach', linie: [[-30, 10], [30, 10]], breite: 2 }; // prettier-ignore
  assert.ok(ENTWLAGE.bach(p)(-6, -8) > 1000, 'the pond');
  assert.equal(ENTWLAGE.bach({ ...p, umgebung: { ...p.umgebung, wasser: [b] } })(0, 5), 4);
  assert.equal(ENTWLAGE.bach({ ...p, bestand: [...p.bestand, b] })(0, 10.5), 0);
  const fluss = { id: 'w8', typ: 'wasser', art: 'fluss', umriss: [[-30, 30], [30, 30], [30, 40], [-30, 40]] }; // prettier-ignore
  assert.equal(ENTWLAGE.bach({ ...p, bestand: [fluss] })(0, 22), 8);
});
test('level ground under a place on a slope: larger all round, square where the place is square, whichever way it is drawn', () => {
  const site = ideenOrt(grundstueck('steil')),
    a = 0.35,
    // 5 by 3.4 metres, askew, where the garden is widest
    weit = p =>
      Math.min(GBFORM.abstand(site.boundary, ...p), ...site.buildings.map(b => -GBFORM.abstand(b.foot, ...p))),
    K = GBFORM.kasten(site.boundary);
  let m = [0, 0];
  for (let x = K[0]; x < K[1]; x++) for (let y = K[2]; y < K[3]; y++) if (weit([x, y]) > weit(m)) m = [x, y];
  assert.ok(weit(m) > 4.2);
  const P = [[-2.5, -1.7], [2.5, -1.7], [2.5, 1.7], [-2.5, 1.7]].map(([x, y]) => [m[0] + x * Math.cos(a) - y * Math.sin(a), m[1] + x * Math.sin(a) + y * Math.cos(a)]); // prettier-ignore
  for (const Q of [P, [...P].reverse()]) {
    const e = GBFORM.legen(Q.map(p => [...p, 1]), { zu: true, az: 90 }), // prettier-ignore
      E = ENTWHANG.ebenen([{ typ: 'platz-frei', x: e.x, y: e.y, az: e.az, o: e.o, st: 'sitz' }], site, GBIDEEN.bau);
    assert.equal(E.length, 1);
    const U = GBFORM.welt(E[0], GBFORM.umriss(E[0].o.f));
    for (const p of P)
      assert.ok(GBFORM.abstand(U, ...p) > 0.2, 'the corner lies on level ground: ' + GBFORM.abstand(U, ...p));
    assert.ok(
      Math.abs(GBFORM.inhalt(U) - 5.7 * 4.1) < 0.6,
      `${GBFORM.inhalt(U).toFixed(1)} m² of level ground instead of ${(5.7 * 4.1).toFixed(1)}`
    );
  }
});
test('the check knows the whole of a way that turns a corner, and the old bench of the scenes as a seat', () => {
  const site = { ...ideenOrt(grundstueck('reihe')), boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], buildings: [], doors: [], belag: [], wege: [{ L: [[-5, -5], [5, -5], [5, 5]], b: 4 }] }, // prettier-ignore
    e = GBFORM.legen([[1, -7, 1], [6.8, -7, 1], [6.8, -6.5, 1], [1, -6.5, 1]], { zu: true, az: 90 }), // prettier-ignore
    F = ENTWPRUEF.pruefe(
      { items: [{ typ: 'beet-frei', x: e.x, y: e.y, az: e.az, o: e.o, st: 'beet' }], pflanzen: [] },
      site,
      { bau: GBIDEEN.bau }
    ).fehler;
  assert.equal(F.filter(f => f.art === 'belag').length, 1, 'a bed along the outer edge of the bend');
  assert.ok(ENTWPRUEF.sitz({ typ: 'ding', o: { moebel: [{ d: 'sz-gartenbank' }] } }, GBIDEEN.dinge));
});
