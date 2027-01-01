// what stands along the border (src/grund/baeume/ringsum_rein.js), and the one question about it in the list of the finds (funde_rein.js: Z.ringsum, Z.wird)
//   node --test viz3/test/unit/planer_ringsum.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { RINGSUM as R } from '../../src/grund/baeume/ringsum_rein.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';
import { BAULUECKE } from '../../src/grund/bau/bau_luecke.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
const QUADRAT = [[0, 0], [20, 0], [20, 30], [0, 30]], // prettier-ignore
  laenge = L => GBFORM.laenge(L),
  drin = (P, q) => GBFORM.drin(P, q[0], q[1]);
const paket = (G, bestand = [], mehr = {}) => ({ v: 1, id: 'g', name: 'G', ort: { lat: 50, lon: 10, hoehe: 0 }, grenze: G, bestand, quellen: [], ...mehr }); // prettier-ignore

test('the sides of a border: a corner parts two, a bend does not', () => {
  assert.deepEqual(R.seiten(QUADRAT).map(s => s.laenge), [20, 30, 20, 30]); // prettier-ignore
  // a street that bends: nine points on an arc are one side
  const bogen = Array.from({ length: 9 }, (_, i) => [20 + 6 * Math.sin((i / 8) * Math.PI), (30 * i) / 8]),
    S = R.seiten([[0, 0], ...bogen, [0, 30]]); // prettier-ignore
  assert.equal(S.length, 4);
  assert.equal(S[1].linie.length, 9);
  // the ring may begin in the middle of a side
  const T = R.seiten([[10, 0], [20, 0], [20, 30], [0, 30], [0, 0]]); // prettier-ignore
  assert.deepEqual(T.map(s => s.laenge).sort((a, b) => a - b), [20, 20, 30, 30]); // prettier-ignore
  // a round one has a single side, and it closes
  const rund = Array.from({ length: 40 }, (_, i) => [10 * Math.cos((i * Math.PI) / 20), 10 * Math.sin((i * Math.PI) / 20)]), // prettier-ignore
    [k] = R.seiten(rund);
  assert.equal(R.seiten(rund).length, 1);
  assert.deepEqual(k.linie[0], k.linie.at(-1));
});

test('what stands along a side: its hedge, also the neighbour’s; not what only comes near', () => {
  const [unten, rechts] = R.seiten(QUADRAT).map(s => s.linie);
  assert.deepEqual(R.steht(unten, []), { art: '', anteil: 0 });
  assert.equal(R.steht(unten, [{ typ: 'hecke', breite: 1, linie: [[0, -0.8], [20, -0.6]] }]).art, 'hecke'); // prettier-ignore
  assert.equal(R.steht(unten, [{ typ: 'zaun', linie: [[1, 0.2], [19, 0.1]] }]).anteil > 0.9, true); // prettier-ignore
  // half of it
  const halb = R.steht(unten, [{ typ: 'zaun', linie: [[0, 0], [10, 0]] }]).anteil; // prettier-ignore
  assert.ok(halb > 0.4 && halb < 0.7, halb);
  // the hedge of the side beside it, one across, and a path along it do not count
  assert.equal(R.steht(unten, [{ typ: 'hecke', breite: 0.8, linie: rechts }]).anteil < 0.1, true);
  assert.equal(R.steht(unten, [{ typ: 'hecke', breite: 0.8, linie: [[10, -5], [10, 12]] }]).anteil, 0); // prettier-ignore
  assert.equal(R.steht(unten, [{ typ: 'weg', breite: 1.2, linie: unten }]).anteil, 0);
  // a house built onto the border is its wall there; a row of shrubs closes a side, a large tree does not
  assert.equal(R.steht(unten, [{ typ: 'haus', grundriss: [[0, 0], [18, 0], [18, 9], [0, 9]] }]).art, 'haus'); // prettier-ignore
  assert.equal(R.steht(unten, Array.from({ length: 10 }, (_, i) => ({ typ: 'strauch', x: 1 + 2 * i, y: 0.6, krone: 2.2 }))).anteil > 0.8, true); // prettier-ignore
  assert.equal(R.steht(unten, [{ typ: 'baum', x: 10, y: 2, krone: 18, hoehe: 14 }]).anteil, 0);
});

test('asked where enough of the border is unknown, and only about that', () => {
  const Z = [{ typ: 'zaun', linie: [[0, 0], [20, 0], [20, 30], [0, 30]] }]; // prettier-ignore
  assert.deepEqual(R.offen(QUADRAT, []), [0, 1, 2, 3]);
  assert.deepEqual(R.offen(QUADRAT, Z), [3]);
  assert.equal(R.fragen(QUADRAT, []), true);
  assert.equal(R.fragen(QUADRAT, Z), true);
  assert.equal(R.fragen(QUADRAT, [...Z, { typ: 'hecke', breite: 0.8, linie: [[0, 30], [0, 9]] }]), false); // prettier-ignore
});

