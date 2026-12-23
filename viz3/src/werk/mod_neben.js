// ===================== V25 maschinen: what stands beside the work (MODNEBEN, pure) =====================
// Dust extraction with one, two, three bags or a cyclone, the pipes to the machines, the compressor, the drill press. Frame as in
// gbau/gb_mehr_werkstatt.js, drawn from the front with x to the right. S: werk/mod_form.js.
import { MODFORM } from './mod_form.js';
export const MODNEBEN = (() => {
  const { cos, sin, PI, max, min, round, hypot } = Math,
    rund = MODFORM.rund;

  // ---------------------------------------------------------------- dust ----------------------------------------------------------------
  // one column: the sack for the chips below, the filter above; its axis at x, y
  function sack(S, x, y, h, voll, st = 'blaugrau') {
    const r = 0.25,
      z0 = 0.92,
      z1 = 1.12;
    S.teil('Spänesack');
    S.dreh(st, [x, y, 0], [[r - 0.004, z0 - 0.02], [r, z0 - 0.02, 1], [r, z1 + 0.02, 1], [r - 0.004, z1 + 0.02]], { seg: 28 }); // prettier-ignore
    // clear film, full of chips to half its height, resting on the floor
    const zv = 0.16 + voll * 0.62;
    S.dreh('klar', [x, y, 0], [[0, 0.015], [r * 0.86, 0.02], [r * 1.04, 0.07], [r * 1.05, zv * 0.6], [r * 0.99, zv], [r * 0.95, zv + 0.1], [r * 1.0, z0 - 0.05], [r * 1.005, z0]], { seg: 24 }); // prettier-ignore
    S.dreh('span', [x, y, 0], [[0, 0.02], [r * 0.84, 0.024], [r * 1.02, 0.075], [r * 1.03, zv * 0.6], [r * 0.96, zv - 0.03], [r * 0.6, zv + 0.02], [0, zv + 0.05]], { seg: 24 }); // prettier-ignore
    // the filter: cloth, blown up, a seam, tied at the top
    S.teil('Filtersack');
    const P = [[r * 1.0, z1 - 0.03]];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      P.push([r * (1.02 + 0.055 * sin(t * PI) + 0.012 * sin(t * 22)), z1 + (h - 0.12 - z1) * t]);
    }
    P.push([r * 0.72, h - 0.05], [r * 0.3, h - 0.015], [0.03, h - 0.004], [0, h]);
    S.dreh('tuch', [x, y, 0], P, { seg: 26 });
    S.kasten('tuchgrau', x - 0.004, x + 0.004, y + r * 1.045, y + r * 1.065, z1 + 0.02, h - 0.16, { k: 0 });
    // straps with a buckle
    for (const z of [z0 + 0.012, z1 - 0.012]) {
      S.dreh('schwarz', [x, y, z - 0.012], [[r + 0.006, 0], [r + 0.009, 0.004], [r + 0.009, 0.02], [r + 0.006, 0.024]], { seg: 28 }); // prettier-ignore
      S.kasten('zink', x - 0.035, x + 0.035, y + r + 0.006, y + r + 0.024, z - 0.013, z + 0.013, { k: 0.002 });
    }
  }
  // the blower: a snail with its motor behind, inlet to the front at c
  function geblaese(S, c, R = 0.19, st = 'blaugrau', kw = 2) {
    const [x, y, z] = c,
      P = [];
    for (let i = 0; i <= 20; i++) {
      const a = (-80 + (i * 260) / 20) * (PI / 180),
        r = R * (0.8 + 0.34 * (i / 20));
      P.push([x + r * cos(a), z + r * sin(a)]);
    }
    P.push([x - R * 1.14, z - R * 0.4], [x - R * 0.2, z - R * 0.82]);
    S.profil(st, 'y', y - 0.075, y + 0.075, P, { k: 0.008 });
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + 0.3;
      S.schraube([x + R * 0.72 * cos(a), y + 0.075, z + R * 0.72 * sin(a)], 'y', 0.008, 0.006);
    }
    S.motor([x, y - 0.075 - (0.2 + kw * 0.02), z], 'y', 0.07 + kw * 0.012, 0.2 + kw * 0.02, { st, welle: 0.001 });
  }
  // a port of so many mm looking to the front, closed with a cap or with a hose on it
  function stutzen(S, c, r, zu, ax = 'y') {
    S.dreh('schwarz', c, [[r + 0.012, 0], [r + 0.012, 0.008, 1], [r + 0.002, 0.008, 1], [r + 0.002, 0.075], [r - 0.002, 0.075, 1], [r - 0.002, 0.0]], { ax, seg: 18 }); // prettier-ignore
    if (zu) S.dreh('kunstrot', [c[0], c[1] + 0.052, c[2]], [[r + 0.006, 0], [r + 0.006, 0.026], [r - 0.01, 0.032], [0, 0.032]], { ax, seg: 16 }); // prettier-ignore
  }
  function absaugung(S, q, m) {
    if (q.groesse === 'zyklon') return zyklon(S, m);
    const n = +q.groesse,
      xs = n === 1 ? [0.19] : n === 2 ? [-0.43, 0.43] : [-0.78, 0, 0.78],
      h = m.h,
      W = m.w / 2;
    S.teil('Rahmen');
    const st = 'blaugrau';
    // two runners, cross pieces, castors
    for (const y of [-0.2, 0.2]) S.kasten('schwarz', -W + 0.03, W - 0.03, y - 0.02, y + 0.02, 0.1, 0.135, { k: 0.003 });
    for (const x of [-W + 0.06, W - 0.06]) S.kasten('schwarz', x - 0.02, x + 0.02, -0.2, 0.2, 0.1, 0.135, { k: 0 });
    for (const [x, y, w] of [
      [-W + 0.07, -0.2, 0],
      [W - 0.07, -0.2, 0],
      [-W + 0.07, 0.2, 35],
      [W - 0.07, 0.2, -20],
    ])
      S.rolle(x, y, 0.1, w, y > 0);
    xs.forEach((x, i) => {
      // three rods carry the ring
      for (const a of [0.5, 2.6, 4.7])
        S.zyl('zink', [x + 0.262 * cos(a), 0.262 * sin(a) * 0.76, 0.13], 0.009, 0.83, { seg: 6 });
      sack(S, x, 0, h - 0.02 - (i % 2) * 0.015, n === 1 ? 0.7 : 0.55 + 0.4 * ((i * 7 + 3) % 5) * 0.2, st);
    });
    S.teil('Gebläse');
    const xg = n === 1 ? -0.27 : n === 2 ? 0 : -0.39,
      zg = 0.56;
    geblaese(S, [xg, 0, zg], n === 1 ? 0.15 : 0.19, st, n === 3 ? 3 : n);
    S.kasten('schwarz', xg - 0.12, xg + 0.12, -0.16, 0.12, 0.33, 0.342, { k: 0.002 });
    for (const x of [xg - 0.1, xg + 0.1]) S.kasten('schwarz', x - 0.015, x + 0.015, -0.02, 0.02, 0.135, 0.33, { k: 0 });
    // the way up and across into the rings
    const zq = 1.02,
      xr = n === 1 ? 0.19 : W - 0.31;
    S.kasten(st, xg - 0.19 * (n === 1 ? 0.8 : 1), xg - 0.03, -0.07, 0.07, zg, zq + 0.07, { k: 0.008 });
    S.kasten(st, n === 1 ? xg - 0.15 : -xr, n === 1 ? 0.0 : xr, -0.07, 0.07, zq - 0.07, zq + 0.07, { k: 0.008 });
    S.teil('Stutzen');
    // a fork with its ports in front of the snail
    if (n === 1) stutzen(S, [xg, 0.075, zg], 0.05, false);
    else {
      S.dreh(
        'schwarz',
        [xg, 0.075, zg],
        [
          [0.11, 0],
          [0.11, 0.02],
          [0.1, 0.05],
        ],
        { ax: 'y', seg: 22 }
      );
      S.kasten('schwarz', xg - 0.18, xg + 0.18, 0.12, 0.2, zg - 0.065, zg + 0.065, { k: 0.01 });
      for (const [i, x] of [-0.12, 0, 0.12].entries()) stutzen(S, [xg + x, 0.2, zg], 0.05, i === 1);
    }
    // a hose lies ready
    S.rohr('schlauch', n === 1 ? [[xg, 0.13, zg], [xg, 0.32, zg - 0.05], [xg - 0.05, 0.4, 0.2], [xg + 0.2, 0.42, 0.06], [xg + 0.5, 0.3, 0.056]] : [[xg - 0.12, 0.26, zg], [xg - 0.13, 0.36, zg - 0.06], [xg - 0.16, 0.38, 0.2], [xg + 0.05, 0.42, 0.06], [xg + 0.42, 0.36, 0.056]], 0.0525, { biege: 0.16, seg: 12, zu: false }); // prettier-ignore
    S.teil('Schalter');
    const xs2 = n === 1 ? xg : xg + 0.13;
    S.in({ t: [xs2, 0.07, zq + (n === 1 ? -0.16 : 0)] }, () => S.schalter([0, 0.045, 0]));
    S.bild('schild', [n === 1 ? xg + 0.12 : -xr * 0.35, 0.0708, zq], 0.1, 0.067);
    S.bild('staub', [n === 1 ? xg + 0.02 : -xr * 0.35 + 0.09, 0.0708, zq], 0.055, 0.055);
    S.kabel([[xs2, -0.07, zq], [xs2 + 0.02, -0.2, zq - 0.1], [xs2 + 0.02, -0.28, 0.02], [xs2 + 0.3, -0.3, 0.008]]); // prettier-ignore
    S.stecker([xs2 + 0.3, -0.3, 0], -5);
    S.teil('Späne');
    S.spaene([0, 0.15, 0], [W, 0.35], 40, { saat: 81, gross: 0.01 });
    return { cols: [[-W, W, -m.d / 2 + 0.02, m.d / 2 - 0.02, 0, m.h]] };
  }
  function zyklon(S, m) {
    const W = m.w / 2,
      x0 = -0.24,
      x1 = 0.32,
      st = 'blaugrau';
    // the drum the chips fall into, on castors, a window to see how full it is
    S.teil('Tonne');
    for (const [x, y] of [
      [x0 - 0.16, -0.16],
      [x0 + 0.16, -0.16],
      [x0 - 0.16, 0.16],
      [x0 + 0.16, 0.16],
    ])
      S.rolle(x, y, 0.08, (x + y) * 200, y > 0);
    S.dreh('zink', [x0, 0, 0.08], [[0, 0], [0.23, 0], [0.235, 0.02], [0.235, 0.16], [0.243, 0.17], [0.243, 0.185], [0.235, 0.195], [0.235, 0.36], [0.243, 0.37], [0.243, 0.385], [0.235, 0.395], [0.235, 0.54], [0.245, 0.56], [0, 0.56]], { seg: 28 }); // prettier-ignore
    S.dreh(
      'schwarz',
      [x0, 0, 0.64],
      [
        [0.25, 0],
        [0.25, 0.025],
        [0.08, 0.03],
      ],
      { seg: 28 }
    );
    for (const a of [0.4, 2.5, 4.6]) S.in({ t: [x0, 0, 0.6], r: ['z', (a * 180) / PI] }, () => S.kasten('zink', 0.24, 0.262, -0.014, 0.014, -0.02, 0.07, { k: 0.002 })); // prettier-ignore
    S.teil('Zyklon');
    S.rohr(
      'schlauch',
      [
        [x0, 0, 0.66],
        [x0, 0, 0.8],
      ],
      0.077,
      { seg: 16, zu: false }
    );
    S.dreh(st, [x0, 0, 0], [[0.08, 0.79], [0.085, 0.8], [0.225, 1.42], [0.228, 1.43, 1], [0.228, 1.76, 1], [0.21, 1.775], [0, 1.775]], { seg: 28 }); // prettier-ignore
    for (const z of [1.43, 1.74]) S.ring('zink', [x0, 0, z], 0.23, 0.006, { seg: 26, seg2: 5 });
    // the inlet runs in at the rim
    S.kasten(st, x0 - 0.26, x0 - 0.02, 0.13, 0.228, 1.54, 1.72, { k: 0.004 });
    S.dreh('schwarz', [x0 - 0.255, 0.18, 1.63], [[0.095, 0], [0.09, 0.02], [0.081, 0.04], [0.08, 0.12]], { ax: [-1, 0, 0], seg: 18 }); // prettier-ignore
    S.teil('Gebläse');
    S.dreh(
      st,
      [x0, 0, 1.775],
      [
        [0.24, 0],
        [0.245, 0.01],
        [0.245, 0.15],
        [0.24, 0.16],
        [0, 0.16],
      ],
      { seg: 28 }
    );
    S.motor([x0, 0, 2.28], [0, 0, -1], 0.095, 0.34, { st, welle: 0.001 });
    // the way over into the filter: pleats, a window, a brush one turns
    S.kasten(st, x0 + 0.1, x1 + 0.02, -0.08, 0.08, 1.79, 1.92, { k: 0.006 });
    S.teil('Filter');
    const P = [];
    const k = 40;
    for (let i = 0; i < 2 * k; i++) {
      const a = (i * PI) / k,
        r = i % 2 ? 0.168 : 0.19;
      P.push([x1 + r * cos(a), r * sin(a)]);
    }
    S.profil('tuch', 'z', 0.92, 1.72, P, { k: 0, quer: true });
    for (const z of [0.9, 1.72]) S.zyl(st, [x1, 0, z], 0.2, 0.05, { seg: 28 });
    S.zyl(st, [x1, 0, 1.77], 0.1, 0.03, { seg: 18 });
    // the pan for the finest dust, held by three clips
    S.dreh(st, [x1, 0, 0], [[0, 0.7], [0.15, 0.703], [0.172, 0.722], [0.176, 0.885], [0.19, 0.89], [0.19, 0.9]], { seg: 24 }); // prettier-ignore
    for (const a of [30, 150, 270]) S.in({ t: [x1, 0, 0.9], r: ['z', a] }, () => S.kasten('zink', 0.186, 0.206, -0.013, 0.013, -0.035, 0.03, { k: 0.002 })); // prettier-ignore
    S.bild('schild', [x1, 0.2, 1.745], 0.1, 0.034, { teil: [0, 0.5] });
    // the lever that beats the pleats clean
    S.zyl('schwarz', [x1, 0, 1.79], 0.03, 0.03, { seg: 14 });
    S.rohr('stahl', [[x1, 0, 1.81], [x1 + 0.12, 0.02, 1.815]], 0.006, { seg: 8 }); // prettier-ignore
    S.knauf([x1 + 0.12, 0.02, 1.815], 'z', 0.016);
    S.teil('Rahmen');
    for (const [x, y] of [
      [x0 - 0.27, -0.27],
      [x0 + 0.27, -0.27],
      [x0 - 0.27, 0.27],
      [x0 + 0.27, 0.27],
    ]) {
      S.kasten('schwarz', x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.05, 1.5, { k: 0.002 });
      S.fuss(x, y, 0.055, 0.03);
    }
    for (const y of [-0.27, 0.27]) S.kasten('schwarz', x0 - 0.27, x0 + 0.27, y - 0.015, y + 0.015, 1.47, 1.5, { k: 0 });
    for (const x of [x0 - 0.27, x0 + 0.27]) S.kasten('schwarz', x - 0.015, x + 0.015, -0.27, 0.27, 1.47, 1.5, { k: 0 });
    // an arm from the frame carries the filter
    S.kasten('schwarz', x0 + 0.255, x0 + 0.285, -0.27, 0.27, 1.2, 1.23, { k: 0 });
    S.kasten('schwarz', x0 + 0.285, x1 - 0.18, -0.015, 0.015, 1.2, 1.23, { k: 0 });
    S.dreh(
      'schwarz',
      [x1, 0, 1.2],
      [
        [0.19, 0],
        [0.196, 0],
        [0.196, 0.03],
        [0.19, 0.03],
      ],
      { seg: 28 }
    );
    S.teil('Schalter');
    S.in({ t: [x0 + 0.27, 0.29, 1.3] }, () => {
      S.schalter([0, 0.045, 0]);
      S.notaus([0, 0.042, 0.105]);
    });
    S.kabel([[x0 + 0.27, 0.25, 1.24], [x0 + 0.29, 0.1, 0.9], [x0 + 0.3, -0.3, 0.02], [W - 0.05, -0.36, 0.008]]); // prettier-ignore
    S.stecker([W - 0.05, -0.36, 0], -10);
    return { cols: [[-W, W, -m.d / 2, m.d / 2, 0, m.h]] };
  }

  // ---- pipes: spiral duct along points [x, y] at the height z, a drop with a gate at every end; e: { z: how far down, seite } ----
  function rohre(S, P, dn, z, enden) {
    const r = dn / 2000 + 0.002,
      n = P.length;
    S.teil('Rohr');
    const W = P.map(p => [p[0], p[1], z]);
    for (const [i, e] of [
      [0, enden[0]],
      [n - 1, enden[1]],
    ]) {
      if (!e) continue;
      const q = [P[i][0], P[i][1], e];
      if (i) W.push(q);
      else W.unshift(q);
    }
    S.rohr('zink', W, r, { biege: r * 2.6, seg: 18, zu: false });
    // seams where the pieces meet, straps that hold it
    for (let i = 0; i + 1 < W.length; i++) {
      const a = W[i],
        b = W[i + 1],
        l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        d = [0, 1, 2].map(c => (b[c] - a[c]) / (l || 1)),
        k = max(1, round(l / 1.5));
      for (let j = 0; j <= k; j++) {
        const t = min(l - r * 3.4, max(r * 3.4, (j * l) / k));
        if (l < r * 7) continue;
        const c = [0, 1, 2].map(e => a[e] + d[e] * t);
        S.dreh('zink', c.map((v, e) => v - d[e] * 0.02), [[r + 0.001, 0], [r + 0.004, 0.003], [r + 0.004, 0.037], [r + 0.001, 0.04]], { ax: d, seg: 18 }); // prettier-ignore
      }
    }
    // the gate and a piece of hose at a drop
    for (const [i, e] of [
      [0, enden[0]],
      [n - 1, enden[1]],
    ]) {
      if (!e) continue;
      const [x, y] = P[i];
      S.teil('Schieber');
      S.kasten('alu', x - r - 0.03, x + r + 0.03, y - r - 0.02, y + r + 0.02, e + 0.05, e + 0.064, { k: 0.002 });
      S.kasten('blank', x + r + 0.01, x + r + 0.09, y - r * 0.8, y + r * 0.8, e + 0.0545, e + 0.0595, { k: 0 });
      S.kasten('kunstrot', x + r + 0.085, x + r + 0.1, y - r * 0.8, y + r * 0.8, e + 0.049, e + 0.065, { k: 0.002 });
      S.ring('zink', [x, y, e], r + 0.003, 0.004, { seg: 18, seg2: 5 });
    }
  }

  // ---------------------------------------------------------------- the compressor ----------------------------------------------------------------
  function kompressor(S, q, m) {
    const g = q.kessel,
      R = g === 100 ? 0.185 : g === 50 ? 0.15 : 0.125,
      l = m.w - 0.12,
      z = R + 0.085,
      st = g === 24 ? 'blaugrau' : 'rot';
    S.teil('Kessel');
    const k = R * 0.42;
    S.dreh(st, [-l / 2, 0, z], [[0, 0], [R * 0.5, 0.012], [R * 0.86, k * 0.5], [R, k], [R, l - k], [R * 0.86, l - k * 0.5], [R * 0.5, l - 0.012], [0, l]], { ax: 'x', seg: 26 }); // prettier-ignore
    for (const x of [-l / 2 + k, l / 2 - k]) S.ring(st, [x, 0, z], R, 0.0035, { ax: 'x', seg: 24, seg2: 4 });
    S.bild('schild', [0.06, R * 0.995 + 0.001, z + 0.0], 0.085, 0.056);
    S.teil('Füße und Räder');
    for (const s of [-1, 1]) {
      S.in({ t: [l / 2 - 0.09, s * (R * 0.82 + 0.025), 0.075] }, () => {
        S.zyl('gummi', [0, -0.018, 0], 0.075, 0.036, { ax: 'y', seg: 20, k: 0.008 });
        S.zyl('kunstgrau', [0, -0.0195, 0], 0.045, 0.039, { ax: 'y', seg: 14 });
      });
      S.profil('schwarz', 'y', s * R * 0.62 - 0.003, s * R * 0.62 + 0.003, [[l / 2 - 0.13, z - R * 0.6], [l / 2 - 0.05, z - R * 0.6], [l / 2 - 0.08, 0.06], [l / 2 - 0.1, 0.06]], { k: 0 }); // prettier-ignore
    }
    S.zyl('stahl', [l / 2 - 0.09, -R * 0.8, 0.075], 0.009, R * 1.6, { ax: 'y', seg: 8 });
    S.kasten('schwarz', -l / 2 + 0.07, -l / 2 + 0.1, -R * 0.7, R * 0.7, 0.03, z - R * 0.72, { k: 0.003 });
    for (const s of [-1, 1]) S.zyl('gummi', [-l / 2 + 0.085, s * R * 0.6, 0], 0.022, 0.032, { seg: 12, k: 0.004 });
    S.teil('Pumpe');
    const zp = z + R;
    S.kasten('schwarz', -l * 0.36, l * 0.36, -R * 0.62, R * 0.62, zp - 0.012, zp + 0.012, { k: 0.002 });
    if (g === 24) {
      // the quiet one under its hood
      S.kasten('kunstgrau', -l * 0.34, l * 0.34, -R * 0.7, R * 0.7, zp + 0.012, zp + 0.2, { k: 0.03 });
      S.bild('kamm', [-0.06, R * 0.7 + 0.0008, zp + 0.11], 0.13, 0.08);
    } else {
      S.motor([-l * 0.34, 0, zp + 0.105], 'x', 0.082, 0.22, { st: 'schwarz' });
      S.kasten('alu', l * 0.04, l * 0.26, -0.07, 0.07, zp + 0.012, zp + 0.11, { k: 0.012 });
      for (let i = 0; i < 7; i++)
        S.kasten(
          'alu',
          l * 0.15 - 0.062,
          l * 0.15 + 0.062,
          -0.075,
          0.075,
          zp + 0.115 + i * 0.0125,
          zp + 0.1195 + i * 0.0125,
          { k: 0 }
        );
      S.kasten('alu', l * 0.15 - 0.045, l * 0.15 + 0.045, -0.055, 0.055, zp + 0.1, zp + 0.21, { k: 0.004 });
      S.kasten('schwarz', l * 0.15 - 0.055, l * 0.15 + 0.055, -0.06, 0.06, zp + 0.21, zp + 0.228, { k: 0.004 });
      S.zyl('kunst', [l * 0.15 + 0.055, 0, zp + 0.18], 0.032, 0.05, { ax: 'x', seg: 14, k: 0.006 });
      S.rohr('messing', [[l * 0.15 - 0.03, 0.06, zp + 0.19], [l * 0.15 - 0.03, 0.12, zp + 0.17], [l * 0.05, 0.13, zp + 0.05], [l * 0.05, 0.08, zp - 0.02]], 0.0055, { biege: 0.04 }); // prettier-ignore
    }
    S.teil('Druckminderer');
    const xa = l * 0.34;
    S.kasten('kunst', xa - 0.05, xa + 0.03, 0.02, 0.09, zp + 0.012, zp + 0.09, { k: 0.008 });
    S.dreh('kunstrot', [xa - 0.01, 0.055, zp + 0.09], [[0.018, 0], [0.018, 0.012], [0.024, 0.016], [0.02, 0.03], [0, 0.032]], { seg: 12 }); // prettier-ignore
    for (const [i, x] of [-0.03, 0.03].entries()) {
      S.zyl('schwarz', [xa + x - 0.01, 0.09, zp + 0.045], 0.026, 0.018, { ax: 'y', seg: 18 });
      S.bild('uhr', [xa + x - 0.01, 0.1086, zp + 0.045], 0.046, 0.046, { rund: true, ton: i ? 0.95 : 1 });
    }
    S.zyl('messing', [xa + 0.03, 0.055, zp + 0.03], 0.008, 0.035, { ax: 'x', seg: 8 });
    S.teil('Griff');
    S.rohr('schwarz', [[-l / 2 + 0.06, -R * 0.5, zp - 0.03], [-l / 2 - 0.03, -R * 0.5, zp + 0.06], [-l / 2 - 0.03, R * 0.5, zp + 0.06], [-l / 2 + 0.06, R * 0.5, zp - 0.03]], 0.011, { biege: 0.05 }); // prettier-ignore
    S.zyl('gummi', [-l / 2 - 0.03, -R * 0.36, zp + 0.06], 0.0155, R * 0.72, { ax: 'y', seg: 10 });
    // a blue hose in rings, a gun on it
    S.teil('Schlauch');
    S.ringe([0.02, m.d / 2 + 0.05, 0], 0.13, 5, 'kunstblau');
    S.kabel([[xa + 0.065, 0.055, zp + 0.03], [xa + 0.11, 0.1, zp - 0.1], [xa + 0.05, m.d / 2 + 0.02, 0.03], [0.14, m.d / 2 + 0.03, 0.012]], { st: 'kunstblau', r: 0.0055 }); // prettier-ignore
    return {};
  }

  // ---------------------------------------------------------------- the drill press ----------------------------------------------------------------
  function bohr(S, q, m) {
    const t = q.tisch,
      zf = t ? 0.78 : 0, // it stands on a cabinet or on the floor
      yk = -0.12, // the column
      H = m.h - zf;
    if (t) {
      S.teil('Schrank');
      S.kasten('grau', -0.25, 0.25, -0.29, 0.27, 0.06, 0.74, { k: 0.006 });
      S.kasten('dunkel', -0.24, 0.24, -0.28, 0.25, 0, 0.06, { k: 0 });
      S.kasten('multiplex', -0.26, 0.26, -0.3, 0.3, 0.74, 0.78, { k: 0.003, lang: 'x' });
      for (let i = 0; i < 4; i++) {
        const z = 0.09 + i * 0.162;
        S.kasten('grau', -0.235, 0.235, 0.27, 0.282, z, z + 0.15, { k: 0.003 });
        S.kasten('alu', -0.07, 0.07, 0.282, 0.297, z + 0.112, z + 0.126, { k: 0 });
      }
    }
    S.teil('Fuß und Säule');
    S.kasten('guss', -0.18, 0.18, -0.26, 0.24, zf, zf + 0.045, { k: 0.008 });
    for (const [x, y] of [
      [-0.14, -0.2],
      [0.14, -0.2],
      [-0.14, 0.18],
      [0.14, 0.18],
    ])
      S.schraube([x, y, zf + 0.045], 'z', 0.012, 0.012);
    S.dreh(
      'guss',
      [0, yk, zf + 0.04],
      [
        [0.085, 0],
        [0.08, 0.02],
        [0.055, 0.05],
        [0.052, 0.11],
      ],
      { seg: 20 }
    );
    S.zyl('chrom', [0, yk, zf + 0.05], 0.036, H - 0.25, { seg: 20 });
    // the rack beside it, the table on its arm
    S.kasten('stahl', -0.012, 0.012, yk - 0.048, yk - 0.036, zf + 0.16, zf + H - 0.32, { k: 0 });
    S.teil('Bohrtisch');
    const zt = t ? zf + 0.3 : 0.92;
    S.dreh(
      'blaugrau',
      [0, yk, zt - 0.11],
      [
        [0.037, 0],
        [0.056, 0],
        [0.056, 0.09],
        [0.037, 0.09],
      ],
      { seg: 18 }
    );
    S.kasten('blaugrau', -0.03, 0.03, yk + 0.05, 0.1, zt - 0.085, zt - 0.03, { k: 0.006 });
    S.kasten('blank', -0.15, 0.15, -0.045, 0.255, zt - 0.03, zt, { k: 0.004 });
    for (const [a, b] of [
      [-0.085, 0],
      [0.085, 0],
    ])
      (S.kasten('guss', a - 0.007, a + 0.007, 0.0, 0.21, zt - 0.02, zt + 0.0006, { k: 0 }), void b);
    S.zyl('schwarz', [0, 0.105, zt - 0.004], 0.02, 0.0046, { seg: 14 });
    S.handrad([0.075, yk, zt - 0.065], 'x', 0.045);
    S.zyl('blank', [0.05, yk, zt - 0.065], 0.008, 0.03, { ax: 'x', seg: 8 });
    // the head: belt cover, motor behind, quill, chuck, three arms to feed
    S.teil('Bohrkopf');
    const zh = m.h - 0.27;
    S.kasten('blaugrau', -0.085, 0.085, yk - 0.06, 0.18, zh - 0.05, zh + 0.14, { k: 0.02 });
    S.profil('blaugrau', 'z', zh + 0.14, zh + 0.27, rund([[-0.12, 0.215], [-0.13, 0.05], [-0.1, -0.3], [0.1, -0.3], [0.13, 0.05], [0.12, 0.215]], 0.07, 4), { k: 0.012 }); // prettier-ignore
    S.motor([0, -0.27, zh - 0.1], 'z', 0.072, 0.22, { st: 'blaugrau', welle: 0.02 });
    S.dreh('chrom', [0, 0.105, zh - 0.05], [[0.028, 0], [0.028, -0.06], [0.02, -0.07]].map(p => [p[0], p[1]]).reverse(), { seg: 16 }); // prettier-ignore
    S.los('spindel', () => {
      S.dreh('stahl', [0, 0.105, zh - 0.2], [[0, 0], [0.012, 0], [0.022, 0.018], [0.027, 0.04], [0.027, 0.074], [0.018, 0.084]], { seg: 16 }); // prettier-ignore
      S.zyl('klinge', [0, 0.105, zh - 0.31], 0.005, 0.115, { seg: 8 });
      S.zyl('blank', [0.0265, 0.105, zh - 0.15], 0.0035, 0.012, { ax: 'x', seg: 6 });
    });
    S.zyl('schwarz', [0.085, 0.06, zh + 0.02], 0.03, 0.03, { ax: 'x', seg: 16 });
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3 + 0.5,
        e = [0.12 + 0.03, 0.06 + 0.15 * cos(a), zh + 0.02 + 0.15 * sin(a)];
      S.rohr('chrom', [[0.11, 0.06 + 0.02 * cos(a), zh + 0.02 + 0.02 * sin(a)], e], 0.0055, { seg: 6 }); // prettier-ignore
      S.knauf([e[0] - 0.004, e[1], e[2]], [0.2, cos(a), sin(a)], 0.0135);
    }
    S.bild('schild', [0, 0.1808, zh + 0.09], 0.08, 0.053);
    S.bild('auge', [-0.05, 0.2158, zh + 0.205], 0.05, 0.05);
    S.in({ t: [-0.0, 0.18, zh + 0.01] }, () => S.schalter([0, 0.03, 0]));
    // a clear shield before the chuck
    S.dreh('klar', [0, 0.105, zh - 0.19], [[0.06, 0], [0.06, 0.11]], { von: -70, bis: 70, seg: 24, von2: [[0, 1, 0], [-1, 0, 0]] }); // prettier-ignore
    S.teil('Werkstück');
    S.kasten('buche', -0.11, 0.1, 0.02, 0.17, zt + 0.0005, zt + 0.03, { k: 0.002, lang: 'x' });
    S.haufen([0.02, 0.1, zt + 0.03], 0.035, 0.012, { seg: 10, saat: 91 });
    S.spaene([0, 0.12, zt + 0.0304], [0.1, 0.07], 24, { saat: 92, gross: 0.006 });
    S.spaene([0, 0.2, 0], [0.4, 0.3], 30, { saat: 93 });
    S.kabel([[0.05, -0.3, zh], [0.1, -0.33, zh - 0.3], [0.09, -0.3, 0.05], [0.22, -0.28, 0.008]]); // prettier-ignore
    return {};
  }
  return { absaugung, rohre, kompressor, bohr, stutzen };
})();
