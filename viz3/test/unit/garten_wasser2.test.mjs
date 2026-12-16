// garten-wasser2: what a brook and a pond still need – the spring stone (its list carries pump, hose and basin, one per brook).
// Pure: the catalogue (gbau/gb_katalog.js), the construction and the brooks as chains (gbau/gb_bau.js quellstein, wasserplan),
// the adviser (gbau/gb_regeln.js), the list and its prices (gbau/gb_liste.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const site = {
  boundary: [
    [-40, -40],
    [40, -40],
    [40, 40],
    [-40, 40],
  ],
  buildings: [],
};
// a thing of the plan; az 90: its local x runs east
const it = (id, typ, x, y, az = 90, o = {}) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) });
const rat = D => GBREGELN.check(D, site, { plants: [] });
const von = (W, id, k) => W.find(w => w.id === id && w.k === k);
// has a row a price? (sums are rounded to 10 €: twenty of it)
const preis = r => GBLISTE.summe({ list: Array(20).fill(r), o: {} }).alles;

test('the catalogue: a spring stone among the areas, after the waters – no water itself, staked out as an area, four sizes', () => {
  const T = GBKAT.typ('quellstein'),
    ids = GBKAT.TYPEN.map(t => t.id);
  assert.ok(T && T.gruppe === 'Flächen und Beete' && T.fl && T.kind === 'klein');
  assert.equal(T.amWasser, 'quelle');
  assert.equal(GBKAT.amWasser('quellstein'), 'quelle');
  assert.equal(GBKAT.wasser('quellstein'), null);
  assert.equal(GBKAT.amWasser('wasserlauf'), null);
  assert.equal(GBKAT.amWasser('gibt-es-nicht'), null);
  assert.equal(T.pflock, null);
  assert.ok(ids.indexOf('quellstein') > ids.indexOf('wasserlauf') && ids.indexOf('quellstein') < ids.indexOf('hecke'));
  assert.equal(T.gr.length, 4);
  for (const g of T.gr)
    assert.ok(g[1] >= T.lim.w[0] && g[1] <= T.lim.w[1] && g[2] >= T.lim.d[0] && g[2] <= T.lim.d[1], g[0]);
  // every size is a class of its own, in the order of the sizes; the default feeds the default brook
  assert.deepEqual(
    T.gr.map(g => GBBAU.build('quellstein', { w: g[1], d: g[2] }).extra.quelle.kl),
    [0, 1, 2, 3]
  );
  assert.deepEqual(
    T.gr.map(g => g[0]),
    GBBAU.QUELLE.map(q => q.name)
  );
  assert.equal(GBBAU.build('quellstein', {}).extra.quelle.kl, 2);
});

test('the spring stone: a boulder on a bed of pebbles, water on its crown and round its foot, all of it level, the same every time', () => {
  let vor = null;
  for (const g of GBKAT.typ('quellstein').gr) {
    const B = GBBAU.build('quellstein', { w: g[1], d: g[2] }),
      q = B.extra.quelle,
      Q = GBBAU.QUELLE[q.kl],
      stein = B.parts.find(p => p.t === 'ball' && p.m === 'w_nass'),
      bett = B.parts.find(p => p.m === 'w_ufer'),
      wasser = B.parts.filter(p => p.m === 'w_bach');
    assert.ok(
      B.parts.every(p => p.m.startsWith('w_')),
      g[0] + ': everything lies level'
    );
    assert.ok(B.facts.flaeche && B.foot.drape && B.foot.bare, g[0]);
    // the boulder: the size of its class, rounded and knobbly, a third of it in the pebbles
    assert.ok(Math.abs(stein.r * 2 - Q.stein) < 1e-9 && stein.knorrig != null && stein.det >= 2, g[0] + ' boulder');
    assert.ok(stein.c[2] - stein.r * stein.sz < bett.c[2] && B.facts.first > stein.c[2] + stein.r * 0.5, g[0] + ' sits in its bed');
    assert.ok(B.facts.first >= 0.25 && B.facts.first <= 0.6, g[0] + ' height ' + B.facts.first);
    // the bed covers the basin and stays inside the place; the dam below it carries it when the spring is raised with its brook
    assert.ok(bett.scheibe && bett.r <= Math.min(g[1], g[2]) / 2 && bett.r * 2 >= Q.becken[0], g[0] + ' bed ' + bett.r);
    assert.ok(B.parts.some(p => p.m === 'w_damm' && p.r < bett.r));
    // water: a lens on the crown (higher than the boulder's middle, smaller than it), a disc round the foot (wider than the boulder)
    const linse = wasser.find(p => p.t === 'ball'),
      fuss = wasser.find(p => p.scheibe);
    assert.ok(linse && linse.c[2] > stein.c[2] + stein.r * 0.5 && linse.r < stein.r * 0.5 && linse.sz < 0.5, g[0] + ' lens');
    assert.ok(Math.abs(linse.c[2] + linse.r * linse.sz - B.facts.first) < 0.03, g[0] + ' the lens lies on the crown');
    assert.ok(fuss && fuss.r > stein.r * 1.1 && fuss.r < bett.r && fuss.c[2] > bett.c[2], g[0] + ' foot');
    // field stones round the bed, pebbles on it, none of them in the boulder's middle
    const rand = B.parts.filter(p => p.t === 'ball' && p.knorrig != null && p !== stein);
    assert.ok(rand.length >= 8 && rand.every(p => Math.abs(Math.hypot(p.c[0], p.c[1]) - bett.r) < 0.08), g[0] + ' rim');
    assert.ok(B.parts.filter(p => p.t === 'ball' && p.det === 0).length >= 15, g[0] + ' pebbles');
    // the boulder stops the walker, nothing else does
    assert.equal(B.cols.length, 1);
    assert.ok(B.cols[0][1] <= stein.r && B.cols[0][5] > 0.2 && !B.walks.length && !B.doors.length);
    assert.deepEqual(GBBAU.build('quellstein', { w: g[1], d: g[2] }).parts, B.parts);
    if (vor) assert.ok(stein.r > vor.r && q.lh > vor.lh && q.becken > vor.becken && q.mm > vor.mm, g[0] + ' grows');
    vor = { r: stein.r, lh: q.lh, becken: q.becken, mm: q.mm };
  }
  // a place that is not square: the class of its smaller side
  assert.equal(GBBAU.build('quellstein', { w: 2, d: 1 }).extra.quelle.kl, 0);
});

