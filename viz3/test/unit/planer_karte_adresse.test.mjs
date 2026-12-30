// An address and its official place (src/grund/karte/adresse.js), and which parcels belong to it (vorwahl.js). All streets, numbers and parcels are made up, the ways of writing are those of the states
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADRESSE } from '../../src/grund/karte/adresse.js';
import { VORWAHL } from '../../src/grund/karte/vorwahl.js';
import { FLUR } from '../../src/grund/karte/flurstuecke.js';
import { GRENZE } from '../../src/grund/karte/grenze.js';
import { HERKUNFT } from '../../src/grund/karte/herkunft.js';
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
  // a house with several numbers, as OpenStreetMap writes it, and a second house on number 12, as in Baden-Württemberg
  ja('Musterweg 79, 81', 'Musterweg', '79-81');
  ja('Musterweg 79', 'Musterweg', '79/81');
  ja('Musterweg 79/81', 'Musterweg', '81');
  ja('Musterweg 7a', 'Musterweg', '7a-c');
  ja('Musterweg 5', 'Musterweg', '3;5');
  ja('Musterweg 12/1', 'Musterweg', '12 / 1');
  // (a town with two streets of one name writes the district behind it)
  ja('Musterweg (Ost) 7', 'Musterweg', '7');
  ja('Musterweg 7', 'Musterweg (Ost)', '7');
  nein('Musterweg 12/1', 'Musterweg', '1');
  nein('Musterweg 12/1', 'Musterweg', '12');
  nein('Musterweg 12', 'Musterweg', '12/1');
  nein('Musterweg 121', 'Musterweg', '12/1');
  assert.equal(ADRESSE.nummern('Musterweg 7, 9; Dorfstraße 1; Musterweg 9a', 'Musterweg'), 3);
  assert.equal(ADRESSE.nummern('Musterweg 12/1', 'Musterweg'), 1);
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
  assert.equal(g('Musterweg 12/1, Musterdorf', 'Musterweg'), '12/1');
  assert.equal(g('Musterweg 79-81', 'Musterweg'), '79-81');
  // the street goes by an older name on the map: the number at the end of what was typed first
  assert.equal(g('Alter Markt 2, Musterdorf', 'Platz der Muster'), '2');
  assert.equal(g('Alter Markt 2a 99999 Musterdorf', 'Platz der Muster'), '2a');
  assert.equal(g('Straße des 17. Mai, Musterdorf', 'Platz der Muster'), '');
  assert.equal(g('99999 Musterdorf', 'Musterweg'), '');
});

test('which number is meant: the typed one when the house has it among others, else that of the house', () => {
  assert.equal(ADRESSE.gemeint('79-81', '79'), '79');
  assert.equal(ADRESSE.gemeint('7a', '7'), '7a'); // (another one was picked from the list)
  assert.equal(ADRESSE.gemeint('7', ''), '7');
  assert.equal(ADRESSE.gemeint('', '7'), '7');
  assert.equal(ADRESSE.gemeint('', ''), '');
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
  // (elsewhere: a tile is kept once it was asked for) OpenStreetMap names a house with two numbers, the official points have one each; and the second house on 12 is not number 121
  const zwei = karte([[11.2401, 50.98372, 'Doppelweg', '81'], [11.2402, 50.98372, 'Doppelweg', '79'], [11.2400, 50.98372, 'Doppelweg', '121'], [11.2404, 50.98372, 'Doppelweg', '12/1'], [11.2403, 50.98372, 'Doppelweg (Ost)', '9']]), D = { lon: 11.24, lat: 50.98372, strasse: 'Doppelweg' }; // prettier-ignore
  assert.equal(
    (await ADRESSE.finde({ ...D, nr: '79-81' }, { holen: zwei.holen })).nr,
    '81',
    'the nearer one of the two'
  );
  assert.equal((await ADRESSE.finde({ ...D, nr: '12/1' }, { holen: zwei.holen })).nr, '12/1');
  assert.equal((await ADRESSE.finde({ ...D, nr: '9' }, { holen: zwei.holen })).nr, '9');
  assert.equal(await ADRESSE.finde({ ...D, nr: '1' }, { holen: zwei.holen }), null);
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
  // one inside the other: the smaller one, whichever came first
  const gross = flur('park', -100, -100, 400, 400, { nutzung: 'Park;160000' }), klein = flur('haus', 200, 200, 20, 30, { nutzung: 'Wohnbaufläche;600' }); // prettier-ignore
  for (const L of [[gross, klein], [klein, gross]]) assert.deepEqual(wahl(L, { ...bei(210, 215), strasse: 'Dorfstraße', nr: '1', amtlich: true }), ['haus', 'punkt']); // prettier-ignore
  // nobody knows what the ground is used for (Baden-Württemberg, Berlin): a guess that is as long and narrow as a road is none
  const lang = flur('lang', 0, -8, 300, 6), schmal = flur('schmal', 0, 0, 5, 60); // prettier-ignore
  assert.deepEqual(wahl([lang, schmal], { ...bei(100, -5), strasse: 'Dorfstraße', nr: '1' }), ['', '']);
  assert.deepEqual(wahl([lang, schmal], { ...bei(2, 30), strasse: 'Dorfstraße', nr: '1' }), ['schmal', 'geraten']);
  assert.deepEqual(wahl([lang, schmal], { ...bei(100, -5), strasse: 'Dorfstraße', nr: '1', amtlich: true }), ['', '']);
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
  // a town has its squares, streets and houses in one entry: then only the parcel the point lies on
  const stadt = Array.from({ length: 7 }, (_, i) => flur('s' + i, i * 20, 0, 20, 30, { buchung: 'S' }));
  assert.deepEqual(wahl(stadt, { ...bei(50, 15), strasse: 'Markt', nr: '1', amtlich: true }), ['s2', 'punkt']);
  assert.deepEqual(wahl(stadt.slice(0, 6), { ...bei(50, 15), strasse: 'Markt', nr: '1', amtlich: true })[1], 'gebucht');
  // the point is a guess: then all that hangs on it is one, too
  assert.deepEqual(wahl(F, { ...bei(30, 15), strasse: 'Musterweg', nr: '7' }), ['b b-garten', 'geraten']);
});

