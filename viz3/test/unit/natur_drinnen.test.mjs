// v25-drinnen: how light spreads in a room (drinnen/raum_rein.js), and the rooms of today, of the new houses and of planned ones described as it wants them
// (drinnen/raeume_*.js). What must hold whatever the room: no light outside it, none is made up (a room without an opening is dark), the wall with the window is
// darker than the one across, under a table it is darker than on it, a door that opens makes it brighter, nothing depends on how the house is turned.
import './fixtures/drinnen_vorab.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { RAUMREIN as RR } from '../../src/drinnen/raum_rein.js';
import { lade } from './fixtures/garten_bauten.mjs';

const WEISS = { boden: [0.3, 0.3, 0.3], wand: [0.8, 0.8, 0.8], decke: [0.8, 0.8, 0.8] },
  TAG = { himmel: [2.5, 2.6, 3], grund: [0.6, 0.7, 0.4] },
  Y = e => 0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2],
  // a box of 4 × 3 × 2,4 m with a window of 1 × 1 m in its west wall
  fenster = { g: 'fest', t: 0.7, dach: null, c: [-2, 0, 1.4], n: [1, 0, 0], u: [0, 0.5, 0], v: [0, 0, 0.5] },
  zimmer = (o = {}) => ({
    teile: [RR.quader(-2, 2, -1.5, 1.5, 0, 2.4)],
    oeff: [fenster],
    moebel: [],
    farbe: WEISS,
    lampen: [],
    ...o,
  }),
  licht = (sol, M, p, n) => {
    const e = RR.lies(
      sol,
      M,
      p.map((v, i) => v + n[i] * 0.06),
      n
    );
    return e ? Y(e) : null;
  };

test('bodies: how deep a point lies, the nearest place inside, the pieces of the walls cover them once', () => {
  const R = zimmer();
  assert.ok(Math.abs(RR.tiefe(R, 0, 0, 1) - 1) < 1e-9 && Math.abs(RR.tiefe(R, -2.3, 0, 1) + 0.3) < 1e-9);
  assert.deepEqual(
    RR.hinein(R, [-3, 2, 3], 0.05).map(v => +v.toFixed(3)),
    [-1.95, 1.45, 2.35]
  );
  const A = RR.flaechen(R).reduce((s, f) => s + f.a, 0);
  assert.ok(Math.abs(A - 2 * (4 * 3 + 4 * 2.4 + 3 * 2.4)) < 0.01, String(A));
  // an L: no wall where its two parts meet
  const L = { teile: [RR.quader(0, 4, 0, 3, 0, 2.4), RR.quader(0, 2, -2, 0.1, 0, 2)] },
    F = RR.flaechen(L);
  assert.ok(
    !F.some(f => Math.abs(f.n[1]) > 0.9 && f.c[1] > -0.05 && f.c[1] < 0.15 && f.c[0] < 1.9 && f.c[2] < 1.9),
    'the way between the parts is open'
  );
  // round with a cone on it, and a barrel: closed all round, the normals point inwards
  for (const T of [RR.rund(0, 0, 2.5, 0.3, 2, 3.2), RR.tonne(0, 1, 1.1, -1.5, 1.5, 0.3)]) {
    const s = [0, 0, 0];
    for (const f of RR.flaechen({ teile: [T] })) {
      for (let k = 0; k < 3; k++) s[k] += f.n[k] * f.a;
      const [x, y, z] = f.c.map((v, k) => v + f.n[k] * 0.05);
      assert.ok(RR.tiefe({ teile: [T] }, x, y, z) > 0);
    }
    assert.ok(Math.hypot(...s) < 0.05, 'closed: ' + s);
  }
});

