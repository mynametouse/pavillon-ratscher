// ===================== natur-stauden 10: at the pond, in the shade, in spring – built the way they grow (STAUDEN_D, pure) =====================
// The pond's plants (natur-flaechen builds the pond: ids t_…), those that want shade, bulbs. Three ways of growing carry most of them: a tuft of straps
// (schopf), leaves on stalks out of one crown (krone), shoots with leaves and a head (triebe).
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { ton, wie, mal, add3, bogen, wehen, stielblaetter, lippe } from './gb_staude_a.js';
import { wahl } from './gb_staude_b.js';
const { sin, cos, PI, min, max, sqrt, abs, round, pow, floor, hypot } = Math,
  { Q, PROF, zahn, laub, blueh, hex, clamp, misch, glatt, norm, kreuz, dreh, richt, rausch, ATLAS } = K,
  P2 = 2 * PI;
const anteil = s => min(1, s.bl + s.kn + s.vb + s.sa),
  gruen = (s, d = 0.14) => (s.R() < s.gelb ? [1.65, 1.15, 0.5, 1] : wie(s.R, d));

// ------------------------------------------------ three ways of growing ------------------------------------------------
// a tuft of straps: n leaves l long, b half broad, steep (el from … to), nodding at the tip
export function schopf(B, s, o) {
  const { R, fein, g } = s,
    n = round(o.n * misch(1, fein, 0.6)),
    sg = fein > 0.7 ? (o.seg ?? 3) : 2,
    f = o.f || (() => ton(o.gruen, R.v(0.86, 1.12)));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.4),
      u = sqrt((i + 0.4) / n),
      l = o.l * R.v(0.72, 1.06) * misch(0.3, 1, g),
      dry = R() < s.gelb + 0.9 * s.tr,
      c = dry ? ton('#c2a468', R.v(0.85, 1.05)) : f(),
      w = o.bogen * R.v(0.5, 1.35),
      kurve =
        sg === 2
          ? [w * 0.3, w * 0.7]
          : sg === 3
            ? [w * 0.12, w * 0.3, w * 0.58]
            : [w * 0.06, w * 0.16, w * 0.3, w * 0.48];
    B.blatt({
      p: [cos(a) * o.fuss * u, 0, sin(a) * o.fuss * u],
      d: richt(a + R.um(0, 0.3), misch(o.el[1], o.el[0], u) + R.um(0, 0.07)),
      l,
      b: o.b * R.v(0.85, 1.12) * misch(1, 1 / sqrt(fein), 0.5),
      zelle: o.zelle,
      f: mal(c, 0.78),
      f1: c,
      seg: sg,
      kurve,
      falte: fein > 0.7 ? (o.falte ?? 0) : 0,
      drall: R.um(0, o.drall ?? 0.5),
      gl: o.gl ?? 0.9,
    });
  }
}
// leaves on stalks out of one crown: the outer ones lie, the inner ones stand
export function krone(B, s, o) {
  const { R, fein, g } = s,
    n = round(o.n * misch(1, fein, o.grob ?? 0.6) * misch(0.4, 1, g));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      u = sqrt((i + 0.6) / n),
      el = misch(o.el[1], o.el[0], u) + R.um(0, 0.1),
      st = misch(o.stiel[0], o.stiel[1], u) * R.v(0.85, 1.12) * misch(0.4, 1, g),
      l = misch(o.l[0], o.l[1], u) * R.v(0.86, 1.1) * misch(0.4, 1, g),
      p0 = [cos(a) * (o.fuss ?? 0.03) * u, 0, sin(a) * (o.fuss ?? 0.03) * u],
      P = st > 0.004 ? bogen(p0, richt(a, el), st, 2, o.sbog ?? 0.35) : [p0, p0, p0],
      t = st > 0.004 ? P.t : richt(a, el),
      aus = norm([cos(a), 0, sin(a)]),
      N = norm(add3([0, 1, 0], aus, (o.neig ?? 0.5) * u * R.v(0.5, 1.3))),
      d = norm(add3(add3(aus, N, -(aus[0] * N[0] + aus[1] * N[1] + aus[2] * N[2])), t, o.mit ?? 0.4)),
      f = o.f ? o.f(u) : gruen(s);
    if (st > 0.004)
      B.band({
        P,
        r: [o.sd ?? 0.002, (o.sd ?? 0.002) * 0.9, (o.sd ?? 0.002) * 0.7],
        zelle: 'stiel',
        f: ton(o.sc || '#7d9156'),
      });
    B.blatt({
      p: add3(P[2], d, -l * (o.ein ?? 0.02)),
      d,
      n: N,
      l,
      b: l * o.b,
      zelle: Array.isArray(o.zelle) ? o.zelle[i % o.zelle.length] : o.zelle,
      f: mal(f, 0.9),
      f1: f,
      seg: fein > 0.7 ? (o.seg ?? 2) : 1,
      falte: fein > 0.7 ? (o.falte ?? 0) : 0,
      bog: (o.bogen ?? 0.7) * R.v(0.6, 1.35),
      drall: R.um(0, o.drall ?? 0.35),
      gl: o.gl ?? 0.9,
    });
  }
}
// shoots: n of them, leaves along each, head(P, a, i, w) at its end
export function triebe(B, s, o) {
  const { R, fein, g } = s,
    n = round(o.n * misch(1, fein, o.grob ?? 0.35)),
    h = o.h * misch(0.2, 1, g),
    dur = s.tr > 0.6;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.35),
      u = sqrt((i + 0.4) / n),
      l = h * R.v(0.78, 1.04),
      P = bogen(
        [cos(a) * o.fuss * u, 0, sin(a) * o.fuss * u],
        richt(a, 1.54 - u * o.neig),
        l,
        3,
        R.um(o.bog ?? 0, 0.12)
      ),
      c = dur ? ton('#8a7250') : ton(o.sc),
      r = o.dick;
    B.band({ P, r: [r, r * 0.9, r * 0.8, r * 0.65], zelle: 'stiel', f: [mal(c, 0.7), c, c, c] });
    if (!dur && o.blatt) {
      const b = o.blatt;
      stielblaetter(
        B,
        P,
        Object.assign(
          {
            R,
            von: 0.08,
            bis: 0.86,
            f: b.f || (() => gruen(s)),
            el: 0.45,
            bog: 0.7,
            falte: 0,
            seg: fein > 0.7 ? 2 : 1,
            klein: 0.6,
            a0: a,
          },
          b,
          { n: fein > 0.7 ? b.n : max(2, round(b.n * 0.55)), f: b.f || (() => gruen(s)) }
        )
      );
    }
    if (o.kopf && R() < anteil(s)) o.kopf(P, a, i, wahl(s));
  }
}
const spitze = (B, s, P, a, w, o) => {
  // a spike at the end of a shoot; zelle: { bl, kn, sa }
  const { R } = s,
    la = o.l * R.v(0.85, 1.15),
    S = bogen(P[3], P.t, la, 2, R.um(o.nick ?? 0, 0.14)),
    z = o.zelle[w] || (w === 'vb' ? o.zelle.bl : o.zelle.kn || o.zelle.bl);
  B.band({
    P: S,
    r: [o.r, o.r, o.r * 0.8],
    zelle: z,
    f: o.f ? o.f(w) : w === 'vb' ? [0.85, 0.72, 0.7, 1] : w === 'sa' ? [0.95, 0.75, 0.55, 1] : wie(R, 0.1),
    links: R() < 0.5,
    gl: 0.8,
  });
  if (w === 'bl') B.offen(S[1], add3([cos(a), 0.3, sin(a)], P.t, 0.2), o.r * 0.8);
};
const aoVon =
  (h, k = 0.8, tief = 0.24) =>
  (x, y, z) =>
    misch(tief, 1, glatt(0, 0.6, y / h + hypot(x, z) * k));

// ------------------------------------------------ pictures ------------------------------------------------
ATLAS.melde('riemen', 64, 256, (Z, R) => {
  // a strap, pale: fine parallel veins, a keel, a blunt light rim, the tip a little dry
  Z.blatt({
    x: 32,
    y: 0,
    l: 255,
    b: 30,
    prof: t => min(1, 0.8 + t) * pow(max(0, 1 - pow(t, 5)), 0.6),
    far: (t, s, x, y) => {
      const v = 0.035 * cos(s * 34) + 0.06 * (rausch(s * 5 + 3, t * 18) - 0.5),
        r = 1 - glatt(0.03, 0.1, abs(s)),
        h = 0.76 + 0.05 * t + v + 0.07 * r + 0.07 * glatt(0.9, 1, abs(s)) - 0.05 * s,
        d = glatt(0.95, 1, t);
      Q[0] = misch(h * 0.98, 0.86, d);
      Q[1] = misch(h, 0.72, d);
      Q[2] = misch(h * 0.95, 0.5, d);
      Q[3] = 5 * abs(s) - 4 * r + cos(s * 34) * 0.6;
    },
    d: 0.45,
    g: 0.5,
  });
});
const einfach = (name, w, h, farben, o = {}) =>
  ATLAS.melde(name, w, h, (Z, R) => {
    if (o.stiel)
      Z.strich(
        [
          [w / 2, 0],
          [w / 2, h * o.stiel],
        ],
        { b0: 2.6, b1: 2, c: farben[2], c1: farben[2] }
      );
    const y = o.stiel ? h * o.stiel * 0.92 : 1;
    Z.blatt({
      x: w / 2,
      y,
      l: h - y - 1,
      b: w / 2 - 2,
      prof: o.prof || PROF.lanz,
      zahn: o.zahn || null,
      kerbe: o.kerbe || null,
      far: laub(
        Object.assign(
          { c0: farben[0], c1: farben[1], ader: farben[2], s0: R() * 9, falte: 0.1, hoch: 1.8, netz: 0.1 },
          o.laub
        )
      ),
      d: o.d ?? 0.42,
      g: o.g ?? 0.38,
    });
  });