test('the list: one stone, one basin, one pump, a hose – each with a price; the pieces of a brook carry none of it', () => {
  let vor = 0;
  for (const g of GBKAT.typ('quellstein').gr) {
    const B = GBBAU.build('quellstein', { w: g[1], d: g[2] }),
      q = B.extra.quelle,
      n = re => B.list.filter(r => re.test(r.bez));
    for (const re of [/^Quellstein \d+ cm, gebohrt/, /^Wasserbecken \d+ l mit Abdeckgitter/, /pumpe \d+ l\/h/, /^Spiralschlauch \d+ mm/]) {
      assert.equal(n(re).length, 1, g[0] + ' ' + re);
      assert.ok(preis(n(re)[0]) > 0, g[0] + ' price of ' + n(re)[0].bez);
    }
    assert.ok(n(/pumpe/)[0].bez.includes(q.lh + ' l/h') && n(/pumpe/)[0].einheit === 'Stück' && n(/pumpe/)[0].m2 === 1);
    assert.ok(n(/^Spiralschlauch/)[0].bez.includes(q.mm + ' mm') && n(/^Spiralschlauch/)[0].einheit === 'm');
    assert.equal(n(/^Spiralschlauch/)[0].m2, q.schlauch);
    assert.ok(n(/^Wasserbecken/)[0].bez.includes(q.becken + ' l'));
    assert.ok(n(/^Kies 16\/32/).length === 1 && n(/^Feldsteine/).length === 1 && n(/^Feldsteine/)[0].m2 >= 8);
    assert.ok(B.list.every(r => r.kat === 'Garten' && preis(r) > 0), g[0] + ': every row has a price');
    const S = GBLISTE.summe(B).alles;
    assert.ok(S > vor && S >= 200 && S <= 1400, g[0] + ' costs ' + S);
    vor = S;
  }
  // alone: the small pump of a spring stone; with a brook: a brook pump
  assert.match(GBBAU.build('quellstein', { w: 1, d: 1 }).list.find(r => /pumpe/.test(r.bez)).bez, /^Quellsteinpumpe 600 l\/h/);
  assert.match(GBBAU.build('quellstein', {}).list.find(r => /pumpe/.test(r.bez)).bez, /^Bachlaufpumpe 6000 l\/h \(65 W\)/);
  for (const id of ['wasserlauf', 'teichfrei', 'teich'])
    assert.ok(!GBBAU.build(id, {}).list.some(r => /pumpe|schlauch|becken/i.test(r.bez)), id);
  // the plan's list: a brook of three pieces with its spring stone – exactly one pump
  const txt = GBLISTE.text(
    [it(1, 'wasserlauf', 2, 0), it(2, 'wasserlauf', 6, 0), it(3, 'wasserlauf', 10, 0), it(4, 'quellstein', -0.3, 0)],
    { datum: '16.12.2026' }
  );
  assert.equal((txt.match(/pumpe/gi) || []).length, 1, txt);
  assert.match(txt, /Bachlaufpumpe 6000 l\/h \(65 W\) – 1 Stück/);
  assert.match(txt, /Spiralschlauch 32 mm – 10,0 m/);
});

test('brooks as chains: pieces whose ends meet, the width of the water, the spring stone at an end', () => {
  const lauf = [it(1, 'wasserlauf', 2, 0), it(2, 'wasserlauf', 6, 0), it(3, 'wasserlauf', 9.4, 1.4, 45, { w: 4, d: 1.3 })];
  // (piece 3 begins at 8, 0: its middle lies 2 m further to the north-east)
  lauf[2].x = 8 + 2 * Math.sin(Math.PI / 4);
  lauf[2].y = 2 * Math.cos(Math.PI / 4);
  const einzel = it(7, 'wasserlauf', 30, 30, 0, { w: 2 }),
    P = GBBAU.wasserplan([...lauf, einzel, it(4, 'quellstein', -0.4, 0.1, 0), it(5, 'quellstein', 20, -20), it(6, 'teich', -20, 20)]);
  assert.equal(P.ketten.length, 2);
  const k = P.ketten[P.lauf.get(1)];
  assert.deepEqual(k.ids, [1, 2, 3]);
  assert.equal(P.lauf.get(2), P.lauf.get(1));
  assert.equal(P.lauf.get(3), P.lauf.get(1));
  assert.notEqual(P.lauf.get(7), P.lauf.get(1));
  assert.ok(Math.abs(k.laenge - 12) < 1e-9);
  // the widest piece counts for the pump: the wide brook's water (0.84 m), not the brook's (0.48 m)
  assert.equal(lauf[0].B.extra.breit, 0.48);
  assert.equal(k.breit, 0.84);
  assert.ok(Math.abs(k.flaeche - (8 * 0.48 + 4 * 0.84)) < 1e-9);
  assert.deepEqual(k.quellen, [4]);
  assert.equal(k.unten, false);
  assert.equal(P.quelle.get(4), P.lauf.get(1));
  assert.equal(P.quelle.get(5), -1);
  assert.equal(P.lauf.get(6), undefined);
  assert.deepEqual(P.ketten[P.lauf.get(7)].quellen, []);
  // too far from an end: not this brook's; in the middle of a piece: not at an end either
  const weit = GBBAU.wasserplan([lauf[0], it(4, 'quellstein', -1.5, 0)]);
  assert.equal(weit.quelle.get(4), -1);
  assert.equal(GBBAU.wasserplan([lauf[0], it(4, 'quellstein', 2, 0.2)]).quelle.get(4), -1);
  // at the far end, where the water runs to; a second spring at the same brook
  const P2 = GBBAU.wasserplan([lauf[0], lauf[1], it(4, 'quellstein', 8.3, 0), it(5, 'quellstein', -0.3, 0)]);
  assert.deepEqual(P2.ketten[0].quellen, [4, 5]);
  assert.equal(P2.ketten[0].unten, true);
  // a piece that ends in another's bed belongs to its brook (a side arm)
  const arm = it(8, 'wasserlauf', 2, 1.2, 180, { w: 2.2 });
  assert.equal(GBBAU.wasserplan([lauf[0], lauf[1], arm]).ketten.length, 1);
  assert.equal(GBBAU.wasserplan([]).ketten.length, 0);
});

