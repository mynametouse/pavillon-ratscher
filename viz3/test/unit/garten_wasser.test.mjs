// garten-wasser (V21f): more waters for the garden workplace – a round pond, a long pond, a pond in any shape and a brook (the last
// two staked out point by point). The construction is pure (gbau/gb_bau.js): discs of level water, a band of pebbles, field stones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const NEU = ['teich-rund', 'teich-lang', 'teichfrei', 'wasserlauf'];
const wasser = B => B.parts.filter(p => p.m === 'w_wasser' || p.m === 'w_bach');
const steine = B => B.parts.filter(p => /^w_stein/.test(p.m));

test('the catalogue: four more waters among the areas – two of them staked out as lines, the brook in short pieces', () => {
  for (const id of NEU) {
    const T = GBKAT.typ(id);
    assert.ok(T && T.gruppe === 'Flächen und Beete' && T.fl, id);
    assert.equal(T.wasser, id === 'wasserlauf' ? 'lauf' : 'teich', id);
    assert.equal(GBKAT.wasser(id), T.wasser);
    assert.equal(T.pflock, id === 'teichfrei' || id === 'wasserlauf' ? 'linie' : null, id);
    for (const g of T.gr)
      assert.ok(g[1] >= T.lim.w[0] && g[1] <= T.lim.w[1] && g[2] >= T.lim.d[0] && g[2] <= T.lim.d[1], id + ' ' + g[0]);
  }
  assert.equal(GBKAT.wasser('teich'), 'teich');
  assert.equal(GBKAT.wasser('rasen'), null);
  assert.equal(GBKAT.wasser('gibt-es-nicht'), null);
  // each piece of a brook lies level – short pieces make small steps on a slope
  assert.ok(GBKAT.typ('wasserlauf').lim.w[1] <= 4);
});

test('a round and a long pond: the water lies inside the place, at one height, with lilies, reeds and stones on the bank', () => {
  for (const [id, o] of [
    ['teich-rund', {}],
    ['teich-rund', { w: 2, d: 2 }],
    ['teich-rund', { w: 4.5, d: 4.5 }],
    ['teich-lang', {}],
    ['teich-lang', { w: 10, d: 2.6 }],
    ['teich-lang', { w: 5, d: 2 }],
  ]) {
    const B = GBBAU.build(id, o),
      W = wasser(B),
      hw = B.o.w / 2,
      hd = B.o.d / 2;
    assert.ok(W.length >= 3 && W.every(p => p.m === 'w_wasser' && p.scheibe), id + ' discs');
    assert.equal(new Set(W.map(p => p.c[2])).size, 1, id + ' one height');
    for (const p of W)
      assert.ok(
        Math.abs(p.c[0]) + p.r <= hw - 0.1 && Math.abs(p.c[1]) + p.r <= hd - 0.1,
        `${id} ${JSON.stringify(o)} disc inside: ${p.c} r ${p.r}`
      );
    assert.ok(steine(B).length >= 12, id + ' stones');
    assert.ok(B.parts.some(p => p.m === 'w_blatt') && B.parts.some(p => p.m === 'w_halm'), id + ' lilies and reeds');
    assert.ok(B.extra.teich >= 400, id + ' litres');
    assert.ok(!B.foot.bareX);
  }
  // the long pond is a chain with a bend, the round one a disc with two bays
  assert.ok(wasser(GBBAU.build('teich-lang', {})).length >= 8);
  assert.equal(wasser(GBBAU.build('teich-rund', {})).length, 3);
  assert.ok(
    GBBAU.build('teich-rund', { w: 4.5, d: 4.5 }).extra.teich >
      GBBAU.build('teich-rund', { w: 2, d: 2 }).extra.teich * 3
  );
});

test('staked water runs from end to end of its piece and half a disc beyond – the next piece joins there', () => {
  for (const [id, o] of [
    ['teichfrei', {}],
    ['teichfrei', { w: 6, d: 3.4 }],
    ['teichfrei', { w: 1.5, d: 1.8 }],
    ['wasserlauf', {}],
    ['wasserlauf', { w: 1.5, d: 0.7 }],
    ['wasserlauf', { w: 4, d: 1.3 }],
  ]) {
    const B = GBBAU.build(id, o),
      W = wasser(B),
      hw = B.o.w / 2,
      xs = W.map(p => p.c[0]);
    // the first and the last disc sit on the ends, in the middle of the width: two pieces meet whatever their bend
    assert.ok(Math.abs(Math.min(...xs) + hw) < 1e-9 && Math.abs(Math.max(...xs) - hw) < 1e-9, id + ' ends');
    for (const p of W)
      if (Math.abs(Math.abs(p.c[0]) - hw) < 1e-9) assert.ok(Math.abs(p.c[1]) < 1e-9, id + ' end in the middle');
    // no gap in the chain
    const S = W.slice().sort((a, b) => a.c[0] - b.c[0]);
    for (let i = 1; i < S.length; i++)
      assert.ok(Math.hypot(S[i].c[0] - S[i - 1].c[0], S[i].c[1] - S[i - 1].c[1]) < S[i].r, id + ' chain');
    // the lawn is cleared under the half discs beyond the ends too
    const band = B.parts.find(p => p.m === 'w_ufer').r - S[0].r;
    assert.ok(band > 0.1 && Math.abs(B.foot.bareX - (S[0].r + band)) < 0.01, id + ' bareX ' + B.foot.bareX);
    // the water, its bend and the band of pebbles stay inside the piece's width
    for (const p of W)
      assert.ok(
        Math.abs(p.c[1]) + p.r + band <= B.o.d / 2 + 0.01,
        `${id} ${JSON.stringify(o)} inside the width: ${p.c} r ${p.r}`
      );
    // stones and pebbles keep away from the ends (the neighbour's water lies there at a corner)
    for (const p of steine(B))
      assert.ok(Math.abs(p.c[0]) <= hw - S[0].r * 0.5 + 0.1, id + ' stone near the end ' + p.c);
    assert.ok(
      B.parts.every(p => p.m.startsWith('w_')),
      id + ' everything lies level'
    );
  }
});

