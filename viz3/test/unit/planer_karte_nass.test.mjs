// The wet places of a property for its packet (viz3/src/grund/karte/nass.js): the map of heavy rain as outlines in metres, and back. No network, made-up pictures.
//   node --test viz3/test/unit/planer_karte_nass.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { NASS } from '../../src/grund/karte/nass.js';
import { STARKREGEN } from '../../src/grund/karte/starkregen.js';
import { REGENREIN } from '../../src/grund/welt/regen_rein.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const WEIMAR = { lat: 50.973, lon: 11.3345, bundesland: 'TH' },
  RECHTECK = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  GARTEN = RECHTECK(-20, -20, 20, 20),
  in_ = (k, x, y) => x > k[0] && x < k[2] && y > k[1] && y < k[3];
// a map with pools [[x0, y0, x1, y1, class] …], the last that covers a place counts
const karte = (becken, [w, s, o, n] = [-45, -45, 45, 45], m = 0.5) => {
  const b = Math.round((o - w) / m),
    h = Math.round((n - s) / m),
    K = new Uint8Array(b * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < b; i++) {
      const q = becken.filter(k => in_(k, w + (i + 0.5) * m, n - (j + 0.5) * m)).pop();
      if (q) K[j * b + i] = q[4];
    }
  return { K, b, h, x0: w, y1: n, m, stufe: 'selten' };
};
const nah = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b} ± ${tol}`);

test('a pool becomes outlines in metres, one for each depth, the deeper inside the shallower', () => {
  const F = NASS.flaechen(karte([[0, 0, 12, 10, 1], [3, 3, 9, 7, 2]]), GARTEN); // prettier-ignore
  assert.deepEqual(F.map(f => f.ab), [0.1, 0.3]); // prettier-ignore
  nah(GBFORM.inhalt(F[0].umriss), 120, 6);
  nah(GBFORM.inhalt(F[1].umriss), 24, 3);
  assert.ok(F[1].umriss.every(p => GBFORM.drin(F[0].umriss, ...p)));
  assert.ok(F[0].umriss.length <= 14, `${F[0].umriss.length} points`);
  assert.ok(F.every(f => f.umriss.flat().every(v => Math.abs(v * 10 - Math.round(v * 10)) < 1e-6) && !f.loecher));
});

test('water beyond the border is cut off a few metres outside: the border may still be put right', () => {
  const F = NASS.flaechen(karte([[10, -5, 40, 5, 1], [30, 20, 40, 40, 3]]), GARTEN); // prettier-ignore
  assert.equal(F.length, 1);
  nah(Math.max(...F[0].umriss.map(p => p[0])), 25, 0.6);
});

test('a dry island in the water is a hole', () => {
  const F = NASS.flaechen(karte([[-12, -12, 12, 12, 1], [-5, -5, 5, 5, 0]]), GARTEN); // prettier-ignore
  assert.equal(F.length, 1);
  nah(GBFORM.inhalt(F[0].umriss), 576, 15);
  assert.equal(F[0].loecher.length, 1);
  nah(GBFORM.inhalt(F[0].loecher[0]), 100, 8);
});

test('… and water on such an island is water again', () => {
  const F = NASS.flaechen(karte([[-15, -15, 15, 15, 1], [-9, -9, 9, 9, 0], [-3, -3, 3, 3, 1]]), GARTEN); // prettier-ignore
  assert.deepEqual(F.map(f => (f.loecher || []).length), [1, 0]); // prettier-ignore
});

test('puddles of a square metre are left out; nothing wet is an empty list', () => {
  assert.deepEqual(NASS.flaechen(karte([[0, 0, 1, 1, 1], [5, 5, 6, 6, 2]]), GARTEN), []); // prettier-ignore
  assert.deepEqual(NASS.flaechen(karte([]), GARTEN), []);
});

test('read back, the outlines say the same as the map', () => {
  const B = [[-12, -12, 12, 8, 1], [-8, -8, 8, 4, 2], [-4, -4, 4, 0, 4], [5, -11, 11, -8, 0]], // prettier-ignore
    K = karte(B),
    Z = NASS.raster(JSON.parse(JSON.stringify(NASS.flaechen(K, GARTEN))));
  let n = 0;
  for (let x = -19.5; x < 20; x += 1.5)
    for (let y = -19.5; y < 20; y += 1.5) {
      if (B.some(k => [k[0], k[2]].some(v => Math.abs(x - v) < 0.8) || [k[1], k[3]].some(v => Math.abs(y - v) < 0.8)))
        continue;
      n++;
      assert.equal(STARKREGEN.tiefe(Z, x, y), STARKREGEN.tiefe(K, x, y), `at ${x}, ${y}`);
    }
  assert.ok(n > 300, String(n));
  assert.equal(STARKREGEN.tiefe(NASS.raster([]), 0, 0), 0);
});

// the service: a pool of 20 cm in the middle of what is asked for
const dienst = (gefragt, kaputt) => ({
  pixel: async (url, b, h) => {
    gefragt.push([url, b, h]);
    if (kaputt) throw new Error('HTTP 502');
    const data = new Uint8ClampedArray(b * h * 4);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < b; i++)
        if (Math.hypot(i - b / 2, j - h / 2) < 12) data.set([204, 236, 255, 255], (j * b + i) * 4);
    return { data, width: b, height: h };
  },
});

test('a park with many pools is read back at once: its garden waits for that when it opens', () => {
  const F = Array.from({ length: 128 }, (_, i) => {
    const [x, y] = [-180 + 24 * (i % 16), -80 + 22 * Math.floor(i / 16)];
    return { ab: 0.1, umriss: Array.from({ length: 16 }, (_, k) => [x + 6 * Math.cos((k * Math.PI) / 8), y + 6 * Math.sin((k * Math.PI) / 8)]) }; // prettier-ignore
  });
  const vor = performance.now(),
    K = NASS.raster(F),
    ms = performance.now() - vor;
  nah(
    K.K.reduce((s, k) => s + k, 0) * K.m * K.m,
    F.reduce((s, f) => s + GBFORM.inhalt(f.umriss), 0),
    150
  );
  assert.ok(ms < 300, `${Math.round(ms)} ms`);
});

test('one question for the property and a strip round it; the answer goes into the packet with its source', async () => {
  const G = [],
    n = await NASS.fuer({ ort: WEIMAR, grenze: GARTEN }, dienst(G));
  assert.equal(G.length, 1);
  assert.match(G[0][0], /tiefe_agw/);
  assert.ok(G[0][1] >= 100 && G[0][1] <= 120, `${G[0][1]} pixels`);
  assert.equal(n.jahre, 100);
  assert.match(n.stand, /^\d{4}-\d\d-\d\d$/);
  assert.equal(n.flaechen.length, 1);
  nah(GBFORM.inhalt(n.flaechen[0].umriss), Math.PI * 36, 6);
  const p = NASS.trageEin(NASS.trageEin(GRUND.leer({ ort: WEIMAR, grenze: GARTEN }), n), n);
  assert.equal(p.quellen.length, 1);
  assert.match(p.quellen[0].von, /^© BKG \(\d{4}\)$/);
  assert.equal(p.quellen[0].lizenz, 'dl-de/by-2-0');
  assert.deepEqual(GRUND.lies(p).paket.nass, n);
});

test('no such map there, or it does not come: no field, and nothing else goes wrong', async () => {
  const p = GRUND.leer({ ort: WEIMAR, grenze: GARTEN });
  assert.equal(await NASS.fuer({ ort: WEIMAR, grenze: GARTEN }, dienst([], true)), null);
  assert.equal(await NASS.fuer({ ort: { lat: 48.2082, lon: 16.3738 }, grenze: GARTEN }, dienst([])), null);
  assert.equal(NASS.trageEin(p, null), p);
});

test('the adviser speaks from the packet alone', () => {
  const K = NASS.raster(NASS.flaechen(karte([[0, 0, 12, 10, 1], [2, 2, 10, 8, 2]]), GARTEN)), // prettier-ignore
    ding = (id, x, y) => ({ id, typ: 'x', x, y, az: 0, B: { foot: { hx: 1.5, hy: 1.5, ver: 0 }, facts: { geschlossen: true, name: id } } }), // prettier-ignore
    L = REGENREIN.rat([ding('Laube', 6, 5), ding('Hütte', -10, -10)], K);
  assert.deepEqual(L.map(w => w.text), ['Laube: Bei Starkregen steht hier Wasser, 30 bis 50 cm hoch.']); // prettier-ignore
});

test('a share of the property, not of the piece the outlines cover', () => {
  const Z = NASS.raster(NASS.flaechen(karte([[0, 0, 16, 10, 1]]), GARTEN)), // prettier-ignore
    { m2, anteil } = STARKREGEN.bilanz(Z, GARTEN);
  nah(m2, 1600, 1);
  nah(anteil, 0.1, 0.01);
});

test('a file from elsewhere may say anything: what is no outline near the property is left out', () => {
  const gut = { ab: 0.1, umriss: RECHTECK(0, 0, 10, 10) },
    Z = NASS.raster([
      gut,
      null,
      7,
      { ab: 0.1 },
      { ab: 'x', umriss: RECHTECK(0, 0, 9, 9) },
      { ab: 0.1, umriss: 'x' },
      { ab: 0.1, umriss: [[0, 0], [1, null], [2, 2]] }, // prettier-ignore
      { ab: 0.3, umriss: RECHTECK(-1e9, -1e9, 1e9, 1e9) },
      { ab: 0.3, umriss: RECHTECK(2, 2, 6, 6), loecher: [5, null, [[1]]] },
    ]);
  assert.ok(Z.b <= 20 && Z.h <= 20, `${Z.b} × ${Z.h}`);
  assert.deepEqual([STARKREGEN.tiefe(Z, 8, 8), STARKREGEN.tiefe(Z, 4, 4)], [1, 2]);
  for (const f of [undefined, null, 'x', {}, 5]) assert.equal(STARKREGEN.tiefe(NASS.raster(f), 0, 0), 0);
});
