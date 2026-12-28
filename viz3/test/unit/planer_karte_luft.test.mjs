// The aerial photo in the 3D garden of any property (src/grund/welt/luftbild_rein.js, src/grund/karte/luftbild.js): which piece of the ground it shows, whose photo it is, what of the packet
// is drawn over it. Pure, in node, with the invented gardens
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';
import { HAUSREIN } from '../../src/grund/welt/haus_rein.js';
import { LUFTREIN } from '../../src/grund/welt/luftbild_rein.js';

const paket = n => JSON.parse(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8'));
const drin = (K, [x, y], r = 0) => x >= K.x0 + r && x <= K.x1 - r && y >= K.y0 + r && y <= K.y1 - r;

test('the piece of the photo: square, the whole border with room round it, as sharp as the photo is', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = paket(n),
      K = LUFTREIN.kasten(p.grenze);
    assert.equal(K.x1 - K.x0, K.y1 - K.y0);
    assert.ok(
      p.grenze.every(q => drin(K, q, 20)),
      n + ': 20 m round it'
    );
    assert.ok(K.x1 - K.x0 >= 100 && K.x1 - K.x0 <= 130, n);
    assert.ok([K.x0, K.x1, K.y0, K.y1].every(Number.isInteger));
    assert.equal(K.mProPx, 0.1);
  }
  const gross = LUFTREIN.kasten([[-300, -80], [420, -80], [420, 90], [-300, 90]]); // prettier-ignore
  assert.ok(drin(gross, [-300, -80], 20) && drin(gross, [420, 90], 20));
  assert.ok((gross.x1 - gross.x0) / gross.mProPx <= 2000, 'no service has to draw more than 2000 pixels a side');
});

test('the land round it: at least the near ground, 60 m beyond the border, never more than 1600 pixels a side', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = paket(n),
      K = LUFTREIN.umland(p.grenze);
    assert.equal(K.x1 - K.x0, 240, n);
    assert.equal(K.y1 - K.y0, 240, n);
    assert.ok(p.grenze.every(q => drin(K, q, 60)), n); // prettier-ignore
    assert.equal(Math.round(240 / K.mProPx), 1600);
  }
  const gross = [[-300, -80], [420, -80], [420, 90], [-300, 90]], // prettier-ignore
    G = LUFTREIN.umland(gross);
  assert.ok(gross.every(q => drin(G, q, 60)));
  assert.equal(Math.round((G.x1 - G.x0) / G.mProPx), 1600);
});

test('dark and bright photos: halfway to the same light, never far off, whatever the picture is', () => {
  const grau = (v, n = 4000) => Uint8ClampedArray.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? 255 : v)),
    L = v => LUFTREIN.licht(grau(v));
  assert.ok(Math.abs(L(96) - 1) < 0.1, 'the photo of Thuringia it was looked at with stays as it is: ' + L(96));
  assert.ok(L(56) > L(96) && L(96) > L(145) && L(145) > L(180));
  assert.ok(L(145) > 0.6 && L(145) < 0.9);
  // what one sees stays in the same order: a dark photo is still the darker one
  const hell = v => L(v) * (v / 255) ** 2.2;
  assert.ok(hell(56) < hell(96) && hell(96) < hell(145));
  for (const v of [0, 3, 255]) assert.ok(L(v) >= 0.55 && L(v) <= 1.4, v + ': ' + L(v));
  // a few white roofs in it change nothing
  const d = grau(96);
  for (let i = 0; i < d.length / 8; i += 4) d[i] = d[i + 1] = d[i + 2] = 255;
  assert.ok(Math.abs(LUFTREIN.licht(d) - L(96)) < 0.02);
});

test('the photo as the ground: first row south, its fourth channel says where it counts, nowhere without a picture', () => {
  // two columns, three rows, from the north: red green / blue white / black grey
  const P = [[200, 0, 0], [0, 200, 0], [0, 0, 200], [255, 255, 255], [0, 0, 0], [90, 90, 90]], // prettier-ignore
    d = Uint8ClampedArray.from(P.flatMap(p => [...p, 255])),
    m = Uint8ClampedArray.from([255, 100, 0, 255, 255, 40].flatMap(v => [v, v, v, 255])),
    t = LUFTREIN.wende(d, 2, 3),
    zeile = j => [...t.subarray(j * 8, j * 8 + 8)];
  LUFTREIN.deckt(t, m, 2, 3);
  assert.deepEqual([0, 1, 2].map(zeile), [[0, 0, 0, 0, 90, 90, 90, 40], [0, 0, 200, 0, 255, 255, 255, 0], [200, 0, 0, 255, 0, 200, 0, 100]]); // prettier-ignore
  // another border: the same picture, covered anew
  LUFTREIN.deckt(
    t,
    m.map(v => 255 - v),
    2,
    3
  );
  assert.deepEqual(zeile(1).slice(0, 4), [0, 0, 200, 255]);
  assert.deepEqual([...d.slice(0, 4)], [200, 0, 0, 255], 'the photo itself stays as it is');
});

