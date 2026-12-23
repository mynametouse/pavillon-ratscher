// V27c: the program of the gantry router without a browser – nothing leaves the ways of its axes, nothing touches what it shall not, the board has its measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FMASS as M } from '../../src/fert/fert_mass.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FFELD } from '../../src/fert/fert_feld.js';
import { FBAHN } from '../../src/fert/fert_bahn.js';
import { FFRAESE } from '../../src/fert/fert_mod_fraese.js';
import { FBLICK } from '../../src/fert/fert_blick.js';
import { FWORT } from '../../src/fert/fert_wort.js';
const WUNSCH = [
  {},
  { l: 600, b: 400, h: 60, tief: 18, rr: 8, rt: 6 },
  { l: 200, b: 120, h: 22, kante: 'rund' },
  { l: 600, b: 120, h: 25, unten: 'rund', kante: 'fase' },
  { l: 210, b: 400, h: 45, winkel: 30, tief: 10, kante: 'scharf' },
  { l: 487, b: 293, h: 33, ecke: 30, rille: false, unten: 'fase' },
];
const programme = [];
for (const o of WUNSCH)
  for (const mass of ['tippen', 'taster']) programme.push({ o, mass, P: FBAHN.programm(FBRETT.ok(o), { mass }) });
// every place of the path, and enough between them
function* gang(P, dt = 0.21) {
  const w = {};
  for (const s of P.schritte) {
    if (s.T) for (const t of s.T) yield FBAHN.stelle(P, s.t0 + Math.min(t, s.t - 1e-6), w);
    for (let u = 0; u < s.t; u += dt) yield FBAHN.stelle(P, s.t0 + u, w);
  }
}
const fraes = (P, bis) => {
  const F = FFELD.neu(P.B),
    je = {};
  for (const s of P.schritte) {
    if (s.art !== 'bahn' || s.messen) continue;
    const W = Object.assign({ art: s.wz }, FFELD.WERK[s.wz](P.B)),
      q = (je[s.id] = { vol: 0, watt: 0 });
    for (let i = 1; i < s.P.length; i++) {
      const v = F.schnitt(s.seite, W, s.P[i - 1], s.P[i]),
        d = s.T[i] - s.T[i - 1];
      q.vol += v;
      if (d > 0.5) q.watt = Math.max(q.watt, ((v / d) * FBAHN.KC) / 1000);
    }
    if (s.id === bis) break;
  }
  F.frisch();
  return { F, je };
};

test('any wish becomes a board the machine can take, to the millimetre', () => {
  assert.deepEqual(FBRETT.ok({}), FBRETT.ok(FBRETT.VOR));
  const B = FBRETT.ok({ l: 9000, b: -3, h: 'x', rt: 40, tief: 90, rr: 7, muster: 'nix', gravur: 'a'.repeat(99) });
  // (from a panel 60 cm wide 59.8 are left: a millimetre is trimmed off all round)
  assert.deepEqual([B.l, B.b, B.h], [M.BRETT.l - 2, 120, 35]);
  assert.ok(B.rt <= B.rr && B.tief <= B.h - B.rt - 9);
  assert.equal(B.gravur.length, 24);
  assert.equal(FBRETT.ok({ l: 487.4 }).l, 487);
  // V28: a slice of the block, as long as the panels are wide, as broad as seventeen of them are thick, 3 mm thicker than the board
  const R = FBRETT.roh(FBRETT.ok({}));
  assert.deepEqual([R.l, R.b, R.h, R.rl, R.rb], [500, 306, 38, 1, 3]);
  const L = FBRETT.lagen(FBRETT.ok({}));
  assert.deepEqual([L.L.length, L.quer], [17, false]);
  assert.equal(FBRETT.lagen(FBRETT.ok({ l: 300, b: 200, h: 25 })).quer, true); // the small board: its panels are 20 cm wide
});

