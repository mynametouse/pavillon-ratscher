// planer, map: Sicily (docs/planer/karte.md, „Sizilien“). Every place here is a town, a strait or a public garden; the parcels are invented
//   node --no-warnings --test viz3/test/unit/planer_karte_sizilien.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { KACHELFOTO } from '../../src/grund/karte/kachelfoto.js';
import { LAND } from '../../src/grund/karte/laender.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';
import { FLUR } from '../../src/grund/karte/flurstuecke.js';
import { SUCHE } from '../../src/grund/karte/suche.js';

test('which country is this? Sicily has services of its own, and is no German state', () => {
  for (const [ort, lat, lon] of [
    ['Palermo', 38.1157, 13.3615],
    ['Messina', 38.1938, 15.554],
    ['Torre Faro, at the strait', 38.266, 15.645],
    ['Lampedusa', 35.502, 12.604],
    ['Pantelleria', 36.83, 11.945],
    ['Stromboli', 38.8, 15.24],
    ['Pozzallo', 36.73, 14.85],
  ]) {
    assert.equal(LAND.staat(lon, lat), 'IT', ort);
    assert.deepEqual([LAND.dienste(lon, lat, 1.5), LAND.dienstRund(lon, lat, 0.5)], [['SIZ'], ['SIZ']], ort);
    assert.deepEqual([LAND.bei(lon, lat, 2), LAND.rund(lon, lat, 2)], [[], []], ort + ': no German state');
  }
  for (const [ort, lat, lon, staat] of [
    ['Villa San Giovanni, across the strait', 38.219, 15.637, 'IT'],
    ['Reggio Calabria', 38.111, 15.644, 'IT'],
    ['Roma', 41.89, 12.49, 'IT'],
    ['Bolzano', 46.5, 11.35, 'IT'],
    ['Valletta', 35.9, 14.51, ''],
    ['Tunis', 36.8, 10.18, ''],
    ['Innsbruck', 47.27, 11.4, ''],
    ['Weimar', 50.98, 11.33, 'DE'],
  ]) {
    assert.equal(LAND.staat(lon, lat), staat, ort);
    assert.ok(!LAND.sizilien(lon, lat), ort);
  }
  assert.deepEqual(LAND.dienste(11.33, 50.98, 1.5), LAND.bei(11.33, 50.98, 1.5), 'in Germany nothing is different');
  assert.deepEqual([LAND.NAME.SIZ, LAND.name('SIZ'), LAND.IN.SIZ, LAND.zone('SIZ')], [undefined, 'Sizilien', 'auf Sizilien', 33]); // prettier-ignore
});

test('two photos: the newest first, the sharper one behind a switch, every year written down once', () => {
  const ort = { lat: 38.1122, lon: 13.3738 }, // the botanical garden of Palermo
    [neu, alt, ...mehr] = LUFTBILD.ausschnitt({ ort, kasten: [-50, -50, 50, 50], mProPx: 0.25 });
  assert.deepEqual([neu.land, alt.land, mehr.length, neu.b, neu.h], ['SIZ', 'SIZ13', 0, 400, 400]);
  assert.deepEqual([neu, alt].map(q => LUFTBILD.name(q.quelle)), ['Luftbild © AGEA, Ortofoto 2022, CC BY 4.0', 'Luftbild 2012/2013 Regione Siciliana, S.I.T.R., CC BY 4.0']); // prettier-ignore
  assert.deepEqual(LUFTBILD.jahre(ort.lon, ort.lat), [{ land: 'SIZ', jahr: '2022' }, { land: 'SIZ13', jahr: '2013' }]); // prettier-ignore
  assert.match(LUFTBILD.alter(ort.lon, ort.lat), /^Das Luftbild ist von 2022\. /);
  for (const [lon, lat] of [[11.33, 50.98], [12.49, 41.89], [2.35, 48.86]]) assert.deepEqual([LUFTBILD.jahre(lon, lat), LUFTBILD.alter(lon, lat)], [[], '']); // prettier-ignore
  const p = new URL(alt.url).searchParams,
    [w, s, o, n] = p.get('bbox').split(',').map(Number);
  assert.deepEqual([p.get('size'), p.get('bboxSR'), p.get('imageSR'), p.get('format'), p.get('f')], ['400,400', '3857', '3857', 'jpg', 'image']); // prettier-ignore
  assert.ok(Math.abs((o - w) / GRUNDGEO.streckung(38.1122) - 100) < 0.2 && Math.abs(n - s - (o - w)) < 1);
});

