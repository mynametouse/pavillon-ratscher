// feat/gartenbau: the catalogue, the construction, the adviser and the lists of „Garten & Bau planen“ – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

// garten-pflanzen (V20s): a plant of a bed (a picture of the bed atlas: middle, height factor, seed) and a hedge's skin of leaf tufts
// natur-wege: the parts of the neighbours' free forms – 'gruen' (natur-flaechen: a list of plants), 'linie' (natur-linien: nets of their own): every number in them; 'stab' (natur-bach, natur-haeuser, natur-aussen: a stick, a log from … to …)
const alle = v =>
  typeof v === 'number'
    ? [v]
    : ArrayBuffer.isView(v)
      ? Array.from(v)
      : Array.isArray(v)
        ? v.flatMap(alle)
        : v && typeof v === 'object'
          ? Object.values(v).flatMap(alle)
          : [];
const nums = p =>
  p.t === 'gruen' || p.t === 'linie'
    ? alle(p)
    : p.t === 'stab'
      ? [...p.von, ...p.bis, ...p.q]
      : p.t === 'netz'
        ? [...p.pos, ...(p.nor || []), ...(p.uv || []), ...(p.c || []), ...(p.f || []), ...p.tri]
        : p.t === 'box'
          ? p.a
          : p.t === 'plane'
            ? [...p.a, p.z, p.cell]
            : p.t === 'prism'
              ? [p.a0, p.a1, ...p.poly.flat()]
              : p.t === 'pflanze'
                ? [...p.c, p.h, p.k]
                : p.t === 'huelle'
                  ? [...p.a, p.dichte ?? 64, p.k ?? 0]
                  : p.t === 'stein'
                    ? [...p.P.flat(), p.a0, p.a1, ...p.a]
                    : [...p.c, p.r, p.len ?? 1]; // (echt-bauen gelaende: 'stein')
// lawn and meadow are the vegetation template's (the class under them, gbau/gb_3d.js) – no parts of their own
const VORLAGE = ['rasen', 'wiese'];
// natur-wege: a free form (T.frei) packs what it is made of into a few parts with many triangles (gb_bau.js K.netz). Counted are its triangles, not
// its parts; its surface must be cut finely enough to follow the ground, as the cells of a 'plane' are
const dreiecke = B =>
  B.parts.reduce((s, p) => s + (p.t === 'netz' ? p.tri.length / 3 : p.t === 'linie' ? p.pos.length / 9 : 12), 0);
const kanteMax = p => {
  let m = 0;
  for (let i = 0; i < p.tri.length; i += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      const q = p.tri[i + a] * 3,
        r = p.tri[i + b] * 3;
      m = Math.max(m, Math.hypot(p.pos[q] - p.pos[r], p.pos[q + 1] - p.pos[r + 1]));
    }
  return m;
};