test('the steps of a board: hands and machine take turns, with typed measures or with the probe', () => {
  const [a, b] = programme.map(q => q.P.schritte.map(s => s.id));
  assert.deepEqual(a, [
    'start',
    'einlegen',
    'spannen-A',
    'eingeben',
    'wechsel-plan',
    'planen-A',
    'wechsel-kontur',
    'kontur-A',
    'wechsel-kehl',
    'rille',
    'wechsel-fase',
    'kante-A',
    'heim-A',
    'loesen-A',
    'wenden',
    'spannen-B',
    'wechsel-plan',
    'planen-B',
    'wechsel-kontur',
    'kontur-B',
    'wechsel-fase',
    'schweizer',
    'heim',
    'loesen-B',
    'entnehmen',
  ]);
  assert.deepEqual(b.slice(2, 7), ['spannen-A', 'wechsel-taster', 'tasten', 'wechsel-plan', 'planen-A']);
  for (const { P } of programme) {
    assert.equal(P.schritte.filter(s => s.id === 'start').length, 1);
    for (const s of P.schritte) {
      assert.ok(s.t > 0 && s.text && !/undefined|NaN/.test(s.text + (s.tun || '')), s.id);
      // whatever hands do says exactly what to do
      if (s.hand) assert.ok(/[.]$/.test(s.tun) && !s.P, s.id + ' ' + s.tun);
      else assert.ok(s.P.length === s.T.length, s.id);
    }
    // both sides lie in the same corner of the stop: first with the rough edges, turned over with the trimmed ones
    assert.deepEqual(P.platz[0], M.platz(P.R.l, P.R.b));
    assert.deepEqual(P.platz[1], M.platz(P.B.l, P.B.b));
    assert.ok(Math.abs(P.mensch + P.maschine + P.einmal - P.t) < 1e-6);
  }
  // „Planfräsen, Saftrille, Schweizer Kante und Anfasen“, and the sides: four tools; no juice groove, no bevel: fewer
  assert.deepEqual(FBAHN.werkzeuge(programme[0].P), ['plan', 'kontur', 'kehl', 'fase']);
  // trimmed on the table saw before: it leaves the sides alone
  const O = FBAHN.programm(FBRETT.ok({}), { rand: false });
  assert.deepEqual([FBAHN.werkzeuge(O), O.R.l, O.R.b], [['plan', 'kehl', 'fase'], 498, 300]);
  assert.deepEqual(FBAHN.werkzeuge(FBAHN.programm(FBRETT.ok({ rille: false, kante: 'rund', unten: 'rund' }))), [
    'plan',
    'kontur',
    'rund',
  ]);
  // where an arm serves it nobody has to do anything, and nothing is typed in
  const A = FBAHN.programm(FBRETT.ok({}), { arm: true });
  assert.equal(A.mensch, 0);
  assert.deepEqual(
    A.schritte.map(s => s.id),
    a.filter(id => id !== 'eingeben')
  );
  assert.match(
    FBAHN.programm(FBRETT.ok({})).schritte.find(s => s.id === 'eingeben').tun,
    /Länge 500, Breite 306, Dicke 38 /
  );
});

test('no move leaves the ways of the axes, none is faster than its axis', () => {
  const e = 1e-6;
  for (const { o, mass, P } of programme) {
    for (const w of gang(P)) {
      const wo = JSON.stringify([o, mass, w.s.id, w.x, w.y, w.n]);
      assert.ok([w.x, w.y, w.z, w.n, w.absaug, w.rpm].every(Number.isFinite), wo);
      assert.ok(w.x >= M.WEG.x[0] - e && w.x <= M.WEG.x[1] + e, wo);
      assert.ok(w.y >= M.WEG.y[0] - e && w.y <= M.WEG.y[1] + e, wo);
      assert.ok(w.n >= M.GREIF - e && w.n <= M.WEG.z[1] + e, wo);
    }
    for (const s of P.schritte)
      if (s.P)
        for (let i = 1; i < s.P.length; i++) {
          const d = [0, 1, 2].map(k => Math.abs(s.P[i][k] - s.P[i - 1][k])),
            t = Math.max(1e-9, s.T[i] - s.T[i - 1]);
          assert.ok(d[0] / t <= 85.01 && d[1] / t <= 85.01 && d[2] / t <= 50.01, s.id + ' ' + i + ' ' + d);
          assert.ok(Math.hypot(d[0], d[1]) / t <= 120.01, s.id + ' ' + i);
        }
    // from one step to the next nothing jumps
    const a = {},
      b = {};
    for (let i = 1; i < P.schritte.length; i++) {
      FBAHN.stelle(P, P.schritte[i].t0 - 1e-7, a);
      FBAHN.stelle(P, P.schritte[i].t0 + 1e-7, b);
      for (const k of ['x', 'y', 'n'])
        assert.ok(Math.abs(a[k] - b[k]) < 1e-4, `${P.schritte[i].id} ${k} ${a[k]} ${b[k]}`);
      assert.ok(Math.abs(a.absaug - b.absaug) < 0.002, `${P.schritte[i].id} bristles ${a.absaug} ${b.absaug}`);
      assert.ok(Math.abs(a.rpm - b.rpm) < 20, `${P.schritte[i].id} motor ${a.rpm} ${b.rpm}`);
    }
  }
});