test('the way between two places: free in a box, round the corner of an L not, a wardrobe is in it', () => {
  const L = {
      teile: [RR.quader(0, 4, 0, 3, 0, 2.4), RR.quader(0, 2, -2, 0.1, 0, 2.4)],
      moebel: [[2.5, 3, 1, 2, 0, 2]],
    },
    f = RR.freiVon(L);
  assert.equal(f(1, 1, 1, 1, -1.5, 1), true);
  assert.equal(f(3.8, 0.2, 1, 1.5, -1.8, 1), false);
  assert.equal(f(2, 1.5, 1, 3.6, 1.5, 1), false);
  assert.equal(f(2, 1.5, 2.2, 3.6, 1.5, 2.2), true, 'over it');
});

test('a room with one window: brightest before it, less with every step, dark under the table, nothing outside', () => {
  const HOLZ = { boden: [0.3, 0.3, 0.3], wand: [0.4, 0.4, 0.4], decke: [0.5, 0.5, 0.5] },
    sol = RR.ganz(RR.loese(zimmer({ farbe: HOLZ, moebel: [[0.2, 1.4, -0.4, 0.4, 0.72, 0.75]] }))),
    M = RR.mische(sol, TAG),
    boden = x => licht(sol, M, [x, 0.9, 0], [0, 0, 1]);
  assert.ok(boden(-1.2) > boden(0) && boden(0) > boden(1.7), [boden(-1.2), boden(0), boden(1.7)].join());
  const auf = licht(sol, M, [0.8, 0, 0.75], [0, 0, 1]),
    unter = licht(sol, M, [0.8, 0, 0.72], [0, 0, -1]);
  assert.ok(unter < auf * 0.75, 'under the table ' + unter + ', on it ' + auf);
  assert.equal(licht(sol, M, [-2.12, 0, 1], [-1, 0, 0]), null, 'the outer side of the wall');
  assert.equal(licht(sol, M, [0, 0, 2.55], [0, 0, 1]), null, 'the roof');
  // what is thrown back wears the floor's colour
  const rot = RR.ganz(RR.loese(zimmer({ farbe: { ...WEISS, boden: [0.6, 0.1, 0.05] } }))),
    e = RR.lies(rot, RR.mische(rot, { himmel: [1, 1, 1], grund: [0.3, 0.3, 0.3] }), [1.5, 1.2, 2.3], [0, 0, -1]);
  assert.ok(e[0] > e[2] * 1.05, 'the ceiling over a red floor ' + e);
});

test('no opening, no light; a door that opens and a lamp that burns are only added', () => {
  const tuer = { g: 'tuer', t: 0.95, dach: null, c: [2, 0, 1], n: [-1, 0, 0], u: [0, 0.4, 0], v: [0, 0, 1] },
    sol = RR.ganz(RR.loese(zimmer({ oeff: [tuer], lampen: [{ g: 'birne', c: [0, 0, 2] }] }))),
    an = S => licht(sol, RR.mische(sol, { ...TAG, ...S }), [0, 0, 0], [0, 0, 1]);
  // (only the last trace of even light every room keeps by day, so that no corner is black: raum_rein.js, the lead's rule of 23.12.2026)
  assert.ok(an({ g: { tuer: 0 } }) < 0.27 && an({ g: { tuer: 0 } }) < 0.35 * an({ g: { tuer: 1 } }));
  const auf = an({ g: { tuer: 1 } }),
    halb = an({ g: { tuer: 0.5 } });
  assert.ok(auf > halb && halb > 0.01);
  // a lamp of 8 candela two metres over the floor: 8 / 4 straight from it. In all 100 lumen on 43 m² that throw back 70 percent: some 7 lux everywhere
  const l = an({ g: { tuer: 0 }, lampe: { birne: [8, 8, 8] } }),
    w = an({ g: { tuer: 0 }, lampe: { birne: [8, 8, 8] }, direkt: { birne: false } });
  assert.ok(l > 5 && l < 11, String(l));
  assert.ok(w > 3 && l - w > 1.4 && l - w < 2.6, 'straight from the lamp ' + (l - w));
});

