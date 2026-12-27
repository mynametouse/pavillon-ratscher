// The aerial photo in the 3D garden of any property (src/grund/welt/luftbild_rein.js, src/grund/karte/luftbild.js): which piece of the ground it shows, whose photo it is, what of the packet
// is drawn over it. Pure, in node, with the invented gardens
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';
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
  assert.deepEqual(Z.haus[0], p.bestand.find(d => d.typ === 'haus').grundriss);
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
