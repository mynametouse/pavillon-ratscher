// echt-bauen passung: every canopy, veranda, room and winter garden fits the real house – measured on the shapes of today's buildings as
// read from the model (test/unit/daten/haeuser_heute.json) and on planned houses: whatever is set down at whatever wall, nothing of it
// reaches into a house (docs/plans/auftraege/echt-bauen.md, „passung“). Pure, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBWG } from '../../src/gbau/gb_wg.js';
import { GBPASSREIN as PR } from '../../src/gbau/gb_passung_rein.js';
import { HEUTE, anlegen, ding, durchdringt, koerper, tiefe, rahmen } from './daten/garten.mjs';

const nah = (a, b, e = 0.01) => Math.abs(a - b) <= e,
  haus = k => HEUTE.find(h => h.key === k),
  TYPEN = GBKAT.TYPEN.filter(T => T.anbau),
  // a point before a wall: f along it, d metres out
  vor = (W, f, d) => [0, 1].map(i => W.a[i] + (W.b[i] - W.a[i]) * f + W.n[i] * d),
  // what may be let into a house's roof on purpose: the brackets a canopy on the roof stands on
  halter = D => p => D.q.F.form === 'auf' && p.m === 'zink' && p.t === 'box',
  // sizes to try: as set down, the smallest and the largest (GB_VOLL=1: the catalogue's sizes and more places too, a few minutes)
  VOLL = !!process.env.GB_VOLL,
  groessen = T => [T.id === 'anbau-wintergarten' ? { wa: true } : {}, ...(VOLL ? T.gr.map(([, w, d]) => ({ w, d })) : []), { w: T.lim.w[0], d: T.lim.d[0] }, { w: T.lim.w[1], d: T.lim.d[1] }];

test('the solids test itself: boxes apart, touching, one in the other; a slanted roof over a box', () => {
  const F = rahmen([0, 0], 90),
    k = p => koerper(p, F)[0],
    box = (...a) => k({ t: 'box', m: '', a }),
    A = box(0, 1, 0, 1, 0, 1);
  assert.equal(tiefe(A, box(2, 3, 0, 1, 0, 1)), 0);
  assert.equal(tiefe(A, box(1, 2, 0, 1, 0, 1)), 0);
  assert.ok(nah(tiefe(A, box(0.9, 2, 0.2, 0.8, 0.2, 0.8)), 0.1));
  const dach = z => k({ t: 'prism', m: '', ax: 'x', a0: -1, a1: 2, poly: [[-1, z], [2, z + 1.5], [2, z + 1.6], [-1, z + 0.1]] });
  assert.equal(tiefe(A, dach(1.01)), 0, 'over its edge');
  assert.ok(tiefe(A, dach(-0.3)) > 0.3, 'through it');
});

