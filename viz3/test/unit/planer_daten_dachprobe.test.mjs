// Official roofs that cannot be right (src/grund/daten/passend.js huetten, dachprobe.js): what a tree made of a garage, and flat roofs told as gables. Every house here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DACHPROBE } from '../../src/grund/daten/dachprobe.js';
import { PASSEND } from '../../src/grund/daten/passend.js';

const eck = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
  klein = (x, y, b, t, dach, neigung, traufe, first, w = {}) => ({ typ: 'haus', grundriss: eck(x, y, b, t), dach, neigung, traufe, first, az: 0, flaechen: [[...eck(x, y, b, t)].map(p => [...p, first])], funktion: 'garage', quelle: 'lod2', sicher: 0.95, ...w }); // prettier-ignore

test('a tree over a garage is not its roof', () => {
  const L = [
      klein(0, 0, 3, 6, 'sattel', 65, 2.42, 5.8),
      klein(20, 0, 3, 5, 'pult', 50, 0.4, 4.1, { funktion: 'ueberdachung' }),
      klein(40, 0, 5, 7, 'walm', 72, 2.9, 9.2, { funktion: 'wohnhaus' }),
      // in a row of garages, one of them under the oak
      klein(60, 0, 3, 6, 'flach', 0, 2.6, 2.6),
      klein(63, 0, 3, 6, 'pult', 49, 9.4, 14.3),
      klein(66, 0, 3, 6, 'flach', 0, 2.7, 2.7),
    ],
    A = PASSEND.huetten(L);
  for (const i of [0, 1, 2, 4]) {
    assert.equal(A[i].dach, 'flach', `${i}: ${A[i].dach}`);
    assert.equal(A[i].first, A[i].traufe);
    assert.ok(A[i].dachGeschaetzt && !A[i].flaechen && A[i].neigung === undefined, JSON.stringify(A[i]));
    assert.deepEqual([A[i].grundriss, A[i].funktion, A[i].quelle], [L[i].grundriss, L[i].funktion, L[i].quelle]);
  }
  // its walls were measured as far as a wall may be believed, else it is as high as its neighbours or as is usual
  assert.equal(A[0].first, 2.42);
  assert.ok(A[1].first > 2.2 && A[1].first < 2.9, String(A[1].first));
  assert.equal(A[2].first, 2.9);
  assert.ok(A[4].first >= 2.6 && A[4].first <= 2.7, String(A[4].first));
  for (const i of [3, 5]) assert.equal(A[i], L[i]);
});

// (in Lower Saxony and Bavaria a garage is a „Gebäude für Wirtschaft oder Gewerbe“)
test('a whole row of garages under trees, and garages that go by another name', () => {
  const hoch = [[6.1, 11.2, 44], [2.5, 2.5, 0], [13.4, 20.3, 49], [2.6, 2.6, 0], [11.5, 18.4, 68], [2.4, 2.4, 0], [6.8, 10.9, 40]], // prettier-ignore
    R = PASSEND.huetten(hoch.map(([t, f, n], i) => klein(3 * i, 0, 3, 6, n ? 'pult' : 'flach', n, t, f)));
  R.forEach((h, i) => assert.ok(h.dach === 'flach' && h.first > 2.3 && h.first < 2.7, `${i}: ${h.dach} ${h.first}`));
  const [g, a, w] = PASSEND.huetten([
    klein(0, 0, 3, 5.5, 'pult', 42, 1, 6.3, { funktion: 'gewerbe' }),
    klein(3, 0, 10, 12, 'sattel', 42, 5, 9.5, { funktion: 'wohnhaus' }),
    klein(40, 0, 12, 20, 'pult', 41, 6, 14, { funktion: 'gewerbe' }),
  ]);
  assert.ok(g.dach === 'flach' && g.funktion === 'gewerbe' && g.first < 2.9, JSON.stringify(g));
  assert.ok(a.dach === 'sattel' && w.dach === 'pult');
});

