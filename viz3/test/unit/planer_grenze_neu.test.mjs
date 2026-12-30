// „Grenze ändern“ for a garden that is there already (src/grund/karte/grenze_neu.js): the border and what belongs to it are new, everything planned stays where it stands
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRENZENEU } from '../../src/grund/karte/grenze_neu.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const alt = () => ({
    ...GRUND.leer({ id: 'g-1', name: 'Garten', ort: { lat: 51, lon: 11, land: 'DE', bundesland: 'TH', zeitzone: 'Europe/Berlin' }, grenze: [[-10, -15], [10, -15], [10, 15], [-10, 15]] }), // prettier-ignore
    bestand: [{ typ: 'haus', id: 'haus-1', name: 'Haus', grundriss: [[-4, 4], [4, 4], [4, 12], [-4, 12]], traufe: 5, first: 8 }], // prettier-ignore
    quellen: [{ was: 'Grenze', von: 'Amt A', lizenz: 'dl' }, { was: 'Häuser', von: 'BKG', lizenz: 'CC BY 4.0' }], // prettier-ignore
    entwurf: { v: 1, stand: 5000, lager: { 'gbau-v1': '{"items":[{"id":1,"typ":"gartenbank","x":3,"y":-8}]}', site: JSON.stringify({ heute: { grenze: { echt: [[-9, -15], [9, -15], [9, 15], [-9, 15]] }, haus: { a: 1 } } }) } }, // prettier-ignore
  }),
  neu = (grenze, mehr) => ({ ...GRUND.leer({ id: 'g-1', name: 'x', ort: alt().ort, grenze }), quellen: [{ was: 'Grenze', von: 'Amt B', lizenz: 'dl' }, { was: 'Luftbild', von: 'Amt B', lizenz: 'dl' }], ...mehr }); // prettier-ignore

test('the map begins with the border as it was put right last', () => {
  assert.deepEqual(GRENZENEU.ring(alt())[0], [-9, -15]);
  const p = alt();
  p.entwurf.lager.site = 'kaputt';
  assert.deepEqual(GRENZENEU.ring(p)[0], [-10, -15]);
  delete p.entwurf;
  assert.deepEqual(GRENZENEU.ring(p)[0], [-10, -15]);
});

test('near the old border nothing has to be asked for again, far beyond it has', () => {
  assert.ok(GRENZENEU.nah(alt(), [[-25, -30], [25, -30], [25, 30]])); // prettier-ignore
  assert.ok(!GRENZENEU.nah(alt(), [[-25, -30], [31, -30], [25, 30]])); // prettier-ignore
});

test('the new border goes in, everything planned stays', () => {
  const a = alt(),
    p = GRENZENEU.setze(a, neu([[-10, -15], [18, -15], [18, 15], [-10, 15]]), { hand: true, jetzt: 9000 }); // prettier-ignore
  assert.deepEqual(p.grenze[1], [18, -15]);
  assert.deepEqual([p.ort, p.bestand, p.id, p.name], [a.ort, a.bestand, a.id, a.name]);
  assert.equal(p.entwurf.lager['gbau-v1'], a.entwurf.lager['gbau-v1']);
  assert.deepEqual(JSON.parse(p.entwurf.lager.site), { heute: { haus: { a: 1 } } }); // (the correction of the 3D garden is in the border now)
  assert.equal(p.entwurf.stand, 9000);
  // (pulled about by hand it still rests on what the first office gave; what another one gave for a parcel more comes to it)
  assert.deepEqual(p.quellen.map(q => q.was + ' ' + q.von), ['Grenze, von Hand geändert Amt A', 'Grenze Amt B', 'Häuser BKG']); // prettier-ignore
  assert.deepEqual(GRENZENEU.setze(a, neu(a.grenze)).quellen.map(q => q.was + ' ' + q.von), ['Grenze Amt B', 'Häuser BKG']); // prettier-ignore
  assert.deepEqual(a, alt(), 'the garden it was made from is untouched');
  assert.equal(GRENZENEU.setze(a, neu(a.grenze), { jetzt: 10 }).entwurf.stand, 5001);
  assert.ok(GRUND.lies(p).paket, JSON.stringify(GRUND.lies(p).fehler));
});

test('an allotment stays one when its border is only drawn along, and another choice on the map says anew what it is', () => {
  const a = { ...alt(), kleingarten: { name: 'Abendruh', stand: '2026-12-30' } };
  assert.equal(GRENZENEU.setze(a, neu(a.grenze), { hand: true }).kleingarten.name, 'Abendruh');
  assert.equal(GRENZENEU.setze(a, neu(a.grenze)).kleingarten, undefined);
  assert.equal(GRENZENEU.setze(alt(), neu(a.grenze, { kleingarten: { name: 'Morgentau' } })).kleingarten.name, 'Morgentau'); // prettier-ignore
});
