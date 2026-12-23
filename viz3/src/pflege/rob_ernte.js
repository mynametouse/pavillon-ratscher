// ===================== v25-roboter 16: a harvest that comes to you (ROBERNTE, pure) =====================
// A net stretched under a fruit tree, high behind, low in front, a valley down its middle: what falls rolls down to one place, along a halved pipe of larch
// and into the crate. Nobody has to climb or bend. Beside it lean the two hand tools that spare the back: a ball of wires on a stick that picks up what
// lies in the grass, a comb for berries.
//   ROBERNTE.netz(K, o)      o.w, o.d       → { top, b, t, dreh }         moves: 'haufen' (the fruit in the crate), 'apfel' (one apple, copied by the runtime)
//   ROBERNTE.hoehe(o)        (x, y) → z of the net          ROBERNTE.masse(o)       ROBERNTE.rolle(o, x, y, z0, k)  → [[t, x, y, z, rolled] …] the way of an apple
import { ROBFORM } from './rob_form.js';
export const ROBERNTE = (() => {
  const { sin, cos, PI, abs, hypot, max, min, sqrt, pow, floor } = Math;
  const w01 = (...v) => ROBFORM.wurf(...v),
    eck = (b, h, k = 0.003) => ROBFORM.eckig(b, h, k);
  function masse(o) {
    const hw = o.w / 2 - 0.12,
      y0 = -o.d / 2 + 0.16,
      y1 = o.d / 2 - 1.05; // in front of it the chute and the crate
    return {
      hw,
      y0,
      y1,
      hinten: 1.34,
      vorn: 0.62,
      tal: 0.46, // so much higher are the corners in front than the middle
      stamm: [0, (y0 + y1) / 2 - 0.1, 0.24],
      rinne: [
        [0, y1 - 0.07, 0.6],
        [0, y1 + 0.5, 0.43],
      ],
      kiste: { x: 0, y: y1 + 0.75, l: 0.6, b: 0.4, h: 0.3, z: 0.02 },
    };
  }
  // the net: falls to the front, its middle deeper the further it comes, a little sag between the poles
  function hoehe(o) {
    const M = masse(o);
    return (x, y) => {
      const v = max(0, min(1, (y - M.y0) / (M.y1 - M.y0))),
        u = x / M.hw,
        s = 1 - u * u;
      return (
        M.hinten +
        (M.vorn - M.hinten) * v +
        M.tal * pow(abs(u), 1.35) * v -
        0.13 * s * sin(PI * v) * (0.6 + 0.4 * v) -
        0.05 * s * (1 - v)
      );
    };
  }
  // an apple: falls, jumps twice, rolls the way the net leans, runs down the chute, drops into the crate
  function rolle(o, x, y, z0, k = 1, r = 0.036) {
    const M = masse(o),
      h = hoehe(o),
      L = [],
      dt = 1 / 30;
    let t = 0,
      z = z0,
      vx = 0.25 * (w01(k, 1) - 0.5),
      vy = 0.25 * (w01(k, 2) - 0.5),
      vz = 0,
      um = 0,
      luft = true;
    const halt = () => L.push([t, x, y, z, um]);
    halt();
    for (let i = 0; i < 900; i++) {
      t += dt;
      const e = 0.02,
        n = [-(h(x + e, y) - h(x - e, y)) / (2 * e), -(h(x, y + e) - h(x, y - e)) / (2 * e)];
      if (luft) {
        vz -= 9.81 * dt;
        z += vz * dt;
        x += vx * dt;
        y += vy * dt;
        const b = h(x, y) + r;
        if (z <= b) {
          z = b;
          if (vz < -0.9) {
            // the net gives way and throws it up again, less every time
            vz = -vz * 0.27;
            vx += n[0] * 0.5;
            vy += n[1] * 0.5;
          } else luft = false;
        }
      } else {
        vx += (n[0] * 5.2 - vx * 1.5) * dt;
        vy += (n[1] * 5.2 - vy * 1.5) * dt;
        // round the trunk's collar
        const dx = x - M.stamm[0],
          dy = y - M.stamm[1],
          d = hypot(dx, dy) || 1e-6,
          rs = M.stamm[2] + r;
        if (d < rs) {
          x = M.stamm[0] + (dx / d) * rs;
          y = M.stamm[1] + (dy / d) * rs;
          vx += (dx / d) * 0.1 + (abs(dx) < 0.02 ? 0.12 : 0);
        }
        x += vx * dt;
        y += vy * dt;
        um += (hypot(vx, vy) * dt) / r;
        x = max(-M.hw + 0.05, min(M.hw - 0.05, x));
        z = h(x, y) + r;
      }
      if (i % 2 === 0) halt();
      if (y >= M.rinne[0][1] && abs(x) < 0.12) break;
      if (y > M.y1 - 0.02) {
        y = M.y1 - 0.02;
        vy = 0;
        vx -= Math.sign(x) * 0.6 * dt * 8;
      }
    }
    // the chute
    const [a, b] = M.rinne,
      l = hypot(b[1] - a[1], b[2] - a[2]);
    let s = 0,
      v = max(0.35, hypot(vx, vy));
    const x0 = x;
    while (s < l) {
      t += 1 / 20;
      v = min(1.5, v + 1.1 / 20);
      s = min(l, s + v / 20);
      um += v / 20 / r;
      const f = s / l;
      L.push([t, x0 * (1 - f) * cos(s * 14) * 0.6, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f + r - 0.012, um]);
    }
    // … over its end into the crate
    let zz = L[L.length - 1][3],
      w = 0,
      yy = b[1];
    const boden = M.kiste.z + 0.2;
    while (zz > boden) {
      t += 1 / 30;
      w -= 9.81 / 30;
      zz = max(boden, zz + w / 30);
      yy += (v * 0.55) / 30;
      L.push([t, 0.02 * (w01(k, 7) - 0.5), min(M.kiste.y + 0.05, yy), zz, um]);
    }
    return L;
  }
  const wo = (L, t) => {
    if (t <= 0) return L[0];
    let a = 0,
      b = L.length - 1;
    if (t >= L[b][0]) return L[b];
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (L[m][0] <= t) a = m;
      else b = m;
    }
    const f = (t - L[a][0]) / (L[b][0] - L[a][0] || 1);
    return L[a].map((q, i) => q + (L[b][i] - q) * f);
  };

  // a crate of slats
  function kiste(R, x, y, z, l, b, h, k) {
    const brett = (p, q, br, di, auf, i) => R.zug('holz', [p, q], eck(br, di, 0.002), { biege: 0, auf, lang: 0.9, ab: 2 * w01(k, i) }); // prettier-ignore
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) brett([x + sx * (l / 2 - 0.022), y + sy * (b / 2 - 0.022), z], [x + sx * (l / 2 - 0.022), y + sy * (b / 2 - 0.022), z + h], 0.026, 0.026, [0, 1, 0], sx * 2 + sy); // prettier-ignore
    for (let i = 0; i < 3; i++) {
      const zz = z + 0.045 + (i * (h - 0.09)) / 2;
      for (const s of [-1, 1]) {
        brett([x - l / 2, y + s * (b / 2 - 0.0045), zz], [x + l / 2, y + s * (b / 2 - 0.0045), zz], 0.009, 0.078, [0, 0, 1], 10 + i * 2 + s); // prettier-ignore
        brett([x + s * (l / 2 - 0.0045), y - b / 2 + 0.0095, zz], [x + s * (l / 2 - 0.0045), y + b / 2 - 0.0095, zz], 0.009, 0.078, [0, 0, 1], 20 + i * 2 + s); // prettier-ignore
      }
    }
    for (let i = 0; i < 5; i++) {
      const yy = y - b / 2 + 0.05 + (i * (b - 0.1)) / 4;
      brett([x - l / 2 + 0.01, yy, z + 0.012], [x + l / 2 - 0.01, yy, z + 0.012], 0.066, 0.009, [0, 0, 1], 30 + i);
    }
  }
  function netz(K, o) {
    const M = masse(o),
      h = hoehe(o),
      R = ROBFORM.kit(K),
      { F } = R;
    ROBFORM.NETZ[`ernte${o.w}|${o.d}`] = h;
    // ---- poles of peeled robinia, their guys ----
    K.phase(1);
    K.teil('Pfahl');
    const P = [];
    for (const s of [-1, 1]) for (const v of [0, 0.52, 1]) P.push([s * M.hw, M.y0 + (M.y1 - M.y0) * v]);
    P.push([0, M.y0]);
    for (const [i, [x, y]] of P.entries()) {
      const z = h(x, y) + 0.09,
        a = [x * 1.045, y + (y - (M.y0 + M.y1) / 2) * 0.05];
      R.zug('holz', [[a[0], a[1], -0.12], [(a[0] + x) / 2 + 0.008 * sin(i * 5), (a[1] + y) / 2, z * 0.5], [x, y, z]], ROBFORM.rund(0.027, 9), { biege: 0.3, lang: 1.1, ab: 2 * w01(i, 3) }); // prettier-ignore
      F.dreh('saat', [x, y, z - 0.002], [[0, 0], [0.0265, 0], [0.024, 0.005], [0, 0.006]], { seg: 9 }); // prettier-ignore
      F.ring('seil', [x, y, z - 0.09], 0.029, 0.0038, { seg: 14 });
      F.ring('seil', [x, y, z - 0.082], 0.029, 0.0038, { seg: 14 });
      // a guy to a peg, outwards
      {
        const l = hypot(x, y - (M.y0 + M.y1) / 2) || 1,
          d = [x / l, (y - (M.y0 + M.y1) / 2) / l],
          e = [x + d[0] * 0.42, y + d[1] * 0.42];
        if (abs(e[0]) < o.w / 2 + 0.35 && abs(e[1]) < o.d / 2 + 0.35) {
          F.rohr('seil', [[x + d[0] * 0.03, y + d[1] * 0.03, z - 0.085], [e[0], e[1], 0.035]], 0.0024, { biege: 0, seg: 5 }); // prettier-ignore
          R.zug('holz', [[e[0] + d[0] * 0.03, e[1] + d[1] * 0.03, -0.1], [e[0] - d[0] * 0.03, e[1] - d[1] * 0.03, 0.085]], eck(0.024, 0.02), { biege: 0, lang: 0.5, auf: [d[1], -d[0], 0] }); // prettier-ignore
        }
      }
    }
    // ---- the net with its rope all round, open for the trunk, a collar of cloth there ----
    K.phase(2);
    K.teil('Netz');
    R.put({ art: 'segel', name: `ernte${o.w}|${o.d}`, x0: -M.hw, x1: M.hw, y0: M.y0, y1: M.y1, nx: 26, ny: 24, loch: M.stamm }, 'rob_netz'); // prettier-ignore
    const saum = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    for (const L of [
      saum(t => [-M.hw + 2 * M.hw * t, M.y0], 14),
      saum(t => [-M.hw + 2 * M.hw * t, M.y1], 14),
      saum(t => [-M.hw, M.y0 + (M.y1 - M.y0) * t], 12),
      saum(t => [M.hw, M.y0 + (M.y1 - M.y0) * t], 12),
    ])
      F.rohr('seil', L.map(([x, y]) => [x, y, h(x, y)]), 0.0042, { biege: 0, seg: 5 }); // prettier-ignore
    const [sx, sy, sr] = M.stamm,
      nk = 26,
      kr = (r, z, w) => [sx + r * cos(w), sy + r * sin(w), z];
    // the collar: a sleeve that climbs up the bark, tied with a rope
    const ringe = [
      [sr + 0.045, -0.004],
      [sr - 0.02, 0.012],
      [sr * 0.78, 0.09],
      [sr * 0.7, 0.17],
      [sr * 0.74, 0.215],
    ];
    R.put({ art: 'manschette', c: [sx, sy], ringe, n: nk, name: `ernte${o.w}|${o.d}`, netz: true }, 'rob_netz');
    F.rohr('seil', Array.from({ length: nk + 1 }, (_, i) => kr(sr * 0.715, h(sx, sy) + 0.17 + 0.006 * sin(i), (i / nk) * 2 * PI)), 0.0036, { biege: 0, seg: 5 }); // prettier-ignore
    // ---- chute and crate ----
    K.phase(3);
    K.teil('Rinne');
    const [ra, rb] = M.rinne,
      hr = [];
    for (let i = 0; i <= 8; i++) hr.push([0.064 * cos(PI + (i / 8) * PI), 0.064 * sin(PI + (i / 8) * PI)]);
    for (let i = 8; i >= 0; i--) hr.push([0.053 * cos(PI + (i / 8) * PI), 0.053 * sin(PI + (i / 8) * PI)]);
    R.zug(
      'holz',
      [
        [0, ra[1] - 0.05, ra[2] + 0.055 + 0.015],
        [0, rb[1], rb[2] + 0.055],
      ],
      hr,
      { biege: 0, lang: 1.2, ab: 0.3 }
    );
    for (const [y, z] of [
      [ra[1] + 0.1, ra[2] - 0.035],
      [rb[1] - 0.06, rb[2] + 0.005],
    ]) {
      for (const s of [-1, 1]) R.zug('holz', [[s * 0.13, y, -0.08], [s * 0.062, y, z + 0.045]], eck(0.03, 0.022), { biege: 0, lang: 0.8, auf: [0, 1, 0], ab: s + 1 }); // prettier-ignore
      R.zug(
        'holz',
        [
          [-0.1, y, z - 0.012],
          [0.1, y, z - 0.012],
        ],
        eck(0.022, 0.03),
        { biege: 0, lang: 0.8 }
      );
    }
    K.teil('Kiste');
    const q = M.kiste;
    kiste(R, q.x, q.y, q.z, q.l, q.b, q.h, 1);
    // straw on its bottom, so that nothing gets a bruise
    const S = [];
    for (let i = 0; i < 60; i++) S.push([q.x + (w01(i, 1) - 0.5) * (q.l - 0.08), q.y + (w01(i, 2) - 0.5) * (q.b - 0.08), q.z + 0.03 + 0.03 * w01(i, 3), 0, 0, 1, 0.01]); // prettier-ignore
    R.put({ art: 'schnipsel', k: 3, n: 130, l: 0.08, orte: S, stroh: true });
    // an empty one waits beside it, the full one goes into the cellar
    kiste(R, q.x + 0.78, q.y - 0.1, 0.01, q.l, q.b, q.h, 2);
    // the fruit in it: three layers, more of them the longer it stands there (pflege/rob_leben_ernte.js lifts it)
    const H = ROBFORM.kit(K, 'haufen'),
      L = [];
    for (let e = 0; e < 3; e++)
      for (let i = 0; i < 6 - (e % 2); i++)
        for (let j = 0; j < 4 - (e % 2); j++) {
          const k = e * 40 + i * 5 + j;
          L.push([q.x - q.l / 2 + 0.075 + (i + (e % 2) * 0.5) * 0.09 + 0.012 * (w01(k, 1) - 0.5), q.y - q.b / 2 + 0.065 + (j + (e % 2) * 0.5) * 0.088 + 0.012 * (w01(k, 2) - 0.5), q.z + 0.075 + e * 0.062 + 0.012 * w01(k, 3), 0.034 + 0.007 * w01(k, 4), k]); // prettier-ignore
        }
    H.apfel({ orte: L });
    // ---- the hand tools at the pole ----
    K.teil('Rollsammler');
    rollsammler(K, -M.hw * 1.03, M.y1 + 0.53); // (its stick leans at the pole)
    K.teil('Beerenkamm');
    beerenkamm(R, q.x + 0.82, q.y - 0.1, 0.027);
    // one apple, for the runtime to copy: it lies in the crate
    K.teil('Apfel');
    ROBFORM.kit(K, 'apfel').apfel({
      orte: [[q.x + 0.05, q.y + 0.02, q.z + 0.27, 0.036, 7]],
      fein: true,
      feld: 'apfel',
    });
    K.col(q.x - q.l / 2, q.x + q.l / 2, q.y - q.b / 2, q.y + q.b / 2, 0, q.h);
    K.col(q.x + 0.78 - q.l / 2, q.x + 0.78 + q.l / 2, q.y - 0.1 - q.b / 2, q.y - 0.1 + q.b / 2, 0, q.h);
    for (const [x, y] of P) K.col(x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, h(x, y));
    return { top: M.hinten + 0.12, b: o.w, t: o.d, dreh: { netz: true } };
  }
  // a ball of springy wires on a stick, apples and nuts press themselves in
  function rollsammler(K, x, y) {
    const R = ROBFORM.kit(K);
    R.stelle = { x, y, z: 0.115, k: 23 };
    const { F } = R,
      r = 0.115,
      b = 0.14;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 2 * PI,
        P = [];
      for (let j = 0; j <= 8; j++) {
        const u = -1 + (2 * j) / 8,
          q = r * sqrt(max(0, 1 - pow(abs(u), 2.4))) + 0.02;
        P.push([u * b, q * cos(a), q * sin(a)]);
      }
      F.rohr('stahl', P, 0.0012, { biege: 0, seg: 4 });
    }
    for (const s of [-1, 1]) {
      F.dreh(
        'gruen',
        [s * b - 0.006, 0, 0],
        [
          [0, 0],
          [0.026, 0],
          [0.026, 0.012],
          [0, 0.012],
        ],
        { ax: 'x', seg: 16 }
      );
      F.rohr('stahl', [[s * (b + 0.012), 0, 0], [s * (b + 0.022), 0, 0.03], [s * 0.1, 0, 0.17], [s * 0.018, 0, 0.22]], 0.0032, { biege: 0.03, seg: 6 }); // prettier-ignore
    }
    F.dreh(
      'dunkel',
      [0, 0, 0.2],
      [
        [0, 0],
        [0.017, 0],
        [0.019, 0.01],
        [0.017, 0.09],
        [0, 0.09],
      ],
      { seg: 14 }
    );
    R.zug(
      'holz',
      [
        [0, 0, 0.28],
        [0, 0, 1.22],
      ],
      ROBFORM.rund(0.0135, 10),
      { biege: 0, lang: 1.2 }
    );
    F.dreh(
      'gruen',
      [0, 0, 1.14],
      [
        [0, 0],
        [0.0165, 0],
        [0.018, 0.02],
        [0.017, 0.1],
        [0.012, 0.112],
        [0, 0.114],
      ],
      { seg: 14 }
    );
    const A = [];
    for (let i = 0; i < 7; i++) A.push([(w01(i, 1) - 0.5) * 0.17, (w01(i, 2) - 0.5) * 0.1, -0.055 + 0.05 * floor(i / 4), 0.03, i + 60]); // prettier-ignore
    R.apfel({ orte: A });
  }
  // a comb with a box behind it: one strokes through the bush and the berries stay in it
  function beerenkamm(R0, x, y, z) {
    const R = ROBFORM.kit(R0.K);
    R.stelle = { x, y, z, w: 24 };
    const { F } = R;
    F.kasten('rot', -0.06, 0.06, -0.09, 0.03, 0.003, 0.008, 0.002);
    for (const s of [-1, 1]) F.kasten('rot', s * 0.06 - 0.002, s * 0.06 + 0.002, -0.09, 0.03, 0.003, 0.062, 0.001);
    F.kasten('rot', -0.06, 0.06, -0.092, -0.088, 0.003, 0.066, 0.001);
    F.kasten('rot', -0.06, 0.06, -0.09, -0.03, 0.06, 0.064, 0.001);
    for (let i = 0; i < 13; i++) F.rohr('stahl', [[-0.054 + i * 0.009, 0.02, 0.007], [-0.054 + i * 0.009, 0.08, 0.009], [-0.054 + i * 0.009, 0.108, 0.02]], 0.0013, { biege: 0.02, seg: 4 }); // prettier-ignore
    R.zug(
      'holz',
      [
        [0, -0.05, 0.066],
        [0, -0.05, 0.098],
        [0, 0.0, 0.106],
      ],
      ROBFORM.rund(0.0095, 9),
      { biege: 0.02, lang: 0.5 }
    );
  }
  return { netz, hoehe, masse, rolle, wo };
})();
if (typeof window !== 'undefined') window.ROBERNTE = ROBERNTE;
