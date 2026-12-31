// A house nobody measured gets the roof of its neighbours (src/grund/daten/nachbardach.js), and which official houses nobody measured (haeuser.js ehrlich). Every house here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRISCH } from '../../src/grund/daten/frisch.js';
import { HAEUSER } from '../../src/grund/daten/haeuser.js';
import { NACHBARDACH } from '../../src/grund/daten/nachbardach.js';
import { PASSEND } from '../../src/grund/daten/passend.js';

const eck = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
  haus = (x, y, b, t, dach, traufe, first, w = {}) => ({ typ: 'haus', grundriss: eck(x, y, b, t), dach, traufe, first, az: 0, neigung: dach === 'flach' ? 0 : 42, funktion: 'wohnhaus', quelle: 'lod2', ...w }), // prettier-ignore
  // an outline of the open map with the usual roof
  umriss = (x, y, b, t, w = {}) => PASSEND.haus({ typ: 'haus', grundriss: eck(x, y, b, t), quelle: 'basemap', funktion: 'wohnhaus', ...w }), // prettier-ignore
  rund = mach => [-22, 0, 22].flatMap(y => [-44, -22, 22, 44].map((x, i) => mach(x, y, i)));

test('among flat roofs it is flat and as high as they are', () => {
  const h = umriss(0, 0, 10, 9),
    L = [h, ...rund((x, y, i) => haus(x, y, 10, 9, 'flach', 6 + 0.1 * i, 6 + 0.1 * i))],
    [a, ...rest] = NACHBARDACH.rate(L);
  assert.equal(h.dach, 'unbekannt');
  assert.ok(a.dach === 'flach' && a.first === a.traufe && a.first >= 6 && a.first <= 6.3, JSON.stringify(a));
  assert.ok(a.dachGeschaetzt && a.hoeheGeschaetzt);
  assert.equal(a.quelle, 'lod2'); // what the official houses told is never kept
  rest.forEach((q, i) => assert.equal(q, L[i + 1]));
});
test('among gables it has theirs, the ridge as in its row', () => {
  // terraced houses 6 m wide and 10 m deep, the ridge along the row, one of them new
  const reihe = [0, 1, 2, 3, 4, 5].map(i => haus(6 * i, 0, 6, 10, 'sattel', 5.6, 9.8, { az: 90 }));
  reihe[3] = umriss(18, 0, 6, 10);
  const a = NACHBARDACH.rate([...reihe, ...rund((x, y) => haus(x, y + 40, 6, 10, 'sattel', 5.7, 9.9, { az: 92 }))])[3];
  assert.equal(a.dach, 'sattel');
  assert.ok(Math.abs(a.traufe - 5.6) < 0.2 && Math.abs(a.first - 9.8) < 0.2, JSON.stringify([a.traufe, a.first]));
  assert.ok(Math.abs(a.az - 90) < 1, String(a.az));
  // a narrow house under the same eaves has no spire
  const s = NACHBARDACH.rate([umriss(0, 0, 9.5, 4.4), ...rund((x, y) => haus(x, y, 10, 9, 'sattel', 4, 9, { az: 90 }))])[0]; // prettier-ignore
  assert.ok(s.first - s.traufe < 3.6, JSON.stringify([s.traufe, s.first]));
});
test('who does not count, and who is left alone', () => {
  const garagen = rund((x, y) => haus(x, y, 6, 8, 'flach', 2.6, 2.6, { funktion: 'garage' })),
    geraten = rund((x, y) => umriss(x + 5, y + 9, 10, 9)),
    [u] = NACHBARDACH.rate([umriss(0, 0, 10, 9), ...garagen, ...geraten]);
  assert.equal(u.dach, 'unbekannt'); // nobody to ask
  assert.equal(u.quelle, 'basemap');
  const flache = rund((x, y) => haus(x, y, 10, 9, 'flach', 6, 6)),
    L = [
      umriss(0, 0, 10, 9, { geaendert: true }),
      umriss(0, 11, 5, 6, { funktion: 'garage' }),
      haus(12, 11, 6, 7, 'sattel', 3, 5),
      { ...umriss(0, -12, 10, 9), quelle: undefined }, // drawn by hand
    ];
  NACHBARDACH.rate([...L, ...flache]).slice(0, 4).forEach((h, i) => assert.equal(h, L[i], 'untouched: ' + i)); // prettier-ignore
});
test('a whole new quarter beside three blocks of flats does not become one of them', () => {
  const neu = rund((x, y) => umriss(x, y, 10, 9)),
    L = NACHBARDACH.rate([umriss(0, 0, 10, 9), ...neu, ...[0, 1, 2].map(i => haus(-30 + 30 * i, 42, 26, 11, 'flach', 14.5, 14.5))]); // prettier-ignore
  for (const h of L.slice(0, 13)) assert.ok(h.dach !== 'flach' && h.traufe < 7, JSON.stringify(h));
});
test('an official house without a height gets the usual one when nobody stands around', () => {
  const [a] = NACHBARDACH.rate([haus(0, 0, 10, 9, 'unbekannt', undefined, undefined, { hoeheGeschaetzt: true, dachGeschaetzt: true, neigung: undefined })]); // prettier-ignore
  assert.ok(a.traufe > 3.5 && a.first > a.traufe + 1 && a.dachGeschaetzt && a.hoeheGeschaetzt, JSON.stringify(a));
});

