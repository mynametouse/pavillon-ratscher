// V34: cords and hoses that hang from the tools (viz3/src/fert/fert_kabel.js), the generator with its reel and plugs (viz3/src/fert/fert_mod_strom.js), the two tools they belong to
import test from 'node:test';
import assert from 'node:assert/strict';
import { FKABEL } from '../../src/fert/fert_kabel.js';
import { FMSTROM } from '../../src/fert/fert_mod_strom.js';
import { FMWERK } from '../../src/fert/fert_mod_handwerk.js';
import { FNETZ } from '../../src/fert/fert_netz.js';
import { FBRETT } from '../../src/fert/fert_brett.js';
const { abs, min, max, hypot } = Math;
const punkt = (P, i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
const alle = N => Object.values(N).flatMap(n => Array.from({ length: n.pos.length / 3 }, (_, i) => [n.pos[3 * i], -n.pos[3 * i + 2], n.pos[3 * i + 1]])); // prettier-ignore
const maß = P => [0, 1, 2].map(k => [min(...P.map(p => p[k])), max(...P.map(p => p[k]))]);
const T = FMWERK.TISCH,
  BANK = [-T.w / 2, T.w / 2, -T.d / 2, T.d / 2, T.h],
  BRETT = [-0.2, 0.2, -0.03, 0.22, T.h + 0.033],
  R = 0.0036;

test('the cord lies on the board, on the bench, bends over the edge: never inside either, no kink, no jump from one place of the router to the next', () => {
  const tief = FKABEL.kante(BANK, BRETT),
    P = new Float64Array(90),
    d = FMWERK.KORD.d;
  let vor = null;
  for (let i = 0; i <= 200; i++) {
    const w = (i / 200) * 2 * Math.PI,
      A = [0.2 * Math.cos(w), 0.095 + 0.125 * Math.sin(w) - 0.0735, T.h + 0.033 + 0.1925],
      E = [-0.26 + 0.45 * (A[0] + 0.36), -T.d / 2 - 0.009, T.h + R * 0.6];
    FKABEL.liegt(P, A, d, E, tief, R);
    assert.ok(P.every(Number.isFinite));
    assert.deepEqual(
      punkt(P, 0).map(v => +v.toFixed(6)),
      A.map(v => +v.toFixed(6))
    );
    assert.ok(hypot(...punkt(P, 29).map((v, k) => v - E[k])) < 1e-9);
    const L = FKABEL.lang(P);
    for (let k = 1; k < 29; k++) {
      const p = punkt(P, k);
      assert.ok(p[2] > tief(p[0], p[1]) + R - 0.0035, `${i} ${k}: ${p}`); // (evened out once more at the end: by a hair)
      // no corner sharper than a cord of seven millimetres can take
      const a = punkt(P, k - 1),
        b = punkt(P, k + 1),
        u = p.map((v, j) => v - a[j]),
        v = b.map((q, j) => q - p[j]),
        c = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (hypot(...u) * hypot(...v));
      assert.ok(c > 0.3, `${i} ${k}: ${c}`);
    }
    if (vor) for (let k = 0; k < 30; k++) assert.ok(hypot(...punkt(P, k).map((v, j) => v - vor[3 * k + j])) < 0.03, `${i} ${k}`); // prettier-ignore
    vor = P.slice();
    assert.ok(L > 0.2 && L < 0.75, `${L}`);
  }
});

test('the hose is one bow of its length and does not go through the bench; the cord goes along it', () => {
  const tief = FKABEL.kante(BANK, BRETT),
    P = new Float64Array(180),
    Q = new Float64Array(180);
  for (const A of [
    [-0.1, -0.05, 0.98],
    [0.2, -0.16, 0.98],
    [0.05, 0.02, 0.98],
  ]) {
    FKABEL.bogen(P, A, [0.4, -0.9, 0], [0.5, -0.618, 0.34], [0, 1, 0], 1.36, tief, 0.0165);
    assert.ok(P.every(Number.isFinite));
    assert.ok(abs(FKABEL.lang(P) - 1.36) < 0.05, `${FKABEL.lang(P)}`);
    for (let k = 2; k < 58; k++) {
      const p = punkt(P, k);
      assert.ok(p[2] > tief(p[0], p[1]) + 0.01, `${k}: ${p}`);
    }
    FKABEL.neben(P, Q, [A[0], A[1], A[2] + 0.045], 0.02);
    assert.deepEqual(
      punkt(Q, 0).map(v => +v.toFixed(6)),
      [A[0], A[1], +(A[2] + 0.045).toFixed(6)]
    );
    assert.ok(abs(Q[3 * 30 + 2] - P[3 * 30 + 2] - 0.02) < 1e-9);
  }
});

test('its skin: closed at both ends, as thick as it should be, normals to the outside', () => {
  const P = new Float64Array(60);
  FKABEL.bogen(P, [0, 0, 1], [0, -1, 0], [0.6, -0.7, 0.2], [0, 1, 0], 1.3, null);
  const N = FKABEL.haut(FKABEL.netz(20, 8, '#111111'), P, 0.01),
    K = new Map();
  for (let i = 0; i < N.idx.length; i += 3)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ]) {
      const k = [N.idx[i + a], N.idx[i + b]].sort((x, y) => x - y).join();
      K.set(k, (K.get(k) || 0) + 1);
    }
  assert.ok(
    [...K.values()].every(v => v === 2),
    'every edge belongs to two triangles'
  );
  for (let i = 0; i < 20; i++)
    for (let k = 0; k < 8; k++) {
      const j = (i * 8 + k) * 3,
        d = hypot(N.pos[j] - P[3 * i], N.pos[j + 1] - P[3 * i + 2], N.pos[j + 2] + P[3 * i + 1]);
      assert.ok(abs(d - 0.01) < 1e-5);
    }
  // (the triangles look outwards)
  let gut = 0;
  for (let i = 0; i < 19 * 8 * 6; i += 3) {
    const [a, b, c] = [0, 1, 2].map(q => N.idx[i + q] * 3),
      v = (x, y) => [0, 1, 2].map(q => N.pos[y + q] - N.pos[x + q]),
      [u, w] = [v(a, b), v(a, c)],
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (n[0] * N.nor[a] + n[1] * N.nor[a + 1] + n[2] * N.nor[a + 2] > 0) gut++;
  }
  assert.equal(gut, 19 * 16);
});