test('on the map: tiles of the new photo, the old one where it does not answer or when somebody wants it', () => {
  let aelter = false;
  const L = LUFTBILD.lagen({ aelter: () => aelter }),
    [alt, neu] = ['luftbild', 'luftbild-kacheln'].map(id => L.find(l => l.id === id)),
    wer = (lon, lat) => [alt, neu].map(l => l.wo(lon, lat)),
    K = (z, lon, lat) => [z, ...GRUNDGEO.kachel(z, lon, lat).map(Math.floor)];
  assert.deepEqual([wer(13.3738, 38.1122), wer(11.33, 50.98), wer(12.49, 41.89)], [[false, true], [true, false], [true, false]]); // prettier-ignore
  aelter = true;
  assert.deepEqual([wer(13.3738, 38.1122), wer(11.33, 50.98)], [[true, false], [true, false]], 'in Germany there is one'); // prettier-ignore
  const [z, x, y] = K(18, 13.3738, 38.1122),
    [a, ...mehr] = neu.adressen(z, x, y);
  assert.deepEqual([a.quelle, mehr.length, a.lesbar], ['SIZ', 0, true]);
  assert.ok(a.url.endsWith(`/Ortofoto_AgEA_2022/ImageServer/tile/18/${y}/${x}`), a.url);
  assert.equal(a.sonst.quelle, 'SIZ13');
  assert.match(a.sonst.url, /ortofoto_2013_25cm_sicilia.*size=256,256/);
  const b = alt.adressen(...K(17, 13.3738, 38.1122));
  assert.deepEqual([b.length, b[0].quelle, b[0].lesbar, typeof b[0].faerbe], [1, 'SIZ13', true, 'function']);
  assert.deepEqual(
    [alt, neu].map(l => l.adressen(...K(17, 12.49, 41.89))),
    [[], []],
    'no photo of Rome'
  );
  assert.deepEqual(neu.adressen(...K(17, 11.33, 50.98)), [], 'nobody asks Italy for a garden in Weimar');
});