test('cutter, holder and shoe pass over stop and side clamps, whatever the board', () => {
  for (const { o, mass, P } of programme) {
    const K = FFRAESE.klemmen(P.R.l, P.R.b).netze,
      p = P.platz[0],
      ECK = [];
    for (const n of Object.values(K))
      for (let i = 0; i < n.pos.length; i += 3) ECK.push([p[0] + n.pos[i], p[1] - n.pos[i + 2], M.Z0 + n.pos[i + 1]]);
    assert.ok(ECK.length > 100);
    const hoch = Math.max(...ECK.map(q => q[2]));
    assert.ok(hoch - M.Z0 <= 0.0125, 'nothing stands higher than 12 mm: ' + (hoch - M.Z0));
    for (const w of gang(P, 0.35)) {
      if (w.s.art !== 'bahn') continue;
      const tip = M.Z0 + w.z,
        W = w.s.messen ? { r: 0.0026, h: () => 0 } : FFELD.WERK[w.wz](P.B),
        r = w.s.messen ? W.r : W.r / 1000;
      // (high over everything: nothing to look at)
      if (tip > hoch + 0.001 && M.Z0 + w.absaug + M.ABS.borsten > hoch) continue;
      for (const [x, y, z] of ECK) {
        const d = Math.hypot(x - w.x, y - w.y);
        if (d < r)
          assert.ok(
            z < tip + (w.s.messen ? 0 : W.h(d * 1000) / 1000) + 1e-4,
            JSON.stringify([o, mass, w.s.id, d, z - M.Z0, w.z])
          );
        if (d < M.HALTER.d / 2) assert.ok(z < w.n - M.HALTER.kragen - M.HALTER.mutter, w.s.id + ' holder');
        if (x > w.x + M.ABS.x[0] && x < w.x + M.ABS.x[1] && Math.abs(y - w.y) < M.ABS.y[1])
          assert.ok(
            z < M.Z0 + w.absaug + M.ABS.borsten - 0.004,
            JSON.stringify([o, w.s.id, 'the plate of the shoe', z - M.Z0, w.absaug])
          );
      }
    }
  }
});