test('a brook: running water (its picture runs from the first stake to the next), small stones, some in the water, no pond plants', () => {
  const B = GBBAU.build('wasserlauf', {}),
    T = GBBAU.build('teichfrei', {}),
    W = wasser(B);
  assert.ok(
    W.every(p => p.m === 'w_bach' && p.uvm < 0),
    'the brook: w_bach, the picture turned'
  );
  assert.ok(
    wasser(T).every(p => p.m === 'w_wasser' && p.uvm > 0),
    'the pond: still water'
  );
  assert.ok(!B.parts.some(p => p.m === 'w_blatt' || p.m === 'w_halm' || p.m === 'w_kolben'));
  assert.ok(T.parts.some(p => p.m === 'w_blatt') && T.parts.some(p => p.m === 'w_halm'));
  const big = L => Math.max(...steine(L).map(p => p.r));
  assert.ok(big(B) < big(T) * 0.8, 'smaller stones in a brook');
  // stones in the water: inside a disc, away from its rim
  const drin = steine(B).filter(s => W.some(d => Math.hypot(s.c[0] - d.c[0], s.c[1] - d.c[1]) < d.r * 0.6));
  assert.ok(drin.length >= 1);
  assert.ok(B.extra.lauf === 4 && B.extra.liter > 50 && !B.extra.teich);
  // its band of pebbles is narrower than a pond's
  const band = L => L.parts.find(p => p.m === 'w_ufer').r - wasser(L).sort((a, b) => a.c[0] - b.c[0])[0].r;
  assert.ok(band(B) < band(T) - 0.05);
  assert.ok(B.foot.hy * 2 <= 0.95, 'narrow');
});

test('the lists: liner, field stones and gravel for all; water plants only for ponds; the same input gives the same water', () => {
  for (const id of NEU) {
    const B = GBBAU.build(id, {}),
      bez = B.list.map(r => r.bez).join(' | ');
    assert.ok(/Teichfolie/.test(bez) && /Feldsteine/.test(bez) && /Kies 16\/32/.test(bez), id + ': ' + bez);
    assert.equal(/Wasserpflanzen/.test(bez), id !== 'wasserlauf', id);
    assert.ok(GBLISTE.summe(B).alles > 100, id + ' costs something');
    assert.deepEqual(GBBAU.build(id, {}).parts, B.parts);
    assert.ok(B.facts.flaeche && !B.facts.linie, id + ' an area');
  }
  // the pond of before is still three discs
  assert.equal(wasser(GBBAU.build('teich', {})).length, 3);
});

test('the rules: a tip for every water – litres for a pond, pump and steps for a brook; leaves from a tree above', () => {
  const site = {
      boundary: [
        [-30, -30],
        [30, -30],
        [30, 30],
        [-30, 30],
      ],
      buildings: [],
      stream: [
        [-100, 60],
        [100, 60],
      ],
    },
    it = (id, typ, o = {}) => ({ id, typ, x: 0, y: 0, az: 0, B: GBBAU.build(typ, o) }),
    ks = W => W.map(w => w.k).sort();
  for (const id of ['teich-rund', 'teich-lang', 'teichfrei']) {
    const W = GBREGELN.check([it(1, id)], site, { plants: [] });
    assert.deepEqual(ks(W), ['teich'], id);
    assert.ok(/Liter/.test(W[0].text), W[0].text);
    assert.deepEqual(
      ks(GBREGELN.check([it(1, id)], site, { plants: [{ x: 0.5, y: 0, r: 3, tree: true, name: 'Walnuss' }] })),
      ['teich', 'teich-laub'],
      id
    );
  }
  assert.ok(/Tümpel/.test(GBREGELN.check([it(1, 'teich-rund', { w: 2, d: 2 })], site, { plants: [] })[0].text));
  const W = GBREGELN.check([it(1, 'wasserlauf')], site, { plants: [] });
  assert.deepEqual(ks(W), ['bachlauf']);
  assert.ok(
    /Pumpe/.test(W[0].text) && /Becken/.test(W[0].grund || W[0].why || JSON.stringify(W[0])),
    JSON.stringify(W[0]).slice(0, 200)
  );
});
