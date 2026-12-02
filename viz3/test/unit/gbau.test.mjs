// feat/gartenbau: the catalogue, the construction, the adviser and the lists of „Garten & Bau planen“ – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const nums = p => (p.t === 'box' ? p.a : p.t === 'prism' ? [p.a0, p.a1, ...p.poly.flat()] : [...p.c, p.r, p.len ?? 1]);

test('every type builds: finite parts inside its envelope, colliders, a list, facts', () => {
  assert.ok(GBKAT.TYPEN.length >= 19);
  for (const T of GBKAT.TYPEN) {
    const B = GBBAU.build(T.id, {}),
      o = B.o,
      f = B.facts;
    const klein = T.kind === 'klein';
    assert.ok(B.parts.length > (klein ? 12 : 30), T.id + ' parts');
    for (const p of B.parts) assert.ok(nums(p).every(Number.isFinite), T.id + ' finite ' + JSON.stringify(p).slice(0, 120));
    // nothing far outside: footprint plus overhang, porch and the rain barrel; nothing above the ridge but the sauna's flue
    const lim = Math.max(o.w, o.d) / 2 + (o.veranda || 0) + o.ueb + 1.2;
    for (const p of B.parts)
      if (p.t === 'box') {
        assert.ok(p.a[0] >= -lim && p.a[1] <= lim && p.a[2] >= -lim && p.a[3] <= lim, T.id + ' inside ' + p.m + ' ' + p.a);
        assert.ok(p.a[5] <= f.first + 0.25 && p.a[4] >= -0.06, T.id + ' height ' + p.m + ' ' + p.a);
      }
    assert.ok(B.cols.length >= (klein ? 1 : 4) && B.cols.every(c => c[1] > c[0] && c[3] > c[2] && c[5] > c[4]), T.id + ' colliders');
    assert.ok(f.first > f.wand - 0.01 && f.first < 4.5 && f.grund > 0.9, T.id + ' facts ' + JSON.stringify(f));
    assert.ok(B.list.length > (klein ? 2 : 4), T.id + ' list');
    assert.equal(f.klein, klein);
    if (klein) assert.ok(!f.geschlossen && !B.doors.length && f.dach === 0 && f.first <= 2.3, T.id + ' small thing ' + JSON.stringify(f));
    if (T.kind === 'haus') {
      assert.ok(B.doors.length >= 1 && B.walks.length >= 2 && f.innen > 0 && f.raum > 0, T.id + ' house');
      // the door's gap in the front wall's colliders: no collider covers the middle of the door at the wall line
      const dx = (B.foot.door[0] + B.foot.door[1]) / 2,
        dy = o.d / 2 - 0.04;
      assert.ok(!B.cols.some(c => dx > c[0] && dx < c[1] && dy > c[2] && dy < c[3] && c[4] < 1), T.id + ' door open in the colliders');
    }
  }
});

test('options: limits, combinations, and every choice builds', () => {
  const o = GBKAT.opts('laube', { w: 99, d: 0.2, h: 5, farbe: 'pink', deck: 'glas', dach: 'pult', neig: 80, veranda: 0.3 });
  assert.equal(o.w, 6);
  assert.equal(o.d, 1.5);
  assert.equal(o.h, 2.5);
  assert.equal(o.farbe, 'rot'); // unknown colour: the type's own
  assert.notEqual(o.deck, 'glas'); // glass on the roof only over glass walls
  assert.equal(o.neig, 12); // a mono-pitch roof: at most 25°, towards a porch at most 12°
  assert.equal(GBKAT.opts('laube', { dach: 'pult' }).neig, 10); // another roof: its usual pitch
  assert.equal(o.veranda, 1);
  assert.equal(GBKAT.opts('laube', { veranda: 1.8, first: 'traufe' }).first, 'giebel'); // a porch needs the gable in front
  assert.equal(GBKAT.opts('laube', { w: 2, tuer: 'doppel' }).tuer, 'einfach');
  assert.equal(GBKAT.opts('sauna', { fenster: 'band', wand: 'glas' }).wand, 'stulp'); // fixed options stay
  assert.equal(GBKAT.opts('nix', {}), null);
  for (const dach of ['sattel', 'pult', 'flach'])
    for (const first of ['giebel', 'traufe'])
      for (const wand of ['deckel', 'stulp', 'block'])
        for (const fenster of ['keine', 'eins', 'zwei', 'band', 'tief'])
          for (const veranda of [0, 1.8]) {
            const B = GBBAU.build('laube', { dach, first, wand, fenster, veranda, tuer: 'doppelglas', tuerpos: 'links', w: 4.2 });
            assert.ok(B && B.parts.every(p => nums(p).every(Number.isFinite)), [dach, first, wand, fenster, veranda].join(' '));
          }
  // the roof: a steeper pitch raises the ridge; a mono-pitch roof is high at the front
  assert.ok(GBBAU.build('laube', { neig: 40 }).facts.first > GBBAU.build('laube', { neig: 20 }).facts.first + 0.3);
  // the sauna: a stove, a flue above the roof, the door opens outward
  const S = GBBAU.build('sauna', {});
  assert.ok(S.facts.feuer && S.extra && S.extra.flue[2] > S.facts.first - 0.4 && S.doors.every(d => d.out));
  assert.ok(S.list.some(e => /Saunaofen/.test(e.bez)));
});