// flowers of five petals seen from above
const fuenf = (name, n, o) =>
  ATLAS.melde(name, n, n, (Z, R) => {
    const m = n / 2,
      k = o.n || 5;
    for (let i = 0; i < k; i++)
      Z.blatt({
        x: m,
        y: m,
        w: (i / k) * P2 + (o.w0 || 0),
        l: m - 2,
        b: (m - 2) * o.b,
        prof: o.prof || PROF.bluete,
        kerbe: o.kerbe || null,
        far: blueh(Object.assign({ s0: i * 3 }, o.f)),
        d: 0.75,
        g: o.g ?? 0.3,
        z: i,
        sch: [1, -1, n * 0.04, 0.2],
      });
    if (o.staub)
      for (let i = 0; i < o.staub[0]; i++) {
        const a = i * 2.39996,
          r = sqrt((i + 0.5) / o.staub[0]) * m * o.staub[1];
        Z.punkt(m + cos(a) * r, m + sin(a) * r, max(1.4, n * 0.022), {
          c: o.staub[2],
          c1: o.staub[3] || o.staub[2],
          licht: 0.7,
          z: 8,
          sch: [0.6, -1, 2, 0.35],
        });
      }
    if (o.auge) Z.punkt(m, m, m * o.auge[0], { c: o.auge[1], licht: 0.4, z: 9 });
  });
// a spike of small florets lying close: n rows, colours of calyx and flower
const kerze = (name, w, h, o) =>
  ATLAS.melde(name, w, h, (Z, R) => {
    const m = w / 2;
    Z.strich(
      [
        [m, 0],
        [m, h - 4],
      ],
      { b0: 2.2, b1: 1, c: o.stiel }
    );
    for (let k = 0; k < o.n; k++) {
      const t = (k + 0.3) / o.n,
        gr = (1 - (o.spitz ?? 0.6) * pow(t, 1.7)) * (o.anfang ? glatt(0, o.anfang, t) * 0.5 + 0.5 : 1),
        je = o.je || 5;
      for (let i = 0; i < je; i++) {
        const u = ((i + 0.5 + (k % 2) * 0.4) / je) * 2 - 1,
          x = m + u * m * 0.34 * gr,
          y = 4 + t * (h - 16),
          wi = u * (o.auf ?? 1.2) + R.um(0, 0.15),
          r = o.r * gr * R.v(0.88, 1.14),
          offen = t < (o.offen ?? 0.8);
        if (o.kelch)
          Z.blatt({
            x,
            y,
            w: wi,
            l: r * 0.9,
            b: r * 0.3,
            prof: PROF.ei,
            far: blueh({ c0: o.kelch, c1: o.kelch, k: 0.12 }),
            d: 0.3,
            g: 0.2,
            z: 3,
          });
        if (offen && o.lippe)
          lippe(Z, R, x + sin(wi) * r * 0.7, y + cos(wi) * r * 0.7, wi * 0.8, r * 0.62, o.c[1], o.c[2], o.c[0]);
        else if (offen)
          for (let j = 0; j < (o.bl || 5); j++)
            Z.blatt({
              x: x + sin(wi) * r * 0.7,
              y: y + cos(wi) * r * 0.7,
              w: wi + (j / (o.bl || 5)) * P2,
              l: r * 0.66,
              b: r * 0.24,
              prof: PROF.zunge,
              far: blueh({ c0: o.c[0], c1: o.c[1], c2: o.c[2], k: 0.1 }),
              d: 0.7,
              g: 0.3,
              z: 8 + (1 - abs(u)) * 5,
              sch: j ? null : [1, -2, 4, 0.34],
            });
        else
          Z.punkt(x + sin(wi) * r * 0.5, y + cos(wi) * r * 0.5, r * 0.32, {
            c: o.knospe || o.c[0],
            licht: 0.6,
            z: 5,
            sch: [1, -1, 2, 0.3],
          });
      }
    }
  });