test('the generator is as large as his, stands on the ground on wheels and feet, its sockets are where the plugs go; coarse enough for the garden', () => {
  const N = FMSTROM.aggregat({ grob: true }),
    E = maß(alle(N)),
    n = FNETZ.dreiecke(N);
  for (const g of Object.values(N))
    assert.ok(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite) && g.col.every(Number.isFinite));
  assert.ok(E[0][1] - E[0][0] > 0.68 && E[0][1] - E[0][0] < 0.78, `${E[0]}`);
  assert.ok(E[1][1] - E[1][0] > 0.55 && E[1][1] - E[1][0] < 0.66, `${E[1]}`);
  assert.ok(E[2][0] > -0.004 && E[2][0] < 0.001 && E[2][1] > 0.54 && E[2][1] < 0.6, `${E[2]}`);
  assert.ok(n > 2500 && n < 9000, `${n}`);
  for (const d of [FMSTROM.AGG.dose, FMSTROM.AGG.cee]) {
    assert.ok(abs(hypot(...d.d) - 1) < 0.01);
    const P = alle(N).filter(p => hypot(p[0] - d.p[0], p[1] - d.p[1], p[2] - d.p[2]) < 0.04);
    assert.ok(P.length > 20, 'there is a socket');
  }
});

test('the reel has three sockets on one side, the plugs fit into them', () => {
  const N = FMSTROM.trommel(),
    E = maß(alle(N));
  assert.ok(E[2][0] >= 0 && E[2][1] > 0.33 && E[2][1] < 0.38, `${E[2]}`);
  assert.equal(FMSTROM.TR.dosen.length, 3);
  for (const { p } of FMSTROM.TR.dosen) assert.ok(hypot(p[0], p[2] - 0.17) < 0.1 && p[1] > 0.08);
  for (const b of [false, true]) {
    const S = maß(alle(FMSTROM.stecker(b)));
    assert.ok(abs(S[1][1] - FMSTROM.STECKER[+b]) < 1e-6, `${S[1]}`);
  }
});

test('the two tools: the cord leaves the router behind its head, hose and cord leave the sander at its tail; one can hold them', () => {
  const B = FBRETT.ok({ l: 398, b: 250, h: 30 }),
    F = alle(FMWERK.fraese(B)),
    S = alle(FMWERK.schleifer());
  for (const [P, ...K] of [
    [F, FMWERK.KORD],
    [S, FMWERK.KORD2, FMWERK.ROHR],
  ])
    for (const q of K) {
      const d = min(...P.map(p => hypot(p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2])));
      assert.ok(d < 0.02, `${d}`);
      assert.ok(q.d[1] < -0.8, 'to the back');
    }
  // round where one holds the router it is as thick as the hand's place says
  const dick = max(...F.filter(p => abs(p[2] - FMWERK.FR.griff) < 0.012 && p[1] > -0.036).map(p => hypot(p[0], p[1])));
  assert.ok(abs(dick - FMWERK.FR.r) < 0.0025, `${dick}`);
  const hoch = maß(S)[2][1];
  assert.ok(abs(hoch - FMWERK.SL.h) < 0.004, `${hoch}`);
});