test('the adviser: a brook without a spring stone says that one is missing; with one, pump, hose and basin are in its list', () => {
  const lauf = [it(1, 'wasserlauf', 2, 0), it(2, 'wasserlauf', 6, 0)];
  let W = rat(lauf);
  for (const id of [1, 2]) {
    const w = von(W, id, 'bachlauf');
    assert.ok(w && w.lvl === 'tipp' && /ein Quellstein fehlt noch/.test(w.text), w && w.text);
    assert.ok(/kommen mit einem Quellstein in die Materialliste/.test(w.grund) && !/nicht in der Materialliste/.test(w.grund));
  }
  W = rat([...lauf, it(3, 'quellstein', -0.3, 0)]);
  for (const id of [1, 2]) {
    const w = von(W, id, 'bachlauf');
    assert.ok(w && w.lvl === 'tipp' && !/fehlt/.test(w.text) && /Pumpe/.test(w.text), w && w.text);
    assert.ok(/stehen beim Quellstein dieses Laufs in der Materialliste/.test(w.grund) && /Becken/.test(w.grund));
  }
  // another brook's spring stone does not count
  W = rat([...lauf, it(3, 'quellstein', 20, 20)]);
  assert.ok(/fehlt noch/.test(von(W, 1, 'bachlauf').text));
});

test('the adviser: the spring stone – alone, sized for its brook, too small, too big, a second one, at the wrong end', () => {
  const lauf = [it(1, 'wasserlauf', 2, 0), it(2, 'wasserlauf', 6, 0)];
  // alone in its smallest size: a tip; alone in a brook's size: a hint to take the small one
  let w = von(rat([it(3, 'quellstein', 0, 0, 0, { w: 1, d: 1 })]), 3, 'quellstein');
  assert.ok(w.lvl === 'tipp' && /600 Liter in der Stunde, 8 W/.test(w.text) && /Becken fasst 90 Liter/.test(w.grund), w.text);
  w = von(rat([it(3, 'quellstein', 0, 0)]), 3, 'quellstein');
  assert.ok(w.lvl === 'hint' && /ohne Bachlauf/.test(w.text) && /„allein“/.test(w.text), w.text);
  // the default spring at the default brook: 0.48 m of water asks for 4800 to 7200 l/h – 6000 fits
  w = von(rat([...lauf, it(3, 'quellstein', -0.3, 0)]), 3, 'quellstein');
  assert.ok(w.lvl === 'gut' && /8 m lang/.test(w.text) && /passt – 6000 Liter in der Stunde, nötig sind 4800 bis 7200/.test(w.text), w.text);
  assert.ok(/Schlauch: 32 mm/.test(w.grund) && /hier rund 10 m\./.test(w.grund) && /rund 120 Liter/.test(w.grund) && /das Becken fasst 240 Liter\./.test(w.grund), w.grund);
  assert.ok(/65 W/.test(w.grund) && /rund 156 kWh/.test(w.grund));
  // the small spring at the same brook: too little, the adviser names the size to take
  w = von(rat([...lauf, it(3, 'quellstein', -0.3, 0, 0, { w: 1.2, d: 1.2 })]), 3, 'quellstein');
  assert.ok(w.lvl === 'hint' && /braucht 4800 bis 7200 Liter in der Stunde – die Pumpe in der Liste schafft 3500/.test(w.text), w.text);
  assert.ok(/Größe „für einen Bach“ wählen/.test(w.text));
  // the big spring at a trickle: more than needed
  const rinnsal = [it(1, 'wasserlauf', 2, 0, 90, { d: 0.7 })];
  w = von(rat([...rinnsal, it(3, 'quellstein', -0.3, 0, 0, { w: 1.7, d: 1.7 })]), 3, 'quellstein');
  assert.ok(w.lvl === 'tipp' && /größer als nötig – 3000 bis 4500 genügen, Größe „für ein Rinnsal“/.test(w.text), w.text);
  // a long brook: the hose of the list is too short, the basin too small for what runs on
  const lang = [0, 1, 2, 3, 4].map(i => it(10 + i, 'wasserlauf', 2 + 4 * i, 0));
  w = von(rat([...lang, it(3, 'quellstein', -0.3, 0)]), 3, 'quellstein');
  assert.ok(/hier rund 22 m – in der Liste stehen 10 m/.test(w.grund) && /zu knapp/.test(w.grund), w.grund);
  // a second spring at the same brook; the spring where the water runs to
  let W = rat([...lauf, it(3, 'quellstein', -0.3, 0), it(4, 'quellstein', -0.2, 0.4)]);
  assert.ok(von(W, 3, 'quellstein') && von(W, 4, 'quelle-doppelt') && !von(W, 4, 'quellstein'));
  W = rat([...lauf, it(3, 'quellstein', 8.3, 0)]);
  assert.ok(von(W, 3, 'quellstein') && von(W, 3, 'quelle-unten').lvl === 'hint');
  assert.ok(!von(rat([...lauf, it(3, 'quellstein', -0.3, 0)]), 3, 'quelle-unten'));
  // no building law for it: nothing but its own notes
  assert.deepEqual(rat([it(3, 'quellstein', 0, 0, 0, { w: 1, d: 1 })]).map(q => q.k), ['quellstein']);
});

// ---------------------------------------------------------------------------------------------------------------------------------
// weir step, footbridge, stepping stones; the levels of the plan's waters
const teil = (B, re) => B.parts.filter(p => re.test(p.m));