test('steep small roofs that are real stay', () => {
  const L = [
    klein(0, 0, 3, 4, 'sattel', 45, 2.1, 3.6, { funktion: 'gartenhaus' }),
    klein(20, 0, 3, 4, 'pult', 14, 2.1, 2.9, { funktion: 'schuppen' }),
    // a holiday house whose roof reaches the ground
    klein(40, 0, 5, 7, 'sattel', 60, 0.5, 4.9, { funktion: 'ferienhaus' }),
    klein(60, 0, 4, 5, 'zelt', 66, 3.5, 8, { funktion: 'kapelle' }),
    // a stair tower with its spire, wall to wall with a high house
    klein(80, 0, 12, 14, 'sattel', 45, 9, 15, { funktion: 'wohnhaus' }),
    klein(92, 3, 4, 4, 'zelt', 60, 10, 13.5, { funktion: 'wohnhaus' }),
    // the house's roof drawn down over the garage; the lift of an office block
    klein(140, 0, 10, 12, 'sattel', 42, 4.6, 9.2, { funktion: 'wohnhaus' }),
    klein(150, 2, 3.4, 6, 'pult', 39, 3, 5.7),
    klein(150, 8, 3.4, 4, 'pult', 45, 2.8, 6.1, { funktion: 'gewerbe' }),
    klein(200, 0, 40, 25, 'flach', 0, 10.4, 10.4, { funktion: 'gewerbe' }),
    klein(240, 5, 4, 5, 'flach', 0, 14, 14, { funktion: 'gewerbe' }),
    // half of a pair of small houses, the ridge along the wall between them
    klein(100, 0, 7.5, 7.8, 'pult', 35, 6.6, 10.8, { funktion: 'wohnhaus' }),
    // an outline of the map: nobody measured its roof
    klein(120, 0, 4, 5, 'sattel', undefined, 2.3, 3.4),
  ];
  PASSEND.huetten(L).forEach((h, i) => assert.equal(h, L[i], 'untouched: ' + i));
});

// ---------------- houses: DACHPROBE ----------------
const haus = (x, y, b, t, dach, neigung, traufe, first, w = {}) =>
    klein(x, y, b, t, dach, neigung, traufe, first, { funktion: 'wohnhaus', ...w }),
  // the faces of a hip or a gable with its ridge along x
  satteldach = (x, y, b, t, u, o) => [
    [[x, y, u], [x + b, y, u], [x + b, y + t / 2, o], [x, y + t / 2, o]],
    [[x + b, y + t, u], [x, y + t, u], [x, y + t / 2, o], [x + b, y + t / 2, o]],
  ], // prettier-ignore
  sattel = (x, y, b, t, u, o, w) => haus(x, y, b, t, 'sattel', Math.round((Math.atan2(o - u, t / 2) * 180) / Math.PI), u, o, { flaechen: satteldach(x, y, b, t, u, o), ...w }), // prettier-ignore
  flach = (x, y, b, t, z, w) => haus(x, y, b, t, 'flach', 0, z, z, w),
  // a dozen houses round one in the middle, 24 m apart
  viertel = mach => [-24, 0, 24].flatMap(y => [-48, -24, 24, 48].map(x => mach(x, y)));

test('a slight slope among flat roofs is none', () => {
  const h = sattel(0, 0, 12, 9, 3.4, 4.0),
    L = [h, ...viertel((x, y) => flach(x, y, 12, 9, 3.6))],
    [a, ...rest] = DACHPROBE.pruefe(L);
  assert.equal(a.dach, 'flach');
  assert.ok(a.first === a.traufe && a.first > 3.5 && a.first < 3.9, String(a.first)); // the height the plane measured on average
  assert.ok(a.dachGeschaetzt && !a.hoeheGeschaetzt && a.neigung === 0);
  assert.deepEqual([a.grundriss, a.quelle, a.funktion], [h.grundriss, 'lod2', 'wohnhaus']);
  rest.forEach((q, i) => assert.equal(q, L[i + 1]));
});

test('the same slope among gables stays, and so does any real gable', () => {
  const L = [sattel(0, 0, 12, 9, 3.4, 4.6), ...viertel((x, y) => sattel(x, y, 11, 9, 4, 8.2))],
    M = [sattel(0, 0, 12, 9, 4, 8.2), ...viertel((x, y) => flach(x, y, 12, 9, 6))];
  assert.equal(DACHPROBE.pruefe(L)[0].dach, 'sattel');
  assert.equal(DACHPROBE.pruefe(M)[0].dach, 'sattel');
  for (const h of DACHPROBE.pruefe(L).slice(1)) assert.ok(h.dach === 'sattel' && !h.dachGeschaetzt);
});

