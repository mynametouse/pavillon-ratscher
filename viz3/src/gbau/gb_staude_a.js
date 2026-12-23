// ===================== natur-stauden 2: the ten commonest of the beds, built the way they grow (STAUDEN_A, pure) =====================
// One entry a kind: hoch (m, full grown in bloom), breit (m), zellen – the pictures it needs, painted with GBSTAUDEKIT (a cell's scale stands beside
// it: pixels to the centimetre) –, bau(B, s) – the plant from its shoots: s = { R random numbers, g how far grown, bl the share of open flowers, kn of
// buds, vb of faded ones, sa seed heads, tr how dry, gelb yellow leaves, fein 1 near … 0.4 farther, farbe the colour of this plant's flowers }.
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
const { sin, cos, PI, min, max, sqrt, abs, round, pow, hypot } = Math,
  { Q, PROF, zahn, laub, blueh, glatte, hex, lin1, clamp, misch, glatt, norm, kreuz, dreh, richt, rausch, ATLAS } = K,
  P2 = 2 * PI;
// the tint that turns the pale neutral cells (stalks, petals of many colours: painted around #d2d2d2) into a colour
const NEUTRAL = lin1(0xd2 / 255);
export const ton = (h, f = 1, ao = 1) => {
  const c = hex(h);
  return [(lin1(c[0]) / NEUTRAL) * f, (lin1(c[1]) / NEUTRAL) * f, (lin1(c[2]) / NEUTRAL) * f, ao];
};
// a painted cell as it is, a little lighter or darker, warmer or cooler – no two leaves alike
export const wie = (R, d = 0.1, ao = 1) => {
  const f = 1 + (R() * 2 - 1) * d,
    w = (R() * 2 - 1) * d * 0.5;
  return [f * (1 + w), f, f * (1 - w), ao];
};
export const mal = (f, k, ao = null) => [f[0] * k, f[1] * k, f[2] * k, ao ?? f[3]];
// silver leaves under a blue sky: a little more green than a photo's values, or they look like stone
const gruener = f => [f[0] * 0.94, f[1] * 1.03, f[2] * 0.78, f[3]];
export const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// a direction bent towards the ground or the sky: a stalk from p, in direction d, long l, in n pieces, bog its bend (rad, + down)
export function bogen(p, d, l, n, bog) {
  const P = [p];
  let t = norm(d),
    s = norm(kreuz(t, [0, 1, 0]));
  if (hypot(...s) < 0.5) s = [1, 0, 0];
  let q = p;
  for (let i = 0; i < n; i++) {
    t = dreh(t, s, -bog / n / 2);
    q = add3(q, t, l / n);
    P.push(q);
    t = dreh(t, s, -bog / n / 2);
  }
  P.t = t;
  return P;
}
// the shade of a rounded bush: dark in its middle and at its foot, open at its rim
export const buschAO =
  (r, h, innen = 0.24) =>
  (x, y, z) => {
    const q = hypot(hypot(x, z) / r, max(0, y) / h);
    return misch(innen, 1, glatt(0.25, 1, q)) * misch(0.6, 1, glatt(0, 0.25, y / h));
  };
export const wehen =
  (h, k = 1) =>
  (x, y) =>
    k * pow(clamp(y / h, 0, 1.4), 1.6) * h;

// ------------------------------------------------ pictures several kinds share ------------------------------------------------
ATLAS.melde('stiel', 24, 192, Z => {
  // a stalk: pale, finely ribbed, short hairs in the light
  Z.blatt({
    x: 12,
    y: 0,
    l: 192,
    b: 11,
    prof: () => 1,
    far: (t, s, x, y) => {
      const h =
        0.86 -
        0.34 * s * s -
        0.06 * s +
        0.09 * (rausch(x * 0.55, y * 0.045) - 0.5) +
        0.05 * (rausch(x * 0.9, y * 0.3) - 0.5);
      Q[0] = h * 0.985;
      Q[1] = h;
      Q[2] = h * 0.965;
      Q[3] = 9 * sqrt(max(0, 1 - s * s));
    },
    d: 0.15,
    g: 0.4,
  });
});
ATLAS.melde('holz', 24, 128, Z => {
  Z.blatt({
    x: 12,
    y: 0,
    l: 128,
    b: 11,
    prof: () => 1,
    far: (t, s, x, y) => {
      const r = rausch(x * 0.4, y * 0.06) * 0.6 + rausch(x * 0.9, y * 0.35) * 0.4,
        h = 0.62 + 0.42 * r - 0.3 * s * s;
      Q[0] = h * 1.02;
      Q[1] = h * 0.96;
      Q[2] = h * 0.88;
      Q[3] = 8 * sqrt(max(0, 1 - s * s)) + r * 4;
    },
    d: 0,
    g: 0.15,
  });
});
// a two-lipped floret (mint family) at (x, y) looking in direction w: three lobes below, two above, a pale throat with dots
export function lippe(Z, R, x, y, w, r, c, c1, tief) {
  const f = blueh({ c0: tief, c1: c, c2: c1, n: 3, k: 0.1, uebergang: 0.5, s0: R() * 9 }),
    sch = [1, -1, 3, 0.3];
  for (const [a, l, b] of [
    [-0.42, 0.85, 0.42],
    [0.42, 0.85, 0.42],
    [PI - 0.95, 0.9, 0.4],
    [PI + 0.95, 0.9, 0.4],
    [PI, 1.15, 0.56],
  ])
    Z.blatt({ x, y, w: w + a, l: r * l, b: r * b, prof: PROF.zunge, far: f, d: 0.75, g: 0.3, z: 6, sch });
  Z.punkt(x, y, r * 0.24, { c: tief, licht: 0.2, d: 0.4, z: 5 });
}

