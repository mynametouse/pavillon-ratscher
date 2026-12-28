// Street names and house numbers over the photo (src/grund/karte/namen.js): out of a vector tile, joined over tile borders, set so that nothing covers anything. Pure, in node, with
// made-up tiles in the form of basemap.de (daten/mvt.js writes them)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MVT } from '../../src/grund/daten/mvt.js';
import { NAMEN } from '../../src/grund/karte/namen.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);
const Z = 15,
  X = 17388,
  Y = 11010;
const kachel = (adressen, linien) =>
  MVT.lies(
    MVT.schreib({
      Adresse: { umfang: 4096, dinge: adressen.map(([x, y, hausnummer]) => ({ art: 'punkt', geo: [[x, y]], werte: { strasse: 'Musterweg', hausnummer } })) }, // prettier-ignore
      Verkehrslinie: { umfang: 4096, dinge: linien.map(([P, name, klasse = 'Gemeindestraße']) => ({ art: 'linie', geo: [P], werte: { klasse, ...(name ? { name } : {}) } })) }, // prettier-ignore
    }),
    NAMEN.will
  );

test('numbers and names come out of a tile, at their place in the world', () => {
  const q = NAMEN.lies(kachel([[2048, 1024, '7a']], [[[[0, 2048], [4096, 2048]], 'Musterweg']]), Z, X, Y); // prettier-ignore
  assert.equal(q.nummern.length, 1);
  assert.equal(q.nummern[0].text, '7a');
  nah(q.nummern[0].w[0] * 2 ** Z, X + 0.5, 1e-9);
  nah(q.nummern[0].w[1] * 2 ** Z, Y + 0.25, 1e-9);
  assert.equal(q.strassen.length, 1);
  assert.equal(q.strassen[0].text, 'Musterweg');
  nah(q.strassen[0].P[1][0] * 2 ** Z, X + 1, 1e-9);
});

test('what lies in the neighbouring tile is left to it: numbers go, streets are cut at the border', () => {
  const q = NAMEN.lies(kachel([[-20, 100, '1'], [4096, 100, '2'], [4095, 100, '3']], [[[[-100, 1000], [5000, 1000]], 'Musterweg']]), Z, X, Y); // prettier-ignore
  assert.deepEqual(q.nummern.map(n => n.text), ['3']); // prettier-ignore
  const P = q.strassen[0].P;
  nah(P[0][0] * 2 ** Z, X, 1e-9);
  nah(P[P.length - 1][0] * 2 ** Z, X + 1, 1e-9);
});

test('railways, ferries and streets without a name say nothing, a motorway does', () => {
  const l = [[0, 0], [900, 0]]; // prettier-ignore
  const q = NAMEN.lies(kachel([], [[l, 'Strecke 6340', 'Eisenbahn'], [l, 'Linie 1', 'Straßenbahn'], [l, 'Fähre', 'Autofährverkehr'], [l, ''], [l, 'A 4', 'Bundesautobahn']]), Z, X, Y); // prettier-ignore
  assert.deepEqual(q.strassen.map(s => s.text), ['A 4']); // prettier-ignore
});

test('pieces of one street are put together, straight on at a crossing', () => {
  const L = NAMEN.verbinde([
    { text: 'Musterweg', P: [[0, 0], [10, 0]] }, // prettier-ignore
    { text: 'Musterweg', P: [[20, 1], [10, 0]] }, // prettier-ignore
    { text: 'Musterweg', P: [[10, 0], [10, 12]] }, // prettier-ignore
    { text: 'Querweg', P: [[20, 1], [30, 1]] }, // prettier-ignore
  ], 0.01); // prettier-ignore
  assert.equal(L.length, 3);
  const lang = L.find(q => q.text === 'Musterweg' && q.P.length === 3);
  assert.deepEqual(lang.P, [[0, 0], [10, 0], [20, 1]]); // prettier-ignore
});

test('a street name lies along its street, is never upside down and comes again on a long one', () => {
  const messe = t => t.length * 7,
    auf = w => w;
  const [a] = NAMEN.setze({ nummern: [], strassen: [{ text: 'Musterweg', P: [[300, 50], [100, 250]] }] }, auf, 400, 300, { messe }); // prettier-ignore
  assert.equal(a.text, 'Musterweg');
  nah(a.winkel, -Math.PI / 4, 1e-6);
  nah(a.px[0], 200, 8);
  nah(a.px[1], 150, 8);
  const L = NAMEN.setze({ nummern: [], strassen: [{ text: 'Musterweg', P: [[0, 100], [1400, 100]] }] }, auf, 1400, 300, { messe }); // prettier-ignore
  assert.ok(L.length >= 3 && L.length <= 4, String(L.length));
  assert.ok(L.every(q => q.winkel === 0));
  // too short for its name: nothing; nothing in a sharp bend either, but beside it
  assert.equal(NAMEN.setze({ nummern: [], strassen: [{ text: 'Musterweg', P: [[0, 0], [40, 0]] }] }, auf, 400, 300, { messe }).length, 0); // prettier-ignore
  const [k] = NAMEN.setze({ nummern: [], strassen: [{ text: 'Musterweg', P: [[20, 20], [200, 20], [200, 60]] }] }, auf, 400, 300, { messe }); // prettier-ignore
  assert.ok(k.px[0] + 32 <= 204, String(k.px));
  nah(k.winkel, 0, 0.06);
});

test('the same name does not stand beside itself: a square has it on all its sides', () => {
  const messe = t => t.length * 7,
    seiten = [[[100, 100], [300, 100]], [[300, 110], [300, 290]], [[300, 300], [100, 300]], [[100, 290], [100, 110]]]; // prettier-ignore
  const L = NAMEN.setze({ nummern: [], strassen: [...seiten.map(P => ({ text: 'Markt', P })), { text: 'Gasse', P: [[100, 80], [300, 80]] }] }, w => w, 400, 400, { messe }); // prettier-ignore
  assert.deepEqual(L.map(q => q.text).sort(), ['Gasse', 'Markt']); // prettier-ignore
});

test('nothing covers anything: names first, then as many numbers as there is room for', () => {
  const messe = t => t.length * 7,
    nummern = [...Array(30)].map((_, i) => ({ text: String(i + 1), w: [20 + i * 9, 60] }));
  const L = NAMEN.setze({ nummern: [...nummern, { text: '99', w: [150, 100] }], strassen: [{ text: 'Musterweg', P: [[0, 100], [300, 100]] }] }, w => w, 300, 200, { messe }); // prettier-ignore
  const kasten = L.filter(q => q.art === 'nummer').map(q => [q.px[0] - messe(q.text) / 2, q.px[0] + messe(q.text) / 2]);
  assert.ok(kasten.length >= 9 && kasten.length < 30, String(kasten.length));
  for (let i = 1; i < kasten.length; i++) assert.ok(kasten[i][0] >= kasten[i - 1][1], 'overlap');
  assert.ok(!L.some(q => q.text === '99'), 'the number under the name of the street');
  assert.deepEqual(L, NAMEN.setze({ nummern: [...nummern, { text: '99', w: [150, 100] }], strassen: [{ text: 'Musterweg', P: [[0, 100], [300, 100]] }] }, w => w, 300, 200, { messe }), 'the same every time'); // prettier-ignore
});