test('a hedge stands on one’s own ground and closes the corners, whichever way round the border runs', () => {
  for (const G of [QUADRAT, QUADRAT.slice().reverse()]) {
    const alle = [0, 1, 2, 3],
      H = alle.map(i => R.ding('hecke', G, i, alle));
    for (const h of H) {
      const mitte = [(h.linie[0][0] + h.linie[1][0]) / 2, (h.linie[0][1] + h.linie[1][1]) / 2];
      assert.ok(drin(G, mitte), JSON.stringify(h));
      const rand = Math.min(mitte[0], mitte[1], 20 - mitte[0], 30 - mitte[1]);
      assert.ok(Math.abs(rand - 0.4) < 1e-6, rand);
    }
    // the bands of two sides overlap in the corner: its outer point is covered by both, within a hand
    const ecke = Math.max(...H.flatMap(h => h.linie).map(q => q[0]));
    assert.ok(ecke > 19.9 && ecke <= 20 + 1e-6, ecke);
    // alone it ends where the side ends, and never beyond the border
    for (const q of R.ding('hecke', G, 1, [1]).linie) assert.ok(q[0] >= 0.39 && q[0] <= 19.61 && q[1] >= 0.39 && q[1] <= 29.61, q); // prettier-ignore
    const z = R.ding('zaun', G, 1, alle);
    assert.ok(z.linie.every(q => G.some(g => g[0] === q[0] && g[1] === q[1])));
    assert.equal(z.breite, undefined);
  }
  // an inner corner: nothing of the hedge stands on the neighbour's
  const L = [[0, 0], [30, 0], [30, 12], [14, 12], [14, 30], [0, 30]]; // prettier-ignore
  for (const i of [0, 1, 2, 3, 4, 5]) for (const q of R.ding('hecke', L, i, [0, 1, 2, 3, 4, 5]).linie) assert.ok(drin(L, q) || GBFORM.abstand?.(L, q) < 0.05, `${i} ${q}`); // prettier-ignore
});

test('the side under the pointer', () => {
  assert.equal(R.bei(QUADRAT, [10, 0.5], 1), 0);
  assert.equal(R.bei(QUADRAT, [19.6, 15], 1), 1);
  assert.equal(R.bei(QUADRAT, [10, 15], 1), null);
});

test('a hedge that runs on along the neighbours’ gardens: what of it stands at this one, and what does not', () => {
  const teile = (L, breite = 1.2, G = QUADRAT) => R.teile(G, { typ: 'hecke', linie: L, breite }).map(([l, hier]) => [hier, ...[l[0], l.at(-1)].map(p => p.map(Math.round))]); // prettier-ignore
  // 60 m along the lower side, half a metre beyond it: it is cut where the hedges of the two long sides begin
  assert.deepEqual(teile([[-20, -0.5], [40, -0.5]]), [[false, [-20, -0], [-1, -0]], [true, [-1, -0], [21, -0]], [false, [21, -0], [40, -0]]]); // prettier-ignore
  // (a notch in the border does not cut it, nor leave corners in it)
  const kerbe = [[0, 0], [8, 0], [8, 5], [11, 5], [11, 0], [20, 0], [20, 30], [0, 30]], [, [mitte, da]] = R.teile(kerbe, { typ: 'hecke', linie: [[-20, -0.5], [40, -0.5]], breite: 1.2 }); // prettier-ignore
  assert.deepEqual([da, mitte.map(p => p.map(Math.round))], [true, [[-1, -0], [21, -0]]]); // prettier-ignore
  // one that ends at the border from outside is the neighbour’s, one that goes on through the garden is here as far as it is in it
  assert.deepEqual(
    teile([
      [10, -14],
      [10, -0.3],
    ]),
    [[false, [10, -14], [10, -0]]]
  );
  assert.deepEqual(teile([[10, -14], [10, 12]]), [[false, [10, -14], [10, -1]], [true, [10, -1], [10, 12]]]); // prettier-ignore
  // one that begins at a corner and leaves is the neighbour's from its first metre on, beside a side or not
  assert.deepEqual(teile([[19.4, 30], [19, 52]]), [[false, [19, 30], [19, 52]]]); // prettier-ignore
  // round a corner of the garden: whole, in one piece. Farther out than the photo errs: the neighbour’s
  const ums = [[0.4, 29], [0.4, 0.4], [19.5, 0.4]]; // prettier-ignore
  assert.deepEqual(R.teile(QUADRAT, { typ: 'hecke', linie: ums, breite: 1 }), [[ums, true]]);
  assert.deepEqual(teile([[-3, 0], [-3, 30]]), [[false, [-3, 0], [-3, 30]]]); // prettier-ignore
  // a corner of the line stays where it is when it is cut
  const [vor, hier] = R.teile(QUADRAT, { typ: 'hecke', linie: [[-0.4, 50], [-0.4, -0.4], [12, -0.4]], breite: 1 }); // prettier-ignore
  assert.deepEqual([vor[1], hier[1], hier[0].slice(1)], [false, true, [[-0.4, -0.4], [12, -0.4]]]); // prettier-ignore
});

