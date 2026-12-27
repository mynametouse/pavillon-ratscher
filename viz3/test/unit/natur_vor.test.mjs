// V43: the proposals for garden and workshop (gbau/gb_vor.js, gb_vor_daten.js), laid out in the garden as it really lies: node --no-warnings --test viz3/test/unit/natur_vor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { SITE, UNTERSTAND, zeige } from './hilfe_vor.mjs';
import { GBVOR } from '../../src/gbau/gb_vor.js';
import { GBVORDAT } from '../../src/gbau/gb_vor_daten.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
const L = GBVOR.LISTE,
  ALLE = L.flatMap(P => (P.var ? P.var.map(v => [P.id, v.id]) : [[P.id, '']])),
  gebaut = E => E.items.map((it, i) => Object.assign({ id: i + 1 }, it, { B: GBBAU.build(it.typ, it.o) })),
  eur = E => gebaut(E).reduce((s, it) => s + GBLISTE.summe(it.B).alles, 0);

test('each proposal tells what it is, what it brings, what to look out for', () => {
  assert.equal(new Set(L.map(P => P.id)).size, L.length);
  for (const P of L) {
    assert.ok(
      GBVORDAT.KAPITEL.some(k => k[0] === P.kap),
      P.id
    );
    assert.ok(P.name.length <= 34 && P.kurz.length <= 46, `${P.id}: ${P.name} / ${P.kurz}`);
    assert.ok(P.satz.length >= 40 && P.satz.length <= 260 && /[.!]$/.test(P.satz), P.id);
    assert.ok(P.bringt.length >= 2 && P.bringt.length <= 3 && P.acht, P.id);
    for (const v of P.var || []) assert.ok(v.name.length <= 16 && v.satz, P.id + v.id);
    // no colons and dashes that chain half sentences, no brand
    for (const t of [P.satz, P.acht, ...P.bringt, ...(P.var || []).map(v => v.satz)]) assert.ok(!/ [–—] |->|Holzmann|Stepcraft|Bosch/.test(t), t); // prettier-ignore
  }
});

test('every proposal and every variant finds its place: nothing is left out, no adviser warns', () => {
  for (const [id, v] of ALLE) {
    const E = zeige(id, v),
      W = GBREGELN.check(gebaut(E), E.site, { plants: [] }).filter(w => w.lvl === 'warn');
    // (the corner for the evening brings a little way of its own, which the meadow or today's bench may take the place of)
    assert.deepEqual(E.fehlt.filter(n => n !== 'Weg'), [], `${id} ${v}`); // prettier-ignore
    assert.deepEqual(W.map(w => w.text), [], `${id} ${v}`); // prettier-ignore
  }
});

test('the garage stands at the workshop, the slab in the middle is free', () => {
  const innen = (p, P) => GBREGELN.inP(p, P);
  for (const v of ['neben', 'gang', 'fluegel']) {
    const E = zeige('garage', v),
      G = E.U.bauten.find(b => b.key === 'garage').P,
      m = G.reduce((s, p) => [s[0] + p[0] / G.length, s[1] + p[1] / G.length], [0, 0]);
    assert.ok(m[1] < -33, v + ' ' + m); // (v51: at the southern fence, no longer in the middle)
    // it touches neither the lean-to nor a trunk, and lies on the plot
    for (const p of G) assert.ok(!innen(p, UNTERSTAND) && innen(p, SITE.boundary), v + ' ' + p);
    for (const p of UNTERSTAND) assert.ok(!innen(p, G), v);
    for (const t of SITE.trees || []) assert.ok(!innen([t[0], t[1]], G), v);
    assert.ok(!E.U.bauten.some(b => b.key !== 'garage' && innen([2, 2], b.P)), 'something still stands on the slab');
  }
  // the ideas for the slab stand on it
  for (const q of L.find(P => P.id === 'platte').var) {
    const E = zeige('platte', q.id),
      H = gebaut(E).filter(it => !it.B.facts.flaeche && it.typ !== 'ding' && it.x > -0.6 && it.x < 4.6 && it.y > -0.6 && it.y < 5.2); // prettier-ignore
    assert.ok(H.length >= 1, q.id);
  }
});

test('what is built on something else brings it along, and only once', () => {
  assert.deepEqual(
    GBVOR.kette('werkraum').map(k => k[0]),
    ['garage', 'werkraum']
  );
  assert.deepEqual(
    GBVOR.kette('werkraum', new Map([['garage', 'gang']])).map(k => k[0]),
    ['werkraum']
  );
  assert.deepEqual(GBVOR.kette('platte', new Map(), 'sauna'), [['garage', 'neben'], ['platte', 'sauna']]); // prettier-ignore
  const A = GBVOR.kette('alles').map(k => k[0]);
  assert.equal(new Set(A).size, A.length);
  assert.ok(A.indexOf('garage') < A.indexOf('platte') && A.includes('wiese') && A.includes('raeume'));
});

test('every place to look from lies in or just over the garden', () => {
  for (const [id, v] of ALLE)
    for (const B of GBVOR.blicke(id, v, { garage: 'neben' })) {
      assert.ok(B.name.length <= 20 && !!B.v !== !!B.f, id);
      if (B.f) assert.ok(GBREGELN.inP([B.f[0], B.f[1]], SITE.boundary) && B.f.length >= 3, `${id} ${v} ${B.name}`);
      else
        assert.ok(B.v.length === 6 && B.v[3] >= 6 && B.v[3] <= 60 && B.v[4] >= 10 && B.v[4] <= 80, `${id} ${B.name}`);
    }
});

test('prices one can believe: small things for little, a house on the slab for a few thousand, all of it together the dearest', () => {
  const E = id => eur(zeige(...id));
  assert.ok(E(['wiese', '']) < 900 && E(['pause', '']) < 1500);
  const haus = E(['platte', 'haus']);
  assert.ok(haus > 2000 && haus < 12000, String(haus));
  assert.ok(E(['alles', '']) > haus);
});