test('the sun through the window lights the room it falls into, and only from the side it stands on', () => {
  const sol = RR.ganz(RR.loese(zimmer())),
    vorher = licht(sol, RR.mische(sol, { ...TAG, sonne: [3, 3, 3] }), [1.4, 0, 2.4], [0, 0, -1]);
  assert.equal(RR.ganz(RR.sonne(sol, [0.8, 0, 0.6])), 0, 'from behind the house');
  assert.ok(RR.ganz(RR.sonne(sol, [-0.8, 0, 0.6])) > 0.1);
  assert.ok(licht(sol, RR.mische(sol, { ...TAG, sonne: [3, 3, 3] }), [1.4, 0, 2.4], [0, 0, -1]) > vorher * 1.02);
});

test('turned: the way of the light turns with the house', () => {
  const sol = RR.ganz(RR.loese(zimmer())),
    M = RR.mische(sol, { ...TAG, dreh: (x, y, z) => [-y, x, z] }),
    a = Y(RR.lies(sol, M, [1.9, 0, 1.4], [0, -1, 0])),
    b = Y(RR.lies(sol, RR.mische(sol, TAG), [1.9, 0, 1.4], [-1, 0, 0]));
  assert.ok(Math.abs(a - b) < b * 0.03, a + ' ' + b);
});

// ---------------- the rooms as the garden has them ----------------
const { NAHHEUTE } = await lade(
  'pavilion/interior.js',
  'garden/site_base.js',
  'garden/garten_kit.js',
  'garden/huelle.js',
  'garden/carport.js',
  'garden/holzhaus.js',
  'garden/bungalow.js',
  'garden/washhouse.js',
  'drinnen/raeume_neu.js',
  'drinnen/scheiben.js',
  'drinnen/katze.js',
  'render/nah_heute.js'
);
const { RAUMLICHT, RAEUMENEU } = globalThis,
  { HAEUSER2 } = await import('../../src/gbau/gb_mehr_haeuser.js'),
  { GBKAT } = await import('../../src/gbau/gb_katalog.js'),
  { GBBAU } = await import('../../src/gbau/gb_bau.js');