// ---- pond ----
ATLAS.melde('iri_blatt', 112, 144, (Z, R) => {
  // a fall of the yellow flag: broad, golden, a brown-veined signal where the bees land
  Z.blatt({
    x: 56,
    y: 1,
    l: 141,
    b: 53,
    prof: t =>
      (t < 0.3 ? 0.3 + t * 0.3 : 0.39 + 0.61 * pow(sin(PI * pow((t - 0.3) / 0.7, 0.9) * 0.93), 0.7)) *
      pow(max(0, 1 - pow(t, 9)), 0.5),
    zahn: t => 1 + 0.02 * sin(t * 37),
    far: (t, s, x, y) => {
      const A = hex('#e0b018'),
        C = hex('#f4d02c'),
        v = pow(abs(cos(s * 9 + s * t * 3)), 10) * glatt(0.15, 0.4, t) * (1 - glatt(0.55, 0.75, t)),
        h = 1 + 0.07 * (rausch(s * 7, t * 4) - 0.5) - 0.06 * s;
      for (let j = 0; j < 3; j++) Q[j] = clamp(misch(A[j], C[j], t) * h * (1 - v * [0.45, 0.6, 0.3][j]), 0, 1);
      Q[3] = 3 * cos(s * 5);
    },
    d: 0.75,
    g: 0.3,
  });
});
ATLAS.melde('dot_blatt', 176, 176, (Z, R) => {
  // marsh marigold: a glossy kidney, notched where the stalk comes in, small blunt teeth
  Z.rund({
    x: 88,
    y: 84,
    r: 84,
    R: f => {
      const a = abs(f);
      return (0.97 - 0.03 * abs(sin(f * 17))) * (a > 2.75 ? misch(0.98, 0.2, (a - 2.75) / 0.39) : 1);
    },
    far: (q, f, x, y) => {
      const a = abs(f),
        p = f / 0.52,
        u = p - floor(p) - 0.5,
        v = (1 - glatt(0.02, 0.09, abs(u) * max(0.15, q))) * 0.5,
        h = 1 + 0.18 * (rausch(x * 0.04, y * 0.04) - 0.5) + 0.05 * (rausch(x * 0.6, y * 0.6) - 0.5) + 0.05 * cos(f);
      const A = hex('#3b6326'),
        C = hex('#4d7a31'),
        V = hex('#86a85c');
      for (let j = 0; j < 3; j++) {
        let c = misch(A[j], C[j], q) * h;
        c += (V[j] - c) * max(v * 0.8, glatt(0.94, 1, q) * 0.3);
        Q[j] = clamp(c, 0, 1);
      }
      Q[3] = 6 * cos(p * P2) * q * 0.3 - v * 3 + (a > 0 ? 0 : 0);
    },
    d: 0.4,
    g: 0.8,
  });
});
fuenf('dot_bluete', 128, {
  b: 0.62,
  f: { c0: '#d99a10', c1: '#f3bf14', c2: '#f9d437', k: 0.1, n: 7 },
  g: 0.7,
  staub: [60, 0.36, '#f2cf3c', '#b9950f'],
});
ATLAS.melde('seg_aehre', 32, 128, (Z, R) => {
  Z.strich(
    [
      [16, 0],
      [16, 124],
    ],
    { b0: 1.4, b1: 1, c: '#8d9a5c' }
  );
  for (let i = 0; i < 26; i++)
    for (const s of [-1, 0, 1])
      Z.blatt({
        x: 16 + s * 2,
        y: 4 + i * 4.1,
        w: s * 0.6,
        l: 12,
        b: 3.4,
        prof: PROF.ei,
        far: blueh({ c0: '#4a3626', c1: s ? '#6e5236' : '#8f9a5a', c2: '#a58e62', k: 0.16 }),
        d: 0.25,
        g: 0.3,
        z: 5 - abs(s) * 2 + i * 0.05,
        sch: [0.6, -1.4, 2, 0.35],
      });
});
ATLAS.melde('kolben', 56, 208, (Z, R) => {
  // a bulrush's velvet cylinder, the thin male spike above it
  Z.strich(
    [
      [28, 0],
      [28, 206],
    ],
    { b0: 3.4, b1: 1.8, c: '#a08a58' }
  );
  Z.blatt({
    x: 28,
    y: 16,
    l: 136,
    b: 24,
    prof: t => pow(min(1, min(t, 1 - t) * 14), 0.45),
    far: (t, s, x, y) => {
      const n = rausch(x * 0.9, y * 0.9) * 0.5 + rausch(x * 0.3, y * 0.4) * 0.5,
        h = (0.78 + 0.5 * n) * (1 - 0.42 * s * s);
      Q[0] = clamp(0.36 * h, 0, 1);
      Q[1] = clamp(0.2 * h, 0, 1);
      Q[2] = clamp(0.11 * h, 0, 1);
      Q[3] = 20 * sqrt(max(0, 1 - s * s)) + n * 2;
    },
    d: 0,
    g: 0.12,
    z: 6,
  });
  Z.blatt({
    x: 28,
    y: 158,
    l: 48,
    b: 5.5,
    prof: t => pow(max(0, 1 - t), 0.4),
    far: (t, s, x, y) => {
      const h = 0.7 + 0.5 * rausch(x, y * 0.8) - 0.25 * s * s;
      Q[0] = 0.72 * h;
      Q[1] = 0.56 * h;
      Q[2] = 0.32 * h;
      Q[3] = 4;
    },
    d: 0.1,
    g: 0.2,
    z: 4,
  });
});
ATLAS.melde('sch_feder', 128, 224, (Z, R) => {
  // reed: a soft plume, dark at first, that leans over
  for (let i = 0; i < 26; i++) {
    const t = i / 26,
      s = i % 2 ? 1 : -1,
      y = 20 + t * 150,
      l = 74 * pow(1 - t, 0.6) * R.v(0.8, 1.15),
      w = s * misch(0.85, 0.3, t);
    Z.strich(
      [
        [64, y],
        [64 + sin(w) * l * 0.6, y + cos(w) * l * 0.62],
        [64 + sin(w) * l + s * 5, y + cos(w) * l * 0.95],
      ],
      { b0: 1, b1: 0.6, c: '#c3aa8c' }
    );
    for (let j = 0; j < 26; j++) {
      const q = 0.15 + 0.85 * (j / 26),
        h = R.v(0.62, 0.95);
      Z.blatt({
        x: 64 + sin(w) * l * q + R.um(0, 3),
        y: y + cos(w) * l * q * 0.97 + R.um(0, 3),
        w: w * 0.7 + R.um(0, 0.6),
        l: R.v(8, 14),
        b: 1.6,
        prof: PROF.lanz,
        far: () => {
          Q[0] = h;
          Q[1] = h * 0.93;
          Q[2] = h * 0.86;
          Q[3] = 2;
        },
        d: 0.7,
        g: 0.25,
        z: j * 0.1,
        sch: j % 3 ? null : [1, -2, 3, 0.25],
      });
    }
  }
  Z.strich(
    [
      [64, 0],
      [64, 210],
    ],
    { b0: 1.8, b1: 0.8, c: '#b59e74' }
  );
});
einfach('wei_blatt', 48, 176, ['#4a6a30', '#5e8240', '#93aa6c'], { prof: PROF.lanz, laub: { n: 7, k: 0.4, rib: 0.1 } });
kerze('wei_bluete', 64, 256, {
  n: 22,
  je: 4,
  r: 15,
  spitz: 0.62,
  stiel: '#7a4a52',
  kelch: '#7a3f58',
  c: ['#8a2c6c', '#a8468a', '#c274a8'],
  offen: 0.86,
  bl: 6,
});
kerze('wei_samen', 64, 256, {
  n: 22,
  je: 4,
  r: 12,
  spitz: 0.6,
  stiel: '#6d4a3a',
  kelch: '#6a4634',
  c: ['#6a4634', '#6a4634', '#6a4634'],
  offen: 0,
  knospe: '#5d3d2e',
});
ATLAS.melde('ver_bluete', 128, 128, (Z, R) => {
  // forget-me-not: a coil of sky-blue flowers with a yellow eye
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996,
      q = sqrt((i + 0.4) / 13) * 46,
      x = 64 + cos(a) * q,
      y = 64 + sin(a) * q,
      r = R.v(13, 16.5),
      w0 = R() * 6;
    for (let j = 0; j < 5; j++)
      Z.blatt({
        x,
        y,
        w: w0 + (j / 5) * P2,
        l: r,
        b: r * 0.5,
        prof: PROF.bluete,
        far: blueh({ c0: '#e6ecf6', c1: '#7fa8e2', c2: '#97bcec', k: 0.06, uebergang: 0.3 }),
        d: 0.7,
        g: 0.25,
        z: i * 0.4,
        sch: j ? null : [1, -2, 5, 0.3],
      });
    Z.punkt(x, y, r * 0.2, { c: '#f2cf4a', c1: '#d9a52a', licht: 0.4, z: 8 });
  }
});
einfach('min_blatt', 112, 176, ['#416a30', '#528040', '#9db37c'], {
  prof: PROF.ei,
  zahn: zahn(9, 0.13),
  laub: { n: 7, k: 0.6, rib: 0.07, w: 0.2, hoch: 3, netz: 0.16 },
  d: 0.45,
});
ATLAS.melde('min_kugel', 96, 96, (Z, R) => {
  for (let i = 0; i < 46; i++) {
    const q = sqrt((i + 0.5) / 46),
      a = i * 2.39996,
      x = 48 + cos(a) * q * 36,
      y = 48 + sin(a) * q * 36,
      w = PI / 2 - a;
    if (i % 2) Z.punkt(x, y, 4.4, { c: '#7d5a7e', c1: '#5f6a44', licht: 0.4, z: 4, sch: [1, -1, 3, 0.3] });
    for (const [dw, l] of [
      [-0.8, 0.8],
      [0, 1],
      [0.8, 0.8],
    ])
      Z.blatt({
        x,
        y,
        w: w + dw,
        l: 10 * l,
        b: 3.8 * l,
        prof: PROF.zunge,
        far: blueh({ c0: '#a07cc0', c1: '#c3a4dc', c2: '#dcc8ec', k: 0.08 }),
        d: 0.7,
        g: 0.25,
        z: 8,
        sch: [1, -1, 3, 0.25],
      });
  }
});
einfach('hec_blatt', 128, 224, ['#3f6a30', '#4f7f3a', '#7fa05c'], {
  prof: t => (t < 0.12 ? pow(t / 0.12, 0.5) : pow(max(0, 1 - pow((t - 0.12) / 0.88, 1.9)), 0.62)),
  laub: { n: 2, auf: 1.6, bog: 0.4, k: 0.22, rib: 0.05, netz: 0.04 },
  g: 0.7,
  d: 0.35,
});
kerze('hec_bluete', 72, 208, {
  n: 15,
  je: 5,
  r: 17,
  spitz: 0.4,
  stiel: '#6d8a4a',
  kelch: '#5b62a8',
  c: ['#4f55b8', '#6d78d2', '#9aa4e6'],
  offen: 0.9,
  bl: 6,
});
ATLAS.melde('tan_zweig', 96, 256, (Z, R) => {
  // mare's tail: whorl over whorl of narrow leaves round a straight stalk
  Z.strich(
    [
      [48, 0],
      [48, 250],
    ],
    { b0: 4.4, b1: 1.6, c: '#8fa35e', c1: '#7f9a4c' }
  );
  for (let i = 0; i < 24; i++) {
    const t = i / 24,
      l = misch(40, 10, pow(t, 1.6));
    for (let j = 0; j < 9; j++) {
      const u = (j / 8) * 2 - 1;
      Z.blatt({
        x: 48 + u * 3,
        y: 6 + t * 236,
        w: u * misch(1.7, 0.7, t),
        l: l * (1 - 0.25 * (1 - abs(u))),
        b: 2.5,
        prof: PROF.lineal,
        bieg: u * 0.1,
        far: laub({ c0: '#4f7434', c1: '#6f9448', k: 0.1, n: 1, rib: 0.2, fleck: 0.2, s0: i + j }),
        d: 0.4,
        g: 0.45,
        z: (1 - abs(u)) * 5,
        sch: [1, -2, 3, 0.35],
      });
    }
  }
});
// a mat of round leaves in pairs, from above; its rim frayed
const matte = (name, n, o) =>
  ATLAS.melde(name, n, n, (Z, R) => {
    const m = n / 2;
    Z.rund({
      x: m,
      y: m,
      r: m * 0.8,
      R: f => 0.88 + 0.1 * sin(f * 5 + 1) + 0.05 * sin(f * 11),
      far: (q, f, x, y) => {
        const h = 0.6 + 0.5 * rausch(x * 0.12, y * 0.12),
          C = hex(o.boden);
        for (let j = 0; j < 3; j++) Q[j] = C[j] * h;
        Q[3] = 0;
      },
      d: 0.1,
      g: 0.1,
    });
    for (let i = 0; i < o.n; i++) {
      const q = sqrt((i + 0.5) / o.n),
        a = i * 2.39996 + R.um(0, 0.4),
        r = q * (m - o.l * 0.8) * (0.93 + 0.07 * sin(a * 5 + 1)),
        x = m + cos(a) * r,
        y = m + sin(a) * r,
        w = R() * P2,
        hell = R();
      for (const s of [0, PI])
        Z.blatt({
          x,
          y,
          w: w + s + R.um(0, 0.3),
          l: o.l * R.v(0.8, 1.15),
          b: o.l * o.b,
          prof: PROF.ei,
          far: laub({
            c0: o.c[0],
            c1: hell > 0.5 ? o.c[1] : o.c[2],
            ader: o.c[3],
            n: 3,
            k: 0.25,
            rib: 0.12,
            fleck: 0.24,
            falte: 0.1,
            s0: i,
          }),
          d: 0.4,
          g: o.g ?? 0.4,
          z: hell * 8,
          sch: [1.5, -2.5, 4, 0.42],
        });
    }
  });
