// planer: what the 3D garden leaves for its card on the shelf (src/grund/ablage/riss_plan.js): the plan as flat outlines and crowns
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { RISSPLAN } from '../../src/grund/ablage/riss_plan.js';

// the library of things and plants as the program answers (GBAU.built, GPMODEL): only what is asked here
const BAUTEN = {
    laube: { foot: { hx: 1.5, hy: 1, ver: 0.5 }, facts: { geschlossen: true } },
    pergola: { foot: { hx: 2, hy: 1.5, ver: 0 }, facts: {} },
    gartenbank: { foot: { hx: 0.8, hy: 0.3, ver: 0 }, facts: { klein: true } },
    holzdeck: { foot: { hx: 2, hy: 1.5, ver: 0 }, facts: { klein: true, terrasse: true } },
    wiese: { foot: { hx: 3, hy: 2, ver: 0 }, facts: { flaeche: true } },
    teich: { foot: { hx: 3, hy: 2, ver: 0 }, facts: { flaeche: true } },
    hecke: { foot: { hx: 3, hy: 0.4, ver: 0 }, facts: { flaeche: true, linie: true } },
  },
  hilf = {
    bau: it => BAUTEN[it.typ] || null,
    pflanze: q =>
      ({
        apfel: { art: 'baum', d: 5.04 },
        johannisbeere: { art: 'strauch', d: 1.5 },
        salbei: { art: 'staude', d: 0.6 },
      })[q.id] || null,
  },
  ding = (typ, o = {}) => ({ id: 1, typ, x: 10, y: 5, az: 0, o: {}, ...o }),
  flaeche = ([, ...Z]) => {
    let a = 0;
    for (let i = 0; i < Z.length; i += 2) {
      const j = (i + 2) % Z.length;
      a += Z[i] * Z[j + 1] - Z[j] * Z[i + 1];
    }
    return Math.abs(a / 2);
  };

test('free shapes: a bed as it was drawn, a path as wide as it is, in fewer points', () => {
  const bed = { zu: true, p: [[-2, -1], [2, -1], [2, 1], [-2, 1]] }, // prettier-ignore
    weg = { p: [[0, 0], [0, 10]], b: 1.2 }, // prettier-ignore
    [b, w] = RISSPLAN.formen(
      { items: [ding('beet-frei', { o: { f: bed } }), ding('weg-frei', { o: { f: weg } })] },
      hilf
    );
  assert.equal(b[0], 'beet');
  assert.equal(w[0], 'weg');
  for (const [q, f] of [
    [b, bed],
    [w, weg],
  ]) {
    // prettier-ignore
    const P = GBFORM.umriss(f, { q: 0.25 }),
      a = GBFORM.inhalt(P);
    assert.ok(Math.abs(flaeche(q) - a) < 0.06 * a, `${q[0]}: ${flaeche(q)} of ${a} m²`);
    assert.ok(q.length / 2 < P.length, 'fewer points');
  }
  assert.ok(
    [...b, ...w].every(v => typeof v === 'string' || Math.round(v * 10) / 10 === v),
    'to ten centimetres'
  );
});

test('steps of their own are a way on the small plan; in a way that is there it is drawn already', () => {
  const f = { p: [[0, 0], [0, 6]], b: 1.2 }, // prettier-ignore
    allein = ding('boden-stufen', { id: 2, o: { f } }),
    imWeg = ding('boden-stufen', { id: 3, o: { f, fuer: { id: 4, typ: 'weg-frei' } } }),
    F = RISSPLAN.formen({ items: [allein, ding('weg-frei', { id: 4, o: { f } }), imWeg] }, hilf);
  assert.deepEqual(
    F.map(q => q[0]),
    ['weg', 'weg']
  );
});
test('things stand where they stand and turned as they are: houses, open roofs, terraces, small things, hedges', () => {
  const f = (typ, az = 0) => RISSPLAN.formen({ items: [ding(typ, { az })] }, hilf)[0];
  assert.equal(f('laube')[0], 'haus');
  assert.equal(f('pergola')[0], 'laube');
  assert.equal(f('holzdeck')[0], 'terrasse');
  assert.equal(f('gartenbank')[0], 'ding');
  assert.equal(f('wiese')[0], 'wiese');
  assert.equal(f('teich')[0], 'wasser');
  assert.equal(f('hecke')[0], 'hecke');
  const kasten = ([, ...Z]) =>
    [0, 1].map(k => Z.filter((_, i) => i % 2 === k)).map(L => [Math.min(...L), Math.max(...L)]);
  // (its length runs along az, gb_form.js: 0 to the north, 90 to the east)
  assert.deepEqual(kasten(f('hecke', 0)).map(([a, b]) => +(b - a).toFixed(1)), [0.8, 6]); // prettier-ignore
  assert.deepEqual(kasten(f('hecke', 90)).map(([a, b]) => +(b - a).toFixed(1)), [6, 0.8]); // prettier-ignore
});

