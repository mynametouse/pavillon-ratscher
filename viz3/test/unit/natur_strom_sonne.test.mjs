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

test('1 kWp nach Süden: Jahr und Monate mit dem Wetter des DWD am Garten, unter den PVGIS-Werten für die Mitte Deutschlands', () => {
  // PVGIS-SARAH3 2005–2023, 30° Süd, 14 % Verluste (gruenes.haus/photovoltaik-pv-ertrag): 1018 kWh, Dezember 29. Das Tal hat weniger Wintersonne.
  const E = S.ernte({ neig: 30, az: 180 });
  assert.ok(E.jahr > 880 && E.jahr < 1018, 'Jahr ' + E.jahr);
  assert.ok(E.dez > 14 && E.dez < 29, 'Dezember ' + E.dez);
  near(E.monat[5] / 127, 1, 0.08, 'Juni wie PVGIS');
});

test('Winter: steiler ist besser, aber nur ein wenig; Norden bringt gut die Hälfte (trüber Himmel)', () => {
  const w = (neig, az) => S.winterWert(S.ernte({ neig, az }));
  assert.ok(w(60, 180) > w(30, 180) * 1.03);
  assert.ok(w(30, 0) < w(30, 180) * 0.65);
  assert.ok(S.besteNeigung(180, null).neig >= 45);
  assert.ok(S.besteNeigung(180, null, null, 'jahr').neig <= 35);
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
  assert.ok(E.tag[11] / frei.tag[11] < 0.7, 'Dezember ' + E.tag[11] / frei.tag[11]);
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

test('Dachflächen aus dem Modell: Satteldach mit Schornstein, gedreht – zwei Flächen, richtige Neigung, der Schornstein bleibt frei', () => {
  // Haus 6 × 4 m, First längs x auf 4 m, Traufe 2,6 m, um 20° gedreht
  const T = [],
    a = (20 * Math.PI) / 180,
    q = p => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]],
    vier = (...P) => {
      const [p, r, s, t] = P.map(q);
      T.push(...p, ...r, ...s, ...p, ...s, ...t);
    };
  vier([-3, -2, 2.6], [3, -2, 2.6], [3, 0, 4], [-3, 0, 4]);
  vier([-3, 2, 2.6], [3, 2, 2.6], [3, 0, 4], [-3, 0, 4]);
  vier([-1.2, -1.2, 4.6], [-0.8, -1.2, 4.6], [-0.8, -0.8, 4.6], [-1.2, -0.8, 4.6]);
  const L = S.dachflaechen(T, 'Haus');
  assert.equal(L.length, 2);
  const [n, s] = [L.find(f => f.b > 5.3), L.find(f => f.b < 5.3)];
  assert.ok(n && s, JSON.stringify(L.map(f => [f.b, f.h, f.az])));
  near(n.neig, 35, 0.6, 'Neigung');
  near(s.az, 160, 1.5, 'schaut nach Südsüdost');
  near(n.az, 340, 1.5, 'schaut nach Nordnordwest');
  // the lower left corner lies on the roof's plane, the whole field over the roof
  for (const f of L)
    for (const [u, v] of [
      [0, 0],
      [f.b, 0],
      [f.b, f.h],
      [0, f.h],
    ]) {
      const p = S.punkt(f, u, v),
        x = p[0] * Math.cos(a) + p[1] * Math.sin(a),
        y = -p[0] * Math.sin(a) + p[1] * Math.cos(a);
      assert.ok(Math.abs(x) < 3.25 && Math.abs(y) < 2.25, 'über dem Dach: ' + x + ' ' + y);
      near(p[2], 4 - Math.abs(y) * 0.7, 0.08, 'in der Dachebene');
    }
});
