// A photo service that answers, but not with a picture: it is asked what it has (src/grund/karte/auskunft.js), and the photo is asked for the way it wants it. In node, with descriptions as
// such services write them
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { AUSKUNFT } from '../../src/grund/karte/auskunft.js';

const text = (ebenen, { crs = ['EPSG:25832', 'EPSG:4326', 'EPSG:3857'], formate = ['image/jpeg', 'image/png'] } = {}) =>
  `<?xml version="1.0" encoding="UTF-8"?><!-- a note <Layer> --><WMS_Capabilities version="1.3.0" xmlns="http://www.opengis.net/wms" xmlns:xlink="http://www.w3.org/1999/xlink">
  <Service><Name>WMS</Name><Title>Musterdienst</Title><MaxWidth>4096</MaxWidth></Service><Capability><Request><GetCapabilities><Format>text/xml</Format></GetCapabilities>
  <GetMap>${formate.map(f => `<Format>${f}</Format>`).join('\n')}<DCPType><HTTP><Get><OnlineResource xlink:href="https://example.org/?"/></Get></HTTP></DCPType></GetMap>
  <GetFeatureInfo><Format>text/plain</Format></GetFeatureInfo></Request><Exception><Format>XML</Format></Exception>
  <Layer><Title>Alles</Title>${crs.map(c => `<CRS>${c}</CRS>`).join('')}<BoundingBox CRS="EPSG:31468" minx="1"/>${ebenen}</Layer></Capability></WMS_Capabilities>`;
const ebene = (name, titel, mehr = '') =>
  `<Layer queryable="1"><Name>${name}</Name><Title>${titel}</Title>${mehr}<Style><Name>default</Name><Title>Stil</Title></Style></Layer>`;

test('the description of a service: its layers with their coordinate systems, the formats of its pictures', () => {
  const K = AUSKUNFT.lies(
    text(ebene('a_dop20', 'Luftbilder &amp; mehr') + ebene('b', 'B', '<CRS>EPSG:900913</CRS>'), {
      crs: ['EPSG:25832 EPSG:25833', 'CRS:84'],
      formate: ['image/png', 'image/jpeg'],
    })
  );
  assert.deepEqual(K.formate, ['image/png', 'image/jpeg']);
  assert.deepEqual(
    K.ebenen.map(e => [e.name, e.titel]),
    [
      ['a_dop20', 'Luftbilder & mehr'],
      ['b', 'B'],
    ]
  );
  assert.deepEqual(K.ebenen[0].crs, ['EPSG:25832', 'EPSG:25833', 'CRS:84'], 'those of the layer above, too');
  assert.deepEqual(K.ebenen[1].crs, ['EPSG:25832', 'EPSG:25833', 'CRS:84', 'EPSG:900913']);
  assert.deepEqual(AUSKUNFT.lies('<html>Wartung</html>'), { formate: [], ebenen: [] });
});

test('the way a service wants to be asked: the same layer when it is there, else the one that is the photo', () => {
  const weg = (ebenen, o, bisher = 'x_dop20') => AUSKUNFT.weg({ ebene: bisher }, AUSKUNFT.lies(text(ebenen, o)));
  // nothing of what is asked for is missing: there is no better way
  assert.equal(weg(ebene('x_dop20', 'DOP20')), null);
  // … no Web Mercator, no JPEG
  assert.deepEqual(weg(ebene('x_dop20', 'DOP20'), { crs: ['EPSG:25832', 'EPSG:4326'], formate: ['image/png'] }), { ebene: 'x_dop20', crs: 'EPSG:4326', format: 'image/png' }); // prettier-ignore
  assert.equal(weg(ebene('x_dop20', 'DOP20'), { crs: ['EPSG:25833', 'CRS:84'] }).crs, 'CRS:84');
  assert.equal(weg(ebene('x_dop20', 'DOP20'), { crs: ['EPSG:900913'] }).crs, 'EPSG:900913');
  // the layer has a new name: not the infrared one, not the old ones, not the overview of the dates, not the coarse one
  const viele =
    ebene('dop20_uebersicht', 'Aktualität der Luftbilder') +
    ebene('dop20_cir_3', 'Luftbilder 20 cm, Infrarot') +
    ebene('dop100_3', 'Luftbilder 100 cm') +
    ebene('dop20_3', 'Digitale Orthophotos 20 cm') +
    ebene('dop20_hist', 'Historische Luftbilder 20 cm') +
    ebene('gemeinden', 'Gemeinden');
  assert.deepEqual(weg(viele), { ebene: 'dop20_3', crs: 'EPSG:3857', format: 'image/jpeg' });
  // no photo at all, or in no system that can be shown
  assert.equal(weg(ebene('gemeinden', 'Gemeinden')), null);
  assert.equal(weg(ebene('x_dop20', 'DOP20'), { crs: ['EPSG:25832'] }), null);
});