test('whose photo: the state of the packet first, near a border the neighbour, too; the picture lies where the piece lies', () => {
  const p = paket('hang'),
    K = LUFTREIN.kasten(p.grenze),
    [a, ...rest] = LUFTBILD.ausschnitt({ ort: p.ort, kasten: [K.x0, K.y0, K.x1, K.y1], mProPx: K.mProPx });
  assert.equal(a.land, 'TH');
  assert.equal(rest.length, 0);
  const q = new URL(a.url).searchParams,
    B = q.get('BBOX').split(',').map(Number),
    n = Math.round((K.x1 - K.x0) / K.mProPx);
  assert.deepEqual([+q.get('WIDTH'), +q.get('HEIGHT'), a.b, a.h], [n, n, n, n]);
  // the corners of that box are the corners of the piece, in the metres of the property
  const [w, s] = GRUNDGEO.meter(p.ort, ...GRUNDGEO.mercGrad(B[0], B[1])),
    [e, o] = GRUNDGEO.meter(p.ort, ...GRUNDGEO.mercGrad(B[2], B[3]));
  for (const [ist, soll] of [[w, K.x0], [s, K.y0], [e, K.x1], [o, K.y1]]) assert.ok(Math.abs(ist - soll) < 0.02, `${ist} statt ${soll}`); // prettier-ignore
  assert.match(a.quelle.von, /GDI-Th/);

  // Berlin's border runs through the lake: both states are asked, that of the packet first
  const grenze = { lat: 52.4133, lon: 13.0903 },
    L = o =>
      LUFTBILD.ausschnitt({ ort: { ...grenze, ...o }, kasten: [-50, -50, 50, 50], mProPx: 0.2 }).map(v => v.land);
  assert.deepEqual(L({ bundesland: 'BE' }), ['BE', 'BB']);
  assert.deepEqual(L({ bundesland: 'BB' }), ['BB', 'BE']);
  assert.deepEqual(LUFTBILD.ausschnitt({ ort: { lat: 48.8566, lon: 2.3522 }, kasten: [-50, -50, 50, 50] }), []);
});

test('what of the packet is drawn over the photo: houses, those next door, both edges of ways and water, nothing far away', () => {
  const p = paket('hang'),
    K = LUFTREIN.kasten(p.grenze),
    Z = LUFTREIN.linien(p, K);
  assert.equal(Z.haus.length, p.bestand.filter(d => d.typ === 'haus').length);
  const haus = p.bestand.find(d => d.typ === 'haus');
  assert.deepEqual(Z.haus[0], { id: haus.id, foot: haus.grundriss });
  assert.ok(Z.nb.length > 0 && Z.nb.length <= p.umgebung.haeuser.length);
  assert.ok(Z.nb.every(H => H.some(q => drin(K, q))));
  // the brook of the garden: two banks, as far apart as it is wide
  const bach = p.bestand.find(d => d.typ === 'wasser');
  if (bach.linie) {
    assert.equal(Z.bach.length % 2, 0);
    const [l, r] = Z.bach;
    assert.ok(Math.abs(Math.hypot(l[0][0] - r[0][0], l[0][1] - r[0][1]) - bach.breite) < 0.05);
  } else assert.deepEqual(Z.bach[0].slice(0, -1), bach.umriss);
  assert.ok(Z.weg.length >= 2);
  // a house of another village is not drawn
  const fern = { ...p, umgebung: { ...p.umgebung, haeuser: [{ grundriss: [[900, 900], [910, 900], [910, 910]] }] } }; // prettier-ignore
  assert.equal(LUFTREIN.linien(fern, K).nb.length, 0);
});

test('the box a house is taken hold of by: along its longest wall, round all its corners', () => {
  // (as core/geo.js rectCorners draws it: x along the heading az, y to its left)
  const ecken = r => {
    const a = (r.az * Math.PI) / 180,
      u = [Math.sin(a), Math.cos(a)],
      v = [-Math.cos(a), Math.sin(a)];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [0, 1].map(k => r.c[k] + u[k] * r.hx * i + v[k] * r.hy * j)); // prettier-ignore
  };
  const dreh = (F, w) =>
    F.map(([x, y]) => [30 + x * Math.cos(w) - y * Math.sin(w), -12 + x * Math.sin(w) + y * Math.cos(w)]);
  for (const w of [0, 0.3, 1.2, 2.5]) {
    const F = dreh([[0, 0], [11, 0], [11, 7], [0, 7]], w), // prettier-ignore
      E = ecken(HAUSREIN.umfasst(F));
    for (const p of F)
      assert.ok(
        E.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6),
        `${w}: ${p}`
      );
    // an L: the box of its outer corners
    const L = dreh([[0, 0], [12, 0], [12, 5], [5, 5], [5, 9], [0, 9]], w), // prettier-ignore
      B = HAUSREIN.umfasst(L);
    assert.ok(Math.abs(4 * B.hx * B.hy - 12 * 9) < 1e-6);
  }
});