test('the catalogue: weir step, footbridge and stepping stones – staked out as lines, after the spring stone', () => {
  const ids = GBKAT.TYPEN.map(t => t.id);
  for (const [id, art] of [
    ['staustufe', 'stufe'],
    ['holzsteg', 'steg'],
    ['trittsteine', 'tritt'],
  ]) {
    const T = GBKAT.typ(id);
    assert.ok(T && T.gruppe === 'Flächen und Beete' && T.fl && T.kind === 'klein', id);
    assert.equal(T.amWasser, art);
    assert.equal(GBKAT.amWasser(id), art);
    assert.equal(GBKAT.wasser(id), null);
    assert.equal(T.pflock, 'linie', id);
    assert.ok(ids.indexOf(id) > ids.indexOf('quellstein') && ids.indexOf(id) < ids.indexOf('mulchweg'), id);
    for (const g of T.gr) {
      assert.ok(g[1] >= T.lim.w[0] && g[1] <= T.lim.w[1] && g[2] >= T.lim.d[0] && g[2] <= T.lim.d[1], id + ' ' + g[0]);
      if (g[3] != null) assert.ok(g[3] >= T.lim.h[0] && g[3] <= T.lim.h[1], id + ' ' + g[0]);
    }
    const B = GBBAU.build(id, {});
    assert.ok(B.facts.flaeche && !B.facts.linie && B.foot.drape, id);
    assert.ok(
      B.parts.every(p => p.m.startsWith('w_')),
      id + ': everything lies level'
    );
    assert.deepEqual(GBBAU.build(id, {}).parts, B.parts);
    assert.ok(GBLISTE.summe(B).alles > 0 && B.list.every(r => preis(r) > 0), id + ': every row has a price');
  }
  // the step's fall: a hand's width, 5 to 15 cm; the bridge's handrail is its height
  assert.deepEqual(GBKAT.typ('staustufe').lim.h, [0.05, 0.15]);
  assert.equal(GBBAU.build('staustufe', {}).extra.stufe.fall, 0.1);
  assert.equal(GBBAU.build('staustufe', { h: 0.4 }).extra.stufe.fall, 0.15);
  assert.equal(GBBAU.build('staustufe', { h: 0.01 }).extra.stufe.fall, 0.05);
  // the widths of the step are the widths of the brook
  assert.deepEqual(
    GBKAT.typ('staustufe').gr.map(g => g[1]),
    GBKAT.typ('wasserlauf').gr.map(g => g[2])
  );
});

test('the weir step: stones set on edge from wing to wing, the same on both sides of its line – a strip of water between two sheets becomes the fall', () => {
  for (const o of [{}, { w: 0.7, d: 0.6, h: 0.05 }, { w: 1.3, d: 1.2, h: 0.15 }, { w: 2, d: 1.4 }]) {
    const B = GBBAU.build('staustufe', o),
      f = B.extra.stufe.fall,
      wb = B.extra.stufe.breit,
      W = teil(B, /^w_bach$/),
      wehr = teil(B, /^w_wehr/),
      tag = JSON.stringify(o);
    // water: a sheet above, a sheet below, a narrow strip on the line – all three as wide as the water, at one height before the cut
    assert.equal(W.length, 3, tag);
    assert.ok(W.every(p => p.t === 'plane' && Math.abs(p.a[0] + wb / 2) < 1e-9 && Math.abs(p.a[1] - wb / 2) < 1e-9 && p.z === W[0].z), tag);
    const y = W.map(p => [p.a[2], p.a[3]]).sort((a, b) => a[0] - b[0]);
    assert.ok(y[0][1] === y[1][0] && y[1][1] === y[2][0] && y[1][0] === -y[1][1] && y[1][1] < 0.02, tag + ' strip ' + y);
    assert.ok(Math.abs(y[0][0] + y[2][1]) < 1e-9 && y[2][1] <= B.o.d / 2 && y[2][1] >= 0.25, tag + ' sheets ' + y);
    // the row: on the line, across the water's width; two wings beyond it, higher
    const reihe = wehr.filter(p => Math.abs(p.c[0]) < wb / 2),
      fluegel = wehr.filter(p => Math.abs(p.c[0]) > wb / 2);
    assert.ok(reihe.length >= 2 && reihe.length === Math.max(2, Math.round(wb / 0.21)), tag + ' row ' + reihe.length);
    assert.equal(fluegel.length, 2);
    assert.ok(fluegel[0].c[0] === -fluegel[1].c[0] && fluegel.every(p => p.r > Math.max(...reihe.map(q => q.r))), tag + ' wings');
    for (const p of reihe) {
      const top = p.c[2] + p.r * p.sz * 0.92,
        fuss = p.c[2] - p.r * p.sz * 0.92;
      assert.ok(Math.abs(p.c[1]) < 0.02 && p.knorrig != null && p.s[0] > p.s[1] * 1.3, tag + ' on the line, set on edge across the water');
      // its crown at the upper water (a finger under or above), its foot under the lower water
      assert.ok(Math.abs(top - 0.05) < 0.04, tag + ' crown ' + top);
      assert.ok(fuss < 0.05 - f - 0.06, tag + ' foot ' + fuss + ' fall ' + f);
    }
    assert.ok(
      reihe.some(p => p.c[2] + p.r * p.sz * 0.92 < 0.05),
      tag + ': the water runs over one of them'
    );
    // no gap in the row: neighbours overlap
    const xs = reihe.map(p => [p.c[0], p.r * p.s[0]]).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i][0] - xs[i - 1][0] < xs[i][1] + xs[i - 1][1], tag + ' closed');
    // foam and small stones on both sides alike (the upper side's foam is drowned by gb_3d.js)
    const gischt = teil(B, /^w_gischt$/),
      klein = teil(B, /^w_stein/);
    assert.ok(gischt.length >= 6 && gischt.filter(p => p.c[1] > 0).length === gischt.filter(p => p.c[1] < 0).length, tag + ' foam');
    assert.ok(gischt.every(p => p.scheibe && Math.abs(p.c[1]) - p.r > 0.012 && p.c[2] > W[0].z), tag + ' foam beside the line, on the water');
    assert.ok(klein.length === 6 && klein.every(p => Math.abs(p.c[1]) - p.r > 0.05), tag + ' stones');
    assert.ok(!B.cols.length && !B.walks.length && B.facts.first <= 0.3);
    assert.ok(B.list.some(r => /^Feldsteine für die Staustufe/.test(r.bez) && r.m2 === wehr.length) && B.list.some(r => /^Trasszementmörtel/.test(r.bez)), tag);
  }
  // a higher fall: taller stones
  const hoch = B => Math.max(...teil(B, /^w_wehr/).filter(p => Math.abs(p.c[0]) < 0.2).map(p => p.r * p.sz));
  assert.ok(hoch(GBBAU.build('staustufe', { h: 0.15 })) > hoch(GBBAU.build('staustufe', { h: 0.05 })) * 1.3);
});

