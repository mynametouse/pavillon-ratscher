// The map of the general garden planner (src/grund/karte/): places, states, addresses of the services, reading parcels, joining them, drawing. Pure, in node; every answer of a
// service here is made up in the form the states use (docs/planer/karte.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { LAND } from '../../src/grund/karte/laender.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';
import { FLUR } from '../../src/grund/karte/flurstuecke.js';
import { SUCHE } from '../../src/grund/karte/suche.js';
import { UMRISS } from '../../src/grund/karte/umriss.js';
import { WEITER } from '../../planer/weiter.js';

const nah = (a, b, tol, was) => assert.ok(Math.abs(a - b) <= tol, `${was || ''} ${a} statt ${b} (± ${tol})`);

test('coordinates as people paste them', () => {
  const wo = (t, lat, lon, tol = 1e-4) => {
    const k = SUCHE.koordinaten(t);
    assert.ok(k, 'nicht verstanden: ' + t);
    nah(k.lat, lat, tol, t);
    nah(k.lon, lon, tol, t);
  };
  wo('50,4991 10,7692', 50.4991, 10.7692);
  wo('50.4991, 10.7692', 50.4991, 10.7692);
  wo('50,4991; 10,7692', 50.4991, 10.7692);
  wo('N 50.4991 E 10.7692', 50.4991, 10.7692);
  wo('10.7692 E, 50.4991 N', 50.4991, 10.7692);
  wo(`50°29'56.8"N 10°46'09.1"E`, 50.49911, 10.76919);
  wo('50° 29,95′ N, 10° 46,15′ O', 50.49917, 10.76917);
  wo('https://www.openstreetmap.org/#map=18/50.49910/10.76920', 50.4991, 10.7692);
  wo('https://www.openstreetmap.org/?mlat=50.4991&mlon=10.7692#map=5/51.0/10.0', 51, 10, 1);
  wo('geo:50.4991,10.7692', 50.4991, 10.7692);
  wo('32U 625450 5595700', 50.49984, 10.76892, 2e-4);
  wo('33 366564,77 5807806,08', 52.4042, 13.0385);
  for (const t of ['', 'Musterdorf', 'Hauptstraße 12', '99999 Musterdorf', 'Straße des 17. Juni 135', '12, 14', '50', 'https://example.org/']) assert.equal(SUCHE.koordinaten(t), null, t); // prettier-ignore
});

test('which state: public places, and near a border both', () => {
  for (const [lat, lon, codes] of [
    [52.4042, 13.0385, 'BB'],
    [52.5145, 13.3501, 'BE,BB'],
    [53.0758, 8.8072, 'HB,NI'],
    [53.5503, 9.9921, 'HH'],
    [48.1423, 11.5776, 'BY'],
    [48.984, 8.4044, 'BW'],
    [51.0379, 13.763, 'SN'],
    [53.6243, 11.4189, 'MV'],
    [52.3911, 9.6983, 'NI'],
    [50.8275, 6.9078, 'NW'],
    [49.2354, 6.9965, 'SL'],
    [51.8455, 12.42, 'ST'],
    [54.3284, 10.1423, 'SH'],
    [50.9774, 11.3364, 'TH'],
    [51.3158, 9.4153, 'HE'],
  ])
    assert.equal(LAND.bei(lon, lat, 1).slice(0, codes.split(',').length).join(), codes, `${lat} ${lon}`);
  // islands and the piece of Germany inside Switzerland: people live there
  for (const [ort, lat, lon, code] of [
    ['Neuwerk', 53.92, 8.5, 'HH'],
    ['Hooge', 54.57, 8.545, 'SH'],
    ['Langeneß', 54.64, 8.6, 'SH'],
    ['Oland', 54.676, 8.7, 'SH'],
    ['Gröde', 54.633, 8.72, 'SH'],
    ['Nordstrandischmoor', 54.555, 8.81, 'SH'],
    ['Helgoland', 54.18, 7.89, 'SH'],
    ['Juist', 53.678, 7.0, 'NI'],
    ['Ummanz', 54.47, 13.17, 'MV'],
    ['Hiddensee', 54.545, 13.1, 'MV'],
    ['Büsingen', 47.697, 8.69, 'BW'],
    ['Bremerhaven', 53.543, 8.576, 'HB'],
  ])
    assert.equal(LAND.bei(lon, lat, 0.3)[0], code, ort);
  assert.deepEqual(LAND.bei(2.3376, 48.8606), [], 'Paris');
  assert.deepEqual(LAND.bei(16.37, 48.2), [], 'Wien');
  assert.deepEqual(LAND.bei(8.247, 50.005, 2).sort(), ['HE', 'RP'], 'Mainz');
  assert.equal(LAND.zone('SN'), 33);
  assert.equal(LAND.zone('TH'), 32);
  assert.equal(LAND.vonName('Hessen'), 'HE');
});