test('the rooms of today: windows in their walls and nowhere else, furniture inside, every lamp hangs in its room, bright enough to live in', () => {
  assert.deepEqual([...RAUMLICHT.ALL.keys()].sort(), [
    'bungalow',
    'garage',
    'holzhaus',
    'washhouse',
    'werkstatt',
    'wohnwagen',
  ]);
  for (const [id, E] of RAUMLICHT.ALL) {
    const R = E.raum();
    for (const o of R.oeff) {
      const d = RR.tiefe(R, ...o.c);
      assert.ok(
        Math.abs(d) < 0.12,
        id + ': an opening ' + d.toFixed(2) + ' m off its wall at ' + o.c.map(v => v.toFixed(2))
      );
      assert.ok(RR.tiefe(R, ...o.c.map((v, k) => v + o.n[k] * 0.3)) > 0.05, id + ': looks into the room ' + o.c);
    }
    assert.ok(R.oeff.filter(o => o.g !== 'tuer').length >= 1);
    for (const m of R.moebel)
      assert.ok(
        RR.tiefe(R, (m[0] + m[1]) / 2, (m[2] + m[3]) / 2, Math.min(m[5], (m[4] + m[5]) / 2 + 0.1)) > -0.05,
        id + ': furniture ' + m
      );
    for (const l of R.lampen)
      for (const c of l.orte || [l.c]) assert.ok(RR.tiefe(R, ...c.slice(0, 3)) > -0.3, id + ': lamp ' + l.g + ' ' + c);
    const sol = RR.ganz(RR.loese(R));
    assert.ok(sol.gewinn >= 1 && sol.gewinn <= 26, id + ' ' + sol.gewinn);
    assert.ok(sol.G.N < 9000 && sol.nf < 420, id + ' ' + sol.G.N + ' ' + sol.nf);
    if (id === 'garage') {
      // from the open gate the light falls onto the floor and fades towards the bench; the gate shut it is dusky there, not black
      const z = R.teile[0].box[4],
        tag = k => RR.mische(sol, { ...TAG, g: { 'tor:garageW': k, 'tor:garageO': k } }),
        auf = tag(1),
        zu = tag(0),
        an = (M, y) => licht(sol, M, [2, y, z], [0, 0, 1]);
      assert.ok(
        an(auf, 3.6) > 1.5 * an(auf, 2) && an(auf, 2) > 1.2 * an(auf, 0.9),
        [3.6, 2, 0.9].map(y => an(auf, y)).join()
      );
      assert.ok(an(zu, 2) < 0.38 * an(auf, 2) && an(zu, 2) > 0.02 * an(auf, 2), an(zu, 2) + ' ' + an(auf, 2));
    }
    if (id !== 'bungalow') continue;
    // the doors shut, the curtains open: the wall beside the sofa's window is darker than the one across, under the table it is dark, the floor before the
    // windows bright, the corner behind the sofa darkest
    const M = RR.mische(sol, { ...TAG, g: { 'tuer:bungalowN': 0, 'tuer:bungalowS': 0 } }),
      L = (...a) => licht(sol, M, ...a),
      neben = L([-0.15, 2.4, 1.4], [0, -1, 0]),
      drueben = L([1.9, -2.4, 1.4], [0, 1, 0]);
    assert.ok(neben < drueben * 0.7, neben + ' ' + drueben);
    assert.ok(L([0.75, -1.46, 0.8], [0, 0, -1]) < L([0.75, -1.46, 0.89], [0, 0, 1]) * 0.6);
    assert.ok(L([-2.4, 2.3, 0.4], [1, 0, 0]) < L([0, 0, 0.14], [0, 0, 1]) * 0.5);
    assert.equal(L([2.5, 0.9, 1.2], [1, 0, 0]), null, 'the front of the house');
    assert.equal(L([0, 2, 2.56], [0, 0.39, 0.92]), null, 'the shingles');
  }
});

test('the six new houses: their panes are openings of their rooms, their lamps burn inside them', () => {
  const TYPEN = HAEUSER2.typen(o => o).map(t => GBKAT.typ(t.id));
  assert.equal(TYPEN.length, 6);
  for (const T of TYPEN) {
    const B = GBBAU.build(T.id, {}),
      K = RAEUMENEU.koerper(B.lichtRaum),
      R = { teile: [K] },
      S = RAEUMENEU.scheiben(B);
    assert.ok(S.length >= 1, T.id);
    const hell = S.filter(s => RR.tiefe(R, ...s.c) > -0.45 && RR.tiefe(R, ...s.c.map((v, k) => v + s.n[k] * 0.5)) > 0);
    assert.ok(hell.length >= 1, T.id + ': ' + S.map(s => RR.tiefe(R, ...s.c).toFixed(2)));
    assert.ok(B.licht.filter(l => RR.tiefe(R, ...l.c) > -0.02).length >= 1, T.id + ': no lamp inside');
    const A = RR.flaechen(R)
      .filter(f => f.art === 'boden')
      .reduce((s, f) => s + f.a, 0);
    assert.ok(A > 2 && A < 40, T.id + ' ' + A);
  }
});