test('a change of tools: the motor stands, the shoe is lifted, the collar sits in its block, every cutter comes back to its place, its length is felt twice', () => {
  const kegel = M.MAG.z + M.HALTER.kragen + M.HALTER.kegel + M.HALTER.bolzen;
  for (const { o, mass, P } of programme) {
    const da = new Map(Object.entries(M.NR).map(([k, nr]) => [nr, k])); // what hangs where
    let hat = null;
    for (const s of P.schritte) {
      if (s.art !== 'wechsel') continue;
      const wo = JSON.stringify([o, mass, s.id]);
      assert.equal(s.alt, hat, wo);
      const bei = m => s.P.findIndex(q => q[5] === m),
        platz = (i, w) => {
          const q = s.P[i];
          assert.ok(
            Math.abs(q[0] / 1000 - M.MAG.x[M.NR[w] - 1]) < 1e-9 &&
              Math.abs(q[1] / 1000 - M.MAG.y) < 1e-9 &&
              Math.abs(q[2] / 1000 - M.GREIF) < 1e-9,
            wo
          );
        };
      if (s.alt) {
        platz(bei('los'), s.alt);
        assert.ok(!da.get(M.NR[s.alt]), 'its place is free');
        da.set(M.NR[s.alt], s.alt);
      }
      platz(bei('fest'), s.wz);
      assert.equal(da.get(M.NR[s.wz]), s.wz, wo);
      da.delete(M.NR[s.wz]);
      hat = s.wz;
      // (from place 10 with the probe back to place 1 it is a long way)
      assert.ok(s.t > (s.alt ? 18 : 7) && s.t < (s.alt === 'taster' ? 36 : 33), wo + ' takes ' + s.t + ' s');
      const w = {};
      let gefuehlt = 0,
        vor = false;
      for (let u = 0; u < s.t; u += 0.05) {
        FBAHN.stelle(P, s.t0 + u, w);
        if (Math.abs(w.y - M.MAG.y) < 0.04 && w.n < M.GREIF + 0.06) {
          assert.ok(w.rpm < 1, wo + ' the motor still turns over the magazine: ' + w.rpm);
          assert.ok(w.absaug > w.n - M.Z0 + 0.04, wo + ' the shoe hangs down into the magazine');
        }
        // travelling along the row nothing touches the cones that stand up there
        const quer = s.P[w.k + 1] && Math.abs(s.P[w.k + 1][0] - s.P[w.k][0]) > 1 && Math.abs(w.y - M.MAG.y) < 0.03;
        if (quer) assert.ok(w.n - (w.wz ? M.LAENGE[w.wz] : 0) > kegel + 0.004, wo + ' over the cones');
        if (w.tast && !vor) {
          gefuehlt++;
          assert.ok(
            Math.abs(w.x - M.MAG.sensor[0]) < 1e-6 && Math.abs(M.Z0 + w.z - M.MAG.sensor[2]) < 0.0007,
            wo + ' the sensor'
          );
        }
        vor = w.tast;
      }
      assert.equal(gefuehlt, s.wz === 'taster' ? 0 : 2, wo);
    }
  }
});

test('the probe touches all four sides and the top with its ball', () => {
  const { P } = programme[1],
    s = P.schritte.find(q => q.messen),
    r = FBAHN.WZ.taster.r,
    T = s.P.filter(q => q[5] === 'tast' && q[3] < 100).map(q => q.slice(0, 3));
  assert.equal(T.length, 5);
  assert.ok(Math.abs(T[0][0] - (P.R.l / 2 + r)) < 1e-9 && Math.abs(T[3][0] + P.R.l / 2 + r) < 1e-9, 'front and back');
  assert.ok(Math.abs(T[1][1] + P.R.b / 2 + r) < 1e-9 && Math.abs(T[2][1] - (P.R.b / 2 + r)) < 1e-9, 'left and right');
  assert.ok(Math.abs(T[4][2] - P.R.h) < 1e-9, 'the top');
  assert.equal(s.rpm, 0);
});

test('the motor of 750 watts is strong enough for end-grain oak, with a good reserve', () => {
  for (const w of ['plan', 'kehl', 'fase', 'rund', 'kontur'])
    assert.ok(FBAHN.leistung(w) > 10 && FBAHN.leistung(w) < M.LEISTUNG * 0.3, w + ' ' + FBAHN.leistung(w));
  for (const k of [0, 2, 8]) {
    const { je } = fraes(programme[k].P);
    // (where a strip stands a millimetre and a half too high the first lane takes more)
    for (const [id, q] of Object.entries(je))
      assert.ok(q.vol > 100 && q.watt < M.LEISTUNG * 0.45, `${id}: ${q.watt.toFixed(0)} W`);
  }
});

