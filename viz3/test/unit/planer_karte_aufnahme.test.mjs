// The day the aerial photo was taken (src/grund/karte/aufnahme.js): six states tell it for a point of their photo, each in its own words. In node, with answers as they came on
// 27.12.2026 for public parks
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AUFNAHME } from '../../src/grund/karte/aufnahme.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';

const ANTWORT = {
  BY: "GetFeatureInfo results:\n\nLayer 'by_dop20_info'\n  Feature 13: \n    nummer = '124028'\n    unr = '0'\n    ua = '24.08.2024'\n",
  BB: "GetFeatureInfo results:\n\nLayer 'bb_dop_info'\n  Feature 10012: \n    Produkt = 'DOP'\n    Blattnummer = '33366-5807'\n    Ersterstellung = '30.04.2024'\n",
  MV: "GetFeatureInfo results:\n\nLayer 'mv_dop_info'\n  Feature 1847: \n    Name = '33_262_5946'\n    Nummer = 'Bildflug 2025 Los1'\n    Befliegungsjahr = '2025'\n    Befliegungszeitraum = '2025-04-28'\n    CSW-Anfrage = 'https://example.org/api?Version=2.0.2&outputSchema=http://www.isotc211.org/2005/gmd'\n",
  RP: "GetFeatureInfo results:\n\nLayer 'rp_dop20_info'\n  Feature 522: \n\nLayer 'metadaten'\n  Feature 522: \n    gid = '522'\n    publikation = '2023-12-23 08:06:54.327'\n    name = 'dop20rgbi_32330_5512'\n    erstellung = '08.09.2023'\n    aktualisierung = 'n/a'\n",
  SN: '{ "type": "FeatureCollection", "features": [ { "type": "Feature", "geometry": null, "properties": { "FID": "0", "Gebiet": "Dresden", "Datum": "19.03. + 07.04.2024", "ROHDOP": "DOP" }, "layerName": "sn_dop_020_info" } ] }',
  TH: '<xml version="1.0" encoding="UTF-8">\n_featuremember_$#$Name=32_664_5649$#$Titel=n/a$#$Erstellung=02.05.2024$#$Publikation=2024-11$#$CSW-Anfrage=https://example.org/csw?VERSION=2.0.2$#$Bezug=bDOM\n',
};

test('the day out of the answer of each state, not the day it was published', () => {
  const T = Object.fromEntries(Object.entries(ANTWORT).map(([k, t]) => [k, AUFNAHME.lies(k, t)]));
  assert.deepEqual(T, { BY: '2024-08-24', BB: '2024-04-30', MV: '2025-04-28', RP: '2023-09-08', SN: '2024-04-07', TH: '2024-05-02' }); // prettier-ignore
  // nothing there, or something that cannot be
  assert.equal(AUFNAHME.lies('RP', "Layer 'metadaten'\n    erstellung = 'n/a'\n"), '');
  assert.equal(AUFNAHME.lies('TH', '<html>Wartung am 01.01.2027</html>'), '');
  assert.equal(AUFNAHME.lies('BY', "ua = '31.13.2024'"), '');
});

test('the month in words, for a state that says only the year, the year', () => {
  assert.equal(AUFNAHME.wort('2024-05-02'), 'Mai 2024');
  assert.equal(AUFNAHME.wort('2024-03-19'), 'März 2024');
  assert.equal(AUFNAHME.wort('2026'), '2026');
  assert.equal(AUFNAHME.wort(''), '');
});

test('asked once for a place, for a point of the photo of its state; the source says it from then on', async () => {
  const ort = { lat: 50.9774, lon: 11.3365 },
    gefragt = [],
    holen = async url => (gefragt.push(url), new Response(ANTWORT.TH));
  assert.equal(AUFNAHME.kennt('TH', ort), '');
  assert.deepEqual(await Promise.all([LUFTBILD.tag('TH', ort, { holen }), LUFTBILD.tag('TH', ort, { holen })]), ['2024-05-02', '2024-05-02']); // prettier-ignore
  assert.equal(gefragt.length, 1);
  const p = new URL(gefragt[0]).searchParams;
  assert.deepEqual([p.get('REQUEST'), p.get('QUERY_LAYERS'), p.get('I'), p.get('J')], ['GetFeatureInfo', 'th_dop_info', '50', '50']); // prettier-ignore
  assert.equal(
    AUFNAHME.kennt('TH', { lat: 50.9776, lon: 11.3367 }),
    '2024-05-02',
    'a few steps away it is the same photo'
  );
  assert.equal(AUFNAHME.kennt('TH', { lat: 51.2, lon: 11.3365 }), '');
  assert.equal(LUFTBILD.quelle('TH', ort).stand, '2024-05-02');
  assert.match(LUFTBILD.lagen()[1].quellen(ort)[0].text, /^Luftbild Mai 2024 © GDI-Th/);
  assert.equal(LUFTBILD.quelle('TH').stand, '');
  assert.equal(LUFTBILD.quelle('BE').stand, '2026');
  // a state that does not say it is not asked; one that does not answer is no harm
  assert.equal(await LUFTBILD.tag('NW', ort, { holen: () => assert.fail('asked') }), '');
  assert.equal(await LUFTBILD.tag('BY', { lat: 48.143, lon: 11.58 }, { holen: async () => Promise.reject(new Error('weg')) }), ''); // prettier-ignore
});