test('a default height is one only to the centimetre, and only where no roof around is as high', () => {
  const flach = (a, h) => ({ typ: 'haus', grundriss: eck(0, 0, a / 8, 8), dach: 'flach', az: 0, traufe: h, first: h, neigung: 0, flaechen: [eck(0, 0, a / 8, 8).map(p => [...p, h])] }), // prettier-ignore
    zahl = (h, w, L) => ((f = HAEUSER.ehrlich(h, w, L)) => [f.dach, f.first, !!f.hoeheGeschaetzt])(),
    um = h => [flach(90, h - 0.2), flach(80, h + 0.1), flach(100, h + 0.02)],
    nie = ['unbekannt', undefined, true];
  // a new house: 9 m in Baden-Württemberg, 3 m in Saxony, Berlin, Thuringia
  assert.deepEqual(zahl(flach(90, 9), 'wohnhaus'), nie);
  assert.deepEqual(zahl(flach(90, 3), ''), nie);
  assert.deepEqual(zahl(flach(90, 3), 'wohnhaus', [flach(90, 3), flach(100, 3), flach(80, 3), flach(80, 3)]), nie); // a whole new quarter
  // flat houses of three storeys, a street of bungalows
  assert.deepEqual(zahl(flach(60, 9), 'wohnhaus', um(9)), ['flach', 9, false]);
  assert.deepEqual(zahl(flach(140, 3), 'wohnhaus', um(3)), ['flach', 3, false]);
  assert.deepEqual(zahl(flach(60, 9.01), 'wohnhaus'), ['flach', 9.01, false]);
  assert.deepEqual(zahl(flach(60, 2.98), 'wohnhaus'), ['flach', 2.98, false]);
  // a garage of 3 m is a garage
  assert.deepEqual(zahl(flach(36, 3), 'garage'), ['flach', 3, true]);
  assert.deepEqual(zahl(flach(50, 3), ''), ['flach', 3, true]);
});

test('in the opened garden: a house the official model does not have yet looks like its street', () => {
  const alt = rund((x, y) => haus(x, y, 10, 9, 'flach', 6.2, 6.2)),
    paket = { ort: { lat: 52.4, lon: 13 }, bestand: [umriss(0, 0, 10, 9, { id: 'h1' }), umriss(-22, 0, 10, 9, { id: 'h2' })], umgebung: { haeuser: alt.filter(h => h.grundriss[0][0] !== -22 || h.grundriss[0][1]).map(h => umriss(...h.grundriss[0], 10, 9)) } }, // prettier-ignore
    vorher = JSON.stringify(paket),
    p = FRISCH.lege(paket, alt);
  assert.deepEqual(p.bestand.map(h => [h.id, h.dach, h.first, h.quelle, !!h.dachGeschaetzt]), [['h1', 'flach', 6.2, 'lod2', true], ['h2', 'flach', 6.2, 'lod2', false]]); // prettier-ignore
  assert.equal(JSON.stringify(paket), vorher);
});
