// garten-umbau (V20z): a building of today rebuilt in a draft – the format, which roofing suits a roof, what it costs
// (gbau/gb_umbau_rein.js). Pure, no browser; the model's part is tested in viz3/test/garten_umbau.py.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBUMBAUREIN } from '../../src/gbau/gb_umbau_rein.js';

const { KEYS, DACH, norm, dachRat, kosten } = GBUMBAUREIN;

test('the buildings that can be rebuilt, the roofings offered: all of the catalogue but glass', () => {
  // (garten-umbau2: the sheet-metal garage – paint – and the carport – its timber, its roof – too)
  assert.deepEqual(KEYS, ['bungalow', 'holzhaus', 'washhouse', 'werkstatt', 'garage', 'carport']);
  assert.deepEqual([...DACH].sort(), GBKAT.DECKUNG.map(e => e.id).filter(id => id !== 'glas').sort());
});

test('norm keeps known buildings with a known finish or roofing – nothing else, and null for nothing', () => {
  assert.equal(norm(null), null);
  assert.equal(norm([]), null);
  assert.equal(norm({}), null);
  assert.equal(norm({ bungalow: {} }), null);
  assert.equal(norm({ bungalow: { farbe: 'pink', dach: 'glas' } }), null);
  // (garten-umbau2: the garage can be painted now; the greenhouse – glass – has nothing to rebuild)
  assert.equal(norm({ greenhouse: { farbe: 'rot', dach: 'blech' }, 'h:tisch': { farbe: 'rot' } }), null);
  assert.deepEqual(norm({ bungalow: { farbe: 'rot', dach: 'ziegel', dx: 3, weg: true }, holzhaus: { dach: 'blech', farbe: 7 }, washhouse: 'blau' }), {
    bungalow: { farbe: 'rot', dach: 'ziegel' },
    holzhaus: { dach: 'blech' },
  });
  // stable: cleaned up twice is the same, in the order of the buildings
  const u = norm({ werkstatt: { farbe: 'schwarz' }, bungalow: { dach: 'well' } });
  assert.deepEqual(Object.keys(u), ['bungalow', 'werkstatt']);
  assert.deepEqual(norm(u), u);
  assert.equal(JSON.stringify(norm(JSON.parse(JSON.stringify(u)))), JSON.stringify(u));
});

test('which roofing suits a roof: its lowest pitch, and its weight', () => {
  for (const id of DACH) {
    const d = GBKAT.DECKUNG.find(e => e.id === id),
      R = dachRat(id, d.min);
    assert.ok(R.ok && R.min === d.min && R.kg === d.kg, id);
    assert.equal(dachRat(id, d.min - 2).ok, false, id + ' below its lowest pitch');
  }
  // tiles on a flat shed roof: no; sheet metal: yes; a green roof not on a steep one
  assert.equal(dachRat('ziegel', 6).ok, false);
  assert.equal(dachRat('blech', 6).ok, true);
  assert.equal(dachRat('gruen', 22).ok, false);
  assert.equal(dachRat('gruen', 6).ok, true);
  // heavy: tiles and a green roof ask for a look at the rafters, sheet metal and felt do not
  assert.deepEqual(
    DACH.filter(id => dachRat(id, 20).schwer).sort(),
    ['gruen', 'ziegel']
  );
  assert.equal(dachRat('stroh', 20), null);
});

test('rough cost: paint by the façade\'s area, a roofing by the roof\'s with its price and 8 % for laps', () => {
  const fl = { fassade: 44.2, dachfl: 81.8 };
  assert.deepEqual(kosten(fl, {}), { farbe: 0, dach: 0, summe: 0 });
  assert.deepEqual(kosten(fl, null), { farbe: 0, dach: 0, summe: 0 });
  assert.deepEqual(kosten(null, { farbe: 'rot', dach: 'ziegel' }), { farbe: 0, dach: 0, summe: 0 });
  const k = kosten(fl, { farbe: 'rot', dach: 'ziegel' }),
    z = GBKAT.DECKUNG.find(e => e.id === 'ziegel').eur;
  assert.equal(k.farbe, Math.round((44.2 * GBUMBAUREIN.FARBE_EUR) / 10) * 10);
  assert.equal(k.dach, Math.round((81.8 * z * 1.08) / 10) * 10);
  assert.equal(k.summe, k.farbe + k.dach);
  // felt is cheaper than standing seam, on the same roof
  assert.ok(kosten(fl, { dach: 'pappe' }).dach < kosten(fl, { dach: 'blech' }).dach);
  assert.equal(kosten(fl, { dach: 'pappe' }).farbe, 0);
});