// every visit is a page of its own: a fresh copy of the module knows nothing of the others
let besuch = 0;
const frisch = async () => (await import('../../src/grund/karte/luftbild.js?' + ++besuch)).LUFTBILD;
const K = [1382000, 6765000, 1382200, 6765200],
  ORT = { ort: { lat: 51.8445, lon: 12.4159 } }, // (a public park)
  BILD = (art, wieviel = 8) => new Response(new Uint8Array(wieviel), { headers: { 'content-type': art } }),
  SATZ = (t, status = 200) => new Response(t, { status, headers: { 'content-type': 'text/xml' } });
// (node draws no pictures: here every one is colourful, or white all over when it is a single byte)
globalThis.createImageBitmap = async roh => ({ weiss: roh.size === 1, close() {} });
globalThis.OffscreenCanvas = class {
  constructor(b, h) {
    const data = new Uint8ClampedArray(b * h * 4);
    this.getContext = () => ({
      drawImage: q => data.forEach((_, i) => (data[i] = i % 4 === 3 || q.weiss ? 255 : (i * 37) % 251)),
      getImageData: () => ({ data }),
    });
  }
};
// a service made up: antwort(its parameters, its address) → Response; G: what it was asked for
const dienst = antwort => {
  const G = [];
  return { G, holen: async url => (G.push(url), antwort(Object.fromEntries(new URL(url).searchParams), url.split('?')[0])) }; // prettier-ignore
};