// ------------------------------------------------ lavender ------------------------------------------------
// a leafy shoot (11 cm, 23 px/cm): narrow grey leaves in pairs, small ones in their axils
ATLAS.melde('lav_zweig', 128, 256, (Z, R) => {
  const stich = [];
  for (let i = 0; i <= 8; i++) stich.push([64 + 3 * sin(i * 0.7), 2 + i * 29]);
  Z.strich(stich, { b0: 3.4, b1: 1.8, c: '#77836a', c1: '#93a184' });
  const L = [];
  for (let i = 0; i < 12; i++) {
    const t = i / 11.4,
      y = 8 + t * 214;
    for (const s of [-1, 1]) {
      L.push([
        64 + 3 * sin(t * 5.6),
        y + R() * 5,
        s * misch(1.02, 0.3, t) * R.v(0.85, 1.12),
        misch(58, 34, t) * R.v(0.86, 1.1),
        misch(4.6, 3.3, t),
        t,
        s,
      ]);
      if (R() < 0.8)
        L.push([
          64 + 3 * sin(t * 5.6),
          y + 7,
          s * misch(0.6, 0.16, t) * R.v(0.7, 1.2),
          misch(30, 24, t) * R.v(0.8, 1.1),
          2.9,
          t - 0.08,
          s,
        ]);
    }
  }
  L.push([64, 214, 0.05, 40, 3.2, 1, 1], [64, 216, -0.12, 34, 3, 1, -1]);
  L.sort((a, b) => a[5] - b[5]);
  for (const [x, y, w, l, b, t, s] of L) {
    const h = R.v(-0.5, 0.5);
    Z.blatt({
      x,
      y,
      w,
      l,
      b,
      bieg: -s * R.v(0.02, 0.2),
      prof: PROF.lineal,
      far: laub({
        c0: t < 0.4 ? '#6d7b62' : '#7f8e74',
        c1: h > 0.2 ? '#aab79d' : '#9aa88c',
        ader: '#66745a',
        k: 0.35,
        n: 1,
        w: 0.02,
        rib: 0.16,
        rand: '#b9c4ad',
        fleck: 0.18,
        falte: 0.12,
        hoch: 1.2,
        s0: h * 7,
      }),
      d: 0.35,
      g: 0.3,
      z: t * 14,
      sch: [2, -3, 5, 0.42],
    });
  }
});
// a spike (7 cm, 36 px/cm): a lone whorl, then whorl on whorl; w: 0 buds … 1 open, trocken: seed time
const lavAehre =
  (offen, trocken = false) =>
  (Z, R) => {
    Z.strich(
      [
        [32, 0],
        [32.5, 120],
        [32, 236],
      ],
      { b0: 2.5, b1: 1.8, c: trocken ? '#a89a7c' : '#8d9c78', c1: trocken ? '#9b8d74' : '#7c7a90' }
    );
    const wirbel = [0.13, 0.33, 0.43, 0.53, 0.625, 0.715, 0.8, 0.875, 0.935];
    wirbel.forEach((t, k) => {
      const y = t * 244,
        gr = k === 0 ? 0.82 : 1 - 0.42 * pow(max(0, t - 0.55) / 0.45, 1.5),
        n = k > 7 ? 5 : 7,
        L = [];
      for (let i = 0; i < n; i++) {
        const u = (i / (n - 1)) * 2 - 1;
        L.push([u, abs(u)]);
      }
      L.sort((a, b) => b[1] - a[1]);
      for (const [u] of L) {
        const w = u * 1.12 + R.um(0, 0.1),
          l = 25 * gr * R.v(0.9, 1.1) * (1 - 0.12 * abs(u)),
          dunk = R.v(-0.5, 0.5);
        Z.blatt({
          x: 32 + u * 3.5,
          y: y - 5,
          w,
          l,
          b: 5.6 * gr,
          prof: t2 => pow(sin(PI * pow(t2 * 0.86 + 0.1, 0.9)), 0.6),
          far: (t2, s, X, Y) => {
            // the calyx: ribbed, felted, violet towards its mouth
            const A = hex(trocken ? '#8b7f68' : '#5d5684'),
              B = hex(trocken ? '#a5977c' : dunk > 0.1 ? '#6f5ea2' : '#7b6aae'),
              rip = cos(s * 7.5),
              h = 1 + 0.13 * rip - 0.24 * s * s + 0.16 * (rausch(X * 0.8, Y * 0.8) - 0.5) + dunk * 0.14;
            for (let j = 0; j < 3; j++) Q[j] = clamp(misch(A[j], B[j], t2) * h, 0, 1);
            Q[3] = 5 * sqrt(max(0, 1 - s * s)) + rip * 0.6;
          },
          d: 0.25,
          g: 0.25,
          z: 8 + (1 - abs(u)) * 8,
          sch: [1, -3, 4, 0.42],
        });
        if (!trocken && R() < offen) {
          const e = l * R.v(0.92, 1.06);
          lippe(
            Z,
            R,
            32 + u * 3.5 + sin(w) * e,
            y - 5 + cos(w) * e,
            w * 0.8 + R.um(0, 0.5),
            R.v(6.4, 8.4) * (0.8 + 0.2 * gr),
            '#8b7bd2',
            '#b3a7ea',
            '#5a4796'
          );
        }
      }
    });
  };