test('the footbridge: beams by the span, planks across, walkable; a handrail on both sides when asked for; the timber list', () => {
  for (const [o, q, nb] of [
    [{}, [8, 14], 2],
    [{ w: 2.5 }, [8, 14], 2],
    [{ w: 3 }, [8, 18], 2],
    [{ w: 4, d: 1.3, h: 0.9 }, [10, 20], 3],
    [{ w: 1.2, d: 0.6, h: 1 }, [8, 14], 2],
  ]) {
    const B = GBBAU.build('holzsteg', o),
      s = B.extra.steg,
      L = B.o.w,
      balken = teil(B, /^w_balken$/).filter(p => p.a[1] - p.a[0] > L - 0.01),
      bohlen = teil(B, /^w_holz$/).filter(p => Math.abs(p.a[3] - p.a[2] - B.o.d) < 1e-9),
      tag = JSON.stringify(o);
    assert.deepEqual(s.q, q, tag);
    assert.equal(balken.length, nb, tag);
    for (const p of balken)
      assert.ok(Math.abs(p.a[3] - p.a[2] - q[0] / 100) < 1e-9 && Math.abs(p.a[5] - p.a[4] - q[1] / 100) < 1e-9 && p.a[4] > 0.05, tag + ' beam');
    // the planks: 4 cm thick, about 14 cm wide with a gap, from end to end, lying on the beams
    assert.ok(bohlen.length >= 8 && Math.abs(bohlen.length * 0.148 - L) < 0.16, tag + ' planks ' + bohlen.length);
    assert.ok(
      bohlen.every(p => Math.abs(p.a[5] - p.a[4] - 0.04) < 1e-9 && Math.abs(p.a[4] - balken[0].a[5]) < 1e-9 && p.a[1] - p.a[0] > 0.12 && p.a[1] - p.a[0] < 0.16),
      tag
    );
    const xs = bohlen.map(p => p.a).sort((a, b) => a[0] - b[0]);
    assert.ok(Math.abs(xs[0][0] + L / 2) < 0.01 && Math.abs(xs[xs.length - 1][1] - L / 2) < 0.01, tag + ' from end to end');
    for (let i = 1; i < xs.length; i++) assert.ok(xs[i][0] - xs[i - 1][1] > 0.005 && xs[i][0] - xs[i - 1][1] < 0.012, tag + ' gap');
    // the deck carries the walker at the planks' top, a step up from the bank
    assert.equal(B.walks.length, 3);
    assert.deepEqual(B.walks[0], [-L / 2, L / 2, -B.o.d / 2, B.o.d / 2, bohlen[0].a[5]]);
    // a stone step before each end, half as high as the deck: no step on the way is higher than the walker's 42 cm, also when
    // the bridge is lifted by up to 25 cm with the water below
    for (const w of B.walks.slice(1)) {
      assert.ok(Math.abs(w[4] - bohlen[0].a[5] / 2) < 1e-9 && Math.abs(w[0]) >= L / 2 && Math.abs(w[1]) >= L / 2 && w[1] - w[0] >= 0.39, tag + ' step ' + w);
      assert.ok(0.25 + w[4] <= 0.42 && bohlen[0].a[5] - w[4] <= 0.42, tag);
    }
    assert.equal(teil(B, /^w_stein1$/).length, 2);
    assert.ok(Math.abs(s.deck - bohlen[0].a[5]) < 0.006 && s.deck >= 0.2 && s.deck <= 0.36, tag + ' deck ' + s.deck);
    // bearings: a pad of gravel and a slab at each bank, under the beams' ends
    assert.equal(teil(B, /^w_ufer$/).length, 2);
    assert.equal(teil(B, /^w_stein3$/).length, 2);
    const gel = B.o.h >= 0.5;
    assert.equal(s.hl, gel ? B.o.h : 0, tag);
    assert.equal(B.cols.length, gel ? 2 : 0, tag);
    const bez = B.list.map(r => r.bez).join(' | ');
    assert.equal(/Handlauf/.test(bez), gel, tag);
    if (gel) {
      const lauf = teil(B, /^w_holz$/).filter(p => p.a[1] - p.a[0] > L - 0.01 && Math.abs(p.a[5] - (s.deck + s.hl)) < 0.006);
      assert.equal(lauf.length, 2, tag + ' a handrail on both sides');
      const pf = teil(B, /^w_balken$/).filter(p => p.a[5] - p.a[4] > 0.5),
        px = [...new Set(pf.map(p => (p.a[0] + p.a[1]) / 2))].sort((a, b) => a - b);
      assert.ok(pf.length === 2 * px.length && px.length >= 2, tag + ' posts');
      for (let i = 1; i < px.length; i++) assert.ok(px[i] - px[i - 1] <= 1.3 + 1e-9, tag + ' posts no more than 1.3 m apart');
      assert.ok(B.cols.every(c => c[1] - c[0] === L && c[5] > 1 && c[3] - c[2] < 0.12), tag);
      assert.ok(Math.abs(B.facts.first - (s.deck + s.hl)) < 0.011 && B.facts.first <= 1.4);
    } else assert.ok(Math.abs(B.facts.first - s.deck) < 0.011);
    // the list: beams with their cross-section and the span, planks as wide as the bridge
    const tb = B.list.find(r => r.bez === 'Steg: Tragbalken'),
      bo = B.list.find(r => /^Steg: Bohlen/.test(r.bez));
    assert.ok(tb && tb.kat === 'Garten' && tb.q[0] === q[0] && tb.q[1] === q[1] && tb.len === L && tb.n === nb, tag);
    assert.ok(bo && bo.q[0] === 14 && bo.q[1] === 4 && Math.abs(bo.len - B.o.d) < 0.03 && bo.n === bohlen.length, tag);
    assert.ok(/Gehwegplatten/.test(bez) && /Terrassenschrauben/.test(bez) && /^Kies|\| Kies/.test(bez), bez);
    const S = GBLISTE.summe(B);
    assert.ok(S.m3 > 0.05 && S.alles > S.eigen && S.alles >= 60, tag + ' ' + JSON.stringify(S));
  }
});

