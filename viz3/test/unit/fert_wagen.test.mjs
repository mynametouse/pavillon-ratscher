// V42: the carts that bring the wood from place to place (fert/fert_wagen.js): sound nets, nothing floats, every board has its place, and a way one can go
import test from 'node:test';
import assert from 'node:assert/strict';
import { FBLOCK } from '../../src/fert/fert_block.js';
import { FNETZ } from '../../src/fert/fert_netz.js';
import { FWAGEN as W } from '../../src/fert/fert_wagen.js';
const D2R = Math.PI / 180,
  GROSS = [...FBLOCK.GROESSEN, { l: 348, b: 200, h: 30 }, { l: 498, b: 300, h: 35 }],
  // every corner in the cart's frame (z up)
  ecken = (R, f = () => true) =>
    Object.entries(R)
      .filter(([k]) => f(k))
      .flatMap(([, n]) => Array.from({ length: n.pos.length / 3 }, (_, i) => [n.pos[i * 3], -n.pos[i * 3 + 2], n.pos[i * 3 + 1]])), // prettier-ignore
  kasten = P => [0, 1, 2].map(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]);
// the eight corners of a board l × b × h that lies as brett and platte say
function brett([x, y, z, az, kx, ky], l, b, h) {
  const m = FNETZ.reihe(FNETZ.an(x, y, z), FNETZ.um.z(-az * D2R), FNETZ.um.x(kx * D2R), FNETZ.um.y(-ky * D2R));
  return [-1, 1].flatMap(u =>
    [-1, 1].flatMap(v =>
      [-1, 1].map(w => {
        const p = [(u * l) / 2, (v * b) / 2, (w * h) / 2];
        return [0, 1, 2].map(k => m[k * 3] * p[0] + m[k * 3 + 1] * p[1] + m[k * 3 + 2] * p[2] + m[9 + k]);
      })
    )
  );
}
test('three carts, light enough to draw, as large as they say', () => {
  for (const [was, R] of [
    ['bretter', W.ding('bretter', { rechen: true, faecher: 12 })],
    ['block', W.ding('block', { quer: true })],
  ]) {
    const M = W.MASS[was],
      [x, y, z] = kasten(ecken(R));
    assert.ok(FNETZ.dreiecke(R) < 6000, `${was}: ${FNETZ.dreiecke(R)} triangles`);
    for (const g of Object.values(R)) for (const k of ['pos', 'nor', 'col']) assert.ok(g[k].every(Number.isFinite), was + ' ' + k); // prettier-ignore
    assert.ok(Math.abs(z[0]) < 0.002, `${was} stands on the floor: ${z[0]}`);
    assert.ok(Math.abs(z[1] - M.h) < 0.012, `${was}: ${z[1]} high, not ${M.h}`);
    assert.ok(x[1] - x[0] < M.w + 0.02, `${was}: ${x[1] - x[0]} broad, not ${M.w}`);
    if (was === 'bretter') assert.ok(Math.abs(y[1] - y[0] - M.l) < 0.012, `${y[1] - y[0]} long, not ${M.l}`);
  }
});
test('the bar is where his hands go, the pedal where his foot goes', () => {
  for (const [was, R] of [
    ['bretter', W.rollwagen()],
    ['block', W.hubwagen()],
  ]) {
    const E = ecken(R, k => k.startsWith('fest'));
    for (const g of W.MASS[was].griff) {
      const nah = Math.min(...E.filter(p => Math.abs(p[0] - g[0]) < 0.12).map(p => Math.hypot(p[1] - g[1], p[2] - g[2]))); // prettier-ignore
      assert.ok(nah < 0.019, `${was}: nothing to hold at ${g}: ${nah}`);
    }
  }
  const [hy, hz] = W.hebelOrt(W.MASS.bretter).slice(1),
    f = W.MASS.bretter.fuss,
    r = W.MASS.bretter.rollen[0];
  assert.ok(Math.abs(f[0] - r[0]) < 0.01 && Math.abs(f[1] - (r[1] + hy - 0.082)) < 0.02 && Math.abs(f[2] - hz) < 0.03);
});
test('all boards of a block find their place: on the shelves, side by side, none in another', () => {
  for (const B of GROSS) {
    const P = FBLOCK.plan(B),
      n = P.n,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      Z = W.ROLL.boden;
    for (const nass of [false, true]) {
      const K = Array.from({ length: n }, (_, i) => kasten(brett(W.brett(i, n, B, nass), l, b, h)));
      K.forEach((k, i) => {
        const o = k[2][0] > Z[1] - 0.05 ? 1 : 0,
          hoch = k[2][0] - Z[o];
        assert.ok(hoch > W.RH - 0.002, `${B.l} ${nass} board ${i} sinks into the shelf: ${hoch}`);
        assert.ok(
          k[2][1] < (o ? 1.0 : Z[1] - W.ROLL.dick - 0.005),
          `${B.l} ${nass} board ${i} is too high: ${k[2][1]}`
        );
        assert.ok(k[1][0] > -0.4 && k[1][1] < 0.4, `${B.l} ${nass} board ${i} stands over the end: ${k[1]}`);
        // (their boxes: a hair for the boards that lie a little askew)
        for (let j = 0; j < i; j++) {
          const q = K[j],
            in_ = [0, 1, 2].map(a => Math.min(k[a][1], q[a][1]) - Math.max(k[a][0], q[a][0]));
          if (nass) {
            // on edge and leaning alike: the gap between them, measured across
            const luft = Math.abs(W.brett(i, n, B, true)[1] - W.brett(j, n, B, true)[1]) * Math.cos(4.2 * D2R) - h;
            if (in_[2] > 0.1) assert.ok(luft > 0.012, `${B.l}: no air between ${j} and ${i}: ${luft}`);
          } else assert.ok(Math.min(...in_) < 0.0005, `${B.l}: ${j} in ${i}: ${in_}`);
        }
      });
      // nothing floats: whatever is not the lowest one lies on two strips on the one below
      if (!nass)
        for (let i = 0; i < n; i++)
          for (const [, , z] of W.leisten(i, n, B)) assert.ok(Math.abs(z + W.ROLL.leiste[1] / 2 - W.brett(i, n, B)[2] + h / 2) < 1e-6); // prettier-ignore
    }
  }
});
test('the panels lean on their cart, the block lies on its broad side before the handle', () => {
  for (const B of GROSS) {
    const P = FBLOCK.plan(B);
    for (let i = 0; i < P.platten; i++) {
      const k = kasten(brett(W.platte(i, P), P.l / 1000, P.w / 1000, 0.018));
      assert.ok(k[2][0] > 0.185 && k[1][0] > -0.625 && k[1][1] < 0.625, `${B.l} panel ${i}: ${k}`);
      assert.ok(Math.abs(k[0][0]) < 0.375 && Math.abs(k[0][1]) < 0.375, `${B.l} panel ${i} stands over: ${k[0]}`);
    }
    const L = W.blockLage(P);
    assert.ok(L.b >= L.h && L.y - L.l / 2 > -0.33, JSON.stringify(L));
  }
});
const WEGE = {
  gerade: { was: 'bretter', von: { x: 0, y: 0, az: 90 }, nach: { x: 3, y: 0, az: 90 }, P: [[0, 0], [3, 0]] }, // prettier-ignore
  verkehrt: { was: 'bretter', von: { x: 0, y: 0, az: 270 }, nach: { x: 3, y: 0, az: 270 }, P: [[0, 0], [3, 0]] }, // prettier-ignore
  ecken: { was: 'bretter', von: { x: 0, y: 0, az: 0 }, nach: { x: 3.6, y: 3.2, az: 0 }, P: [[0, 0], [0, 1.6], [3.6, 1.6], [3.6, 3.2]] }, // prettier-ignore
  querein: { was: 'bretter', von: { x: 0, y: 0, az: 90 }, nach: { x: 3.4, y: 0, az: 0 }, P: [[0, 0], [3.4, 0]] }, // prettier-ignore
  lang: { was: 'bretter', von: { x: 0, y: 0, az: 0 }, nach: { x: 7, y: 4, az: 180 }, P: [[0, 0], [0, 4], [3, 5], [7, 5], [7, 4]] }, // prettier-ignore
  kurz: { was: 'bretter', von: { x: 0, y: 0, az: 0 }, nach: { x: 1.6, y: 0.2, az: 0 }, P: [[0, 0], [1.6, 0.2]] }, // prettier-ignore
  block: { was: 'block', von: { x: 0, y: 0, az: 90 }, nach: { x: 3.6, y: 1, az: 45 }, P: [[0, 0], [1.8, 0], [3.6, 1]] }, // prettier-ignore
  platten: { was: 'platten', von: { x: 0, y: 0, az: 90 }, nach: { x: 4, y: 1.2, az: 45 }, P: [[0, 0], [2.6, 0], [4, 1.2]] }, // prettier-ignore
  arm: { was: 'arm', von: { x: 0, y: 0, az: 180 }, nach: { x: 1.4, y: 0.3, az: 180 }, P: [[0, 0], [1.4, 0.3]] }, // prettier-ignore
  still: { was: 'bretter', von: { x: 1, y: 1, az: 30 }, nach: { x: 1, y: 1, az: 30 }, P: [[1, 1]] },
};
const kopie = w => JSON.parse(JSON.stringify(w));
test('a trip begins and ends where the cart stands, and nothing jumps but at the cut', () => {
  for (const [name, f] of Object.entries(WEGE)) {
    const T = W.bahn(f),
      a = kopie(W.bei(T, 0)),
      z = kopie(W.bei(T, T.d));
    assert.ok(T.d >= 2.4 && T.d <= 7, `${name}: ${T.d} s`);
    const recht = (w, p, was) => {
      const weg = Math.hypot(w.x - p.x, w.y - p.y),
        dreh = Math.abs(W.wrap(w.az - p.az));
      assert.ok(weg < 0.06, `${name} ${was}: ${weg} m off`);
      assert.ok(dreh < 0.5 || Math.abs(dreh - 180) < 0.5, `${name} ${was}: turned by ${dreh}`);
    };
    recht(a, f.von, 'begins');
    recht(z, f.nach, 'ends');
    let vor = null,
      schnitte = 0;
    for (let t = 0; t <= T.d + 1e-9; t += 1 / 60) {
      const w = kopie(W.bei(T, t));
      if (vor) {
        const v = Math.hypot(w.x - vor.x, w.y - vor.y) * 60,
          m = Math.hypot(w.mann[0] - vor.mann[0], w.mann[1] - vor.mann[1]) * 60;
        if (w.schnitt !== vor.schnitt) {
          schnitte++;
          assert.ok(v / 60 > 1, `${name}: a cut of ${v / 60} m looks like a stumble`);
          assert.ok(Math.abs(t - T.tq) < 0.02, `${name}: cut at ${t}, not at ${T.tq}`);
        } else {
          assert.ok(v < 1.45, `${name} ${t}: ${v} m/s`);
          assert.ok(m < 1.6, `${name} ${t}: he runs, ${m} m/s`);
          assert.ok(Math.abs(w.az - vor.az) * 60 < 260, `${name} ${t}: whirls round`);
        }
      }
      vor = w;
    }
    assert.equal(schnitte, /lang|ecken/.test(name) ? 1 : 0, name);
    // at last the castors trail: the pedal is where his foot looks for it
    for (const [w] of z.rollen) assert.ok(Math.abs(W.wrap(w)) < 25, `${name}: castor at ${w}`);
  }
});
test('it rolls on its wheels, and evenly', () => {
  const T = W.bahn(WEGE.gerade),
    w = kopie(W.bei(T, T.d));
  for (const [, r] of w.rollen) assert.ok(Math.abs(r * W.MASS.bretter.rad - 3) < 0.02, `${r * W.MASS.bretter.rad} m`);
  // between start and stop as fast as one walks behind it
  const v = kopie(W.bei(T, T.d / 2)).v;
  assert.ok(v > 1.05 && v < 1.35, `${v} m/s`);
  // he stands behind it, the bar within reach
  assert.ok(Math.abs(w.mann[0] - (3 - W.MASS.bretter.mann)) < 0.01 && Math.abs(w.mann[1]) < 0.01);
});
test('seconds of a way: never less than one can follow, never longer than seven', () => {
  let vor = 0;
  for (let m = 0.3; m < 30; m += 0.1) {
    const d = W.dauer(m);
    assert.ok(d >= 2.4 && d <= 7 && d >= vor - 1.2, `${m} m: ${d}`);
    vor = d;
  }
  assert.equal(W.dauer(20), 7);
  assert.ok(Math.abs(W.dauer(3) - 4.4) < 0.3);
});
test('the trolley costs about what is said', () => {
  const eur = W.TEILE.reduce((s, t) => s + t[1], 0);
  assert.ok(eur >= 70 && eur <= 90, `${eur} €`);
});