ATLAS.melde('lav_bluete', 64, 256, lavAehre(0.62));
ATLAS.melde('lav_bluete2', 64, 256, lavAehre(0.36));
ATLAS.melde('lav_knospe', 64, 256, lavAehre(0));
ATLAS.melde('lav_samen', 64, 256, lavAehre(0, true));

function lavendel(B, s) {
  const { R, fein } = s,
    r = 0.235,
    h = 0.27;
  B.ao = buschAO(r, h, 0.2);
  B.wind = (x, y) => (y > h * 0.9 ? 0.25 * (y - h * 0.9) : 0.02 * y);
  // the wooden foot
  for (let i = 0; i < 6 * fein; i++) {
    const a = R() * P2,
      P = bogen([0, -0.01, 0], richt(a, R.v(0.5, 1.1)), 0.11, 2, -0.3);
    B.band({ P, r: [0.005, 0.003], zelle: 'holz', f: ton('#8a7a66') });
  }
  // the shoots: their tips lie on a flat dome
  const n = round(150 * fein),
    gr = 1 / sqrt(fein);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.4),
      u = (i + 0.5) / n,
      el = misch(1.5, 0.12, pow(u, 0.62)) + R.um(0, 0.1),
      d = richt(a, el),
      l = R.v(0.1, 0.13) * misch(1, gr, 0.6),
      rr = R.v(0.88, 1.08),
      tip = [d[0] * r * rr, 0.02 + d[1] * h * rr, d[2] * r * rr],
      // a shoot grows out and turns up to the light
      dd = norm(add3(d, [0, 0.42, 0])),
      p = add3(tip, dd, -l);
    p[1] = max(p[1], 0.005);
    if (i % 3 === 0)
      B.band({
        P: [[d[0] * 0.03, 0, d[2] * 0.03], add3(p, dd, l * 0.1)],
        r: 0.0018,
        zelle: 'stiel',
        f: ton('#75715c', 0.6),
      });
    B.blatt({
      p,
      d: norm(add3(dd, [0, -0.12, 0])),
      n: norm(add3([0, 1, 0], d, 0.3)),
      l,
      b: 0.0265 * gr,
      zelle: 'lav_zweig',
      f: gruener(wie(R, 0.1, 0.8)),
      f1: gruener(wie(R, 0.12, 1.05)),
      seg: 1,
      bog: -0.3,
      drall: R.um(0, 1.2),
    });
  }
  // the spikes on their bare stalks, leaning out
  const ns = round(88 * min(1, s.bl + s.kn + s.vb + s.sa) * misch(1, fein, 0.6));
  for (let i = 0; i < ns; i++) {
    const a = i * 2.39996 + R.um(0, 0.5),
      u = sqrt((i + 0.5) / ns),
      el = misch(1.52, 0.72, u) + R.um(0, 0.1),
      d = richt(a, el),
      p = [d[0] * r * 0.66, 0.02 + d[1] * h * 0.72, d[2] * r * 0.66],
      l = R.v(0.2, 0.29) * misch(1, 0.92, u),
      P = bogen(p, d, l, 2, R.um(-0.1, 0.22)),
      x = R() * (s.bl + s.kn + s.vb + s.sa),
      art = x < s.bl ? (R() < 0.55 ? 'lav_bluete' : 'lav_bluete2') : x < s.bl + s.kn ? 'lav_knospe' : 'lav_samen',
      c = art === 'lav_samen' ? ton('#a3987a') : ton('#8fa079'),
      la = R.v(0.058, 0.076),
      Q1 = bogen(P[2], P.t, la, 1, 0.1);
    B.band({ P, r: [0.0011, 0.0009], zelle: 'stiel', f: [mal(c, 0.8), mal(c, 0.95), c] });
    B.band({ P: Q1, r: 0.0088 * misch(1, gr, 0.4), zelle: art, f: wie(R, 0.12), links: R() < 0.5, du: 1 });
    if (art[4] === 'b') B.offen(add3(P[2], P.t, la * 0.6), add3(P.t, [cos(a), 0.4, sin(a)], 1.4), 0.008);
  }
}