test('worked out beside the page (lazy/raumlicht.js): every room can be sent there, and what comes back is what the page itself would have got', async () => {
  const post = [];
  globalThis.self = { postMessage: (m, L) => post.push([structuredClone(m), L ? L.length : 0]) };
  await import('../../src/lazy/raumlicht.js');
  const schick = o => (globalThis.self.onmessage({ data: structuredClone(o) }), post.pop()[0]);
  const w = [0.36, -0.48, 0.8],
    c = Math.cos(0.7),
    s = Math.sin(0.7),
    d = [c, s],
    dreh = (x, y, z) => [x * c - y * s, z, -(x * s + y * c)];
  for (const id of ['holzhaus', 'garage']) {
    const R = RAUMLICHT.ALL.get(id).raum(),
      Z = { ...TAG, sonne: [2, 1.8, 1.5], g: {}, lampe: {}, direkt: {} },
      r = schick({ id, nr: 3, R, w, S: Z, d }),
      sol = RR.ganz(RR.loese(R));
    RR.ganz(RR.sonne(sol, w));
    const M = RR.mische(sol, { ...Z, dreh });
    assert.equal(r.nr, 3);
    assert.deepEqual(r.G.n, sol.G.n);
    assert.deepEqual([...r.a], [...M.a], id);
    assert.deepEqual([...r.b], [...M.b], id);
    // only other strengths: the grid is not sent again
    const q = schick({ id, nr: 4, S: { ...Z, himmel: Z.himmel.map(v => v / 8) }, d });
    assert.ok(q.G === null && q.hi < r.hi - 1, id);
  }
  for (const [id, E] of RAUMLICHT.ALL) assert.doesNotThrow(() => structuredClone(E.raum()), id);
  // a room it does not know: an answer that says so, no silence
  assert.ok(schick({ id: 'nichts', nr: 1, S: TAG, d }).fehler);
});

