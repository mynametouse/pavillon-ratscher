// ===================== natur-stauden 12: the kitchen garden and the herbs, summer flowers (STAUDEN_F, pure) =====================
// Vegetables stand in the same three ways as the perennials (krone, schopf, triebe – gb_staude_d.js); what ripens is counted by the day's seed share (sa).
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { ton, wie, mal, add3, bogen, wehen, korbblume, stielblaetter } from './gb_staude_a.js';
import { wahl, dom } from './gb_staude_b.js';
import { gaense } from './gb_staude_c.js';
import { krone, schopf, triebe, minze } from './gb_staude_d.js';
import { schale } from './gb_staude_e.js';
const { sin, cos, PI, min, max, sqrt, abs, round, pow, floor, hypot } = Math,
  { Q, PROF, zahn, laub, blueh, clamp, misch, glatt, norm, richt, rausch, hex, ATLAS } = K,
  P2 = 2 * PI;
const anteil = s => min(1, s.bl + s.kn + s.vb + s.sa),
  gruen = (s, d = 0.14) => (s.R() < s.gelb ? [1.65, 1.15, 0.5, 1] : wie(s.R, d)),
  aoVon =
    (h, k = 0.8, tief = 0.24) =>
    (x, y, z) =>
      misch(tief, 1, glatt(0, 0.6, y / h + hypot(x, z) * k));

// ------------------------------------------------ pictures ------------------------------------------------
// a broad leaf with a strong pale rib and side ribs, its rim waved (o.welle) or curled (o.kraus)
export const breit = (name, w, h, o) =>
  ATLAS.melde(name, w, h, (Z, R) => {
    if (o.stiel)
      Z.strich(
        [
          [w / 2, 0],
          [w / 2, h * o.stiel],
        ],
        { b0: o.rib0 || 5, b1: (o.rib0 || 5) * 0.8, c: o.c[3] || o.c[2] }
      );
    const y0 = o.stiel ? h * o.stiel * 0.86 : 1,
      n = o.n || 6;
    Z.blatt({
      x: w / 2,
      y: y0,
      l: h - y0 - 2,
      b: w / 2 - 3,
      prof: o.prof,
      zahn: (t, q) =>
        1 -
        (o.welle || 0) * (0.5 + 0.5 * sin(t * (o.wn || 40) + (q < 0 ? 2 : 0))) -
        (o.kraus || 0) * rausch(t * 46 + (q < 0 ? 50 : 0), 3),
      far: (t, s, x, y) => {
        const as = abs(s),
          rb = (o.rib || 0.09) * (1.15 - t),
          mi = 1 - glatt(rb * 0.55, rb, as),
          ph = (t - 0.42 * as + 0.1 * as * as) * n + (s < 0 ? 0.5 : 0),
          f = abs(ph - floor(ph) - 0.5) * 2,
          ve = glatt(0.84, 0.97, f) * (1 - as * 0.5),
          bl = rausch(x * 0.075, y * 0.075) - 0.5, // the blade bulges between its veins
          fe = rausch(x * 0.34, y * 0.34) - 0.5,
          A = hex(o.c[0]),
          C = hex(o.c[1]),
          V = hex(o.c[2]),
          kr = o.kraus ? glatt(0.55, 1, as) * (rausch(x * 0.22, y * 0.22) - 0.5) * 0.7 : 0,
          h2 = 1 + 0.2 * bl + 0.1 * fe * (o.runzel || 0.5) + kr + (s > 0 ? 0.05 : -0.05) - 0.08 * (1 - f) * as;
        for (let j = 0; j < 3; j++) {
          let c = misch(A[j], C[j], glatt(0.1, 0.95, max(t * 0.7, as * 0.95))) * h2;
          c += (V[j] - c) * max(mi * 0.92, ve * (o.k ?? 0.5));
          Q[j] = clamp(c, 0, 1);
        }
        Q[3] = (o.hoch || 7) * (bl + 0.6 * fe * (o.runzel || 0.5)) + 5 * kr + mi * 5 + ve * 2;
      },
      d: o.d ?? 0.45,
      g: o.g ?? 0.45,
    });
  });
breit('slt_blatt', 176, 184, {
  prof: t => pow(sin(PI * pow(0.06 + 0.9 * t, 0.86)), 0.55),
  welle: 0.05,
  wn: 47,
  kraus: 0.1,
  c: ['#a9c874', '#7fae48', '#d9e6b6'],
  rib: 0.13,
  n: 7,
  k: 0.42,
  d: 0.7,
  g: 0.5,
  hoch: 9,
});
breit('koh_blatt', 208, 216, {
  prof: t => pow(sin(PI * pow(0.05 + 0.92 * t, 0.8)), 0.55),
  welle: 0.035,
  wn: 26,
  c: ['#7f9f86', '#6d9080', '#c3d3bd'],
  rib: 0.1,
  n: 6,
  k: 0.62,
  d: 0.3,
  g: 0.55,
  runzel: 0.3,
});
breit('grk_blatt', 136, 240, {
  prof: t => pow(sin(PI * pow(0.05 + 0.92 * t, 1.1)), 0.65),
  stiel: 0.2,
  welle: 0.06,
  wn: 60,
  kraus: 0.34,
  c: ['#466b48', '#35593f', '#a9c09a'],
  rib: 0.1,
  n: 8,
  k: 0.4,
  d: 0.35,
  g: 0.35,
  runzel: 1.3,
  hoch: 12,
});
breit('man_blatt', 128, 256, {
  prof: t => pow(sin(PI * pow(0.05 + 0.92 * t, 1.02)), 0.62),
  welle: 0.05,
  wn: 31,
  c: ['#3f7030', '#4f8238', '#e6e2d6'],
  rib: 0.15,
  n: 8,
  k: 0.5,
  d: 0.45,
  g: 0.7,
  runzel: 1.1,
  hoch: 11,
});
breit('rha_blatt', 208, 232, {
  prof: PROF.herz,
  welle: 0.06,
  wn: 24,
  c: ['#4a7a35', '#578a3e', '#b98a72'],
  rib: 0.07,
  n: 6,
  k: 0.6,
  d: 0.45,
  g: 0.45,
  runzel: 1,
  hoch: 12,
});
breit('sob_blatt', 176, 208, {
  prof: PROF.herz,
  welle: 0.03,
  wn: 70,
  c: ['#49702f', '#567f39', '#a9bd84'],
  rib: 0.05,
  n: 7,
  k: 0.5,
  d: 0.45,
  g: 0.25,
  runzel: 0.8,
});
ATLAS.melde('koh_kopf', 176, 176, (Z, R) => {
  // a head from above: leaf wrapped over leaf, ribs meeting in the middle
  for (let i = 0; i < 6; i++) {
    const a = i * 2.39996,
      off = [26, 22, 17, 12, 7, 2][i],
      r = [86, 78, 68, 57, 45, 32][i];
    Z.rund({
      x: 88 + cos(a) * off * 0.3,
      y: 88 + sin(a) * off * 0.3,
      r,
      R: f => 1 + 0.02 * sin(f * 7 + i) + 0.012 * sin(f * 19),
      far: (q, f, x, y) => {
        const g = f - a - 1.2,
          u = abs(((((g / 0.5) % 1) + 1) % 1) - 0.5) * 2,
          v = glatt(0.86, 0.98, u) * (1 - 0.7 * q),
          rand = glatt(0.93, 1, q),
          h = misch(0.8, 1.06, q) * (1 + 0.12 * (rausch(x * 0.06, y * 0.06) - 0.5)) * (0.97 + 0.05 * cos(f)),
          A = hex('#a9c39a'),
          C = hex('#8fae92'),
          V = hex('#dbe6cf');
        for (let j = 0; j < 3; j++) {
          let c = misch(A[j], C[j], q) * h;
          c += (V[j] - c) * max(v * 0.6, rand * 0.5);
          Q[j] = clamp(c, 0, 1);
        }
        Q[3] = 14 * q + v * 3;
      },
      d: 0.2,
      g: 0.55,
      z: i * 5,
      sch: [0, -1, 8, 0.36],
    });
  }
});
// a leaf of the carrot family: cut three times; fein: thread-like (dill) or flat (parsley)
const dill = (name, w, h, o) =>
  ATLAS.melde(name, w, h, (Z, R) => {
    const m = w / 2;
    Z.strich(
      [
        [m, 0],
        [m, h - 6],
      ],
      { b0: 2.4, b1: 1, c: o.sc }
    );
    for (let i = 0; i < o.n; i++) {
      const t = (i + 0.3) / o.n,
        y = h * (o.von + (0.97 - o.von) * t),
        l = (m - 4) * pow(1 - t, 0.7) * o.lang + 5;
      for (const s of [-1, 1]) {
        const wi = s * misch(1.05, 0.5, t),
          k = max(3, round(l / o.dicht));
        Z.strich(
          [
            [m, y],
            [m + sin(wi) * l, y + cos(wi) * l],
          ],
          { b0: 1.2, b1: 0.7, c: o.sc }
        );
        for (let j = 1; j <= k; j++) {
          const q = j / k,
            x = m + sin(wi) * l * q,
            Y = y + cos(wi) * l * q;
          for (const e of j === k ? [0, 0.7, -0.7] : [0.85, -0.85])
            for (const e2 of [0, o.sp ?? 0.62, -(o.sp ?? 0.62)])
              Z.blatt({
                x: x + sin(wi + e) * 1.5,
                y: Y + cos(wi + e) * 1.5,
                w: wi + e + e2,
                l: o.l * (1.15 - 0.4 * q) * (e2 ? 0.66 : 1) * (0.55 + 0.45 * (1 - t)),
                b: o.b,
                prof: o.prof || PROF.lanz,
                zahn: o.zahn || null,
                far: laub({
                  c0: o.c[0],
                  c1: o.c[1],
                  ader: o.c[2],
                  n: 2,
                  k: 0.2,
                  rib: 0.14,
                  fleck: 0.24,
                  falte: 0.08 * s,
                  s0: i + j,
                }),
                d: 0.55,
                g: 0.35,
                z: q * 2,
                sch: e2 ? null : [1, -2, 4, 0.22],
              });
        }
      }
    }
  });
dill('moe_blatt', 144, 256, {
  n: 8,
  von: 0.2,
  lang: 1,
  dicht: 17,
  l: 19,
  b: 1.45,
  sp: 0.42,
  c: ['#4a7a30', '#6a9a48', '#93b56c'],
  sc: '#7f9c55',
});
dill('pet_blatt', 160, 192, {
  n: 4,
  von: 0.3,
  lang: 0.92,
  dicht: 26,
  l: 25,
  b: 7.5,
  prof: PROF.verkehrt,
  zahn: zahn(3, 0.3),
  c: ['#3c6a24', '#4f8232', '#86ab5c'],
  sc: '#7f9c55',
});
// dill: nothing but threads
ATLAS.melde('dil_blatt', 144, 208, (Z, R) => {
  const c = '#6f9a58',
    c1 = '#8fb574';
  Z.strich(
    [
      [72, 0],
      [73, 90],
      [72, 200],
    ],
    { b0: 1.9, b1: 0.9, c, c1 }
  );
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.4) / 9,
      y = 40 + t * 156,
      l = 66 * pow(1 - t, 0.62) + 8;
    for (const s of [-1, 1]) {
      const w = s * misch(1.1, 0.42, t) + R.um(0, 0.08),
        E = q => [72 + sin(w) * l * q, y + cos(w) * l * q + 5 * q * q];
      Z.strich([[72, y], E(0.5), E(1)], { b0: 1.15, b1: 0.75, c, c1 });
      const k = max(2, round(l / 10));
      for (let j = 1; j <= k; j++) {
        const [x0, y0] = E(j / k),
          m = R.v(9, 17) * (1.1 - 0.4 * (j / k));
        for (const e of j === k ? [0.35, -0.35] : [0.72, -0.72]) {
          const v = w + e + R.um(0, 0.12);
          Z.strich(
            [
              [x0, y0],
              [x0 + sin(v) * m, y0 + cos(v) * m],
            ],
            { b0: 0.95, b1: 0.6, c: c1 }
          );
        }
      }
    }
  }
});
// compound leaves: leaflets along a rib
const fieder = (name, w, h, o) =>
  ATLAS.melde(name, w, h, (Z, R) => {
    const m = w / 2;
    Z.strich(
      [
        [m, 0],
        [m + 2, h * 0.4],
        [m, h * 0.62],
      ],
      { b0: 2.8, b1: 1.8, c: o.sc }
    );
    const L = [];
    for (let i = 0; i < o.paare; i++)
      for (const s of [-1, 1]) {
        const t = i / o.paare,
          y = h * (0.16 + 0.46 * t),
          l = h * o.l * (0.8 + 0.3 * sin(PI * (t + 0.25)));
        L.push([m, y, s * (1.18 - 0.22 * t), l]);
        if (o.klein && i < o.paare - 1) L.push([m, y + h * 0.075, s * 1.3, l * 0.34]);
      }
    L.push([m, h * 0.6, 0.03, h * 0.385]);
    L.forEach(([x, y, wi, l], i) => {
      if (l > 30)
        Z.strich(
          [
            [x, y],
            [x + sin(wi) * 9, y + cos(wi) * 9],
          ],
          { b0: 1.3, b1: 1.2, c: o.sc }
        );
      Z.blatt({
        x: x + sin(wi) * 7,
        y: y + cos(wi) * 7,
        w: wi + R.um(0, 0.06),
        l: l - 7,
        b: l * o.b,
        bieg: R.um(0, 0.06),
        prof: o.prof || PROF.ei,
        zahn: o.zahn || null,
        far: laub({
          c0: o.c[0],
          c1: o.c[1],
          ader: o.c[2],
          n: 6,
          k: 0.5,
          rib: 0.07,
          w: 0.18,
          fleck: 0.24,
          falte: 0.12 * (wi < 0 ? -1 : 1),
          hoch: 2.6,
          s0: i,
          netz: 0.12,
        }),
        d: 0.42,
        g: o.g ?? 0.32,
        z: i * 0.5,
        sch: [2, -4, 6, 0.3],
      });
    });
  });
