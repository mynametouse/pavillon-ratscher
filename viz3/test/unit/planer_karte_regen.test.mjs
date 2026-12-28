// Where the water stands in a heavy rain (viz3/src/grund/karte/starkregen.js): the colours of the official map become depths, the depths a sentence about the property. No network, made-up pictures.
//   node --test viz3/test/unit/planer_karte_regen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { STARKREGEN as R } from '../../src/grund/karte/starkregen.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';

const WEIMAR = { lat: 50.973, lon: 11.3345 },
  MUENCHEN = { lat: 48.1351, lon: 11.582 },
  STUTTGART = { lat: 48.7758, lon: 9.1829 },
  SAAR = { lat: 49.2402, lon: 6.9969 },
  WIEN = { lat: 48.2082, lon: 16.3738 },
  KASTEN = [-40, -30, 40, 30],
  FARBE = [[255, 255, 255, 0], [204, 236, 255, 255], [153, 204, 255, 255], [110, 153, 255, 255], [61, 102, 255, 255], [0, 51, 204, 255], [8, 48, 107, 255]]; // prettier-ignore
// a picture as the service sends it: becken [[x0, y0, x1, y1, class] …] in metres, everything else dry
const bild = (becken, [w, s, o, n] = KASTEN, m = 0.5) => {
  const b = Math.round((o - w) / m),
    h = Math.round((n - s) / m),
    data = new Uint8ClampedArray(b * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < b; i++) {
      const x = w + (i + 0.5) * m,
        y = n - (j + 0.5) * m,
        q = Math.max(0, ...becken.filter(k => x > k[0] && x < k[2] && y > k[1] && y < k[3]).map(k => k[4]));
      data.set(FARBE[q], (j * b + i) * 4);
    }
  return { data, width: b, height: h };
};
// the service: gives this picture, and remembers what it was asked for
const dienst = (becken, gefragt = []) => ({
  gefragt,
  pixel: async (url, b, h) => (gefragt.push([url, b, h]), bild(becken)),
});
const karte = (becken, wo = {}) => R.hole({ ort: WEIMAR, kasten: KASTEN, ...wo }, dienst(becken));
const RECHTECK = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore

test('one question to the federal service, for the box round the property and the rain that is wanted', async () => {
  const D = dienst([]);
  await R.hole({ ort: WEIMAR, kasten: KASTEN }, D);
  await R.hole({ ort: WEIMAR, kasten: KASTEN, stufe: 'extrem' }, D);
  assert.equal(D.gefragt.length, 2);
  const [url, b, h] = D.gefragt[0],
    q = new URL(url).searchParams,
    K = q.get('bbox').split(',').map(Number),
    [w, s] = GRUNDGEO.merc(...GRUNDGEO.grad(WEIMAR, -40, -30)),
    [o, n] = GRUNDGEO.merc(...GRUNDGEO.grad(WEIMAR, 40, 30));
  assert.match(url, /^https:\/\/sgx\.geodatenzentrum\.de\/wms_starkregen\?/);
  assert.deepEqual(
    [q.get('layers'), q.get('crs'), q.get('transparent'), q.get('width'), q.get('height')],
    ['tiefe_agw', 'EPSG:3857', 'true', '160', '120']
  );
  assert.deepEqual([b, h], [160, 120]);
  [w, s, o, n].forEach((v, i) => assert.ok(Math.abs(v - K[i]) < 0.02, `${v} ${K[i]}`));
  assert.equal(new URL(D.gefragt[1][0]).searchParams.get('layers'), 'tiefe_extrem');
});

test('the seven colours are read as depths, north is up', async () => {
  const K = await karte([[10, 10, 20, 20, 1], [-20, 10, -10, 20, 3], [10, -20, 20, -10, 6]]); // prettier-ignore
  assert.deepEqual(
    [R.tiefe(K, 15, 15), R.tiefe(K, -15, 15), R.tiefe(K, 15, -15), R.tiefe(K, -15, -15), R.tiefe(K, 400, 0)],
    [1, 3, 6, 0, 0]
  );
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(R.spanne), [
    '10 bis 30 cm',
    '30 bis 50 cm',
    '50 cm bis 1 m',
    '1 bis 2 m',
    '2 bis 4 m',
    'über 4 m',
  ]);
});

test('a picture in other colours is not believed', async () => {
  const fremd = { pixel: async () => { const p = bild([]); p.data.fill(90); return p; } }; // prettier-ignore
  await assert.rejects(R.hole({ ort: WEIMAR, kasten: KASTEN }, fremd), /Starkregenkarte/);
});

