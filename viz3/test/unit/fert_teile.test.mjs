// V27c: the router's tools, its stop and clamps, its stand – measures, sound bodies, nothing in the way of a cutter, light enough
import test from 'node:test';
import assert from 'node:assert/strict';
import { FMASS as M } from '../../src/fert/fert_mass.js';
import { FTEILE } from '../../src/fert/fert_mod_fraese_teile.js';
import { FKLEIN } from '../../src/fert/fert_kleinteile.js';
import { FNETZ } from '../../src/fert/fert_netz.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
import { FFELD } from '../../src/fert/fert_feld.js';
import { ohneHalt } from './hilfe_halt.mjs';
const MM = 1000,
  // every corner in the machine's frame (z up), with its part and surface
  ecken = (netze, f = () => true) =>
    Object.entries(netze)
      .filter(([k]) => f(k))
      .flatMap(([k, n]) =>
        Array.from({ length: n.pos.length / 3 }, (_, i) => [n.pos[i * 3], -n.pos[i * 3 + 2], n.pos[i * 3 + 1], k])
      ),
  kasten = P => [0, 1, 2].flatMap(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]),
  nah = (a, b, e, was) => assert.ok(Math.abs(a - b) <= e, `${was}: ${a} instead of ${b}`),
  rad = p => Math.hypot(p[0], p[1]);
// bodies that hang together by their corners: each closed (every edge has its opposite) or a flat mark on one
function risse(net) {
  const id = new Map(),
    v = [],
    P = net.pos;
  for (let i = 0; i < P.length / 3; i++) {
    const k = [0, 1, 2].map(j => Math.round(P[i * 3 + j] * 1e6)).join();
    if (!id.has(k)) id.set(k, id.size);
    v.push(id.get(k));
  }
  const auf = Array.from({ length: id.size }, (_, i) => i),
    wer = a => {
      while (auf[a] !== a) a = auf[a] = auf[auf[a]];
      return a;
    },
    E = new Map(),
    N = new Map();
  for (let i = 0; i < net.idx.length; i += 3) {
    const t = [0, 1, 2].map(k => v[net.idx[i + k]]);
    auf[wer(t[0])] = wer(t[1]);
    auf[wer(t[1])] = wer(t[2]);
    for (let k = 0; k < 3; k++) {
      const a = t[k],
        b = t[(k + 1) % 3];
      if (a !== b) E.set(a + '_' + b, (E.get(a + '_' + b) || 0) + 1);
    }
  }
  for (let i = 0; i < net.idx.length; i += 3) {
    const w = wer(v[net.idx[i]]),
      p = net.idx.slice(i, i + 3),
      a = [0, 1, 2].map(k => P[p[1] * 3 + k] - P[p[0] * 3 + k]),
      b = [0, 1, 2].map(k => P[p[2] * 3 + k] - P[p[0] * 3 + k]),
      n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      l = Math.hypot(...n) || 1;
    if (!N.has(w)) N.set(w, []);
    N.get(w).push(n.map(q => q / l));
  }
  const offen = new Set();
  for (const [k, n] of E) {
    const [a, b] = k.split('_');
    if ((E.get(b + '_' + a) || 0) !== n) offen.add(wer(+a));
  }
  // a mark lies flat: all its triangles look the same way
  return [...offen].filter(w =>
    N.get(w).some(n => n[0] * N.get(w)[0][0] + n[1] * N.get(w)[0][1] + n[2] * N.get(w)[0][2] < 0.9999)
  );
}
const gut = (netze, was) => {
  for (const [k, n] of Object.entries(netze)) {
    for (const q of ['pos', 'nor', 'col']) for (const v of n[q]) assert.ok(Number.isFinite(v), `${was} ${k} ${q}`);
    assert.ok(
      n.idx.every(i => i < n.pos.length / 3),
      `${was} ${k}`
    );
    for (let i = 0; i < n.nor.length; i += 3)
      nah(Math.hypot(n.nor[i], n.nor[i + 1], n.nor[i + 2]), 1, 0.02, `${was} ${k} normal`);
  }
};
const IDS = ['plan', 'kehl', 'fase', 'rund', 'taster'];