test('every state has a photo with source and licence, every parcel service too', () => {
  // (and Sicily: planer_karte_sizilien.test.mjs)
  assert.deepEqual(Object.keys(LUFTBILD.LAND).sort(), [...Object.keys(LAND.NAME), 'SIZ'].sort());
  assert.deepEqual(Object.keys(FLUR.LAND).sort(), [...Object.keys(LAND.NAME), 'SIZ'].sort());
  for (const [k, q] of [...Object.entries(LUFTBILD.LAND), ...Object.entries(FLUR.LAND)]) {
    assert.match(q.url || q.bild, /^https:\/\/[^?]+$/, k);
    assert.ok(q.von && q.lizenz, k);
    assert.doesNotMatch(q.url || q.bild, /key|token|google/i, k);
  }
  for (const k in LAND.NAME) assert.match(LUFTBILD.quelle(k).link, /^https:/, k);
});

test('the address of a photo and of a piece of the land register', () => {
  const u = new URL(LUFTBILD.adresse('TH', [1227000, 6590000, 1227100, 6590100], [512, 512])),
    p = u.searchParams;
  assert.equal(p.get('CRS'), 'EPSG:3857');
  assert.equal(p.get('BBOX'), '1227000.000,6590000.000,1227100.000,6590100.000');
  assert.equal(p.get('FORMAT'), 'image/jpeg');
  assert.equal(p.get('LAYERS'), 'th_dop');
  assert.equal(new URL(LUFTBILD.adresse('HB', [0, 0, 1, 1], [9, 9])).searchParams.get('STYLES'), ',', 'as many styles as layers'); // prettier-ignore
  assert.equal(new URL(LUFTBILD.adresse('BB', [0, 0, 1, 1], [9, 9], { png: true })).searchParams.get('TRANSPARENT'), 'TRUE'); // prettier-ignore
  assert.match(
    LUFTBILD.adresse('SN', [0, 0, 1, 1], [9, 9], { infrarot: true }),
    /dop-cir\/guest\?.*LAYERS=sn_dop_020_cir/
  );
  const f = new URL(FLUR.adresse('TH', [642000, 5649000, 642240, 5649240])).searchParams;
  assert.equal(f.get('BBOX'), '642000.00,5649000.00,642240.00,5649240.00,urn:ogc:def:crs:EPSG::25832');
  assert.equal(f.get('TYPENAMES'), 'ave:Flurstueck');
  const be = new URL(FLUR.adresse('BE', GRUNDGEO.utm(13.35, 52.514, 33).concat(GRUNDGEO.utm(13.352, 52.515, 33)))).searchParams.get('BBOX').split(','); // prettier-ignore
  nah(+be[0], 13.35, 0.001);
  nah(+be[3], 52.515, 0.001);
  assert.equal(be[4], 'EPSG:4326');
});

// one parcel of 24 × 34 m, as five states would write it
const E0 = 642000,
  N0 = 5649000,
  RING = [[E0, N0], [E0 + 24, N0], [E0 + 24, N0 + 34], [E0, N0 + 34], [E0, N0]]; // prettier-ignore
