// ===================== v25-roboter 20: an arm that picks tomatoes – a trial (ROBARM, pure) =====================
// Falko: „… vielleicht sogar ernten … was überhaupt möglich ist“. Such arms run in large greenhouses; for a garden one cannot buy it yet, so it is called „Versuch“. A
// trough with five tomato plants, a rail in front of it, a carriage with an arm of three joints, a hand of three soft fingers, a camera over them, a crate that rides along.
//   ROBARM.bau(K, o)      → { top, b, t }   moves: 'wagen', 'turm', 'ober', 'unter', 'hand', 'finger0' … '2', 'fang' (the tomato in the hand), 'korb', 'reif' (what hangs there)
//   ROBARM.gelenke(q)     q { x carriage, w turn, r, z where the hand is, p its tilt } → { p1, p2, p3, e1, e2 } or null when it cannot reach there (angles in radians)
//   ROBARM.fruechte()     [[x, y, z, r, k] …]      ROBARM.runde(i, von)  → [[seconds, q, mark?] …] the way from a pose to a tomato, back and into the crate
import { ROBFORM } from './rob_form.js';
export const ROBARM = (() => {
  const { sin, cos, atan2, acos, hypot, max, min, PI, abs } = Math;
  const eck = (b, h, k = 0.003) => ROBFORM.eckig(b, h, k),
    w01 = (...v) => ROBFORM.wurf(...v);
  const M = {
    hw: 1.3,
    trog: { x0: -1.26, x1: 1.26, y0: -0.56, y1: -0.16, h: 0.37, erde: 0.335 },
    yr: 0.24, // the rail
    zr: 0.4,
    zs: 0.67, // the shoulder
    L1: 0.4,
    L2: 0.36,
    g: 0.155, // from the wrist to the middle of what it holds
    korb: 0.37, // the crate's middle beside the arm
    xmin: -1.0,
    xmax: 0.74,
    fr: 0.034,
  };
  const HEIM = { x: 0.62, w: 0, r: 0.3, z: 1.12, p: -0.35, auf: 0.35, d: 0 };
  // ---------------- where the joints are ----------------
  function gelenke(q) {
    const wr = q.r - M.g * cos(q.p),
      wz = q.z - M.zs - M.g * sin(q.p),
      D = hypot(wr, wz);
    if (D > M.L1 + M.L2 - 0.002 || D < abs(M.L1 - M.L2) + 0.002) return null;
    // the elbow above and behind, away from the leaves
    const e1 = atan2(wz, wr) + acos(max(-1, min(1, (M.L1 * M.L1 + D * D - M.L2 * M.L2) / (2 * M.L1 * D)))),
      er = M.L1 * cos(e1),
      ez = M.L1 * sin(e1),
      e2 = atan2(wz - ez, wr - er),
      ort = (r, z) => [q.x + r * sin(q.w), M.yr - r * cos(q.w), M.zs + z];
    return { p1: ort(0, 0), p2: ort(er, ez), p3: ort(wr, wz), hand: ort(q.r, q.z - M.zs), e1, e2 };
  }
  // ---------------- what hangs there: three ripe ones on every plant, on the side of the rail ----------------
  const PX = [0, 1, 2, 3, 4].map(i => -0.98 + 0.46 * i),
    PY = -0.37;
  const fruechte = () =>
    PX.flatMap((x, i) =>
      [0, 1, 2].map(j => {
        const a = (w01(i, j, 3) - 0.5) * 1.5,
          r = 0.17 + 0.05 * w01(i, j, 4);
        return [x + r * sin(a), PY + r * cos(a), 0.7 + 0.25 * j + 0.1 * w01(i, j, 5), M.fr * (0.88 + 0.24 * w01(i, j, 6)), i * 3 + j]; // prettier-ignore
      })
    );
  // ---------------- one tomato: drive there, look, reach, close, turn, pull, swing round, lay it down ----------------
  function runde(f, von) {
    const x = max(M.xmin, min(M.xmax, f[0] - 0.04)),
      dx = f[0] - x,
      dy = M.yr - f[1],
      w = atan2(dx, dy),
      R = hypot(dx, dy),
      L = [[0, von]],
      s = (q0, q1) =>
        max(0.35, abs(q1.x - q0.x) / 0.32, hypot(q1.r - q0.r, q1.z - q0.z) / 0.34, abs(q1.w - q0.w) / 1.5, abs(q1.p - q0.p) / 1.8); // prettier-ignore
    const zu = (q, dt, m) => {
      const v = L[L.length - 1],
        n = Object.assign({}, v[1], q);
      L.push(m ? [v[0] + (dt || s(v[1], n)), n, m] : [v[0] + (dt || s(v[1], n)), n]);
    };
    const vor = { x, w, r: R - 0.16, z: f[2] + 0.02, p: 0, auf: 0.35, d: 0 };
    zu(Object.assign({}, vor, { r: min(R - 0.16, 0.24) }));
    zu(vor);
    zu({ auf: 1 }, 0.7, 'schaut');
    zu({ r: R, z: f[2] }, 0.9);
    zu({ auf: 0 }, 0.5, 'greift');
    zu({ d: 1.1 }, 0.55);
    zu({ d: -0.5 }, 0.55);
    zu({ r: R - 0.17, z: f[2] - 0.03, d: 0 }, 0.7, 'ab');
    zu({ r: 0.27, z: 1.02, p: -0.5 });
    zu({ w: PI / 2, r: M.korb, z: 0.92, p: -1.2 });
    zu({ z: 0.655, p: -1.45 }, 0.7);
    zu({ auf: 1 }, 0.45, 'legt');
    zu({ z: 0.92, p: -1.1 }, 0.55);
    zu({ w: 0.4, r: 0.28, z: 1.05, p: -0.35, auf: 0.35 });
    return L;
  }
  const heim = von => {
    const s = max(1.2, abs(von.x - HEIM.x) / 0.3);
    return [[0, von], [s, HEIM]]; // prettier-ignore
  };
  // the pose at t seconds of such a way, eased at every stop
  function wo(L, t) {
    let i = 1;
    while (i < L.length - 1 && t > L[i][0]) i++;
    const [t0, a] = L[i - 1],
      [t1, b] = L[i],
      u = max(0, min(1, (t - t0) / max(1e-6, t1 - t0))),
      f = u * u * (3 - 2 * u),
      q = {};
    for (const k of Object.keys(b)) q[k] = a[k] + (b[k] - a[k]) * f;
    return { q, i };
  }

  // ---------------- its body ----------------
  function bau(K) {
    const R = ROBFORM.kit(K),
      { F } = R,
      T = M.trog;
    const brett = (a, b, br, di, auf, k) => R.zug('holz', [a, b], eck(br, di), { biege: 0, auf, lang: 1.2, ab: 2 * w01(k, 21) }); // prettier-ignore
    K.phase(1);
    K.teil('Pflanztrog');
    for (let i = 0; i < 3; i++) {
      const z = 0.066 + i * 0.122;
      for (const y of [T.y0, T.y1]) brett([T.x0, y, z], [T.x1, y, z], 0.028, 0.119, [0, 0, 1], i * 3 + y);
      for (const x of [T.x0 + 0.014, T.x1 - 0.014]) brett([x, T.y0 + 0.015, z], [x, T.y1 - 0.015, z], 0.028, 0.119, [0, 0, 1], i * 3 + x + 50); // prettier-ignore
    }
    for (const x of [-0.42, 0.42]) for (const y of [T.y0 - 0.026, T.y1 + 0.026]) brett([x, y, 0.005], [x, y, T.h - 0.01], 0.06, 0.024, [0, 1, 0], x * 5 + y); // prettier-ignore
    for (const x of [-0.9, 0, 0.9])
      F.kasten('beton', x - 0.12, x + 0.12, T.y0 - 0.02, T.y1 + 0.02, -0.04, 0.008, 0.006);
    K.teil('Erde');
    R.erdbett({ x0: T.x0 + 0.028, x1: T.x1 - 0.028, y0: T.y0 + 0.015, y1: T.y1 - 0.015, z: T.erde, c: 0.05, k: 6 });
    for (const [i, x] of PX.entries()) K.pflanze('tomate', [x, PY, T.erde - 0.004], 0.94 + 0.1 * w01(i, 8), 11 + i * 7);
    // ---- the rail in front ----
    K.phase(2);
    K.teil('Schiene');
    R.zug('alu', [[-1.24, M.yr, M.zr], [1.24, M.yr, M.zr]], ROBFORM.nut(0.045, 0.08), { biege: 0, lang: 1 }); // prettier-ignore
    for (const x of [-1.05, 0, 1.05]) {
      R.zug('alu', [[x, M.yr, 0.012], [x, M.yr, M.zr - 0.04]], ROBFORM.nut(0.04, 0.04), { biege: 0, auf: [0, 1, 0], lang: 1 }); // prettier-ignore
      F.kasten('beton', x - 0.1, x + 0.1, M.yr - 0.1, M.yr + 0.1, -0.05, 0.012, 0.006);
      R.zug('alu', [[x, M.yr - 0.02, 0.2], [x, T.y1 + 0.014, 0.2]], eck(0.03, 0.03, 0.002), { biege: 0, lang: 1 }); // prettier-ignore
    }
    for (const x of [-1.245, 1.245]) F.kasten('schwarz', x - 0.004, x + 0.004, M.yr - 0.024, M.yr + 0.024, M.zr - 0.042, M.zr + 0.042, 0.002); // prettier-ignore
    // the belt it pulls itself along with
    R.zug('gurt', [[-1.2, M.yr - 0.0245, M.zr + 0.012], [1.2, M.yr - 0.0245, M.zr + 0.012]], eck(0.0022, 0.012), { biege: 0 }); // prettier-ignore
    K.teil('Steuerkasten');
    F.kasten('weiss', 1.02, 1.2, M.yr + 0.028, M.yr + 0.108, 0.1, 0.34, 0.01);
    F.kasten('grau', 1.026, 1.194, M.yr + 0.106, M.yr + 0.112, 0.106, 0.334, 0.004);
    R.tafel({ c: [1.11, M.yr + 0.1125, 0.27], w: 0.11, h: 0.055, n: [0, 1, 0], feld: 'anzeige' });
    F.dreh('rot', [1.155, M.yr + 0.112, 0.16], [[0, 0], [0.017, 0], [0.018, 0.004], [0.015, 0.014], [0, 0.017]], { ax: 'y', seg: 16 }); // prettier-ignore
    R.licht('vs_gruen', { art: 'dreh', f: 'leuchtgruen', c: [1.07, M.yr + 0.1118, 0.16], p: [[0, 0], [0.005, 0], [0.004, 0.0025], [0, 0.003]], ax: 'y', seg: 10 }); // prettier-ignore
    F.rohr('schwarz', [[1.11, M.yr + 0.07, 0.1], [1.11, M.yr + 0.07, 0.03], [1.16, M.yr + 0.12, 0.008], [1.24, M.yr + 0.2, 0.006]], 0.005, { biege: 0.05, seg: 6 }); // prettier-ignore

    // ---------------- the carriage with the crate ----------------
    K.phase(3);
    const G = gelenke(HEIM),
      hx = HEIM.x,
      zt = M.zr + 0.04;
    K.teil('Wagen');
    const W = ROBFORM.kit(K, 'wagen');
    W.F.kasten('hellgrau', hx - 0.1, hx + 0.1, M.yr - 0.055, M.yr + 0.055, zt + 0.012, zt + 0.075, 0.01);
    for (const s of [-1, 1]) {
      W.F.kasten('dunkel', hx - 0.09, hx + 0.09, M.yr + s * 0.034 - 0.006, M.yr + s * 0.034 + 0.006, M.zr - 0.036, zt + 0.02, 0.003); // prettier-ignore
      for (const x of [-0.06, 0.06]) W.F.dreh('schwarz', [hx + x, M.yr + s * 0.041 - (s < 0 ? 0.006 : 0), M.zr + 0.02], [[0, 0], [0.014, 0], [0.014, 0.006], [0, 0.007]], { ax: 'y', seg: 12 }); // prettier-ignore
    }
    W.F.dreh('dunkel', [hx - 0.062, M.yr + 0.05, zt + 0.045], [[0, 0], [0.024, 0], [0.026, 0.003], [0.026, 0.05], [0.02, 0.056], [0, 0.057]], { ax: 'y', seg: 18 }); // prettier-ignore
    W.F.dreh('hellgrau', [hx, M.yr, zt + 0.074], [[0, 0], [0.066, 0], [0.062, 0.02], [0.056, 0.05], [0.056, 0.072], [0, 0.072]], { seg: 26 }); // prettier-ignore
    W.F.dreh('orange', [hx, M.yr, zt + 0.138], [[0.056, 0], [0.0585, 0.001], [0.0585, 0.007], [0.056, 0.008]], { seg: 26 }); // prettier-ignore
    // two arms carry the crate; straw lies in it
    const kx = hx + M.korb;
    for (const y of [-0.07, 0.07]) W.zug('alu', [[hx + 0.09, M.yr + y * 0.6, zt + 0.03], [kx + 0.13, M.yr + y, zt + 0.03]], eck(0.024, 0.016, 0.002), { biege: 0, lang: 1 }); // prettier-ignore
    const kw = 0.15,
      kd = 0.13,
      kz = zt + 0.04;
    for (let i = 0; i < 2; i++) {
      const z = kz + 0.035 + i * 0.062;
      for (const s of [-1, 1]) {
        W.zug('holz', [[kx - kw, M.yr + s * kd, z], [kx + kw, M.yr + s * kd, z]], eck(0.01, 0.05), { biege: 0, lang: 1.1, ab: 0.3 + i + s * 0.2 }); // prettier-ignore
        W.zug('holz', [[kx + s * kw, M.yr - kd, z], [kx + s * kw, M.yr + kd, z]], eck(0.01, 0.05), { biege: 0, lang: 1.1, ab: 0.6 + i + s * 0.2 }); // prettier-ignore
      }
    }
    for (const x of [-kw + 0.012, kw - 0.012]) for (const y of [-kd + 0.012, kd - 0.012]) W.zug('holz', [[kx + x, M.yr + y, kz], [kx + x, M.yr + y, kz + 0.128]], eck(0.016, 0.016), { biege: 0, auf: [0, 1, 0], lang: 0.9 }); // prettier-ignore
    for (let i = 0; i < 4; i++) W.zug('holz', [[kx - kw, M.yr - 0.098 + i * 0.065, kz + 0.006], [kx + kw, M.yr - 0.098 + i * 0.065, kz + 0.006]], eck(0.058, 0.008), { biege: 0, lang: 1.1, ab: 0.2 * i }); // prettier-ignore
    const S = [];
    for (let i = 0; i < 36; i++) S.push([kx - 0.12 + 0.24 * w01(i, 41), M.yr - 0.1 + 0.2 * w01(i, 42), kz + 0.016 + 0.016 * w01(i, 43), 0, 0, 1, 0.014]); // prettier-ignore
    W.put({ art: 'schnipsel', k: 3, n: 90, l: 0.07, orte: S, stroh: true });
    // what it has laid there: fifteen, in two layers
    const Kb = ROBFORM.kit(K, 'korb'),
      O = [];
    for (let i = 0; i < 15; i++) {
      const l = i < 10 ? 0 : 1,
        [n, m] = l ? [(i - 10) % 3, Math.floor((i - 10) / 3)] : [i % 4, Math.floor(i / 4)];
      O.push([kx - (l ? 0.07 : 0.105) + 0.07 * n + 0.008 * w01(i, 51), M.yr - (l ? 0.035 : 0.07) + 0.07 * m + 0.008 * w01(i, 52), kz + 0.055 + l * 0.055, M.fr * (0.9 + 0.2 * w01(i, 53)), i + 40]); // prettier-ignore
    }
    Kb.put({ art: 'tomate', orte: O, lose: true });

    // ---------------- the arm, link by link in its own frame: the joint at 0, forward is −y ----------------
    const grad = 180 / PI,
      an = (kit, p, e) => (kit.stelle = { x: p[0], y: p[1], z: p[2], w: HEIM.w * grad, k: -e * grad }),
      gelenk = (kit, r, b, ring) => {
        kit.F.dreh('hellgrau', [-b / 2, 0, 0], [[0, 0], [r - 0.006, 0], [r, 0.006], [r, b - 0.006], [r - 0.006, b], [0, b]], { ax: 'x', seg: 24 }); // prettier-ignore
        for (const s of [-1, 1]) kit.F.dreh('dunkel', [s > 0 ? b / 2 - 0.001 : -b / 2 - 0.004, 0, 0], [[0, 0], [r * 0.72, 0], [r * 0.7, 0.005], [0, 0.005]], { ax: 'x', seg: 20 }); // prettier-ignore
        if (ring) kit.F.dreh('orange', [b / 2 - 0.022, 0, 0], [[r - 0.002, 0], [r + 0.0022, 0.001], [r + 0.0022, 0.007], [r - 0.002, 0.008]], { ax: 'x', seg: 24 }); // prettier-ignore
      };
    K.teil('Arm');
    const D = ROBFORM.kit(K, 'turm');
    D.stelle = { x: G.p1[0], y: G.p1[1], z: 0, w: 0, k: 0 };
    D.F.dreh('hellgrau', [0, 0, zt + 0.148], [[0, 0], [0.054, 0], [0.056, 0.004], [0.052, 0.03], [0.044, 0.05], [0, 0.052]], { seg: 24 }); // prettier-ignore
    for (const s of [-1, 1]) D.zug('hellgrau', [[s * 0.047, 0, zt + 0.15], [s * 0.047, 0, M.zs + 0.004]], eck(0.018, 0.074, 0.006), { biege: 0, auf: [0, 1, 0], gross: [1, 0.82] }); // prettier-ignore
    const A = ROBFORM.kit(K, 'ober');
    an(A, G.p1, G.e1);
    gelenk(A, 0.041, 0.112, true);
    A.zug('hellgrau', [[0, -0.02, 0], [0, -0.1, 0.004], [0, -M.L1 + 0.09, 0.004], [0, -M.L1 + 0.02, 0]], [[-0.026, -0.03], [0.026, -0.03], [0.034, -0.02], [0.034, 0.02], [0.026, 0.03], [-0.026, 0.03], [-0.034, 0.02], [-0.034, -0.02]], { biege: 0.03, gross: [1, 0.8] }); // prettier-ignore
    A.F.rohr('schwarz', [[-0.045, -0.02, 0.034], [-0.04, -0.1, 0.05], [-0.036, -M.L1 + 0.1, 0.046], [-0.04, -M.L1 + 0.01, 0.036]], 0.0055, { biege: 0.05, seg: 7 }); // prettier-ignore
    for (const y of [-0.13, -M.L1 + 0.12])
      A.F.kasten('dunkel', -0.045, -0.028, y - 0.006, y + 0.006, 0.02, 0.056, 0.002);
    const U = ROBFORM.kit(K, 'unter');
    an(U, G.p2, G.e2);
    gelenk(U, 0.035, 0.1, true);
    U.zug('hellgrau', [[0, -0.02, 0], [0, -0.08, 0.002], [0, -M.L2 + 0.02, 0]], [[-0.022, -0.026], [0.022, -0.026], [0.029, -0.017], [0.029, 0.017], [0.022, 0.026], [-0.022, 0.026], [-0.029, 0.017], [-0.029, -0.017]], { biege: 0.03, gross: [1, 0.72] }); // prettier-ignore
    U.F.rohr('schwarz', [[-0.038, -0.005, 0.03], [-0.034, -0.08, 0.042], [-0.028, -M.L2 + 0.08, 0.034], [-0.03, -M.L2 + 0.005, 0.026]], 0.0048, { biege: 0.05, seg: 7 }); // prettier-ignore
    K.teil('Hand');
    const H = ROBFORM.kit(K, 'hand');
    an(H, G.p3, HEIM.p);
    gelenk(H, 0.026, 0.076, false);
    H.F.dreh('dunkel', [0, -0.018, 0], [[0, 0], [0.022, 0], [0.026, 0.008], [0.031, 0.03], [0.031, 0.046], [0.026, 0.052], [0, 0.052]], { ax: [0, -1, 0], seg: 20 }); // prettier-ignore
    // the camera looks along the fingers, a ring of light round it
    H.F.kasten('dunkel', -0.02, 0.02, -0.05, -0.016, 0.034, 0.064, 0.005);
    H.F.dreh('schwarz', [0, -0.05, 0.049], [[0, 0], [0.012, 0], [0.012, 0.008], [0.0085, 0.008], [0.008, 0.004], [0, 0.004]], { ax: [0, -1, 0], seg: 16 }); // prettier-ignore
    H.F.dreh('dunkelblau', [0, -0.054, 0.049], [[0, 0], [0.0078, 0], [0.006, 0.002], [0, 0.0028]], { ax: [0, -1, 0], seg: 12 }); // prettier-ignore
    H.licht('vs_gruen', { art: 'an', s: H.stelle, um: true, v: { art: 'dreh', f: 'leuchtgruen', c: [0.0135, -0.0505, 0.0595], p: [[0, 0], [0.0026, 0], [0.002, 0.0016], [0, 0.002]], ax: [0, -1, 0], seg: 8 } }); // prettier-ignore
    for (let k = 0; k < 3; k++) {
      // built as they hold: bent in towards what they grip
      const N = ROBFORM.kit(K, 'finger' + k),
        a = PI / 2 + (k * 2 * PI) / 3,
        p = (l, q) => [cos(a) * q, -l, sin(a) * q],
        aus = [cos(a), 0, sin(a)];
      an(N, G.p3, HEIM.p);
      N.zug('dunkel', [p(0.062, 0.024), p(0.092, 0.041)], eck(0.013, 0.01, 0.002), { biege: 0, auf: aus });
      N.zug('orange', [p(0.088, 0.039), p(0.118, 0.0435), p(0.148, 0.04), p(0.176, 0.027)], eck(0.017, 0.009, 0.0025), { biege: 0.012, auf: aus, gross: [1, 0.72] }); // prettier-ignore
    }
    const Fg = ROBFORM.kit(K, 'fang');
    an(Fg, G.p3, HEIM.p);
    Fg.put({ art: 'tomate', orte: [[0, -M.g, 0, M.fr, 77]], lose: true });
    // ---- what hangs there to be picked ----
    K.teil('Tomaten');
    ROBFORM.kit(K, 'reif').put({ art: 'tomate', orte: fruechte() });
    K.col(T.x0, T.x1, T.y0, T.y1, 0, T.h);
    K.col(-1.25, 1.25, M.yr - 0.05, M.yr + 0.06, 0, M.zr + 0.05);
    return { top: 1.95, b: 2.6, t: 1.2 };
  }
  return { bau, gelenke, fruechte, runde, heim, wo, HEIM, masse: () => M };
})();
if (typeof window !== 'undefined') window.ROBARM = ROBARM;