test('the finished board has the measures of the draft to a tenth of a millimetre', () => {
  for (const { o, mass, P } of programme) {
    if (mass !== 'tippen') continue;
    const { F } = fraes(P),
      B = P.B,
      n = F.netz(),
      a = [9, 9, 9],
      b = [-9, -9, -9],
      wo = JSON.stringify(o);
    for (let i = 0; i < n.pos.length; i++) {
      assert.ok(Number.isFinite(n.pos[i]) && Number.isFinite(n.nor[i]) && Number.isFinite(n.col[i]));
      a[i % 3] = Math.min(a[i % 3], n.pos[i] * 1000);
      b[i % 3] = Math.max(b[i % 3], n.pos[i] * 1000);
    }
    assert.ok(
      Math.abs(b[0] - a[0] - B.l) < 0.1 && Math.abs(b[2] - a[2] - B.b) < 0.1 && Math.abs(b[1] - a[1] - B.h) < 0.1,
      wo + [a, b]
    );
    const schraeg = Math.tan((FBRETT.schraeg(B) * Math.PI) / 180),
      // the height left at a distance from the right edge, on the side that lay up; Y: the lines of the grid
      bei = (seite, d) => {
        const j = F.Y.findIndex((y, i) => i > F.ny / 2 && B.b / 2 - y <= d + 0.01),
          i = F.X.findIndex(x => x > 0);
        return [B.b / 2 - F.Y[j], F.Z[seite][j * F.nx + i]];
      };
    if (B.unten === 'schweizer')
      for (const d of [0.5, 2.9, 4.2]) {
        const [q, z] = bei('B', d);
        assert.ok(Math.abs(z - Math.min(B.h, B.h - B.tief + q * schraeg)) < 0.1, `${wo} bevel at ${q}: ${z}`);
      }
    if (B.kante === 'fase') {
      const [q, z] = bei('A', 1.1);
      assert.ok(Math.abs(z - (F.T - 3 * schraeg + q * schraeg)) < 0.1, `${wo} upper edge ${z}`);
    }
    if (B.rille) assert.ok(Math.abs(F.T - F.hoehe('A', 0, B.b / 2 - B.ra) - B.rt) < 0.25, wo + ' groove');
    else assert.ok(Math.abs(F.hoehe('A', 0, B.b / 2 - B.ra) - F.T) < 0.01);
    // both faces clean: nothing is left as glued
    for (const q of ['A', 'B'])
      for (let j = 3; j < F.ny - 3; j++)
        for (let i = 3; i < F.nx - 3; i++) assert.ok(F.ZUST[q][j * F.nx + i], `${wo} ${q} ${F.X[i]} ${F.Y[j]}`);
  }
});

test('step by step: rough as glued, faced lane by lane; the sides stand from the start, round corners run along the outline', () => {
  const B = FBRETT.ok({ ecke: 24 }),
    P = FBAHN.programm(B),
    F0 = FFELD.neu(B),
    K = FBRETT.kontur(B.l, B.b, B.ecke),
    n = F0.netz();
  assert.ok(F0.hoehe('A', 60, 0) > P.R.h - 1.2 && F0.hoehe('A', 60, 0) < P.R.h + 1.8);
  assert.notEqual(F0.hoehe('A', 60, 0).toFixed(2), F0.hoehe('A', 90, 0).toFixed(2));
  let aussen = 0;
  for (let i = 0; i < n.pos.length; i += 3) {
    const d = K(n.pos[i] * 1000, -n.pos[i + 2] * 1000).d;
    assert.ok(d > -0.02, 'no corner of the net lies outside the outline: ' + d);
    if (d < 0.02) aussen++;
  }
  assert.ok(aussen > 500);
  const { F, je } = fraes(P, 'planen-A');
  assert.ok(Math.abs(F.hoehe('A', 0, 0) - P.R.dicke) < 0.01);
  assert.ok(je['planen-A'].vol > 150000 && je['planen-A'].vol < 400000, String(je['planen-A'].vol));
});

test('times: 20 to 35 minutes on the machine for the usual board, hands less than two, the reference run once a day', () => {
  const { P } = programme[0],
    z = FBAHN.zeiten(P);
  assert.ok(z.maschine > 18 && z.maschine < 35, String(z.maschine));
  assert.ok(z.mensch > 1 && z.mensch < 2.5 && z.fraesen > 4 * z.wechsel && z.einmal < 0.6, JSON.stringify(z));
  // the bristles lie on the wood while it is faced, hang free or stand lifted else
  const w = {},
    s = P.schritte.find(q => q.id === 'planen-A');
  FBAHN.stelle(P, s.t0 + s.t * 0.3, w);
  assert.ok(Math.abs(w.absaug * 1000 - P.R.h) < 0.01 && w.rpm === FBAHN.WZ.plan.rpm, JSON.stringify([w.absaug, w.rpm]));
});