test('a service that sends no picture is asked what it has, once, and from then on asked the way it said', async () => {
  const LUFTBILD = await frisch(),
    vorher = LUFTBILD.adresse('ST', K, [512, 512]),
    { G, holen } = dienst(p => p.REQUEST === 'GetCapabilities' ? SATZ(text(ebene('dop20_neu', 'DOP20'), { crs: ['EPSG:4326'], formate: ['image/png'] })) : p.LAYERS === 'dop20_neu' && p.CRS === 'EPSG:4326' && p.FORMAT === 'image/png' ? BILD('image/png') : SATZ('<ServiceException/>')); // prettier-ignore
  assert.deepEqual(await Promise.all([LUFTBILD.finde('ST', { holen, ...ORT }), LUFTBILD.finde('ST', { holen, ...ORT })]), [true, true]); // prettier-ignore
  const frage = G.filter(u => /REQUEST=GetCapabilities/.test(u));
  assert.equal(frage.length, 1);
  assert.match(frage[0], /^https:\/\/www\.geodatenportal\.sachsen-anhalt\.de\//);
  const p = new URL(LUFTBILD.adresse('ST', K, [512, 512])).searchParams,
    B = p.get('BBOX').split(',').map(Number),
    [w, s] = GRUNDGEO.mercGrad(K[0], K[1]),
    [o, n] = GRUNDGEO.mercGrad(K[2], K[3]);
  assert.deepEqual([p.get('LAYERS'), p.get('CRS'), p.get('FORMAT')], ['dop20_neu', 'EPSG:4326', 'image/png']);
  // latitude first, as EPSG:4326 has it in WMS 1.3.0, exact to a millimetre or two
  [s, w, n, o].forEach((v, i) => assert.ok(Math.abs(B[i] - v) < 2e-8, `${B[i]} statt ${v}`));
  assert.notEqual(LUFTBILD.adresse('ST', K, [512, 512]), vorher);
});

test('it calls everything fine and sends no JPEG all the same: PNG is tried, too', async () => {
  const LUFTBILD = await frisch(),
    { G, holen } = dienst(p => p.REQUEST === 'GetCapabilities' ? SATZ(text(ebene('lsa_lvermgeo_dop20_2', 'DOP20'))) : p.FORMAT === 'image/png' ? BILD('image/png') : SATZ('<ServiceException/>')); // prettier-ignore
  assert.equal(await LUFTBILD.finde('ST', { holen, ...ORT }), true);
  const p = new URL(LUFTBILD.adresse('ST', K, [512, 512])).searchParams;
  assert.deepEqual([p.get('LAYERS'), p.get('CRS'), p.get('FORMAT'), p.get('TRANSPARENT')], ['lsa_lvermgeo_dop20_2', 'EPSG:3857', 'image/png', 'TRUE']); // prettier-ignore
  // tried on a small piece of the place that is looked at, not on a whole tile
  const q = new URL(G.find(u => /GetMap/.test(u))).searchParams,
    [x, y] = GRUNDGEO.merc(ORT.ort.lon, ORT.ort.lat),
    [w, s, o, n] = q.get('BBOX').split(',').map(Number);
  assert.ok(w < x && x < o && s < y && y < n && o - w < 200 && +q.get('WIDTH') <= 64, q.toString());
});

test('its first address stays without a picture: the second one of that state, with the name its owner wants there', async () => {
  const LUFTBILD = await frisch(),
    { holen } = dienst((p, url) => /INSPIRE/.test(url) && p.REQUEST === 'GetMap' ? BILD('image/jpeg') : SATZ('', p.REQUEST === 'GetMap' ? 200 : 503)); // prettier-ignore
  assert.equal(LUFTBILD.quelle('ST').von, '© GeoBasis-DE / LVermGeo ST');
  assert.equal(await LUFTBILD.finde('ST', { holen, ...ORT }), true);
  const u = new URL(LUFTBILD.adresse('ST', K, [512, 512]));
  assert.match(u.pathname, /INSPIRE_LVermGeo_ATKIS_OI\/guest$/);
  assert.deepEqual([u.searchParams.get('LAYERS'), u.searchParams.get('FORMAT')], ['OI.OrthoimageCoverage', 'image/jpeg']); // prettier-ignore
  assert.equal(LUFTBILD.quelle('ST').von, '© GeoBasis-DE / LVermGeo LSA');
});

test('it was only tired: asked again as before. Nothing helps: as before, too, and it is said what each way brought', async () => {
  let LUFTBILD = await frisch(),
    vorher = LUFTBILD.adresse('TH', K, [512, 512]);
  assert.equal(await LUFTBILD.finde('TH', { holen: dienst(() => BILD('image/jpeg')).holen, ...ORT }), true);
  assert.equal(LUFTBILD.adresse('TH', K, [512, 512]), vorher);
  LUFTBILD = await frisch();
  vorher = LUFTBILD.adresse('ST', K, [512, 512]);
  const W = [],
    nein = '<ServiceExceptionReport><ServiceException code="LayerNotDefined"><![CDATA[Diese Ebene gibt es nicht.]]></ServiceException></ServiceExceptionReport>'; // prettier-ignore
  assert.equal(
    await LUFTBILD.finde('ST', { holen: dienst(() => SATZ(nein)).holen, ...ORT, sag: t => W.push(t) }),
    false
  );
  assert.equal(LUFTBILD.adresse('ST', K, [512, 512]), vorher);
  assert.equal(W.length, 6, W.join('\n'));
  assert.ok(
    W.every(t => t.includes('text/xml') && t.includes('Diese Ebene gibt es nicht.')),
    W.join('\n')
  );
  assert.equal(await LUFTBILD.finde('SH', { holen: async () => new Response('nein', { status: 503 }), ...ORT }), false);
  assert.equal(await LUFTBILD.finde('NW', { holen: async () => Promise.reject(new Error('weg')), ...ORT }), false);
  assert.ok(!LUFTBILD.LAND.SH.weg && !LUFTBILD.LAND.NW.weg);
});

test('what one of them found the others know, on this page and the next: the map, the loader of the garden, its program', async () => {
  const lager = new Map(),
    neu = p => p.REQUEST === 'GetCapabilities' ? SATZ(text(ebene('dop20_neu', 'DOP20'), { crs: ['EPSG:4326'], formate: ['image/png'] })) : p.LAYERS === 'dop20_neu' ? BILD('image/png') : SATZ('<ServiceException/>'), // prettier-ignore
    wie = q => q.adresse('ST', K, [512, 512]);
  globalThis.sessionStorage = { getItem: k => lager.get(k) ?? null, setItem: (k, v) => lager.set(k, String(v)) };
  try {
    const [karte, programm] = [await frisch(), await frisch()],
      vorher = wie(programm);
    assert.equal(await karte.finde('ST', { holen: dienst(neu).holen, ...ORT }), true);
    assert.notEqual(wie(karte), vorher);
    assert.equal(wie(programm), wie(karte));
    assert.equal(wie(await frisch()), wie(karte));
    assert.deepEqual([...lager.keys()], ['gp-luftwege']);
    // (the page that asks every state says which way it was)
    assert.deepEqual([programm.weg('ST').ebene, programm.weg('ST').crs, programm.weg('TH')], ['dop20_neu', 'EPSG:4326', null]); // prettier-ignore
    // the service is asked the old way again one day, and it says so: then that holds
    const spaeter = await frisch();
    assert.equal(await spaeter.finde('ST', { holen: dienst(p => (p.LAYERS === 'dop20_neu' ? SATZ('<ServiceException/>') : BILD('image/jpeg'))).holen, ...ORT }), true); // prettier-ignore
    assert.deepEqual([wie(spaeter), wie(await frisch())], [vorher, vorher]);
    // whatever else stands there, the photo is asked for as it always was
    for (const quatsch of ['', '[7', 'null', '7', '{"ST":7}', '{"ST":null}']) {
      lager.set('gp-luftwege', quatsch);
      assert.equal(wie(await frisch()), vorher, quatsch);
    }
  } finally {
    delete globalThis.sessionStorage;
  }
});

test('a picture that is white all over is no photo: rather the map', async () => {
  const LUFTBILD = await frisch(),
    { holen } = dienst((p, url) => /INSPIRE/.test(url) && p.REQUEST === 'GetMap' ? BILD(p.FORMAT, 1) : SATZ('')); // prettier-ignore
  assert.equal(await LUFTBILD.finde('ST', { holen, ...ORT }), false);
  assert.ok(!LUFTBILD.LAND.ST.weg);
});

test('what an answer without a picture says: its words, also those in CDATA; else the answer as it is', async () => {
  assert.equal(AUSKUNFT.worte('<a><b><![CDATA[ Falsche\n Ebene ]]></b></a>'), 'Falsche Ebene');
  assert.equal(AUSKUNFT.worte('<a><b code="InvalidFormat"/></a>'), '<a><b code="InvalidFormat"/></a>');
  assert.equal(AUSKUNFT.worte(' '), 'nichts');
  const LUFTBILD = await frisch();
  await assert.rejects(LUFTBILD.pixel('https://example.org/', 8, 8, { holen: async () => SATZ('<a><![CDATA[Falsche Ebene]]></a>') }), /^Error: kein Bild \(text\/xml\): Falsche Ebene$/); // prettier-ignore
});