test('every type builds: finite parts inside its envelope, colliders, a list, facts', () => {
  assert.ok(GBKAT.TYPEN.length >= 40);
  assert.equal(new Set(GBKAT.TYPEN.map(T => T.id)).size, GBKAT.TYPEN.length);
  // (natur-spass: zip line, trebuchet … are put together from the kit's parts – footings that reach into the ground, masts of four metres:
  // natur_spass.test.mjs looks at those; natur-versorgung: a device – T.vs – may be as small as a socket)
  for (const T of GBKAT.TYPEN.filter(T => !T.spass && !T.ohneKarte)) {
    const B = GBBAU.build(T.id, {}),
      o = B.o,
      f = B.facts;
    const klein = T.kind === 'klein';
    // (the wild hedge's shrubs are the template's too: B.foot.straeucher, drawn by bewuchs/bw_strauch.js)
    if (T.frei && T.id !== 'leitung') {
      assert.ok(
        B.foot.form && B.foot.form.length > 8 && (B.foot.klasse > 0 || dreiecke(B) > 300),
        T.id + ' triangles ' + dreiecke(B)
      );
      for (const p of B.parts.filter(q => q.t === 'netz')) {
        const L = Math.max(o.w, o.d) / 2 + 1.2;
        // (natur-flaechen: a pond is dug – deep enough for frogs and newts to winter in it, 80 cm and more)
        for (let i = 0; i < p.pos.length; i += 3)
          assert.ok(
            Math.abs(p.pos[i]) <= L &&
              Math.abs(p.pos[i + 1]) <= L &&
              p.pos[i + 2] > (T.wasser ? -1.6 : -0.7) &&
              p.pos[i + 2] <= f.first + 0.25,
            T.id + ' inside ' + p.m
          );
      }
    } else if (T.masch) {
      // (v25-fertigung: a machine of the workshop is one modelled net for every surface – few parts, but all of them full of shape and inside its box)
      assert.ok(B.parts.length >= 2 && dreiecke(B) > 1500, T.id + ' triangles ' + dreiecke(B));
      for (const p of B.parts.filter(q => q.t === 'netz'))
        for (let i = 0; i < p.pos.length; i += 3)
          assert.ok(
            Math.abs(p.pos[i]) <= o.w / 2 + 0.35 &&
              Math.abs(p.pos[i + 1]) <= o.d / 2 + 0.35 &&
              p.pos[i + 2] >= -0.02 &&
              p.pos[i + 2] <= 2.6,
            T.id + ' inside ' + p.m + ' ' + [p.pos[i], p.pos[i + 1], p.pos[i + 2]].map(v => v.toFixed(2))
          );
    } else
      assert.ok(
        VORLAGE.includes(T.id)
          ? B.foot.klasse > 0
          : T.id === 'wildhecke'
            ? B.foot.straeucher.length > 2
            : B.parts.length > (T.fl ? 7 : T.vs ? 2 : T.hirn ? 1 : klein ? 9 : 30),
        T.id + ' parts'
      ); // (natur-hirnholz: a piece of a trunk is one part)
    for (const p of B.parts)
      assert.ok(nums(p).length && nums(p).every(Number.isFinite), T.id + ' finite ' + JSON.stringify(p).slice(0, 120));
    if (T.ganz) continue; // (natur-haeuser: a wagon, a yurt, a tree house have an envelope of their own – natur_haeuser.test.mjs holds it)
    // nothing far outside: footprint plus overhang, porch and the rain barrel; nothing above the ridge but the sauna's flue
    const lim = Math.max(o.w, o.d) / 2 + (o.veranda || 0) + o.ueb + 1.2;
    for (const p of B.parts)
      if (p.t === 'box') {
        assert.ok(
          p.a[0] >= -lim && p.a[1] <= lim && p.a[2] >= -lim && p.a[3] <= lim,
          T.id + ' inside ' + p.m + ' ' + p.a
        );
        assert.ok(p.a[5] <= f.first + 0.25 && p.a[4] >= -0.06, T.id + ' height ' + p.m + ' ' + p.a);
      }
    assert.ok(
      B.cols.length >= (T.fl || T.vs || T.id === 'holzdeck' ? 0 : klein ? 1 : 4) &&
        B.cols.every(c => c[1] > c[0] && c[3] > c[2] && c[5] > c[4]),
      T.id + ' colliders'
    );
    assert.ok(
      (f.first > f.wand - 0.01 || T.vs) &&
        f.first < (T.vs ? 7 : 4.5) &&
        f.grund > (T.vs ? 0 : T.hirn ? 0.08 : klein ? 0.15 : 0.9),
      T.id + ' facts ' + JSON.stringify(f)
    );
    assert.ok(B.list.length > (T.fl || T.vs || T.masch ? 0 : klein ? 1 : 4), T.id + ' list'); // (v25-fertigung: a machine is bought as one thing)
    // (natur-wege: … and what is drawn along the ground as a free form: a hedge, a fence on a curve goes up and down with it; a pipe lies in it)
    assert.equal(
      !!B.foot.drape,
      !!(T.fl || (T.frei && T.id !== 'leitung')),
      T.id + ' areas follow the ground, nothing else does'
    );
    assert.equal(f.klein, klein);
    // (garten-zaeune, V21e: a gate is a small thing with doors – its leaves)
    if (klein)
      assert.ok(
        !f.geschlossen && (!B.doors.length || T.tor) && f.dach === 0 && f.first <= (T.vs ? 7 : 3.5),
        T.id + ' small thing ' + JSON.stringify(f)
      );
    if (T.kind === 'haus') {
      assert.ok(B.doors.length >= 1 && B.walks.length >= 2 && f.innen > 0 && f.raum > 0, T.id + ' house');
      // the door's gap in the front wall's colliders: no collider covers the middle of the door at the wall line
      const dx = (B.foot.door[0] + B.foot.door[1]) / 2,
        dy = o.d / 2 - 0.04;
      assert.ok(
        !B.cols.some(c => dx > c[0] && dx < c[1] && dy > c[2] && dy < c[3] && c[4] < 1),
        T.id + ' door open in the colliders'
      );
    }
  }
});