test('measured at the bungalow: the south gable, its verge, its overhang, door and window – as the lead measured it in the model', () => {
  const W = haus('bungalow').W[0],
    f = PR.first(W.R);
  assert.ok(f && nah(f.z, 3, 0.012) && nah(f.tan, 0.42, 0.01) && nah(f.s, 4, 0.02), JSON.stringify(f));
  const w = PR.wirt(W.R, W, f.s, 3.6, 3.1);
  assert.equal(w.art, 'giebel');
  assert.ok(nah(w.vor, 0.5, 0.06) && nah(w.first.x, 0, 0.01), JSON.stringify([w.vor, w.first]));
  // the free height under the verge: 3.00 − 0.42 · |x|, every 10 cm (a cell's lowest point: up to 3 cm less)
  for (const [x, uk] of w.uk) if (Math.abs(x) <= 2) assert.ok(uk <= 3.005 - 0.42 * Math.abs(x) && uk >= 2.965 - 0.42 * Math.abs(x), x + ': ' + uk);
  // the back door in the middle, the window beside it to the west (+x)
  assert.deepEqual(w.oeff, [{ a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true }, { a: 0.62, b: 1.32, s: 1, h: 1.8, tuer: false }]);
  // what the winter garden's own module makes of it
  const g = GBWG.passt(w, 3.6);
  assert.ok(g && g.w === 3.6 && g.mitte > 2.4 && g.seite > 1.7, JSON.stringify(g));
  // the north gable: nothing runs across under its porch any more (natur-haus1; Falko, 22.12.2026: „Dieser Querbalken … den gibt es nicht“ – a beam
  // at 1.72 m until then): 1.5 m beside the ridge the string of bulbs on the verge's rafter is the lowest (the rafters themselves: 2.45 m). No
  // saddle roof fits there all the same: the lamp by the door
  const N = haus('bungalow').W[1];
  assert.equal(PR.artOf(N.R, 2.5, 3), 'giebel');
  assert.ok(nah(PR.unten(N.R, 1, 4, 1.0, 1.2), 2.27, 0.02) && !GBWG.passt(PR.wirt(N.R, N, 2.5, 3.6, 3.1), 3.6));
  // the west side: low eaves, the roof rises behind the wall
  const T = haus('bungalow').W[2];
  assert.equal(PR.artOf(T.R, 2.5, 3), 'traufe');
  assert.ok(nah(PR.unten(T.R, 1, 4, 0.1, 0.6), 1.77, 0.01) && nah(PR.ausladung(T.R, 0, 5), 0.5, 0.06));
});