// a made-up photo: what lies there (light thrown back, linear), a share of it in the shade, seen through haze
function foto(dinge, dunst = [0, 0, 0]) {
  const rund = v => Math.round(255 * Math.min(1, v) ** (1 / 2.2)),
    d = new Uint8ClampedArray(dinge.reduce((n, q) => n + q.n, 0) * 4);
  let k = 0;
  for (const { n, farbe, licht = 1 } of dinge) for (let i = 0; i < n; i++, k += 4) d.set([...farbe.map((v, c) => rund(v * licht * (0.9 + 0.2 * ((i * 7) % 10) / 10) + dunst[c])), 255], k); // prettier-ignore
  return d;
}
const WIESE = [0.1, 0.16, 0.05],
  STRASSE = [0.3, 0.3, 0.3],
  mittel = (d, von, n) => [0, 1, 2].map(c => { let s = 0; for (let i = von; i < von + n; i++) s += d[i * 4 + c]; return s / n; }); // prettier-ignore

test('the haze over a photo goes: shade is green again, the road grey, the meadow in the sun stays a meadow', () => {
  const dinge = [
      { n: 3000, farbe: WIESE },
      { n: 1000, farbe: STRASSE },
      { n: 2000, farbe: WIESE, licht: 0.12 },
    ],
    klar = foto(dinge),
    d = foto(dinge, [0.006, 0.024, 0.052]), // (as over Weimar)
    vorher = mittel(d, 4000, 2000);
  assert.ok(vorher[2] > vorher[1] * 1.1, 'blue shade before: ' + vorher);
  assert.ok(LUFTREIN.dunst(d) > 0.9);
  const [wiese, strasse, schatten] = [mittel(d, 0, 3000), mittel(d, 3000, 1000), mittel(d, 4000, 2000)];
  assert.ok(schatten[2] < schatten[1] && schatten[0] < schatten[1], 'the shade is green: ' + schatten);
  assert.ok(Math.max(...strasse) - Math.min(...strasse) < 22, 'the road is grey: ' + strasse);
  assert.ok(wiese[1] > wiese[0] && wiese[0] > wiese[2], 'the meadow is a meadow: ' + wiese);
  // as light as before, on the whole
  const hell = q => 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2];
  assert.ok(Math.abs(hell(wiese) - hell(mittel(foto(dinge, [0.006, 0.024, 0.052]), 0, 3000))) < 16);
  assert.ok(klar.length === d.length && d[3] === 255);
});
test('a photo without haze is left as it is, also one of nothing but a meadow in the sun', () => {
  for (const dinge of [
    [
      { n: 3000, farbe: WIESE },
      { n: 900, farbe: WIESE, licht: 0.1 },
    ],
    [{ n: 3000, farbe: WIESE }],
  ]) {
    // prettier-ignore
    const d = foto(dinge),
      vorher = d.slice();
    assert.equal(LUFTREIN.dunst(d), 0);
    assert.deepEqual(d, vorher);
  }
  assert.equal(LUFTREIN.dunst(new Uint8ClampedArray(0)), 0);
});

// colours as measured in the photos of Berlin (March) and of the Mecklenburg lakes (June), light thrown back
const MAERZ = { rasen: [0.293, 0.227, 0.111], laub: [0.118, 0.093, 0.063], kahl: [0.169, 0.122, 0.095], strasse: [0.337, 0.274, 0.23], dach: [0.86, 0.531, 0.34], tanne: [0.033, 0.044, 0.025] },
  mitJedem = (P, n) => P.map(farbe => ({ n, farbe })); // prettier-ignore