matte('pfe_matte', 224, { n: 150, l: 19, b: 0.44, boden: '#2f4a1c', c: ['#4f7a2a', '#8aa63e', '#6b9234', '#a9bf6a'] });
matte('thy_matte', 224, { n: 430, l: 10.5, b: 0.3, boden: '#38482a', c: ['#4a6432', '#7a9656', '#5f7d42', '#9db377'] });
fuenf('pfe_bluete', 96, {
  b: 0.56,
  f: { c0: '#d8a814', c1: '#efc926', c2: '#f6da4c', k: 0.08 },
  auge: [0.1, '#d79a1e'],
  staub: [6, 0.2, '#f0b92c'],
});

// ---- shade ----
ATLAS.melde(
  'far_wedel',
  208,
  512,
  (Z, R) => {
    // male fern: a frond of thirty pairs of pinnae, each cut again into rounded lobes; its midrib with brown scales at the foot
    Z.strich(
      [
        [104, 0],
        [104, 200],
        [104, 506],
      ],
      { b0: 4.2, b1: 1.2, c: '#8a7a4a', c1: '#8fa65a', haar: 0.3 }
    );
    for (let i = 0; i < 23; i++) {
      const t = (i + 1) / 24,
        y = 34 + pow(t, 0.93) * 462,
        l = 101 * pow(sin(PI * pow(t * 0.94 + 0.05, 0.62)), 0.85);
      for (const s of [-1, 1]) {
        const w = s * misch(1.42, 0.85, t),
          m = max(4, round(l / 6.2)),
          X = 104,
          Y = y + (s > 0 ? 4 : 0);
        for (let j = 0; j < m; j++) {
          const q = (j + 0.6) / m,
            x = X + sin(w) * l * q,
            yy = Y + cos(w) * l * q,
            lp = 8.4 * pow(1 - q, 0.6) * min(1, l / 60) + 2;
          for (const k of [-1, 1])
            Z.blatt({
              x,
              y: yy,
              w: w + k * 1.18,
              l: lp,
              b: max(1.6, 3.5 * pow(1 - q, 0.3) * min(1, l / 55 + 0.3)),
              prof: t2 => pow(max(0, 1 - pow(t2, 3.2)), 0.6),
              zahn: zahn(3, 0.14),
              far: laub({
                c0: '#46702a',
                c1: '#5f8c3a',
                ader: '#8fb062',
                n: 4,
                k: 0.3,
                rib: 0.12,
                fleck: 0.2,
                falte: 0.08 * k,
                s0: i + j,
                netz: 0.08,
              }),
              d: 0.6,
              g: 0.28,
              z: 2 + q,
              sch: j % 2 ? null : [1, -1.5, 3, 0.18],
            });
        }
        Z.strich(
          [
            [X, Y],
            [X + sin(w) * l * 0.96, Y + cos(w) * l * 0.96],
          ],
          { b0: 1.2, b1: 0.6, c: '#8fae5e' }
        );
      }
    }
  },
  0.8
);
ATLAS.melde('fun_blatt', 176, 240, (Z, R) => {
  // plantain lily: a heart with deep veins in arcs from foot to tip, a cream rim
  Z.blatt({
    x: 88,
    y: 2,
    l: 236,
    b: 84,
    prof: t => (t < 0.13 ? pow(t / 0.13, 0.5) : pow(max(0, 1 - pow((t - 0.13) / 0.87, 1.75)), 0.66)),
    zahn: t => 1 + 0.012 * sin(t * 40),
    far: (t, s, x, y) => {
      const as = abs(s),
        ph = as * 7.5,
        f = abs(ph - round(ph)) * 2, // 0 on a vein
        v = 1 - glatt(0, 0.34, f),
        m = 1 - glatt(0.02, 0.06, as),
        n = rausch(x * 0.035, y * 0.035) - 0.5,
        rand = glatt(0.84, 0.9, as + 0.05 * rausch(t * 14, s > 0 ? 3 : 9)),
        h = (1 + 0.16 * n) * (0.9 + 0.13 * f) - 0.05 * s,
        A = hex('#4f7d48'),
        C = hex('#5f8d4f'),
        E = hex('#dfe0b4');
      for (let j = 0; j < 3; j++)
        Q[j] = clamp(misch(misch(A[j], C[j], t) * h * (1 + 0.16 * m), E[j] * (0.92 + 0.1 * f), rand), 0, 1);
      Q[3] = f * 7 * (1 - 0.4 * t) - v * 2 - m * 5;
    },
    d: 0.42,
    g: 0.45,
  });
});
ATLAS.melde('glocke', 56, 96, (Z, R) => {
  // a hanging bell seen from the side, pale: tube, flared lobes
  Z.blatt({
    x: 28,
    y: 94,
    w: PI,
    l: 92,
    b: 25,
    prof: t => (t < 0.45 ? 0.24 + t * 0.5 : 0.46 + 0.54 * pow((t - 0.45) / 0.55, 0.8)),
    kerbe: s => 0.12 * abs(sin(s * 4.6)),
    far: (t, s, x, y) => {
      const h = 0.8 + 0.12 * t - 0.2 * s * s + 0.05 * cos(s * 13);
      Q[0] = h;
      Q[1] = h * 0.985;
      Q[2] = h * 1.0;
      Q[3] = 18 * sqrt(max(0, 1 - s * s));
    },
    d: 0.7,
    g: 0.3,
  });
});
einfach('elf_blatt', 128, 176, ['#4f7438', '#66893f', '#a5b97c'], {
  prof: PROF.herz,
  zahn: (t, q) => 1 - 0.03 * abs(sin(t * 60)),
  laub: { n: 6, k: 0.55, rib: 0.05, rand: '#a5583c', netz: 0.14 },
  d: 0.5,
});
ATLAS.melde('asb_blatt', 224, 240, (Z, R) => {
  // astilbe: twice divided, sharply toothed, shiny
  Z.strich(
    [
      [112, 0],
      [112, 150],
    ],
    { b0: 2.6, b1: 1.8, c: '#7a5a42', c1: '#7d8a4c' }
  );
  const f = () =>
    laub({
      c0: '#36561f',
      c1: '#4a6f2c',
      ader: '#8aa35c',
      n: 7,
      auf: 0.5,
      k: 0.5,
      rib: 0.07,
      fleck: 0.22,
      falte: 0.12,
      hoch: 2,
      s0: R() * 9,
    });
  for (const s of [-1, 1])
    for (const [y, l, w] of [
      [34, 84, 1.25],
      [84, 74, 1.05],
      [124, 56, 0.8],
    ]) {
      const e = [112 + s * sin(w) * l * 0.55, y + cos(w) * l * 0.55];
      Z.strich([[112, y], e], { b0: 1.6, b1: 1.2, c: '#7d8a4c' });
      Z.blatt({
        x: e[0],
        y: e[1],
        w: s * w,
        l: l * 0.62,
        b: l * 0.2,
        prof: PROF.ei,
        zahn: zahn(8, 0.24),
        far: f(),
        d: 0.42,
        g: 0.5,
        z: 4,
        sch: [2, -3, 5, 0.3],
      });
      for (const q of [-1, 1])
        Z.blatt({
          x: e[0] - s * 6,
          y: e[1] - 3,
          w: s * w + q * 0.95,
          l: l * 0.4,
          b: l * 0.14,
          prof: PROF.ei,
          zahn: zahn(6, 0.24),
          far: f(),
          d: 0.42,
          g: 0.5,
          z: 2,
          sch: [2, -3, 5, 0.3],
        });
    }
  Z.blatt({
    x: 112,
    y: 148,
    w: 0,
    l: 88,
    b: 28,
    prof: PROF.ei,
    zahn: zahn(10, 0.22),
    far: f(),
    d: 0.42,
    g: 0.5,
    z: 6,
    sch: [2, -3, 5, 0.3],
  });
});
ATLAS.melde('asb_feder', 128, 256, (Z, R) => {
  // its plume, pale: a pyramid of side branches set with fluffy florets
  for (let i = 0; i < 24; i++) {
    const t = i / 24,
      s = i % 2 ? 1 : -1,
      y = 14 + t * 200,
      l = 62 * pow(1 - t, 0.75) + 6,
      w = s * misch(1.05, 0.35, t) + R.um(0, 0.1);
    for (let j = 0; j < 30; j++) {
      const q = 0.08 + 0.92 * (j / 30),
        h = R.v(0.66, 0.98),
        x = 64 + sin(w) * l * q + R.um(0, 3.6),
        yy = y + cos(w) * l * q + R.um(0, 3.6);
      Z.blatt({
        x,
        y: yy,
        w: R() * P2,
        l: R.v(5, 8),
        b: 1.9,
        prof: PROF.zunge,
        far: () => {
          Q[0] = h;
          Q[1] = h * 0.97;
          Q[2] = h * 0.985;
          Q[3] = 2;
        },
        d: 0.75,
        g: 0.2,
        z: j * 0.05,
        sch: j % 4 ? null : [1, -2, 4, 0.3],
      });
    }
  }
  Z.strich(
    [
      [64, 0],
      [64, 30],
    ],
    { b0: 1.6, b1: 1.2, c: '#8a9a68' }
  );
});
einfach('ssi_blatt', 104, 192, ['#4c7436', '#628c46', '#93b06a'], {
  prof: PROF.ei,
  laub: { n: 1.4, auf: 1.9, bog: 0.5, k: 0.35, rib: 0.05, w: 0.1, hoch: 2.4, netz: 0.05 },
  d: 0.5,
});
fuenf('elf_bluete', 80, {
  n: 4,
  b: 0.5,
  f: { c0: '#d8b024', c1: '#efd34a', c2: '#f7e68c', k: 0.08 },
  auge: [0.16, '#e8a83a'],
});

