// planer-pruefer: the garden's list as one orders it (gbau/gb_einkauf.js): every stuff once, by the shop that has it, and the sum of the list
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBEINKAUF } from '../../src/gbau/gb_einkauf.js';
const bau = (typ, o = {}) => GBBAU.build(typ, o),
  gruppe = (E, id) => E.gruppen.find(g => g.id === id),
  zeile = (E, id, re) => gruppe(E, id).zeilen.find(z => re.test(z.was)),
  summe = L => L.reduce((s, B) => s + GBLISTE.summe(B).alles, 0);

test('gravel of a path, a place and a fire ring is one order, in cubic metres and tonnes', () => {
  const L = [bau('kies'), bau('feuerstelle'), bau('weg-frei')],
    E = GBEINKAUF.zusammen(L),
    k = zeile(E, 'lose', /^Kies 8\/16$/),
    m3 = L.reduce((s, B) => s + GBLISTE.rows(B).fl.filter(r => /^(Kies|Wegekies) 8\/16/.test(r.bez)).reduce((n, r) => n + (r.einheit === 'm²' ? r.m2 * 0.05 : r.m2), 0), 0); // prettier-ignore
  assert.equal(k.einheit, 'm³');
  assert.ok(Math.abs(k.menge - m3) < 1e-6, `${k.menge} m³, the rows say ${m3}`);
  assert.ok(Math.abs(k.kg - m3 * 1700) < 1, 'a cubic metre of gravel weighs 1.7 t');
  assert.deepEqual(
    k.fuer.map(f => f[1]),
    [1, 1, 1],
    'what it is for'
  );
  assert.equal(gruppe(E, 'lose').zeilen.filter(z => /Kies 8/.test(z.was)).length, 1);
});

test('slabs lie on chippings and gravel: both are ordered', () => {
  const B = bau('platten', { w: 4, d: 3 }),
    E = GBEINKAUF.zusammen([B]);
  assert.ok(Math.abs(zeile(E, 'lose', /^Splitt 2\/5$/).menge - 12 * 0.05) < 1e-6);
  assert.ok(Math.abs(zeile(E, 'lose', /^Schotter 0\/32$/).menge - 12 * 0.15) < 1e-6);
  const r = GBLISTE.rows(B).fl.find(q => /^Splittbett/.test(q.bez));
  assert.ok(Math.abs(zeile(E, 'lose', /^Splitt/).eur + zeile(E, 'lose', /^Schotter/).eur - GBLISTE.preis(r, B.o)[0]) <= 1, 'the price is shared, not doubled'); // prettier-ignore
});

test('perennials by their kinds', () => {
  const L = [bau('beet-frei'), bau('beet-frei', { pflanzung: 'graeser' }), bau('stauden')],
    n = L.reduce(
      (s, B) =>
        s +
        GBLISTE.rows(B)
          .fl.filter(r => /^Stauden im/.test(r.bez))
          .reduce((q, r) => q + r.m2, 0),
      0
    ),
    S = GBEINKAUF.stauden(L),
    E = GBEINKAUF.zusammen(L);
  assert.equal(
    S.reduce((s, q) => s + q.n, 0),
    n
  );
  assert.ok(S.length > 8 && S.every(q => /^[A-ZÄÖÜ]/.test(q.name)), JSON.stringify(S));
  assert.ok(!gruppe(E, 'pflanzen').zeilen.some(z => /^Stauden/.test(z.was)), 'none of them without a name');
  const T = GBEINKAUF.pflanzen(L);
  assert.match(T, new RegExp(`^Stauden für Beete und Mauern im 9-cm-Topf \\(${n}\\)\n- `));
  assert.ok(T.includes(`- ${S[0].n} × ${S[0].name}`));
  assert.equal(GBEINKAUF.pflanzen([bau('laube')]), '', 'a house needs no nursery');
});