test('one sentence says where the choice comes from, and only a guess is called one', () => {
  const satz = (wie, n = 1, nummern = 1) => VORWAHL.satz({ name: 'Musterweg 7', wie, nummern }, n);
  assert.match(satz('kataster'), /^Laut Kataster .*Musterweg 7/);
  assert.match(satz('kataster', 3), /^Laut Kataster .*3 Flurstücke .*Musterweg 7.* alle .*gewählt/i);
  assert.match(satz('gebucht', 2), /amtliche Adresspunkt .*Musterweg 7.* 2 Flurstücke/);
  assert.match(satz('punkt'), /amtliche Adresspunkt .*Musterweg 7/);
  assert.match(satz('geraten'), /^Laut OpenStreetMap .*Musterweg 7\. Ist es dein Grundstück\?/);
  for (const w of ['kataster', 'gebucht', 'punkt']) assert.doesNotMatch(satz(w, 2), /OpenStreetMap|\?/);
  // two houses on one parcel: half of a double house may be all that belongs to them
  assert.match(satz('kataster', 1, 2), /mehrere Hausnummern/);
  assert.doesNotMatch(satz('kataster', 1, 1), /mehrere Hausnummern/);
  assert.equal(VORWAHL.satz(undefined, 1), '');
});

test('what kind of border it is: official, official and changed, read off, drawn', () => {
  const S = [{ id: 'a' }],
    { herkunft } = GRENZE;
  assert.equal(herkunft({ S, hand: false }), 'amtlich');
  assert.equal(herkunft({ S, hand: true }), 'geaendert');
  assert.equal(herkunft({ S: [{ id: 'a', gelesen: true }], hand: false }), 'abgelesen');
  assert.equal(herkunft({ S: [], hand: true }), 'gezeichnet');
});

test('the area the land register has entered against the one of its map: more than 2 % (and 10 m²) apart, the map is not exact there', () => {
  const um = (soll, flaeche, mehr = {}) => GRENZE.abweichung({ S: soll.map(f => ({ flaeche: f })), zu: true, hand: false, flaeche, ...mehr }); // prettier-ignore
  assert.equal(um([816], 815.6), 0);
  assert.equal(um([800], 785), 0, 'under 2 %');
  assert.equal(um([200], 192), 0, 'under 10 m²');
  assert.equal(um([800], 770.4), 30, 'the map shows less');
  assert.equal(um([400, 400], 830.2), -30, 'the map shows more');
  // nothing to compare: changed by hand, an area not known, a hole in it, not closed
  assert.equal(um([800], 700, { hand: true }), 0);
  assert.equal(um([800, null], 700), 0);
  assert.equal(um([800], 900, { loecher: 1 }), 0);
  assert.equal(um([800], 0, { zu: false }), 0);
  assert.equal(um([], 900), 0);
});

