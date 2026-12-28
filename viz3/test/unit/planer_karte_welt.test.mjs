// planer, map: the rest of the world (docs/planer/karte.md, „Andere Länder“): a place is found everywhere, its country and its clock are known
//   node --no-warnings --test viz3/test/unit/planer_karte_welt.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SUCHE } from '../../src/grund/karte/suche.js';

const antworte = (L, gefragt = []) => [gefragt, async u => (gefragt.push(new URL(u)), { ok: true, json: async () => L })]; // prettier-ignore
const KAP = { lat: '-33.9875', lon: '18.4327', name: 'Musterpark', place_rank: 22, addresstype: 'leisure', address: { leisure: 'Musterpark', suburb: 'Musterviertel', city: 'Kapstadt', state: 'Westkap', 'ISO3166-2-lvl4': 'ZA-WC', postcode: '7708', country: 'Südafrika', country_code: 'za' } }; // prettier-ignore

test('the search finds places everywhere, those near the picture first', async () => {
  const [gefragt, holen] = antworte([KAP]);
  const [t] = await SUCHE.finde('Musterpark Kapstadt', { holen });
  const p = gefragt[0].searchParams;
  assert.equal(p.get('countrycodes'), null, 'no country left out');
  assert.equal(p.get('accept-language'), 'de');
  const [w, s, o, n] = p.get('viewbox').split(',').map(Number);
  assert.ok(w < 6 && s < 47.3 && o > 15 && n > 55 && !p.get('bounded'), 'Germany lies in front, but it is no limit');
  assert.deepEqual([t.name, t.dazu, t.land, t.bundesland, t.ort], ['Musterpark', 'Musterviertel, 7708 Kapstadt, Westkap, Südafrika', 'ZA', null, 'Kapstadt']); // prettier-ignore
  // the person has gone somewhere: what is seen there comes first
  await SUCHE.finde('Musterpark am Kap', { holen, nahe: [18.3, -34.1, 18.6, -33.8] });
  assert.equal(gefragt[1].searchParams.get('viewbox'), '18.300,-34.100,18.600,-33.800');
  // an English page
  await SUCHE.finde('Musterpark in English', { holen, sprache: 'en' });
  assert.equal(gefragt[2].searchParams.get('accept-language'), 'en');
});

test('a hit in Germany looks as before, one abroad names its country and no German state', () => {
  const t = SUCHE.treffer({ lat: '50.98', lon: '11.03', name: 'Musterpark', address: { town: 'Musterdorf', state: 'Thüringen', postcode: '99999', country: 'Deutschland', country_code: 'de' } }); // prettier-ignore
  assert.deepEqual([t.dazu, t.land, t.bundesland], ['99999 Musterdorf, Thüringen', 'DE', 'TH']);
  const en = SUCHE.treffer({ lat: '48.1', lon: '11.5', name: 'Musterpark', address: { city: 'Munich', state: 'Bavaria', 'ISO3166-2-lvl4': 'DE-BY', country: 'Germany', country_code: 'de' } }); // prettier-ignore
  assert.deepEqual([en.land, en.bundesland], ['DE', 'BY'], 'in English, too');
  // (Austria's fifth state has the letters AT-5, a region of Italy IT-82: no German state)
  for (const [state, iso, cc] of [
    ['Salzburg', 'AT-5', 'at'],
    ['Sizilien', 'IT-82', 'it'],
    ['Hessen', 'NA-HA', 'na'],
  ]) {
    const a = SUCHE.treffer({ lat: '1', lon: '1', name: 'Muster', address: { state, 'ISO3166-2-lvl4': iso, country: 'X', country_code: cc } }); // prettier-ignore
    assert.deepEqual([a.land, a.bundesland], [cc.toUpperCase(), null], state);
  }
  // a service that does not say the country: the state's name tells
  assert.equal(SUCHE.treffer({ lat: '51', lon: '11', name: 'M', address: { state: 'Hessen' } }).land, 'DE');
  assert.equal(SUCHE.treffer({ lat: '51', lon: '11', name: 'M', address: {} }).land, null);
});

test('coordinates: longitude first is turned round only where that means Germany', async () => {
  const k = t => {
    const q = SUCHE.koordinaten(t);
    return [q.lat, q.lon];
  };
  assert.deepEqual(k('10.7692, 50.4991'), [50.4991, 10.7692], 'Thuringia, turned round');
  assert.deepEqual(k('23.6139, 58.5922'), [23.6139, 58.5922], 'Maskat stays in Oman');
  assert.deepEqual(k('-4.6191, 55.4513'), [-4.6191, 55.4513], 'the Seychelles');
  assert.deepEqual(k('-20.8789, 55.4481'), [-20.8789, 55.4481], 'Réunion');
  assert.deepEqual(k('-33.9875 18.4327'), [-33.9875, 18.4327], 'Cape Town');
  assert.deepEqual(
    k(`33°59'15"S 18°25'57.7"E`).map(v => +v.toFixed(4)),
    [-33.9875, 18.4327]
  );
  const [kap] = await SUCHE.finde('-33.9875 18.4327', { holen: () => assert.fail('asked for nothing') });
  assert.deepEqual([kap.land, kap.bundesland], [null, null], 'nobody has said yet where that is');
  const [th] = await SUCHE.finde('50.98 11.03', { holen: () => assert.fail('asked for nothing') });
  assert.deepEqual([th.land, th.bundesland], ['DE', 'TH']);
});

test('which town, state and country is this?', async () => {
  const [gefragt, holen] = antworte({ address: { city: 'Kapstadt', state: 'Westkap', 'ISO3166-2-lvl4': 'ZA-WC', country_code: 'za' } }); // prettier-ignore
  assert.deepEqual(await SUCHE.wo(-33.98751, 18.43271, { holen }), { ort: 'Kapstadt', land: 'ZA', bundesland: null });
  assert.deepEqual([gefragt[0].searchParams.get('lat'), gefragt[0].searchParams.get('lon')], ['-33.988', '18.433'], 'to about 100 m'); // prettier-ignore
  const [, hier] = antworte({ address: { town: 'Musterdorf', state: 'Thüringen', country_code: 'de' } });
  assert.deepEqual(await SUCHE.wo(50.9, 11.1, { holen: hier }), { ort: 'Musterdorf', land: 'DE', bundesland: 'TH' });
  const [, meer] = antworte({ error: 'Unable to geocode' });
  assert.equal(await SUCHE.wo(0, 0, { holen: meer }), null, 'the open sea');
});