// ---- spring ----
ATLAS.melde('tul_blatt', 112, 144, (Z, R) => {
  // a tulip's petal, pale: a silky sheen, fine lines, a darker flame up its middle
  Z.blatt({
    x: 56,
    y: 1,
    l: 141,
    b: 53,
    prof: t => pow(sin(PI * pow(0.05 + 0.93 * t, 0.86)), 0.62),
    far: (t, s, x, y) => {
      const h =
        0.66 +
        0.22 * t +
        0.05 * (rausch(s * 14, t * 3) - 0.5) -
        0.1 * (1 - abs(s)) * (1 - t) -
        0.05 * s +
        0.08 * glatt(0.8, 1, abs(s));
      Q[0] = h * misch(1.12, 1, glatt(0, 0.18, t));
      Q[1] = h * misch(1.25, 1, glatt(0, 0.18, t));
      Q[2] = h * 0.98;
      Q[3] = 6 * (1 - s * s);
    },
    d: 0.6,
    g: 0.45,
  });
});
ATLAS.melde('nar_stern', 176, 176, (Z, R) => {
  for (let i = 0; i < 6; i++)
    Z.blatt({
      x: 88,
      y: 88,
      w: (i / 6) * P2 + (i % 2 ? 0.04 : 0),
      l: 86,
      b: 33,
      prof: t => pow(sin(PI * pow(0.08 + 0.9 * t, 0.95)), 0.7),
      far: blueh({ c0: '#dcae1c', c1: '#f3d234', c2: '#f8e05c', n: 9, k: 0.09, s0: i }),
      d: 0.75,
      g: 0.3,
      z: i % 2 ? 5 : 0,
      sch: i % 2 ? [1, -2, 7, 0.24] : null,
    });
});
ATLAS.melde('nar_krone', 144, 96, (Z, R) => {
  // the trumpet unrolled: ribbed, deeper yellow, its rim frilled
  Z.blatt({
    x: 72,
    y: 0,
    l: 95,
    b: 71,
    prof: () => 1,
    kerbe: s => 0.05 + 0.045 * sin(s * 31) + 0.03 * sin(s * 13 + 1),
    far: (t, s, x, y) => {
      const f = cos(s * 28),
        h = 0.84 + 0.12 * t + 0.07 * f + 0.05 * (rausch(x * 0.2, y * 0.1) - 0.5),
        A = hex('#d99a0e'),
        C = hex('#f4b71a');
      for (let j = 0; j < 3; j++) Q[j] = clamp(misch(A[j], C[j], t) * h, 0, 1);
      Q[3] = f * 3;
    },
    d: 0.6,
    g: 0.3,
  });
});