test('plants: trees, shrubs and flowers with their crowns; what nobody knows stays out', () => {
  assert.deepEqual(
    RISSPLAN.formen({ pflanzen: [{ id: 'apfel', x: 3.14, y: -2 }, { id: 'johannisbeere', x: 1, y: 1 }, { id: 'salbei', x: 0, y: 0 }, { id: 'nichts', x: 0, y: 0 }] }, hilf), // prettier-ignore
    [
      ['baum', 3.1, -2, 5],
      ['strauch', 1, 1, 1.5],
      ['staude', 0, 0, 0.6],
    ]
  );
  assert.deepEqual(RISSPLAN.formen({}, hilf), []);
  assert.deepEqual(RISSPLAN.formen({ items: [ding('gibtsnicht')] }, hilf), []);
});

test('a garden full of things stays small in the store: the big ones first', () => {
  const pflanzen = Array.from({ length: 3000 }, (_, i) => ({ id: i % 50 ? 'salbei' : 'apfel', x: i % 40, y: i / 100 })),
    L = RISSPLAN.formen({ pflanzen, items: [ding('laube')] }, hilf),
    t = RISSPLAN.text(L);
  assert.ok(t.length < 16000, String(t.length));
  assert.equal(L.filter(q => q[0] === 'baum').length, 60);
  assert.ok(L.some(q => q[0] === 'haus'));
  assert.deepEqual(JSON.parse(t), { v: 1, L });
});

// ---------------- a garden that came in a link: nobody has opened it in 3D here, the drawing comes from the plan itself ----------------
const lager = (items, pflanzen = []) => ({
  'gbau-v1': JSON.stringify({ v: 1, items }),
  'gplan-v1': JSON.stringify({ v: 1, items: pflanzen }),
});

test('straight from the plan: the same shapes as the 3D garden leaves for what was drawn or has a size', () => {
  const bett = { zu: true, p: [[-2, -1], [2, -1], [2, 1], [-2, 1]] }, // prettier-ignore
    items = [
      ding('beet-frei', { o: { f: bett } }),
      ding('weg-frei', { o: { f: { p: [[0, 0], [0, 10]], b: 1.2 } } }), // prettier-ignore
      ding('laube', { o: { w: 3, d: 2 }, az: 30 }),
      ding('holzdeck', { o: { w: 4, d: 3 } }),
      ding('hecke', { o: { w: 6, d: 0.8 }, az: 90 }),
    ],
    wie = it => (it.typ === 'laube' ? { ...hilf.bau(it), foot: { hx: 1.5, hy: 1, ver: 0 } } : hilf.bau(it));
  assert.deepEqual(RISSPLAN.ausPlan(lager(items)), RISSPLAN.formen({ items }, { ...hilf, bau: wie }));
});

test('straight from the plan: what a thing is, by its name', () => {
  const art = (typ, o) => (RISSPLAN.ausPlan(lager([ding(typ, { o })]))[0] || [])[0];
  for (const [typ, was] of [
    ['gartenhaus', 'haus'],
    ['sauna', 'haus'],
    ['pergola', 'laube'],
    ['holzdeck', 'terrasse'],
    ['staketenzaun', 'zaun'],
    ['gartenbank', 'ding'],
    ['feuerschale', 'ding'],
    ['teich', 'wasser'],
    ['hochbeet', 'beet'],
    ['leitung', undefined], // (lies in the ground)
  ])
    assert.equal(art(typ), was, typ);
  const L = RISSPLAN.ausPlan(lager([], [{ id: 'apfel', x: 1, y: 2 }, { id: 'salbei', x: 3, y: 4 }])); // prettier-ignore
  assert.deepEqual(L, [['baum', 1, 2, 5], ['staude', 3, 4, 1]]); // prettier-ignore
});

test('straight from the plan: a link may come from anybody – only plain numbers of a sensible size get through', () => {
  assert.deepEqual(RISSPLAN.ausPlan({}), []);
  for (const t of ['', 'null', '7', '[]', '{"items":5}', '{"items":[null,1,"x",[]]}', '{"items":{"length":3}}', '{'])
    assert.deepEqual(RISSPLAN.ausPlan({ 'gbau-v1': t, 'gplan-v1': t }), [], t);
  const quer = [
    { typ: 'laube' },
    { typ: 'laube', x: '1', y: {} },
    { typ: 'laube', x: 1e9, y: 0 },
    { typ: { toString: 'x' }, x: 1, y: 1 },
    { x: 1, y: 1 },
    ding('__proto__', { o: { f: { p: 'x' } } }),
    ding('beet-frei', { o: { f: { zu: true, p: Array(1e5).fill([0, 0]) } } }),
    ding('laube', { o: { w: 1e9, d: -4 }, az: 'schief' }),
    ding('<img onerror=1>', { o: { w: '3', d: null } }),
  ];
  const L = RISSPLAN.ausPlan(
    lager(quer, [
      { id: 3, x: 1, y: 1 },
      { id: 'apfel', x: null, y: 1 },
    ])
  );
  for (const q of L) {
    assert.match(q[0], /^[a-z]+$/);
    assert.ok(
      q.slice(1).every(v => Number.isFinite(v) && Math.abs(v) < 100),
      JSON.stringify(q)
    );
  }
  const viel = RISSPLAN.ausPlan(lager(Array(1e5).fill(ding('laube')), Array(1e5).fill({ id: 'salbei', x: 1, y: 1 })));
  assert.ok(viel.length <= 4000, String(viel.length));
});