const POS = RING.map(p => p.join(' ')).join(' ');
const HUELLE = m => `<?xml version="1.0" encoding="utf-8"?><wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2">${m}</wfs:FeatureCollection>`; // prettier-ignore
const FORMEN = {
  // simplified ALKIS, names without a prefix, state written out (North Rhine-Westphalia)
  NW: HUELLE(`<wfs:boundedBy><gml:Envelope srsName="urn:ogc:def:crs:EPSG::25832"><gml:lowerCorner>1 1</gml:lowerCorner></gml:Envelope></wfs:boundedBy><wfs:member><Flurstueck gml:id="A"><flstkennz>05999900300012000304</flstkennz><gemarkung>Muster &amp; Dorf</gemarkung><flur>003</flur><flstnrzae>12</flstnrzae><flstnrnen>3</flstnrnen><gemeinde>Musterdorf</gemeinde><geometrie><gml:MultiSurface srsName="urn:ogc:def:crs:EPSG::25832"><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>${POS}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface></geometrie><flaeche>816.0</flaeche></Flurstueck></wfs:member>`), // prettier-ignore
  // the same with a prefix, „Flur 3“, and a ring in the middle that does not belong to it (Rhineland-Palatinate)
  RP: HUELLE(`<wfs:member><ave:Flurstueck gml:id="A"><gml:boundedBy><gml:Envelope><gml:lowerCorner>9 9</gml:lowerCorner></gml:Envelope></gml:boundedBy><ave:geometrie><gml:Polygon srsName="urn:ogc:def:crs:EPSG::25832"><gml:exterior><gml:LinearRing><gml:posList srsDimension="2">${POS}</gml:posList></gml:LinearRing></gml:exterior><gml:interior><gml:LinearRing><gml:posList>${E0 + 10} ${N0 + 10} ${E0 + 12} ${N0 + 10} ${E0 + 12} ${N0 + 12} ${E0 + 10} ${N0 + 10}</gml:posList></gml:LinearRing></gml:interior></gml:Polygon></ave:geometrie><ave:flaeche>816</ave:flaeche><ave:flstkennz>079999003000120003__</ave:flstkennz><ave:gemarkung>Muster &amp; Dorf</ave:gemarkung><ave:flur>Flur 3</ave:flur><ave:flstnrzae>12</ave:flstnrzae><ave:flstnrnen>3</ave:flstnrnen><ave:gemeinde>Musterdorf</ave:gemeinde></ave:Flurstueck></wfs:member>`), // prettier-ignore
  // INSPIRE: a label, the area as areaValue, a point beside it (Schleswig-Holstein)
  SH: HUELLE(`<wfs:member><CadastralParcel gml:id="A"><areaValue uom="m2">816.0</areaValue><geometry><gml:Polygon srsName="http://www.opengis.net/def/crs/epsg/0/25832"><gml:exterior><gml:LinearRing><gml:posList>${POS}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></geometry><label>12/3</label><nationalCadastralReference>019999003000120003__</nationalCadastralReference><referencePoint><gml:Point><gml:pos>1 2</gml:pos></gml:Point></referencePoint></CadastralParcel></wfs:member>`), // prettier-ignore
  // full ALKIS: the border in pieces of curves (Bremen)
  HB: HUELLE(`<wfs:member><adv:AX_Flurstueck gml:id="A"><adv:flurstueckskennzeichen>049999003000120003__</adv:flurstueckskennzeichen><adv:amtlicheFlaeche>816</adv:amtlicheFlaeche><adv:position><gml:Surface srsName="urn:adv:crs:ETRS89_UTM32"><gml:patches><gml:PolygonPatch><gml:exterior><gml:Ring>${RING.slice(0, 4).map((p, i) => `<gml:curveMember><gml:Curve><gml:segments><gml:LineStringSegment><gml:posList>${p.join(' ')} ${RING[i + 1].join(' ')}</gml:posList></gml:LineStringSegment></gml:segments></gml:Curve></gml:curveMember>`).join('')}</gml:Ring></gml:exterior></gml:PolygonPatch></gml:patches></gml:Surface></adv:position></adv:AX_Flurstueck></wfs:member>`), // prettier-ignore
  // GeoJSON (Baden-Württemberg)
  BW: JSON.stringify({ type: 'FeatureCollection', crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:EPSG::25832' } }, features: [{ type: 'Feature', id: 'x', geometry: { type: 'Polygon', coordinates: [RING] }, properties: { flurstueckskennzeichen: '08999900300012000300', flurstueckstext: '12/3', amtliche_flaeche: 816, gemarkung_name: 'Muster & Dorf', gemeinde_name: 'Musterdorf', flurnummer: 3 } }] }), // prettier-ignore
};
test('parcels are read in every form the states write them', () => {
  const [lon, lat] = GRUNDGEO.utmGrad(E0, N0, 32);
  for (const land in FORMEN) {
    const L = FLUR.lies(FORMEN[land], land);
    assert.equal(L.length, 1, land);
    const f = L[0];
    assert.equal(f.nummer, '12/3', land);
    assert.equal(f.flaeche, 816, land);
    assert.equal(f.land, land);
    assert.equal(f.teile.length, 1, land);
    assert.equal(f.teile[0].aussen.length, 4, land + ': closed without a double point');
    nah(f.teile[0].aussen[0][0], lon, 1e-9, land);
    nah(f.teile[0].aussen[0][1], lat, 1e-9, land);
    if (land !== 'SH' && land !== 'HB') assert.equal(f.gemarkung, 'Muster & Dorf', land);
    const m = GRUNDGEO.utmGrad(E0 + 5, N0 + 5, 32);
    assert.ok(FLUR.teilBei(f, ...m), land);
    assert.equal(FLUR.teilBei(f, ...GRUNDGEO.utmGrad(E0 + 30, N0 + 5, 32)), null, land);
  }
  assert.equal(FLUR.lies(FORMEN.RP, 'RP')[0].teile[0].innen.length, 1, 'with its hole');
  assert.equal(FLUR.lies(FORMEN.RP, 'RP')[0].flur, '3');
  assert.throws(() => FLUR.lies('<ows:ExceptionReport><ows:Exception><ows:ExceptionText>Dienst in Wartung</ows:ExceptionText></ows:Exception></ows:ExceptionReport>', 'TH'), /Wartung/); // prettier-ignore
  assert.throws(() => FLUR.lies('<html><body>Anmeldung</body></html>', 'TH'));
  // Saxony, zone 33, and a parcel in two pieces that comes as two objects
  const [a, b] = GRUNDGEO.utmGrad(412000, 5655000, 33),
    ring = e => `<gml:Polygon srsName="urn:ogc:def:crs:EPSG::25833"><gml:exterior><gml:LinearRing><gml:posList>${[[0, 0], [9, 0], [9, 9], [0, 0]].map(p => `${412000 + e + p[0]} ${5655000 + p[1]}`).join(' ')}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon>`, // prettier-ignore
    stueck = e => `<wfs:member><ave:Flurstueck><ave:flstkennz>149999___00007______</ave:flstkennz><ave:geometrie>${ring(e)}</ave:geometrie></ave:Flurstueck></wfs:member>`, // prettier-ignore
    S = FLUR.lies(HUELLE(stueck(0) + stueck(50)), 'SN');
  assert.equal(S.length, 1);
  assert.equal(S[0].teile.length, 2);
  assert.equal(S[0].nummer, '7', 'out of the official mark');
  nah(S[0].teile[0].aussen[0][0], a, 1e-9);
  nah(S[0].teile[0].aussen[0][1], b, 1e-9);
});

test('the register is asked box by box, each once; a box that failed again later', async () => {
  const wartet = () => new Promise(r => setTimeout(r, 15));
  let zahl = 0,
    gut = true;
  const holen = async () => {
    zahl++;
    return gut ? { ok: true, text: async () => FORMEN.NW } : { ok: false, status: 503 };
  };
  const s = FLUR.sammler({ holen, feld: 240 }),
    [w, su] = GRUNDGEO.utmGrad(E0 + 1, N0 + 1, 32),
    [o, n] = GRUNDGEO.utmGrad(E0 + 200, N0 + 200, 32);
  s.zeige([w, su, o, n], ['NW']);
  assert.ok(s.laedt());
  await wartet();
  const vorher = zahl;
  assert.ok(vorher >= 1 && vorher <= 4, String(vorher));
  s.zeige([w, su, o, n], ['NW']);
  await wartet();
  assert.equal(zahl, vorher, 'not asked twice');
  assert.equal(s.flaechen.size, 1);
  assert.equal(s.bei(...GRUNDGEO.utmGrad(E0 + 5, N0 + 5, 32)).f.nummer, '12/3');
  assert.equal(s.bei(...GRUNDGEO.utmGrad(E0 + 50, N0 + 5, 32)), null);
  assert.equal(s.zeige([w - 1, su - 1, o + 1, n + 1], ['NW']), false, 'too far away');
  gut = false;
  s.zeige([w + 0.02, su, o + 0.02, n], ['NW']);
  await wartet();
  assert.ok(s.stand('NW').schlecht >= 1);
  assert.match(s.stand('NW').fehler, /503/);
  s.zeige([w, su, o, n], ['BY']);
  assert.equal(s.laedt(), false, 'nothing to ask in Bavaria');
});

test('parcels side by side become one border', () => {
  const r = (x, y, b, h) => [[x, y], [x + b, y], [x + b, y + h], [x, y + h]], // prettier-ignore
    F = v => v && Math.round(UMRISS.flaeche(v.ring) * 100) / 100;
  let v = UMRISS.vereinige([r(0, 0, 24, 34), r(24, 0, 24, 34)]);
  assert.equal(F(v), 1632);
  assert.equal(v.ring.length, 4, 'no point left on the straight side');
  assert.deepEqual(v.teile, [0, 0]);
  // a neighbour half as long: a corner of one on the side of the other; written clockwise and a centimetre off
  v = UMRISS.vereinige([
    r(0, 0, 24, 34),
    [
      [24.01, 10],
      [24, 20],
      [40, 20],
      [40, 10],
    ],
  ]);
  nah(UMRISS.flaeche(v.ring), 24 * 34 + 160, 0.3);
  assert.equal(v.ring.length, 8);
  // three round a yard: the yard stays out as a hole
  v = UMRISS.vereinige([r(0, 0, 30, 10), r(0, 10, 10, 10), r(20, 10, 10, 10), r(0, 20, 30, 10)]);
  assert.equal(v.loecher.length, 1);
  assert.equal(F(v), 900);
  // not side by side; and only corner to corner
  assert.deepEqual(UMRISS.vereinige([r(0, 0, 10, 10), r(30, 0, 10, 10)]).teile, [0, 1]);
  assert.deepEqual(UMRISS.vereinige([r(0, 0, 10, 10), r(10, 10, 10, 10)]).teile, [0, 1]);
  assert.equal(UMRISS.vereinige([[[0, 0], [1, 1]]]), null); // prettier-ignore
});

test('a jog of some centimetres in a side, as the registers have them, does not keep parcels apart', () => {
  // (a corner that is not quite the next one, but lies on the sides beside it)
  for (let j = 0.02; j < 0.07; j += 0.0015)
    for (const s of [0, 0.006, 0.012, -0.006]) {
      const a = [[0, 0], [8, 0], [8 - s, j], [16, j], [16, 10], [0, 10]], // prettier-ignore
        b = [[0, 0], [0, -10], [16, -10], [16, j], [8 - s, j], [8, 0]], // prettier-ignore
        allein = UMRISS.vereinige([a]),
        v = UMRISS.vereinige([a, b]);
      assert.ok(allein, `allein ${j} ${s}`);
      assert.ok(v && !v.teile.some(Boolean) && !v.loecher.length, `zusammen ${j} ${s}`);
      nah(UMRISS.flaeche(v.ring), 320, 0.2);
    }
});

test('drawing: crossings, snapping, right angles, sides, undo', () => {
  const Q = [[0, 0], [10, 0], [10, 10], [0, 10]]; // prettier-ignore
  assert.equal(UMRISS.kreuzungen(Q, true).size, 0);
  assert.deepEqual([...UMRISS.kreuzungen([[0, 0], [10, 10], [10, 0], [0, 10]], true)].sort(), [0, 2]); // prettier-ignore
  assert.deepEqual(UMRISS.einrasten([9.7, 0.2], { ringe: [Q], r: 0.5 }), { p: [10, 0], art: 'punkt' });
  const l = UMRISS.einrasten([5, 0.2], { ringe: [Q], r: 0.5 });
  assert.equal(l.art, 'linie');
  nah(l.p[1], 0, 1e-9);
  assert.equal(UMRISS.einrasten([5, 5], { ringe: [Q], r: 0.5 }), null);
  const w = UMRISS.winkel([10, 0], [0, 0], [10.6, 7]);
  nah(w[0], 10, 1e-9);
  nah(w[1], 7, 1e-9);
  assert.deepEqual(UMRISS.kanteWeg(Q, 1, [3, 4]).map(p => p.map(Math.round)), [[0, 0], [13, 0], [13, 10], [0, 10]]); // prettier-ignore
  assert.equal(UMRISS.glatt([[0, 0], [5, 0], [10, 0], [10, 10], [10, 10.001], [0, 10]]).length, 4); // prettier-ignore
  const v = UMRISS.verlauf(0);
  v.neu(1);
  v.neu(2);
  assert.equal(v.zurueck(), 1);
  assert.equal(v.vor(), 2);
  assert.equal(v.vor(), null);
  v.zurueck();
  v.neu(3);
  assert.equal(v.kannVor(), false);
  assert.equal(v.zurueck(), 1);
});

test('the search: one request at a time, a second apart, answers are kept, a failure is a German sentence', async () => {
  const gefragt = [];
  const holen = async u => {
    gefragt.push([Date.now(), u]);
    return { ok: true, json: async () => [
      { lat: '50.98', lon: '11.03', name: '', place_rank: 30, addresstype: 'place', display_name: '7, Musterweg', address: { house_number: '7', road: 'Musterweg', town: 'Musterdorf', state: 'Thüringen', postcode: '99999' }, boundingbox: ['50.979', '50.981', '11.029', '11.031'] },
      { lat: '50.98', lon: '11.03', name: '', place_rank: 30, addresstype: 'place', display_name: '7, Musterweg', address: { house_number: '7', road: 'Musterweg', town: 'Musterdorf', state: 'Thüringen', postcode: '99999' } },
      { lat: '51', lon: '11', name: 'Musterdorf', place_rank: 16, addresstype: 'town', address: { town: 'Musterdorf', state: 'Thüringen' }, boundingbox: ['50.9', '51.1', '10.9', '11.1'] },
    ] }; // prettier-ignore
  };
  const L = await SUCHE.finde('Musterweg 7, Musterdorf', { holen });
  assert.equal(L.length, 2, 'the same place once');
  assert.deepEqual([L[0].name, L[0].dazu, L[0].bundesland, L[0].haus, L[0].zoom], ['Musterweg 7', '99999 Musterdorf, Thüringen', 'TH', true, 19]); // prettier-ignore
  assert.ok(L[1].zoom < 17 && L[1].zoom >= 15);
  assert.equal(L[1].dazu, 'Thüringen');
  assert.deepEqual(
    [L[0].strasse, L[0].nr, L[1].strasse, L[1].nr],
    ['Musterweg', '7', '', ''],
    'what the official address points are asked with'
  );
  await SUCHE.finde('Musterweg 7,  Musterdorf', { holen });
  assert.equal(gefragt.length, 1, 'kept');
  assert.match(gefragt[0][1], /^https:\/\/nominatim\.openstreetmap\.org\/search\?/);
  await SUCHE.finde('Musterdorf', { holen });
  assert.ok(gefragt[1][0] - gefragt[0][0] >= 1000, 'a second apart');
  const ort = await SUCHE.finde('50,98 11,03', { holen });
  assert.equal(gefragt.length, 2, 'coordinates are not sent anywhere');
  assert.equal(ort[0].bundesland, 'TH');
  await assert.rejects(SUCHE.finde('Irgendwo', { holen: async () => ({ ok: false, status: 500 }) }), /Ortssuche antwortet gerade nicht/); // prettier-ignore
});

test('the search: an allotment is looked for by the name of its colony, in the one word the service knows for all of them', async () => {
  for (const [t, wird] of [
    ['KGV Seilbahn, Parzelle 12, Musterstadt', 'Kleingartenanlage Seilbahn, Musterstadt'],
    ['KGV „Abendruh“ e. V. Musterstadt', 'Kleingartenanlage Abendruh Musterstadt'],
    ['Kleingärtnerverein Abendruh, Musterstadt', 'Kleingartenanlage Abendruh, Musterstadt'],
    ['Garten 12, KGA Abendruh Musterstadt', 'Kleingartenanlage Abendruh Musterstadt'],
    ['Laubenkolonie Abendruh, Garten Nr. 7 b, Musterstadt', 'Kleingartenanlage Abendruh, Musterstadt'],
    ['Schrebergärten Musterstadt', 'Kleingartenanlage Musterstadt'],
    // (streets, a park, and nothing but the word)
    ['Am Schrebergarten 5, Musterstadt', ''],
    ['Zur Gartenanlage 3, Musterstadt', ''],
    ['Kleingartenweg 3, Musterstadt', ''],
    ['Gartenstraße 12, Musterstadt', ''],
    ['Großer Garten, Musterstadt', ''],
    ['Kleingartenanlage', ''],
  ]) assert.equal(SUCHE.anlage(t), wird, t); // prettier-ignore
  const Q = [],
    holen = da => async u => {
      const q = new URL(u).searchParams.get('q');
      Q.push(q);
      return { ok: true, json: async () => (da(q) ? [{ lat: '51', lon: '12', name: 'Abendruh e.V.', place_rank: 24, type: 'allotments', address: { city: 'Musterstadt', state: 'Sachsen', road: 'Musterweg', house_number: '91-93' }, boundingbox: ['50.99', '51.01', '11.99', '12.01'] }] : []) }; // prettier-ignore
    };
  const [a] = await SUCHE.finde('KGV Abendruh, Parzelle 3, Musterstadt', { holen: holen(q => /^Klein/.test(q)) });
  assert.deepEqual(Q, ['Kleingartenanlage Abendruh, Musterstadt'], 'one question is enough');
  assert.ok(
    a.name === 'Abendruh e.V.' && a.zoom >= 17.5 && a.zoom < 19,
    'near enough to tell its gardens apart: ' + a.zoom
  );
  assert.deepEqual([a.haus, a.nr, a.strasse, a.dazu], [false, '', '', 'Musterstadt, Sachsen'], 'the address of the club house is nobody’s garden'); // prettier-ignore
  await SUCHE.finde('KGV Morgenrot, Musterstadt', { holen: holen(() => false) });
  assert.deepEqual(Q.slice(1), ['Kleingartenanlage Morgenrot, Musterstadt', 'KGV Morgenrot, Musterstadt'], 'nothing there: as it was typed'); // prettier-ignore
});

test('the search did not get through: one more try a second later, not when the service says no', async () => {
  const mach = (...A) => {
      const Z = [];
      return [Z, async () => (Z.push(Date.now()), A[Math.min(Z.length, A.length) - 1]())];
    },
    gut = () => ({ ok: true, json: async () => [{ lat: '51', lon: '11', name: 'Musterdorf', address: { town: 'Musterdorf', state: 'Thüringen' } }] }), // prettier-ignore
    weg = () => Promise.reject(new TypeError('Failed to fetch')),
    [z1, holen] = mach(weg, gut);
  assert.equal((await SUCHE.finde('Musterdorf eins', { holen }))[0].name, 'Musterdorf');
  assert.ok(z1.length === 2 && z1[1] - z1[0] >= 1000, JSON.stringify(z1));
  const [z2, nie] = mach(weg);
  await assert.rejects(SUCHE.finde('Musterdorf zwei', { holen: nie }), /antwortet gerade nicht/);
  assert.equal(z2.length, 3, 'twice the first service, once the second');
  const [z3, voll] = mach(() => ({ ok: false, status: 429 }));
  await assert.rejects(SUCHE.finde('Musterdorf drei', { holen: voll }), /antwortet gerade nicht/);
  assert.equal(z3.length, 2, 'too many questions: not one more there, once the second service');
});

test('a house whose number stands in the name of its street is a house all the same; a street with a number for a name stays one', async () => {
  const holen = strasse => async () => ({ ok: true, json: async () => [{ lat: '51', lon: '11', name: 'Museum', place_rank: 22, address: { road: strasse, town: 'Musterdorf', state: 'Thüringen' }, boundingbox: ['50.98', '51.02', '10.98', '11.02'] }] }), // prettier-ignore
    was = async (q, strasse) =>
      (([t]) => [t.strasse, t.nr, t.haus, t.zoom])(await SUCHE.finde(q, { holen: holen(strasse) }));
  assert.deepEqual(await was('Musterweg 6, Musterdorf Museum', 'Musterweg 6'), ['Musterweg', '6', true, 19]);
  assert.deepEqual(await was('Musterweg 6 b Musterdorf', 'Musterweg 6b'), ['Musterweg', '6b', true, 19]);
  for (const [q, s] of [
    ['Straße 12, Musterdorf', 'Straße 12'],
    ['Museum Musterdorf', 'Musterweg 6'],
    ['Musterweg 16, Musterdorf', 'Musterweg 6'],
  ]) {
    // prettier-ignore
    const [, nr, haus, zoom] = await was(q, s);
    assert.ok(nr === '' && !haus && zoom < 17, q);
  }
});

test('the first service is full: the second one answers in the same words (product test: many people at once)', async () => {
  const U = [],
    photon = { type: 'FeatureCollection', features: [
      { geometry: { type: 'Point', coordinates: [11.03, 50.98] }, properties: { type: 'house', osm_value: 'house', housenumber: '7', street: 'Musterweg', postcode: '99999', city: 'Musterdorf', state: 'Thüringen', countrycode: 'DE' } },
      { geometry: { type: 'Point', coordinates: [11, 51] }, properties: { type: 'city', osm_value: 'town', name: 'Musterdorf', state: 'Thüringen', countrycode: 'DE', extent: [10.9, 51.1, 11.1, 50.9] } },
      { geometry: { type: 'Point', coordinates: [16, 48] }, properties: { type: 'city', name: 'Musterdorf', countrycode: 'AT' } },
    ] }, // prettier-ignore
    holen = async u => (
      U.push(u),
      /photon/.test(u) ? { ok: true, json: async () => photon } : { ok: false, status: 429 }
    );
  const L = await SUCHE.finde('Musterweg 7 am anderen Dienst', { holen });
  assert.equal(L.length, 2, 'only in Germany');
  assert.deepEqual([L[0].name, L[0].dazu, L[0].bundesland, L[0].haus, L[0].zoom, L[0].strasse, L[0].nr], ['Musterweg 7', '99999 Musterdorf, Thüringen', 'TH', true, 19, 'Musterweg', '7']); // prettier-ignore
  assert.ok(L[1].name === 'Musterdorf' && L[1].zoom < 17 && L[1].kasten[0] === 10.9 && L[1].kasten[3] === 51.1);
  assert.ok(U.length === 2 && /^https:\/\/photon\.komoot\.io\/api\/\?q=Musterweg/.test(U[1]));
  await SUCHE.finde('Musterweg 7 am anderen Dienst', { holen });
  assert.equal(U.length, 2, 'kept');
  // many visitors take turns: a short wait is waited, for a long one the second service is asked at once; no answer to that question holds nobody up
  const Z = [], zaehl = async u => (Z.push([u, Date.now()]), /photon/.test(u) ? { ok: true, json: async () => photon } : { ok: true, json: async () => [] }); // prettier-ignore
  try {
    globalThis.PLANER_SUCHPLATZ = async () => 30000;
    await SUCHE.finde('Schlange lang', { holen: zaehl });
    assert.ok(Z.length === 1 && /photon/.test(Z[0][0]));
    globalThis.PLANER_SUCHPLATZ = async () => 1600;
    const t = Date.now();
    await SUCHE.finde('Schlange kurz', { holen: zaehl });
    assert.ok(/nominatim/.test(Z[1][0]) && Z[1][1] - t >= 1500, String(Z[1][1] - t));
    globalThis.PLANER_SUCHPLATZ = () => Promise.reject(new Error('weg'));
    await SUCHE.finde('Schlange kaputt', { holen: zaehl });
    assert.ok(/nominatim/.test(Z[2][0]));
  } finally {
    delete globalThis.PLANER_SUCHPLATZ;
  }
});

test('a hit names street and number: of a house, of a street alone, of a hamlet whose houses have numbers but no streets', () => {
  const was = address => (({ strasse, nr, haus }) => [strasse, nr, haus])(SUCHE.treffer({ lat: '51', lon: '11', address })); // prettier-ignore
  assert.deepEqual(was({ road: 'Musterweg', house_number: '7 a', town: 'Musterdorf' }), ['Musterweg', '7 a', true]);
  assert.deepEqual(was({ road: 'Musterweg', town: 'Musterdorf' }), ['Musterweg', '', false]);
  assert.deepEqual(was({ pedestrian: 'Musterplatz', house_number: '3', town: 'Musterdorf' }), [
    'Musterplatz',
    '3',
    true,
  ]);
  assert.deepEqual(was({ hamlet: 'Kleinmuster', house_number: '12', village: 'Musterdorf' }), [
    'Kleinmuster',
    '12',
    true,
  ]);
  assert.deepEqual(was({ hamlet: 'Kleinmuster', village: 'Musterdorf' }), ['', '', false]);
});

test('a photo of one colour is no photo', () => {
  const d = new Uint8ClampedArray(64 * 64 * 4).fill(255);
  assert.ok(LUFTBILD.leer(d));
  for (let i = 0; i < d.length; i += 4) d[i] = (i * 7) % 251;
  assert.ok(!LUFTBILD.leer(d));
});

test('the steps after the border are hung in by weiter.js', () =>
  assert.deepEqual(Object.keys(WEITER).sort(), ['funde', 'hinein']));