test('the eye: the screen front left never stands between it and the tool, the eye never at its face', () => {
  for (const { o, mass, P } of programme)
    for (const w of gang(P, 0.6)) {
      const kind = FBLICK.art(w.s),
        p = P.platz[0],
        arm = FBLICK.auge(FBLICK.art(w.s, { arm: true }), w, P);
      if (kind === 'nah') {
        const q = FBLICK.auge('schnitt', w, P, { uhr: 14 });
        assert.ok(FBLICK.frei(q.p, q.z) && q.p[2] > q.z[2] + 0.1, 'right at the cutter: ' + w.s.id + ' ' + q.p);
      }
      assert.ok(FBLICK.frei(arm.p, arm.z) && FBLICK.frei(arm.p, [p[0], p[1], M.Z0 + 0.2]), 'with the arm: ' + w.s.id);
      for (const uhr of [0, 22, 67]) {
        const wo = JSON.stringify([o, mass, w.s.id, kind, uhr]);
        // a board on its way: over its place, over the table at the right
        for (const brett of kind === 'traegt'
          ? [
              [p[0], p[1], M.Z0 + 0.02],
              [p[0] - 0.2, p[1] + 0.34, M.Z0 + 0.28],
              [-0.86, 0.3, 0.76],
            ]
          : [undefined]) {
          const q = FBLICK.auge(kind, w, P, { uhr, brett, tisch: [-0.86, 0.3, 0.742] });
          assert.ok([...q.p, ...q.z, q.fov].every(Number.isFinite), wo);
          if (kind === 'schirm') continue; // (there one looks at it)
          assert.ok(FBLICK.frei(q.p, q.z), wo + ' ' + q.p + ' → ' + q.z);
          if (kind === 'nah' || kind === 'rechen')
            assert.ok(FBLICK.frei(q.p, [w.x, w.y, M.Z0 + w.z]), wo + ' the tool ' + q.p);
          if (brett) assert.ok(FBLICK.frei(q.p, brett), wo + ' the board');
        }
      }
    }
});

test('the strip: at any moment one short German sentence, and it tells the change of tools in its order', () => {
  for (const { o, mass, P } of programme) {
    const W = [],
      w = {};
    for (let t = 0; t <= P.t; t += 0.18) {
      FBAHN.stelle(P, t, w);
      const a = FWORT.tut(w, P.B),
        b = FWORT.technik(w.s, P.B),
        wo = JSON.stringify([o, mass, w.s.id, w.k, a, b]);
      assert.ok(a && a.length <= 72 && !/undefined|NaN|null/.test(a + b), wo);
      assert.ok(b.length <= 62, wo);
      if (W[W.length - 1] !== w.s.id + ': ' + a) W.push(w.s.id + ': ' + a);
    }
    const kehl = W.filter(q => q.startsWith('wechsel-kehl')).map(q => q.slice(14));
    if (P.B.rille)
      assert.deepEqual(
        kehl.filter((q, i) => kehl.indexOf(q) === i),
        [
          'Der Motor läuft aus',
          'Druckluft hebt die Absaugung',
          'Schaftfräser zurück auf Platz 5',
          'Druckluft öffnet: Der Halter ist frei',
          'Weiter zu Platz 2: Hohlkehlfräser',
          'Druckluft weg: Der Halter sitzt fest',
          'Der Sensor misst, wie weit der Fräser herausschaut',
          'Die Absaugung senkt sich',
        ],
        JSON.stringify([o, mass])
      );
    if (mass === 'taster')
      for (const q of ['vorn', 'links', 'rechts', 'hinten', 'oben'])
        assert.ok(W.includes(`tasten: Die Kugel tastet ${q} an`), q);
    assert.ok(W.some(q => /planen-A: Grob, Bahn 1 von/.test(q)) && W.some(q => /planen-A: Fein, Bahn 1 von/.test(q)));
  }
});