test('options: limits, combinations, and every choice builds', () => {
  const o = GBKAT.opts('laube', {
    w: 99,
    d: 0.2,
    h: 5,
    farbe: 'pink',
    deck: 'glas',
    dach: 'pult',
    neig: 80,
    veranda: 0.3,
  });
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
            const B = GBBAU.build('laube', {
              dach,
              first,
              wand,
              fenster,
              veranda,
              tuer: 'doppelglas',
              tuerpos: 'links',
              w: 4.2,
            });
            assert.ok(
              B && B.parts.every(p => nums(p).every(Number.isFinite)),
              [dach, first, wand, fenster, veranda].join(' ')
            );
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
  const drawn = B.parts.filter(
    p =>
      p.t === 'box' &&
      p.m === 'holz' &&
      Math.abs(p.a[1] - p.a[0] - 0.07) < 1e-6 &&
      Math.abs(p.a[3] - p.a[2] - 0.07) < 1e-6 &&
      p.a[5] - p.a[4] > 1.5
  ).length;
  assert.equal(posts[0].n, drawn);
  assert.ok(
    S.m3 > 0.5 && S.m3 < 3 && S.rund > S.m3 * 1.6 && S.alles > S.eigen && S.eigen > 300 && S.alles < 9000,
    JSON.stringify(S)
  );
  const big = GBLISTE.summe(GBBAU.build('laube', { w: 5, d: 4 }));
  assert.ok(big.m3 > S.m3 * 1.5 && big.alles > S.alles * 1.4);
  const txt = GBLISTE.text([{ B }, { B: GBBAU.build('sauna', {}) }], { datum: '2.12.2026' });
  assert.ok(
    /Gartenlaube: 3,0 × 2,4 m/.test(txt) &&
      /Pfosten 7\/7/.test(txt) &&
      /Festmeter Rundholz/.test(txt) &&
      /Zusammen:/.test(txt) &&
      /Saunaofen/.test(txt)
  );
});