test('a slight slope to several sides is none, whatever stands around; a pent roof may be slight', () => {
  // (as the official model tells the Haus am Horn in Weimar, a flat roof with a raised middle: 7° to all four sides)
  const walm = (x, y, b, t, u, o) => haus(x, y, b, t, 'walm', Math.round((Math.atan2(o - u, t / 2) * 180) / Math.PI), u, o, { flaechen: [[[x, y, u], [x + b, y, u], [x + b / 2, y + t / 2, o]], [[x + b, y, u], [x + b, y + t, u], [x + b / 2, y + t / 2, o]], [[x + b, y + t, u], [x, y + t, u], [x + b / 2, y + t / 2, o]], [[x, y + t, u], [x, y, u], [x + b / 2, y + t / 2, o]]] }), // prettier-ignore
    pult = haus(0, 0, 12, 9, 'pult', 7, 3.2, 4.3, { flaechen: [[[0, 0, 3.2], [12, 0, 3.2], [12, 9, 4.3], [0, 9, 4.3]]] }), // prettier-ignore
    unter = h => DACHPROBE.pruefe([h, ...viertel((x, y) => sattel(x, y, 11, 9, 6, 11))])[0],
    a = unter(walm(0, 0, 12.7, 12.7, 3.4, 4.2));
  assert.equal(a.dach, 'flach');
  assert.ok(a.first > 3.5 && a.first < 3.9 && a.dachGeschaetzt, JSON.stringify([a.first, a.dachGeschaetzt]));
  assert.equal(unter(pult).dach, 'pult');
  assert.equal(unter(walm(0, 0, 12.7, 12.7, 3.4, 4.9)).dach, 'walm'); // 13°
});
test('a tree over one house of a flat row', () => {
  const reihe = [0, 1, 2, 3, 4].map(i => flach(7 * i, 0, 7, 11, 6 + 0.02 * i));
  reihe[2] = sattel(14, 0, 7, 11, 8.4, 16.5);
  const a = DACHPROBE.pruefe([...reihe, ...viertel((x, y) => flach(x, y + (y ? 0 : 60), 12, 9, 6))])[2];
  assert.equal(a.dach, 'flach');
  assert.ok(a.first > 5.9 && a.first < 6.2 && a.hoeheGeschaetzt, `${a.first}`);
});

test('houses of a row that turn out to be flat speak for each other', () => {
  // the photo is sure of each, but the official slopes of the four others speak against it
  const reihe = [0, 1, 2, 3, 4].map(i => sattel(7 * i, 0, 7, 11, 6, 6.8)),
    A = DACHPROBE.pruefe([...reihe, ...[-24, 24, 48].flatMap(y => [-24, 0, 24, 48].map(x => flach(x, y, 8, 11, 6.2)))], { licht: h => (reihe.includes(h) ? 4 : 0) }); // prettier-ignore
  assert.deepEqual(A.slice(0, 5).map(h => h.dach), Array(5).fill('flach')); // prettier-ignore
});
test('a steep roof stays when the photo sees its slopes', () => {
  const reihe = [0, 1, 2, 3, 4].map(i => flach(7 * i, 0, 7, 11, 6 + 0.02 * i));
  reihe[2] = sattel(14, 0, 7, 11, 8.4, 16.5);
  const L = [...reihe, ...viertel((x, y) => flach(x, y + (y ? 0 : 60), 12, 9, 6))],
    [ja, nein] = [2, -1.5].map(l => DACHPROBE.pruefe(L, { licht: () => l })[2]);
  assert.equal(ja.dach, 'flach');
  assert.ok(
    nein.dach === 'sattel' && nein.dachGeschaetzt && nein.first === 16.5,
    JSON.stringify([nein.dach, nein.first])
  );
});
test('a flat roof keeps the height it was measured at, however low its neighbours are', () => {
  const [a] = DACHPROBE.pruefe([sattel(0, 0, 10, 9, 7.6, 8.6), flach(10, 0, 9, 9, 2.7), ...viertel((x, y) => flach(x, y, 10, 9, 2.8))]); // prettier-ignore
  assert.ok(
    a.dach === 'flach' && a.first > 7.9 && a.first < 8.3 && !a.hoeheGeschaetzt,
    JSON.stringify([a.dach, a.first])
  );
});

test('a storey set back is a step, not a slope', () => {
  // 12 × 10 m: the upper storey over the left 6 m at 9 m, the terrace at 6 m told as a steep band and a level strip
  const f = (x0, x1, z0, z1) => [[x0, 0, z0], [x1, 0, z1], [x1, 10, z1], [x0, 10, z0]], // prettier-ignore
    h = haus(0, 0, 12, 10, 'pult', 58, 6, 9, { flaechen: [f(0, 6, 9, 9), f(6, 7.9, 9, 6), f(7.9, 12, 6, 6)] }),
    [a] = DACHPROBE.pruefe([h, ...viertel((x, y) => flach(x, y, 12, 9, 6.2))]);
  assert.equal(a.dach, 'flach');
  assert.deepEqual(a.flaechen.map(F => [...new Set(F.map(p => p[2]))]), [[9], [6], [6]]); // prettier-ignore
  assert.ok(a.first === 9 && a.traufe >= 6 && a.traufe < 9 && a.dachGeschaetzt);
});
