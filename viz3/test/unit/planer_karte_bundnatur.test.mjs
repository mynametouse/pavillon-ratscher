// The landscape protection areas of the whole country (viz3/src/grund/karte/bundnatur.js). No network: planer_karte_bfn.mjs answers as the real service does.
//   node --test viz3/test/unit/planer_karte_bundnatur.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUNDNATUR } from '../../src/grund/karte/bundnatur.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { RECHTECK } from './planer_karte_bfg.mjs';
import { bfn } from './planer_karte_bfn.mjs';

const ORT = { lat: 50.973, lon: 11.3345, bundesland: 'TH' },
  GARTEN = RECHTECK(-20, -15, 20, 15),
  K = { b: 100, h: 80, m: 0.5, x0: -25, y1: 20 }, // 50 m wide, 40 m high
  WEIT = RECHTECK(-900, -900, 900, 900),
  frage = (gebiete, o = {}) => BUNDNATUR.fuer({ ort: ORT, grenze: o.grenze || GARTEN }, K, { ...bfn(gebiete, { ort: ORT, ...o }), ...(o.geduld && { geduld: o.geduld }) }), // prettier-ignore
  anteil = g => g.K.reduce((s, v) => s + v, 0) / g.K.length,
  bei = (g, x, y) => g.K[Math.floor((K.y1 - y) / K.m) * K.b + Math.floor((x - K.x0) / K.m)],
  nah = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b} ± ${tol}`),
  kurz = L => L.map(g => [g.art, g.name, g.zone, anteil(g)]);

test('a property inside one: its name, and all of it', async () => {
  assert.deepEqual(kurz(await frage([{ name: 'Mittlere Elbe', ring: WEIT }])), [['lsg', 'Mittlere Elbe', '', 1]]);
});

test('where it lies, to half a metre: east, west, north and south as they are', async () => {
  const [g] = await frage([{ name: 'Ilmaue', ring: RECHTECK(5, -900, 900, 10) }]);
  nah(anteil(g), (20 / 50) * (30 / 40), 0.02);
  assert.deepEqual([bei(g, 6, 9), bei(g, 4, 9), bei(g, 6, 11), bei(g, 20, -19)], [1, 0, 0, 1]);
});

test('islands that are left out, areas in several parts, two that lie over each other', async () => {
  const [g] = await frage([{ name: 'A', ring: WEIT, loecher: [RECHTECK(-5, -5, 5, 5)] }]);
  assert.deepEqual([bei(g, 0, 0), bei(g, 10, 0)], [0, 1]);
  const [h, ...mehr] = await frage([{ name: 'A', teile: [[RECHTECK(-900, -900, -10, 900)], [RECHTECK(10, -900, 900, 900), RECHTECK(12, -5, 18, 5)]] }]); // prettier-ignore
  assert.deepEqual([mehr.length, bei(h, -15, 0), bei(h, 0, 0), bei(h, 11, 0), bei(h, 15, 0)], [0, 1, 0, 1, 0]);
  const L = await frage([
    { name: 'A', ring: WEIT },
    { name: 'B', ring: RECHTECK(0, -900, 900, 900) },
  ]);
  assert.deepEqual(L.map(q => [q.name, anteil(q)]), [['A', 1], ['B', 0.5]]); // prettier-ignore
  // (the state's list may hold one area in several pieces, each an entry of its own)
  const S = await frage([{ name: 'A', ring: RECHTECK(-900, -900, 0, 900) }, { name: 'A', ring: RECHTECK(0, -900, 900, 900) }]); // prettier-ignore
  assert.deepEqual(kurz(S), [['lsg', 'A', '', 1]]);
});

test('nothing there: two short questions, both at once', async () => {
  const D = bfn([{ name: 'A', ring: RECHTECK(200, 200, 900, 900) }], { ort: ORT });
  assert.deepEqual(await BUNDNATUR.fuer({ ort: ORT, grenze: GARTEN }, K, D), []);
  assert.deepEqual(D.gefragt.sort(), ['wfs', 'wms']);
});

test('the outlines do not come, or not in time: what the map shows in the middle holds for the whole', async () => {
  assert.deepEqual(kurz(await frage([{ name: 'A', ring: RECHTECK(-900, -900, 10, 900) }], { aus: 'wfs' })), [['lsg', 'A', '', 1]]); // prettier-ignore
  assert.deepEqual(kurz(await frage([{ name: 'A', ring: WEIT }], { haengt: 'wfs', geduld: 60 })), [['lsg', 'A', '', 1]]); // prettier-ignore
  // … and where it shows nothing there, a corner may still lie in one: nobody knows
  assert.equal(await frage([{ name: 'A', ring: RECHTECK(10, -900, 900, 900) }], { aus: 'wfs' }), null);
});

test('the map does not answer: the outlines are enough. Neither does: no answer is none', async () => {
  assert.deepEqual(kurz(await frage([{ name: 'A', ring: WEIT }], { aus: 'wms' })), [['lsg', 'A', '', 1]]);
  assert.deepEqual(await frage([], { aus: 'wms' }), []);
  assert.equal(await frage([{ name: 'A', ring: WEIT }], { aus: 'wfs wms' }), null);
  const t0 = Date.now();
  assert.equal(await frage([{ name: 'A', ring: WEIT }], { haengt: 'wfs wms', geduld: 60 }), null);
  assert.ok(Date.now() - t0 < 1500);
  assert.equal(await BUNDNATUR.fuer({ ort: ORT, grenze: GARTEN }, K, { holen: () => Promise.reject(new TypeError('Failed to fetch')) }), null); // prettier-ignore
});

test('outlines in degrees, or north first: read all the same. None that makes sense: what the map shows holds', async () => {
  const ring = RECHTECK(5, -900, 900, 10);
  for (const ordnung of ['grad', 'nord']) {
    const [g] = await frage([{ name: 'A', ring }], { ordnung });
    assert.deepEqual([bei(g, 6, 9), bei(g, 4, 9), bei(g, 6, 11), bei(g, 20, -19)], [1, 0, 0, 1], ordnung);
  }
  for (const ordnung of ['krumm', 'ohne'])
    assert.deepEqual(kurz(await frage([{ name: 'A', ring: WEIT }], { ordnung })), [['lsg', 'A', '', 1]], ordnung);
  assert.equal(await frage([{ name: 'A', ring: RECHTECK(10, -900, 900, 900) }], { ordnung: 'ohne' }), null);
});

test('the point that is asked lies inside the property, whatever its form', async () => {
  const winkel = [[-20, -15], [20, -15], [20, -8], [-13, -8], [-13, 15], [-20, 15]], // prettier-ignore
    schraeg = [[-20, -15], [-19, -15], [20, 14], [20, 15], [19, 15], [-20, -14]]; // prettier-ignore
  for (const grenze of [GARTEN, winkel, schraeg]) {
    const D = bfn([], { ort: ORT });
    await BUNDNATUR.fuer({ ort: ORT, grenze }, K, D);
    assert.ok(GBFORM.drin(grenze, ...D.punkt), JSON.stringify([grenze, D.punkt]));
  }
});

test('an area without a name is one, too', async () => {
  assert.deepEqual(kurz(await frage([{ name: null, ring: WEIT }])), [['lsg', '', '', 1]]);
});

test('its source, as the licence wants it named', () => {
  const { was, von, lizenz, link } = BUNDNATUR.QUELLE;
  assert.deepEqual([was, lizenz], ['Landschaftsschutzgebiete', 'GeoNutzV']);
  assert.match(von, /Bundesamt für Naturschutz \(BfN\) \(Daten bearbeitet\)$/);
  assert.match(link, /^https:/);
});