fieder('tom_blatt', 208, 240, {
  paare: 3,
  klein: true,
  l: 0.36,
  b: 0.24,
  zahn: (t, q) => {
    const x = t * 4 + (q < 0 ? 0.4 : 0),
      f = x - floor(x);
    return 1 - 0.42 * (1 - f) * (t > 0.12 ? 1 : 0);
  },
  c: ['#466a30', '#557c3c', '#94aa6c'],
  sc: '#7a9150',
});
fieder('kar_blatt', 192, 224, {
  paare: 3,
  klein: true,
  l: 0.33,
  b: 0.3,
  c: ['#3f6630', '#4f7a3c', '#8aa56a'],
  sc: '#74904e',
});
ATLAS.melde('boh_blatt', 192, 176, (Z, R) => {
  const f = o =>
    laub(
      Object.assign(
        {
          c0: '#46742f',
          c1: '#558640',
          ader: '#93b06c',
          n: 5,
          auf: 0.55,
          k: 0.5,
          rib: 0.05,
          fleck: 0.22,
          hoch: 2.6,
          s0: R() * 9,
          netz: 0.1,
        },
        o
      )
    );
  Z.strich(
    [
      [96, 0],
      [96, 88],
    ],
    { b0: 2.4, b1: 1.8, c: '#8aa060' }
  );
  for (const s of [-1, 1])
    Z.blatt({
      x: 96 + s * 4,
      y: 42,
      w: s * 1.32,
      l: 88,
      b: 37,
      bieg: -s * 0.1,
      prof: PROF.herz,
      far: f({ falte: 0.12 * s }),
      d: 0.48,
      g: 0.3,
      z: 2,
      sch: [2, -4, 7, 0.28],
    });
  Z.blatt({
    x: 96,
    y: 82,
    w: 0,
    l: 92,
    b: 40,
    prof: PROF.herz,
    far: f({}),
    d: 0.48,
    g: 0.3,
    z: 5,
    sch: [2, -4, 7, 0.28],
  });
});
ATLAS.melde('erd_blatt', 184, 168, (Z, R) => {
  const f = o =>
    laub(
      Object.assign(
        {
          c0: '#3f6a2b',
          c1: '#4f7d38',
          ader: '#8fab68',
          n: 7,
          auf: 0.42,
          k: 0.62,
          w: 0.2,
          rib: 0.06,
          fleck: 0.2,
          hoch: 3.4,
          s0: R() * 9,
          netz: 0.12,
        },
        o
      )
    );
  Z.strich(
    [
      [92, 0],
      [92, 60],
    ],
    { b0: 2.4, b1: 1.8, c: '#a08a5c' }
  );
  for (const s of [-1, 1])
    Z.blatt({
      x: 92 + s * 3,
      y: 52,
      w: s * 1.12,
      l: 82,
      b: 33,
      prof: PROF.verkehrt,
      zahn: zahn(8, 0.2),
      far: f({ falte: 0.12 * s }),
      d: 0.45,
      g: 0.42,
      z: 2,
      sch: [2, -4, 7, 0.28],
    });
  Z.blatt({
    x: 92,
    y: 56,
    w: 0,
    l: 106,
    b: 40,
    prof: PROF.verkehrt,
    zahn: zahn(9, 0.2),
    far: f({}),
    d: 0.45,
    g: 0.42,
    z: 5,
    sch: [2, -4, 7, 0.28],
  });
});
ATLAS.melde('kue_blatt', 208, 208, (Z, R) => {
  Z.rund({
    x: 104,
    y: 96,
    r: 101,
    R: f => {
      const a = abs(f),
        p = f / 1.2,
        u = abs(p - round(p)) * 2;
      return (1 - 0.13 * u * u) * (0.985 + 0.02 * sin(f * 37)) * (a > 2.72 ? misch(0.94, 0.25, (a - 2.72) / 0.42) : 1);
    },
    far: (q, f, x, y) => {
      const p = f / 0.6,
        u = abs(p - round(p)) * 2,
        v = 1 - glatt(0.02, 0.08, u * max(0.14, q)),
        ph = q * 6 - u * 1.2,
        n2 = (1 - glatt(0, 0.12, abs(ph - round(ph)))) * glatt(0.15, 0.4, q),
        sp = glatt(0.62, 0.8, rausch(x * 0.09, y * 0.09)) * (1 - glatt(0.05, 0.3, abs(ph - round(ph)))) * 0.5,
        A = hex('#456f33'),
        C = hex('#55823d'),
        V = hex('#a3b98a'),
        S = hex('#aebfa8'),
        h = 1 + 0.18 * (rausch(x * 0.05, y * 0.05) - 0.5) + 0.12 * (rausch(x * 0.4, y * 0.4) - 0.5);
      for (let j = 0; j < 3; j++) {
        let c = misch(A[j], C[j], q) * h;
        c += (S[j] - c) * sp;
        c += (V[j] - c) * max(v * 0.8, n2 * 0.4);
        Q[j] = clamp(c, 0, 1);
      }
      Q[3] = 6 * (1 - u * u) * q - 3 * v - 2 * n2;
    },
    d: 0.45,
    g: 0.2,
  });
});
ATLAS.melde('kue_frucht', 144, 144, (Z, R) => {
  // a pumpkin from above: ten ribs, waxy
  Z.rund({
    x: 72,
    y: 72,
    r: 71,
    far: (q, f, x, y) => {
      const p = (f / P2) * 11,
        u = abs(p - round(p)) * 2,
        h = (0.72 + 0.3 * pow(u, 0.6)) * (1 + 0.1 * (rausch(x * 0.1, y * 0.1) - 0.5)) * misch(0.8, 1, glatt(0, 0.4, q));
      Q[0] = clamp(0.88 * h, 0, 1);
      Q[1] = clamp(0.5 * h, 0, 1);
      Q[2] = clamp(0.13 * h, 0, 1);
      Q[3] = 16 * pow(u, 0.7) * q;
    },
    d: 0,
    g: 0.6,
  });
  Z.punkt(72, 72, 9, { c: '#8a8a52', c1: '#6d7038', licht: 0.6, z: 18, sch: [1, -2, 8, 0.45] });
});
ATLAS.melde('frucht', 64, 64, (Z, R) => {
  // a smooth skin, pale: tinted (tomato, pepper, berry)
  Z.rund({
    x: 32,
    y: 32,
    r: 31,
    far: (q, f, x, y) => {
      const h = 0.8 + 0.06 * (rausch(x * 0.12, y * 0.12) - 0.5) - 0.1 * (1 - glatt(0, 0.25, q));
      Q[0] = h;
      Q[1] = h * misch(1.12, 1, glatt(0, 0.5, q));
      Q[2] = h;
      Q[3] = 0;
    },
    d: 0.08,
    g: 1,
  });
});
ATLAS.melde('erd_frucht', 72, 96, (Z, R) => {
  Z.blatt({
    x: 36,
    y: 90,
    w: PI,
    l: 88,
    b: 34,
    prof: t => pow(sin(PI * pow(0.08 + 0.9 * t, 0.7)), 0.7),
    far: (t, s, x, y) => {
      const h = 1 - 0.36 * s * s + 0.08 * (rausch(x * 0.2, y * 0.2) - 0.5);
      Q[0] = 0.78 * h;
      Q[1] = 0.09 * h;
      Q[2] = 0.08 * h;
      Q[3] = 24 * sqrt(max(0, 1 - s * s));
    },
    d: 0.12,
    g: 0.95,
  });
  for (let i = 0; i < 46; i++) {
    const y = 12 + (i / 46) * 72,
      w = 30 * pow(sin(PI * pow(0.08 + 0.9 * ((90 - y) / 88), 0.7)), 0.7),
      x = 36 + sin(i * 2.4) * w * 0.9;
    Z.punkt(x, y, 1.9, { c: '#e8c86a', c1: '#c99a3c', licht: 0.5, z: 20, g: 0.4, sch: [0.6, 1, 2.4, 0.4] });
  }
  for (let i = 0; i < 7; i++)
    Z.blatt({
      x: 36,
      y: 84,
      w: (i - 3) * 0.55 + PI * (i % 2 ? 0 : 0) + 1.57 * (i < 3 ? -0.4 : i > 3 ? 0.4 : 0),
      l: 17,
      b: 4,
      prof: PROF.lanz,
      far: laub({ c0: '#5a8a34', c1: '#74a048', k: 0.1, n: 1 }),
      d: 0.4,
      g: 0.3,
      z: 26,
      sch: [1, -2, 4, 0.4],
    });
});
ATLAS.melde('erd_bluete', 104, 104, (Z, R) => {
  for (let i = 0; i < 5; i++)
    Z.blatt({
      x: 52,
      y: 52,
      w: (i / 5) * P2,
      l: 50,
      b: 25,
      prof: PROF.bluete,
      far: (t, s, x, y) => {
        const h = 0.93 - 0.06 * (1 - t) - 0.04 * s * s + 0.02 * (rausch(x * 0.15, y * 0.15) - 0.5);
        Q[0] = h;
        Q[1] = h;
        Q[2] = h * 0.965;
        Q[3] = 3 * (1 - s * s);
      },
      d: 0.75,
      g: 0.25,
      z: i,
      sch: [1, -1, 5, 0.18],
    });
  for (let i = 0; i < 18; i++)
    Z.punkt(52 + cos(i * 0.349) * 16, 52 + sin(i * 0.349) * 16, 2.6, {
      c: '#e8b82c',
      licht: 0.6,
      z: 8,
      sch: [1, -2, 3, 0.3],
    });
  Z.punkt(52, 52, 11, { c: '#d9cf52', c1: '#b9b23c', licht: 0.5, z: 8 });
});
ATLAS.melde('rsm_zweig', 88, 256, (Z, R) => {
  // rosemary: needles in dense pairs, dark and shining, their pale undersides showing at the edge
  Z.strich(
    [
      [44, 0],
      [45, 120],
      [44, 246],
    ],
    { b0: 3, b1: 1.6, c: '#8a7558', c1: '#8f8f66' }
  );
  for (let i = 0; i < 30; i++)
    for (const s of [-1, 1]) {
      const t = i / 30;
      Z.blatt({
        x: 44,
        y: 4 + t * 226,
        w: s * misch(1.0, 0.28, t) * R.v(0.8, 1.15),
        l: misch(42, 26, t) * R.v(0.85, 1.12),
        b: 2.9,
        prof: PROF.lineal,
        bieg: s * R.um(0.04, 0.08),
        far: laub({
          c0: '#4a6440',
          c1: '#64805a',
          ader: '#3d5434',
          k: 0.4,
          n: 1,
          w: 0.02,
          rib: 0.18,
          rand: '#b9c4a8',
          fleck: 0.16,
          s0: i,
        }),
        d: 0.25,
        g: 0.6,
        z: t * 14 + (s > 0 ? 1 : 0),
        sch: [1.5, -2.5, 4, 0.42],
      });
    }
});
// a full flower head from above: petals in spirals, pointed or frilled; pale
const gefuellt = (name, n, o) =>
  ATLAS.melde(name, n, n, (Z, R) => {
    const m = n / 2;
    for (let i = 0; i < o.n; i++) {
      const t = i / o.n,
        a = i * 2.39996,
        q = sqrt(1 - t) * (m - 2),
        l = misch(m * o.l, m * 0.2, pow(t, 0.8)),
        w = PI / 2 - a;
      Z.blatt({
        x: m + cos(a) * (q - l),
        y: m + sin(a) * (q - l),
        w: w + R.um(0, o.unruhe || 0.05),
        l,
        b: l * o.b * R.v(0.9, 1.1),
        prof: o.prof || PROF.lanz,
        kerbe: o.kerbe || null,
        far: o.farbe
          ? o.farbe(R, t)
          : (u, s) => {
              const h = misch(0.5, 0.92, glatt(0.15, 0.9, u)) * (1 - 0.12 * s * s) * misch(1, 0.86, t);
              Q[0] = h;
              Q[1] = h * 0.99;
              Q[2] = h;
              Q[3] = 5 * (1 - s * s) + 3 * u;
            },
        d: 0.6,
        g: 0.28,
        z: i * 0.35,
        sch: [0, -1, m * 0.09, 0.32],
      });
    }
  });