test('what the panel says of a border: its kind, where the choice comes from, whether the map is exact there', () => {
  const S = [{ id: 'a', flaeche: 816 }],
    g = mehr => ({ S, zu: true, hand: false, kreuzt: false, flaeche: 815.8, adresse: null, ...mehr }),
    ganz = mehr => {
      const w = GRENZE.worte(g(mehr));
      return w && [w.achtung ? '!' : '', w.titel, ...w.saetze].filter(Boolean).join(' ');
    };
  assert.equal(ganz(), 'Amtliche Grenze. Eingetragen sind 816 m².');
  assert.equal(ganz({ adresse: { name: 'Musterweg 7', wie: 'kataster', nummern: 1 } }), 'Amtliche Grenze. Laut Kataster ist das Musterweg 7. Eingetragen sind 816 m².'); // prettier-ignore
  const geraten = { name: 'Musterweg 7', wie: 'geraten', nummern: 0 };
  assert.match(ganz({ adresse: geraten }), /^! Nur eine Vermutung\. .*Musterweg 7.* Die Grenze selbst ist amtlich\.$/);
  assert.match(ganz({ adresse: geraten, S: [{ id: 'a', gelesen: true, flaeche: null }] }), /^! Nur eine Vermutung\. .* Die Grenze ist vom amtlichen Kartenbild abgelesen, auf etwa 20 cm genau\.$/); // prettier-ignore
  // more than 2 % apart: the map is not exact there, worth a tape measure
  assert.match(
    ganz({ flaeche: 776 }),
    /^! Amtliche Grenze\. Eingetragen sind 816 m², 40 m² mehr als auf der Karte\. .*ungenau/
  );
  assert.match(ganz({ flaeche: 856 }), /, 40 m² weniger als auf der Karte\. /);
  // the ground is being divided anew: the old border may no longer hold
  assert.match(ganz({ S: [{ id: 'a', flaeche: 816, recht: true }] }), /^! .*(Umlegung|Flurbereinigung)/);
  // not official, and nothing official said about it
  assert.equal(ganz({ hand: true }), 'Amtliche Grenze, von dir geändert.');
  assert.equal(ganz({ S: [], hand: true }), 'Von dir gezeichnet.');
  assert.equal(ganz({ S: [{ id: 'a', gelesen: true, flaeche: null }] }), 'Vom amtlichen Kartenbild abgelesen, auf etwa 20 cm genau.'); // prettier-ignore
  assert.equal(ganz({ S: [{ id: 'a', gelesen: true, flaeche: null }], hand: true }), 'Vom amtlichen Kartenbild abgelesen und von dir geändert.'); // prettier-ignore
  // V65: the street in front of the house was picked; a garden behind a terraced house and a farm's long strip are none
  assert.match(ganz({ flaeche: 8592, umfang: 1454, S: [{ id: 'a', flaeche: 8593 }] }), /^! Amtliche Grenze\. Die Fläche ist etwa 710 m lang und nur 12 m breit, vielleicht eine Straße oder ein Weg\./); // prettier-ignore
  assert.equal(GRENZE.streifen(6 * 40, 92), null);
  assert.equal(GRENZE.streifen(20 * 300, 640), null);
  assert.equal(GRENZE.streifen(816, 118), null);
  assert.ok(!/Straße/.test(ganz({ flaeche: 8592, umfang: 1454, hand: true })), 'drawn by hand it is meant so');
  // no border yet, or one that crosses itself
  assert.equal(ganz({ zu: false }), null);
  assert.equal(ganz({ kreuzt: true }), null);
});

test('the packet remembers what the border rests on, and the garden in 3D says it in one line', () => {
  const q = (land, S, hand) => HERKUNFT.eintraege(S ? [FLUR.quelle(land)] : [], hand),
    photo = { was: 'Luftbild', von: '© GDI-Th', lizenz: 'CC BY 4.0', stand: '2024-05-02', link: 'https://example.org' },
    zeile = (Q, mehr) => HERKUNFT.zeile([...Q, photo], mehr);
  const von = FLUR.LAND.TH.von + ', ' + FLUR.LAND.TH.lizenz;
  assert.equal(zeile(q('TH', true, false)), `Grenze: amtlich, ${von}`);
  assert.equal(zeile(q('TH', true, true)), `Grenze: amtlich, von Hand geändert, ${von}`);
  assert.match(
    zeile(q('BY', true, false)),
    /^Grenze: vom amtlichen Kartenbild abgelesen, .*Bayerische Vermessungsverwaltung/
  );
  assert.match(
    zeile(q('BY', true, true)),
    /^Grenze: vom amtlichen Kartenbild abgelesen, von Hand geändert, .*Bayerische/
  );
  assert.equal(zeile(q('TH', false, true)), 'Grenze: von Hand gezeichnet');
  // put right in the 3D garden later on
  assert.equal(zeile(q('TH', true, false), { hand: true }), `Grenze: amtlich, von Hand geändert, ${von}`);
  assert.equal(zeile(q('TH', false, true), { hand: true }), 'Grenze: von Hand gezeichnet');
  // a garden of the first days: it does not tell whether somebody has moved the border since
  assert.equal(
    zeile([{ ...FLUR.quelle('TH'), was: 'Flurstücke (ALKIS)' }]),
    `Grenze: nach amtlichen Flurstücken, ${von}`
  );
  // two states
  assert.match(zeile([FLUR.quelle('TH'), FLUR.quelle('SN')]), /GDI-Th.*Sachsen|GDI-Th.*GeoSN/);
  // nothing known: nothing said
  assert.equal(HERKUNFT.zeile([photo]), '');
  assert.equal(HERKUNFT.zeile(undefined), '');
  // the licences want source, licence and link, and that the data was worked on
  const [e] = q('TH', true, true);
  assert.ok(
    /^Grenze/.test(e.was) && /bearbeitet/.test(e.von) && e.lizenz && e.link && /^\d{4}-\d\d-\d\d$/.test(e.stand),
    JSON.stringify(e)
  );
});
