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