// ------------------------------------------------ purple coneflower ------------------------------------------------
ATLAS.melde('ech_blatt', 112, 256, (Z, R) => {
  Z.strich(
    [
      [56, 0],
      [56, 60],
    ],
    { b0: 3.4, b1: 3, c: '#7c9058' }
  );
  Z.blatt({
    x: 56,
    y: 22,
    l: 230,
    b: 44,
    bieg: 0.03,
    prof: t => pow(sin(PI * pow(t, 0.62)), 0.95),
    zahn: zahn(6, 0.09),
    far: laub({
      c0: '#46612e',
      c1: '#4f6d35',
      ader: '#93a873',
      n: 4.2,
      auf: 0.72,
      bog: 0.1,
      k: 0.62,
      w: 0.09,
      rib: 0.07,
      fleck: 0.3,
      rand: '#5d7a40',
      hoch: 1.5,
      s0: R() * 5,
      netz: 0.12,
    }),
    d: 0.42,
    g: 0.32,
  });
});
ATLAS.melde('ech_strahl', 72, 224, (Z, R) => {
  Z.blatt({
    x: 36,
    y: 1,
    l: 220,
    b: 31,
    prof: t => min(1, 0.36 + pow(t, 0.7) * 0.95) * pow(max(0, 1 - pow(t, 9)), 0.5),
    kerbe: s => 0.035 * pow(abs(cos(s * 4.2)), 5) + 0.02 * s * s,
    far: (t, s, x, y) => {
      // ray florets: rose, darker at the foot, paler to the tip, two folds and many fine lines along them
      const A = hex('#a53d76'),
        C = hex('#c96a9f'),
        E = hex('#dd9cc0'),
        l = (rausch(s * 9 + 3, t * 2.2) - 0.5) * 0.24,
        f = cos(s * 6.6),
        h = 1 + l + 0.09 * f - 0.1 * pow(abs(s), 6) + 0.1 * (rausch(x * 0.05, y * 0.03) - 0.5);
      for (let j = 0; j < 3; j++)
        Q[j] = clamp(misch(misch(A[j], C[j], glatt(0, 0.35, t)), E[j], glatt(0.55, 1, t) * 0.75) * h, 0, 1);
      Q[3] = f * 2.6 + l * 5;
    },
    d: 0.8,
    g: 0.25,
  });
});
// the cone from above: chaff in spirals, orange tips over a dark ground, a ring of pollen where it blooms just now
const kegelBild = (tief, mitte, spitz, gruen, pollen) => (Z, R) => {
  const m = Z.w / 2,
    n = 260;
  Z.rund({ x: m, y: m, r: m - 1, far: glatte(tief, 0.2), d: 0, g: 0.2 });
  for (let i = n; i > 0; i--) {
    const q = sqrt(i / n),
      a = i * 2.39996,
      r = q * (m - 7),
      x = m + cos(a) * r,
      y = m + sin(a) * r,
      w = PI / 2 - a,
      l = misch(5, 13, q),
      jung = glatt(0.36, 0.1, q);
    Z.blatt({
      x: x - sin(w) * l * 0.4,
      y: y - cos(w) * l * 0.4,
      w,
      l,
      b: misch(2.4, 3.5, q),
      prof: PROF.lanz,
      far: (t, s) => {
        const A = hex(mitte),
          C = hex(spitz),
          G = hex(gruen);
        for (let j = 0; j < 3; j++)
          Q[j] = clamp(
            misch(misch(A[j], C[j], glatt(0.25, 0.8, t)), G[j], jung * 0.8) *
              (1 - 0.25 * s * s) *
              (0.9 + 0.2 * T1[i & 63]),
            0,
            1
          );
        Q[3] = t * 7;
      },
      d: 0.1,
      g: 0.45,
      z: 10 * (1 - q),
      sch: [1.5, -1.5, 3, 0.45],
    });
    if (pollen && q > pollen - 0.09 && q < pollen + 0.05 && R() < 0.75)
      Z.punkt(x + R.um(0, 3), y + R.um(0, 3), R.v(1.3, 2.2), { c: '#f0cf52', licht: 0.3, z: 12 });
  }
};
const T1 = Array.from({ length: 64 }, (_, i) => (sin(i * 127.1) * 43758.5453) % 1).map(v => abs(v));
ATLAS.melde('ech_kegel', 160, 160, kegelBild('#3a1c14', '#8a3f1e', '#ec9a45', '#8f9a3e', 0.78));
ATLAS.melde('ech_samen', 128, 128, kegelBild('#17100c', '#2d211a', '#5a4636', '#33261c', 0));
// … and from the side: the spines that stand out of its outline
const stachel = (c0, c1) => (Z, R) => {
  const m = Z.w / 2;
  for (let i = 0; i < 90; i++) {
    const a = misch(-1.75, 1.75, R()),
      r = R.v(0.5, 0.78),
      x = m + sin(a) * m * r,
      y = 14 + cos(a) * (Z.h - 26) * r;
    Z.blatt({
      x,
      y,
      w: a * 0.85,
      l: R.v(14, 20),
      b: 2.4,
      prof: PROF.lanz,
      far: blueh({ c0: c0, c1, c2: c1, k: 0.1 }),
      d: 0.1,
      g: 0.4,
      z: 4,
    });
  }
};
ATLAS.melde('ech_stachel', 128, 112, stachel('#7a3519', '#f0a24c'));
ATLAS.melde('ech_stachel_sa', 128, 112, stachel('#1c130e', '#4c3a2c'));