test('timber by its cross-section, with metres, pieces and the longest', () => {
  const L = [bau('laube'), bau('laube')],
    E = GBEINKAUF.zusammen(L),
    H = gruppe(E, 'holz').zeilen.filter(z => z.einheit === 'm'),
    lfm = L.reduce((s, B) => s + GBLISTE.rows(B).holz.reduce((n, r) => n + r.lfm, 0), 0);
  assert.ok(Math.abs(H.reduce((s, z) => s + z.menge, 0) - lfm) < 1e-6);
  assert.ok(H.some(z => /^Kantholz 7 × 7 cm, Fichte$/.test(z.was) && /^\d+ Stück, bis \d,\d\d m$/.test(z.dazu)), JSON.stringify(H.map(z => z.was))); // prettier-ignore
  assert.ok(!H.some(z => /\d{4}/.test(z.was)));
});

test('the sum is the sum of the list, its groups add up to it, whatever the garden holds', () => {
  const alle = GBKAT.TYPEN.map(T => bau(T.id)).filter(B => B && B.list),
    E = GBEINKAUF.zusammen(alle, {
      pflanzen: [{ name: 'Apfelbaum', n: 2, eur: 90 }],
      mehr: [{ name: 'Garage', eur: 500 }],
    });
  assert.equal(E.eur, summe(alle) + 590);
  assert.equal(
    E.gruppen.reduce((s, g) => s + g.eur, 0),
    E.eur
  );
  for (const g of E.gruppen) assert.ok(g.id === 'klein' || g.eur === g.zeilen.reduce((s, z) => s + z.eur, 0), g.id);
  assert.ok(!/undefined|NaN|null/.test(GBEINKAUF.text(E) + GBEINKAUF.tabelle(E)));
  assert.equal(zeile(E, 'pflanzen', /^Apfelbaum$/).menge, 2);
  // a thing for itself, too
  for (const B of alle) {
    const e = GBEINKAUF.zusammen([B]);
    assert.ok(Math.abs(e.eur - e.gruppen.reduce((s, g) => s + g.eur, 0)) <= 10, `${B.typ}: ${e.eur} €`);
  }
});

test('nothing stands in the wrong shop', () => {
  const E = GBEINKAUF.zusammen(GBKAT.TYPEN.map(T => bau(T.id))),
    in_ = (id, re) => gruppe(E, id).zeilen.some(z => re.test(z.was));
  assert.ok(
    in_('lose', /^Mauersteine Naturstein/) && in_('lose', /^Rindenmulch oder Häcksel$/) && in_('lose', /^Gehwegplatten/)
  );
  assert.ok(in_('pflanzen', /^Heckenpflanzen/) && in_('pflanzen', /^Rasensaat/) && in_('pflanzen', /^Lavendel/));
  assert.ok(in_('technik', /^Pylontech/) && in_('technik', /^Komposttrommel/) && in_('fertig', /^Hobelbank/));
  assert.ok(in_('bau', /^Dachrinne/) && in_('bau', /^Fensterglas/) && in_('bau', /^Teichfolie/));
  assert.ok(!in_('bau', /kies|erde\b|pflanze/i), gruppe(E, 'bau').zeilen.filter(z => /kies|erde\b|pflanze/i.test(z.was)).map(z => z.was).join()); // prettier-ignore
  assert.ok(!gruppe(E, 'erd') || gruppe(E, 'erd').zeilen.every(z => /oden/.test(z.was)));
});

test('what a quarry or a gravel works brings has a weight, whatever thing of the catalogue it is for', () => {
  const L = [];
  for (const t of GBKAT.TYPEN) {
    const g = gruppe(GBEINKAUF.zusammen([bau(t.id)]), 'lose');
    for (const z of g ? g.zeilen : []) if (!(z.kg > 0)) L.push(`${t.id}: ${z.was} (${z.einheit})`);
  }
  assert.deepEqual(L, []);
});