test('a piece of a photo that only comes in tiles: an address like any other, one picture out of them', async () => {
  const [q] = LUFTBILD.ausschnitt({ ort: { lat: 38.1122, lon: 13.3738 }, kasten: [-120, -100, 120, 100], mProPx: 0.2 }),
    T = KACHELFOTO.teile(q.url),
    [x, y, w, h] = T.feld;
  assert.deepEqual([T.b, T.h], [1200, 1000]);
  // (47 cm a pixel, the finest there is: 240 m are 511 of them)
  assert.ok(Math.abs(w - 511) < 2 && Math.abs(h - 426) < 2 && x >= 0 && y >= 0 && x + w <= T.breit && y + h <= T.hoch, T.feld); // prettier-ignore
  assert.ok(T.teile.length <= 9 && T.teile.every(t => /\/tile\/18\/\d+\/\d+$/.test(t.url)));
  assert.equal(T.teile.length, (T.breit / 256) * (T.hoch / 256));
  const grob = KACHELFOTO.teile(LUFTBILD.adresse('SIZ', [0, 0, 4000, 4000], [500, 500]));
  assert.match(grob.teile[0].url, /\/tile\/14\//, 'no finer than it is wanted');
  assert.equal(KACHELFOTO.teile('https://example.org/wms?SERVICE=WMS&LAYERS=a'), null);

  const alt = [globalThis.createImageBitmap, globalThis.OffscreenCanvas],
    gemalt = [];
  try {
    globalThis.createImageBitmap = async () => ({ close() {} });
    globalThis.OffscreenCanvas = class {
      getContext() {
        return { drawImage: (b, ...wo) => gemalt.push(wo) };
      }
      async convertToBlob({ type }) {
        return new Blob(['x'], { type });
      }
    };
    const gefragt = [],
      dienst = (loch, tot) => async url => (gefragt.push(url), new Response(new Blob(['x'], { type: url.endsWith(loch) ? 'image/png' : 'image/jpeg' }), { status: url.endsWith(tot) ? 500 : 200 })), // prettier-ignore
      letzte = T.teile.at(-1).url.slice(-7);
    const r = await KACHELFOTO.ueber(dienst('#', '#'))(q.url);
    assert.deepEqual([r.headers.get('content-type'), gefragt.length, gemalt.length], ['image/jpeg', T.teile.length, T.teile.length + 1]); // prettier-ignore
    assert.deepEqual(gemalt.at(-1), [...T.feld, 0, 0, 1200, 1000], 'the piece out of them comes last');
    assert.equal((await KACHELFOTO.ueber(dienst(letzte, '#'))(q.url)).headers.get('content-type'), 'image/png', 'the sea stays open'); // prettier-ignore
    await assert.rejects(KACHELFOTO.ueber(dienst('#', letzte))(q.url), /HTTP 500/, 'half a photo is none');
    gefragt.length = 0;
    await KACHELFOTO.ueber(dienst('#', '#'))('https://example.org/wms?a=1');
    assert.deepEqual(gefragt, ['https://example.org/wms?a=1'], 'every other address as it is');
  } finally {
    [globalThis.createImageBitmap, globalThis.OffscreenCanvas] = alt;
  }
});

test('the land register of the Region: how it is asked', () => {
  const f = new URL(FLUR.adresse('SIZ', GRUNDGEO.utm(13.373, 38.111, 33).concat(GRUNDGEO.utm(13.375, 38.113, 33)))).searchParams; // prettier-ignore
  assert.deepEqual([f.get('inSR'), f.get('outSR'), f.get('f'), f.get('geometry').split(',').length], ['25833', '4326', 'geojson', 4]); // prettier-ignore
  assert.match(FLUR.quelle('SIZ').was, /^Grenze, amtliche Flurstücke \(Catasto\)$/);
  assert.match(FLUR.quelle('SIZ').von, /Agenzia delle Entrate/, 'the licence wants it named');
});

test('a parcel as the Region writes it: number, sheet and town, its hole, no area entered', () => {
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], // prettier-ignore
    eins = (nr, ...ringe) => ({ type: 'Feature', id: 1, geometry: { type: 'Polygon', coordinates: ringe }, properties: { COMUNE: 'X999', SEZIONE: ' ', FOGLIO: '12', ALLEGATO: ' ', SVILUPPO: ' ', NUMERO: nr, COMUNE_T: 'Musterdorf' } }), // prettier-ignore
    L = FLUR.lies(JSON.stringify({ type: 'FeatureCollection', features: [eins('34', R(13.99, 37.99, 13.991, 37.991), R(13.9904, 37.9904, 13.9906, 37.9906)), eins('35', R(13.9904, 37.9904, 13.9906, 37.9906))] }), 'SIZ'); // prettier-ignore
  assert.deepEqual(L.map(f => [f.nummer, f.gemarkung, f.land, f.flaeche]), [['34', 'Musterdorf, Foglio 12', 'SIZ', null], ['35', 'Musterdorf, Foglio 12', 'SIZ', null]]); // prettier-ignore
  assert.notEqual(L[0].id, L[1].id);
  assert.ok(!FLUR.teilBei(L[0], 13.9905, 37.9905) && FLUR.teilBei(L[1], 13.9905, 37.9905), 'the house has a parcel of its own in the yard'); // prettier-ignore
  assert.throws(() => FLUR.lies(JSON.stringify({ error: { code: 400 } }), 'SIZ'), /keine Flurst/);
});

test('where the photo ends at sea it is white: that goes, a white roof stays', () => {
  const n = 64,
    meer = i => i % n < 20 || Math.floor(i / n) < 3,
    dach = i => i % n > 40 && i % n < 46 && Math.floor(i / n) > 30 && Math.floor(i / n) < 36,
    da = LUFTBILD.weisseFlecken(i => meer(i) || dach(i), n);
  assert.ok(da[10 * n + 5] && da[10 * n + 20] && !da[10 * n + 22], 'the sea and one cell of its rim');
  assert.ok(!da[33 * n + 43], 'the roof');
  assert.equal(LUFTBILD.weisseFlecken(dach, n), null);
});

// ---------------- the search ----------------
const IT = { town: 'Cefalù', state: 'Sizilien', 'ISO3166-2-lvl4': 'IT-82', postcode: '90015', country: 'Italien', country_code: 'it' }, // prettier-ignore
  STADT = { lat: '38.035', lon: '14.0245', name: 'Cefalù', category: 'boundary', type: 'administrative', addresstype: 'town', place_rank: 16, boundingbox: ['37.98', '38.05', '13.9', '14.1'], address: IT }, // prettier-ignore
  EIS = { lat: '49.5', lon: '8.35', name: 'Eiscafé Cefalù', category: 'amenity', type: 'ice_cream', addresstype: 'amenity', place_rank: 30, address: { road: 'Musterweg', house_number: '3', town: 'Musterstadt', state: 'Bayern', country_code: 'de' } }; // prettier-ignore
