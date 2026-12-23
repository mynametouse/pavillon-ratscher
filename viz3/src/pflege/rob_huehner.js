// ===================== v25-roboter 18: hens that help (ROBHUEHNER, pure) =====================
// They scratch, eat snails and what falls in the kitchen, and lay eggs. What makes them little work is the house: its hatch goes up with the sun and down when the last one
// is in, the feeder and the drinker last a week, it stands on legs so that no rat likes it, the eggs roll into a nest one reaches from outside.
//   ROBHUEHNER.bau(K, o)      → { top, b, t, dreh }      moves: 'klappe' (dreh.klappe { hub }), 'nest' (the lid, dreh.nest { um, auf }), 'eier'
//   ROBHUEHNER.masse()        the run, the ramp, the hatch: where hens can be
import { ROBFORM } from './rob_form.js';
export const ROBHUEHNER = (() => {
  const { sin, cos, PI, hypot } = Math;
  const eck = (b, h, k = 0.003) => ROBFORM.eckig(b, h, k),
    w01 = (...v) => ROBFORM.wurf(...v);
  const M = {
    hw: 2.2,
    hd: 1.2,
    // the house: from … to, its floor, the eaves behind and in front
    x0: -2.1,
    x1: -0.86,
    y0: -0.62,
    y1: 0.5,
    boden: 0.52,
    hint: 1.32,
    vorn: 1.5,
    klappe: { y: -0.08, b: 0.27, h: 0.34, hub: 0.36 },
    rampe: { x: 0.22 }, // its foot
    auslauf: { x0: -0.55, x1: 2.0, y0: -1.0, y1: 1.0 },
    zaun: 1.02,
  };
  function bau(K) {
    const R = ROBFORM.kit(K),
      { F } = R,
      { x0, x1, y0, y1, boden } = M,
      zu = y => M.hint + ((M.vorn - M.hint) * (y - y0)) / (y1 - y0); // the underside of its roof
    const brett = (a, b, br, di, auf, k) => R.zug('holz', [a, b], eck(br, di), { biege: 0, auf, lang: 1.2, ab: 2 * w01(k, 13) }); // prettier-ignore
    // ---------------- the house on its legs ----------------
    K.phase(1);
    K.teil('Beine');
    for (const x of [x0 + 0.05, x1 - 0.05])
      for (const y of [y0 + 0.05, y1 - 0.05]) {
        F.kasten('beton', x - 0.09, x + 0.09, y - 0.09, y + 0.09, -0.03, 0.025, 0.006);
        brett([x, y, 0.026], [x, y, zu(y) - 0.002], 0.062, 0.062, [0, 1, 0], x * 7 + y);
        // a collar of zinc: nothing climbs over it
        F.dreh(
          'zink',
          [x, y, 0.3],
          [
            [0.046, 0.05],
            [0.095, 0.0],
            [0.0965, 0.0],
            [0.048, 0.052],
            [0.046, 0.05],
          ],
          { seg: 14 }
        );
      }
    K.teil('Boden');
    for (const y of [y0 + 0.02, (y0 + y1) / 2, y1 - 0.02])
      brett([x0, y, boden - 0.05], [x1, y, boden - 0.05], 0.04, 0.06, [0, 0, 1], y * 9);
    for (let i = 0; i < 7; i++) {
      const y = y0 + ((i + 0.5) * (y1 - y0)) / 7;
      brett(
        [x0 + 0.002, y, boden - 0.01],
        [x1 - 0.002, y, boden - 0.01],
        (y1 - y0) / 7 - 0.002,
        0.02,
        [0, 0, 1],
        i + 70
      );
    }
    K.teil('Wand');
    const di = 0.019,
      nh = 5,
      wand = (y, h1, k, loecher) => {
        // a long wall of boards lying one over the other, with holes left out: [[a, b, z0, z1] …]
        const bh = (h1 - boden) / nh;
        for (let i = 0; i < nh; i++) {
          const z = boden + (i + 0.5) * bh;
          let S = [[x0, x1]];
          for (const [a, b, za, zb] of loecher) if (z > za - bh * 0.4 && z < zb + bh * 0.4) S = S.flatMap(([p, q]) => (a > p && b < q ? [[p, a], [b, q]] : [[p, q]])); // prettier-ignore
          for (const [p, q] of S) brett([p, y, z], [q, y, z], di, bh - 0.003, [0, 0, 1], k + i * 3 + p);
        }
      };
    const fe = { a: x0 + 0.62, b: x1 - 0.12, z0: 0.98, z1: 1.25 }; // the window in front
    wand(y0 + di / 2, M.hint, 100, []);
    wand(y1 - di / 2, M.vorn, 130, [[fe.a, fe.b, fe.z0, fe.z1]]);
    // the gable ends: the one to the run has the hatch. (A flat board [[y, z] …] standing across, n: to which side it looks)
    const giebel = (n, x, P, d, k) => R.blech('holz', [x, 0, 0], P.map(([y, z]) => [-n * y, z]), [n, 0, 0], d, { deck: 1.7, ab: w01(k, 17) }); // prettier-ignore
    const q = M.klappe;
    for (const [x, k] of [
      [x0 + di / 2, 160],
      [x1 - di / 2, 190],
    ]) {
      const n = 6,
        bh = (M.vorn - boden) / n;
      for (let i = 0; i < n; i++) {
        const za = boden + i * bh,
          zb = za + bh - 0.003;
        // cut to the slope above
        const yb = z => (z <= M.hint ? y0 + di : y0 + ((z - M.hint) / (M.vorn - M.hint)) * (y1 - y0));
        const teile = k === 190 && za < boden + 0.02 + q.h - 0.02 ? [[y0 + di, q.y - q.b / 2], [q.y + q.b / 2, y1 - di]] : [[y0 + di, y1 - di]]; // prettier-ignore
        for (const [p, e] of teile) {
          const o0 = Math.max(p, za > M.hint ? yb(za) : p),
            o1 = Math.max(p, zb > M.hint ? yb(zb) : p);
          if (e - o0 < 0.03) continue;
          giebel(k === 190 ? 1 : -1, x, [[o0, za], [e, za], [e, zb], [Math.min(o1, e - 0.01), zb]], di, k + i + p); // prettier-ignore
        }
      }
    }
    K.teil('Fenster');
    // wire instead of glass, a frame round it, a shutter for the winter hooked up above
    for (const z of [fe.z0, fe.z1])
      R.zug(
        'weiss',
        [
          [fe.a - 0.03, y1 + 0.006, z],
          [fe.b + 0.03, y1 + 0.006, z],
        ],
        eck(0.026, 0.034),
        { biege: 0 }
      );
    for (const x of [fe.a - 0.012, fe.b + 0.012]) R.zug('weiss', [[x, y1 + 0.006, fe.z0], [x, y1 + 0.006, fe.z1]], eck(0.026, 0.034), { biege: 0, auf: [1, 0, 0] }); // prettier-ignore
    K.box('rob_draht', fe.a, fe.b, y1 - 0.004, y1 - 0.002, fe.z0, fe.z1, 'z', { cast: false });
    // perches inside, straw on the floor
    for (const [y, z] of [[y0 + 0.24, 0.86], [y0 + 0.52, 0.78]]) R.zug('holz', [[x0 + 0.02, y, z], [x1 - 0.02, y, z]], ROBFORM.rund(0.022, 8), { biege: 0, lang: 1.1 }); // prettier-ignore
    const S = [];
    for (let i = 0; i < 70; i++) S.push([x0 + 0.08 + (x1 - x0 - 0.16) * w01(i, 1), y0 + 0.08 + (y1 - y0 - 0.16) * w01(i, 2), boden + 0.006 + 0.02 * w01(i, 3), 0, 0, 1, 0.02]); // prettier-ignore
    R.put({ art: 'schnipsel', k: 5, n: 160, l: 0.09, orte: S, stroh: true });
    // ---- a green roof ----
    K.teil('Dach');
    const ue = 0.07,
      ya = y0 - ue,
      yb = y1 + ue + 0.04,
      xa = x0 - ue,
      xb = x1 + ue,
      nd = 8,
      bt = (yb - ya) / nd,
      nei = [0, -(M.vorn - M.hint) / (y1 - y0), 1];
    for (let i = 0; i < nd; i++) {
      const y = ya + bt * (i + 0.5);
      brett([xa, y, zu(y) + 0.01], [xb, y, zu(y) + 0.01], bt - 0.003, 0.018, nei, 220 + i);
    }
    const hr = 0.08;
    for (const x of [xa - 0.009, xb + 0.009]) brett([x, ya - 0.018, zu(ya) + hr / 2 - 0.004], [x, yb + 0.018, zu(yb) + hr / 2 - 0.004], 0.018, hr, [0, 0, 1], 240 + x); // prettier-ignore
    for (const y of [ya - 0.009, yb + 0.009])
      brett([xa, y, zu(y) + hr / 2 - 0.004], [xb, y, zu(y) + hr / 2 - 0.004], 0.018, hr, [0, 0, 1], 250 + y);
    K.teil('Dachbegrünung');
    R.sedum({ x0: xa + 0.001, x1: xb - 0.001, y0: ya + 0.001, y1: yb - 0.001, z: [[ya, zu(ya) + 0.038], [yb, zu(yb) + 0.038]], k: 9, hoch: 0.026, dicht: 260 }); // prettier-ignore
    // ---- nest: a box one reaches from outside ----
    K.teil('Legenest');
    const nx0 = x0 + 0.06,
      nx1 = x0 + 0.56,
      ny = y1 + 0.3,
      nz = 0.62;
    for (let i = 0; i < 2; i++) brett([nx0, ny - 0.009, nz + 0.06 + i * 0.12], [nx1, ny - 0.009, nz + 0.06 + i * 0.12], 0.018, 0.117, [0, 0, 1], 260 + i); // prettier-ignore
    for (const x of [nx0 + 0.009, nx1 - 0.009]) giebel(x < x0 + 0.3 ? -1 : 1, x, [[y1, nz], [ny - 0.018, nz], [ny - 0.018, nz + 0.24], [y1, nz + 0.36]], 0.018, x * 3); // prettier-ignore
    brett([nx0, (y1 + ny) / 2, nz + 0.009], [nx1, (y1 + ny) / 2, nz + 0.009], 0.29, 0.018, [0, 0, 1], 270);
    const N = [];
    for (let i = 0; i < 40; i++) N.push([nx0 + 0.05 + (nx1 - nx0 - 0.1) * w01(i, 5), y1 + 0.03 + 0.22 * w01(i, 6), nz + 0.026 + 0.03 * w01(i, 7), 0, 0, 1, 0.015]); // prettier-ignore
    R.put({ art: 'schnipsel', k: 8, n: 110, l: 0.075, orte: N, stroh: true });
    const E = ROBFORM.kit(K, 'eier');
    for (let i = 0; i < 4; i++) {
      const r = 0.0215;
      E.F.dreh(i % 3 ? 'ei' : 'weiss', [nx0 + 0.15 + 0.062 * i + 0.01 * w01(i, 9), y1 + 0.05 + 0.05 * w01(i, 10), nz + 0.056], [[0, -r * 1.22], [r * 0.62, -r * 1.02], [r * 0.96, -r * 0.4], [r * 0.98, r * 0.1], [r * 0.8, r * 0.75], [r * 0.4, r * 1.22], [0, r * 1.34]], { ax: [cos(i * 2.1), sin(i * 2.1), 0.15], seg: 14 }); // prettier-ignore
    }
    const D = ROBFORM.kit(K, 'nest'),
      um = [0, y1 + 0.004, nz + 0.372];
    D.stelle = { x: 0, y: um[1], z: um[2], k: -21.5 };
    for (let i = 0; i < 2; i++) D.zug('holz', [[nx0 - 0.02, 0.09 + i * 0.17, 0.006], [nx1 + 0.02, 0.09 + i * 0.17, 0.006]], eck(0.167, 0.016), { biege: 0, lang: 1.2, ab: 0.5 + i }); // prettier-ignore
    D.F.kasten('dunkel', nx0 - 0.026, nx1 + 0.026, 0.0, 0.352, 0.0145, 0.018, 0.001);
    D.zug('dunkel', [[(nx0 + nx1) / 2 - 0.04, 0.318, 0.017], [(nx0 + nx1) / 2 - 0.04, 0.318, 0.036], [(nx0 + nx1) / 2 + 0.04, 0.318, 0.036], [(nx0 + nx1) / 2 + 0.04, 0.318, 0.017]], ROBFORM.rund(0.005, 8), { biege: 0.01 }); // prettier-ignore
    for (const x of [nx0 + 0.08, nx1 - 0.08]) F.dreh('zink', [x - 0.025, um[1], um[2]], [[0, 0], [0.005, 0], [0.005, 0.05], [0, 0.05]], { ax: 'x', seg: 8 }); // prettier-ignore

    // ---------------- hatch, ramp, what opens it ----------------
    K.phase(2);
    K.teil('Klappe');
    const xk = x1 + 0.004;
    for (const s of [-1, 1]) R.zug('alu', [[xk + 0.006, q.y + s * (q.b / 2 + 0.012), boden - 0.01], [xk + 0.006, q.y + s * (q.b / 2 + 0.012), boden + 2 * q.h + 0.05]], [[-0.013, -0.008], [0.013, -0.008], [0.013, 0.008], [s * -0.004 > 0 ? 0.013 : 0.013, 0.008], [0.004, 0.008], [0.004, 0.0], [-0.004, 0.0], [-0.004, 0.008], [-0.013, 0.008]], { biege: 0, auf: [1, 0, 0], lang: 1 }); // prettier-ignore
    const L = ROBFORM.kit(K, 'klappe');
    L.F.kasten(
      'hellgrau',
      xk + 0.002,
      xk + 0.006,
      q.y - q.b / 2 - 0.012,
      q.y + q.b / 2 + 0.012,
      boden + 0.002,
      boden + q.h + 0.02,
      0.001
    );
    L.zug('hellgrau', [[xk + 0.01, q.y - q.b / 2, boden + 0.03], [xk + 0.01, q.y + q.b / 2, boden + 0.03]], eck(0.012, 0.02), { biege: 0 }); // prettier-ignore
    L.F.dreh(
      'stahl',
      [xk + 0.006, q.y, boden + q.h - 0.01],
      [
        [0, 0],
        [0.007, 0],
        [0.007, 0.005],
        [0, 0.006],
      ],
      { ax: 'x', seg: 10 }
    );
    K.teil('Türöffner');
    const zm = boden + 2 * q.h + 0.12;
    const sz = zm - 0.074,
      sl = sz - (boden + q.h - 0.012);
    ROBFORM.kit(K, 'schnur').F.rohr('seil', [[xk + 0.012, q.y, sz - sl], [xk + 0.012, q.y, sz]], 0.0016, { biege: 0, seg: 4 }); // prettier-ignore
    F.kasten('dunkel', xk, xk + 0.056, q.y - 0.055, q.y + 0.055, zm - 0.075, zm + 0.075, 0.008);
    F.kasten('hellgrau', xk + 0.054, xk + 0.062, q.y - 0.05, q.y + 0.05, zm - 0.07, zm + 0.07, 0.004);
    F.dreh(
      'hellblau',
      [xk + 0.061, q.y + 0.022, zm + 0.04],
      [
        [0, 0],
        [0.011, 0],
        [0.0095, 0.005],
        [0.005, 0.0085],
        [0, 0.0095],
      ],
      { ax: 'x', seg: 14 }
    ); // the eye for the light
    R.licht('vs_gruen', { art: 'dreh', f: 'leuchtgruen', c: [xk + 0.0615, q.y - 0.024, zm + 0.04], p: [[0, 0], [0.004, 0], [0.0035, 0.002], [0, 0.0026]], ax: 'x', seg: 10 }); // prettier-ignore
    R.tafel({ c: [xk + 0.0626, q.y, zm - 0.02], w: 0.066, h: 0.025, n: [1, 0, 0], feld: 'typ' });
    // a small module on the roof's edge feeds it
    const zp = zu(0.2) + 0.13;
    for (const y of [0.1, 0.3]) R.zug('alu', [[xb - 0.03, y, zu(y) + 0.06], [xb - 0.03, y, zp + (y - 0.2) * 0.9 - 0.004]], eck(0.014, 0.014, 0.002), { biege: 0 }); // prettier-ignore
    const np = [0, -0.62, 0.785];
    R.zug(
      'alu',
      [
        [xb - 0.16, 0.2, zp],
        [xb + 0.02, 0.2, zp],
      ],
      eck(0.24, 0.012, 0.002),
      { biege: 0, auf: np }
    );
    R.tafel({ c: [xb - 0.07, 0.2 + np[1] * 0.0066, zp + np[2] * 0.0066], w: 0.166, h: 0.226, n: np, auf: [0, 0.785, 0.62], feld: 'zelle' }); // prettier-ignore
    K.teil('Rampe');
    const r0 = [x1 + 0.03, q.y, boden - 0.006],
      r1 = [M.rampe.x, q.y, 0.025];
    brett(r0, r1, 0.24, 0.022, [0, 0, 1], 300);
    for (let i = 0; i < 9; i++) {
      const f = (i + 0.7) / 9.6,
        p = r0.map((v, k) => v + (r1[k] - v) * f);
      brett([p[0], q.y - 0.115, p[2] + 0.017], [p[0], q.y + 0.115, p[2] + 0.017], 0.02, 0.012, [0, 0, 1], 310 + i);
    }

    // ---------------- food, water, the run ----------------
    K.phase(3);
    K.teil('Futterautomat');
    const fx = -1.5,
      fy = 0.12;
    F.dreh('zink', [fx, fy, 0.1], [[0, 0], [0.15, 0], [0.165, 0.012], [0.17, 0.05], [0.166, 0.05], [0.16, 0.018], [0.09, 0.02], [0.085, 0.05], [0.1, 0.06], [0.1, 0.3], [0.06, 0.345], [0.014, 0.355], [0, 0.355]], { seg: 26 }); // prettier-ignore
    const G = [];
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        r = 0.105 + 0.045 * w01(i, 4);
      G.push([fx + r * cos(a), fy + r * sin(a), 0.128 + 0.008 * w01(i, 5), 0.0055, i % 3 ? 'saat' : 'samen', i]);
    }
    R.brocken({ orte: G });
    F.rohr(
      'stahl',
      [
        [fx, fy, 0.45],
        [fx, fy, boden - 0.08],
      ],
      0.0022,
      { biege: 0, seg: 5 }
    );
    K.teil('Tränke');
    const tx = 0.95,
      ty = -0.86;
    for (let i = 0; i < 3; i++)
      brett(
        [tx - 0.17, ty - 0.11 + i * 0.11, 0.2],
        [tx + 0.17, ty - 0.11 + i * 0.11, 0.2],
        0.1,
        0.02,
        [0, 0, 1],
        330 + i
      );
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) brett([tx + sx * 0.14, ty + sy * 0.12, 0], [tx + sx * 0.14, ty + sy * 0.12, 0.19], 0.035, 0.035, [0, 1, 0], 340 + sx + sy * 2); // prettier-ignore
    F.dreh('gruen', [tx, ty, 0.21], [[0, 0], [0.108, 0], [0.112, 0.006], [0.136, 0.25], [0.143, 0.254], [0.143, 0.27], [0.137, 0.27], [0.137, 0.276], [0.05, 0.292], [0, 0.293]], { seg: 26 }); // prettier-ignore
    F.rohr('stahl', [[tx - 0.143, ty, 0.46], [tx - 0.1, ty, 0.56], [tx, ty, 0.6], [tx + 0.1, ty, 0.56], [tx + 0.143, ty, 0.46]], 0.0026, { biege: 0.08, seg: 5 }); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const a = 0.5 + i * 0.7,
        c = [tx + 0.118 * cos(a), ty + 0.118 * sin(a), 0.245];
      F.dreh('rot', c, [[0, 0], [0.0095, 0], [0.0095, 0.01], [0.0045, 0.012], [0.0045, 0.024], [0, 0.025]], { ax: [cos(a), sin(a), -0.25], seg: 10 }); // prettier-ignore
      F.dreh('gelb', [c[0] + 0.02 * cos(a), c[1] + 0.02 * sin(a), 0.222], [[0, 0.001], [0.018, 0.001], [0.021, 0.012], [0.0225, 0.012], [0.0195, 0], [0, 0]], { seg: 12 }); // prettier-ignore
    }
    K.teil('Sandbad');
    const sx0 = 1.35,
      sy0 = 0.35;
    for (const s of [-1, 1]) {
      brett(
        [sx0 - 0.02, sy0 + 0.25 + s * 0.26, 0.05],
        [sx0 + 0.62, sy0 + 0.25 + s * 0.26, 0.05],
        0.03,
        0.1,
        [0, 0, 1],
        350 + s
      );
      brett(
        [sx0 + 0.3 + s * 0.305, sy0 + 0.005, 0.05],
        [sx0 + 0.3 + s * 0.305, sy0 + 0.495, 0.05],
        0.03,
        0.1,
        [0, 0, 1],
        353 + s
      );
    }
    R.erdbett({ x0: sx0, x1: sx0 + 0.6, y0: sy0, y1: sy0 + 0.5, z: 0.07, c: 0.06, k: 4, rau: 0.018, f: 'sand' });
    K.teil('Auslauf');
    // posts of robinia, wire between them, a rail above; the gate in front
    const Z = M.zaun,
      tor = [0.75, 1.5],
      P = [];
    for (let i = 0; i <= 4; i++) P.push([-M.hw + 0.05 + ((2 * M.hw - 0.1) * i) / 4, -M.hd + 0.05]);
    for (const y of [-0.35, 0.4]) for (const s of [-1, 1]) P.push([s * (M.hw - 0.05), y]);
    for (const x of [-M.hw + 0.05, -1.2, -0.25, tor[0] - 0.03, tor[1] + 0.03, M.hw - 0.05]) P.push([x, M.hd - 0.05]);
    P.forEach(([x, y], i) => {
      R.zug('holz', [[x, y, -0.1], [x + 0.004 * sin(i * 3), y, Z + 0.05]], ROBFORM.rund(0.027, 8), { biege: 0, lang: 1.1, ab: 2 * w01(i, 31) }); // prettier-ignore
      F.dreh(
        'saat',
        [x, y, Z + 0.048],
        [
          [0, 0],
          [0.0265, 0],
          [0.023, 0.006],
          [0, 0.007],
        ],
        { seg: 8 }
      );
    });
    const netz = (a, b) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      if (Math.abs(a[1] - b[1]) < 1e-6)
        K.box('rob_draht', a[0], b[0], a[1] - 0.001, a[1] + 0.001, 0.015, Z, 'z', { cast: false });
      else K.box('rob_draht', a[0] - 0.001, a[0] + 0.001, a[1], b[1], 0.015, Z, 'z', { cast: false });
      F.rohr('zink', [[a[0], a[1], Z - 0.004], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Z - 0.012], [b[0], b[1], Z - 0.004]], 0.0018, { biege: 0, seg: 4 }); // prettier-ignore
      return l;
    };
    const xe = M.hw - 0.05,
      ye = M.hd - 0.05;
    netz([-xe, -ye], [xe, -ye]);
    netz([-xe, -ye], [-xe, ye]);
    netz([xe, -ye], [xe, ye]);
    netz([-xe, ye], [tor[0] - 0.03, ye]);
    netz([tor[1] + 0.03, ye], [xe, ye]);
    for (const z of [0.09, Z - 0.03]) brett([tor[0], ye, z], [tor[1], ye, z], 0.03, 0.055, [0, 0, 1], 370 + z);
    for (const x of [tor[0] + 0.03, tor[1] - 0.03]) brett([x, ye, 0.05], [x, ye, Z], 0.05, 0.03, [0, 1, 0], 374 + x);
    brett([tor[0] + 0.04, ye + 0.002, 0.13], [tor[1] - 0.04, ye + 0.002, Z - 0.07], 0.022, 0.05, [0, 0, 1], 377);
    K.box('rob_draht', tor[0] + 0.05, tor[1] - 0.05, ye - 0.017, ye - 0.015, 0.1, Z - 0.05, 'z', { cast: false });
    for (const z of [0.22, Z - 0.16])
      F.dreh(
        'dunkel',
        [tor[0] - 0.012, ye + 0.02, z],
        [
          [0, 0],
          [0.007, 0],
          [0.007, 0.05],
          [0, 0.05],
        ],
        { seg: 8 }
      );
    F.dreh(
      'stahl',
      [tor[1] - 0.03, ye + 0.016, Z * 0.55],
      [
        [0, 0],
        [0.012, 0],
        [0.012, 0.006],
        [0, 0.007],
      ],
      { ax: 'y', seg: 12 }
    );
    // an old bough to sit on
    K.teil('Sitzast');
    R.zug('holz', [[0.45, -0.35, 0.34], [0.85, -0.2, 0.37], [1.25, -0.28, 0.36], [1.75, -0.12, 0.42]], ROBFORM.rund(0.03, 9), { biege: 0.25, lang: 1.1, gross: [1.15, 0.7] }); // prettier-ignore
    for (const [x, y, z] of [[0.6, -0.29, 0.35], [1.6, -0.165, 0.4]]) for (const s of [-1, 1]) R.zug('holz', [[x + s * 0.14, y + s * 0.1, -0.05], [x - s * 0.03, y - s * 0.02, z + 0.06]], ROBFORM.rund(0.02, 7), { biege: 0, lang: 0.9 }); // prettier-ignore
    K.col(x0, x1, y0, y1, 0.3, M.vorn);
    K.col(nx0, nx1, y1, ny, nz, nz + 0.3);
    K.col(-xe - 0.02, xe + 0.02, -ye - 0.02, -ye + 0.02, 0, Z);
    K.col(-xe - 0.02, -xe + 0.02, -ye, ye, 0, Z);
    K.col(xe - 0.02, xe + 0.02, -ye, ye, 0, Z);
    K.col(-xe, tor[0], ye - 0.02, ye + 0.02, 0, Z);
    K.col(tor[0], xe, ye - 0.02, ye + 0.02, 0, Z);
    return {
      top: M.vorn + 0.2,
      b: 2 * M.hw,
      t: 2 * M.hd,
      dreh: { klappe: { hub: q.hub, oben: sz, lang: sl }, nest: { um, auf: 62, x: (nx0 + nx1) / 2, y: ny } },
    };
  }
  // ---------------- where hens can go ----------------
  // round what stands in the run: [x, y, r], a hen's half width in it
  const HIND = [
      [-1.5, 0.12, 0.27], // the feeder
      [0.95, -0.86, 0.3], // the drinker
      [0.6, -0.29, 0.16], // the bough's trestles
      [1.6, -0.165, 0.16],
      ...[-2.05, -0.91].flatMap(x => [-0.57, 0.45].map(y => [x, y, 0.17])),
      ...[0, 1, 2, 3, 4, 5].map(i => [0.2 - 0.2 * i, -0.08, 0.2]), // the ramp
    ],
    RAND = { x0: -2.0, x1: 2.0, y0: -1.0, y1: 1.0 },
    // points to go by when the straight way is barred
    KNOTEN = [[0.52, 0.3], [0.52, -0.62], [0.1, 0.42], [0.0, -0.55], [-0.45, 0.75], [-0.4, -0.88], [-1.3, 0.78], [-1.3, -0.88], [-1.1, -0.35], [-0.6, 0.3], [1.1, 0.1], [1.35, -0.62], [1.95, -0.7], [1.95, 0.15], [-1.95, 0.0], [-1.45, -0.35]]; // prettier-ignore
  const zuStrecke = (a, b, p) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = dx * dx + dy * dy,
      t = l > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    return hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]);
  };
  // (who stands too near already may walk away from it)
  const frei = (a, b) => HIND.every(h => zuStrecke(a, b, h) > Math.min(h[2], hypot(a[0] - h[0], a[1] - h[1]) - 0.001));
  const platz = p =>
    p[0] > RAND.x0 && p[0] < RAND.x1 && p[1] > RAND.y0 && p[1] < RAND.y1 && HIND.every(h => hypot(p[0] - h[0], p[1] - h[1]) > h[2]); // prettier-ignore
  // the way from a to b: [[x, y] …] without a, or null
  function weg(a, b) {
    if (frei(a, b)) return [b];
    const N = [a, ...KNOTEN, b],
      n = N.length,
      D = new Array(n).fill(Infinity),
      V = new Array(n).fill(-1),
      fertig = new Array(n).fill(false);
    D[0] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!fertig[i] && D[i] < Infinity && (u < 0 || D[i] < D[u])) u = i;
      if (u < 0) return null;
      if (u === n - 1) break;
      fertig[u] = true;
      for (let i = 1; i < n; i++) {
        if (fertig[i]) continue;
        const d = D[u] + hypot(N[i][0] - N[u][0], N[i][1] - N[u][1]) + 0.02;
        if (d < D[i] && frei(N[u], N[i])) {
          D[i] = d;
          V[i] = u;
        }
      }
    }
    const W = [];
    for (let i = n - 1; i > 0; i = V[i]) W.unshift(N[i]);
    return W;
  }
  // how high a hen stands there: on the sand in its frame a little higher
  const hoch = (x, y) => {
    const e = Math.min(x - 1.31, 1.99 - x, y - 0.3, 0.9 - y);
    return 0.075 * Math.max(0, Math.min(1, e / 0.07));
  };
  const ORT = {
    fuss: [0.44, -0.08], // before the ramp
    oben: [M.x1 + 0.05, -0.08, M.boden + 0.012],
    drin: [M.x1 - 0.16, -0.08, M.boden + 0.012],
    sand: [1.65, 0.6],
    trink: [[1.02, -0.5, 185], [0.72, -0.56, 150], [1.28, -0.6, 225]], // x, y, where it looks (degrees)
    futter: [[-1.18, 0.0, 292], [-1.26, 0.38, 224], [-1.6, -0.2, 18], [-1.82, 0.2, 104]],
    stange: [0, 1, 2, 3].map(i => [M.x0 + 0.22 + 0.265 * i, M.y0 + 0.24, 0.882]),
    unten: [[-1.1, -0.3], [-0.55, 0.32], [-1.95, -0.15], [-1.15, 0.45], [-1.5, -0.4], [-0.7, 0.55]], // dry when it rains
  }; // prettier-ignore
  // so many eggs lie in the nest: four hens, in the light half of the year nearly one a day each, in December hardly any
  const eier = (monat, k) => {
    const j = [0.3, 0.45, 0.75, 0.9, 0.92, 0.9, 0.86, 0.8, 0.68, 0.5, 0.32, 0.25][(monat - 1 + 12) % 12];
    let n = 0;
    for (let i = 0; i < 4; i++) if (w01(k, i, 77) < j) n++;
    return n;
  };
  return { bau, masse: () => M, HIND, RAND, KNOTEN, ORT, frei, platz, weg, hoch, eier };
})();
if (typeof window !== 'undefined') window.ROBHUEHNER = ROBHUEHNER;
