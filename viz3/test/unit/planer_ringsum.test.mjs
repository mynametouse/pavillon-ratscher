// what stands along the border (src/grund/baeume/ringsum_rein.js), and the one question about it in the list of the finds (funde_rein.js: Z.ringsum, Z.wird)
//   node --test viz3/test/unit/planer_ringsum.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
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