test('the adviser: boundary, brook, overlap, roof pitch, fire, building law', () => {
  const site = {
    boundary: [
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
    ],
    buildings: [
      {
        key: 'bungalow',
        name: 'Bungalow',
        foot: [
          [8, 8],
          [14, 8],
          [14, 13],
          [8, 13],
        ],
      },
    ],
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
  assert.ok(
    ks(W).includes('grenze-3m') && ks(W).includes('ofen') && /Feuerstätte/.test(W.find(w => w.k === 'grenze-3m').grund)
  );
  W = GBREGELN.check([it(1, 'laube', 0, -20.5)], site, {});
  assert.ok(ks(W).includes('grenze-aussen'));
  // echt-bauen: a plot with a corner pointing inwards – all four corners of the hut are inside, its long side runs over the foreign ground
  const L = Object.assign({}, site, {
    buildings: [],
    boundary: [
      [-20, -20],
      [20, -20],
      [20, 0],
      [0.5, 0],
      [0, -3],
      [-0.5, 0],
      [-20, 0],
    ],
  });
  W = GBREGELN.check([it(1, 'laube', 0, -1.95)], L, {});
  const eck = GBREGELN.corners({ x: 0, y: -1.95, az: 270 }, GBREGELN.wallRect(GBBAU.build('laube', {})));
  assert.ok(
    eck.every(p => GBREGELN.inP(p, L.boundary)) && !GBREGELN.ganzIn(eck, L.boundary),
    'the corners alone do not show it ' + JSON.stringify(eck)
  );
  assert.ok(ks(W).includes('grenze-aussen'), ks(W).join());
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
  W = GBREGELN.check([it(1, 'gewaechshaus', 0, 0)], site, {
    plants: [
      { x: 3, y: 0, r: 4, tree: true, name: 'Walnuss' },
      { x: 0.2, y: 0.1, r: 0.3, tree: false, name: 'Rhabarber' },
    ],
  });
  assert.ok(W.find(w => w.k === 'krone').lvl === 'warn' && ks(W).includes('pflanze-in'));
  // the porch to the west: praise
  W = GBREGELN.check([it(1, 'laube-veranda', 0, 0, {}, 0)], site, {});
  assert.ok(W.find(w => w.k === 'abend').lvl === 'gut');
  assert.equal(GBREGELN.dirName(GBREGELN.frontDeg({ az: 270 })), 'Süden');
  assert.equal(GBREGELN.dirName(GBREGELN.frontDeg({ az: 0 })), 'Westen');
});

test('small things of the garden: sizes, the list with a cost, the adviser', () => {
  const site = {
    boundary: [
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
    ],
    buildings: [
      {
        key: 'bungalow',
        name: 'Bungalow',
        foot: [
          [8, 8],
          [14, 8],
          [14, 13],
          [8, 13],
        ],
      },
    ],
    paths: [],
    brook: (x, y) => Math.abs(y - 60),
    wet: 6,
  };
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
  assert.ok(
    H.list.some(e => /Lärchenbohlen/.test(e.bez)) && SH.alles > 100 && SH.alles < 700 && SH.eigen < SH.alles,
    JSON.stringify(SH)
  );
  assert.ok(
    Z.extra.liter > 1200 && Z.extra.liter < 3500 && SZ.alles > 3000 && SZ.alles < 6000,
    JSON.stringify([Z.extra, SZ])
  );
  const txt = GBLISTE.text([{ B: H }, { B: Z }], { datum: '2.12.2026' });
  assert.ok(
    /Hochbeet: 2,0 × 1,0 m, Höhe 0,83 m/.test(txt) &&
      /Garten: Lärchenbohlen 4 cm/.test(txt) &&
      /Badefass/.test(txt) &&
      !/Wandhöhe/.test(txt),
    txt
  );
  // in the middle of the plot a bed lying north–south earns praise and nothing else; lying east–west a hint
  let W = GBREGELN.check([it(1, 'hochbeet', 0, 0, {}, 0)], site, {});
  assert.deepEqual(ks(W), ['beet-sonne']);
  assert.equal(W[0].lvl, 'gut');
  W = GBREGELN.check([it(1, 'hochbeet', 0, 0, {}, 90)], site, {});
  assert.deepEqual([ks(W), W[0].lvl], [['beet-sonne'], 'hint']);
  // small things need no permit, cast no distance area and are no pergola; a bed next to a house is fine
  W = GBREGELN.check([it(1, 'hochbeet', 0, -19, {}, 0), it(2, 'sitzplatz', 6, 6.2), it(3, 'dusche', 0, 5)], site, {});
  assert.deepEqual(
    ks(W).filter(k => k !== 'beet-sonne'),
    [],
    ks(W).join()
  );
  // a compost at the boundary; under a tree it is in the right place
  W = GBREGELN.check([it(1, 'kompost', 0, -19.2)], site, {
    plants: [{ x: 1.5, y: -18, r: 3, tree: true, name: 'Holunder' }],
  });
  assert.ok(ks(W).includes('kompost-grenze') && W.find(w => w.k === 'krone').lvl === 'gut', ks(W).join());
  // fire: rules, sparks towards a building and a tree, smoke over the boundary; the tub's water
  W = GBREGELN.check([it(1, 'feuerstelle', 5, 5)], site, {
    plants: [{ x: 3, y: 5, r: 3, tree: true, name: 'Walnuss' }],
  });
  assert.ok(
    ['feuer-regel', 'funken-bau', 'funken-baum'].every(k => ks(W).includes(k)),
    ks(W).join()
  );
  W = GBREGELN.check([it(1, 'feuerstelle', 0, -17), it(2, 'badezuber', 0, 0), it(3, 'sauna', 2.2, 0)], site, {});
  assert.ok(
    ks(W).includes('feuer-grenze') &&
      ks(W).includes('zuber-wasser') &&
      !ks(W).includes('nah-3') &&
      !ks(W).includes('nah-2'),
    ks(W).join()
  );
  // a bed on a house, or outside the plot, still is wrong
  W = GBREGELN.check([it(1, 'hochbeet', 10, 10), it(2, 'kompost', 0, -20.4)], site, {});
  assert.ok(ks(W).includes('ueber-bungalow') && ks(W).includes('grenze-aussen'), ks(W).join());
});

test('areas and beds: lying on the ground, their list, the practice of gardening; ready-made groups stand without a conflict', () => {
  const site = {
    boundary: [
      [-40, -40],
      [40, -40],
      [40, 40],
      [-40, 40],
    ],
    buildings: [],
    paths: [],
    brook: (x, y) => Math.abs(y - 60),
    wet: 6,
  };
  const it = (id, typ, x, y, o = {}, az = 270) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) });
  const ks = L => L.map(w => w.k);
  // surfaces are cut into cells (to follow the ground), nothing stands in the walker's way, a meadow keeps its grass
  // (garten-zaeune, V21e: the fences are the group's types that are no hedge – eight more of them; a gate has two posts in the way)
  const ZAEUNE = GBKAT.TYPEN.filter(T => T.gruppe === 'Hecken und Zäune' && !/hecke|mauer/.test(T.id)).map(T => T.id);
  assert.ok(ZAEUNE.includes('zaun') && ZAEUNE.includes('sichtschutz') && ZAEUNE.length >= 10, ZAEUNE.join());
  for (const T of GBKAT.TYPEN.filter(T => T.fl)) {
    if (T.ufer) continue; // (natur-bach: what stands at the bank of the brook builds itself – natur_bach.test.mjs)
    const B = GBBAU.build(T.id, {});
    // (garten-wasser2: what belongs to a water – T.amWasser – may stand in the way or carry the walker: a spring stone's boulder)
    // (natur-wege: a free form may carry the walker too – so that gravel sounds like gravel and boards like boards: flat pieces near the ground)
    if (T.frei)
      assert.ok(
        B.walks.every(w => w[4] <= 0.2 && w[1] > w[0] && w[3] > w[2]),
        T.id + ' walked on'
      );
    assert.ok(
      B.facts.flaeche &&
        B.facts.klein &&
        (T.amWasser || T.frei || !B.walks.length) &&
        (B.facts.linie
          ? T.frei
            ? B.cols.length > 0 && B.cols.length <= 40
            : B.cols.length === (T.tor ? 2 : 1)
          : (T.amWasser || !B.cols.length) && B.facts.first <= 1.4),
      T.id
    ); // (natur-linien: a curve stops the walker piece by piece)
    // (natur-wege: a free form that is lawn or meadow itself – B.foot.klasse, the vegetation's class – has it below as those two do)
    // (natur-flaechen: an empty list of places where the lawn goes – B.foot.bareForm – means it stays everywhere)
    const kahl = B.foot.bare && !(B.foot.bareForm && !B.foot.bareForm.length);
    assert.equal(
      kahl,
      !(['rasen', 'wiese', ...ZAEUNE].includes(T.id) || (T.frei && B.foot.klasse > 0)),
      T.id + ' lawn below'
    );
    if (T.id === 'teich')
      assert.ok(
        B.parts.filter(p => p.m === 'w_wasser').length === 3 && B.extra.teich > 2000,
        'the pond: three discs of level water'
      );
    if (T.frei)
      assert.ok(
        B.foot.klasse > 0 || B.parts.filter(p => p.t === 'netz' && p.f).every(p => kanteMax(p) <= 0.9),
        T.id + ' surface follows the ground'
      );
    else
      assert.ok(
        ['rasen', 'wiese', ...ZAEUNE].includes(T.id) ||
          GBKAT.wasser(T.id) ||
          T.amWasser ||
          B.parts.some(p => p.t === 'plane' && p.cell <= 0.5),
        T.id + ' surface'
      );
    assert.ok(GBLISTE.summe(B).alles > 0, T.id + ' cost');
  }
  // the same bed twice is the same bed (no random numbers), a larger one has more plants
  assert.deepEqual(GBBAU.build('stauden', {}).parts, GBBAU.build('stauden', {}).parts);
  assert.ok(GBBAU.build('gemuese', { w: 6, d: 5.7 }).parts.length > GBBAU.build('gemuese', {}).parts.length * 1.8);
  assert.ok(GBBAU.build('wiese', { w: 16, d: 12 }).parts.length <= 1040);
  const txt = GBLISTE.text([{ B: GBBAU.build('gemuese', {}) }, { B: GBBAU.build('platten', {}) }], {
    datum: '2.12.2026',
  });
  assert.ok(
    /Gemüsebeet: 4,2 × 2,7 m, 11,3 m²/.test(txt) && /Beeteinfassung/.test(txt) && /Natursteinplatten/.test(txt),
    txt
  );
  // areas never collide: a hut may stand on gravel, a bed may lie beside a lawn; tips are no hints
  let W = GBREGELN.check(
    [it(1, 'kies', 0, 0), it(2, 'schuppen', 0, 0), it(3, 'rasen', 3, 0), it(4, 'gemuese', 2, 1)],
    site,
    {}
  );
  assert.ok(!ks(W).some(k => k.startsWith('ueber') || k.startsWith('nah')), ks(W).join());
  assert.deepEqual(
    W.filter(w => w.id === 4).map(w => [w.k, w.lvl]),
    [['beet-wasser', 'tipp']]
  );
  assert.ok(
    /220 Liter/.test(W.find(w => w.k === 'beet-wasser').text) ||
      /230 Liter/.test(W.find(w => w.k === 'beet-wasser').text),
    W.find(w => w.k === 'beet-wasser').text
  );
  // a vegetable bed under a tree, beds at the brook, a meadow there, a large gravel area, a terrace
  W = GBREGELN.check([it(1, 'gemuese', 0, 0)], site, { plants: [{ x: 1, y: 0, r: 3, tree: true, name: 'Walnuss' }] });
  assert.ok(ks(W).includes('beet-schatten'));
  const nearBrook = Object.assign({}, site, { brook: (x, y) => Math.abs(y - 8) });
  W = GBREGELN.check(
    [
      it(1, 'gemuese', 0, 0),
      it(2, 'wiese', 12, 0),
      it(3, 'kies', -20, 0, { w: 6, d: 5 }),
      it(4, 'platten', -30, -20),
      it(5, 'holzdeck', 20, -20),
    ],
    nearBrook,
    {}
  );
  assert.ok(
    ks(W).includes('bach-beet') &&
      W.find(w => w.k === 'bach-wiese').lvl === 'gut' &&
      ks(W).includes('kies-gross') &&
      ks(W).includes('pergola') &&
      !ks(W).includes('bach'),
    ks(W).join()
  );
  assert.ok(!ks(W).includes('aussenbereich'));
  // every ready-made group: known types, no warning, no overlap, nothing too close, no sparks towards its own wood
  assert.ok(GBKAT.VORLAGEN.length >= 6);
  for (const V of GBKAT.VORLAGEN) {
    const a = (V.az * Math.PI) / 180,
      items = V.items.map(([typ, gx, gy, daz, o], i) =>
        it(i + 1, typ, gx * Math.sin(a) - gy * Math.cos(a), gx * Math.cos(a) + gy * Math.sin(a), o, (V.az + daz) % 360)
      );
    assert.ok(
      items.every(e => e.B),
      V.id + ' types'
    );
    W = GBREGELN.check(items, site, {});
    assert.deepEqual(
      W.filter(
        w =>
          w.lvl === 'warn' || (/^(ueber|nah|funken|tuer|beet-sonne|sonne-glas|kies-gross)/.test(w.k) && w.lvl !== 'gut')
      ).map(w => w.k + ' ' + w.text),
      [],
      V.id
    );
  }
});