test('how much of the property is wet, and how deep: not what lies beyond the border, not under a house, not a speck', async () => {
  const grund = RECHTECK(-20, -20, 20, 20),
    K = await karte([[0, 0, 10, 8, 2], [2, 2, 5, 4, 3], [25, 0, 35, 20, 5], [-15, -15, -14, -14, 4], [-18, 10, -10, 18, 1]]), // prettier-ignore
    alles = R.bilanz(K, grund),
    ohneHaus = R.bilanz(K, grund, [RECHTECK(-19, 9, -9, 19)]);
  // 80 m² and 64 m²: the single square metre is a speck
  assert.ok(Math.abs(alles.nass - 144) < 3, String(alles.nass));
  assert.equal(alles.tief, 3);
  assert.ok(Math.abs(alles.anteil - 0.09) < 0.004, String(alles.anteil));
  assert.ok(Math.abs(ohneHaus.nass - 80) < 3, String(ohneHaus.nass));
});

test('what it says of the property', async () => {
  const grund = RECHTECK(-20, -20, 20, 20),
    satz = async becken => R.satz(R.bilanz(await karte(becken), grund));
  assert.equal(await satz([]), 'Auf deinem Grundstück steht nirgends mehr als 10 cm Wasser.');
  assert.equal(await satz([[25, 0, 35, 20, 5]]), 'Auf deinem Grundstück steht nirgends mehr als 10 cm Wasser.');
  assert.equal(
    await satz([[0, 0, 10, 8, 2]]),
    'Auf 80 m² deines Grundstücks (5 %) steht Wasser, an der tiefsten Stelle 30 bis 50 cm.'
  );
  assert.equal(await satz([[0, 0, 3, 3, 1]]), 'Auf 9 m² deines Grundstücks steht Wasser, 10 bis 30 cm hoch.');
  assert.equal(await satz([[-20, -20, 20, 20, 1]]), 'Dein ganzes Grundstück steht unter Wasser, 10 bis 30 cm hoch.');
});

test('the water under a thing: what covers a good part of it, not what touches its edge', async () => {
  const K = await karte([[0, 0, 10, 10, 1], [0, 0, 3, 3, 2]]); // prettier-ignore
  assert.equal(R.unter(K, RECHTECK(5, 5, 8, 8)), 1);
  assert.equal(R.unter(K, RECHTECK(1, 1, 3, 3)), 2);
  assert.equal(R.unter(K, RECHTECK(9.6, 2, 14, 6)), 0);
  assert.equal(R.unter(K, RECHTECK(20, 20, 24, 24)), 0);
  // something as small as a post
  assert.equal(R.unter(K, RECHTECK(5, 5, 5.2, 5.2)), 1);
});

test('two states have no such map yet, abroad nobody is asked, the Saarland knows one rain only', async () => {
  // (the service has no layer of that name: it answers with a report instead of a picture)
  const ohne = { gefragt: [], pixel: async url => { ohne.gefragt.push(new URL(url).searchParams.get('layers')); throw new Error('kein Bild (text/xml): LayerNotDefined'); } }; // prettier-ignore
  assert.equal((await R.hole({ ort: MUENCHEN, kasten: KASTEN }, ohne)).fehlt, 'BY');
  assert.equal((await R.hole({ ort: STUTTGART, kasten: KASTEN }, ohne)).fehlt, 'BW');
  // (their own layers, not the common one: there the neighbour's water would be all one sees near the border)
  assert.deepEqual(ohne.gefragt, ['by_tiefe_agw', 'bw_tiefe_agw']);
  // … and the day it comes it is used at once
  assert.equal((await R.hole({ ort: MUENCHEN, kasten: KASTEN }, dienst([[0, 0, 9, 9, 1]]))).fehlt, undefined);
  assert.equal((await karte([])).fehlt, undefined);
  const D = dienst([]);
  assert.equal((await R.hole({ ort: WIEN, kasten: KASTEN }, D)).fehlt, 'ausland');
  assert.equal(D.gefragt.length, 0);
  assert.deepEqual([R.stufen(WEIMAR), R.stufen(SAAR)], [['selten', 'extrem'], ['selten']]);
});

test('no answer: a sentence for people', async () => {
  const tot = { pixel: async () => { throw new Error('HTTP 502'); } }; // prettier-ignore
  await assert.rejects(
    R.hole({ ort: WEIMAR, kasten: KASTEN }, tot),
    /^Error: Die amtliche Starkregenkarte antwortet gerade nicht\.$/
  );
});

test('the water as a surface: as deep in the middle as the map says, 10 cm at its edge, nothing on dry land', async () => {
  const K = await karte([[-10, -10, 10, 10, 2]]),
    D = R.meter(K),
    bei = (x, y) => D[Math.floor((30 - y) / 0.5) * K.b + Math.floor((x + 40) / 0.5)];
  assert.ok(Math.abs(bei(0, 0) - 0.4) < 0.02, String(bei(0, 0)));
  assert.ok(bei(9.3, 0) > 0.1 && bei(11.2, 0) < 0.1, `${bei(9.3, 0)} ${bei(11.2, 0)}`);
  assert.equal(bei(20, 20), 0);
});

test('the source says whose map it is, as its licence wants it', () => {
  const q = R.quelle();
  assert.match(q.von, /^© BKG \(20\d\d\)$/);
  assert.equal(q.lizenz, 'dl-de/by-2-0');
  assert.match(q.daten, /datenquellen_hwk_srg\.pdf$/);
});
