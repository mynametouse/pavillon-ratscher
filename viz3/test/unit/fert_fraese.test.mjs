// V27c: the gantry router as a body – the measures of the machine it stands for, sound nets, nothing runs into anything wherever it goes, hoses that hang free
import test from 'node:test';
import assert from 'node:assert/strict';
import { FMASS as F } from '../../src/fert/fert_mass.js';
import { FNETZ } from '../../src/fert/fert_netz.js';
import { FFRAESE as M } from '../../src/fert/fert_mod_fraese.js';
import { FLEIT } from '../../src/fert/fert_leitung.js';
import { FTEILE } from '../../src/fert/fert_mod_fraese_teile.js';
import { netz, treffer } from './hilfe_stoss.mjs';
import { ohneHalt } from './hilfe_halt.mjs';
const N = M.bau().netze,
  { Z0, HB, MAG, WEG, ABS, GREIF } = F,
  mm = v => Math.round(v * 1000),
  von = (R, t) =>
    Object.entries(R)
      .filter(([k]) => k.startsWith(t + ':'))
      .map(([, n]) => n);
// the box round all corners that fn(x, y, z) lets through
function kasten(L, fn = () => true) {
  const a = [9, 9, 9],
    b = [-9, -9, -9];
  for (const n of L)
    for (let i = 0; i < n.pos.length; i += 3) {
      const p = [n.pos[i], -n.pos[i + 2], n.pos[i + 1]];
      if (fn(...p))
        p.forEach((v, j) => {
          a[j] = Math.min(a[j], v);
          b[j] = Math.max(b[j], v);
        });
    }
  return [a, b];
}
const TEILE = ['fest', 'portal', 'schlitten', 'pinole', 'spindel', 'absaug'],
  KOERPER = Object.fromEntries(TEILE.map(t => [t, netz(von(N, t))]));
// the places it can be in: the corners of its travel, over every place of the magazine, at the length sensor, over the work
const oben = n => n + ABS.hoch;
const LAGEN = [];
for (const x of [...WEG.x, 0])
  for (const y of [...WEG.y, 0]) {
    LAGEN.push({ x, y, n: WEG.z[1], b: oben(WEG.z[1]) }, { x, y, n: WEG.z[1], b: WEG.z[1] + ABS.tief });
    if (y > MAG.y + 0.1)
      LAGEN.push({ x, y, n: GREIF, b: Z0 }, { x, y, n: GREIF, b: oben(GREIF) }, { x, y, n: Z0 + 0.1, b: Z0 + 0.025 });
  }
for (const x of MAG.x) LAGEN.push({ x, y: MAG.y, n: GREIF, b: oben(GREIF) });
for (const l of Object.values(F.LAENGE))
  LAGEN.push({ x: MAG.sensor[0], y: MAG.y, n: MAG.sensor[2] + l, b: oben(MAG.sensor[2] + l) });
