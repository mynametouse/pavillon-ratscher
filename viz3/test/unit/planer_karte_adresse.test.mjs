// An address and its official place (src/grund/karte/adresse.js), and which parcels belong to it (vorwahl.js). All streets, numbers and parcels are made up, the ways of writing are those of the states
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADRESSE } from '../../src/grund/karte/adresse.js';
import { VORWAHL } from '../../src/grund/karte/vorwahl.js';
import { FLUR } from '../../src/grund/karte/flurstuecke.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { MVT } from '../../src/grund/daten/mvt.js';

test('the location text of the land register names an address, however the state writes it', () => {
  const ja = (text, strasse, nr) => assert.ok(ADRESSE.nennt(text, strasse, nr), `„${text}“ nennt ${strasse} ${nr}`),
    nein = (text, strasse, nr) =>
      assert.ok(!ADRESSE.nennt(text, strasse, nr), `„${text}“ nennt nicht ${strasse} ${nr}`);
  ja('Musterweg 7', 'Musterweg', '7');
  ja('Musterstr. 7a', 'Musterstraße', '7 A');
  ja('Lange Straße 9. Kurzer Weg 12', 'Lange Str.', '9');
  ja('Lange Straße 9. Kurzer Weg 12', 'Kurzer Weg', '12');
  ja('Am Bach 3, 5, 5a', 'Am Bach', '5a');
  ja('Karl-Muster-Straße 4, Musterdorf', 'Karl Muster Strasse', '4');
  ja('Straße des 17. Mai 12', 'Straße des 17. Mai', '12');
  ja('Am Bach; Dorfstraße 1; Musterweg 7, 9', 'Musterweg', '9');
  ja('Musterweg 7-11', 'Musterweg', '9');
  ja('Musterweg 7 und 8', 'Musterweg', '8');
  ja('St.-Muster-Straße 2', 'Sankt-Muster-Straße', '2');
  nein('Musterweg 17', 'Musterweg', '7');
  nein('Musterweg 7a', 'Musterweg', '7');
  nein('Musterweg 7', 'Musterweg', '7a');
  nein('Musterweg 7-11', 'Musterweg', '8'); // (one side of the street has the even ones)
  nein('Alter Musterweg 7', 'Weg', '7');
  nein('Musterweg', 'Musterweg', '7');
  nein('Musterweg; Dorfstraße 7', 'Musterweg', '7');
  nein('Straße des 17. Mai 12', 'Straße des 17. Mai', '17');
  nein('', 'Musterweg', '7');
  nein('Musterweg 7', '', '7');
  assert.equal(ADRESSE.nummern('Musterweg 7, 9; Dorfstraße 1; Musterweg 9a', 'Musterweg'), 3);
  assert.equal(ADRESSE.nummern('Straße des 17. Mai 12', 'Straße des 17. Mai'), 1);
  assert.equal(ADRESSE.nummern('Am Bach', 'Am Bach'), 0);
});

test('the house number that was typed behind the street, never the postcode', () => {
  const g = ADRESSE.getippt;
  assert.equal(g('Musterweg 7, 99999 Musterdorf', 'Musterweg'), '7');
  assert.equal(g('99999 Musterdorf, Musterstr. 7 a', 'Musterstraße'), '7a');
  assert.equal(g('musterweg 12B musterdorf', 'Musterweg'), '12b');
  assert.equal(g('Musterweg, 99999 Musterdorf', 'Musterweg'), '');
  assert.equal(g('Musterweg 99999 Musterdorf', 'Musterweg'), '');
  assert.equal(g('Straße des 17. Mai 135', 'Straße des 17. Mai'), '135');
  assert.equal(g('Musterdorf', 'Musterweg'), '');
  assert.equal(g('Musterweg 7', ''), '');
});