test('stepping stones: slabs a pace apart, a hand above the lawn, each carries the walker', () => {
  for (const o of [{}, { w: 1.9 }, { w: 5 }, { w: 8 }, { w: 1.2 }]) {
    const B = GBBAU.build('trittsteine', o),
      t = B.extra.tritt,
      platten = B.parts.filter(p => p.t === 'pipe' && p.cap),
      sockel = B.parts.filter(p => p.t === 'pipe' && !p.cap),
      tag = JSON.stringify(o);
    assert.ok(platten.length === t.n && sockel.length === t.n && t.n === Math.max(2, Math.round(B.o.w / 0.63)), tag);
    if (B.o.w >= 1.9) assert.ok(t.schritt >= 59 && t.schritt <= 66, tag + ' pace ' + t.schritt);
    const xs = platten.map(p => p.c[0]).sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) assert.ok(Math.abs((xs[i] - xs[i - 1]) * 100 - t.schritt) < 1, tag);
    for (const p of platten) {
      assert.ok(p.r * 2 >= 0.4 && p.r * 2 <= 0.5 && p.seg >= 6 && p.seg <= 8, tag + ' slab ' + p.r);
      assert.ok(Math.abs(p.c[2] + p.len / 2 - 0.045) < 1e-9 && Math.abs(p.len - 0.06) < 1e-9 && Math.abs(p.c[1]) <= 0.05, tag);
    }
    // the plinth under each slab: narrower, down into the ground (or the water)
    sockel.forEach((p, i) => assert.ok(p.r < platten[i].r * 0.8 && p.c[2] - p.len / 2 < -0.2 && Math.abs(p.c[2] + p.len / 2 - (0.045 - 0.06)) < 1e-9, tag));
    assert.equal(B.walks.length, t.n);
    B.walks.forEach((w, i) => assert.ok(w[4] === 0.045 && w[1] - w[0] >= 0.27 && Math.abs((w[0] + w[1]) / 2 - platten[i].c[0]) < 1e-9, tag));
    assert.ok(!B.cols.length && B.facts.first <= 0.2);
    assert.ok(B.list.some(r => /^Trittplatten/.test(r.bez) && r.m2 === t.n && r.einheit === 'Stück') && B.list.some(r => /^Splittbett/.test(r.bez)), tag);
  }
});