test('the timber list is what is built; sums and a rough cost', () => {
  const B = GBBAU.build('laube', {}),
    R = GBLISTE.rows(B),
    S = GBLISTE.summe(B);
  const posts = R.holz.filter(r => r.bez === 'Pfosten');
  assert.ok(posts.length === 1 && posts[0].n >= 12 && posts[0].q[0] === 7, JSON.stringify(posts));
  // as many posts in the list as drawn: boxes of 7 × 7 cm standing in the walls
  const drawn = B.parts.filter(p => p.t === 'box' && p.m === 'holz' && Math.abs(p.a[1] - p.a[0] - 0.07) < 1e-6 && Math.abs(p.a[3] - p.a[2] - 0.07) < 1e-6 && p.a[5] - p.a[4] > 1.5).length;
  assert.equal(posts[0].n, drawn);
  assert.ok(S.m3 > 0.5 && S.m3 < 3 && S.rund > S.m3 * 1.6 && S.alles > S.eigen && S.eigen > 300 && S.alles < 9000, JSON.stringify(S));
  const big = GBLISTE.summe(GBBAU.build('laube', { w: 5, d: 4 }));
  assert.ok(big.m3 > S.m3 * 1.5 && big.alles > S.alles * 1.4);
  const txt = GBLISTE.text([{ B }, { B: GBBAU.build('sauna', {}) }], { datum: '2.12.2026' });
  assert.ok(/Gartenlaube: 3,0 × 2,4 m/.test(txt) && /Pfosten 7\/7/.test(txt) && /Festmeter Rundholz/.test(txt) && /Zusammen:/.test(txt) && /Saunaofen/.test(txt));
});

test('the adviser: boundary, brook, overlap, roof pitch, fire, building law', () => {
  const site = {
    boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]],
    buildings: [{ key: 'bungalow', name: 'Bungalow', foot: [[8, 8], [14, 8], [14, 13], [8, 13]] }],
    paths: [],
    brook: (x, y) => Math.abs(y - 26),
    wet: 6,
  };
  const it = (id, typ, x, y, o = {}, az = 270) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) });
  const ks = L => L.map(w => w.k);
  // in the middle of the plot: only the note on building law (and the stove)
  let W = GBREGELN.check([it(1, 'laube', 0, 0)], site, {});
  assert.deepEqual(ks(W), ['aussenbereich']);
  assert.ok(/Außenbereich/.test(W[0].text) && /§ 63/.test(W[0].grund) && /keine Rechtsberatung/.test(W[0].grund));
  // a summer house 1 m from the boundary: 3 m; a tool shed there: allowed
  W = GBREGELN.check([it(1, 'laube', 0, -17.8)], site, {});
  assert.ok(ks(W).includes('grenze-3m'), ks(W).join());
  W = GBREGELN.check([it(1, 'schuppen', 0, -18.6)], site, {});
  assert.ok(ks(W).includes('grenze-ok') && !ks(W).includes('grenze-3m'), ks(W).join());
  W = GBREGELN.check([it(1, 'sauna', 0, -17.8)], site, {});
  assert.ok(ks(W).includes('grenze-3m') && ks(W).includes('ofen') && /Feuerstätte/.test(W.find(w => w.k === 'grenze-3m').grund));
  W = GBREGELN.check([it(1, 'laube', 0, -20.5)], site, {});
  assert.ok(ks(W).includes('grenze-aussen'));
  // at the brook, on another building, two on each other
  W = GBREGELN.check([it(1, 'laube', 0, 17)], site, {});
  assert.ok(ks(W).includes('bach'), ks(W).join());
  W = GBREGELN.check([it(1, 'laube', 10, 10)], site, {});
  assert.ok(ks(W).includes('ueber-bungalow'));
  W = GBREGELN.check([it(1, 'laube', 0, 0), it(2, 'pergola', 1, 1)], site, {});
  assert.ok(ks(W).includes('ueber-2') && ks(W).includes('pergola'));
  // roof tiles on a flat pitch; a green roof; a concrete slab
  W = GBREGELN.check([it(1, 'laube', 0, 0, { deck: 'ziegel', neig: 15 })], site, {});
  assert.ok(ks(W).includes('neigung'));
  W = GBREGELN.check([it(1, 'kubus', 0, 0, { fund: 'beton' })], site, {});
  assert.ok(ks(W).includes('gruendach') && ks(W).includes('beton'));
  // a tree over a glass house; a plant inside a footprint
  W = GBREGELN.check([it(1, 'gewaechshaus', 0, 0)], site, { plants: [{ x: 3, y: 0, r: 4, tree: true, name: 'Walnuss' }, { x: 0.2, y: 0.1, r: 0.3, tree: false, name: 'Rhabarber' }] });
  assert.ok(W.find(w => w.k === 'krone').lvl === 'warn' && ks(W).includes('pflanze-in'));
  // the porch to the west: praise
  W = GBREGELN.check([it(1, 'laube-veranda', 0, 0, {}, 0)], site, {});
  assert.ok(W.find(w => w.k === 'abend').lvl === 'gut');
  assert.equal(GBREGELN.dirName(GBREGELN.frontDeg({ az: 270 })), 'Süden');
  assert.equal(GBREGELN.dirName(GBREGELN.frontDeg({ az: 0 })), 'Westen');
});