// tiles of the official map with address points: { 'x/y': [[lon, lat, street, number] …] }
function karte(L) {
  const M = {},
    G = [];
  for (const [lon, lat, strasse, hausnummer] of L) {
    const [x, y] = GRUNDGEO.kachel(15, lon, lat),
      k = Math.floor(x) + '/' + Math.floor(y);
    (M[k] = M[k] || []).push({ art: 'punkt', geo: [[(x % 1) * 4096, (y % 1) * 4096]], werte: { land: 'TH', ort: 'Musterdorf', strasse, hausnummer } }); // prettier-ignore
  }
  return {
    G,
    holen: async url => {
      const k = url.match(/15\/(\d+\/\d+)\.pbf/)[1];
      G.push(k);
      return M[k] ? new Response(MVT.schreib({ Adresse: { umfang: 4096, dinge: M[k] } })) : new Response('', { status: 404 }); // prettier-ignore
    },
  };
}
test('the official point of an address: the same street and number, the nearest one, from as few tiles as needed', async () => {
  const O = { lon: 11.0277, lat: 50.98365 },
    { G, holen } = karte([
      [11.0279, 50.98372, 'Musterweg', '7'],
      [11.0279, 50.98392, 'Musterweg', '7a'],
      [11.0301, 50.98372, 'Musterstraße', '7'],
      [11.0325, 50.98372, 'Musterweg', '7'], // (the same address in the next village)
      [11.0424, 50.9837, 'Langer Weg', '88'],
    ]);
  const a = await ADRESSE.finde({ ...O, strasse: 'Musterweg', nr: '7' }, { holen });
  assert.ok(Math.abs(a.lon - 11.0279) < 3e-6 && Math.abs(a.lat - 50.98372) < 3e-6, JSON.stringify(a));
  assert.deepEqual([a.strasse, a.nr, a.ort, Math.round(a.weg)], ['Musterweg', '7', 'Musterdorf', 16]);
  assert.ok(G.length <= 2, 'a tile is some 480 m wide here');
  assert.equal((await ADRESSE.finde({ ...O, strasse: 'Musterstr.', nr: '7' }, { holen })).strasse, 'Musterstraße');
  assert.equal(await ADRESSE.finde({ ...O, strasse: 'Musterweg', nr: '8' }, { holen }), null);
  // only the street is known: looked for along it, as far as told
  assert.equal(await ADRESSE.finde({ ...O, strasse: 'Langer Weg', nr: '88' }, { holen }), null, '1 km away');
  assert.equal((await ADRESSE.finde({ ...O, strasse: 'Langer Weg', nr: '88', weit: 1300 }, { holen })).nr, '88');
  assert.equal(new Set(G).size, G.length, 'each tile once');
  assert.equal(await ADRESSE.finde({ ...O, strasse: '', nr: '7' }, { holen }), null);
  // a service that is out takes nothing down
  assert.equal(await ADRESSE.finde({ lon: 12, lat: 52, strasse: 'Musterweg', nr: '7' }, { holen: async () => Promise.reject(new Error('weg')) }), null); // prettier-ignore
});

test('what the land register says of a parcel besides its number: where it lies, what it is used for, what it is registered with', () => {
  const gml = innen => `<wfs:FeatureCollection xmlns:wfs="w"><wfs:member>${innen}</wfs:member></wfs:FeatureCollection>`,
    ring = '<gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>642000 5650000 642020 5650000 642020 5650030 642000 5650000</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon>', // prettier-ignore
    [a] = FLUR.lies(gml(`<ave:Flurstueck gml:id="x"><ave:flstkennz>169999001000070003__</ave:flstkennz><ave:lagebeztxt>Musterweg 7</ave:lagebeztxt><ave:tntxt>Wohnbaufläche;800|Garten;120</ave:tntxt><ave:abwrecht>Kein abweichender Rechtszustand</ave:abwrecht>${ring}</ave:Flurstueck>`), 'TH'), // prettier-ignore
    [b] = FLUR.lies(gml(`<adv:AX_Flurstueck gml:id="y"><adv:flurstueckskennzeichen>049999001000080003__</adv:flurstueckskennzeichen><adv:istGebucht xlink:href="urn:adv:oid:DEHB01"/>${ring}</adv:AX_Flurstueck>`), 'HB'), // prettier-ignore
    [c] = FLUR.lies(JSON.stringify({ features: [{ properties: { flurstueckskennzeichen: '08', ist_gebucht: 'DEBW01' }, geometry: { type: 'Polygon', coordinates: [[[9, 49], [9.001, 49], [9.001, 49.001], [9, 49]]] } }] }), 'BW'); // prettier-ignore
  assert.deepEqual([a.lage, a.nutzung, a.recht], ['Musterweg 7', 'Wohnbaufläche;800|Garten;120', '']);
  assert.equal(b.buchung, 'urn:adv:oid:DEHB01');
  assert.equal(c.buchung, 'DEBW01');
});