test('the sun’s beam: it comes in only where the sun stands before the window, below the shade of the eaves, and ends at floor or wall', () => {
  const R = {
      teile: [RR.quader(-2, 2, -2, 2, 0, 2.4)],
      oeff: [
        { g: 'sued', t: 0.7, dach: [0.5, 0.9], c: [0, -2, 1.5], n: [0, 1, 0], u: [0.5, 0, 0], v: [0, 0, 0.4] },
        { g: 'nord', t: 0.7, dach: null, c: [0, 2, 1.5], n: [0, -1, 0], u: [0.5, 0, 0], v: [0, 0, 0.4] },
      ],
      moebel: [],
      farbe: { boden: [0.3, 0.3, 0.3], wand: [0.7, 0.7, 0.7], decke: [0.7, 0.7, 0.7] },
    },
    w = (az, el) => [
      Math.sin((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180),
      Math.cos((az * Math.PI) / 180) * Math.cos((el * Math.PI) / 180),
      Math.sin((el * Math.PI) / 180),
    ],
    tief = RR.strahlen(R, w(180, 20)),
    hoch = RR.strahlen(R, w(180, 50));
  assert.equal(tief.length, 1);
  assert.ok(tief[0].c[1] < -1.9 && Math.abs(tief[0].hv - 0.4) < 1e-9, 'the low sun fills the window');
  assert.ok(hoch.length === 1 && hoch[0].hv < 0.36 && hoch[0].c[2] < 1.5, 'the high one only its lower part');
  // where it ends: on the floor or the wall across, nowhere outside
  for (const [q, W] of [
    [tief[0], w(180, 20)],
    [hoch[0], w(180, 50)],
  ]) {
    const e = q.c.map((v, k) => v - W[k] * q.l);
    assert.ok(Math.abs(RR.tiefe(R, ...e)) < 0.15, e.join());
  }
  assert.ok(hoch[0].l < tief[0].l);
  assert.equal(RR.strahlen(R, w(180, 80)).length, 0, 'at noon in summer the eaves keep it out');
  assert.equal(RR.strahlen(R, w(90, 20)).length, 0, 'along the wall');
  assert.equal(RR.strahlen(R, [0, -1, -0.1]).length, 0, 'at night');
  assert.equal(RR.strahlen(R, w(180, 20), g => (g === 'sued' ? 0.2 : 1)).length, 0, 'behind a drawn curtain');
  assert.equal(RR.strahlen(R, w(0, 20))[0].c[1] > 1.9, true);
});

test('in the evening without a lamp no room falls below an even dusk; its corners belong to the room, the outer side of a thin wall to the garden', () => {
  const H = [0.3, 0.34, 0.5],
    y = v => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  for (const [id, E] of RAUMLICHT.ALL) {
    const R = E.raum(),
      sol = RR.ganz(RR.loese(R)),
      zu = Object.fromEntries(R.oeff.map(o => [o.g, /fest|vorhang/.test(o.g) ? 1 : 0])),
      S = { himmel: H, grund: H.map(v => v * 0.2), sonne: [0, 0, 0], g: zu, lampe: {}, direkt: {} },
      M = RR.mische(sol, { ...S, nacht: 1 }),
      T = RR.mische(sol, { ...S, nacht: 0 }),
      B = R.teile[0].box,
      mitte = [(B[0] + B[1]) / 2, (B[2] + B[3]) / 2, (B[4] + B[5]) / 2];
    let tief = 1e9,
      heller = 0,
      n = 0;
    for (const f of sol.F) {
      if (f.a < 0.05) continue;
      const a = RR.lies(sol, M, f.c, f.n),
        b = RR.lies(sol, T, f.c, f.n);
      assert.ok(a && b, id + ': a piece of its walls lies outside ' + f.c.map(v => v.toFixed(2)));
      tief = Math.min(tief, y(a));
      heller += y(a) > y(b) * 0.99 ? 1 : 0;
      n++;
    }
    assert.ok(tief > 0.5 * y(H), id + ': the darkest place in the evening ' + (tief / y(H)).toFixed(2) + ' of outside');
    assert.ok(heller === n, id + ': it only adds ' + heller + ' of ' + n);
    // the four corners between the walls, at half the height, seen on both walls that meet there
    for (const [x, sx] of [
      [B[0], 1],
      [B[1], -1],
    ])
      for (const [q, sy] of [
        [B[2], 1],
        [B[3], -1],
      ]) {
        const p = [x + sx * 0.004, q + sy * 0.004, Math.min(mitte[2], B[4] + 1.2)];
        if (RR.tiefe(R, ...p) < 0) continue;
        assert.ok(
          RR.lies(sol, M, p, [sx, 0, 0]) && RR.lies(sol, M, p, [0, sy, 0]),
          id + ': a corner taken for the garden ' + p
        );
      }
    // … and a wall of 3,5 cm: its outer side is the garden's
    const o = [B[0] - 0.035, mitte[1], Math.min(mitte[2], B[4] + 1.2)];
    assert.equal(RR.lies(sol, M, o, [-1, 0, 0]), null, id + ': the outer skin');
  }
});

test('the floors: a place in a closed room is on one, before the door and in the open workshop not; far from every house nobody is asked', () => {
  let n = 0;
  for (const [id, E] of RAUMLICHT.ALL) {
    // (what is not there in this phase of the building has no floor either)
    if (E.da && !E.da()) continue;
    n++;
    const F = E.rahmen(),
      T = E.raum().teile[0].box,
      m = [(T[0] + T[1]) / 2, (T[2] + T[3]) / 2],
      W = (x, y) => [F.cx + x * F.c - y * F.s, F.cy + x * F.s + y * F.c],
      f = RAUMLICHT.boden(...W(...m), 1);
    if (id === 'werkstatt') {
      assert.ok(!f || !f(...W(...m)), id);
      continue;
    }
    assert.ok(f, id);
    for (const [u, v] of [
      [0.5, 0.5],
      [0.04, 0.04],
      [0.96, 0.04],
      [0.04, 0.96],
    ])
      assert.ok(f(...W(T[0] + (T[1] - T[0]) * u, T[2] + (T[3] - T[2]) * v)), id + ' ' + u + ' ' + v);
    // half a metre before each of its walls (the bungalow's second box aside)
    for (const p of [
      [T[0] - 0.5, m[1]],
      [m[0], T[2] - 0.5],
      [m[0], T[3] + 0.5],
    ])
      if (E.raum().teile.every(({ box: B }) => p[0] < B[0] || p[0] > B[1] || p[1] < B[2] || p[1] > B[3]))
        assert.ok(!f(...W(...p)), id + ' outside ' + p);
  }
  assert.ok(n >= 4, n + ' houses stand');
  assert.equal(RAUMLICHT.boden(400, 400, 2), null);
});

test('the small things on today’s houses know their rooms: the low floors and the inner side of every wall are indoors, its outer side and the plinth are not', () => {
  let n = 0;
  for (const h of NAHHEUTE.haeuser()) {
    if (!['bungalow', 'holzhaus', 'washhouse'].includes(h.key)) continue;
    n++;
    const E = RAUMLICHT.ALL.get(h.key),
      R = E.raum(),
      F = E.rahmen(),
      B = R.teile[0].box,
      m = [(B[0] + B[1]) / 2, (B[2] + B[3]) / 2],
      drin = NAHHEUTE.innen(h),
      // (nothing is moved here: the house's own frame is the site's, counted from its pivot)
      ist = (x, y, z) => {
        const g = [F.cx + x * F.c - y * F.s, F.cy + x * F.s + y * F.c],
          o = h.B.tf(h.B.pivot[0], h.B.pivot[1]);
        assert.ok(Math.hypot(o[0] - h.B.pivot[0], o[1] - h.B.pivot[1]) < 1e-6);
        return drin([g[0] - h.B.pivot[0], g[1] - h.B.pivot[1], z]);
      };
    assert.ok(ist(...m, B[4] + 0.05), h.key + ': its floor');
    for (const [x, y] of [
      [B[0] + 0.05, m[1]],
      [m[0], B[2] + 0.05],
      [m[0], B[3] - 0.05],
    ]) {
      assert.ok(ist(x, y, B[4] + 0.05) && ist(x, y, 1.2), h.key + ': before the wall ' + x + ' ' + y);
    }
    for (const [x, y] of [
      [B[0] - 0.5, m[1]],
      [m[0], B[2] - 0.5],
    ])
      // (the bungalow is two boxes: beside one of them may be the other)
      if (RR.tiefe(R, x, y, 1.2) < -0.3)
        assert.ok(!ist(x, y, 0.1) && !ist(x, y, 1.2), h.key + ': outside ' + x + ' ' + y);
  }
  assert.equal(n, 3);
});

test('ice and mist: every pane of a room gets its face, on the inner side, between frame and bars; open sheds have none', () => {
  const { RAUMSCHEIBEN } = globalThis,
    soll = { bungalow: 16, holzhaus: 4, washhouse: 1, wohnwagen: 6, garage: 0, werkstatt: 0 };
  for (const [id, E] of RAUMLICHT.ALL) {
    const R = E.raum(),
      { out } = RAUMSCHEIBEN.felder({ id, rahmen: E.rahmen, sol: { R } });
    assert.equal(out.length, soll[id], id);
    for (const q of out) {
      assert.ok(Math.abs(Math.hypot(...q.n) - 1) < 1e-6 && q.T.length % 3 === 0 && Math.max(...q.T) < q.V.length);
      for (const [p, u, v] of q.V) {
        const d = RR.tiefe(R, ...p);
        assert.ok(d < 0.02 && d > -0.2, id + ': ' + d.toFixed(2) + ' m from the inner face of its wall');
        // half a hand further in one is in the room
        assert.ok(RR.tiefe(R, ...p.map((c, k) => c + q.n[k] * 0.22)) > 0, id + ' looks into the room');
        assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1);
      }
    }
  }
});