test('every tool: from the nose to the tip as long as the sheet says, cone, collar and nut of the sheet, a shank of 8 mm', () => {
  const H = M.HALTER;
  for (const id of IDS)
    for (const r of [3, 6, 8, 10]) {
      const { netze, L } = FTEILE.werkzeug(id, { r, rund: r, winkel: r > 6 ? 30 : 45 }),
        P = ecken(netze),
        K = kasten(P);
      gut(netze, id);
      assert.equal(L, M.LAENGE[id]);
      nah(K[4] * MM, 0, 0.1, id + ' tip');
      nah(K[5] * MM, (L + H.kegel + H.bolzen) * MM, 0.1, id + ' stud');
      // the collar lies against the nose, the cone stands above it, the nut hangs below
      const kragen = P.filter(p => p[2] > L - H.kragen - 1e-6 && p[2] < L + 1e-6);
      nah(Math.max(...kragen.map(rad)) * MM, (H.d / 2) * MM, 0.1, id + ' collar');
      assert.ok(
        P.filter(p => p[2] > L + 1e-4).every(p => rad(p) < 0.0076),
        id + ': the cone goes into the spindle'
      );
      const mutter = P.filter(p => p[2] < L - H.kragen - 0.003 && p[2] > L - H.kragen - H.mutter + 0.002);
      nah(Math.max(...mutter.map(rad)) * MM, (H.dm / 2) * MM, 0.1, id + ' nut');
      // between the nut and the cutter there is the shank and nothing else
      const oben = L - H.kragen - H.mutter - 0.0008,
        S = P.filter(p => p[2] < oben + 0.004 && rad(p) > 0.00395 && rad(p) < 0.00401);
      assert.ok(S.length >= 12, id + ' has a shank of 8 mm');
      for (const p of P)
        assert.ok(
          rad(p) <= 0.0156 || p[2] > L - H.kragen - 1e-6,
          `${id}: the magazine's hole is 31 mm wide, ${rad(p) * MM}`
        );
    }
});
test('what is drawn is what cuts: every edge follows the shape the program takes out of the wood', () => {
  for (const [id, B] of [
    ['plan', {}],
    ['kehl', { rr: 6 }],
    ['kehl', { rr: 8 }],
    ['fase', { winkel: 45 }],
    ['fase', { winkel: 30 }],
    ['rund', { rr: 8 }],
  ]) {
    const b = FBRETT.ok(B),
      W = FFELD.WERK[id](b),
      winkel = FBRETT.schraeg(b),
      P = ecken(FTEILE.werkzeug(id, { r: b.rr, winkel }).netze).filter(p => p[2] < 0.016 && rad(p) > 1e-6);
    // the widest it gets
    nah(Math.max(...P.map(rad)) * MM, W.r, 0.15, id + ' radius');
    // no point of it stands deeper in the wood than the shape, and the edge lies on it from the middle to the rim
    let nahe = 0;
    for (const p of P) {
      const r = rad(p) * MM,
        h = W.h(Math.min(r, W.r));
      assert.ok(
        p[2] * MM > h - 0.13,
        `${id} ${JSON.stringify(B)}: ${r} from the axis ${p[2] * MM} high, the shape ${h}`
      );
      if (p[2] * MM < h + 0.13) nahe = Math.max(nahe, r);
    }
    assert.ok(nahe > W.r - 0.2, `${id}: its edge ends at ${nahe}`);
  }
  assert.equal(FTEILE.FTMASS.plan, 0.03);
  assert.equal(FTEILE.FTMASS.fase / 2, FFELD.WERK.fase(FBRETT.ok({})).r / MM);
});
test('closed bodies, light enough: tools 1,200 triangles each, the stand with everything 9,000', () => {
  for (const id of IDS) {
    const { netze } = FTEILE.werkzeug(id, { r: 6 });
    for (const [k, n] of Object.entries(netze)) assert.deepEqual(risse(n), [], id + ' ' + k);
    assert.ok(FNETZ.dreiecke(netze) <= 1200, id + ' ' + FNETZ.dreiecke(netze));
  }
  const q = FTEILE.klemmen(500, 300).netze;
  for (const [k, n] of Object.entries(q)) assert.deepEqual(risse(n), [], 'clamps ' + k);
  assert.ok(FNETZ.dreiecke(q) < 2500, String(FNETZ.dreiecke(q)));
  const G = FTEILE.gestell();
  gut(G, 'stand');
  // (the wire in the wall of the clear hose is a band)
  for (const [k, n] of Object.entries(G))
    if (!/glas/.test(k)) assert.ok(risse(n).length <= (/metall/.test(k) ? 1 : 0), 'stand ' + k + ' ' + risse(n).length);
  assert.ok(FNETZ.dreiecke(G) <= 9000, String(FNETZ.dreiecke(G)));
});
const ROHLINGE = [
  [600, 400],
  [570, 260],
  [512, 312],
  [500, 300],
  [430, 280],
  [400, 250],
  [300, 200],
  [260, 160],
  [200, 150],
  [200, 120],
  [215, 400],
];
test('stop and clamps: against the edges of the blank, under 12 mm, out of the way of the cone that goes round it', () => {
  for (const [l, b] of ROHLINGE) {
    const { netze, HUB } = FTEILE.klemmen(l, b),
      X = b / 2000,
      Y = l / 2000,
      was = l + ' × ' + b,
      T = t => ecken(netze, k => k.startsWith(t + ':'));
    gut(netze, was);
    assert.equal(HUB, M.HUB);
    assert.deepEqual([...new Set(Object.keys(netze).map(k => k.split(':')[0]))].sort(), ['spann', 'spannX', 'spannY']);
    for (const p of ecken(netze)) {
      assert.ok(p[2] <= 0.012, `${was}: ${p[2] * MM} mm high`);
      // nothing in the wood
      assert.ok(Math.abs(p[0]) > X - 1e-6 || Math.abs(p[1]) > Y - 1e-6, was + ' in the blank ' + p);
      // the cone of 45°: 12 mm outside, its point 3 mm under the middle of the thinnest blank
      const d = Math.max(Math.abs(p[0]) - X, Math.abs(p[1]) - Y);
      assert.ok(p[2] < 0.0045 + Math.abs(d - 0.012) + 1e-6, `${was}: ${p[2] * MM} mm high ${d * MM} mm outside`);
    }
    // the stop touches left (+x) and in front (+y), the jaws right and behind
    const S = kasten(T('spann').filter(p => p[2] > 0.005 && p[0] > X - 1e-6)),
      V = kasten(T('spann').filter(p => p[2] > 0.005 && p[1] > Y - 1e-6)),
      R = kasten(T('spannX')),
      H = kasten(T('spannY'));
    nah(S[0], X, 1e-6, was + ' stop left');
    nah(V[2], Y, 1e-6, was + ' stop in front');
    nah(R[1], -X, 1e-6, was + ' right jaw');
    nah(H[3], -Y, 1e-6, was + ' rear jaw');
    // open, the jaw still stands before its body
    const vorn = Math.max(
      ...T('spann')
        .filter(p => p[0] < -X && p[2] > 0.005)
        .map(p => p[0])
    );
    assert.ok(R[1] - HUB - 0.0044 > vorn, was + ' the open jaw touches its body');
    // in the middle of the right edge a gripper takes the board
    if (l >= 400) for (const p of T('spannX')) assert.ok(Math.abs(p[1]) > 0.08, was + ' the middle is free');
    // on the table, in front of the blocks of the magazine
    const [mx, my] = M.platz(l, b);
    for (const p of ecken(netze)) {
      assert.ok(Math.abs(p[0] + mx) < M.TAFEL.b / 2 && p[1] + my < M.TAFEL.t / 2, was + ' beside the table');
      assert.ok(p[1] + my > M.MAG.y + 0.026, `${was} reaches the magazine: ${p[1] + my}`);
    }
  }
});
test('what holds them sits in the slots of the table, and the fixed corner never moves', () => {
  let alt = null;
  for (const [l, b] of ROHLINGE) {
    const { netze } = FTEILE.klemmen(l, b),
      [mx, my] = M.platz(l, b),
      // only the nuts of the slots reach below the table
      T = ecken(netze).filter(p => p[2] < -0.0029);
    assert.ok(T.length > 40, 'nuts in the slots');
    for (const p of T)
      assert.ok(
        M.TAFEL.nuten.some(y => Math.abs(p[1] + my - y) < M.TAFEL.nut / 2),
        `${l} × ${b}: a nut beside its slot, y ${p[1] + my}`
      );
    // the angle in the corner, in the machine's frame
    const E = ecken(netze, k => k.startsWith('spann:'))
      .map(p => [p[0] + mx, p[1] + my, p[2]])
      .filter(
        p => p[1] > M.ECKE[1] - 0.19 && p[0] > M.ECKE[0] - 0.115 && (p[0] > M.ECKE[0] - 1e-6 || p[1] > M.ECKE[1] - 1e-6)
      )
      .map(p => p.map(v => Math.round(v * 1e5)).join())
      .sort()
      .join(' ');
    if (alt !== null) assert.equal(E, alt, l + ' × ' + b);
    alt = E;
  }
});
test('the stand keeps to its boxes: under the machine, nothing over the right edge, the hose ends where the moving one begins', () => {
  const G = FTEILE.gestell(),
    P = ecken(G),
    A = FTEILE.GESTELL,
    K = kasten(P);
  assert.ok(Object.keys(G).every(k => k.startsWith('fest:')));
  for (let k = 0; k < 3; k++)
    assert.ok(K[2 * k] >= A.alles[2 * k] - 1e-6 && K[2 * k + 1] <= A.alles[2 * k + 1] + 1e-6, 'box ' + K);
  nah(K[4], 0, 1e-6, 'it stands on the floor');
  // its plate carries the machine: top at HB, wide enough for the feet at ±0.335 / ±0.39
  const [x0, x1, y0, y1, , z] = A.gestell;
  assert.equal(z, M.HB);
  assert.ok(x0 <= -0.4 && x1 >= 0.4 && y0 <= -0.52 && y1 >= 0.48);
  const oben = P.filter(
    p => p[2] > M.HB + 0.001 && p[2] < M.Z0 + 0.06 && p[0] > -0.36 && p[0] < 0.36 && p[1] > -0.5 && p[1] < 0.43
  );
  // (only the ends of the four cables and of the air hose reach in from the back)
  for (const p of oben) assert.ok(p[1] < -0.44, 'something stands where the machine stands: ' + p);
  // right of the machine the air is free for an arm that lays the boards in
  assert.ok(P.filter(p => p[0] < -0.36 && p[2] > 0.8).length === 0);
  const [sx, sy, sz] = FTEILE.SAUGER,
    E = P.filter(p => Math.hypot(p[0] - sx, p[1] - sy) < 0.03 && p[2] > sz - 0.02);
  nah(Math.max(...E.map(p => p[2])), sz, 1e-6, 'end of the hose');
  assert.ok(sz < M.Z0 + M.DURCHLASS - 0.08, 'below the beam when the gantry is at the back');
});
test('nothing floats: every body stands or hangs on one that does', () => {
  assert.deepEqual(
    ohneHalt(FTEILE.gestell(), p => p[2] < 0.0045),
    [],
    'the stand and what is under it'
  );
  for (const id of IDS)
    assert.deepEqual(
      ohneHalt(FTEILE.werkzeug(id, { r: 6 }).netze, p => p[2] > M.LAENGE[id] + 0.04),
      [],
      id + ' hangs in its holder'
    );
  // on the table or, the nuts, in its slots
  assert.deepEqual(
    ohneHalt(FTEILE.klemmen(500, 300).netze, p => p[2] < 0.0005),
    []
  );
});
test('a bend keeps its radius, and a cable is closed at both ends', () => {
  const W = FKLEIN.bogen(
    [
      [0, 0, 0],
      [0.3, 0, 0],
      [0.3, 0.3, 0],
      [0.3, 0.3, 0.3],
    ],
    0.1,
    15
  );
  for (let i = 1; i < W.length - 1; i++) {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
      [a, b, c] = [d(W[i - 1], W[i]), d(W[i], W[i + 1]), d(W[i - 1], W[i + 1])],
      s = (a + b + c) / 2,
      f = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
    if (f > 1e-9) assert.ok((a * b * c) / (4 * f) > 0.099, 'radius ' + (a * b * c) / (4 * f));
  }
  const N = FNETZ.neu();
  FKLEIN.kabel(N, W, 0.004, '#222222');
  for (const n of Object.values(N.fertig())) assert.deepEqual(risse(n), []);
});
test('the little table has moved in as it was', () => {
  assert.deepEqual(FTEILE.TISCH, { w: 0.62, d: 0.44, h: 0.742 });
  const K = kasten(ecken(FTEILE.beistell(2)));
  nah(K[4], 0, 0.001, 'castors on the floor');
  nah(K[5], FTEILE.TISCH.h, 0.001, 'its top');
});
test('the face of the screen: one who stands before the machine reads it, a live picture lies just before the painted one', () => {
  const { p, w, h, n, r, o } = FTEILE.SCHIRM,
    mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const v of [n, r, o]) nah(Math.hypot(...v), 1, 1e-9, 'unit');
  for (const [a, b] of [
    [n, r],
    [n, o],
    [r, o],
  ])
    nah(mal(a, b), 0, 1e-9, 'square');
  // r × o = n: nothing is mirrored; and it looks towards his eyes
  nah(r[1] * o[2] - r[2] * o[1], n[0], 1e-9, 'not mirrored');
  const auge = [0, 1.0, 1.62].map((v, i) => v - p[i]);
  assert.ok(mal(auge, n) / Math.hypot(...auge) > 0.9, 'it is turned to him');
  // what is painted lies within a millimetre behind it
  const B = ecken(FTEILE.gestell(), k => /matt/.test(k)).filter(
    q =>
      Math.abs(mal([q[0] - p[0], q[1] - p[1], q[2] - p[2]], n)) < 0.003 &&
      Math.abs(q[2] - p[2]) < h / 2 + 0.01 &&
      q[0] > 0.32
  );
  assert.ok(B.length > 200, String(B.length));
  for (const q of B) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    assert.ok(mal(d, n) < -0.0004, 'before the live picture');
    assert.ok(Math.abs(mal(d, r)) < w / 2 + 1e-4 && Math.abs(mal(d, o)) < h / 2 + 1e-4, 'outside the face');
  }
});
