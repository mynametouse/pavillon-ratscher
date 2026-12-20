// feat/einrichtung-draussen (Falko, 20.12.2026: „Obwohl es hier die Kategorie ‚draußen‘ gibt, können diese Objekte (wie z. B.
// Hängematten) nur innen platziert werden“): a thing for outdoors standing on its own in the garden – the type 'ding' of
// gbau/gb_katalog.js, no shell, the thing is its furnishing (gbau/gb_innen.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBINNEN } from '../../src/gbau/gb_innen.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const DRAUSSEN = GGDATEN.DINGE.filter(d => (d.passt || []).includes('draussen') && !d.wand && !d.decke && !d.klein);

test('a thing for outdoors stands on its own: its name, its place, its collider, no note', () => {
  const T = GBKAT.typ('ding');
  assert.ok(T && T.kind === 'klein' && !GBKAT.TYPEN.some(t => t.id !== 'ding' && t.gruppe === T.gruppe));
  assert.ok(DRAUSSEN.length >= 5, 'things for outdoors: ' + DRAUSSEN.length);
  for (const d of DRAUSSEN) {
    const m = d.mass,
      o = Object.assign({}, T.def, {
        w: Math.round((m[0] + 0.2) * 10) / 10,
        d: Math.round((m[2] + 0.2) * 10) / 10,
        h: Math.max(0.2, m[1]),
      });
    o.moebel = [{ d: d.id, x: 0, y: 0, az: 90 }];
    const B = GBBAU.build('ding', o);
    assert.equal(B.parts.length, 0, d.id + ': no shell of its own');
    assert.equal(B.innen && B.innen.liste.length, 1, d.id + ': the thing is its furnishing');
    assert.equal(B.facts.name, d.name, d.id + ': called by its name');
    if (GBLISTE.summe)
      assert.equal(GBLISTE.summe(B).alles, Math.round((d.preis || 0) / 10) * 10, d.id + ': costs what it costs');
    assert.ok(B.cols.length >= (m[1] > 0.12 ? 1 : 0), d.id + ': collider');
    const warn = GBINNEN.pruefe('ding', o).filter(n => n.lvl === 'warn' || n.k === 'voll');
    assert.deepEqual(warn, [], d.id);
  }
});

test('the type is on no shelf of its own and takes its list of things through the catalogue', () => {
  const T = GBKAT.typ('ding');
  assert.equal(T.gruppe, 'Dinge im Garten');
  assert.ok(!GBKAT.TYPEN.some(t => t.id === 'ding'), 'in no list of all types (no shelf, no picture, no phases)');
  const o = GBKAT.opts ? GBKAT.opts('ding', { moebel: [{ d: DRAUSSEN[0].id, x: 0, y: 0, az: 90 }] }) : null;
  if (o) assert.equal(o.moebel.length, 1);
});
