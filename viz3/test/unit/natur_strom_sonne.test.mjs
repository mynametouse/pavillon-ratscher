// natur-strom: harvest and places of modules (vs/vs_strom_sonne.js) without a browser
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VSSONNE as S } from '../../src/vs/vs_strom_sonne.js';
const near = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was}: ${a} (erwartet ${b} ± ${tol})`);
const haus = (x0, x1, y0, y1, h, name) => ({
  art: 'koerper',
  dicht: 1,
  name,
  pts: [0, h].flatMap(z => [
    [x0, y0, z],
    [x1, y0, z],
    [x1, y1, z],
    [x0, y1, z],
  ]),
});

test('1 kWp, 30° nach Süden: die Monate treffen PVGIS-SARAH3 (Mitte Deutschlands) auf 2 kWh', () => {
  const T = [33, 52, 89, 116, 125, 127, 126, 116, 97, 69, 39, 29],
    E = S.ernte({ neig: 30, az: 180 });
  T.forEach((v, i) => near(E.monat[i], v, 2, 'Monat ' + (i + 1)));
  near(
    S.G.reduce((a, g, i) => a + g * S.TAGE[i], 0),
    1065,
    15,
    'Globalstrahlung im Jahr'
  );
});

test('Dezember: steil schlägt flach, Norden bringt fast nichts', () => {
  const d = (neig, az) => S.ernte({ neig, az }).dez;
  assert.ok(d(60, 180) > d(30, 180) * 1.1);
  near(d(60, 180), 33, 5, 'steil (PVGIS Hildesheim 33)');
  near(d(90, 180), 32, 5, 'Fassade (PVGIS Hildesheim 32)');
  assert.ok(d(30, 0) < d(30, 180) * 0.35);
  assert.equal(S.besteNeigung(180, null).neig, 60);
  assert.equal(S.besteNeigung(180, null, null, 'jahr').neig, 35);
});

test('Osten bringt den Morgen, Westen den Abend', () => {
  const o = S.ernte({ neig: 30, az: 90 }).stunde[5],
    w = S.ernte({ neig: 30, az: 270 }).stunde[5],
    sum = (L, a, b) => L.slice(a, b).reduce((x, y) => x + y, 0);
  assert.ok(sum(o, 6, 12) > sum(w, 6, 12) * 1.4 && sum(w, 14, 20) > sum(o, 14, 20) * 1.4);
});

test('Schatten: ein Haus südlich davor nimmt im Dezember viel mehr als im Juni; das eigene Haus zählt nicht', () => {
  const L = S.schatten([haus(-4, 4, -8, -5, 4, 'Nachbar')]),
    F = { neig: 40, az: 180, p: [[0, 0, 1]] },
    E = S.ernte(F, L),
    frei = S.ernte(F);
  assert.ok(E.tag[11] / frei.tag[11] < 0.55, 'Dezember ' + E.tag[11] / frei.tag[11]);
  assert.ok(E.tag[5] / frei.tag[5] > 0.85, 'Juni');
  near(S.ernte(Object.assign({ ohne: ['Nachbar'] }, F), L).jahr, frei.jahr, 0.01, 'ohne');
});

test('Legen: Module bleiben auf der Fläche, der beste Platz weicht dem Schatten aus', () => {
  const F = { id: 'd', name: 'Dach', art: 'dach', o: [0, 0, 2.5], az: 180, neig: 25, b: 8, h: 3 },
    M = [1.134, 1.762];
  for (const l of S.legen(F, M, 4)) assert.ok(l.b <= F.b - 0.4 + 1e-9 && l.h <= F.h - 0.4 + 1e-9);
  const A = S.punkt(F, 1, 0),
    B = S.punkt(F, 0, 1);
  near(A[0], 1, 1e-9, 'nach Süden geschaut liegt rechts im Osten');
  near(B[1], Math.cos((25 * Math.PI) / 180), 1e-9, 'aufwärts nach Norden');
  // ein Schornstein-Turm südlich vor der linken Hälfte
  const L = S.schatten([haus(0, 3, -4, -2, 6, 'Turm')]),
    P = S.plaetze([F], M, 2, L);
  assert.equal(P.length, 1);
  assert.ok(
    P[0].pts.every(p => p[0] > 4),
    'rechts vom Schatten: ' + JSON.stringify(P[0].pts)
  );
  // die Nordseite verliert gegen die Südseite
  const N = Object.assign({}, F, { id: 'n', az: 0, o: [8, 6, 2.5] });
  assert.equal(S.plaetze([N, F], M, 2, null)[0].F.id, 'd');
});