test('hedges are cut at the property, and nothing of them is lost at its corners', () => {
  const G = [[-10, -8], [10, -8], [10, 8], [-10, 8]], // prettier-ignore
    h = (...linie) => ({ typ: 'hecke', linie, breite: 1.2, hoehe: 1.8, sicher: 0.8, quelle: 'luftbild' }),
    lang = Q => Q.reduce((s, d) => s + laenge(d.linie), 0),
    mein = [h([-10, -7.8], [9.9, -7.8]), h([9.6, -8], [9.6, 8])]; // prettier-ignore
  // the finder has cut it at the corner already: its two pieces still meet there
  let Z = FUNDEREIN.neu(paket(G)).finde([...mein, h([9.6, 8], [9.2, 30])]); // prettier-ignore
  assert.deepEqual(Z.aussen.map(d => d.linie), [[[9.6, 8], [9.2, 30]]]); // prettier-ignore
  assert.equal(Z.dinge.length, 2);
  // the neighbours' comes in at my corner: the piece here begins where my hedge ends, and is not the same one
  const ihre = h([-34, -20], [-10.4, -8.4], [-7, -5.4]);
  Z = FUNDEREIN.neu(paket(G)).finde([...mein, ihre]);
  assert.deepEqual([Z.dinge.length, Z.aussen.length], [3, 1]);
  assert.ok(Math.abs(lang([...Z.dinge, ...Z.aussen]) - lang([...mein, ihre])) < 0.05, 'not a metre less');
  // seen twice it is one, whichever is longer
  Z = FUNDEREIN.neu(paket(G)).finde([...mein, h([-6, -7], [5, -7.2])]); // prettier-ignore
  assert.equal(Z.dinge.length, 2);
});

test('in a row of gardens the hedge along all of them is ticked, counted and stands in 3D: its piece here is this garden’s, the rest the neighbours’', () => {
  const G = [[-6, -12], [6, -12], [6, 12], [-6, 12]], // prettier-ignore
    h = (sicher, ...linie) => ({ typ: 'hecke', linie, breite: 1.2, hoehe: 1.8, sicher, quelle: 'luftbild' }),
    L = [h(0.86, [-45, -12.4], [45, -12.2]), h(0.67, [-70, 13], [70, 12.6]), h(0.85, [-6.3, -11], [-6.2, 11.5]), h(0.84, [6.1, -11], [6.2, 12]), h(0.6, [-18, -11], [-18, 11.5]), h(0.3, [18, -11], [18, 11.5])], // prettier-ignore
    vomAmt = { typ: 'zaun', linie: [[-30, -15], [30, -15]], quelle: 'osm' }, // prettier-ignore
    p = paket(G, [], { kleingarten: { name: '' }, umgebung: { radius: 60, haeuser: [], baeume: [], linien: [vomAmt] } }), // prettier-ignore
    Z = FUNDEREIN.neu(p).finde(L),
    hecken = Q => Q.filter(d => d.typ === 'hecke'),
    lang = Q => Math.round(Q.reduce((s, d) => s + laenge(d.linie), 0));
  assert.equal(Z.zaehle().hecke, 4);
  assert.deepEqual(hecken(Z.dinge).map(d => Math.round(laenge(d.linie))).sort((a, b) => a - b), [13, 14, 23, 23]); // prettier-ignore
  // nobody has measured them: as high as they may be there
  assert.deepEqual([...new Set(hecken(Z.dinge).map(d => d.hoehe))], [1.2]);
  // in 3D the neighbours’ stand as well, those that are likely; what the maps know stays
  const U = Z.paket().umgebung;
  assert.deepEqual(U.linien[0], { ...vomAmt });
  assert.equal(hecken(U.linien).length, 5);
  assert.ok(Math.abs(lang(hecken(U.linien)) + lang(hecken(Z.dinge)) - (90 + 140 + 3 * 22.7)) < 2);
  assert.equal(GRUND.lies(Z.paket()).hinweise.length, 0);
  // „Stimmt“, and looked at again later on: the same ones, none twice
  Z.ringsum('nichts', [], true);
  const spaeter = FUNDEREIN.neu(Z.paket()).finde(L);
  assert.deepEqual([hecken(spaeter.dinge).length, hecken(spaeter.paket().umgebung.linien).length], [4, 5]);
  // without a photo this time nothing is lost either
  assert.equal(hecken(FUNDEREIN.neu(Z.paket()).paket().umgebung.linien).length, 5);
  // taken away it stays away, and the neighbours keep theirs
  const vorn = hecken(Z.dinge).find(d => d.linie.every(q => q[1] < -11));
  Z.weg(vorn.id);
  Z.finde(L);
  assert.deepEqual([hecken(Z.dinge).length, hecken(Z.paket().umgebung.linien).length], [3, 5]);
  // (also one that was taken away as a whole, before hedges were cut at the garden)
  const frueher = mehr => FUNDEREIN.neu(paket(QUADRAT, [], mehr)).finde([h(0.9, [0, -0.5], [28, -0.5])]);
  assert.deepEqual([frueher({}), frueher({ entfernt: [{ typ: 'hecke', x: 14, y: -0.5 }] })].map(Q => hecken(Q.dinge).length), [1, 0]); // prettier-ignore
});