test('small things of the garden: sizes, the list with a cost, the adviser', () => {
  const site = { boundary: [[-20, -20], [20, -20], [20, 20], [-20, 20]], buildings: [{ key: 'bungalow', name: 'Bungalow', foot: [[8, 8], [14, 8], [14, 13], [8, 13]] }], paths: [], brook: (x, y) => Math.abs(y - 60), wet: 6 };
  const it = (id, typ, x, y, o = {}, az = 270) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) });
  const ks = L => L.map(w => w.k);
  // limits: a raised bed is never deeper than 1.4 m, a compost has one chamber per metre
  assert.equal(GBKAT.opts('hochbeet', { w: 9, d: 9, h: 3, dach: 'sattel', farbe: 'rot' }).d, 1.4);
  assert.equal(GBKAT.opts('hochbeet', { dach: 'sattel' }).dach, 'pergola');
  assert.ok(GBBAU.build('kompost', { w: 3 }).parts.length > GBBAU.build('kompost', { w: 1 }).parts.length);
  // the list: larch planks and soil for the bed, the tub with its stove; a cost
  const H = GBBAU.build('hochbeet', {}),
    SH = GBLISTE.summe(H),
    Z = GBBAU.build('badezuber', {}),
    SZ = GBLISTE.summe(Z);
  assert.ok(H.list.some(e => /Lärchenbohlen/.test(e.bez)) && SH.alles > 100 && SH.alles < 700 && SH.eigen < SH.alles, JSON.stringify(SH));
  assert.ok(Z.extra.liter > 1200 && Z.extra.liter < 3500 && SZ.alles > 3000 && SZ.alles < 6000, JSON.stringify([Z.extra, SZ]));
  const txt = GBLISTE.text([{ B: H }, { B: Z }], { datum: '2.12.2026' });
  assert.ok(/Hochbeet: 2,0 × 1,0 m, Höhe 0,83 m/.test(txt) && /Garten: Lärchenbohlen 4 cm/.test(txt) && /Badefass/.test(txt) && !/Wandhöhe/.test(txt), txt);
  // in the middle of the plot a bed lying north–south earns praise and nothing else; lying east–west a hint
  let W = GBREGELN.check([it(1, 'hochbeet', 0, 0, {}, 0)], site, {});
  assert.deepEqual(ks(W), ['beet-sonne']);
  assert.equal(W[0].lvl, 'gut');
  W = GBREGELN.check([it(1, 'hochbeet', 0, 0, {}, 90)], site, {});
  assert.deepEqual([ks(W), W[0].lvl], [['beet-sonne'], 'hint']);
  // small things need no permit, cast no distance area and are no pergola; a bed next to a house is fine
  W = GBREGELN.check([it(1, 'hochbeet', 0, -19, {}, 0), it(2, 'sitzplatz', 6, 6.2), it(3, 'dusche', 0, 5)], site, {});
  assert.deepEqual(ks(W).filter(k => k !== 'beet-sonne'), [], ks(W).join());
  // a compost at the boundary; under a tree it is in the right place
  W = GBREGELN.check([it(1, 'kompost', 0, -19.2)], site, { plants: [{ x: 1.5, y: -18, r: 3, tree: true, name: 'Holunder' }] });
  assert.ok(ks(W).includes('kompost-grenze') && W.find(w => w.k === 'krone').lvl === 'gut', ks(W).join());
  // fire: rules, sparks towards a building and a tree, smoke over the boundary; the tub's water
  W = GBREGELN.check([it(1, 'feuerstelle', 5, 5)], site, { plants: [{ x: 3, y: 5, r: 3, tree: true, name: 'Walnuss' }] });
  assert.ok(['feuer-regel', 'funken-bau', 'funken-baum'].every(k => ks(W).includes(k)), ks(W).join());
  W = GBREGELN.check([it(1, 'feuerstelle', 0, -17), it(2, 'badezuber', 0, 0), it(3, 'sauna', 2.2, 0)], site, {});
  assert.ok(ks(W).includes('feuer-grenze') && ks(W).includes('zuber-wasser') && !ks(W).includes('nah-3') && !ks(W).includes('nah-2'), ks(W).join());
  // a bed on a house, or outside the plot, still is wrong
  W = GBREGELN.check([it(1, 'hochbeet', 10, 10), it(2, 'kompost', 0, -20.4)], site, {});
  assert.ok(ks(W).includes('ueber-bungalow') && ks(W).includes('grenze-aussen'), ks(W).join());
});