test('a winter garden let go anywhere at the south gable: under the ridge, 8 cm below the verge, 3.6 m wide with a path of 1.2 m to the washhouse', () => {
  const B = haus('bungalow'),
    W = B.W[0],
    // (the neighbours' outlines as the planner's site has them)
    umriss = (c, az, hx, hy) => [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(rahmen(c, az).zu),
    nachbarn = x1 => [{ key: 'washhouse', name: 'Waschhaus', P: umriss([12.79, 3.65], 96, 1.15, 1.35) }, { key: 'pavillon', name: 'Pavillon', P: [[-1, -1.05], [x1, -1.05], [x1, 5.05], [-1, 5.05]] }];
  for (const f of [0.45, 0.55, 0.65, 0.75]) {
    const D = anlegen('anbau-wintergarten', ...vor(W, f, 1.6), { wa: true }, [B], nachbarn(5.0));
    assert.ok(D && D.q.F.form === 'giebel' && D.B.facts.anbau.form === 'giebel', f + ' ' + (D && D.q.F.form));
    assert.ok(D.o.w === 3.6 && D.o.d === 3.1 && nah(D.x, 8.68, 0.02) && nah(D.y, 4.27, 0.02) && nah(D.az, 276, 0.01), JSON.stringify([f, D.o.w, D.o.d, D.x, D.y, D.az]));
    assert.ok(Math.abs(D.o.wirt.first.x) < 0.01, 'ridge under ridge');
    assert.equal(durchdringt(D, HEUTE).length, 0, 'into nothing');
    // a second look from where it stands finds the same place
    const D2 = anlegen('anbau-wintergarten', D.x, D.y, { wa: true }, [B], nachbarn(5.0));
    assert.ok(nah(D2.x, D.x) && nah(D2.y, D.y) && D2.o.w === D.o.w && D2.o.d === D.o.d);
  }
  // the pavilion's tower (variant A) stands nearer: narrower, and still a path beside it
  const A = anlegen('anbau-wintergarten', ...vor(W, 0.6, 1.6), { wa: true }, [B], nachbarn(6.9));
  assert.ok(A.q.F.form === 'giebel' && A.o.w < 3.6 && A.o.w >= 2.4, 'width ' + A.o.w);
  // a width set by hand is kept where it fits, and taken back to what fits where it does not
  const vier = anlegen('anbau-wintergarten', ...vor(W, 0.6, 1.6), { w: 4.2, d: 2.6 }, [B], []),
    sechs = anlegen('anbau-wintergarten', ...vor(W, 0.6, 1.6), { w: 6, d: 2.6 }, [B], []);
  assert.ok(vier.o.w === 4.2 && !vier.o.wn && vier.o.d === 2.6);
  assert.ok(sechs.o.w < 5 && sechs.o.wn === 6 && sechs.o.wg === sechs.o.w && sechs.B.facts.anbau.schmaler, JSON.stringify([sechs.o.w, sechs.o.wn]));
  // away from the ridge it stands free before the overhang
  const seite = anlegen('anbau-wintergarten', ...vor(W, 0.25, 1.6), { w: 2.2, d: 2 }, [B], []);
  assert.ok(seite.q.F.form !== 'giebel', seite.q.F.form);
});

test('all four kinds take a saddle roof at a gable, ridge under ridge; a wish too wide is taken back and kept in mind', () => {
  const B = haus('bungalow'),
    W = B.W[0];
  for (const T of TYPEN) {
    assert.ok(GBWG.TYPEN.has(T.id), T.id);
    for (const f of [0.5, 0.6, 0.7]) {
      const D = anlegen(T.id, ...vor(W, f, 1.4), {}, [B], []);
      assert.ok(D.q.F.form === 'giebel' && D.B.facts.anbau.form === 'giebel' && D.B.facts.anbau.art === T.anbau, T.id + ' ' + JSON.stringify(D.B.facts.anbau));
      assert.ok(Math.abs(D.o.wirt.first.x) < 0.01 && D.o.d === GBKAT.opts(T.id, {}).d, T.id);
      const w0 = GBKAT.opts(T.id, {}).w;
      assert.ok(D.o.w <= w0 + 1e-9 && (D.o.w > w0 - 0.05 ? !D.o.wn : D.o.wn === w0 && D.o.wg === D.o.w), T.id + ' ' + JSON.stringify([D.o.w, D.o.wn]));
      assert.equal(durchdringt(D, [B]).length, 0, T.id);
    }
    // the choice by hand: free before the overhang
    const F = anlegen(T.id, ...vor(W, 0.6, 1.4), { formw: 'frei' }, [B], []);
    assert.equal(F.q.F.form, 'frei');
  }
  // too narrow for a saddle roof: a small canopy under the verge
  const k = anlegen('anbau-vordach', ...vor(W, 0.6, 1.2), { w: 1.6, d: 1.2 }, [B], []);
  assert.ok(k.q.F.form === 'pult' && k.o.w === 1.6 && /2,4 m/.test(k.q.L.find(q => q.form === 'giebel').grund), JSON.stringify(k.q.L.map(q => [q.form, q.grund])));
});

test('nothing is ever built through a house of today: every kind in every size at every wall of every building, in every place along it', () => {
  let n = 0,
    ohne = 0;
  const formen = {};
  for (const h of HEUTE)
    for (const [i, W] of h.W.entries())
      for (const T of TYPEN)
        for (const o of groessen(T))
          for (const f of VOLL ? [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95] : [0.2, 0.6]) {
            const D = anlegen(T.id, ...vor(W, f, 1.0), o, HEUTE);
            n++;
            // (between two houses that stand too close no wall takes it)
            if (!D) {
              ohne++;
              continue;
            }
            const F = D.q.F,
              X = durchdringt(D, HEUTE, 0.02, halter(D)),
              tag = `${h.key} ${i} ${T.id} ${JSON.stringify(o)} ${f} → ${D.q.H.key} ${F.form} ${D.o.w} × ${D.o.d}: `;
            formen[F.form] = (formen[F.form] || 0) + 1;
            assert.equal(X.length, 0, tag + JSON.stringify(X[0]));
            // built as chosen, with headroom, at the wall or with its joint before it
            assert.equal(D.B.facts.anbau.form, F.form, tag);
            assert.ok(D.B.facts.anbau.licht >= (F.form === 'giebel' ? 1.5 : Math.min(1.95, T.kind === 'haus' ? D.B.o.h : D.B.o.h - 0.14) - 0.021), tag + 'headroom ' + D.B.facts.anbau.licht);
            const W1 = D.q.W,
              rueck = (D.x - W1.a[0]) * W1.n[0] + (D.y - W1.a[1]) * W1.n[1] - D.o.d / 2;
            assert.ok(nah(rueck, F.fuge, 0.012) && (F.form === 'frei' ? F.fuge >= 0.1 + D.B.o.ueb : F.fuge === 0), tag + 'its back ' + rueck + ' joint ' + F.fuge);
          }
  assert.ok(n > 600 && ohne < n * 0.04, n + ' placed, ' + ohne + ' without a wall');
  for (const k of ['pult', 'giebel', 'auf', 'frei']) assert.ok(formen[k] > 5, k + ' ' + JSON.stringify(formen));
});

test('… nor through a planned house, whatever its roof, porch, corners and eaves', () => {
  let n = 0;
  const schlimm = [];
  const VAR = [{}, { dach: 'sattel', first: 'giebel', neig: 40, ueb: 0.5 }, { dach: 'sattel', first: 'traufe', neig: 30, h: 2.6 }, { dach: 'pult', neig: 15 }, { veranda: 1.5 }];
  GBKAT.TYPEN.filter(T => T.kind === 'haus').forEach((T0, k) => {
    for (const g of [VAR[k % 5], VAR[(k + 2) % 5]]) {
      const h = ding(7, T0.id, 3, -2, 200, g);
      h.teile = h.teile.filter(p => p.ph !== 8);
      for (const [i, W] of h.W.entries())
        for (const T of TYPEN)
          for (const o of [groessen(T)[0], groessen(T).at(-1)]) {
            const D = anlegen(T.id, ...vor(W, 0.4, 1.0), o, [h], []);
            n++;
            assert.ok(D, `${T0.id} ${JSON.stringify(g)} ${i} ${T.id}: no wall takes it`);
            // (its door's step lies under the new floor; sills and casings stand up to 5 cm before the wall)
            const X = durchdringt(D, [h], 0.02, halter(D)).filter(e => !(e.von.t === 'box' && e.von.a[5] < 0.15) && !(e.von.m === 'trim' && e.tief < 0.06));
            if (X.length) schlimm.push(`${T0.id} ${JSON.stringify(g)} ${i} ${T.id} ${D.q.F.form}: ${JSON.stringify(X[0])}`);
          }
    }
  });
  assert.ok(n > 500, n + ' placed');
  assert.deepEqual(schlimm.slice(0, 5), [], schlimm.length + ' of ' + n);
});

test('the way of building: what works at a wall comes first, what does not says why; a choice by hand holds where it works', () => {
  const F = (k, i, id, o = {}) => PR.formen(GBKAT.typ(id), GBKAT.opts(id, o), haus(k).W[i], 2, {}),
    von = (L, f) => L.find(q => q.form === f);
  // the bungalow's low eaves: a veranda goes on the roof, a room stands before the overhang
  const V = F('bungalow', 2, 'anbau-veranda'),
    R = F('bungalow', 2, 'anbau-raum');
  assert.ok(von(V, 'auf').geht && !von(V, 'pult').geht && /Stehhöhe|nur 1,/.test(von(V, 'pult').grund) && von(V, 'pult').name === 'Unter der Traufe' && von(V, 'frei').geht, JSON.stringify(V));
  assert.ok(!von(R, 'pult').geht && von(R, 'frei').geht && von(R, 'frei').fuge >= 0.6, JSON.stringify(R));
  // glass, sheet metal, an open side
  assert.ok(/Glas/.test(von(F('greenhouse', 0, 'anbau-vordach'), 'pult').grund) && /Blech/.test(von(F('garage', 0, 'anbau-raum'), 'pult').grund) && /keine feste Wand/.test(von(F('carport', 0, 'anbau-wintergarten'), 'pult').grund));
  // only a gable has room for a saddle roof
  assert.ok(/Giebel/.test(von(F('holzhaus', 1, 'anbau-wintergarten'), 'giebel').grund));
  // chosen by hand: free although it would fit at the wall; a form that does not work there gives way to the best
  const W = haus('holzhaus').W[1],
    frei = anlegen('anbau-raum', ...vor(W, 0.5, 1.3), { formw: 'frei' }, [haus('holzhaus')]),
    von2 = anlegen('anbau-raum', ...vor(W, 0.5, 1.3), {}, [haus('holzhaus')]),
    geht = anlegen('anbau-wintergarten', ...vor(W, 0.5, 1.3), { formw: 'giebel' }, [haus('holzhaus')]);
  assert.ok(frei.q.F.form === 'frei' && von2.q.F.form === 'pult' && geht.q.F.form === 'pult');
  // back from „frei davor“ to the wall: the joint may be wider than the reach of a drag
  const S = haus('bungalow'),
    T = GBKAT.typ('anbau-veranda'),
    o0 = GBKAT.opts('anbau-veranda', { d: 3 }),
    weg = PR.ort(T, Object.assign({}, o0, { formw: 'frei' }), ...vor(S.W[0], 0.6, 1.6), [S], []),
    fern = [weg.x + S.W[0].n[0] * 0.3, weg.y + S.W[0].n[1] * 0.3],
    war = { d: 3, an: 'bungalow', az: weg.az, fuge: weg.F.fuge + 0.3 };
  assert.ok(weg.F.form === 'frei' && weg.F.fuge >= 1);
  assert.equal(PR.ort(T, o0, ...fern, [S], []), null, 'let go there by hand it would stand free');
  assert.equal(PR.ort(T, o0, ...fern, [S], [], war).F.form, 'giebel');
  // the options pass the catalogue, and nothing else does
  const o = GBKAT.opts('anbau-raum', frei.o);
  assert.ok(o.form === 'frei' && o.formw === 'frei' && nah(o.fuge, frei.q.F.fuge) && o.wirt.uk.length > 20);
  assert.equal(GBKAT.opts('anbau-raum', { an: '', form: 'frei', fuge: 0.8, wirt: frei.o.wirt }).form, undefined);
  assert.equal(GBKAT.opts('anbau-raum', { an: 'holzhaus', form: 'auf' }).form, undefined);
  assert.equal(GBKAT.opts('anbau-vordach', { an: 'holzhaus', form: 'auf', traufe: 2, aufz: 2.5 }).form, 'auf');
});

test('laid anew again and again: the size it was wished with stays in mind, a size set by hand holds, nothing creeps', () => {
  const B = haus('bungalow'),
    S = B.W[0],
    T = B.W[2],
    // (as gbau/gb_modus.js anbauten() and setze() do it)
    kurz = (typ, o) => {
      const f = GBKAT.opts(typ, o),
        D = GBKAT.typ(typ).def;
      return Object.fromEntries(Object.entries(f).filter(([k, v]) => v !== D[k]));
    },
    legen = (it, x = it.x, y = it.y) => {
      const o = PR.wunsch(it),
        q = PR.ort(GBKAT.typ(it.typ), o, x, y, [B], [], { d: GBKAT.opts(it.typ, it.o).d, an: it.o.an, az: it.az, fuge: it.o.fuge }),
        r2 = v => Math.round(v * 100) / 100;
      it.o = kurz(it.typ, PR.umgelegt(it.typ, it.o, q && PR.optionen(q, o)));
      Object.assign(it, q ? { x: r2(q.x), y: r2(q.y), az: r2(q.az) } : { x, y });
      const v = GBKAT.opts(it.typ, it.o);
      return [v.form || '', v.w, v.d];
    },
    setze = (it, v) => {
      it.o = kurz(it.typ, Object.assign({}, it.o, v));
      return legen(it);
    },
    it = { id: 5, typ: 'anbau-wintergarten', az: 270, o: { wa: true } };
  const neu = legen(it, ...vor(S, 0.55, 1.6)),
    wo = [it.x, it.y];
  assert.ok(neu[0] === 'giebel' && neu[1] > 4 && neu[2] === 3.1, neu.join());
  for (let i = 0; i < 4; i++) assert.deepEqual(legen(it), neu);
  assert.deepEqual([it.x, it.y], wo, 'no creeping');
  // to the eaves' side and back: its own size again
  assert.deepEqual(legen(it, ...vor(T, 0.5, 1.9)), ['frei', 3.6, 2.6]);
  assert.deepEqual(legen(it, ...vor(S, 0.55, 1.6)), neu);
  // by hand: the catalogue's middle size, too wide, narrower, deeper; free and back
  assert.deepEqual(setze(it, { w: 3.6, d: 2.6 }), ['giebel', 3.6, 2.6]);
  assert.deepEqual(setze(it, { w: 6 }), ['giebel', neu[1], 2.6]);
  assert.equal(it.o.wn, 6);
  assert.deepEqual(setze(it, { w: 3 }), ['giebel', 3, 2.6]);
  assert.deepEqual(setze(it, { d: 4 }), ['giebel', 3, 4]);
  assert.deepEqual(setze(it, { formw: 'frei' }), ['frei', 3, 4]);
  assert.deepEqual(setze(it, { formw: null }), ['giebel', 3, 4]);
  // a veranda too wide for the gable: narrower there, as wished again on the roof
  const v = { id: 6, typ: 'anbau-veranda', az: 270, o: { w: 4.4 } },
    g = legen(v, ...vor(S, 0.6, 1.6));
  assert.ok(g[0] === 'giebel' && g[1] < 4.4 && v.o.wn === 4.4, g.join());
  assert.deepEqual(legen(v, ...vor(T, 0.5, 1.6)), ['auf', 4.4, 2.4]);
  // dragged into the open it stands free, as wished
  assert.deepEqual(legen(v, ...vor(T, 0.5, 9)), ['', 4.4, 2.4]);
  assert.ok(!v.o.an && !v.o.wirt && !v.o.wn);
});

test('a door of the house: the joint before it leaves room for its leaf, no side wall ends in front of it, it leads into the room', () => {
  // the wooden house's only door is in its north wall
  const W = haus('holzhaus').W[2],
    D = anlegen('anbau-raum', ...vor(W, 0.5, 1.3), {}, [haus('holzhaus')], []);
  assert.ok(D.q.F.form === 'frei' && D.q.F.fuge >= 1 - 1e-9, JSON.stringify([D.q.F.form, D.q.F.fuge]));
  // a planned house with its door in the front: every room set before that wall takes the door in whole or leaves it out whole
  for (const x of [-0.9, -0.4, 0, 0.5, 1]) {
    const h = ding(7, 'laube', 0, 0, 200, { h: 2.6, dach: 'pult', neig: 15 }),
      V = h.W[0],
      m = 0.5 + x / Math.hypot(V.b[0] - V.a[0], V.b[1] - V.a[1]),
      q = anlegen('anbau-raum', ...vor(V, m, 1.2), { w: 1.8, d: 1.5 }, [h], []),
      T = V.oeff.find(e => e.tuer);
    if (q.q.F.form !== 'pult') continue;
    for (const s of [-1, 1]) {
      const k = q.q.F.s + (s * q.o.w) / 2;
      assert.ok(k < T.a - 0.02 || k > T.b + 0.02, `side wall at ${k}, door ${T.a} … ${T.b}`);
    }
  }
});

test('how fast: a place is found in a few milliseconds once the walls are measured', () => {
  const T = GBKAT.typ('anbau-veranda'),
    o = GBKAT.opts('anbau-veranda', {}),
    W = haus('bungalow').W[2],
    t0 = performance.now();
  for (let i = 0; i < 40; i++) PR.ort(T, o, ...vor(W, 0.3 + i * 0.01, 1.4), HEUTE, []);
  const ms = (performance.now() - t0) / 40;
  assert.ok(ms < 25, ms.toFixed(1) + ' ms');
});