// ------------------------------------------------ the plants ------------------------------------------------
const TULPEN = ['#c4202c', '#e8b41c', '#c86aa2'];
const D = {
  t_iris(B, s) {
    B.ao = aoVon(0.95, 0.6);
    B.wind = wehen(1, 0.05);
    schopf(B, s, {
      n: 26,
      l: 0.88,
      b: 0.0125,
      el: [1.32, 1.55],
      fuss: 0.08,
      bogen: 0.5,
      zelle: 'riemen',
      gruen: '#5b8040',
      falte: 0.25,
      drall: 0.3,
    });
    triebe(B, s, {
      n: 7,
      h: 0.86,
      fuss: 0.09,
      neig: 0.16,
      dick: 0.0036,
      sc: '#6d8a48',
      blatt: { n: 2, l: 0.3, b: 0.009, zelle: 'riemen', f: () => ton('#5b8040', s.R.v(0.9, 1.1)), el: 1.2, bog: 0.4 },
      kopf: (P, a, i, w) => {
        const { R, fein } = s;
        if (w === 'sa' || w === 'kn')
          return void B.kuppel({
            c: P[3],
            n: P.t,
            r: w === 'kn' ? 0.007 : 0.011,
            h: 0.045,
            zelle: 'stiel',
            f: w === 'kn' ? ton('#c9b23a') : ton('#7d8a4a'),
            seg: 6,
            ringe: 3,
          });
        for (let j = 0; j < 3; j++) {
          const wi = a + (j / 3) * P2,
            d = [cos(wi), 0, sin(wi)];
          B.blatt({
            p: P[3],
            d: norm([d[0], 0.75, d[2]]),
            n: norm([-d[0] * 0.6, 1, -d[2] * 0.6]),
            l: 0.074,
            b: 0.029,
            zelle: 'iri_blatt',
            f: wie(R, 0.06),
            seg: fein > 0.7 ? 4 : 2,
            bog: 2.0,
            gl: 0.6,
          });
          const w2 = wi + PI / 3;
          B.blatt({
            p: P[3],
            d: norm([cos(w2) * 0.3, 1, sin(w2) * 0.3]),
            n: [cos(w2), 0, sin(w2)],
            l: 0.04,
            b: 0.0095,
            zelle: 'iri_blatt',
            f: wie(R, 0.06),
            seg: 1,
            gl: 0.6,
          });
        }
        B.offen(add3(P[3], [0, 0.018, 0]), [0, 1, 0], 0.03);
      },
    });
  },
  t_sumpfdotter(B, s) {
    B.ao = aoVon(0.26, 1.2, 0.26);
    B.wind = wehen(0.3, 0.05);
    krone(B, s, {
      n: 34,
      el: [0.42, 1.4],
      stiel: [0.12, 0.19],
      l: [0.062, 0.1],
      b: 0.5,
      zelle: 'dot_blatt',
      sc: '#7d8f4c',
      sd: 0.0025,
      neig: 0.5,
      ein: 0.12,
      bogen: 0.35,
      falte: 0.16,
      gl: 1,
    });
    const { R, fein } = s,
      n = round(26 * anteil(s) * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = sqrt((i + 0.5) / n),
        P = bogen(
          [cos(a) * 0.04, 0.02, sin(a) * 0.04],
          richt(a, misch(1.45, 0.75, u)),
          misch(0.22, 0.25, u) * R.v(0.9, 1.12),
          2,
          0.12
        ),
        N = norm([cos(a) * u * 0.6, 1, sin(a) * u * 0.6]),
        w = wahl(s);
      B.band({ P, r: 0.0016, zelle: 'stiel', f: ton('#8a9a4c') });
      if (w === 'bl' || w === 'vb') {
        const r = R.v(0.017, 0.022);
        B.teller({
          c: P[2],
          n: N,
          r,
          hoch: 0.34,
          zelle: 'dot_bluete',
          f: wie(R, 0.06),
          seg: fein > 0.7 ? 10 : 6,
          ringe:
            fein > 0.7
              ? [
                  [0.5, 0.06],
                  [1, 0.36],
                ]
              : null,
          w0: R() * 6,
          gl: 1,
        });
        if (w === 'bl') B.offen(P[2], N, r * 0.7);
      } else
        B.kuppel({
          c: P[2],
          n: N,
          r: 0.006,
          h: 0.008,
          zelle: 'stiel',
          f: ton(w === 'kn' ? '#c5b23a' : '#8a9a4c'),
          seg: 5,
          ringe: 2,
        });
    }
  },
  t_segge(B, s) {
    B.ao = aoVon(0.5, 0.6);
    B.wind = wehen(0.6, 0.12);
    schopf(B, s, {
      n: 120,
      l: 0.62,
      b: 0.0036,
      el: [0.95, 1.52],
      fuss: 0.06,
      bogen: 2.1,
      zelle: 'halm',
      gruen: '#66863a',
      seg: 4,
      drall: 0.8,
    });
    triebe(B, s, {
      n: 14,
      h: 0.56,
      fuss: 0.05,
      neig: 0.6,
      bog: 0.35,
      dick: 0.0011,
      sc: '#8a9a55',
      kopf: (P, a, i, w) => {
        for (let j = 0; j < 3; j++) {
          const q = add3(P[3], P.t, -j * 0.045),
            S = bogen(q, j ? norm(add3(P.t, [cos(a + j * 2), -0.5, sin(a + j * 2)], 0.8)) : P.t, 0.034, 1, 0.5);
          B.band({ P: S, r: 0.0036, zelle: 'seg_aehre', f: wie(s.R, 0.14) });
        }
      },
    });
  },
  t_kolben(B, s) {
    B.ao = aoVon(1.6, 0.4, 0.3);
    B.wind = wehen(1.7, 0.045);
    schopf(B, s, {
      n: 26,
      l: 1.62,
      b: 0.0085,
      el: [1.4, 1.55],
      fuss: 0.13,
      bogen: 0.55,
      zelle: 'riemen',
      gruen: '#6b8a4c',
      seg: 4,
      falte: 0,
      drall: 1.3,
    });
    triebe(B, s, {
      n: 6,
      h: 1.5,
      fuss: 0.12,
      neig: 0.08,
      dick: 0.0042,
      sc: '#7f9a55',
      kopf: (P, a, i, w) => {
        const S = [P[3], add3(P[3], P.t, 0.13), add3(P[3], P.t, 0.26)];
        B.band({ P: S, r: 0.0325, zelle: 'kolben', f: w === 'kn' ? [0.9, 1.3, 0.8, 1] : wie(s.R, 0.1), gl: 0.4 });
      },
    });
  },
  t_schilf(B, s) {
    B.ao = aoVon(1.8, 0.4, 0.3);
    B.wind = wehen(1.9, 0.06);
    const dur = s.tr > 0.6;
    triebe(B, s, {
      n: 13,
      grob: 0.5,
      h: 1.7,
      fuss: 0.19,
      neig: 0.1,
      dick: 0.0036,
      sc: '#8a9c58',
      blatt: {
        n: 9,
        l: 0.36,
        b: 0.011,
        zelle: 'halm',
        f: () => ton('#6b8c46', s.R.v(0.85, 1.15)),
        von: 0.18,
        bis: 0.98,
        el: 0.75,
        bog: 1.1,
        klein: 0.8,
      },
      kopf: (P, a, i, w) => {
        const S = bogen(P[3], P.t, 0.24, 3, 0.7);
        B.band({
          P: S,
          r: [0.055, 0.06, 0.05, 0.03],
          zelle: 'sch_feder',
          f: ton(w === 'sa' || dur ? '#bda683' : '#7d5f5c', s.R.v(0.9, 1.1)),
          links: i % 2 === 0,
          gl: 0.5,
        });
      },
    });
  },
  t_weiderich(B, s) {
    B.ao = aoVon(1, 0.6);
    B.wind = wehen(1.1, 0.06);
    triebe(B, s, {
      n: 13,
      grob: 0.4,
      h: 0.8,
      fuss: 0.08,
      neig: 0.3,
      dick: 0.0028,
      sc: '#7d6a50',
      blatt: { n: 9, l: 0.085, b: 0.0115, zelle: 'wei_blatt', el: 0.35, bog: 0.5, paar: true, seg: 1, bis: 0.95 },
      kopf: (P, a, i, w) => {
        const z = { bl: 'wei_bluete', kn: 'wei_samen', sa: 'wei_samen' };
        spitze(B, s, P, a, w, { l: 0.25, r: 0.0125, zelle: z, f: w === 'kn' ? () => [1.1, 0.8, 1.6, 1] : null });
        for (let j = 0; j < 2; j++) {
          const w2 = a + j * PI + 0.7,
            S = bogen(P[2], norm(add3(P.t, [cos(w2), 0, sin(w2)], 0.6)), 0.12, 1, -0.4);
          B.band({ P: S, r: 0.0013, zelle: 'stiel', f: ton('#7d6a50') });
          B.band({
            P: bogen(S[1], S.t, 0.1, 1, 0),
            r: 0.0082,
            zelle: w === 'bl' ? 'wei_bluete' : 'wei_samen',
            f: wie(s.R, 0.1),
          });
        }
      },
    });
  },
  t_vergiss(B, s) {
    B.ao = aoVon(0.24, 1.2);
    B.wind = wehen(0.3, 0.08);
    triebe(B, s, {
      n: 24,
      grob: 0.5,
      h: 0.2,
      fuss: 0.08,
      neig: 0.65,
      dick: 0.0013,
      sc: '#7f9a55',
      blatt: { n: 6, l: 0.05, b: 0.0075, zelle: 'wei_blatt', el: 0.45, bog: 0.4, seg: 1 },
      kopf: (P, a, i, w) => {
        const m = s.fein > 0.7 ? 3 : 1;
        for (let j = 0; j < m; j++) {
          const w2 = a + j * 2.1,
            S = bogen(P[2], norm(add3(P.t, [cos(w2), 0.2, sin(w2)], j ? 0.7 : 0.1)), 0.075, 1, 0),
            N = norm([cos(w2) * 0.5, 1, sin(w2) * 0.5]);
          B.band({ P: S, r: 0.0009, zelle: 'stiel', f: ton('#8aa05e') });
          if (w === 'bl' || w === 'vb') {
            B.teller({
              c: S[1],
              n: N,
              r: 0.0155,
              hoch: -0.25,
              zelle: 'ver_bluete',
              f: wie(s.R, 0.06),
              seg: 6,
              w0: j,
              gl: 0.5,
            });
            if (!j) B.offen(S[1], N, 0.012);
          }
        }
      },
    });
  },
  t_minze(B, s) {
    B.ao = aoVon(0.34, 0.9);
    B.wind = wehen(0.4, 0.07);
    minze(B, s, 0.32, '#7a5a5c');
  },
  t_hechtkraut(B, s) {
    B.ao = aoVon(0.6, 0.8, 0.3);
    B.wind = wehen(0.7, 0.04);
    krone(B, s, {
      n: 15,
      el: [1.1, 1.52],
      stiel: [0.34, 0.36],
      l: [0.14, 0.17],
      b: 0.29,
      zelle: 'hec_blatt',
      sc: '#6f8f4c',
      sd: 0.0042,
      neig: 1.1,
      mit: 1.3,
      bogen: 0.4,
      falte: 0.22,
      sbog: 0.12,
      fuss: 0.07,
      gl: 1,
    });
    triebe(B, s, {
      n: 7,
      h: 0.5,
      fuss: 0.06,
      neig: 0.2,
      dick: 0.0036,
      sc: '#7a9a55',
      kopf: (P, a, i, w) =>
        spitze(B, s, P, a, w, {
          l: 0.1,
          r: 0.0175,
          zelle: { bl: 'hec_bluete' },
          f: q => (q === 'bl' ? wie(s.R, 0.08) : q === 'kn' ? [0.8, 1.15, 0.7, 1] : [0.75, 0.6, 0.35, 1]),
        }),
    });
  },
  t_tannenwedel(B, s) {
    B.ao = aoVon(0.3, 1);
    B.wind = wehen(0.35, 0.05);
    const { R, fein, g } = s,
      n = round(26 * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = sqrt((i + 0.5) / n),
        l = 0.3 * R.v(0.6, 1.05) * misch(0.3, 1, g),
        P = bogen([cos(a) * 0.14 * u, 0, sin(a) * 0.14 * u], richt(a, R.v(1.35, 1.56)), l, 2, R.um(0, 0.12));
      B.band({ P, r: [0.021, 0.02, 0.015], zelle: 'tan_zweig', f: gruen(s), links: i % 2 === 0 });
    }
  },
  t_pfennig(B, s) {
    B.ao = (x, y, z) => misch(0.45, 1, glatt(0, 0.05, y));
    B.wind = () => 0;
    polster(B, s, {
      r: 0.21,
      h: 0.035,
      matte: 'pfe_matte',
      n: 9,
      zweig: 'min_blatt',
      zn: 26,
      zl: 0.02,
      bl: 'pfe_bluete',
      bn: 34,
      br: 0.0105,
    });
  },
  farn(B, s) {
    const { R, fein, g } = s;
    B.ao = (x, y, z) => misch(0.26, 1, glatt(0.02, 0.5, y * 0.8 + hypot(x, z) * 0.7));
    B.wind = wehen(0.8, 0.07);
    const n = round(17 * misch(1, fein, 0.55));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R.um(0, 0.25),
        u = (i + 0.5) / n,
        l = R.v(0.62, 0.86) * misch(0.3, 1, g),
        c = R() < s.gelb ? [1.8, 1.05, 0.45, 1] : wie(R, 0.13),
        ro = (1 - g) * 3.2; // still rolled up in spring
      B.blatt({
        p: [cos(a) * 0.03, 0, sin(a) * 0.03],
        d: richt(a, misch(1.42, 0.98, u)),
        l,
        b: l * 0.205,
        zelle: 'far_wedel',
        f: mal(c, 0.8),
        f1: c,
        seg: fein > 0.7 ? 6 : 3,
        bog: misch(0.75, 1.25, u) + ro,
        falte: fein > 0.7 ? 0.16 : 0,
        drall: R.um(0, 0.35),
        gl: 0.7,
      });
    }
  },
  funkie(B, s) {
    B.ao = aoVon(0.34, 0.9, 0.24);
    B.wind = wehen(0.5, 0.03);
    krone(B, s, {
      n: 36,
      el: [0.92, 1.5],
      stiel: [0.2, 0.3],
      l: [0.15, 0.23],
      b: 0.36,
      zelle: 'fun_blatt',
      sc: '#8aa35e',
      sd: 0.0038,
      neig: 0.6,
      mit: 0.6,
      bogen: 0.85,
      falte: 0.2,
      seg: 3,
      fuss: 0.05,
    });
    glockenstiele(B, s, { n: 6, h: 0.56, m: 11, l: 0.036, farbe: '#b9a3d2' });
  },
  elfenblume(B, s) {
    B.ao = aoVon(0.26, 0.9, 0.24);
    B.wind = wehen(0.3, 0.05);
    krone(B, s, {
      n: 78,
      el: [0.8, 1.52],
      stiel: [0.19, 0.21],
      l: [0.046, 0.064],
      b: 0.36,
      zelle: 'elf_blatt',
      sc: '#8a6a4c',
      sd: 0.001,
      neig: 0.6,
      bogen: 0.5,
      fuss: 0.12,
      f: () => (s.R() < 0.25 + s.gelb ? [1.55, 0.85, 0.75, 1] : wie(s.R, 0.14)),
    });
    const { R, fein } = s,
      n = round(16 * anteil(s) * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        P = bogen([cos(a) * 0.06, 0, sin(a) * 0.06], richt(a, 1.35), 0.28, 2, 0.3);
      B.band({ P, r: 0.0008, zelle: 'stiel', f: ton('#8a6a4c') });
      for (let j = 0; j < 4; j++) {
        const c = [0, 1, 2].map(k => misch(P[1][k], P[2][k], 0.3 + j * 0.23)),
          w = a + j * 2.2,
          N = norm([cos(w), -0.1, sin(w)]);
        B.teller({
          c: add3(c, N, 0.008),
          n: N,
          r: 0.0085,
          hoch: 0.2,
          zelle: 'elf_bluete',
          f: wie(R, 0.06),
          seg: 5,
          gl: 0.4,
        });
        if (!j) B.offen(add3(c, N, 0.01), N, 0.007);
      }
    }
  },
  astilbe(B, s) {
    B.ao = aoVon(0.7, 0.7, 0.24);
    B.wind = wehen(0.75, 0.07);
    krone(B, s, {
      n: 26,
      el: [0.5, 1.4],
      stiel: [0.12, 0.17],
      l: [0.15, 0.21],
      b: 0.46,
      zelle: 'asb_blatt',
      sc: '#7a5a42',
      sd: 0.002,
      neig: 0.6,
      bogen: 0.8,
      seg: 2,
    });
    const F = ['#d77aa0', '#e7a9bf', '#b83a5c'][s.v % 3];
    triebe(B, s, {
      n: 11,
      h: 0.52,
      fuss: 0.08,
      neig: 0.3,
      dick: 0.0022,
      sc: '#7d5a48',
      kopf: (P, a, i, w) => {
        const S = bogen(P[3], P.t, 0.2 * s.R.v(0.85, 1.15), 2, 0.15);
        B.band({
          P: S,
          r: [0.046, 0.05, 0.04],
          zelle: 'asb_feder',
          f:
            w === 'sa' || s.tr > 0.5
              ? ton('#8a5f42', s.R.v(0.85, 1.1))
              : w === 'kn'
                ? ton('#b9b07a')
                : ton(F, s.R.v(0.9, 1.12)),
          links: i % 2 === 0,
          gl: 0.5,
        });
        if (w === 'bl') B.offen(S[1], [cos(a), 0.5, sin(a)], 0.03);
      },
    });
  },
  salomonssiegel(B, s) {
    const { R, fein, g } = s;
    B.ao = aoVon(0.55, 0.6, 0.28);
    B.wind = wehen(0.6, 0.05);
    const n = round(11 * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R.um(0, 0.4),
        aus = [cos(a), 0, sin(a)],
        P = bogen([cos(a) * 0.06, 0, sin(a) * 0.06], richt(a, 1.42), 0.66 * R.v(0.8, 1.05) * misch(0.3, 1, g), 5, 1.05),
        side = norm(kreuz(aus, [0, 1, 0]));
      B.band({ P, r: [0.003, 0.0028, 0.0025, 0.0022, 0.0018, 0.0012], zelle: 'stiel', f: ton('#8fa866') });
      const m = fein > 0.7 ? 11 : 7;
      for (let j = 0; j < m; j++) {
        const t = misch(0.32, 0.99, j / (m - 1)) * 5,
          k = min(4, floor(t)),
          p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], t - k)),
          ax = norm([0, 1, 2].map(x => P[k + 1][x] - P[k][x])),
          sd = j % 2 ? 1 : -1,
          up = norm(kreuz(side, ax)),
          l = misch(0.12, 0.075, abs(j / m - 0.4));
        B.blatt({
          p,
          d: norm(add3(add3([0, 0, 0], side, sd), add3([0, 0, 0], ax, 0.75), 1)),
          n: up[1] > 0 ? up : [-up[0], -up[1], -up[2]],
          l,
          b: l * 0.26,
          zelle: 'ssi_blatt',
          f: gruen(s),
          seg: 2,
          bog: 0.45,
          gl: 0.8,
        });
        if (R() < s.bl && fein > 0.7 && j % 2 === 0)
          B.band({
            P: [add3(p, [0, -0.006, 0]), add3(p, [0, -0.026, 0])],
            r: 0.0052,
            zelle: 'glocke',
            f: ton('#eef0dc'),
            v: [1, 0],
          });
      }
    }
  },
  tulpe(B, s) {
    const { R, fein, g } = s,
      F = TULPEN[s.v % 3];
    B.ao = aoVon(0.4, 1.4, 0.36);
    B.wind = wehen(0.45, 0.05);
    const n = 3;
    for (let i = 0; i < n; i++) {
      const a = i * 2.1 + R(),
        o = [cos(a) * 0.045, 0, sin(a) * 0.045],
        h = 0.36 * R.v(0.88, 1.1) * misch(0.35, 1, g);
      for (let j = 0; j < 3; j++) {
        const w = a + j * 2.2,
          l = h * R.v(0.62, 0.82);
        B.blatt({
          p: add3(o, [cos(w) * 0.006, 0, sin(w) * 0.006]),
          d: richt(w, 1.2),
          l,
          b: l * R.v(0.1, 0.14),
          zelle: 'riemen',
          f: s.tr > 0.5 ? ton('#c2a468') : ton('#7f9c78', R.v(0.88, 1.05)),
          seg: fein > 0.7 ? 4 : 2,
          bog: R.v(0.5, 1.1),
          falte: fein > 0.7 ? 0.42 : 0,
          drall: R.um(0, 0.4),
          gl: 0.9,
        });
      }
      if (R() > anteil(s)) continue;
      const w = wahl(s),
        P = bogen(o, richt(a, 1.5), h, 3, R.um(0, 0.12)),
        off = w === 'kn' ? 0 : w === 'bl' ? R.v(0.25, 0.7) : 1.15,
        f = ton(F, R.v(0.92, 1.1)),
        gr = w === 'kn' ? 0.82 : 1;
      B.band({ P, r: [0.0034, 0.0032, 0.003, 0.003], zelle: 'stiel', f: ton('#8aa673') });
      if (w === 'sa') {
        B.kuppel({ c: P[3], n: P.t, r: 0.007, h: 0.028, zelle: 'stiel', f: ton('#9aa86c'), seg: 6, ringe: 3 });
        continue;
      }
      const N = P.t,
        x = norm(kreuz(N, [1, 0.1, 0])),
        z = kreuz(N, x);
      for (let j = 0; j < 6; j++) {
        const wi = (j / 6) * P2,
          d = [0, 1, 2].map(k => x[k] * cos(wi) + z[k] * sin(wi)),
          in_ = j % 2,
          e = misch(0.85, 1.05, off) * (in_ ? 0.92 : 1),
          dd = norm([0, 1, 2].map(k => d[k] * sin(e) + N[k] * cos(e))),
          nn = norm([0, 1, 2].map(k => d[k] * cos(e) - N[k] * sin(e)));
        // outside its back is what one sees: the picture on both sides, the bowl closing upwards
        B.blatt({
          p: add3(P[3], d, 0.002),
          d: dd,
          n: nn,
          l: 0.056 * gr,
          b: 0.021 * gr,
          zelle: 'tul_blatt',
          f: mal(f, 0.85),
          f1: f,
          seg: fein > 0.7 ? 4 : 2,
          bog: misch(1.5, 0.6, off),
          gl: 0.9,
        });
      }
      if (w === 'bl') B.offen(add3(P[3], N, 0.045), N, 0.014);
    }
  },
  narzisse(B, s) {
    const { R, fein, g } = s;
    B.ao = aoVon(0.36, 1.4, 0.34);
    B.wind = wehen(0.4, 0.07);
    schopf(B, s, {
      n: 15,
      l: 0.36,
      b: 0.0062,
      el: [1.2, 1.52],
      fuss: 0.045,
      bogen: 0.8,
      zelle: 'riemen',
      gruen: '#7c9c68',
      falte: 0.2,
    });
    const n = round(5 * anteil(s));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R(),
        w = wahl(s),
        P = bogen([cos(a) * 0.03, 0, sin(a) * 0.03], richt(a, 1.48), 0.35 * R.v(0.86, 1.08) * misch(0.35, 1, g), 3, 0),
        N = norm([cos(a), w === 'bl' ? 0.12 : 0.5, sin(a)]),
        H = bogen(P[3], norm(add3(P.t, N, 0.6)), 0.022, 1, 0.5);
      B.band({ P: [...P, H[1]], r: [0.0026, 0.0026, 0.0024, 0.0022, 0.0018], zelle: 'stiel', f: ton('#8aa668') });
      if (w === 'kn') {
        B.band({ P: [H[1], add3(H[1], N, 0.034)], r: 0.0075, zelle: 'ros_knospe', f: ton('#e0c23a') });
        continue;
      }
      if (w === 'sa') continue;
      const c = add3(H[1], N, 0.008),
        f = w === 'vb' ? [0.85, 0.68, 0.5, 1] : wie(R, 0.05);
      B.teller({
        c,
        n: N,
        r: 0.037,
        zelle: 'nar_stern',
        f,
        seg: fein > 0.7 ? 12 : 6,
        ringe:
          fein > 0.7
            ? [
                [0.55, -0.02],
                [1, 0.06],
              ]
            : null,
        w0: R() * 6,
        gl: 0.6,
      });
      // the trumpet: a ring of the unrolled picture
      const x = norm(kreuz(N, [0, 1, 0])),
        z = kreuz(N, x),
        m = fein > 0.7 ? 10 : 6,
        [u0, v0, u1, v1] = B.uv('nar_krone'),
        I0 = B.n;
      for (let j = 0; j <= m; j++) {
        const wi = (j / m) * P2,
          d = [0, 1, 2].map(k => x[k] * cos(wi) + z[k] * sin(wi));
        for (const [q, r, hh] of [
          [0, 0.0085, 0],
          [1, 0.0125, 0.024],
        ])
          B.ecke(
            [0, 1, 2].map(k => c[k] + d[k] * r + N[k] * hh),
            d,
            misch(u0, u1, j / m),
            misch(v0, v1, q),
            mal(f, q ? 1 : 0.8),
            0,
            0.6,
            1
          );
      }
      for (let j = 0; j < m; j++) {
        const q = I0 + j * 2;
        B.I.push(q, q + 2, q + 3, q, q + 3, q + 1);
      }
      B.teller({
        c: add3(c, N, 0.003),
        n: N,
        r: 0.0088,
        zelle: 'nar_stern',
        f: [0.62, 0.5, 0.35, 0.6],
        seg: 6,
        gl: 0.3,
      });
      if (w === 'bl') B.offen(add3(c, N, 0.024), N, 0.012);
    }
  },
};
// mint: shoots with crossed pairs of broad toothed leaves, lilac balls in the axils and at the end
export function minze(B, s, h, sc, n = 15) {
  triebe(B, s, {
    n,
    grob: 0.45,
    h,
    fuss: 0.12,
    neig: 0.42,
    dick: 0.0019,
    sc,
    blatt: {
      n: 6,
      l: 0.052,
      b: 0.0165,
      zelle: 'min_blatt',
      el: 0.4,
      bog: 0.5,
      paar: true,
      klein: 0.75,
      von: 0.12,
      bis: 0.96,
    },
    kopf: (P, a, i, w) => {
      const f = w === 'bl' ? wie(s.R, 0.1) : w === 'kn' ? [0.6, 0.9, 0.5, 1] : [0.55, 0.42, 0.28, 1];
      for (const [t, r] of [
        [0, 0.0115],
        [0.045, 0.009],
      ]) {
        const c = add3(P[3], P.t, -t);
        B.teller({
          c: add3(c, P.t, r * 0.6),
          n: P.t,
          r,
          zelle: 'min_kugel',
          f,
          seg: 7,
          ringe:
            s.fein > 0.7
              ? [
                  [0.75, -0.35],
                  [1, -0.95],
                ]
              : [[1, -0.8]],
          w0: i,
          gl: 0.4,
        });
      }
      if (w === 'bl') B.offen(add3(P[3], P.t, 0.01), P.t, 0.01);
    },
  });
}
// flowers hanging along bare stalks (plantain lily)
export function glockenstiele(B, s, o) {
  const { R, fein } = s,
    n = round(o.n * anteil(s) * misch(1, fein, 0.3));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + 0.5,
      w = wahl(s),
      P = bogen([cos(a) * 0.05, 0, sin(a) * 0.05], richt(a, 1.42), o.h * R.v(0.85, 1.08), 4, 0.2),
      dur = w === 'sa';
    B.band({ P, r: [0.0028, 0.0026, 0.0023, 0.0018, 0.001], zelle: 'stiel', f: ton(dur ? '#a08a5c' : '#8aa35e') });
    const m = fein > 0.7 ? o.m : round(o.m * 0.6);
    for (let j = 0; j < m; j++) {
      const t = misch(0.62, 0.99, j / m) * 4,
        k = min(3, floor(t)),
        p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], t - k)),
        wi = a + j * 2.39996,
        auf = (w === 'bl' || w === 'vb') && j / m < 0.72,
        d = norm([cos(wi), auf ? -0.55 : 0.4, sin(wi)]),
        l = auf ? o.l : o.l * 0.6 * (1 - 0.5 * (j / m));
      B.band({
        P: [p, add3(p, d, l)],
        r: l * (auf ? 0.29 : 0.2),
        zelle: 'glocke',
        f: dur ? ton('#8a7a4c') : ton(o.farbe, R.v(0.9, 1.08)),
        v: [1, 0],
      });
      if (auf && j < 3) B.offen(add3(p, d, l), d, 0.008);
    }
  }
}
// a low cushion: overlapping mats, sprigs that stand up out of them, flowers dotted over it
export function polster(B, s, o) {
  const { R, fein, g } = s,
    r = o.r * misch(0.6, 1, g),
    n = o.n;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      q = i ? sqrt(i / n) * 0.62 : 0,
      N = norm([cos(a) * q * 0.32, 1, sin(a) * q * 0.32]);
    B.teller({
      c: [cos(a) * q * r, o.h * (1 - q * q * 1.2) + 0.002 * i * 0.3, sin(a) * q * r],
      n: N,
      r: r * R.v(0.52, 0.66),
      zelle: o.matte,
      f: wie(R, 0.16),
      f1: wie(R, 0.12, 0.9),
      seg: fein > 0.7 ? 8 : 6,
      ringe: [
        [0.55, -0.03],
        [1, -(0.05 + (0.5 * o.h) / r)],
      ],
      w0: R() * 6,
      gl: 0.8,
    });
  }
  const m = round(o.zn * fein);
  for (let i = 0; i < m; i++) {
    const q = sqrt((i + 0.5) / m),
      a = i * 2.39996 + R.um(0, 0.4),
      l = o.zl * R.v(0.75, 1.25);
    B.blatt({
      p: [cos(a) * q * r * 0.98, o.h * (1 - q * q) * 0.9, sin(a) * q * r * 0.98],
      d: norm([cos(a) * q + R.um(0, 0.5), 1 - 0.6 * q, sin(a) * q + R.um(0, 0.5)]),
      n: [cos(a), 0.7, sin(a)],
      l,
      b: l * (o.zb ?? 0.32),
      zelle: o.zweig,
      f: wie(R, 0.15),
      seg: 1,
      drall: R.um(0, 0.8),
    });
  }
  const k = round(o.bn * s.bl * misch(1, fein, 0.55));
  for (let i = 0; i < k; i++) {
    const a = R() * P2,
      q = sqrt(R()) * 0.95,
      N = norm([cos(a) * q * 0.7 + R.um(0, 0.3), 1, sin(a) * q * 0.7 + R.um(0, 0.3)]),
      c = [cos(a) * q * r, o.h * (1 - q * q) + R.v(0.006, 0.016), sin(a) * q * r];
    B.teller({
      c,
      n: N,
      r: o.br * R.v(0.85, 1.15) * misch(1.25, 1, fein),
      hoch: o.bh ?? 0.25,
      zelle: o.bl,
      f: o.bf ? o.bf() : wie(R, 0.1),
      seg: 6,
      w0: R() * 6,
      gl: 0.5,
    });
    if (i < 16) B.offen(c, N, o.br * 0.8);
  }
}
const M = {
  t_iris: [0.95, 0.45],
  t_sumpfdotter: [0.3, 0.4],
  t_segge: [0.55, 0.6],
  t_kolben: [1.7, 0.45],
  t_schilf: [1.9, 0.5],
  t_weiderich: [1.1, 0.45],
  t_vergiss: [0.25, 0.35],
  t_minze: [0.35, 0.4],
  t_hechtkraut: [0.6, 0.4],
  t_tannenwedel: [0.3, 0.3],
  t_pfennig: [0.05, 0.45],
  farn: [0.7, 0.8],
  funkie: [0.5, 0.65],
  elfenblume: [0.3, 0.45],
  astilbe: [0.75, 0.5],
  salomonssiegel: [0.55, 0.5],
  tulpe: [0.4, 0.2],
  narzisse: [0.38, 0.2],
};
export const STAUDEN_D = Object.fromEntries(
  Object.entries(D).map(([k, bau]) => [k, { hoch: M[k][0], breit: M[k][1], bau }])
);