test('a photo of March becomes one of June: lawns and the ground under bare trees turn green, the street and the roof stay', () => {
  const N = 2000,
    d = foto([
      ...mitJedem([MAERZ.rasen, MAERZ.laub, MAERZ.kahl, MAERZ.strasse, MAERZ.dach], N),
      { n: 300, farbe: MAERZ.tanne },
    ]),
    vorher = d.slice(),
    w = LUFTREIN.winter(d);
  assert.ok(w > 0.95, 'a winter: ' + w);
  // in pieces as the page does it
  for (let i = 0; i < d.length / 4; i += 1700) LUFTREIN.sommer(d, w, i, Math.min(d.length / 4, i + 1700));
  const [rasen, laub, kahl, strasse, dach] = [0, 1, 2, 3, 4].map(k => mittel(d, k * N, N)),
    war = k => mittel(vorher, k * N, N);
  for (const [name, q] of Object.entries({ rasen, laub, kahl }))
    assert.ok(q[1] > q[0] * 1.06 && q[1] > q[2] * 1.2, name + ' is green: ' + q);
  for (const [k, q] of [[3, strasse], [4, dach]]) assert.ok(q.every((v, c) => Math.abs(v - war(k)[c]) < 4), 'as it was: ' + q + ' / ' + war(k)); // prettier-ignore
  assert.ok(d.every((v, i) => i % 4 !== 3 || v === 255));
});
test('a dry meadow in June stays straw, only just green; trees and streets stay as they are', () => {
  const N = 2000,
    d = foto(mitJedem([[0.257, 0.249, 0.172], [0.02, 0.041, 0.014], [0.467, 0.45, 0.428]], N)), // prettier-ignore
    vorher = d.slice(),
    w = LUFTREIN.winter(d);
  assert.equal(w, 0);
  LUFTREIN.sommer(d, w);
  const wiese = mittel(d, 0, N),
    war = mittel(vorher, 0, N);
  assert.ok(wiese[1] > wiese[0] * 1.01 && wiese.every((v, c) => Math.abs(v - war[c]) < 14), wiese + ' / ' + war);
  assert.deepEqual(d.subarray(N * 4), vorher.subarray(N * 4));
  for (const leer of [new Uint8ClampedArray(0), new Uint8ClampedArray(4000)]) assert.equal(LUFTREIN.winter(leer), 0);
});
test('stone is told from what grows, shade counts as growing', () => {
  const N = 100,
    d = foto(mitJedem([[0.257, 0.249, 0.172], MAERZ.rasen, WIESE, STRASSE, MAERZ.strasse, [0.624, 0.533, 0.517], [0.012, 0.012, 0.012]], N)), // prettier-ignore
    w = LUFTREIN.winter(d);
  LUFTREIN.sommer(d, w);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(j => LUFTREIN.stein(d, N, 7, 50, j, 0)), [false, false, false, true, true, true, false]); // prettier-ignore
});
test('the shade in the photo comes up to the light, stone in it turns grey and what grows green, the sun and what has no picture stay', () => {
  // meadow and road in the sun, meadow and road in the shade (the sky's blue on them), a deep shade, no picture
  const N = 400,
    d = foto(mitJedem([[0.08, 0.15, 0.05], [0.2, 0.19, 0.18], [0.012, 0.024, 0.014], [0.02, 0.025, 0.034], [0.002, 0.003, 0.004]], N)), // prettier-ignore
    leer = new Uint8ClampedArray([0, 0, 0, 255]),
    vorher = d.slice(),
    m = 0.1,
    hell = q => 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2],
    steht = k => LUFTREIN.stein(d.subarray(k * N * 4), 20, 20, 9, 9);
  for (let i = 0; i < d.length / 4; i += 170) LUFTREIN.schatten(d, m, i, Math.min(d.length / 4, i + 170));
  LUFTREIN.schatten(leer, m);
  assert.deepEqual([...leer], [0, 0, 0, 255]);
  const lin = q => q.map(v => (v / 255) ** 2.2),
    [wiese, strasse, gras, stein, tief] = [0, 1, 2, 3, 4].map(k => lin(mittel(d, k * N, N))),
    [, , grasV, steinV, tiefV] = [0, 1, 2, 3, 4].map(k => lin(mittel(vorher, k * N, N)));
  assert.deepEqual(d.subarray(0, 2 * N * 4), vorher.subarray(0, 2 * N * 4), 'what the sun shines on stays');
  for (const [name, q, v] of [['grass', gras, grasV], ['stone', stein, steinV], ['deep', tief, tiefV]]) assert.ok(hell(q) > 1.6 * hell(v) && hell(q) < 0.9 * m && hell(q) < 4.6 * hell(v), name + ' ' + hell(v) + ' → ' + hell(q)); // prettier-ignore
  assert.ok(hell(tief) < hell(gras) && hell(gras) < hell(wiese) && hell(stein) < hell(strasse), 'darker stays darker');
  assert.ok(gras[1] > 1.15 * gras[2] && gras[1] > 1.15 * gras[0], 'grass is green ' + gras);
  assert.ok(Math.max(...stein) < 1.3 * Math.min(...stein), 'stone is grey ' + stein);
  assert.deepEqual([steht(2), steht(3)], [false, true]);
});