// parcels of 20 × 30 m in a row, from west to east; a road in front of them
const E0 = 11.0276,
  N0 = 50.9836,
  grad = (x, y) => GRUNDGEO.grad({ lon: E0, lat: N0 }, x, y),
  flur = (id, x, y, b, h, mehr = {}) => ({ id, nummer: id, land: 'TH', flaeche: b * h, lage: '', nutzung: '', buchung: '', recht: '', teile: [{ aussen: [[x, y], [x + b, y], [x + b, y + h], [x, y + h]].map(p => grad(...p)), innen: [] }], ...mehr }), // prettier-ignore
  bei = (x, y) => ({ lon: grad(x, y)[0], lat: grad(x, y)[1] }),
  wahl = (F, o) => {
    const r = VORWAHL.waehle(F, o);
    return [r.stuecke.map(s => s.f.id).join(' '), r.wie];
  };
test('which parcels belong to an address: those the land register names, as far as they hang together', () => {
  const F = [
    flur('strasse', -100, -10, 300, 10, { lage: 'Musterweg', nutzung: 'Straßenverkehr;3000' }),
    flur('5', 0, 0, 20, 30, { lage: 'Musterweg 5', nutzung: 'Wohnbaufläche;600' }),
    flur('7', 20, 0, 20, 30, { lage: 'Musterweg 7', nutzung: 'Wohnbaufläche;600' }),
    flur('7-garten', 20, 30, 20, 40, { lage: 'Musterweg 7', nutzung: 'Garten;800' }),
    flur('7-weit', 160, 0, 20, 30, { lage: 'Musterweg 7' }),
    flur('9', 40, 0, 20, 30, { lage: 'Musterweg 9; Musterweg 9a', nutzung: 'Wohnbaufläche;600' }),
    flur('ohne', 40, 30, 20, 40, { lage: 'Musterweg', nutzung: 'Garten;800' }),
  ];
  const A = { strasse: 'Musterweg', nr: '7' };
  assert.deepEqual(wahl(F, { ...bei(30, 15), ...A, amtlich: true }), ['7 7-garten', 'kataster']);
  // the point of the map lies on the neighbour's or on the road: what the land register says counts
  assert.deepEqual(wahl(F, { ...bei(10, 15), ...A }), ['7 7-garten', 'kataster']);
  assert.deepEqual(wahl(F, { ...bei(30, -5), ...A }), ['7 7-garten', 'kataster']);
  // a neighbour without a number is never taken by itself: it hardly ever belongs to the house (measured, docs/planer/karte.md)
  assert.deepEqual(wahl(F, { ...bei(50, 15), strasse: 'Musterweg', nr: '9', amtlich: true }), ['9', 'kataster']);
  assert.equal(VORWAHL.waehle(F, { ...bei(50, 15), strasse: 'Musterweg', nr: '9', amtlich: true }).nummern, 2);
  // it does not know the address: the parcel under the official point, or under the point of the map as a guess
  assert.deepEqual(wahl(F, { ...bei(10, 15), strasse: 'Dorfstraße', nr: '1', amtlich: true }), ['5', 'punkt']);
  assert.deepEqual(wahl(F, { ...bei(10, 15), strasse: 'Dorfstraße', nr: '1' }), ['5', 'geraten']);
  // on a road, or beside everything: nothing is taken
  assert.deepEqual(wahl(F, { ...bei(10, -5), strasse: 'Dorfstraße', nr: '1' }), ['', '']);
  assert.deepEqual(wahl(F, { ...bei(0, 300), strasse: 'Dorfstraße', nr: '1', amtlich: true }), ['', '']);
});

test('where the land register names no address: what is registered together, as far as it hangs together', () => {
  const F = [
    flur('a', 0, 0, 20, 30, { buchung: 'B1' }),
    flur('b', 20, 0, 20, 30, { buchung: 'B2' }),
    flur('b-garten', 20, 30, 20, 40, { buchung: 'B2' }),
    flur('b-acker', 400, 0, 90, 90, { buchung: 'B2' }),
    flur('c', 40, 0, 20, 30),
  ];
  assert.deepEqual(wahl(F, { ...bei(30, 15), strasse: 'Musterweg', nr: '7', amtlich: true }), [
    'b b-garten',
    'gebucht',
  ]);
  assert.deepEqual(wahl(F, { ...bei(10, 15), strasse: 'Musterweg', nr: '5', amtlich: true }), ['a', 'punkt']);
  assert.deepEqual(wahl(F, { ...bei(50, 15), strasse: 'Musterweg', nr: '9', amtlich: true }), ['c', 'punkt']);
  // the point is a guess: then all that hangs on it is one, too
  assert.deepEqual(wahl(F, { ...bei(30, 15), strasse: 'Musterweg', nr: '7' }), ['b b-garten', 'geraten']);
});
