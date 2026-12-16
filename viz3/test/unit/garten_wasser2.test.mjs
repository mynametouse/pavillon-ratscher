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
