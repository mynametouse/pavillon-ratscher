// „Nur der Garten“ (Falko, 30.12.2026, 21:53: „… Manchmal geht es auch wirklich nur um den Garten auf einem Grundstück“): what lies between the house and the street stays as it is today
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTWURF } from '../../src/entwurf/entwurf.js';
import { ENTFRAGEN } from '../../src/entwurf/entwurf_fragen.js';
import { ENTMUSTER } from '../../src/entwurf/entwurf_muster.js';
import { ENTBILD } from '../../src/entwurf/entwurf_bild.js';
import { GBFORM } from '../../src/gbau/gb_form.js';

const lies = id => ENTWURF.lies(ENTMUSTER.ort(id), {});

test('it is asked where a house parts garden and street, and nowhere else', () => {
  for (const [id, soll] of [['siedlung', true], ['reihenhaus', true], ['bauernhof', true], ['stadt', false], ['schrebergarten', false]]) // prettier-ignore
    assert.equal(ENTFRAGEN.fuer(lies(id)).some(f => f.id === 'wo'), soll, id); // prettier-ignore
  assert.equal(ENTFRAGEN.naechste(lies('siedlung'), {}).id, 'wo');
  assert.equal(ENTFRAGEN.naechste(lies('stadt'), {}).id, 'wer');
});

test('nothing new comes before the house, and the garden is as good as before', () => {
  for (const [id, idee] of [
    ['siedlung', 'naturgarten'],
    ['doppelhaus', 'landhaus'],
    ['hang', 'familiengarten'],
    ['bauernhof', 'waldgarten'],
  ]) {
    // prettier-ignore
    const L = lies(id),
      a = ENTWURF.liste(L, {}).find(q => q.K.id === idee) || ENTWURF.liste(L, {})[0],
      D = ENTWURF.zeichne(L, a.K, { wo: 'garten' }, { versuche: 3 }),
      bleibt = D.flaechen.find(f => f.id === 'bleibt'),
      // in the part to the street (a crown may reach over, a thing stands with its middle)
      vorn = (x, y) => ((k => k >= 0 && L.gebiet[k] === L.vorn)(L.R.zelle(...L.R.lok(x, y)))); // prettier-ignore
    assert.ok(bleibt && bleibt.m2 > 0.6 * L.m2[L.vorn], `${id}: ${bleibt && bleibt.m2} of ${L.m2[L.vorn]} m²`);
    assert.ok(bleibt.teile.length && bleibt.teile.every(P => P.length > 2), id);
    for (const f of D.flaechen.filter(f => !f.bestand && f.P))
      assert.ok(!vorn(...GBFORM.mitte(f.P)), `${id}: ${f.name}`);
    for (const f of D.flaechen.filter(f => !f.bestand && f.dicht)) assert.ok(!f.dicht.some(p => vorn(p[0], p[1])), `${id}: ${f.name}`); // prettier-ignore
    for (const h of D.hecken) assert.ok(!h.dicht.some(p => vorn(p[0], p[1])), `${id}: a hedge`);
    for (const t of [...D.baeume, ...D.straeucher]) assert.ok(!vorn(t.x, t.y), `${id}: ${t.name || t.id}`);
    assert.ok(D.guete.punkte > 82, `${id}: ${D.guete.punkte}`);
    assert.match(ENTBILD.plan(D, { b: 400 }), /stroke-dasharray="\.5 \.35"/);
    // … and without that wish everything is new
    const G = ENTWURF.zeichne(L, a.K, {}, { versuche: 1 });
    assert.ok(!G.flaechen.some(f => f.id === 'bleibt'), id);
  }
});