test('more small things: tank, bench, swing, sandbox, rose arch, cold frame, grill, insect hotel – and what the adviser says', () => {
  const site = {
    boundary: [
      [-40, -40],
      [40, -40],
      [40, 40],
      [-40, 40],
    ],
    buildings: [],
    paths: [],
    brook: (x, y) => Math.abs(y - 60),
    wet: 6,
  };
  const it = (id, typ, x, y, o = {}, az = 270) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) });
  const ks = L => L.map(w => w.k);
  for (const id of [
    'wassertank',
    'gartenbank',
    'schaukel',
    'sandkasten',
    'rosenbogen',
    'fruehbeet',
    'grill',
    'insektenhotel',
  ]) {
    const B = GBBAU.build(id, {}),
      S = GBLISTE.summe(B);
    assert.ok(
      B.facts.klein && !B.facts.flaeche && B.cols.length >= 1 && S.alles > 0 && S.alles < 900,
      id + ' ' + JSON.stringify(S)
    );
  }
  assert.equal(GBBAU.build('wassertank', {}).extra.tank, 1000);
  assert.equal(GBBAU.build('schaukel', { w: 2 }).list.find(e => /Schaukelsitze/.test(e.bez)).m2, 1);
  // a cold frame and an insect hotel want the sun: the front to the south is praised, to the north a hint
  let W = GBREGELN.check([it(1, 'fruehbeet', 0, 0, {}, 270), it(2, 'insektenhotel', 5, 0, {}, 90)], site, {});
  assert.deepEqual(
    W.filter(w => w.k === 'sonne-klein').map(w => [w.id, w.lvl]),
    [
      [1, 'gut'],
      [2, 'hint'],
    ]
  );
  // tips are tips; a grill throws sparks towards a planned hut within two metres; a pond under a tree
  W = GBREGELN.check(
    [
      it(1, 'wassertank', 0, 0),
      it(2, 'schaukel', 6, 0),
      it(3, 'sandkasten', 12, 0),
      it(4, 'rosenbogen', 18, 0),
      it(5, 'grill', -8, 0),
      it(6, 'laube', -11.6, 0),
    ],
    site,
    {}
  );
  assert.deepEqual(
    W.filter(w => w.lvl === 'tipp').map(w => w.k),
    ['tank', 'schaukel', 'sandkasten', 'rosen']
  );
  assert.ok(ks(W).includes('funken-bau'), ks(W).join());
  W = GBREGELN.check([it(1, 'teich', 0, 0)], site, { plants: [{ x: 1, y: 0, r: 3, tree: true, name: 'Walnuss' }] });
  assert.deepEqual(ks(W), ['teich', 'teich-laub']);
  // (echt-bauen gelaende: the litres of the basin with its terraces as the work plan digs it, no longer area × half a metre)
  const l = GBBAU.build('teich', {}).extra.teich;
  assert.ok(l > 2000 && l < 3200 && W[0].text.includes(l + ' Liter') && /80 cm/.test(W[0].text), W[0].text);
});