gefuellt('dah_bluete', 224, { n: 130, l: 0.46, b: 0.3, prof: t => pow(sin(PI * pow(t, 1.1)), 0.7) });
gefuellt('tgt_bluete', 144, {
  n: 74,
  l: 0.5,
  b: 0.62,
  unruhe: 0.4,
  prof: PROF.bluete,
  kerbe: s => 0.12 * abs(sin(s * 6)),
  farbe: (R, t) =>
    blueh({ c0: '#a8480e', c1: '#e08414', c2: '#f3b62c', k: 0.14, uebergang: 0.6, s0: t * 20, spitze: 0.8 }),
});
gefuellt('rgl_bluete', 160, {
  n: 92,
  l: 0.6,
  b: 0.17,
  unruhe: 0.1,
  prof: t => pow(sin(PI * pow(0.04 + 0.95 * t, 1.5)), 0.42),
  kerbe: s => 0.05 * abs(sin(s * 5)),
  farbe: (R, t) =>
    blueh({ c0: '#c2560c', c1: '#ea8412', c2: '#f7a92e', k: 0.12, uebergang: 0.5, s0: t * 20, spitze: 0.85 }),
});
ATLAS.melde('sob_mitte', 176, 176, (Z, R) => {
  Z.rund({
    x: 88,
    y: 88,
    r: 87,
    far: () => {
      Q[0] = 0.16;
      Q[1] = 0.1;
      Q[2] = 0.05;
      Q[3] = 0;
    },
    d: 0,
    g: 0.2,
  });
  for (let i = 340; i > 0; i--) {
    const q = sqrt(i / 340),
      a = i * 2.39996;
    Z.punkt(88 + cos(a) * q * 82, 88 + sin(a) * q * 82, misch(2.8, 4.6, q), {
      c: q > 0.7 ? '#c98a26' : q > 0.4 ? '#6d4320' : '#8a8a3a',
      c1: q > 0.7 ? '#7a4a18' : '#33200f',
      licht: 0.8,
      z: 10 * (1 - q),
      sch: [1, -1.5, 2.6, 0.4],
    });
  }
});
ATLAS.melde('sto_bluete', 176, 176, (Z, R) => {
  // hollyhock: silken, waved, veins running from a dark eye; pale
  for (let i = 0; i < 5; i++)
    Z.blatt({
      x: 88,
      y: 88,
      w: (i / 5) * P2,
      l: 86,
      b: 50,
      prof: PROF.bluete,
      zahn: t => 1 + 0.03 * sin(t * 30),
      kerbe: s => 0.04 * abs(sin(s * 6)),
      far: (t, s, x, y) => {
        const v = pow(abs(cos(s * 9 + sin(t * 4))), 9) * 0.09 * (1 - t * 0.6),
          h = 0.62 + 0.28 * glatt(0.05, 0.6, t) + 0.08 * (rausch(x * 0.07, y * 0.07) - 0.5) - v,
          e = 1 - glatt(0.12, 0.34, t);
        Q[0] = h * misch(1, 0.72, e);
        Q[1] = h * misch(1, 0.5, e);
        Q[2] = h * misch(1, 0.6, e);
        Q[3] = 1.1 * sin(t * 17 + s * 3 + rausch(x * 0.05, y * 0.05) * 5) * t + 5 * t;
      },
      d: 0.75,
      g: 0.3,
      z: i * 2,
      sch: [1, -2, 9, 0.22],
    });
  for (let i = 0; i < 30; i++)
    Z.punkt(88 + R.um(0, 9), 88 + R.um(0, 9), 3, {
      c: '#f0e2a0',
      c1: '#d9b850',
      licht: 0.5,
      z: 14,
      sch: [1, -2, 3, 0.35],
    });
});