test('the machine has the measures of the one it stands for, to the millimetre', () => {
  const fest = von(N, 'fest'),
    [a, b] = kasten(fest);
  assert.deepEqual([mm(b[0] - a[0]), mm(b[1] - a[1])], [713, 926], 'outside');
  assert.equal(mm(WEG.z[1] + M.HOCH.oben - HB), 646, 'as high as it says with z all the way up');
  const [, o] = kasten([N['pinole:metall']], (x, y) => y < F.VOR - 0.043 && Math.abs(x) < 0.0285);
  assert.ok(Math.abs(o[2] - M.HOCH.oben) < 1e-6, 'the motor of z is its top');
  assert.equal(mm(kasten(von(N, 'portal'), x => Math.abs(x) < 0.31)[0][2] - Z0), 135, 'room under the beam');
  assert.deepEqual([mm(M.TIEFE.breit * 2), mm(M.TIEFE.kasten[1] - M.TIEFE.kasten[0])], [90, 75], 'the tall box');
  assert.ok(mm(M.HOCH.kasten[1] - M.HOCH.kasten[0]) >= 330);
  assert.deepEqual(
    [mm(M.HOCH.motor[1] - M.HOCH.motor[0]), mm(M.HOCH.balken[1] - M.HOCH.balken[0])],
    [250, 100],
    'motor and beam'
  );
  // the milling motor: 81 across
  const [c, d] = kasten(
    von(N, 'pinole'),
    (x, y, z) => z > M.HOCH.motor[0] + 0.05 && z < M.HOCH.motor[0] + 0.21 && y > F.VOR - 0.001 && Math.abs(x) < 0.045
  );
  assert.ok(Math.abs(d[0] - c[0] - 0.081) < 0.0015, 'motor ' + (d[0] - c[0]));
  // the magazine: 14 mm thick, ten places; nothing of the table higher than it but blocks and sensor
  assert.equal(mm(MAG.platte[3] - MAG.platte[2]), 14);
  const [, t] = kasten(fest, (x, y) => y > MAG.platte[1] + 0.01 && y < 0.42 && Math.abs(x) < F.TAFEL.b / 2 - 0.001);
  assert.ok(t[2] < Z0 + 0.0005, 'the table is flat: ' + t[2]);
  const [, bl] = kasten(fest, (x, y) => y < MAG.platte[1] && Math.abs(x) < 0.29 && x > -0.2);
  assert.ok(Math.abs(bl[2] - MAG.z) < 1e-6, 'top of the blocks ' + bl[2]);
});
test('every net is sound: finite, normals of length one, no triangle without area, light enough for the laptop', () => {
  for (const [k, n] of Object.entries({ ...N, ...FLEIT.netze({ x: 0, y: 0, n: 0.97, b: 0.9 }) })) {
    for (const f of ['pos', 'nor', 'col']) assert.ok(n[f].every(Number.isFinite), k + ' ' + f);
    for (let i = 0; i < n.nor.length; i += 3)
      assert.ok(Math.abs(Math.hypot(n.nor[i], n.nor[i + 1], n.nor[i + 2]) - 1) < 0.02, k + ' normal ' + i);
    assert.ok(
      n.idx.every(i => i < n.pos.length / 3),
      k
    );
  }
  const d = FNETZ.dreiecke(N) + FNETZ.dreiecke(FLEIT.netze({ x: 0, y: 0, n: 0.97, b: 0.9 }));
  assert.ok(d < 26000, d + ' triangles');
});
// where one part may stand in another: feet in their slots, carriages on their rails, rods in their guides
const schmal = (a, b, r) => Math.abs(a - b) < r;
const ERLAUBT = {
  'fest×portal': (x, y, z) => schmal(Math.abs(x), M.FUEHRUNG.schlitz, 0.0078) && z < Z0 + 0.0028,
  'portal×schlitten': (x, y, z) =>
    y > M.TIEFE.balken - 0.001 &&
    y < M.TIEFE.kasten[0] &&
    (M.FUEHRUNG.schienen.some(q => schmal(z, q, 0.007)) || schmal(z, M.FUEHRUNG.spindel, 0.0125)),
  'pinole×absaug': (x, y) =>
    [...M.FUEHRUNG.stab, M.FUEHRUNG.zylinder].some(([a, b]) => Math.hypot(x - a, y - F.VOR - b) < 0.0098),
};
test('nothing runs into anything: at the ends of all ways, over every place of the magazine, at the length sensor', () => {
  for (const w of LAGEN) {
    const O = Object.fromEntries(M.stelle(w));
    for (let i = 0; i < TEILE.length; i++)
      for (let j = i + 1; j < TEILE.length; j++) {
        const [a, b] = [TEILE[i], TEILE[j]],
          d = O[b].map((v, k) => v - O[a][k]),
          H = treffer(KOERPER[a], KOERPER[b], d, ERLAUBT[a + '×' + b], 0.0004, 3);
        assert.deepEqual(H, [], `${a} in ${b} at ${JSON.stringify(w)}`);
      }
  }
});
test('the holders: the collar lies on its block, cutter and nut hang free through the plate, the cone sits in the changer', () => {
  for (const [id, nr] of Object.entries(F.NR)) {
    const q = M.werkzeug(id, { r: 6 }),
      w = netz(von(q.netze, 'wz')),
      [a, b] = kasten(von(q.netze, 'wz'));
    assert.equal(q.L, F.LAENGE[id], id);
    assert.ok(Math.abs(a[2]) < 0.0006, id + ' its tip is its zero: ' + a[2]);
    // in the magazine, lifted by a hair: free all round; pushed down by a hair: the collar is on the block
    const p = [MAG.x[nr - 1], MAG.y, GREIF - q.L];
    assert.deepEqual(
      treffer(KOERPER.fest, w, [p[0], p[1], p[2] + 0.0005], undefined, 0.0002, 3),
      [],
      id + ' in its place'
    );
    assert.ok(
      treffer(KOERPER.fest, w, [p[0], p[1], p[2] - 0.0012], undefined, 0.0002, 3).length > 0,
      id + ' rests on nothing'
    );
    assert.ok(b[0] - a[0] > 0.031 && b[0] - a[0] < 0.036, id + ' the collar is wider than the hole');
    // at the nose
    for (const t of ['pinole', 'spindel'])
      assert.deepEqual(
        treffer(KOERPER[t], w, [0, t === 'pinole' ? F.VOR : 0, -q.L - 0.0004], undefined, 0.0003, 3),
        [],
        id + ' in ' + t
      );
  }
});
test('stand, screen, clamps: the machine moves clear of them, only plugs sit in their sockets', () => {
  const G = netz(von(FTEILE.gestell(), 'fest')),
    dose = (x, y, z) => y < -F.TAFEL.t / 2 - 0.02 && z < HB + 0.07;
  assert.deepEqual(treffer(G, KOERPER.fest, [0, 0, 0.0004], dose, 0.0004, 3), [], 'the frame stands on it');
  for (const w of LAGEN) {
    const O = Object.fromEntries(M.stelle(w));
    for (const t of ['portal', 'schlitten', 'pinole', 'absaug'])
      assert.deepEqual(treffer(G, KOERPER[t], O[t], undefined, 0.0004, 3), [], t + ' at ' + JSON.stringify(w));
  }
  for (const [l, b] of [
    [600, 400],
    [500, 300],
    [250, 150],
  ]) {
    const k = M.klemmen(l, b),
      p = F.platz(l, b);
    for (const t of ['spann', 'spannX', 'spannY']) {
      const P = netz(von(k.netze, t));
      assert.deepEqual(
        treffer(KOERPER.fest, P, [p[0], p[1], Z0 + 0.0004], undefined, 0.0004, 3),
        [],
        t + ' in the table ' + l
      );
      // the shoe floats over them on a blank of 20 mm, the gantry's cheeks pass beside them
      for (const y of [F.WEG.y[1], p[1], p[1] - l / 2000]) {
        const O = Object.fromEntries(M.stelle({ x: p[0], y, n: Z0 + 0.075, b: Z0 + 0.02 }));
        for (const q of ['portal', 'pinole', 'absaug'])
          assert.deepEqual(
            treffer(
              KOERPER[q],
              P,
              [p[0], p[1], Z0].map((v, i) => v - O[q][i]),
              undefined,
              0.0004,
              3
            ),
            [],
            q + ' and ' + t
          );
      }
    }
  }
});
test('nothing floats: every piece hangs, over others, on something that stands on the floor', () => {
  const w = { x: 0.05, y: 0.05, n: 0.95, b: 0.88 },
    R = {},
    dazu = (netze, teil, [x, y, z], name = '') => {
      for (const [k, g] of Object.entries(netze)) {
        if (!k.startsWith(teil + ':')) continue;
        const pos = Float32Array.from(g.pos);
        for (let i = 0; i < pos.length; i += 3) {
          pos[i] += x;
          pos[i + 1] += z;
          pos[i + 2] -= y;
        }
        R[name + k] = { pos, idx: g.idx };
      }
    },
    p = F.platz(500, 300);
  for (const [t, o] of M.stelle(w)) dazu(N, t, o);
  dazu(M.gestell(), 'fest', [0, 0, 0], 'gestell ');
  dazu(FLEIT.netze(w), 'leit', [0, 0, 0]);
  for (const [id, nr] of Object.entries(F.NR))
    dazu(M.werkzeug(id, { r: 6 }).netze, 'wz', [MAG.x[nr - 1], MAG.y, GREIF - F.LAENGE[id]], id + ' ');
  for (const t of ['spann', 'spannX', 'spannY']) dazu(M.klemmen(500, 300).netze, t, [p[0], p[1], Z0]);
  assert.deepEqual(
    ohneHalt(R, q => q[2] < 0.002),
    []
  );
});
test('hoses and cables: always as long as they are, no sharp bend, clear of motor, box, beam and cheeks', () => {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
    r3 = (a, b, c) => {
      const A = d(a, b),
        B = d(b, c),
        C = d(a, c),
        s = (A + B + C) / 2,
        f = Math.sqrt(Math.max(0, s * (s - A) * (s - B) * (s - C)));
      return f < 1e-12 ? 99 : (A * B * C) / (4 * f);
    };
  for (const w of LAGEN) {
    const W = FLEIT.wege(w);
    for (const [k, L, rmin] of [
      ['saug', FLEIT.LANG.schuh + FLEIT.LANG.sauger, 0.03],
      ['kabel', FLEIT.LANG.kasten + FLEIT.LANG.steuerung, 0.028],
    ]) {
      const P = W[k];
      let l = 0,
        r = 99;
      for (let i = 1; i < P.length; i++) l += d(P[i], P[i - 1]);
      for (let i = 1; i < P.length - 1; i++) r = Math.min(r, r3(P[i - 1], P[i], P[i + 1]));
      assert.ok(Math.abs(l - L) < L * 0.02, k + ' length ' + l + ' at ' + JSON.stringify(w));
      assert.ok(r > rmin, k + ' bends to ' + r.toFixed(3) + ' at ' + JSON.stringify(w));
    }
    // hose and sleeve never touch
    for (const p of W.saug)
      for (const q of W.kabel)
        assert.ok(d(p, q) > FLEIT.RS + FLEIT.RK + 0.01, 'hose and cable at ' + JSON.stringify(w));
    // the motor, the tall box with its motor, the beam: as round and square bodies
    const gy = w.y - F.VOR,
      H = M.HOCH;
    for (const [P, q, frei] of [
      [W.saug, FLEIT.RS, 0],
      [W.kabel, FLEIT.RK, 5],
    ])
      P.forEach((p, i) => {
        if (i < frei) return; // (it begins on the box)
        const z = p[2] - w.n,
          wo = `${q === FLEIT.RS ? 'hose' : 'cable'} ${i} at ${JSON.stringify(w)}`;
        if (z > H.motor[0] && z < H.motor[1] + 0.02)
          assert.ok(Math.hypot(p[0] - w.x, p[1] - w.y) > 0.0405 + q, 'motor: ' + wo);
        if (z > H.kasten[0] - q && z < H.oben + q)
          assert.ok(
            Math.abs(p[0] - w.x) > M.TIEFE.breit + q - 0.001 ||
              p[1] - gy > M.TIEFE.kasten[1] + q ||
              p[1] - gy < M.TIEFE.kasten[0] - q,
            'box: ' + wo
          );
        if (p[2] > H.balken[0] - q && p[2] < H.balken[1] + q)
          assert.ok(Math.abs(p[1] - gy) > M.TIEFE.balken + q, 'beam: ' + wo);
      });
  }
});