test('the levels: a brook that ends in a pond never lies below it; above a weir step the water stands higher by its fall', () => {
  const lauf = () => [it(1, 'wasserlauf', 2, 0), it(2, 'wasserlauf', 6, 0), it(3, 'wasserlauf', 10, 0)],
    e = (P, id) => Math.round(P.eben.get(id) * 1000) / 1000;
  // level ground, nothing else: every piece at its own level, nothing cut (as V21f)
  let P = GBBAU.wasserplan(lauf());
  assert.deepEqual([1, 2, 3].map(i => e(P, i)), [0, 0, 0]);
  assert.equal(P.schnitt.size, 0);
  assert.equal(P.muendet.size, 0);
  // falling ground: each piece keeps its own level as long as it lies above the next
  P = GBBAU.wasserplan(lauf(), q => ({ 1: 0, 2: -0.4, 3: -0.9 })[q.id]);
  assert.deepEqual([1, 2, 3].map(i => e(P, i)), [0, -0.4, -0.9]);
  // rising ground: no piece lies lower than the one it runs into – water does not run uphill
  P = GBBAU.wasserplan(lauf(), q => ({ 1: -0.9, 2: -0.4, 3: 0 })[q.id]);
  assert.deepEqual([1, 2, 3].map(i => e(P, i)), [0, 0, 0]);
  // ---- a pond where the brook ends (x = 12): at the pond's level or above, never below
  const teich = it(7, 'teich-rund', 13.3, 0, 0);
  P = GBBAU.wasserplan([...lauf(), teich]);
  assert.deepEqual([...P.muendet], [[3, 7]]);
  assert.equal(P.ketten[0].teich, 7);
  assert.deepEqual([1, 2, 3, 7].map(i => e(P, i)), [0, 0, 0, 0]);
  P = GBBAU.wasserplan([...lauf(), teich], q => (q.id === 7 ? 0.35 : 0));
  assert.deepEqual([1, 2, 3, 7].map(i => e(P, i)), [0.35, 0.35, 0.35, 0.35], 'the pond lies higher: the whole brook is lifted to it');
  P = GBBAU.wasserplan([...lauf(), teich], q => (q.id === 7 ? -0.5 : 0));
  assert.deepEqual([1, 2, 3, 7].map(i => e(P, i)), [0, 0, 0, -0.5], 'the pond lies lower: the brook falls into it');
  P = GBBAU.wasserplan([...lauf(), teich], q => ({ 1: 0.6, 2: 0.2, 3: 0, 7: 0.35 })[q.id]);
  assert.deepEqual([1, 2, 3, 7].map(i => e(P, i)), [0.6, 0.35, 0.35, 0.35]);
  // a pond the brook only begins in, or one far away, changes nothing
  P = GBBAU.wasserplan([...lauf(), it(7, 'teich-rund', -1.3, 0, 0), it(8, 'teich', 0, 20, 0)], q => (q.id >= 7 ? 0.5 : 0));
  assert.equal(P.muendet.size, 0);
  assert.deepEqual([1, 2, 3].map(i => e(P, i)), [0, 0, 0]);
  // a pond staked out in pieces is one water, at the highest level of its pieces; a pond of its own keeps its own (V21f)
  const frei = [it(21, 'teichfrei', 2, 10), it(22, 'teichfrei', 6, 10), it(23, 'teichfrei', 30, 10), it(24, 'teich', 2, 11.5, 0)];
  P = GBBAU.wasserplan(frei, q => ({ 21: -0.2, 22: 0.3, 23: -0.7, 24: -0.1 })[q.id]);
  assert.deepEqual([21, 22, 23, 24].map(i => e(P, i)), [0.3, 0.3, -0.7, -0.1]);
  // … and a brook that ends in the lower piece of it lies at that pond's one level
  P = GBBAU.wasserplan([...frei, it(30, 'wasserlauf', 2, 7.6, 0)], q => ({ 21: -0.2, 22: 0.3 })[q.id] ?? 0);
  assert.ok(P.muendet.get(30) === 21 && e(P, 30) === 0.3);

  // ---- a weir step at the joint of 1 and 2 (x = 4), staked across (az 0: its local x runs north)
  const s1 = it(5, 'staustufe', 4, 0, 0);
  P = GBBAU.wasserplan([...lauf(), s1]);
  assert.ok([1, 2].includes(P.stufe.get(5)));
  const eig = P.stufe.get(5);
  // above the line (x < 4) the water stands 10 cm higher, below it does not – whichever piece carries the step
  for (const [x, z] of [
    [0.5, 0.1],
    [3.9, 0.1],
    [4.1, 0],
    [7, 0],
    [11, 0],
  ])
    assert.ok(Math.abs(P.hoeheBei([x, 0]) - z) < 1e-9, 'level at x ' + x + ': ' + P.hoeheBei([x, 0]));
  assert.equal(P.hoeheBei([5, 3]), null);
  assert.equal(e(P, 3), 0);
  assert.equal(e(P, 5), 0.1, 'the step itself lies at the upper level');
  // the cuts: every vertex of piece 1 above the line ends 10 cm up, every vertex of piece 2 below it stays – also their half discs
  // that reach across the joint
  const hoch = (id, x, y = 0) =>
    e(P, id) +
    (P.schnitt.get(id) || []).reduce((d, s) => {
      const dx = x - s.c[0],
        dy = y - s.c[1];
      return s.R && Math.hypot(dx, dy) > s.R ? d : dx * s.n[0] + dy * s.n[1] > 0 ? d + s.d : d;
    }, 0);
  for (const [id, x, z] of [
    [1, 0.5, 0.1],
    [1, 3.95, 0.1],
    [1, 4.2, 0],
    [2, 3.8, 0.1],
    [2, 4.05, 0],
    [2, 7.9, 0],
    [3, 9, 0],
    [5, 3.9, 0.1],
    [5, 4.1, 0],
  ])
    assert.ok(Math.abs(hoch(id, x) - z) < 1e-9, `piece ${id} at x ${x}: ${hoch(id, x)} (its level ${e(P, id)}, step on ${eig})`);
  // the step's own water takes the picture of the piece it lies on
  assert.ok(P.schnitt.get(5).length === 1 && P.schnitt.get(5)[0].uv.az === 90 && P.schnitt.get(5)[0].d === -0.1);
  assert.equal(P.schnitt.has(3), false);
  // ---- a second step in the middle of piece 3 (15 cm), the spring at the start, a pond at the end
  const s2 = it(6, 'staustufe', 10.2, 0, 0, { h: 0.15 }),
    alle = [...lauf(), s1, s2, it(4, 'quellstein', -0.3, 0, 0), teich];
  P = GBBAU.wasserplan(alle);
  assert.equal(P.stufe.get(6), 3);
  for (const [x, z] of [
    [0.5, 0.25],
    [3.9, 0.25],
    [4.1, 0.15],
    [10.1, 0.15],
    [10.3, 0],
    [11.9, 0],
    [13.3, 0],
  ])
    assert.ok(Math.abs(P.hoeheBei([x, 0]) - z) < 1e-9, 'level at x ' + x + ': ' + P.hoeheBei([x, 0]));
  assert.equal(e(P, 4), 0.25, 'the spring stands at the level of the brook’s upper end');
  assert.equal(e(P, 6), 0.15);
  assert.equal(e(P, 5), 0.25);
  assert.deepEqual([P.ketten[0].stufen, P.ketten[0].fall, P.ketten[0].teich], [2, 0.25, 7]);
  // only piece 3 is cut by the step in its middle (no neighbour's half disc reaches it)
  assert.ok(P.schnitt.get(3).length === 1 && !P.schnitt.get(3)[0].R && P.schnitt.get(3)[0].d === 0.15);
  // the pond higher: everything is lifted with it
  P = GBBAU.wasserplan(alle, q => (q.id === 7 ? 0.4 : 0));
  assert.deepEqual([4, 5, 6, 7].map(i => e(P, i)), [0.65, 0.65, 0.55, 0.4]);
  // a step beside the brook, or on no brook at all: on no piece – no water is dammed; it shows its own fall towards its front
  // (its upper sheet a hand over the ground, what lies before its line falls back)
  P = GBBAU.wasserplan([...lauf(), it(5, 'staustufe', 4, 1.6, 0), it(6, 'staustufe', 30, 30, 90, { h: 0.15 })]);
  assert.deepEqual([P.stufe.get(5), P.stufe.get(6), e(P, 5), e(P, 6), P.schnitt.size], [null, null, 0.1, 0.15, 2]);
  assert.deepEqual([1, 2, 3].map(i => e(P, i)), [0, 0, 0]);
  const vorn = P.schnitt.get(6)[0];
  // (az 90: its local x runs east, its front looks north)
  assert.ok(vorn.d === -0.15 && Math.abs(vorn.n[0]) < 1e-9 && Math.abs(vorn.n[1] - 1) < 1e-9 && !vorn.uv && !vorn.R, JSON.stringify(vorn));
});

