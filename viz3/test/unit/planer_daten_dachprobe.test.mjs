// Official roofs that cannot be right (src/grund/daten/passend.js, huetten): what a tree made of a garage. Every house here is made up
import { test } from 'node:test';
import assert from 'node:assert/strict';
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