function korbblume(B, o) {
  // a composite flower at c facing n: rays (their number, length, breadth, how far they hang), cone
  const {
      c,
      n,
      R,
      fein,
      strahlen,
      l,
      b,
      haengt,
      zelle,
      zs,
      kegel,
      stachelZ,
      kr,
      kh,
      f,
      fk = [1, 1, 1, 1],
      bog = 0.5,
      jung = 0,
    } = o,
    N = norm(n),
    a = norm(abs(N[1]) < 0.95 ? kreuz(N, [0, 1, 0]) : [1, 0, 0]),
    e = kreuz(N, a),
    m = fein > 0.7 ? strahlen : round(strahlen * 0.62),
    br = fein > 0.7 ? b : b * 1.5;
  if (zelle)
    for (let i = 0; i < m; i++) {
      const w = ((i + R.um(0, 0.22)) / m) * P2,
        d = [0, 1, 2].map(j => a[j] * cos(w) + e[j] * sin(w)),
        ne = haengt + R.um(0, 0.12) - jung * 1.1,
        dd = norm([0, 1, 2].map(j => d[j] * cos(ne) - N[j] * sin(ne))),
        nn = norm([0, 1, 2].map(j => N[j] * cos(ne) + d[j] * sin(ne)));
      B.blatt({
        p: add3(add3(c, d, kr * 0.72), N, kh * 0.06 + R.um(0, 0.0012)),
        d: dd,
        n: nn,
        l: l * R.v(0.9, 1.06) * (1 - jung * 0.35),
        b: br * R.v(0.9, 1.08),
        zelle,
        f: mal(f, R.v(0.9, 1.08), 0.86),
        f1: mal(f, R.v(0.94, 1.1), 1),
        seg: fein > 0.7 ? (o.seg ?? 2) : 1,
        falte: 0,
        bog: bog * R.v(0.7, 1.3),
        drall: R.um(0, 0.25),
        gl: 0.8,
      });
    }
  B.kuppel({
    c,
    n: N,
    r: kr,
    h: kh,
    zelle: kegel,
    f: fk,
    seg: fein > 0.7 ? 9 : 6,
    ringe: fein > 0.7 ? 3 : 2,
    tief: 0.35,
    w0: R() * 6,
  });
  if (stachelZ && fein > 0.7)
    for (let i = 0; i < 3; i++) {
      const w = (i / 3) * PI + 0.3,
        q = [0, 1, 2].map(j => a[j] * cos(w) + e[j] * sin(w));
      B.blatt({ p: add3(c, N, -kh * 0.12), d: N, n: q, l: kh * 1.28, b: kr * 1.16, zelle: stachelZ, f: fk, gl: 0.8 });
    }
}
// the leaves of a stalk along its points: one after the other round it
function stielblaetter(B, P, o) {
  const { R, n, von, bis, l, b, zelle, f, el = 0.5, bog = 0.6, falte = 0.3, seg = 2, klein = 0.5, paar = false } = o;
  for (let i = 0; i < n; i++) {
    const t = misch(von, bis, n > 1 ? i / (n - 1) : 0.5) + R.um(0, 0.02),
      m = P.length - 1,
      j = min(m - 1, Math.floor(t * m)),
      q = t * m - j,
      p = [0, 1, 2].map(k => misch(P[j][k], P[j + 1][k], q)),
      ax = norm([0, 1, 2].map(k => P[j + 1][k] - P[j][k])),
      gr = misch(1, klein, i / max(1, n - 1)) * R.v(0.85, 1.1);
    for (const s of paar ? [0, PI] : [0]) {
      const a = (paar ? i * 1.571 : i * 2.39996) + s + (o.a0 ?? 0),
        side = norm(add3([cos(a), 0, sin(a)], ax, -(cos(a) * ax[0] + sin(a) * ax[2]))),
        e2 = el + R.um(0, 0.14),
        d = norm([0, 1, 2].map(k => side[k] * cos(e2) + ax[k] * sin(e2)));
      B.blatt({
        p,
        d,
        n: ax,
        l: l * gr,
        b: b * gr,
        zelle,
        f: typeof f === 'function' ? f() : f,
        seg,
        falte,
        bog: bog * R.v(0.6, 1.4),
        drall: R.um(0, 0.4),
        gl: o.gl ?? 1,
        du: o.du ?? 1,
      });
    }
  }
}
export { korbblume, stielblaetter };