test('the answer: one step, a line for each side, and nobody is asked twice', () => {
  const Z = FUNDEREIN.neu(paket(QUADRAT));
  assert.equal(Z.gefragt, false);
  assert.equal(Z.paket().ringsum, undefined);
  const ids = Z.ringsum('hecke', R.offen(QUADRAT, Z.dinge));
  assert.equal(ids.length, 4);
  assert.deepEqual(Z.dinge.map(d => [d.typ, d.hoehe, d.breite, d.quelle, d.sicher]), Array(4).fill(['hecke', 1.8, 0.8, 'hand', 1])); // prettier-ignore
  assert.equal(new Set(Z.dinge.map(d => d.id)).size, 4);
  assert.equal(R.fragen(QUADRAT, Z.dinge), false);
  // one side is a fence: its hedge goes
  Z.ringsum('zaun', [1]);
  assert.deepEqual(Z.dinge.map(d => d.typ).sort(), ['hecke', 'hecke', 'hecke', 'zaun']);
  // … and one has nothing
  Z.ringsum('nichts', [1]);
  assert.equal(Z.dinge.length, 3);
  Z.zurueck();
  Z.zurueck();
  assert.equal(Z.dinge.length, 4);
  Z.zurueck();
  assert.deepEqual([Z.dinge.length, Z.gefragt], [0, false]);
  Z.vor();
  const P = JSON.parse(JSON.stringify(Z.paket()));
  assert.equal(P.ringsum, true);
  assert.equal(FUNDEREIN.neu(P).gefragt, true);
  // „nothing“ is an answer as well
  const N = FUNDEREIN.neu(paket(QUADRAT));
  assert.deepEqual(N.ringsum('nichts', [0, 1, 2, 3]), []);
  assert.deepEqual([N.gefragt, N.paket().ringsum], [true, true]);
});

test('what was found or drawn stays, and in an allotment nobody gets a hedge taller than allowed', () => {
  const weg = { typ: 'weg', id: 'w', quelle: 'hand', breite: 1.2, linie: [[0, 0.5], [20, 0.5]] }, // prettier-ignore
    osm = { typ: 'zaun', id: 'z', quelle: 'osm', linie: [[0, 0], [20, 0]] }, // prettier-ignore
    Z = FUNDEREIN.neu(paket(QUADRAT, [weg, osm], { kleingarten: { quelle: 'x' } }));
  Z.ringsum('hecke', [0, 2]);
  assert.deepEqual(Z.dinge.map(d => d.id).slice(0, 2), ['w', 'z']);
  assert.deepEqual(Z.dinge.slice(2).map(d => d.hoehe), [1.2, 1.2]); // prettier-ignore
});

test('a hedge that is a fence: the same line, with the usual measures of a fence', () => {
  const Z = FUNDEREIN.neu(paket(QUADRAT, [{ typ: 'hecke', id: 'h', quelle: 'luftbild', sicher: 0.3, breite: 1.4, hoehe: 2.6, geschaetzt: true, art: 'thuja', linie: [[0, 0], [20, 0]] }])); // prettier-ignore
  Z.wird('h', 'zaun');
  const d = Z.ding('h');
  assert.deepEqual([d.typ, d.hoehe, d.breite, d.art, d.sicher, laenge(d.linie)], ['zaun', 1.2, undefined, undefined, 1, 20]); // prettier-ignore
  Z.zurueck();
  assert.equal(Z.ding('h').typ, 'hecke');
});

test('in the garden the line is open where one comes in and where a way goes through', () => {
  const G = QUADRAT,
    h = { ...R.ding('hecke', G, 0, [0, 1, 2, 3]), hoehe: 1.8 },
    auf = BAULUECKE.spannen(h.linie, h, { paket: { bestand: [{ typ: 'weg', breite: 1.2, linie: [[6, -1], [6, 9]] }] }, oeffnungen: [[14, 0, 1.2]] }); // prettier-ignore
  assert.equal(auf.length, 2);
});