test('the levels: a footbridge is lifted with the water below it, stepping stones stand higher in water than in the lawn', () => {
  const lauf = [it(1, 'wasserlauf', 2, 0), it(2, 'wasserlauf', 6, 0)],
    s1 = it(5, 'staustufe', 4, 0, 0, { h: 0.15 }),
    teich = it(7, 'teich-rund', 20, 0, 0),
    e = (P, id) => Math.round(P.eben.get(id) * 1000) / 1000;
  // across piece 1 (above the step), across piece 2, on the lawn
  let P = GBBAU.wasserplan([...lauf, s1, it(8, 'holzsteg', 2, 0, 0), it(9, 'holzsteg', 6, 0, 0), it(10, 'holzsteg', 2, 9, 0)]);
  assert.deepEqual([8, 9, 10].map(i => e(P, i)), [0.15, 0, 0]);
  assert.deepEqual(P.ueber.get(8), { wasser: true, enden: [false, false] });
  assert.deepEqual(P.ueber.get(10), { wasser: false, enden: [false, false] });
  // too short: an end stands in the water
  P = GBBAU.wasserplan([...lauf, it(8, 'holzsteg', 2, 0.5, 0, { w: 1.2 })]);
  assert.deepEqual(P.ueber.get(8).enden, [true, false]);
  // stones through the pond: 6 cm higher than the pond's level (their tops over its water); on the lawn at its level
  P = GBBAU.wasserplan([teich, it(11, 'trittsteine', 20, 0, 0, { w: 5 }), it(12, 'trittsteine', 20, 9, 0)], q => (q.id === 7 ? 0.2 : 0));
  assert.deepEqual([11, 12].map(i => e(P, i)), [0.26, 0]);
  assert.ok(P.ueber.get(11).wasser && !P.ueber.get(12).wasser);
  // (the water's surface lies 5 cm above its level: the slabs' tops stand 5 to 6 cm over it)
  const top = e(P, 11) + GBBAU.build('trittsteine', {}).walks[0][4],
    wasser = e(P, 7) + GBBAU.build('teich-rund', {}).parts.find(p => p.m === 'w_wasser').c[2];
  assert.ok(top - wasser > 0.04 && top - wasser < 0.07, 'over the water by ' + (top - wasser));
});

test('the adviser: weir step, footbridge, stepping stones, the brook that ends in a pond', () => {
  const lauf = [it(1, 'wasserlauf', 2, 0), it(2, 'wasserlauf', 6, 0), it(3, 'wasserlauf', 10, 0)],
    teich = it(7, 'teich-rund', 13.3, 0, 0);
  let W = rat([...lauf, it(5, 'staustufe', 4, 0, 0), it(6, 'staustufe', 10.2, 0, 0, { h: 0.15 })]);
  assert.ok(von(W, 5, 'staustufe').lvl === 'tipp' && /^Staustufe: 10 cm Fall/.test(von(W, 5, 'staustufe').text));
  assert.match(von(W, 6, 'staustufe').text, /15 cm Fall .* Der Lauf hat 2 Stufen mit zusammen 25 cm Fall\./);
  assert.match(von(W, 5, 'staustufe').grund, /je 10 cm Kante 1000 bis 1500 Liter in der Stunde/);
  assert.ok(!von(W, 5, 'stufe-laengs'));
  // one step alone: no sum; lying along the brook: a hint; on no brook: a hint instead of the tip
  W = rat([...lauf, it(5, 'staustufe', 6, 0, 90)]);
  assert.ok(!/Der Lauf hat/.test(von(W, 5, 'staustufe').text) && von(W, 5, 'stufe-laengs').lvl === 'hint');
  W = rat([...lauf, it(5, 'staustufe', 6, 5, 0)]);
  assert.ok(von(W, 5, 'staustufe').lvl === 'hint' && /auf keinem Bachlauf/.test(von(W, 5, 'staustufe').text));
  // the spring's note counts the steps' falls for the pump; a pond at the end takes what runs on
  W = rat([...lauf, it(5, 'staustufe', 4, 0, 0), it(4, 'quellstein', -0.3, 0, 0), teich]);
  const q = von(W, 4, 'quellstein');
  assert.ok(/der Teich, in den der Lauf mündet, nimmt das auf/.test(q.grund) && !/das Becken fasst/.test(q.grund), q.grund);
  assert.match(q.grund, /Förderhöhe: die Staustufe des Laufs hebt die Quelle um 10 cm\./);
  const m = von(W, 3, 'bach-muendung');
  assert.ok(m && m.lvl === 'gut' && /mündet hier in den Teich/.test(m.text) && /nie darunter/.test(m.grund));
  assert.ok(!von(W, 1, 'bach-muendung') && !von(W, 2, 'bach-muendung'));
  assert.ok(!von(rat(lauf), 3, 'bach-muendung'));
  // the footbridge: its beams by the span; over no water, or too short: hints
  W = rat([...lauf, it(8, 'holzsteg', 6, 0, 0), it(9, 'holzsteg', 6, 9, 0, { w: 3, h: 0.9 }), it(10, 'holzsteg', 2, 0.5, 0, { w: 1.2 })]);
  assert.match(von(W, 8, 'holzsteg').text, /^Holzsteg 2 m: Tragbalken 8\/14 cm, quer darauf Bohlen mit Fuge – ohne Geländer, das Deck liegt 25 cm über dem Ufer\./);
  assert.match(von(W, 9, 'holzsteg').text, /Tragbalken 8\/18 cm.*Handlauf in 90 cm Höhe/);
  assert.match(von(W, 8, 'holzsteg').grund, /8\/14 bis 2,5 m, 8\/18 bis 3,2 m, 10\/20 bis 4 m/);
  assert.ok(!von(W, 8, 'steg-trocken') && !von(W, 8, 'steg-kurz'));
  assert.ok(von(W, 9, 'steg-trocken').lvl === 'hint' && von(W, 10, 'steg-kurz').lvl === 'hint' && !von(W, 10, 'steg-trocken'));
  // stepping stones: their number and pace; through water they stand on plinths
  W = rat([teich, it(11, 'trittsteine', 13.3, 0, 0, { w: 5 }), it(12, 'trittsteine', 13.3, 9, 0)]);
  assert.match(von(W, 11, 'trittsteine').text, /^Trittsteine 5 m: 8 Platten, 63 cm von Mitte zu Mitte – sie führen durchs Wasser\./);
  assert.match(von(W, 11, 'trittsteine').grund, /Sockel aus Betonsteinen.*3 bis 5 cm über dem Wasser/);
  assert.match(von(W, 12, 'trittsteine').text, /^Trittsteine 3,1 m: 5 Platten, 62 cm von Mitte zu Mitte\.$/);
  // none of the four takes part in building law
  for (const id of ['staustufe', 'holzsteg', 'trittsteine'])
    assert.ok(
      rat([it(1, id, 0, 0)]).every(w => !/grenze|ueber|bach$/.test(w.k)),
      id
    );
});