// ------------------------------------------------ the plants ------------------------------------------------
// a ball of a fruit at c hanging from its stalk (n: where its top looks)
export const kugel = (B, c, n, r, zelle, f, o = {}) => {
  const N = norm(n);
  B.kuppel({
    c: add3(c, N, -r * 0.1),
    n: N,
    r,
    h: r * (o.flach ?? 0.92),
    zelle,
    f,
    seg: o.seg || 8,
    ringe: o.ringe || 2,
    gl: o.gl ?? 1,
    w0: o.w0 || 0,
  });
  B.kuppel({
    c: add3(c, N, -r * 0.1),
    n: [-N[0], -N[1], -N[2]],
    r,
    h: r * (o.flach ?? 0.92),
    zelle: o.unten || zelle,
    f: mal(f, 0.9, 0.7),
    seg: o.seg || 8,
    ringe: o.ringe || 2,
    gl: o.gl ?? 1,
  });
};
const F = {
  salat(B, s) {
    const { R, fein, g } = s;
    B.ao = (x, y, z) => misch(0.34, 1, glatt(0.02, 0.17, hypot(x, z) * 0.75 + y * 0.6));
    B.wind = () => 0;
    const n = round(36 * misch(1, fein, 0.4) * misch(0.4, 1, g)),
      F1 = s.v === 2 ? [0.62, 0.085, 0.4, 1] : [1, 1, 1, 1], // (every third a red one: wine red at the rim, green at the heart)
      F0 = s.v === 2 ? [0.8, 0.46, 0.6, 1] : F1;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        a = i * 2.39996 + R.um(0, 0.2),
        l = misch(0.095, 0.168, u) * R.v(0.9, 1.08) * misch(0.35, 1, g),
        el = misch(1.5, 0.5, pow(u, 0.9));
      B.blatt({
        p: [cos(a) * 0.012 * u, 0.004, sin(a) * 0.012 * u],
        d: richt(a, el),
        l,
        b: l * 0.47,
        zelle: 'slt_blatt',
        f: mal(F0, 1.05, 0.8),
        f1: [F1[0] * R.v(0.92, 1.06), F1[1] * R.v(0.92, 1.06), F1[2], 1],
        seg: fein > 0.7 ? 4 : 2,
        bog: misch(-1.0, -0.35, u),
        falte: fein > 0.7 ? 0.3 : 0,
        drall: R.um(0, 0.2),
        gl: 0.8,
      });
    }
  },
  kohl(B, s) {
    const { R, fein, g } = s;
    B.ao = (x, y, z) => misch(0.3, 1, glatt(0.02, 0.26, hypot(x, z) * 0.8 + y * 0.4));
    B.wind = () => 0.002;
    const n = round(15 * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        a = i * 2.39996 + R.um(0, 0.2),
        l = misch(0.17, 0.3, u) * R.v(0.9, 1.08) * misch(0.3, 1, g);
      B.blatt({
        p: [cos(a) * 0.02, 0.03 * g, sin(a) * 0.02],
        d: richt(a, misch(1.05, 0.3, u)),
        l,
        b: l * 0.48,
        zelle: 'koh_blatt',
        f: wie(R, 0.08, 0.8),
        f1: gruen(s, 0.08),
        seg: fein > 0.7 ? 4 : 2,
        bog: misch(-0.7, 0.25, u),
        falte: fein > 0.7 ? 0.24 : 0,
        drall: R.um(0, 0.2),
        gl: 0.9,
      });
    }
    if (g > 0.75) {
      const r = 0.1 * glatt(0.7, 1, g);
      B.kuppel({
        c: [0, 0.045 + r * 0.25, 0],
        n: norm([R.um(0, 0.2), 1, R.um(0, 0.2)]),
        r,
        h: r * 0.86,
        zelle: 'koh_kopf',
        f: wie(R, 0.06),
        seg: fein > 0.7 ? 12 : 7,
        ringe: fein > 0.7 ? 4 : 2,
        tief: 0.5,
        gl: 0.9,
      });
    }
  },
  gruenkohl(B, s) {
    const { R, fein, g } = s,
      h = 0.62 * misch(0.25, 1, g);
    B.ao = aoVon(0.7, 0.8, 0.26);
    B.wind = wehen(0.75, 0.03);
    const P = bogen([0, 0, 0], richt(R() * 6, 1.5), h, 3, 0.05);
    B.band({ P, r: [0.012, 0.011, 0.01, 0.008], zelle: 'stiel', f: ton('#a3b088') });
    const n = round(32 * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const u = i / n,
        t = misch(0.99, 0.18, pow(u, 1.25)) * 3,
        k = min(2, floor(t)),
        p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], t - k)),
        a = i * 2.39996,
        l = misch(0.15, 0.34, pow(u, 0.6)) * R.v(0.88, 1.1) * misch(0.4, 1, g);
      B.blatt({
        p,
        d: richt(a, misch(1.3, 0.25, pow(u, 0.6))),
        l,
        b: l * 0.31,
        zelle: 'grk_blatt',
        f: gruen(s),
        seg: fein > 0.7 ? 3 : 2,
        bog: misch(0.3, 1.5, u),
        falte: 0,
        drall: R.um(0, 0.4),
        gl: 0.7,
      });
    }
  },
  mangold(B, s) {
    const { R, fein, g } = s,
      rippe = [
        ['#c9284a', '#d8485e'],
        ['#e6b02c', '#ecc252'],
        ['#ece8dc', '#ece8dc'],
      ][s.v % 3];
    B.ao = aoVon(0.45, 0.8, 0.3);
    B.wind = wehen(0.5, 0.05);
    const n = round(17 * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R.um(0, 0.2),
        u = sqrt((i + 0.5) / n),
        st = misch(0.18, 0.25, u) * misch(0.35, 1, g),
        l = misch(0.19, 0.3, u) * R.v(0.88, 1.1) * misch(0.35, 1, g),
        P = bogen([cos(a) * 0.03 * u, 0, sin(a) * 0.03 * u], richt(a, misch(1.5, 0.95, u)), st, 2, 0.12);
      B.band({
        P,
        r: [0.0085, 0.0072, 0.0055],
        zelle: 'stiel',
        f: [ton(rippe[0], 1.05), ton(rippe[0], 1.05), ton(rippe[1])],
        gl: 1.4,
      });
      B.blatt({
        p: add3(P[2], P.t, -0.012),
        d: P.t,
        n: [-cos(a) * 0.6, 1, -sin(a) * 0.6],
        l,
        b: l * 0.29,
        zelle: 'man_blatt',
        f: gruen(s),
        seg: fein > 0.7 ? 4 : 2,
        bog: misch(0.4, 1.15, u),
        falte: fein > 0.7 ? 0.22 : 0,
        drall: R.um(0, 0.35),
        gl: 1,
      });
    }
  },
  moehre(B, s) {
    const { R, fein, g } = s;
    B.ao = aoVon(0.32, 1.1, 0.3);
    B.wind = wehen(0.35, 0.1);
    krone(B, s, {
      n: 24,
      grob: 0.6,
      el: [1.2, 1.53],
      stiel: [0.11, 0.15],
      l: [0.17, 0.25],
      b: 0.25,
      zelle: 'moe_blatt',
      sc: '#8aa85c',
      sd: 0.0018,
      neig: 0.32,
      mit: 3.4,
      bogen: 1.2,
      sbog: 0.2,
      fuss: 0.008,
      seg: 3,
      gl: 0.7,
    });
    if (g > 0.6)
      B.kuppel({
        c: [0, -0.004, 0],
        n: [0, 1, 0],
        r: 0.014,
        h: 0.016,
        zelle: 'frucht',
        f: ton('#d9702a'),
        seg: fein > 0.7 ? 8 : 5,
        ringe: 2,
        gl: 0.4,
      });
  },
  zwiebel(B, s) {
    const { R, fein, g } = s,
      n = 9;
    B.ao = (x, y) => misch(0.45, 1, glatt(0, 0.12, y));
    B.wind = wehen(0.45, 0.06);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = i / n,
        l = 0.42 * R.v(0.72, 1.05) * misch(0.25, 1, g),
        knick = s.tr > 0.3 || R() < 0.14 ? 1.5 : 0.25,
        P = bogen(
          [cos(a) * 0.006, 0.03 * g, sin(a) * 0.006],
          richt(a, misch(1.54, 1.1, u)),
          l,
          4,
          knick * R.v(0.6, 1.3)
        ),
        f = s.tr > 0.3 ? ton('#c2ac72') : ton('#6d9468', R.v(0.9, 1.1));
      B.band({
        P,
        r: [0.0042, 0.0055, 0.005, 0.0036, 0.0012],
        zelle: 'stiel',
        f: [ton('#c3d0a8'), f, f, f, mal(f, 1.1)],
        gl: 1.3,
      });
    }
    kugel(
      B,
      [0, 0.012 * g + 0.004, 0],
      [0, 1, 0],
      0.03 * misch(0.3, 1, g),
      'frucht',
      ton(s.tr > 0.15 ? '#b98448' : '#cfc49a'),
      {
        flach: 0.8,
        seg: fein > 0.7 ? 9 : 6,
        gl: 0.7,
      }
    );
  },
  lauch(B, s) {
    const { R, fein, g } = s,
      m = misch(0.35, 1, g);
    B.ao = (x, y) => misch(0.4, 1, glatt(0, 0.2, y));
    B.wind = wehen(0.6, 0.04);
    B.band({
      P: [
        [0, 0, 0],
        [0, 0.09 * m, 0],
        [0, 0.19 * m, 0],
      ],
      r: [0.0165 * m, 0.016 * m, 0.018 * m],
      zelle: 'stiel',
      f: [ton('#e6e8d4'), ton('#cfdab4'), ton('#8aa87a')],
      gl: 1.2,
    });
    const a0 = R() * PI,
      n = fein > 0.7 ? 9 : 6;
    for (let i = 0; i < n; i++) {
      // a fan: left and right by turns
      const sd = i % 2 ? 1 : -1,
        u = i / n,
        a = a0 + (sd > 0 ? 0 : PI) + R.um(0, 0.14),
        l = misch(0.5, 0.4, u) * R.v(0.9, 1.08) * m;
      B.blatt({
        p: [0, misch(0.09, 0.19, u) * m, 0],
        d: richt(a, misch(0.72, 1.4, u)),
        l,
        b: 0.027 * m,
        zelle: 'riemen',
        f: ton('#5d8a68', 0.8),
        f1: ton('#6d9a74', R.v(0.92, 1.08)),
        seg: fein > 0.7 ? 4 : 2,
        bog: misch(1.5, 0.5, u),
        falte: fein > 0.7 ? 0.5 : 0,
        drall: R.um(0, 0.2),
      });
    }
  },
  kartoffel(B, s) {
    B.ao = aoVon(0.5, 0.7, 0.22);
    B.wind = wehen(0.55, 0.05);
    triebe(B, s, {
      n: 9,
      grob: 0.5,
      h: 0.5,
      fuss: 0.08,
      neig: 0.75,
      dick: 0.0042,
      sc: '#7f9a5c',
      blatt: { n: 7, l: 0.17, b: 0.073, zelle: 'kar_blatt', el: 0.45, bog: 0.7, klein: 0.8, bis: 0.97, von: 0.14 },
      kopf: (P, a, i, w) => {
        if (w !== 'bl' && w !== 'vb') return;
        for (let j = 0; j < 4; j++) {
          const q = a + j * 1.6,
            S = bogen(P[3], norm(add3([0, 0.9, 0], [cos(q), 0, sin(q)], 0.7)), 0.05, 1, 0);
          B.band({ P: S, r: 0.0011, zelle: 'stiel', f: ton('#7f9a5c') });
          B.teller({
            c: S[1],
            n: S.t,
            r: 0.0145,
            zelle: 'erd_bluete',
            f: s.v ? [1, 0.98, 1, 1] : [0.82, 0.68, 1, 1],
            hoch: 0.12,
            seg: 6,
            w0: j,
            gl: 0.4,
          });
          if (!j) B.offen(S[1], S.t, 0.01);
        }
      },
    });
  },
  bohne(B, s, o = {}) {
    const { R, fein, g } = s,
      h = o.h || 2.1,
      kl = o.klein || 1, // (the pea: lower, with smaller, bluish leaves)
      F = o.ton || [1, 1, 1];
    B.ao = (x, y, z) => misch(0.36, 1, glatt(0, 0.1, hypot(x, z) + max(0, 0.05 - y)));
    B.wind = (x, y, z) => 0.02 * hypot(x, z) * 4;
    B.band({
      P: [
        [0, 0, 0],
        [0.006, h * 0.5, 0.004],
        [0, h, 0],
      ],
      r: [0.013, 0.012, 0.009],
      zelle: 'holz',
      f: ton('#b09a78'),
    });
    const hh = h * misch(0.1, 0.97, g),
      m = 26,
      V = [];
    for (let i = 0; i <= m; i++) {
      const t = i / m,
        a = t * 26;
      V.push([cos(a) * 0.017, t * hh, sin(a) * 0.017]);
    }
    B.band({ P: V, r: 0.0024, zelle: 'stiel', f: ton('#8aa35c') });
    const n = round(104 * misch(0.2, 1, g) * misch(1, fein, 0.75));
    for (let i = 0; i < n; i++) {
      const t = (i + R()) / n,
        a = i * 2.39996,
        st = R.v(0.05, 0.13),
        P = bogen([cos(a) * 0.016, t * hh, sin(a) * 0.016], richt(a, R.v(0.1, 0.7)), st, 1, 0),
        l = kl * R.v(0.13, 0.19) * misch(1, 0.65, t) * (fein > 0.7 ? 1 : 1.2);
      B.band({ P, r: 0.0014, zelle: 'stiel', f: ton('#8aa35c') });
      B.blatt({
        p: P[1],
        d: richt(a + R.um(0, 0.5), R.v(-0.6, 0.15)),
        n: [cos(a) * 0.6, 1, sin(a) * 0.6],
        l,
        b: l * 0.545,
        zelle: 'boh_blatt',
        f: gruen(s).map((x, j) => x * (F[j] ?? 1)),
        seg: 2,
        bog: 0.7,
        drall: R.um(0, 0.3),
        gl: 0.7,
      });
    }
    const p = s.ohne ? 0 : round(22 * max(s.sa, s.bl * 0.4) * misch(1, fein, 0.4));
    for (let i = 0; i < p; i++) {
      const a = i * 2.39996 + 1,
        t = misch(0.16, 0.92, R()),
        q = [cos(a) * R.v(0.05, 0.13), t * hh, sin(a) * R.v(0.05, 0.13)],
        P = bogen(q, [cos(a) * 0.2, -1, sin(a) * 0.2], R.v(0.11, 0.17) * (0.4 + 0.6 * kl), 3, R.um(0, 0.4));
      B.band({ P, r: [0.002, 0.0052, 0.005, 0.0012], zelle: 'stiel', f: ton('#7fa84a'), gl: 0.9 });
    }
    if (fein > 0.7)
      for (let i = 0; i < round((o.bluete ? 60 : 14) * s.bl); i++) {
        const a = i * 2.39996,
          t = R(),
          w = o.bluete ? 0.21 : 0.12, // (v27-arten: the scarlet ones stand out of the leaves on their stalks)
          c = [cos(a) * w, t * hh, sin(a) * w];
        B.teller({
          c,
          n: [cos(a), 0.2, sin(a)],
          r: o.bluete ? 0.026 : 0.011,
          zelle: 'erd_bluete',
          f: o.bluete || (s.v === 1 ? [0.95, 0.2, 0.12, 1] : [1, 1, 1, 1]),
          hoch: 0.3,
          seg: 5,
          gl: 0.4,
        });
        B.offen(c, [cos(a), 0.2, sin(a)], 0.008);
      }
  },
  tomate(B, s) {
    const { R, fein, g } = s,
      h = 1.42 * misch(0.16, 1, g);
    B.ao = (x, y, z) => misch(0.34, 1, glatt(0, 0.16, hypot(x, z) + max(0, 0.05 - y)));
    B.wind = (x, y, z) => 0.05 * hypot(x, z);
    B.band({
      P: [
        [0.02, 0, 0],
        [0.02, 0.8, 0],
        [0.02, 1.62, 0],
      ],
      r: 0.0075,
      zelle: 'holz',
      f: ton('#b89a6c'),
    });
    const P = [[0, 0, 0]];
    for (let i = 1; i <= 8; i++) P.push([R.um(0, 0.02), (i / 8) * h, R.um(0, 0.02)]);
    B.band({
      P,
      r: [0.0075, 0.0072, 0.007, 0.0066, 0.006, 0.0055, 0.005, 0.0042, 0.003],
      zelle: 'stiel',
      f: ton('#7f9c55'),
      gl: 0.8,
    });
    const an = t => {
        const q = t * 8,
          k = min(7, floor(q));
        return [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], q - k));
      },
      n = round(34 * misch(0.35, 1, g) * misch(1, fein, 0.5));
    for (let i = 0; i < n; i++) {
      const t = misch(0.1, 0.99, i / n),
        a = i * 2.39996 + R.um(0, 0.3),
        l = misch(0.38, 0.2, pow(t, 2)) * R.v(0.86, 1.1) * misch(0.5, 1, g);
      B.blatt({
        p: an(t),
        d: richt(a, misch(0.3, 0.95, t)),
        l,
        b: l * 0.48,
        zelle: 'tom_blatt',
        f: t < 0.2 && R() < s.gelb * 2 ? [1.7, 1.15, 0.45, 1] : gruen(s),
        seg: fein > 0.7 ? 3 : 2,
        bog: misch(1.35, 0.6, t),
        drall: R.um(0, 0.4),
        gl: 0.7,
      });
    }
    // trusses: the lowest ripe first
    const tr = fein > 0.7 ? 5 : 4;
    for (let i = 0; i < tr; i++) {
      const t = 0.24 + i * 0.145,
        a = i * 2.2 + 1.2,
        reif = clamp(s.sa * 1.9 - i * 0.32, 0, 1);
      if (s.sa + s.bl < 0.08 || t > g) continue;
      const S = bogen(an(t), richt(a, 0.15), 0.11, 3, 1.35);
      B.band({ P: S, r: [0.0026, 0.0022, 0.0018, 0.0014], zelle: 'stiel', f: ton('#7f9c55') });
      const m = s.sa > 0.12 ? (fein > 0.7 ? 5 : 3) : 5;
      for (let j = 0; j < m; j++) {
        const q = S[1 + (j % 3)],
          w = a + (j % 2 ? 1.4 : -1.4) + R.um(0, 0.3),
          c = add3(q, [cos(w) * 0.026, -0.022 - 0.006 * j, sin(w) * 0.026]);
        if (s.sa > 0.12) {
          const r = R.v(0.021, 0.029) * misch(0.55, 1, clamp(s.sa * 2 - i * 0.2, 0, 1)),
            k = clamp(reif + R.um(0, 0.3) - j * 0.05, 0, 1),
            f = k > 0.62 ? ton('#c4281a') : k > 0.36 ? ton('#d9792a') : ton('#8fae52');
          kugel(B, c, [R.um(0, 0.4), 1, R.um(0, 0.4)], r, 'frucht', f, { seg: fein > 0.7 ? 7 : 5, ringe: 2, gl: 1.6 });
          if (fein > 0.7)
            B.teller({
              c: add3(c, [0, r * 0.9, 0]),
              n: [0, 1, 0],
              r: r * 0.72,
              hoch: 0.12,
              zelle: 'ros_kelch',
              f: [0.95, 1, 0.9, 1],
              seg: 5,
              w0: j,
            });
        } else if (R() < s.bl * 1.3) {
          B.teller({
            c,
            n: [cos(w), -0.4, sin(w)],
            r: 0.011,
            hoch: -0.2,
            zelle: 'elf_bluete',
            f: [1, 0.95, 0.4, 1],
            seg: 5,
            w0: j,
          });
          if (!j) B.offen(c, [cos(w), -0.4, sin(w)], 0.008);
        }
      }
    }
  },
  kuerbis(B, s) {
    const { R, fein, g } = s;
    B.ao = aoVon(0.45, 0.5, 0.24);
    B.wind = wehen(0.6, 0.05);
    krone(B, s, {
      n: 19,
      grob: 0.5,
      el: [0.98, 1.5],
      stiel: [0.3, 0.46],
      l: [0.2, 0.3],
      b: 0.5,
      zelle: 'kue_blatt',
      sc: '#8aa35e',
      sd: 0.0062,
      neig: 0.34,
      ein: 0.12,
      bogen: 0.5,
      falte: 0.2,
      seg: 3,
      fuss: 0.05,
      sbog: 0.5,
      gl: 0.6,
    });
    const n = s.sa > 0.1 ? 2 : 0;
    for (let i = 0; i < n; i++) {
      const a = i * 2.6 + 0.6,
        r = R.v(0.1, 0.14) * misch(0.4, 1, s.sa),
        c = [cos(a) * 0.26, r * 0.62, sin(a) * 0.26];
      kugel(B, c, [0.12, 1, 0.1], r, 'kue_frucht', s.v === 1 ? [0.5, 0.95, 0.6, 1] : wie(R, 0.08), {
        flach: 0.72,
        seg: fein > 0.7 ? 14 : 8,
        ringe: 3,
        gl: 0.9,
      });
    }
    const m = round(4 * s.bl);
    for (let i = 0; i < m; i++) {
      const a = i * 2.39996 + 2,
        P = bogen([cos(a) * 0.08, 0, sin(a) * 0.08], richt(a, 1.2), 0.2, 2, 0.2);
      B.band({ P, r: 0.0036, zelle: 'stiel', f: ton('#8aa35e') });
      schale(B, {
        c: P[2],
        n: P.t,
        m: 5,
        l: 0.075,
        b: 0.026,
        zelle: 'tag_blatt',
        f: ton('#e69a1c'),
        R,
        offen: 0.45,
        bog: 0.6,
        seg: 2,
      });
      B.offen(add3(P[2], P.t, 0.02), P.t, 0.025);
    }
  },
  // ---- kinds of the garden planner that used to stand there as another plant (gplan/gplan_3d.js KARTE) ----
  erbse: (B, s) => F.bohne(B, s, { h: 1.25, klein: 0.6, ton: [0.95, 0.98, 1.35] }),
  feuerbohne: (B, s) => F.bohne(B, s, { bluete: [0.95, 0.16, 0.08, 1] }), // v27-arten: scarlet from top to bottom
  buschbohne(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.4, 0.8, 0.24);
    B.wind = wehen(0.5, 0.05);
    krone(B, s, {
      n: 52,
      grob: 0.5,
      el: [0.92, 1.53],
      stiel: [0.16, 0.37],
      l: [0.085, 0.125],
      b: 0.545,
      zelle: 'boh_blatt',
      sc: '#8aa35c',
      sd: 0.0018,
      neig: 0.5,
      ein: 0.1,
      bogen: 0.6,
      seg: 2,
      fuss: 0.05,
      gl: 0.7,
    });
    const n = s.ohne ? 0 : round(17 * max(s.sa, s.bl * 0.3) * misch(1, fein, 0.5));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + 1,
        r = R.v(0.1, 0.2),
        P = bogen(
          [cos(a) * r, R.v(0.16, 0.24), sin(a) * r],
          [cos(a) * 0.35, -1, sin(a) * 0.35],
          R.v(0.1, 0.14),
          3,
          R.um(0, 0.5)
        );
      B.band({ P, r: [0.002, 0.005, 0.0048, 0.0012], zelle: 'stiel', f: ton('#7fa84a'), gl: 0.9 });
    }
    for (let i = 0; i < round(12 * s.bl * misch(1, fein, 0.4)); i++) {
      const a = i * 2.39996,
        c = [cos(a) * 0.15, R.v(0.26, 0.36), sin(a) * 0.15];
      B.teller({
        c,
        n: [cos(a), 0.4, sin(a)],
        r: 0.01,
        zelle: 'erd_bluete',
        f: [1, 1, 1, 1],
        hoch: 0.3,
        seg: 5,
        gl: 0.4,
      });
      B.offen(c, norm([cos(a), 0.4, sin(a)]), 0.007);
    }
  },
  zucchini(B, s) {
    // a bush of big leaves on hollow stalks; its fruits lie round the middle, the wilted flower still on their tips
    const { R, fein } = s;
    B.ao = aoVon(0.5, 0.5, 0.24);
    B.wind = wehen(0.6, 0.05);
    krone(B, s, {
      n: 17,
      grob: 0.5,
      el: [1.04, 1.52],
      stiel: [0.3, 0.44],
      l: [0.2, 0.3],
      b: 0.48,
      zelle: 'kue_blatt',
      sc: '#93ab68',
      sd: 0.0068,
      neig: 0.32,
      ein: 0.12,
      bogen: 0.5,
      falte: 0.24,
      seg: 3,
      fuss: 0.05,
      sbog: 0.45,
      gl: 0.6,
    });
    const n = s.ohne ? 0 : round(7 * s.sa);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + 0.9,
        P = bogen(
          [cos(a) * 0.13, 0.055, sin(a) * 0.13],
          richt(a, R.v(-0.08, 0.14)),
          R.v(0.2, 0.29) * misch(0.4, 1, s.sa),
          3,
          R.um(0, 0.12)
        );
      B.band({
        P,
        r: [0.0135, 0.021, 0.024, 0.017],
        zelle: 'stiel',
        f: s.v === 2 ? ton('#d8b43e') : ton('#4f7f36', R.v(0.9, 1.2)),
        gl: 1.3,
      });
      B.band({ P: [P[3], add3(P[3], P.t, 0.032)], r: [0.011, 0.004], zelle: 'stiel', f: ton('#d0a050') });
    }
    for (let i = 0; i < round(5 * s.bl); i++) {
      const a = i * 2.39996 + 2,
        P = bogen([cos(a) * 0.08, 0, sin(a) * 0.08], richt(a, 1.25), R.v(0.18, 0.26), 2, 0.2);
      B.band({ P, r: 0.0036, zelle: 'stiel', f: ton('#8aa35e') });
      schale(B, {
        c: P[2],
        n: P.t,
        m: 5,
        l: 0.075,
        b: 0.026,
        zelle: 'tag_blatt',
        f: ton('#ea9e1e'),
        R,
        offen: 0.45,
        bog: 0.6,
        seg: 2,
      });
      B.offen(add3(P[2], P.t, 0.02), P.t, 0.025);
    }
  },
  baerlauch(B, s) {
    // soft broad leaves, two to a bulb, many bulbs to a patch; white stars in a loose ball on a three-edged stalk
    const { R, fein } = s,
      nah = fein > 0.7;
    B.ao = aoVon(0.24, 1, 0.3);
    B.wind = wehen(0.35, 0.06);
    schopf(B, s, {
      n: 34,
      l: 0.23,
      b: 0.025,
      el: [0.8, 1.42],
      fuss: 0.11,
      bogen: 1,
      zelle: 'riemen',
      gruen: '#5a9a3e',
      falte: 0.3,
      seg: 3,
      drall: 0.4,
      gl: 1.1,
    });
    const n = round(10 * anteil(s) * misch(1, fein, 0.5));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + 0.7,
        u = sqrt((i + 0.4) / n),
        w = wahl(s),
        P = bogen([cos(a) * 0.1 * u, 0, sin(a) * 0.1 * u], richt(a, 1.52 - 0.25 * u), 0.27 * R.v(0.84, 1.1), 2, 0.1);
      B.band({ P, r: 0.0016, zelle: 'stiel', f: ton('#8aae62') });
      if (w === 'kn') {
        B.band({ P: [P[2], add3(P[2], P.t, 0.026)], r: [0.0065, 0.003], zelle: 'stiel', f: ton('#cbd8a4') });
        continue;
      }
      for (let j = 0, m = nah ? 11 : 5; j < m; j++) {
        const e = j * 2.39996,
          d = norm(add3(P.t, [cos(e), 0.1, sin(e)], 1.25 * sqrt((j + 0.4) / m))),
          c = add3(P[2], d, 0.021);
        if (nah) B.band({ P: [P[2], c], r: 0.0006, zelle: 'stiel', f: ton('#9ab878') });
        if (w === 'sa') B.band({ P: [c, add3(c, d, 0.006)], r: 0.0032, zelle: 'stiel', f: ton('#7f9a58') });
        else
          B.teller({
            c,
            n: norm(add3(d, [0, 1, 0], 0.4)),
            r: nah ? 0.0095 : 0.014,
            zelle: 'zla_stern_w',
            f: w === 'vb' ? [0.9, 0.84, 0.68, 1] : [1.04, 1.04, 1.04, 1],
            hoch: 0.1,
            seg: 6,
            w0: e,
            gl: 0.4,
          });
      }
      if (w === 'bl') B.offen(add3(P[2], P.t, 0.02), P.t, 0.012);
    }
  },
  beinwell(B, s) {
    // comfrey: big rough leaves, curled sprays of hanging bells
    const { R, fein } = s;
    B.ao = aoVon(0.8, 0.5, 0.24);
    B.wind = wehen(0.8, 0.05);
    krone(B, s, {
      n: 30,
      grob: 0.5,
      el: [0.75, 1.42],
      stiel: [0.06, 0.12],
      l: [0.25, 0.37],
      b: 0.2,
      zelle: 'ech_blatt',
      sc: '#8fa468',
      sd: 0.0036,
      neig: 0.5,
      ein: 0.1,
      bogen: 1,
      falte: 0.25,
      seg: 3,
      fuss: 0.08,
      gl: 0.5,
    });
    triebe(B, s, {
      n: 13,
      h: 0.76,
      fuss: 0.1,
      neig: 0.42,
      dick: 0.0042,
      sc: '#7f9658',
      grob: 0.5,
      blatt: { n: 6, l: 0.17, b: 0.032, zelle: 'ech_blatt', el: 0.35, bog: 0.8, klein: 0.45, bis: 0.95 },
      kopf: (P, a, i, w) => {
        const auf = w === 'bl' || w === 'vb';
        for (const q of [-1, 1]) {
          const S = bogen(P[3], norm(add3(P.t, [cos(a + q * 1.4), 0.2, sin(a + q * 1.4)], 0.8)), 0.065, 3, 1.5);
          B.band({ P: S, r: 0.0013, zelle: 'stiel', f: ton('#7f9658') });
          for (let j = 0, m = fein > 0.7 ? 6 : 3; j < m; j++) {
            const k = min(3, 1 + floor((j / m) * 3)),
              d = norm([cos(a + j * 2.4) * 0.45, auf ? -1 : -0.3, sin(a + j * 2.4) * 0.45]),
              p = add3(S[k], [cos(j * 2.4), 0, sin(j * 2.4)], 0.004),
              l = auf ? R.v(0.021, 0.026) : 0.011;
            B.band({
              P: [p, add3(p, d, l)],
              r: l * 0.32,
              zelle: 'glocke',
              f: ton(
                w === 'sa' ? '#77704e' : w === 'kn' ? '#93829e' : s.v === 1 ? '#c7a6cc' : '#8f62b2',
                R.v(0.9, 1.1)
              ),
              v: [1, 0],
            });
          }
          if (auf) B.offen(add3(S[2], [0, -1, 0], 0.014), [0, -1, 0], 0.006);
        }
      },
    });
  },
  kapuzinerkresse(B, s) {
    // round leaves on their stalks like small shields, trailing; funnels with a spur, orange, yellow, red
    const { R, fein, g } = s,
      nah = fein > 0.7,
      n = round(58 * misch(1, fein, 0.55) * misch(0.3, 1, g));
    B.ao = aoVon(0.24, 0.9, 0.28);
    B.wind = wehen(0.3, 0.06);
    const ort = (i, m, hoch) => {
      const a = i * 2.39996,
        u = sqrt((i + 0.4) / m),
        P = bogen(
          [cos(a) * 0.24 * u * g, 0, sin(a) * 0.24 * u * g],
          richt(a, misch(1.5, 0.95, u)),
          hoch * misch(1, 0.62, u) * R.v(0.7, 1.1) * misch(0.4, 1, g),
          2,
          R.um(0.2, 0.3)
        );
      return [P, a];
    };
    for (let i = 0; i < n; i++) {
      const [P, a] = ort(i, n, 0.21);
      B.band({ P, r: 0.0012, zelle: 'stiel', f: ton('#a3b878') });
      B.teller({
        c: P[2],
        n: norm([cos(a) * 0.4 + R.um(0, 0.25), 1, sin(a) * 0.4 + R.um(0, 0.25)]),
        r: R.v(0.024, 0.04) * (nah ? 1 : 1.2),
        zelle: 'kap_blatt',
        f: gruen(s),
        hoch: -0.12,
        seg: nah ? 9 : 6,
        w0: R() * 6,
        gl: 0.9,
      });
    }
    const m = round(17 * anteil(s) * misch(1, fein, 0.6));
    for (let i = 0; i < m; i++) {
      const w = wahl(s);
      if (w === 'sa') continue;
      const [P, a] = ort((i * 7 + 3) % 58, 58, 0.27),
        N = norm([cos(a) * 0.9, 0.55, sin(a) * 0.9]),
        c = ton(['#ea7a1c', '#f2ae22', '#d6421e'][(i + s.v) % 3], R.v(0.92, 1.08));
      B.band({ P, r: 0.0012, zelle: 'stiel', f: ton('#a3b878') });
      if (w === 'kn') {
        B.band({ P: [P[2], add3(P[2], N, 0.018)], r: [0.006, 0.003], zelle: 'stiel', f: ton('#c9a24a') });
        continue;
      }
      schale(B, {
        c: P[2],
        n: N,
        m: 5,
        l: 0.031,
        b: 0.0125,
        zelle: 'tag_blatt',
        f: w === 'vb' ? mal(c, 0.75) : c,
        R,
        offen: 0.5,
        bog: 0.7,
        seg: nah ? 2 : 1,
        w0: i,
      });
      if (nah)
        B.band({
          P: [P[2], add3(P[2], norm(add3(N, [0, 0.5, 0], 1)), -0.026)],
          r: [0.0034, 0.0008],
          zelle: 'stiel',
          f: c,
        });
      if (w === 'bl') B.offen(add3(P[2], N, 0.008), N, 0.018);
    }
  },
  waldmeister(B, s) {
    // whorls of narrow leaves in storeys on thin upright stems, a froth of tiny white crosses above
    const { R, fein, g } = s,
      nah = fein > 0.7,
      n = round(36 * misch(1, fein, 0.5));
    B.ao = aoVon(0.2, 0.7, 0.3);
    B.wind = wehen(0.25, 0.07);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = sqrt((i + 0.4) / n),
        P = bogen(
          [cos(a) * 0.17 * u, 0, sin(a) * 0.17 * u],
          richt(a, 1.5 - 0.3 * u),
          0.19 * R.v(0.7, 1.08) * misch(0.25, 1, g),
          3,
          R.um(0, 0.2)
        ),
        m = nah ? 4 : 2;
      B.band({ P, r: 0.0009, zelle: 'stiel', f: ton('#8aa35c') });
      for (let j = 0; j < m; j++) {
        const k = nah ? [1, 1.7, 2.4, 3][j] : [1.8, 3][j],
          q = min(2, floor(k)),
          c = [0, 1, 2].map(x => misch(P[q][x], P[q + 1][x], k - q));
        B.teller({
          c,
          n: norm(add3(P.t, [R.um(0, 0.25), 0.4, R.um(0, 0.25)])),
          r: R.v(0.021, 0.027) * (nah ? 1 : 1.25),
          zelle: 'wal_quirl',
          f: gruen(s, 0.12),
          hoch: 0.12,
          seg: 6,
          w0: R() * 6,
          gl: 0.8,
        });
      }
      if (R() > anteil(s)) continue;
      const w = wahl(s);
      for (let j = 0; j < (nah ? 4 : 2); j++) {
        const e = j * 2.39996,
          c = add3(P[3], norm([cos(e) * 0.8, 1, sin(e) * 0.8]), R.v(0.012, 0.018));
        B.teller({
          c,
          n: norm([cos(e) * 0.4, 1, sin(e) * 0.4]),
          r: nah ? 0.0052 : 0.0095,
          zelle: 'zla_stern_w',
          f: w === 'sa' || w === 'vb' ? [0.7, 0.72, 0.5, 1] : [1.05, 1.05, 1.02, 1],
          hoch: 0.15,
          seg: 5,
          w0: e,
          gl: 0.3,
        });
      }
      if (w === 'bl') B.offen(add3(P[3], [0, 1, 0], 0.016), [0, 1, 0], 0.01);
    }
  },
  rhabarber(B, s) {
    const { R, fein, g } = s,
      n = round(15 * misch(1, fein, 0.4));
    B.ao = aoVon(0.6, 0.5, 0.24);
    B.wind = wehen(0.8, 0.04);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R.um(0, 0.2),
        u = sqrt((i + 0.5) / n),
        st = misch(0.38, 0.47, u) * R.v(0.85, 1.1) * misch(0.25, 1, g),
        l = misch(0.24, 0.38, u) * R.v(0.88, 1.08) * misch(0.25, 1, g),
        P = bogen([cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u], richt(a, misch(1.5, 1.04, u)), st, 3, 0.25),
        aus = [cos(a), 0, sin(a)],
        N = norm(add3([0, 1, 0], aus, 0.7 * u));
      B.band({
        P,
        r: [0.0125, 0.0115, 0.01, 0.008],
        zelle: 'stiel',
        f: [ton('#b0344a'), ton('#a8455a'), ton('#9a7a5a'), ton('#8a9a5c')],
        gl: 1.2,
      });
      B.blatt({
        p: add3(P[3], aus, -l * 0.05),
        d: norm(add3(add3(aus, N, -(aus[0] * N[0] + aus[2] * N[2])), P.t, 0.3)),
        n: N,
        l,
        b: l * 0.45,
        zelle: 'rha_blatt',
        f: gruen(s),
        seg: fein > 0.7 ? 4 : 2,
        falte: fein > 0.7 ? 0.2 : 0,
        bog: misch(0.6, 1.2, u),
        drall: R.um(0, 0.3),
        gl: 0.8,
      });
    }
  },
  erdbeere(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.18, 1.4, 0.26);
    B.wind = wehen(0.25, 0.05);
    krone(B, s, {
      n: 40,
      grob: 0.5,
      el: [0.62, 1.52],
      stiel: [0.08, 0.15],
      l: [0.065, 0.095],
      b: 0.55,
      zelle: 'erd_blatt',
      sc: '#97a067',
      sd: 0.0014,
      neig: 0.55,
      ein: 0.05,
      bogen: 0.5,
      fuss: 0.03,
      gl: 0.8,
    });
    const nb = round(9 * s.bl * misch(1, fein, 0.4)),
      nf = round(11 * s.sa * misch(1, fein, 0.4));
    for (let i = 0; i < nb; i++) {
      const a = i * 2.39996 + 0.6,
        P = bogen([cos(a) * 0.03, 0.02, sin(a) * 0.03], richt(a, 1.05), R.v(0.11, 0.15), 2, 0.4),
        N = norm([cos(a) * 0.5, 1, sin(a) * 0.5]);
      B.band({ P, r: 0.001, zelle: 'stiel', f: ton('#8aa35c') });
      B.teller({ c: P[2], n: N, r: 0.0145, zelle: 'erd_bluete', f: wie(R, 0.02), hoch: 0.15, seg: 7, w0: i, gl: 0.4 });
      B.offen(P[2], N, 0.011);
    }
    for (let i = 0; i < nf; i++) {
      const a = i * 2.39996 + 0.2,
        // (they hang out at the rim, over the straw: that is where one picks them)
        P = bogen([cos(a) * 0.03, 0.02, sin(a) * 0.03], richt(a, 0.92), R.v(0.2, 0.255), 3, 1.6),
        reif = R() < 0.72;
      B.band({ P, r: 0.001, zelle: 'stiel', f: ton('#8aa35c') });
      B.band({
        P: [P[3], add3(P[3], [cos(a) * 0.35, -1, sin(a) * 0.35], 0.031 * R.v(0.8, 1.12))],
        r: 0.0145,
        zelle: 'erd_frucht',
        f: reif ? wie(R, 0.08) : [1.05, 7.5, 3.6, 1],
        v: [1, 0],
        gl: 1,
      });
    }
  },
  // ---- herbs ----
  schnittlauch(B, s) {
    const { R, fein, g } = s,
      n = round(64 * misch(1, fein, 0.55));
    B.ao = (x, y) => misch(0.26, 1, glatt(0, 0.16, y));
    B.wind = wehen(0.3, 0.1);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = sqrt(i / n),
        l = 0.25 * R.v(0.68, 1.1) * misch(0.3, 1, g),
        P = bogen(
          [cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u],
          richt(a, misch(1.56, 1.1, u) + R.um(0, 0.08)),
          l,
          2,
          R.v(0.05, 0.6)
        ),
        f = ton('#5a8a3c', R.v(0.82, 1.14));
      B.band({ P, r: [0.0014, 0.0015, 0.0004], zelle: 'stiel', f: [mal(f, 0.7), f, mal(f, 1.1)], gl: 1.2 });
    }
    const m = round(16 * anteil(s) * misch(1, fein, 0.4));
    for (let i = 0; i < m; i++) {
      const a = i * 2.39996 + 1,
        u = sqrt((i + 0.4) / m),
        P = bogen([cos(a) * 0.04 * u, 0, sin(a) * 0.04 * u], richt(a, 1.54 - 0.4 * u), 0.28 * R.v(0.85, 1.1), 2, 0.1),
        w = wahl(s),
        r = w === 'kn' ? 0.007 : R.v(0.0115, 0.0145),
        f = w === 'bl' ? [1.02, 1.55, 1.55, 1] : w === 'sa' || w === 'vb' ? [1.05, 1.9, 1.05, 1] : [0.85, 1.7, 0.95, 1];
      B.band({ P, r: 0.0012, zelle: 'stiel', f: ton('#6d9450') });
      B.teller({
        c: add3(P[2], P.t, r * 1.5),
        n: P.t,
        r,
        zelle: 'kle_kopf',
        f,
        f1: mal(f, 0.85, 0.85),
        seg: 7,
        ringe:
          fein > 0.7
            ? [
                [0.75, -0.3],
                [1, -0.95],
                [0.7, -1.6],
              ]
            : [[1, -0.9]],
        w0: i,
        gl: 0.5,
      });
      if (w === 'bl') B.offen(add3(P[2], P.t, r * 1.6), P.t, r * 0.8);
    }
  },
  rosmarin(B, s) {
    const { R, fein, g } = s;
    B.ao = (x, y, z) => misch(0.24, 1, glatt(0.02, 0.4, y * 0.9 + hypot(x, z) * 0.9));
    B.wind = wehen(0.7, 0.03);
    const n = round(19 * misch(1, fein, 0.4)),
      h = 0.62 * misch(0.6, 1, g);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = sqrt((i + 0.5) / n),
        P = bogen([cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u], richt(a, 1.5 - 0.62 * u), h * R.v(0.7, 1.02), 3, -0.28);
      B.band({ P, r: [0.0055, 0.004, 0.003, 0.002], zelle: 'holz', f: ton('#8a7458') });
      const m = fein > 0.7 ? 7 : 5;
      for (let j = 0; j < m; j++) {
        const t = misch(0.16, 0.98, j / (m - 1)) * 3,
          k = min(2, floor(t)),
          p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], t - k)),
          w = a + j * 2.4,
          d = norm(add3(P.t, [cos(w), 0.1, sin(w)], j === m - 1 ? 0.05 : 0.7));
        B.band({
          P: [p, add3(p, d, R.v(0.1, 0.15))],
          r: 0.0185,
          zelle: 'rsm_zweig',
          f: mal(wie(R, 0.14), 1.22),
          links: j % 2 === 0,
          gl: 0.9,
        });
        if (s.bl > 0.1 && R() < s.bl && fein > 0.7)
          for (let q = 0; q < 2; q++) {
            const c = add3(add3(p, d, 0.05 + q * 0.04), [cos(w + q), 0.2, sin(w + q)], 0.012);
            B.teller({
              c,
              n: [cos(w + q), 0.4, sin(w + q)],
              r: 0.0062,
              zelle: 'ver_bluete',
              f: [0.92, 0.78, 1, 1],
              seg: 5,
            });
            if (!q && !j) B.offen(c, [cos(w), 0.4, sin(w)], 0.006);
          }
      }
    }
  },
  kuechensalbei(B, s) {
    const { R, fein, g } = s,
      f = () => [1.42 * R.v(0.92, 1.08), 1.36 * R.v(0.92, 1.08), 1.6, 1];
    B.ao = aoVon(0.42, 0.9, 0.24);
    B.wind = wehen(0.5, 0.03);
    triebe(B, s, {
      n: 20,
      grob: 0.5,
      h: 0.4,
      fuss: 0.1,
      neig: 0.78,
      dick: 0.003,
      sc: '#8f8a70',
      blatt: {
        n: 8,
        l: 0.078,
        b: 0.0145,
        zelle: 'sal_blatt',
        f,
        paar: true,
        el: 0.5,
        bog: 0.4,
        klein: 0.7,
        bis: 0.98,
        von: 0.18,
        seg: 1,
      },
      kopf: (P, a, i, w) => {
        const S = bogen(P[3], P.t, 0.13, 2, 0);
        B.band({
          P: S,
          r: 0.016,
          zelle: w === 'bl' ? 'nep_bluete2' : w === 'kn' ? 'nep_knospe' : 'nep_samen',
          f: [1.02, 0.82, 1.05, 1],
        });
        if (w === 'bl') B.offen(S[1], [cos(a), 0.4, sin(a)], 0.01);
      },
    });
    void g;
    void fein;
  },
  minze(B, s) {
    B.ao = aoVon(0.42, 0.9);
    B.wind = wehen(0.45, 0.07);
    minze(B, s, 0.4, '#7f9050', 18);
  },
  petersilie(B, s) {
    B.ao = aoVon(0.24, 1.2, 0.26);
    B.wind = wehen(0.3, 0.06);
    krone(B, s, {
      n: 40,
      grob: 0.5,
      el: [1.0, 1.54],
      stiel: [0.1, 0.17],
      l: [0.06, 0.088],
      b: 0.46,
      zelle: 'pet_blatt',
      sc: '#8aa860',
      sd: 0.0012,
      neig: 0.36,
      mit: 2,
      bogen: 0.5,
      drall: 0.8,
      fuss: 0.025,
      gl: 0.8,
    });
  },
  dill(B, s) {
    B.ao = aoVon(0.6, 0.6, 0.34);
    B.wind = wehen(0.8, 0.1);
    triebe(B, s, {
      n: 4,
      grob: 0.7,
      h: 0.72,
      fuss: 0.03,
      neig: 0.2,
      dick: 0.0026,
      sc: '#7f9c62',
      blatt: {
        n: 10,
        l: 0.17,
        b: 0.058,
        zelle: 'dil_blatt',
        f: () => wie(s.R, 0.12),
        el: 0.8,
        bog: 0.9,
        klein: 0.7,
        bis: 0.9,
      },
      kopf: (P, a, i, w) => {
        const f = w === 'bl' ? [1, 1, 0.8, 1] : [0.85, 0.7, 0.7, 1];
        B.teller({ c: add3(P[3], P.t, 0.035), n: P.t, r: 0.055, hoch: -0.1, zelle: 'alc_bluete', f, seg: 8, gl: 0.3 });
        for (const q of [0, 1.57])
          B.blatt({ p: P[3], d: P.t, n: norm([cos(q), 0.05, sin(q)]), l: 0.05, b: 0.055, zelle: 'alc_bluete', f });
        if (w === 'bl') B.offen(add3(P[3], P.t, 0.036), P.t, 0.03);
      },
    });
  },
  liebstoeckel(B, s) {
    const { R } = s;
    B.ao = aoVon(1.1, 0.5, 0.24);
    B.wind = wehen(1.2, 0.05);
    triebe(B, s, {
      n: 8,
      grob: 0.6,
      h: 1.02,
      fuss: 0.1,
      neig: 0.32,
      dick: 0.0048,
      sc: '#7f9c55',
      blatt: {
        n: 13,
        l: 0.29,
        b: 0.125,
        zelle: 'pet_blatt',
        el: 0.75,
        bog: 0.8,
        klein: 0.5,
        bis: 1,
        von: 0.06,
        f: () => [0.86 * R.v(0.9, 1.1), 0.92, 0.8, 1],
      },
    });
  },
  // ---- summer flowers ----
  dahlie(B, s) {
    const { R, fein } = s,
      C = ['#b3243c', '#e08a3a', '#d97aa8'][s.v % 3];
    B.ao = aoVon(0.95, 0.5, 0.24);
    B.wind = wehen(1.1, 0.04);
    triebe(B, s, {
      n: 9,
      grob: 0.5,
      h: 1.0,
      fuss: 0.08,
      neig: 0.42,
      dick: 0.0058,
      sc: '#6d7f4a',
      blatt: {
        n: 6,
        l: 0.2,
        b: 0.088,
        zelle: 'ros_blatt',
        f: () => (R() < s.gelb ? [1.9, 1.3, 0.5, 1] : wie(R, 0.14)),
        paar: true,
        el: 0.4,
        bog: 0.8,
        klein: 0.65,
        bis: 0.86,
        gl: 0.5,
      },
      kopf: (P, a, i, w) => {
        const n = norm(add3(P.t, [cos(a) * 0.5, 0.2, sin(a) * 0.5])),
          f = ton(C, R.v(0.92, 1.08));
        if (w === 'kn') return void kugel(B, P[3], n, 0.012, 'ros_mitte', mal(f, 0.9), { seg: 6 });
        const r = R.v(0.042, 0.056),
          g = w === 'bl' ? f : mal(f, 0.7);
        B.teller({
          c: add3(P[3], n, r * 0.45),
          n,
          r,
          zelle: 'dah_bluete',
          f: g,
          f1: mal(g, 0.96, 0.85),
          seg: fein > 0.7 ? 12 : 7,
          ringe:
            fein > 0.7
              ? [
                  [0.4, -0.06],
                  [0.78, -0.24],
                  [1, -0.55],
                ]
              : [[1, -0.42]],
          w0: R() * 6,
          gl: 0.5,
        });
        if (fein > 0.7)
          B.teller({
            c: P[3],
            n: [-n[0], -n[1], -n[2]],
            r: r * 0.95,
            hoch: -0.1,
            zelle: 'dah_bluete',
            f: mal(g, 0.75, 0.6),
            seg: 8,
            gl: 0.3,
          });
        if (w === 'bl') B.offen(add3(P[3], n, r * 0.5), n, r * 0.7);
      },
    });
  },
  sonnenblume(B, s) {
    const { R, fein, g } = s,
      h = 1.85 * misch(0.14, 1, g),
      a = s.v * 2 + 0.5,
      P = bogen([0, 0, 0], richt(a, 1.53), h, 6, 0.06),
      w = wahl(s);
    B.ao = (x, y, z) => misch(0.45, 1, glatt(0, 0.35, y + hypot(x, z) * 0.6));
    B.wind = wehen(1.9, 0.02);
    B.band({ P, r: [0.0165, 0.0155, 0.0145, 0.0135, 0.0125, 0.0115, 0.009], zelle: 'stiel', f: ton('#8aa35c') });
    stielblaetter(B, P, {
      R,
      n: round(15 * misch(0.5, 1, fein) * misch(0.4, 1, g)),
      von: 0.1,
      bis: 0.94,
      l: 0.25 * misch(0.4, 1, g),
      b: 0.105 * misch(0.4, 1, g),
      zelle: 'sob_blatt',
      f: () => gruen(s),
      el: 0.4,
      bog: 1.15,
      falte: fein > 0.7 ? 0.2 : 0,
      seg: fein > 0.7 ? 3 : 2,
      klein: 0.75,
    });
    if (anteil(s) < 0.1) return;
    const n = norm([cos(a) * (w === 'sa' ? 0.9 : 1), w === 'sa' ? -0.55 : 0.32, sin(a) * (w === 'sa' ? 0.9 : 1)]),
      S = bogen(P[6], norm(add3(P.t, n, 0.8)), 0.07, 2, w === 'sa' ? 0.7 : 0.1),
      r = 0.075;
    B.band({ P: S, r: [0.009, 0.0085, 0.008], zelle: 'stiel', f: ton('#8aa35c') });
    const c = add3(S[2], n, 0.012);
    if (w === 'bl' || w === 'vb')
      korbblume(B, {
        c,
        n,
        R,
        fein,
        strahlen: 30,
        l: 0.088,
        b: 0.0165,
        haengt: -0.05,
        bog: w === 'vb' ? 1.4 : 0.25,
        zelle: 'rud_strahl',
        kegel: 'sob_mitte',
        kr: r,
        kh: 0.016,
        f: w === 'vb' ? [0.85, 0.7, 0.7, 1] : wie(R, 0.05),
      });
    else
      B.kuppel({
        c,
        n,
        r: w === 'kn' ? 0.035 : r,
        h: w === 'kn' ? 0.03 : 0.018,
        zelle: w === 'kn' ? 'stiel' : 'sob_mitte',
        f: w === 'kn' ? ton('#8aa35c') : [0.8, 0.75, 0.8, 1],
        seg: 12,
        ringe: 2,
      });
    B.teller({
      c: add3(c, n, -0.012),
      n: [-n[0], -n[1], -n[2]],
      r: w === 'kn' ? 0.05 : 0.1,
      hoch: 0.06,
      zelle: 'ros_kelch',
      f: [0.9, 1, 0.8, 0.8],
      seg: 10,
      gl: 0.4,
    });
    if (w === 'bl') B.offen(add3(c, n, 0.017), n, 0.055);
  },
  stockrose(B, s) {
    const { R, fein, g } = s,
      C = ['#d8799f', '#7a1c34', '#efe2c4'][s.v % 3];
    B.ao = aoVon(1.8, 0.6, 0.3);
    B.wind = wehen(1.9, 0.03);
    krone(B, s, {
      n: 13,
      el: [0.45, 1.2],
      stiel: [0.16, 0.24],
      l: [0.16, 0.22],
      b: 0.5,
      zelle: 'ger_blatt',
      sc: '#8aa35e',
      sd: 0.0036,
      neig: 0.5,
      ein: 0.4,
      bogen: 0.4,
      f: () => wie(R, 0.14),
    });
    triebe(B, s, {
      n: 3,
      grob: 0.8,
      h: 1.85,
      fuss: 0.05,
      neig: 0.12,
      dick: 0.0085,
      sc: '#8a9c62',
      blatt: { n: 9, l: 0.13, b: 0.065, zelle: 'ger_blatt', von: 0.1, bis: 0.62, el: 0.4, bog: 0.6, klein: 0.6 },
      kopf: (P, a, i, w) => {
        const m = fein > 0.7 ? 18 : 11;
        for (let j = 0; j < m; j++) {
          const t = misch(0.42, 0.985, j / m) * 3,
            k = min(2, floor(t)),
            p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], t - k)),
            q = a + j * 2.39996,
            d = norm([cos(q), 0.15, sin(q)]),
            c = add3(p, d, 0.02),
            auf = j / m < (w === 'kn' ? 0.1 : 0.7) && w !== 'sa';
          if (auf) {
            const r = 0.054 * misch(1, 0.72, j / m) * R.v(0.92, 1.08);
            B.teller({
              c,
              n: d,
              r,
              zelle: 'sto_bluete',
              f: ton(C, R.v(0.92, 1.08) * (w === 'vb' ? 0.8 : 1)),
              seg: fein > 0.7 ? 9 : 6,
              ringe:
                fein > 0.7
                  ? [
                      [0.5, 0.12],
                      [1, 0.42],
                    ]
                  : [[1, 0.3]],
              w0: j,
              gl: 0.5,
            });
            if (fein > 0.7)
              B.kuppel({
                c,
                n: [-d[0], -d[1], -d[2]],
                r: 0.013,
                h: 0.018,
                zelle: 'stiel',
                f: ton('#8ba063'),
                seg: 5,
                ringe: 1,
              });
            if (j % 3 === 0 && w === 'bl') B.offen(add3(c, d, 0.006), d, r * 0.5);
          } else
            B.kuppel({
              c: p,
              n: d,
              r: 0.0155 * misch(1.1, 0.5, j / m),
              h: 0.026 * misch(1.1, 0.5, j / m),
              zelle: 'stiel',
              f: ton(w === 'sa' ? '#a5906a' : '#8ba063'),
              seg: 6,
              ringe: 2,
            });
        }
      },
    });
    void g;
  },
  ringelblume(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.42, 0.9, 0.26);
    B.wind = wehen(0.5, 0.05);
    triebe(B, s, {
      n: 13,
      grob: 0.5,
      h: 0.37,
      fuss: 0.07,
      neig: 0.72,
      dick: 0.0026,
      sc: '#86a05c',
      blatt: {
        n: 6,
        l: 0.105,
        b: 0.019,
        zelle: 'mar_blatt',
        f: () => (R() < s.gelb ? [1.8, 1.3, 0.5, 1] : [1.22 * R.v(0.9, 1.1), 1.24, 0.95, 1]),
        el: 0.6,
        bog: 0.8,
        klein: 0.55,
        bis: 0.93,
      },
      kopf: (P, a, i, w) => {
        const n = norm(add3(P.t, [cos(a) * 0.25, 0.7, sin(a) * 0.25])),
          r = w === 'kn' ? 0.009 : R.v(0.026, 0.033),
          f = s.v === 1 ? [1.02, 1.3, 1.1, 1] : wie(R, 0.05);
        if (w === 'kn' || w === 'sa')
          return void B.kuppel({
            c: P[3],
            n,
            r: w === 'kn' ? 0.009 : 0.013,
            h: 0.011,
            zelle: 'stiel',
            f: ton(w === 'kn' ? '#8aa35c' : '#a39a62'),
            seg: 6,
            ringe: 2,
          });
        B.teller({
          c: add3(P[3], n, 0.004),
          n,
          r,
          zelle: 'rgl_bluete',
          f: w === 'bl' ? f : [0.72, 0.5, 0.45, 1],
          seg: fein > 0.7 ? 12 : 7,
          ringe:
            fein > 0.7
              ? [
                  [0.5, 0.14],
                  [1, w === 'bl' ? 0.06 : 0.55],
                ]
              : [[1, 0.06]],
          w0: R() * 6,
          gl: 0.4,
        });
        if (fein > 0.7)
          B.kuppel({
            c: add3(P[3], n, 0.003),
            n: [-n[0], -n[1], -n[2]],
            r: 0.011,
            h: 0.009,
            zelle: 'stiel',
            f: ton('#7f9a55'),
            seg: 6,
            ringe: 1,
          });
        if (w === 'bl') B.offen(add3(P[3], n, 0.008), n, r * 0.7);
      },
    });
  },
  kamille(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.42, 0.9, 0.3);
    B.wind = wehen(0.5, 0.09);
    triebe(B, s, {
      n: 15,
      grob: 0.55,
      h: 0.4,
      fuss: 0.05,
      neig: 0.62,
      dick: 0.0014,
      sc: '#8aa35c',
      blatt: {
        n: 7,
        l: 0.062,
        b: 0.017,
        zelle: 'dil_blatt',
        f: () => [0.8 * R.v(0.9, 1.1), 0.92, 0.75, 1],
        el: 0.55,
        bog: 0.6,
        klein: 0.5,
        bis: 0.92,
        von: 0.06,
      },
      kopf: (P, a, i, w) => {
        // two or three heads to a stem, each on a thread of its own
        for (let j = 0; j < (fein > 0.7 ? 3 : 2); j++) {
          const q = a + j * 2.1,
            S = j
              ? bogen(P[2], norm(add3([0, 1, 0], [cos(q), 0, sin(q)], 0.45)), R.v(0.08, 0.13), 2, -0.1)
              : [P[3], P[3], P[3]],
            n = norm([cos(q) * 0.35, 1, sin(q) * 0.35]);
          if (j) B.band({ P: S, r: 0.0009, zelle: 'stiel', f: ton('#8aa35c') });
          if (w === 'kn') {
            B.kuppel({ c: S[2], n, r: 0.0045, h: 0.005, zelle: 'korb_mitte', f: [0.8, 1, 0.6, 1], seg: 5, ringe: 1 });
            continue;
          }
          gaense(B, {
            c: S[2],
            n,
            r: R.v(0.0105, 0.013),
            R,
            fein: 0.45,
            zelle: 'mar_strahlen',
            f: w === 'bl' ? wie(R, 0.03) : [0.8, 0.7, 0.55, 1],
            el: w === 'bl' ? R.v(-0.45, -0.05) : -0.9,
            mitte: 0.4,
            mh: 1.15,
          });
          if (w === 'bl') B.offen(add3(S[2], n, 0.004), n, 0.008);
        }
      },
    });
  },
  oregano(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.4, 0.9, 0.24);
    B.wind = wehen(0.5, 0.06);
    triebe(B, s, {
      n: 20,
      grob: 0.5,
      h: 0.38,
      fuss: 0.1,
      neig: 0.6,
      dick: 0.0015,
      sc: '#94785c',
      blatt: {
        n: 7,
        l: 0.029,
        b: 0.0115,
        zelle: 'min_blatt',
        f: () => wie(R, 0.16),
        paar: true,
        el: 0.35,
        bog: 0.3,
        klein: 0.45,
        bis: 0.9,
        von: 0.06,
        seg: 1,
      },
      kopf: (P, a, i, w) => {
        const f = w === 'bl' ? ton('#cf98be', R.v(0.94, 1.1)) : w === 'kn' ? ton('#9a7a86') : ton('#94785e');
        for (let j = 0; j < (fein > 0.7 ? 4 : 2); j++) {
          const q = a + j * 2.1,
            S = j ? bogen(P[2], norm(add3([0, 1, 0], [cos(q), 0, sin(q)], 0.4)), R.v(0.09, 0.14), 1, 0) : [P[3], P[3]],
            r = R.v(0.012, 0.018) * (w === 'kn' ? 0.7 : 1),
            n = norm([cos(q) * 0.25, 1, sin(q) * 0.25]);
          if (j) B.band({ P: S, r: 0.0009, zelle: 'stiel', f: ton('#94785c') });
          B.teller({
            c: add3(S[1], n, r * 0.5),
            n,
            r,
            zelle: 'phl_dolde',
            f,
            f1: mal(f, 0.85, 0.85),
            seg: 6,
            ringe: [[1, -0.5]],
            w0: j,
            gl: 0.4,
          });
          if (w === 'bl' && !j) B.offen(add3(S[1], n, r * 0.5), n, r * 0.7);
        }
      },
    });
  },
  tagetes(B, s) {
    const { R, fein } = s,
      C = [
        [1, 1, 1, 1],
        [1.1, 1.3, 1.1, 1],
        [0.8, 0.55, 0.6, 1],
      ][s.v % 3];
    B.ao = aoVon(0.28, 1, 0.24);
    B.wind = wehen(0.35, 0.05);
    dom(B, s, {
      n: 60,
      r: 0.13,
      h: 0.2,
      l: 0.085,
      b: 0.017,
      zelle: 'sga_blatt',
      f: q => [0.62 * q * R.v(0.9, 1.1), 0.86 * q, 0.5 * q, q > 1 ? 1 : 0.8],
      stiele: ton('#6d7f42', 0.7),
    });
    const n = round(14 * anteil(s) * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = sqrt((i + 0.5) / n),
        P = bogen([cos(a) * 0.05 * u, 0.1, sin(a) * 0.05 * u], richt(a, 1.5 - 0.75 * u), R.v(0.13, 0.17), 2, 0),
        w = wahl(s),
        r = w === 'kn' ? 0.008 : R.v(0.017, 0.023),
        N = norm(add3(P.t, [0, 1, 0], 0.7));
      B.band({ P, r: 0.0015, zelle: 'stiel', f: ton('#7a8a4a') });
      if (w === 'kn') {
        B.kuppel({ c: P[2], n: N, r, h: 0.013, zelle: 'stiel', f: ton('#8a9a4c'), seg: 5, ringe: 2 });
        continue;
      }
      B.teller({
        c: add3(P[2], N, r * 0.6),
        n: N,
        r,
        zelle: 'tgt_bluete',
        f: w === 'bl' ? mal(C, R.v(0.94, 1.06)) : [0.55, 0.35, 0.35, 1],
        seg: fein > 0.7 ? 9 : 6,
        ringe:
          fein > 0.7
            ? [
                [0.6, -0.1],
                [1, -0.5],
              ]
            : [[1, -0.35]],
        w0: i,
        gl: 0.4,
      });
      if (w === 'bl') B.offen(add3(P[2], N, r * 0.6), N, r * 0.7);
    }
  },
  geranie(B, s) {
    const { R, fein } = s,
      C = ['#cc1f28', '#e07a9e', '#ece6e4'][s.v % 3];
    B.ao = aoVon(0.3, 1, 0.24);
    B.wind = wehen(0.4, 0.04);
    krone(B, s, {
      n: 34,
      el: [0.86, 1.5],
      stiel: [0.12, 0.2],
      l: [0.055, 0.085],
      b: 0.5,
      zelle: 'alc_blatt',
      sc: '#8aa35e',
      sd: 0.0022,
      neig: 0.55,
      ein: 0.4,
      bogen: 0.4,
      fuss: 0.05,
      f: () => (R() < s.gelb ? [1.4, 1.05, 0.5, 1] : [0.72 * R.v(0.9, 1.1), 0.8, 0.6, 1]),
    });
    const n = round(9 * anteil(s) * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = sqrt((i + 0.5) / n),
        P = bogen([cos(a) * 0.05 * u, 0.06, sin(a) * 0.05 * u], richt(a, 1.5 - 0.6 * u), R.v(0.2, 0.26), 2, 0),
        w = wahl(s),
        r = R.v(0.034, 0.043) * (w === 'kn' ? 0.5 : 1),
        f = w === 'kn' ? ton('#a3a85c') : ton(C, R.v(0.94, 1.08) * (w === 'vb' ? 0.75 : 1));
      B.band({ P, r: 0.0022, zelle: 'stiel', f: ton('#8aa35e') });
      B.teller({
        c: add3(P[2], P.t, r * 0.95),
        n: P.t,
        r,
        zelle: 'phl_dolde',
        f,
        f1: mal(f, 0.95, 0.85),
        seg: fein > 0.7 ? 9 : 6,
        ringe: [
          [0.62, -0.18],
          [1, -0.85],
        ],
        w0: i,
        gl: 0.5,
      });
      if (w === 'bl') B.offen(add3(P[2], P.t, r), P.t, r * 0.7);
    }
  },
};
ATLAS.melde('kap_blatt', 112, 112, (Z, R) => {
  // nasturtium: a round shield with nine pale veins from a point off its middle
  Z.rund({
    x: 56,
    y: 56,
    r: 53,
    R: f => 1 - 0.03 * (0.5 + 0.5 * cos(9 * f)) - 0.02 * rausch(f * 3, 2),
    far: (t, f, px, py) => {
      const k = 1 + 0.1 * (rausch(px * 0.09, py * 0.09) - 0.5),
        a = misch(1, 0.88, glatt(0.75, 1, t)) * k;
      Q[0] = 0.36 * a;
      Q[1] = 0.54 * a;
      Q[2] = 0.25 * a;
      Q[3] = 3 * (1 - t * t);
    },
    d: 0.6,
    g: 0.45,
  });
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * P2 + R.um(0, 0.06);
    Z.strich(
      [
        [56, 50],
        [56 + sin(w) * 46, 54 + cos(w) * 46],
      ],
      { b0: 1.7, b1: 0.5, c: '#c3d49a', c1: '#8fae5e', z: 4 }
    );
  }
  Z.punkt(56, 50, 3, { c: '#dbe6b8', licht: 0.4, z: 6 });
});
ATLAS.melde('wal_quirl', 80, 80, (Z, R) => {
  // woodruff: a storey of eight narrow leaves
  for (let i = 0; i < 8; i++)
    Z.blatt({
      x: 40,
      y: 40,
      w: (i / 8) * P2 + R.um(0, 0.08),
      l: 37 * R.v(0.88, 1.03),
      b: 5,
      prof: PROF.lanz,
      far: laub({
        c0: '#4a7a34',
        c1: '#7ba452',
        ader: '#a9c67c',
        n: 4,
        k: 0.3,
        rib: 0.1,
        fleck: 0.2,
        rand: '#4a7230',
        hoch: 2,
        s0: R() * 9,
        netz: 0.1,
      }),
      d: 0.6,
      g: 0.4,
      z: i % 2 ? 3 : 0,
      sch: [1, -1, 3, 0.3],
    });
});
const M = {
  erbse: [1.25, 0.35],
  buschbohne: [0.42, 0.42],
  zucchini: [0.55, 0.95],
  baerlauch: [0.27, 0.3],
  beinwell: [0.85, 0.75],
  kapuzinerkresse: [0.28, 0.55],
  waldmeister: [0.2, 0.36],
  salat: [0.2, 0.3],
  kohl: [0.32, 0.55],
  gruenkohl: [0.75, 0.6],
  mangold: [0.48, 0.5],
  moehre: [0.33, 0.35],
  zwiebel: [0.42, 0.25],
  lauch: [0.55, 0.5],
  kartoffel: [0.55, 0.65],
  bohne: [2.1, 0.45],
  feuerbohne: [2.1, 0.45],
  tomate: [1.5, 0.6],
  kuerbis: [0.55, 1.05],
  rhabarber: [0.65, 1.1],
  erdbeere: [0.2, 0.36],
  schnittlauch: [0.3, 0.22],
  rosmarin: [0.7, 0.55],
  kuechensalbei: [0.5, 0.55],
  minze: [0.45, 0.42],
  petersilie: [0.26, 0.32],
  dill: [0.8, 0.35],
  liebstoeckel: [1.15, 0.7],
  dahlie: [1.1, 0.8],
  sonnenblume: [2, 0.55],
  stockrose: [1.9, 0.6],
  tagetes: [0.3, 0.3],
  geranie: [0.35, 0.4],
  ringelblume: [0.42, 0.36],
  kamille: [0.42, 0.32],
  oregano: [0.4, 0.45],
};
export const STAUDEN_F = Object.fromEntries(
  Object.entries(F).map(([k, bau]) => [k, { hoch: M[k][0], breit: M[k][1], bau }])
);