test('hedges and fences: the neighbour law for hedges by their height, measured from the middle', () => {
  const site = {
    boundary: [
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
    ],
    buildings: [],
    paths: [],
    brook: (x, y) => Math.abs(y - 60),
    wet: 6,
  };
  const it = (id, typ, x, y, o = {}, az = 90) => ({ id, typ, x, y, az, B: GBBAU.build(typ, o) }); // az 90: lying east–west, along the south boundary
  const hg = (y, h) =>
    GBREGELN.check([it(1, 'hecke', 0, y, { h })], site, {})
      .filter(w => w.k === 'hecke-grenze')
      .map(w => w.lvl)[0];
  // 1.6 m high: 0.75 m from the middle – 0.5 m is too near, 1 m is enough (a hint: twice beside a field), 2 m is no matter
  assert.equal(hg(-19.5, 1.6), 'warn');
  assert.equal(hg(-19, 1.6), 'hint');
  assert.equal(hg(-18, 1.6), undefined);
  // 1 m high: 0.25 m; 3 m high: 1.75 m
  assert.equal(hg(-19.7, 1), 'hint');
  assert.equal(hg(-19.8, 1), 'warn');
  assert.equal(hg(-18.5, 3), 'warn');
  const W = GBREGELN.check([it(1, 'hecke', 0, -19.5, { h: 1.6 })], site, {});
  assert.ok(
    /0,75 m/.test(W.find(w => w.k === 'hecke-grenze').text) &&
      /§ 45/.test(W.find(w => w.k === 'hecke-grenze').grund) &&
      W.some(w => w.k === 'hecke' && /§ 39/.test(w.grund))
  );
  // a wild hedge: taller, its shrubs counted; fences give a tip; all four stop the walker and lie on the ground
  const H = GBBAU.build('wildhecke', {}),
    Z = GBBAU.build('zaun', { w: 10 });
  assert.ok(
    H.facts.linie &&
      H.cols.length === 1 &&
      H.list.find(e => /Wildsträucher/.test(e.bez)).m2 === 8 &&
      H.foot.straeucher.length === 8
  );
  assert.ok(
    Z.list.find(e => e.bez === 'Zaunpfosten').n === 7 && Z.foot.drape && GBLISTE.summe(Z).eigen < GBLISTE.summe(Z).alles
  );
  assert.deepEqual(
    GBREGELN.check([it(1, 'zaun', 0, 0), it(2, 'sichtschutz', 0, 5)], site, {}).map(w => [w.k, w.lvl]),
    [
      ['zaun', 'tipp'],
      ['zaun', 'tipp'],
    ]
  );
  assert.ok(
    /Schnitthecke: 6,0 m lang, 1,60 m hoch/.test(GBLISTE.text([{ B: GBBAU.build('hecke', {}) }], { datum: 'x' }))
  );
});