function sonnenhutRot(B, s) {
  const { R, fein, g } = s,
    h = 0.86;
  B.ao = (x, y, z) => misch(0.3, 1, glatt(0, 0.5, y / h + hypot(x, z) * 1.2));
  B.wind = wehen(h, 0.1);
  const gruen = () => wie(R, 0.14),
    welk = () => (R() < s.gelb ? [1.7, 1.15, 0.5, 1] : gruen());
  // the leaves at the foot, long stalked
  const nb = round(17 * (0.4 + 0.6 * fein) * (1 - s.tr));
  for (let i = 0; i < nb; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      el = R.v(0.5, 1.15),
      l = R.v(0.15, 0.24) * g,
      st = R.v(0.05, 0.11) * g,
      p0 = [cos(a) * 0.03, 0, sin(a) * 0.03],
      P = bogen(p0, richt(a, el), st, 1, 0.1);
    B.band({ P, r: 0.0022, zelle: 'stiel', f: ton('#7d9158') });
    B.blatt({
      p: P[1],
      d: P.t,
      n: [0, 1, 0],
      l,
      b: l * 0.23,
      zelle: 'ech_blatt',
      f: welk(),
      seg: fein > 0.7 ? 3 : 2,
      falte: 0.32,
      bog: R.v(0.6, 1.3),
      drall: R.um(0, 0.4),
    });
  }
  // the stalks, each with a head
  const n = round(8 * misch(1, fein, 0.3));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + 0.6,
      u = sqrt((i + 0.4) / n),
      l = h * R.v(0.78, 1.02) * g,
      d = richt(a, 1.5 - u * 0.2),
      P = bogen([cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u], d, l, 3, R.um(0.02, 0.16)),
      c = s.tr > 0.5 ? ton('#7b6247') : ton(i % 2 ? '#6c7f45' : '#6f6a46'),
      x = R() * (s.bl + s.kn + s.vb + s.sa || 1);
    B.band({ P, r: [0.0032, 0.0029, 0.0026, 0.0024], zelle: 'stiel', f: [mal(c, 0.7), c, c, c] });
    if (s.tr < 0.8)
      stielblaetter(B, P, {
        R,
        n: fein > 0.7 ? 5 : 4,
        von: 0.14,
        bis: 0.72,
        l: 0.145 * g,
        b: 0.03 * g,
        zelle: 'ech_blatt',
        f: welk,
        el: 0.5,
        bog: 0.9,
        a0: R() * 6,
        seg: 2,
      });
    if (!(s.bl + s.kn + s.vb + s.sa)) continue;
    const kopf = P[3],
      nn = norm(add3(P.t, [R.um(0, 0.3), 0.55, R.um(0, 0.3)]));
    if (x < s.bl + s.vb) {
      const alt = x > s.bl;
      korbblume(B, {
        c: kopf,
        n: nn,
        R,
        fein,
        strahlen: round(R.v(13, 17)),
        l: R.v(0.039, 0.047),
        b: 0.0066,
        haengt: alt ? 1.05 : R.v(0.18, 0.62),
        bog: 0.55,
        zelle: 'ech_strahl',
        kegel: 'ech_kegel',
        stachelZ: 'ech_stachel',
        kr: 0.0165,
        kh: R.v(0.015, 0.021),
        f: alt ? [0.8, 0.62, 0.66, 1] : wie(R, 0.1),
      });
      if (!alt) B.offen(add3(kopf, nn, 0.018), nn, 0.017);
    } else if (x < s.bl + s.vb + s.kn)
      korbblume(B, {
        c: kopf,
        n: nn,
        R,
        fein,
        strahlen: 12,
        l: 0.02,
        b: 0.004,
        haengt: -0.6,
        bog: -0.3,
        zelle: 'ech_strahl',
        kegel: 'ech_kegel',
        stachelZ: 'ech_stachel',
        kr: 0.012,
        kh: 0.011,
        f: [0.75, 1.05, 0.7, 1],
        fk: [0.7, 1.05, 0.7, 1],
      });
    else
      korbblume(B, {
        c: kopf,
        n: nn,
        R,
        fein,
        strahlen: 0,
        zelle: null,
        kegel: 'ech_samen',
        stachelZ: 'ech_stachel_sa',
        kr: 0.0155,
        kh: 0.019,
        f: [1, 1, 1, 1],
      });
  }
}