const antworte = je => {
  const gefragt = [];
  return [gefragt, async u => {
    const q = new URL(u).searchParams;
    gefragt.push([q.get('countrycodes'), q.get('q')]);
    return { ok: true, json: async () => je(q.get('countrycodes'), q.get('q')) };
  }]; // prettier-ignore
};

test('the search: Italian words are asked in Italy, and written out as the service knows them', async () => {
  for (const [getippt, wird] of [
    ['Via Roma 12, Cefalù', 'Via Roma 12, Cefalù'],
    ['C.da Santa Lucia snc, 90015 Cefalù (PA)', 'Contrada Santa Lucia, 90015 Cefalù'],
    ['P.zza Duomo n. 3, Cefalù', 'Piazza Duomo 3, Cefalù'],
    ['v.le Regina Margherita, Palermo', 'Viale Regina Margherita, Palermo'],
    ['Cefalù, Sizilien', 'Cefalù, Sizilien'],
    // (German ones stay German)
    ['Viareggiostraße 3, Musterstadt', ''],
    ['Bahnhofstraße 12, Weimar', ''],
    ['Am Via 3', 'Am Via 3'],
    ['Cefalù', ''],
  ])
    assert.equal(SUCHE.italienisch(getippt), wird, getippt);
  const [gefragt, holen] = antworte(land => (land === 'it' ? [{ ...STADT, name: 'Via Roma', category: 'highway', type: 'tertiary', addresstype: 'road', place_rank: 26, address: { ...IT, road: 'Via Roma' } }] : [])), // prettier-ignore
    [t] = await SUCHE.finde('Via Roma 12, Cefalù (PA)', { holen });
  assert.deepEqual(gefragt, [['it', 'Via Roma 12, Cefalù']]);
  assert.deepEqual([t.name, t.dazu, t.land, t.bundesland, t.ort, t.haus], ['Via Roma', '90015 Cefalù, Sizilien, Italien', 'IT', null, 'Cefalù', false]); // prettier-ignore
});

test('the search: a street no map knows leads to its town, and says so', async () => {
  const [gefragt, holen] = antworte((land, q) => (land === 'it' && q === 'Cefalù' ? [STADT] : [])),
    [t] = await SUCHE.finde('C.da Muster snc, 90015 Cefalù (PA)', { holen });
  assert.deepEqual(gefragt, [['it', 'Contrada Muster, 90015 Cefalù'], ['it', 'Cefalù']]); // prettier-ignore
  assert.deepEqual([t.name, t.statt], ['Cefalù', 'Contrada Muster']);
});

test('the search: Germany first; only where it knows no such place but an inn of that name, the one in Italy', async () => {
  let [gefragt, holen] = antworte(land => (land === 'it' ? [{ ...STADT, name: 'Taormina' }] : [{ ...EIS, name: 'Bar Taormina' }])); // prettier-ignore
  const L = await SUCHE.finde('Taormina ', { holen });
  assert.deepEqual(gefragt.map(q => q[0]), ['de', 'it']); // prettier-ignore
  assert.deepEqual(L.map(t => [t.name, t.land]), [['Taormina', 'IT'], ['Bar Taormina', 'DE']]); // prettier-ignore
  // an address, a town: one question, as ever
  [gefragt, holen] = antworte(() => [EIS]);
  await SUCHE.finde('Musterweg 3, Musterstadt', { holen });
  await SUCHE.finde('Eiscafé Cefalù Musterweg', { holen });
  assert.deepEqual(gefragt.map(q => q[0]), ['de', 'de']); // prettier-ignore
});

test('coordinates of Sicily, either way round', async () => {
  const nie = () => assert.fail('asked for nothing');
  for (const q of ['37.99, 13.99', '37,99 13,99', '13.99, 37.99', '37°59\'24"N 13°59\'24"E']) {
    const [t] = await SUCHE.finde(q, { holen: nie });
    assert.deepEqual([+t.lat.toFixed(3), +t.lon.toFixed(3), t.land, t.bundesland], [37.99, 13.99, 'IT', null], q);
  }
  const k = q => Object.values(SUCHE.koordinaten(q));
  assert.deepEqual(k('10.7692, 50.4991'), [50.4991, 10.7692], 'Germany as before');
  assert.deepEqual(k('50.4991, 10.7692'), [50.4991, 10.7692]);
});