test('rain: drops of one size on every pane, small or large; those that run stay on their pane, halt, go on and only ever run down', () => {
  const { RAUMSCHEIBEN } = globalThis,
    E = RAUMLICHT.ALL.get('bungalow'),
    { out } = RAUMSCHEIBEN.felder({ id: 'bungalow', rahmen: E.rahmen, sol: { R: E.raum() } }),
    F = RAUMSCHEIBEN.teile(out),
    flaeche = L =>
      L.reduce(
        (s, { V }) => s + Math.hypot(V[1][0][0] - V[0][0][0], V[1][0][1] - V[0][0][1]) * (V[3][0][2] - V[0][0][2]),
        0
      );
  assert.ok(F.length >= out.length && Math.abs(flaeche(F) - flaeche(out)) < 1e-6, 'the fields cover the panes');
  for (const { V } of F) {
    const b = Math.hypot(V[1][0][0] - V[0][0][0], V[1][0][1] - V[0][0][1]),
      h = V[3][0][2] - V[0][0][2];
    assert.ok(b <= 0.5 && h <= 0.5 && b > 0 && h > 0, b + ' ' + h);
  }
  assert.ok(RAUMLICHT.ALL.get('wohnwagen').trocken && !E.trocken, 'the caravan stands under a roof');
  for (let i = 0; i < 24; i++) {
    let halt = 0,
      lauf = 0,
      v = null;
    for (let t = 0; t < 120; t += 0.1) {
      const q = RAUMSCHEIBEN.tropf(i, 1.1, t);
      assert.ok(
        q.unten >= 0 && q.oben >= q.unten && q.oben <= 1.1 && q.u > 0.02 && q.u < 0.98,
        i + ' ' + JSON.stringify(q)
      );
      if (v && q.unten <= v.unten) {
        const d = v.unten - q.unten;
        assert.ok(d < 0.2, 'no jump: ' + d);
        if (d < 2e-4) halt++;
        else lauf++;
      } else if (v)
        assert.ok(
          v.oben < 0.06 && q.oben > 1.0,
          'a new one comes only when the last has gone ' + v.oben + ' ' + q.oben
        );
      v = q;
    }
    assert.ok(halt > 200 && lauf > 60, i + ' halts and runs ' + halt + ' ' + lauf);
  }
});

