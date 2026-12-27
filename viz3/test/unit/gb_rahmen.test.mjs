// lage (22.12.2026): saved plans in the garden's two frames (gbau/gb_rahmen.js) – there and back, nothing lost, what is only an offset is only turned
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GBRAHMEN as R } from '../../src/gbau/gb_rahmen.js';
import { GBMASSE } from '../../src/gbau/gb_masse.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { GPSUN } from '../../src/gplan/gplan_sun.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GGGRIFFREIN as RN } from '../../src/gg/gg_griff_rein.js';
import { GGAR } from '../../src/gg/gg_ansicht_rein.js';

// the turn as the program has it (the numbers stand in core/gartenrahmen.js only)
globalThis.location = { search: '?lage=echt' };
globalThis.window = globalThis.window || {};
const src = readFileSync(new URL('../../src/core/gartenrahmen.js', import.meta.url), 'utf8');
const three = new URL('../../node_modules/three/build/three.module.js', import.meta.url).href;
const { LAGE: AN } = await import('data:text/javascript,' + encodeURIComponent(src.replace("from 'three'", `from '${three}'`)));
const AUS = { an: false, PHI: 0, D: AN.D, C: AN.D };
const kopie = v => JSON.parse(JSON.stringify(v));
const near = (a, b, e = 2e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

const PLAN = {
  v: 1,
  nid: 4,
  items: [
    { id: 1, typ: 'laube', x: 3.4, y: -20.1, az: 270, o: { w: 3, farbe: 'rot' } },
    { id: 2, typ: 'zaun', x: 0.1234, y: 7.0005, az: 12.35, o: {} },
  ],
  best: { bungalow: { dx: 1.5, dy: -2, da: 15, weg: false }, garage: { dx: 0, dy: 0, da: 0, weg: true }, baeume: [3, 7], umbau: { bungalow: { farbe: 'gruen' } } },
  entw: {
    cur: 'B',
    rest: { A: { items: [{ id: 1, typ: 'teich', x: -2, y: 9, az: 0, o: {} }], nid: 2, best: { 'h:tisch': { dx: 0.5, dy: 0.25, da: -30, weg: false } }, pfl: [{ id: 'apfel', x: 4.05, y: -3.15, jahr: 2027 }] } },
    namen: { A: 'Teich' },
  },
};
const GP = { v: 2, items: [{ id: 'apfel', x: 4.05, y: -3.15, jahr: 2026, st: 'geplant' }], kuebel: [{ k: 'a', id: 'apfel', loc: 'boden', x: 5, y: 5 }, { k: 'b', id: 'apfel', loc: 'boden', x: 1432.5, y: -880 }, { k: 'c', id: 'apfel', loc: 'auto' }], show: true };
const SITE = {
  v: 1,
  bld: { holzhaus: { dx: 2, dy: 0, da: 10 } },
  fences: [{ kind: 'mesh', pts: [[1, 2], [3.25, -4]], gate: 1.2 }],
  heute: { baum: [[7.8, -5.7, 1, 0], [1, 2, 0, 3, 8, 3.2, 1], ['neu', 0, 4, 5, 'apple', 5, 2.6], ['nr', 2]], ding: { tisch: { dx: 1, dy: 1, da: 5 }, 'bau:garage': { weg: true } } },
};

test('a plan from before is read as it is while the garden stands as drawn', () => {
  for (const [f, v] of [[R.plan, PLAN], [R.pflanzen, GP], [R.lageplan, SITE]]) assert.equal(f(v, AUS), v);
  assert.deepEqual(R.marke(AUS), {});
  assert.equal(R.wandler(PLAN, AUS), null);
});

test('read with the garden at its real place: points and headings go with it, the mark says so, the plan given is not touched', () => {
  const vor = kopie(PLAN),
    n = R.plan(PLAN, AN);
  assert.deepEqual(PLAN, vor);
  assert.equal(n.rahmen, 2);
  assert.deepEqual(n.lage, { phi: AN.PHI, d: AN.D, c: AN.C, w: [0, 0] });
  const it = n.items[0],
    p = AN.nach(3.4, -20.1);
  near(it.x, p[0]);
  near(it.y, p[1]);
  near(it.az, AN.az(270));
  assert.deepEqual(it.o, PLAN.items[0].o);
  // the drafts that wait, with their plants
  const q = AN.nach(4.05, -3.15);
  near(n.entw.rest.A.pfl[0].x, q[0]);
  near(n.entw.rest.A.pfl[0].y, q[1]);
  assert.equal(n.entw.rest.A.pfl[0].jahr, 2027);
  assert.equal(n.entw.cur, 'B');
  assert.deepEqual(n.entw.namen, { A: 'Teich' });
  // once more: nothing to do any longer
  assert.equal(R.plan(n, AN), n);
});

test('a pure offset is only turned, its own turn stays; what is taken away, felled, painted stays', () => {
  const b = R.plan(PLAN, AN).best,
    o = AN.nach(2, 2),
    p = AN.nach(3.5, 0);
  near(b.bungalow.dx, p[0] - o[0]);
  near(b.bungalow.dy, p[1] - o[1]);
  near(Math.hypot(b.bungalow.dx, b.bungalow.dy), Math.hypot(1.5, -2));
  assert.equal(b.bungalow.da, 15);
  assert.deepEqual(b.garage, { dx: 0, dy: 0, da: 0, weg: true });
  assert.deepEqual(b.baeume, [3, 7]);
  assert.deepEqual(b.umbau, PLAN.best.umbau);
  // a building moved by an offset stands where the point it stood on goes
  const c0 = [10, 8],
    c1 = AN.nach(c0[0] + 1.5, c0[1] - 2),
    c = AN.nach(...c0);
  near(c[0] + b.bungalow.dx, c1[0]);
  near(c[1] + b.bungalow.dy, c1[1]);
});

test('there and back gives the very same plan – as often as one likes', () => {
  for (const [f, v] of [[R.plan, PLAN], [R.pflanzen, GP], [R.lageplan, SITE]]) {
    let x = v;
    for (let i = 0; i < 6; i++) {
      x = f(x, AN);
      assert.equal(x.rahmen, 2);
      // (kept as text in between, as the browser does)
      x = f(kopie(x), AUS);
      assert.deepEqual(x, v);
      assert.ok(!('rahmen' in x) && !('lage' in x));
    }
  }
});

test('the plan of the site: fences, trees put right and added, small things', () => {
  const n = R.lageplan(SITE, AN),
    p = AN.nach(3.25, -4);
  near(n.fences[0].pts[1][0], p[0]);
  near(n.fences[0].pts[1][1], p[1]);
  assert.equal(n.fences[0].gate, 1.2);
  const t = AN.nach(7.8, -5.7),
    [x0, y0, dx, dy] = n.heute.baum[0];
  near(x0, t[0]);
  near(y0, t[1]);
  near(Math.hypot(dx, dy), 1);
  const z = AN.nach(8.8, -5.7);
  near(x0 + dx, z[0]);
  near(y0 + dy, z[1]);
  assert.deepEqual(n.heute.baum[1].slice(4), [8, 3.2, 1]);
  const neu = AN.nach(4, 5);
  near(n.heute.baum[2][2], neu[0]);
  assert.deepEqual(n.heute.baum[2].slice(4), ['apple', 5, 2.6]);
  assert.deepEqual(n.heute.baum[3], ['nr', 2]);
  assert.deepEqual(n.heute.ding['bau:garage'], { weg: true });
  // null: a plan without a list of fences keeps none
  assert.equal(R.lageplan({ v: 1, bld: {}, fences: null }, AN).fences, null);
});

test('v27: what stands round the garden does not turn with it – a measured tree, a neighbour’s building, a house of the village; a shrub of the hedge does', () => {
  const st = {
    v: 1,
    heute: {
      baum: [['fern', -50.4, -19.7, 5, 3, 0, 0, 0], ['strauch', 12.28, 15.97, 1, 0, 0, 0, 0], ['strauch', 'x']],
      ding: { 'nb-werkstatt': { dx: 2, dy: 0, da: 5 }, 'haus:12': { dx: 0, dy: 1, da: 0, weg: true }, bank: { dx: 1, dy: 0, da: 0 } },
    },
  };
  const w = kopie(st),
    n = R.lageplan(st, AN);
  assert.deepEqual(st, w, 'the plan given is not touched');
  assert.deepEqual(n.heute.baum[0], st.heute.baum[0]);
  const s = n.heute.baum[1],
    p = AN.nach(12.28, 15.97);
  near(s[1], p[0], 1e-4);
  near(s[2], p[1], 1e-4);
  near(Math.hypot(s[3], s[4]), 1, 1e-4);
  assert.ok(Math.abs(s[4]) > 0.3, 'its way turned');
  assert.deepEqual([s[0], ...s.slice(5)], ['strauch', 0, 0, 0]);
  assert.deepEqual(n.heute.baum[2], ['strauch', 'x']);
  assert.deepEqual(n.heute.ding['nb-werkstatt'], st.heute.ding['nb-werkstatt']);
  assert.deepEqual(n.heute.ding['haus:12'], st.heute.ding['haus:12']);
  assert.ok(Math.abs(n.heute.ding.bank.dy) > 0.3, 'the bench’s way turned');
  assert.deepEqual(R.lageplan(n, AUS).heute.ding['nb-werkstatt'], st.heute.ding['nb-werkstatt']);
});
test('a house put right counts where it was put right: the garden’s two places keep their own (V22g)', () => {
  const vor = kopie(SITE),
    n = R.lageplan(SITE, AN);
  assert.deepEqual(SITE, vor);
  assert.deepEqual(n.bld, {}); // measured at the real place: what was moved in the drawing says nothing here
  assert.deepEqual(n.bldAnders, SITE.bld); // … and is not lost
  const da = { ...kopie(n), bld: { bungalow: { dx: 0.3, dy: -0.1, da: 1 } } }; // put right at the real place
  const z = R.lageplan(da, AUS);
  assert.deepEqual(z.bld, SITE.bld);
  assert.deepEqual(z.bldAnders, da.bld);
  assert.deepEqual(R.lageplan(z, AN).bld, da.bld);
  // from one measuring of the real place to the next it is an offset that turns along
  const neu = { ...AN, an: true, PHI: AN.PHI + 1 },
    m = R.lageplan(da, neu);
  near(Math.hypot(m.bld.bungalow.dx, m.bld.bungalow.dy), Math.hypot(0.3, 0.1), 1e-5);
  assert.deepEqual(m.bldAnders, SITE.bld);
});

test('a pot at the nursery stays at the nursery, one in the garden goes with it', () => {
  const n = R.pflanzen(GP, AN);
  near(n.kuebel[0].x, AN.nach(5, 5)[0]);
  assert.deepEqual(n.kuebel[1], GP.kuebel[1]);
  assert.deepEqual(n.kuebel[2], GP.kuebel[2]);
});

test('the plan code and the published plan: the site’s own mark counts, else the state’s', () => {
  const alt = { v: 1, ts: 5, variant: 'B', site: kopie(SITE), layout: { v: 1, moved: { stuhl: { x: 1, y: 2, z: 0, rot: 90 } } } },
    n = R.ganz(alt, AN);
  assert.equal(n.rahmen, 2);
  assert.equal(n.site.rahmen, 2);
  assert.deepEqual(R.lageplan(SITE, AN), n.site);
  // the furniture keeps the drawing's coordinates whatever way the garden lies (pavilion/plan.js)
  assert.deepEqual(n.layout, alt.layout);
  assert.deepEqual(R.ganz(n, AUS), alt);
  assert.equal(R.ganz(n, AN), n);
  assert.equal(R.ganz(alt, AUS), alt);
});

test('a file of drafts', () => {
  const f = { art: 'pavillon-ratscher-entwurf', v: 1, ts: 1, entwuerfe: [{ k: 'A', name: 'x', items: PLAN.items, pflanzen: PLAN.entw.rest.A.pfl, best: PLAN.best }] },
    n = R.datei(f, AN);
  near(n.entwuerfe[0].items[0].x, AN.nach(3.4, -20.1)[0]);
  near(n.entwuerfe[0].pflanzen[0].x, AN.nach(4.05, -3.15)[0]);
  assert.deepEqual(R.datei(kopie(n), AUS), f);
});

test('measured anew: a plan saved with another turn comes to the new place', () => {
  const alt = { an: true, PHI: -20, D: [2, 2], C: [1, 1] },
    x = R.plan(PLAN, alt),
    n = R.plan(x, AN);
  assert.deepEqual(R.plan(PLAN, AN).items.map(i => [i.x.toFixed(4), i.y.toFixed(4), i.az.toFixed(4)]), n.items.map(i => [i.x.toFixed(4), i.y.toFixed(4), i.az.toFixed(4)]));
  assert.deepEqual(n.lage, { phi: AN.PHI, d: AN.D, c: AN.C, w: [0, 0] });
  assert.deepEqual(R.plan(n, AUS), PLAN);
});

test('broken plans are handed on, not thrown at', () => {
  for (const v of [null, 3, 'x', [], {}, { items: 3 }, { items: [null, { x: 'a' }], best: 5, entw: { rest: null } }, { fences: [3, { pts: [1, null] }], heute: { baum: [3, [1]], ding: 4 } }])
    for (const f of [R.plan, R.pflanzen, R.lageplan, R.ganz, R.datei]) f(v, AN);
  // a mark without its numbers: where the turn is off nobody knows it – left alone, not guessed
  const m = { rahmen: 2, items: [{ x: 1, y: 2, az: 0 }] };
  assert.equal(R.plan(m, AUS), m);
  assert.equal(R.plan(m, AN), m);
});

test('steps of 15° and whole degrees run along the garden, a line square to it too', () => {
  const achse = AN.az(0),
    a = { id: 1, typ: 'gartenbank', x: 0, y: 0, az: achse, o: {} };
  near(GBMASSE.rasteWinkel(a, 60, [a], { boundary: [], buildings: [], achse }).az, achse + 30, 1e-4);
  assert.equal(GBMASSE.rasteWinkel(a, 60, [a], { boundary: [], buildings: [] }).az, 60);
  assert.deepEqual([RN.azAus([0, 0], [1, 1]), RN.winkelText(90)], [135, 'nach Osten']);
  RN.achse = achse;
  try {
    near(RN.azAus([0, 0], [1, 1]), achse + 105, 1e-4);
    near(RN.pflockPunkt([0.4, 5], [0, 0], { tolW: 25 }).az, achse, 1e-4);
    near(RN.linie([0, 0], [0.1, 6], [1, 4])[0].az, achse - 23, 1e-4);
    assert.equal(RN.winkelText(AN.az(90)), 'nach Osten');
  } finally {
    RN.achse = 0;
  }
});

test('words for directions and the sun: true ones, in the world’s coordinates and in the drawing’s', () => {
  const h = az => GBREGELN.dirName(GBREGELN.frontDeg({ az })),
    s0 = GPSUN.sun(2026, 6, 21, 12);
  assert.equal(h(90), 'Norden');
  try {
    // the world: its axes lie 2.99° beside true north – a wall along the garden still looks „nach Norden“, not „nach Nordosten“
    GPSUN.nord = 2.99;
    assert.deepEqual([0, 90, 180, 270].map(a => h(AN.az(a))), ['Westen', 'Norden', 'Osten', 'Süden']);
    near(GPSUN.sun(2026, 6, 21, 12).az, s0.az + 2.99, 1e-9);
    // the drawing: north lies 20.5° left of its „up“
    GPSUN.nord = 2.99 - AN.az(0);
    assert.deepEqual([0, 90, 180, 270].map(h), ['Westen', 'Norden', 'Osten', 'Süden']);
    near(AN.az(GPSUN.sun(2026, 6, 21, 12).az), s0.az + 2.99, 1e-9);
    near(GPSUN.wahr(GPSUN.sun(2026, 6, 21, 12).az), s0.az, 1e-9);
  } finally {
    GPSUN.nord = 0;
  }
  // a plant keeps its seed (its size) when the garden is turned
  const p = { id: 'apfel', x: 4.25, y: -3.15 },
    seed = GPMODEL.seedOf(p),
    [x, y] = AN.nach(p.x, p.y);
  GPMODEL.saat = AN.zurueck;
  try {
    assert.equal(GPMODEL.seedOf({ id: 'apfel', x: +x.toFixed(6), y: +y.toFixed(6) }), seed);
  } finally {
    GPMODEL.saat = null;
  }
  assert.equal(GPMODEL.seedOf(p), seed);
});

test('the garden’s frame for the views: along its own axes, its middle where it lies', () => {
  const G = [[-10, -40], [14, -40], [14, 20], [-10, 20]],
    g0 = GGAR.rahmen(G),
    g = GGAR.rahmen(G.map(p => AN.nach(...p)), AN),
    p0 = GGAR.planGanz(g0, 1200, 800, { l: 300, r: 100 }),
    p = GGAR.planGanz(g, 1200, 800, { l: 300, r: 100 }),
    q = AN.nach(p0.tx, p0.ty);
  near(g.w, g0.w);
  near(g.h, g0.h);
  near(g.cx, AN.nach(g0.cx, g0.cy)[0]);
  near(p.tx, q[0]);
  near(p.ty, q[1]);
  near(p.th, p0.th);
  const M = GGAR.miniMass(g, 150, 262),
    M0 = GGAR.miniMass(g0, 150, 262),
    a = M.zu(...AN.nach(3, 4)),
    b = M0.zu(3, 4);
  near(a[0], b[0]);
  near(a[1], b[1]);
  near(M.von(...a)[0], AN.nach(3, 4)[0]);
});

// ---- v51 (Falko, 27.12.2026: „… steht die alte werkstatt auch nicht dort wo sie heute eigentlich steht (am südzaun)“): from 22.12. to 27.12.2026 the planner had today's workshop
// 12 m towards the gate; plans saved in those days say so by having no `w` in their mark
const DAMALS = { rahmen: 2, lage: { phi: AN.PHI, d: [...AN.D], c: [...AN.C] } };
const nachVorn = AN.nach(0, 12).map((v, i) => v - AN.nach(0, 0)[i]);
const an = (x, y) => (p => ({ x: p[0], y: p[1] }))(AN.nach(x, y));

test('v51: where the program has the workshop now is what the mark says', () => {
  const site = JSON.parse(readFileSync(new URL('../../site.json', import.meta.url), 'utf8'));
  assert.deepEqual(site.echt.werkstatt || [0, 0], R.marke(AN).lage.w);
});

test('v51: a workshop left alone goes to the fence, its machines with it, and what was set up round it for the production', () => {
  const v = {
      v: 1,
      ...DAMALS,
      items: [
        { id: 1, typ: 'fert-oeltisch', ...an(-7, -22), az: 90, o: {} }, // in the yard of then
        { id: 2, typ: 'gartenbank', ...an(-6, -21), az: 90, o: {} }, // a bench beside it stays where it was put
        { id: 3, typ: 'ws-trockenregal', ...an(2.8, 3), az: 90, o: {} }, // in the garage on the slab
      ],
      best: { 'h:ws-saege': { dx: 0.5, dy: 0.25, da: 90, weg: false } },
    },
    vor = kopie(v),
    n = R.plan(v, AN);
  assert.deepEqual(v, vor);
  assert.deepEqual(n.lage.w, [0, 0]);
  assert.deepEqual(n.best, v.best);
  near(n.items[0].x, an(-7, -34).x, 3e-6);
  near(n.items[0].y, an(-7, -34).y, 3e-6);
  for (const i of [1, 2]) for (const k of ['x', 'y']) near(n.items[i][k], v.items[i][k]);
  assert.equal(R.plan(n, AN), n); // once is enough
});

test('v51: a workshop a draft has moved, or taken down for a hall, stays where it was put, with the machines in the hall', () => {
  for (const c of [{ dx: 0, dy: 0, da: 0, weg: true }, { dx: 1.2, dy: -3.4, da: 0, weg: false }, { weg: true }]) {
    const v = { v: 1, ...DAMALS, items: [{ id: 1, typ: 'fert-oeltisch', ...an(-7, -22), az: 90, o: {} }], best: { werkstatt: c, 'h:ws-saege': { dx: 3, dy: -9, da: 0, weg: false } } },
      n = R.plan(v, AN);
    near(n.best.werkstatt.dx, (c.dx || 0) + nachVorn[0], 3e-6);
    near(n.best.werkstatt.dy, (c.dy || 0) + nachVorn[1], 3e-6);
    assert.equal(n.best.werkstatt.weg, c.weg);
    assert.deepEqual(n.best['h:ws-saege'], v.best['h:ws-saege']);
    for (const k of ['x', 'y']) near(n.items[0][k], v.items[0][k]);
  }
});

test('v51: put right by hand in the plan of the site it stays there too; files, links and stores without a mark', () => {
  const s = R.lageplan({ v: 1, ...DAMALS, bld: { werkstatt: { dx: -4.8, dy: -11, da: 0 }, bungalow: { dx: 1, dy: 0, da: 3 } }, fences: null }, AN);
  near(s.bld.werkstatt.dx, -4.8 + nachVorn[0], 3e-6);
  near(s.bld.werkstatt.dy, -11 + nachVorn[1], 3e-6);
  assert.deepEqual(s.bld.bungalow, { dx: 1, dy: 0, da: 3 });
  const d = R.datei({ art: 'x', ...DAMALS, entwuerfe: [{ name: 'A', items: [], best: { werkstatt: { dx: 0, dy: 0, da: 0, weg: true } } }] }, AN);
  near(d.entwuerfe[0].best.werkstatt.dy, nachVorn[1], 3e-6);
  const b = { werkstatt: { dx: 0, dy: 0, da: 0, weg: true }, garage: { dx: 1, dy: 2, da: 0 } };
  near(R.werkstatt(b, AN).werkstatt.dy, nachVorn[1], 3e-6);
  assert.deepEqual(R.werkstatt(b, AN).garage, b.garage);
  assert.equal(R.werkstatt({ garage: b.garage }, AN).werkstatt, undefined);
  assert.equal(R.werkstatt(b, AUS), b);
});

test('v51: read in the drawing a plan of those days has its workshop where it stood, and comes back to the same place', () => {
  const v = { v: 1, ...DAMALS, items: [], best: { werkstatt: { dx: 0, dy: 0, da: 0, weg: true } } },
    z = R.plan(v, AUS);
  near(z.best.werkstatt.dx, 0, 1e-4);
  near(z.best.werkstatt.dy, 12, 1e-4);
  const n = R.plan(z, AN),
    m = R.plan(v, AN);
  for (const k of ['dx', 'dy']) near(n.best.werkstatt[k], m.best.werkstatt[k], 1e-4);
});
