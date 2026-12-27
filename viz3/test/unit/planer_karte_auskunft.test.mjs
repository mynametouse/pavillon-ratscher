// A photo service that answers, but not with a picture: it is asked what it has (src/grund/karte/auskunft.js), and the photo is asked for the way it wants it. In node, with descriptions as
// such services write them
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { AUSKUNFT } from '../../src/grund/karte/auskunft.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';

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

test('a state whose service sends no picture is asked once, and from then on the way it said', async () => {
  const q = LUFTBILD.LAND.ST,
    K = [1382000, 6765000, 1382200, 6765200],
    vorher = LUFTBILD.adresse('ST', K, [512, 512]),
    gefragt = [],
    holen = async url => {
      gefragt.push(url);
      return new Response(text(ebene('dop20_neu', 'DOP20'), { crs: ['EPSG:4326'], formate: ['image/png'] }));
    };
  try {
    assert.deepEqual(await Promise.all([LUFTBILD.finde('ST', { holen }), LUFTBILD.finde('ST', { holen })]), [true, true]); // prettier-ignore
    assert.equal(gefragt.length, 1);
    assert.match(gefragt[0], /^https:\/\/www\.geodatenportal\.sachsen-anhalt\.de\/.*REQUEST=GetCapabilities/);
    const p = new URL(LUFTBILD.adresse('ST', K, [512, 512])).searchParams,
      B = p.get('BBOX').split(',').map(Number),
      [w, s] = GRUNDGEO.mercGrad(K[0], K[1]),
      [o, n] = GRUNDGEO.mercGrad(K[2], K[3]);
    assert.deepEqual([p.get('LAYERS'), p.get('CRS'), p.get('FORMAT')], ['dop20_neu', 'EPSG:4326', 'image/png']);
    // latitude first, as EPSG:4326 has it in WMS 1.3.0, exact to a millimetre or two
    [s, w, n, o].forEach((v, i) => assert.ok(Math.abs(B[i] - v) < 2e-8, `${B[i]} statt ${v}`));
    assert.notEqual(LUFTBILD.adresse('ST', K, [512, 512]), vorher);
  } finally {
    delete q.weg;
  }
  assert.equal(LUFTBILD.adresse('ST', K, [512, 512]), vorher);
  // it does not answer, or knows nothing better: as before
  assert.equal(await LUFTBILD.finde('SH', { holen: async () => new Response('nein', { status: 503 }) }), false);
  assert.equal(await LUFTBILD.finde('NW', { holen: async () => Promise.reject(new Error('weg')) }), false);
  assert.ok(!LUFTBILD.LAND.SH.weg && !LUFTBILD.LAND.NW.weg);
});