test('the cat: where the sun falls onto the floor she finds a free place, never under a cupboard, in a wall or in the way of a door; at night none', () => {
  const { RAUMKATZE } = globalThis,
    E = RAUMLICHT.ALL.get('bungalow'),
    R = E.raum(),
    alle = () => 1,
    zu = g => (g.startsWith('tuer') ? 0 : 1);
  let gefunden = 0;
  for (let az = 0; az < 360; az += 10)
    for (const el of [8, 16, 26, 38, 52]) {
      const a = (az * Math.PI) / 180,
        h = (el * Math.PI) / 180,
        w = [Math.cos(a) * Math.cos(h), Math.sin(a) * Math.cos(h), Math.sin(h)];
      for (const an of [alle, zu]) {
        const p = RAUMKATZE.platz(R, w, an);
        if (!p) continue;
        gefunden++;
        const wo = `az ${az} el ${el}: ` + p.map(v => v.toFixed(2));
        assert.ok(Math.abs(p[2] - R.teile[0].box[4]) < 1e-9, wo + ' on the floor');
        // (all round her: the room is two boxes, between them is no wall)
        for (const [dx, dy] of [
          [0.18, 0],
          [-0.18, 0],
          [0, 0.18],
          [0, -0.18],
        ])
          assert.ok(RR.tiefe(R, p[0] + dx, p[1] + dy, p[2] + 0.1) > 0, wo + ' in the room');
        for (const m of R.moebel)
          assert.ok(
            !(p[0] > m[0] && p[0] < m[1] && p[1] > m[2] && p[1] < m[3] && m[4] < p[2] + 0.35),
            wo + ' in a piece of furniture ' + m
          );
        for (const o of R.oeff.filter(q => q.g.startsWith('tuer')))
          assert.ok(Math.hypot(p[0] - o.c[0], p[1] - o.c[1]) >= 0.55, wo + ' before a door');
      }
    }
  assert.ok(gefunden > 12, 'places found ' + gefunden);
  assert.equal(RAUMKATZE.platz(R, [0.6, 0.6, -0.1], alle), null);
});