// ------------------------------------------------ lady's mantle ------------------------------------------------
ATLAS.melde(
  'alc_blatt',
  256,
  256,
  (Z, R) => {
    // a round leaf folded like a fan: nine shallow lobes, fine teeth with a pale rim, soft hairs, a sinus where the stalk comes in
    const lappen = 9,
      mitte = 3.0 / lappen; // half the angle of the leaf's fan per lobe (rad)
    Z.rund({
      x: 128,
      y: 112,
      r: 126,
      R: f => {
        const a = abs(f);
        if (a > 2.98) return 0.1;
        const q = f / (2 * mitte) + 0.5,
          u = abs(q - Math.floor(q) - 0.5) * 2, // 0 in the middle of a lobe, 1 between two
          z = abs((f * 23) % 1);
        return (
          (0.9 + 0.1 * (1 - u * u) - 0.05 * u * u * u) *
          (1 - 0.035 * z) *
          (a > 2.6 ? misch(1, 0.72, (a - 2.6) / 0.38) : 1) *
          (1 - 0.06 * glatt(1.2, 2.6, a))
        );
      },
      far: (q, f, x, y) => {
        const p = f / (2 * mitte) + 0.5,
          u = p - Math.floor(p) - 0.5,
          au = abs(u) * 2,
          ader = 1 - glatt(0.02, 0.1 - 0.05 * q, au * max(0.12, q)),
          // side veins of every lobe
          ph = q * 7 - au * 1.5,
          n2 = (1 - glatt(0, 0.2, abs(ph - Math.floor(ph) - 0.5))) * glatt(0.25, 0.5, q) * (1 - au * 0.6),
          A = hex('#5f7c42'),
          C = hex('#7f9b5b'),
          V = hex('#b4c68e'),
          m = rausch(x * 0.04, y * 0.04) - 0.5,
          falt = 1 - au, // the fold: high on the vein, low between the lobes
          h = 1 + 0.16 * m + (u > 0 ? 0.07 : -0.07) + 0.1 * (falt - 0.5) + 0.07 * (rausch(x * 0.7, y * 0.7) - 0.5);
        for (let j = 0; j < 3; j++) {
          let c = misch(A[j], C[j], q * q) * h;
          c += (V[j] - c) * max(ader * 0.62, n2 * 0.3);
          c += (V[j] - c) * glatt(0.955, 1, q) * 0.7;
          Q[j] = clamp(c, 0, 1);
        }
        Q[3] = falt * 16 * min(1, q * 2) - ader * 2.5;
      },
      d: 0.5,
      g: 0.22,
    });
    // drops that gather on it
    for (let i = 0; i < 7; i++) {
      const a = R.um(0, 2.4),
        q = R.v(0.1, 0.8) * 110;
      Z.punkt(128 + sin(a) * q, 112 + cos(a) * q, R.v(1.6, 3.6), {
        c: '#9db37c',
        c1: '#6f8a50',
        licht: 1.1,
        g: 1,
        z: 8,
        hoch: 2,
      });
    }
  },
  0.8
);
ATLAS.melde('alc_bluete', 224, 224, (Z, R) => {
  // a loose cloud of tiny yellow-green stars on forked stalks
  const enden = [];
  const zweig = (x, y, w, l, n) => {
    const P = [[x, y]];
    let a = w;
    for (let i = 1; i <= 3; i++) {
      a += R.um(0, 0.14);
      P.push([P[i - 1][0] + (sin(a) * l) / 3, P[i - 1][1] + (cos(a) * l) / 3]);
    }
    Z.strich(P, { b0: 1.1 + n * 0.45, b1: 0.9 + n * 0.3, c: '#93a657', c1: '#a9b85e', sch: [1, -2, 3, 0.25] });
    const e = P[3];
    if (n > 0)
      for (const s of n > 1 ? [-0.62, 0, 0.62] : [-0.7, 0.05, 0.75])
        zweig(e[0], e[1], a + s + R.um(0, 0.16), l * R.v(0.5, 0.72), n - 1);
    else enden.push([e[0], e[1], a]);
    if (n > 0 && R() < 0.8) enden.push([P[2][0] + R.um(0, 7), P[2][1] + R.um(0, 7), a]);
  };
  zweig(112, 2, 0, 74, 3);
  for (const [x, y] of enden)
    for (let k = 0; k < 3; k++) {
      const X = clamp(x + R.um(0, 9), 7, 217),
        Y = clamp(y + R.um(0, 9), 7, 217),
        w0 = R() * 6,
        r = R.v(4.4, 6.2),
        hell = R();
      for (let i = 0; i < 8; i++)
        Z.blatt({
          x: X,
          y: Y,
          w: w0 + (i / 8) * P2,
          l: i % 2 ? r * 0.66 : r,
          b: r * 0.24,
          prof: PROF.lanz,
          far: blueh({ c0: '#8f9c33', c1: hell > 0.4 ? '#c6cc58' : '#b3bd4b', c2: '#d9dd7c', k: 0.06 }),
          d: 0.6,
          g: 0.3,
          z: 5,
          sch: i ? null : [1, -2, 4, 0.3],
        });
      Z.punkt(X, Y, r * 0.24, { c: '#8f9130', licht: 0.6, z: 6 });
    }
});
function frauenmantel(B, s) {
  const { R, fein, g } = s,
    h = 0.24;
  B.ao = (x, y, z) => misch(0.2, 1, glatt(0.02, 0.2, y + hypot(x, z) * 0.2));
  B.wind = wehen(0.4, 0.09);
  const n = round(34 * misch(1, fein, 0.5) * (0.5 + 0.5 * g));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      u = sqrt((i + 0.6) / n),
      el = misch(1.5, 0.52, u) + R.um(0, 0.1),
      l = misch(0.17, 0.22, u) * R.v(0.85, 1.1) * g,
      P = bogen([cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u], richt(a, el), l, 2, 0.3),
      r = R.v(0.042, 0.062) * g * misch(0.9, 1.1, u) * (fein > 0.7 ? 1 : 1.12),
      aus = norm([cos(a) * u, 0, sin(a) * u]),
      nn = norm(add3([0, 1, 0], aus, R.v(0.12, 0.6))),
      gelb = R() < s.gelb,
      f = gelb ? [1.65, 1.2, 0.55, 1] : wie(R, 0.13);
    B.band({ P, r: 0.0012, zelle: 'stiel', f: ton('#8ea062') });
    // the leaf: a shallow funnel of nine folds – near a dish with a waved rim, its middle where the stalk ends
    const [u0, v0, u1, v1] = B.uv('alc_blatt'),
      seg = fein > 0.7 ? 18 : 9,
      A = norm(kreuz(nn, aus[0] || aus[2] ? kreuz(aus, [0, 1, 0]) : [0, 0, 1])),
      D = norm(kreuz(A, nn)),
      M = B.ecke(P[2], nn, misch(u0, u1, 0.5), misch(v0, v1, 112 / 256), mal(f, 0.9), 0, 0.7, 1),
      I0 = B.n;
    for (let j = 0; j <= seg; j++) {
      const w = misch(-2.98, 2.98, j / seg),
        rf = fein > 0.7 ? (j % 2 ? 1 : 0.94) : 0.98,
        hh = 0.2 + (fein > 0.7 ? (j % 2 ? 0.1 : -0.05) : 0),
        dir = [0, 1, 2].map(k => A[k] * cos(w) + D[k] * sin(w)),
        tang = [0, 1, 2].map(k => -A[k] * sin(w) + D[k] * cos(w)),
        kipp = fein > 0.7 ? (j % 2 ? 0 : 0) : 0,
        p = [0, 1, 2].map(k => P[2][k] + dir[k] * r * rf + nn[k] * r * hh);
      p[1] = max(p[1], 0.012);
      B.ecke(
        p,
        norm([0, 1, 2].map(k => nn[k] - dir[k] * 0.24 + tang[k] * kipp)),
        misch(u0, u1, 0.5 + (sin(w) * rf * 126) / 256),
        misch(v0, v1, (112 + cos(w) * rf * 126) / 256),
        f,
        0,
        0.7,
        1
      );
    }
    for (let j = 0; j < seg; j++) B.I.push(M, I0 + j + 1, I0 + j);
  }
  const nb = round(20 * (s.bl + s.vb + s.kn) * misch(1, fein, 0.4));
  for (let i = 0; i < nb; i++) {
    const a = i * 2.39996 + 1,
      u = sqrt((i + 0.5) / nb),
      P = bogen([cos(a) * 0.04, 0.05, sin(a) * 0.04], richt(a, misch(1.4, 0.75, u)), R.v(0.2, 0.28), 2, 0.5),
      w = s.vb > s.bl ? [0.95, 0.72, 0.6, 1] : s.kn > s.bl ? [0.72, 0.95, 0.8, 1] : wie(R, 0.1),
      l = R.v(0.085, 0.115);
    B.band({ P, r: 0.0011, zelle: 'stiel', f: ton('#9aac5f') });
    for (const q of fein > 0.7 ? [0, 1.57] : [0.4])
      B.blatt({
        p: add3(P[2], P.t, -0.012),
        d: P.t,
        n: dreh(norm(kreuz(P.t, [cos(a + 1.6), 0.1, sin(a + 1.6)])), P.t, q),
        l,
        b: l * 0.5,
        zelle: 'alc_bluete',
        f: w,
        f1: w,
        seg: 1,
        bog: 0.2,
        gl: 0.6,
      });
    B.offen(add3(P[2], P.t, 0.05), [0, 1, 0], 0.02);
  }
}

export const STAUDEN_A = {
  lavendel: {
    hoch: 0.52,
    breit: 0.56,
    zellen: ['lav_zweig', 'lav_bluete', 'lav_bluete2', 'lav_knospe', 'lav_samen', 'stiel', 'holz'],
    bau: lavendel,
  },
  sonnenhut_rot: {
    hoch: 0.86,
    breit: 0.45,
    zellen: ['ech_blatt', 'ech_strahl', 'ech_kegel', 'ech_samen', 'ech_stachel', 'ech_stachel_sa', 'stiel'],
    bau: sonnenhutRot,
  },
  frauenmantel: { hoch: 0.36, breit: 0.55, zellen: ['alc_blatt', 'alc_bluete', 'stiel'], bau: frauenmantel },
};
