// natur-ideen (Falko, 23.12.2026: „noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht“): the ready-made gardens of the shelf „Ideen“
// (viz3/extra/natur-ideen/dist/gaerten/gaerten.json, made by tools/garten/fertige.mjs) – each one clean for the advisers, on the plot, in free forms, with a reason
// why it stands here, with lights for the evening and a place to stand and look; and the generator still makes such gardens.
// Run: node --test viz3/test/unit/natur_gaerten.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GBFORM as F } from '../../src/gbau/gb_form.js';
import { GBNATUR as N } from '../../src/gbau/gb_natuerlich.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gbau/gb_innen.js';
G.dinge = GGDATEN;
const lies = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  SITE = lies('./fixtures/garten_site0.json'),
  PF = '../../extra/pflanzen/dist/gartenplaner/',
  DB = GPMODEL.index({
    pflanzen: lies(PF + 'pflanzen.json'),
    regeln: lies(PF + 'regeln.json'),
    gilden: lies(PF + 'gilden.json'),
  }),
  L = lies('../../extra/natur-ideen/dist/gaerten/gaerten.json').gaerten;
const alsDing = ([typ, x, y, az, o, st]) => ({ typ, x, y, az, o, st }),
  umriss = it => F.welt(it, F.umriss(it.o.f, { q: 0.4 }));

test('ten gardens, each with its own idea, a reason, a price and a place to look from', () => {
  assert.ok(L.length >= 8, L.length + ' gardens');
  assert.equal(new Set(L.map(g => g.name)).size, L.length);
  const CHAR = ['Naturgarten', 'Üppiger Bauerngarten', 'Weich und modern', 'Bach und Waldrand'];
  for (const c of CHAR)
    assert.ok(
      L.some(g => g.charakter === c),
      'one for „' + c + '“'
    );
  for (const g of L) {
    assert.ok(g.hier.length > 60 && /[.!]$/.test(g.hier), g.id + ': why here');
    assert.ok(g.kosten.alles > 1500 && g.kosten.alles < 25000, g.id + ': ' + g.kosten.alles + ' €');
    assert.ok(g.blick.tag && g.blick.abend, g.id + ': where to stand');
    assert.ok(g.lichter >= 5, `${g.id}: ${g.lichter} lights`);
    assert.ok(!/undefined|NaN|null/.test(g.text + g.hier), g.id + ': ' + g.text);
  }
});
test('every garden: everything is in the catalogue and on the plot, free forms, nothing on anything else, the advisers content', () => {
  for (const g of L) {
    const items = g.items.map(alsDing),
      pflanzen = g.pflanzen.map(p => ({ id: p[0], x: p[1], y: p[2] }));
    for (const it of items) {
      assert.ok(GBKAT.typ(it.typ), g.id + ': ' + it.typ);
      if (it.typ === 'ding')
        for (const m of it.o.moebel) assert.ok(GGDATEN.byId.get(m.d), `${g.id}: ${m.d} is in the library`);
    }
    for (const p of pflanzen) assert.ok(DB.byId.get(p.id), g.id + ': ' + p.id);
    const frei = items.filter(it => it.o && it.o.f).map(it => ({ it, P: umriss(it) }));
    assert.ok(frei.filter(e => e.it.typ === 'weg-frei').length >= 5 && frei.length >= 14, g.id + ': free forms');
    const gerade = items.filter(it =>
      ['kies', 'mulchweg', 'platten', 'wiese', 'rasen', 'stauden', 'hecke', 'wildhecke'].includes(it.typ)
    );
    assert.deepEqual(
      gerade.map(it => it.typ),
      [],
      g.id + ': straight pieces'
    );
    for (const { it, P } of frei)
      for (const p of P) assert.ok(F.abstand(SITE.boundary, p[0], p[1]) > 0.05, `${g.id}: ${it.typ} leaves the plot`);
    const fl = frei.filter(e => !['weg-frei', 'platz-frei'].includes(e.it.typ));
    for (let i = 0; i < fl.length; i++)
      for (let j = i + 1; j < fl.length; j++)
        assert.ok(
          !N.nahe(fl[i].P, fl[j].P, -0.14),
          `${g.id}: ${fl[i].it.typ} on ${fl[j].it.typ} at ${fl[j].it.x}/${fl[j].it.y}`
        );
    // nothing loose stands in the ten metres beside the brook, nothing on a trail
    const rest = G.pruefe({ items, pflanzen }, SITE, DB, { echt: true }).filter(m => !m.ok);
    assert.deepEqual(
      rest.map(m => m.k + ': ' + m.text),
      [],
      g.id
    );
  }
});
test('the generator still makes such gardens: the same seed the same garden, clean', () => {
  for (const S of G.D.GAERTEN.slice(0, 2)) {
    const a = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed: S.beste[0], zeit: 1e9 }),
      b = G.erzeuge({ site: SITE, db: DB, gestalt: S.id, seed: S.beste[0], zeit: 1e9 });
    assert.deepEqual(a.items, b.items);
    assert.equal(a.name, S.name);
    assert.ok(a.lichter >= 4, S.id + ': lights along the ways');
    assert.equal(a.wegOffen, 0, S.id + ': every place has its path');
    const rest = G.pruefe({ items: a.items, pflanzen: a.pflanzen }, SITE, DB, {}).filter(m => !m.ok);
    assert.deepEqual(
      rest.map(m => m.k + ': ' + m.text),
      [],
      S.id
    );
  }
});
