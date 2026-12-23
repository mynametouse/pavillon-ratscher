// ===================== natur-stauden 11: the rest of the free beds – peony, day lily, phlox, yarrow, poppies … (STAUDEN_E, pure) =====================
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { ton, wie, mal, add3, bogen, wehen } from './gb_staude_a.js';
import { wahl } from './gb_staude_b.js';
import { krone, schopf, triebe, polster } from './gb_staude_d.js';
const { sin, cos, PI, min, max, sqrt, abs, round, pow, hypot } = Math,
  { Q, PROF, zahn, laub, blueh, clamp, misch, glatt, norm, kreuz, richt, rausch, hex, ATLAS } = K,
  P2 = 2 * PI;
const anteil = s => min(1, s.bl + s.kn + s.vb + s.sa),
  gruen = (s, d = 0.14) => (s.R() < s.gelb ? [1.65, 1.15, 0.5, 1] : wie(s.R, d)),
  aoVon =
    (h, k = 0.8, tief = 0.24) =>
    (x, y, z) =>
      misch(tief, 1, glatt(0, 0.6, y / h + hypot(x, z) * k));

// ------------------------------------------------ pictures ------------------------------------------------
// a leaf put together from leaflets: parts [x, y, direction, length, half breadth share]
const teilig = (name, w, h, stiele, teile, o) =>
  ATLAS.melde(name, w, h, (Z, R) => {
    for (const [P, b] of stiele) Z.strich(P, { b0: b, b1: b * 0.7, c: o.sc, c1: o.sc1 || o.sc });
    teile.forEach(([x, y, wi, l, b], i) =>
      Z.blatt({
        x,
        y,
        w: wi,
        l,
        b: l * b,
        bieg: R.um(0, 0.06),
        prof: o.prof || PROF.lanz,
        zahn: o.zahn || null,
        far: laub(
          Object.assign(
            {
              c0: o.c[0],
              c1: o.c[1],
              ader: o.c[2],
              n: 6,
              k: 0.45,
              rib: 0.07,
              fleck: 0.24,
              falte: 0.13 * (wi < 0 ? -1 : 1),
              hoch: 2,
              s0: i * 3,
            },
            o.laub
          )
        ),
        d: o.d ?? 0.42,
        g: o.g ?? 0.5,
        z: i * 0.6,
        sch: [2, -4, 6, 0.3],
      })
    );
  });
teilig(
  'pfi_blatt',
  240,
  240,
  [
    [
      [
        [120, 0],
        [120, 70],
      ],
      3,
    ],
    [
      [
        [120, 66],
        [66, 104],
      ],
      2,
    ],
    [
      [
        [120, 66],
        [174, 104],
      ],
      2,
    ],
    [
      [
        [120, 66],
        [120, 116],
      ],
      2,
    ],
  ],
  [
    [66, 104, -1.75, 62, 0.2],
    [66, 104, -0.25, 74, 0.2],
    [66, 104, -0.98, 84, 0.21],
    [174, 104, 1.75, 62, 0.2],
    [174, 104, 0.25, 74, 0.2],
    [174, 104, 0.98, 84, 0.21],
    [120, 112, -0.6, 84, 0.2],
    [120, 112, 0.6, 84, 0.2],
    [120, 112, 0, 120, 0.21],
  ],
  { c: ['#2f4f24', '#3d6330', '#86a266'], sc: '#7a4a3c', sc1: '#6d7a42', g: 0.7 }
);
// the frilled middle of a full peony, pale
ATLAS.melde('pfi_mitte', 224, 224, (Z, R) => {
  for (let i = 0; i < 64; i++) {
    const t = i / 64,
      a = i * 2.39996,
      q = 86 * sqrt(1 - t),
      w = PI / 2 - a + R.um(0, 0.5),
      l = misch(38, 26, t);
    Z.blatt({
      x: 112 + cos(a) * q * 0.84 - sin(w) * l * 0.4,
      y: 112 + sin(a) * q * 0.84 - cos(w) * l * 0.4,
      w,
      l,
      b: l * 0.52,
      bieg: R.um(0, 0.2),
      prof: PROF.bluete,
      kerbe: s => 0.07 * abs(sin(s * 7 + i)),
      far: (u, s, x, y) => {
        const h = misch(0.5, 0.93, glatt(0.1, 0.85, u)) * (1 + 0.08 * (rausch(x * 0.12, y * 0.12) - 0.5)) - 0.06 * s;
        Q[0] = h;
        Q[1] = h * misch(0.84, 0.98, u);
        Q[2] = h * misch(0.87, 0.98, u);
        Q[3] = 9 * u;
      },
      d: 0.55,
      g: 0.25,
      z: i * 0.6,
      sch: [0, -1, 7, 0.36],
    });
  }
});
ATLAS.melde('tag_blatt', 96, 208, (Z, R) => {
  // a day lily's petal, pale with a green-yellow throat: a light midrib, waved rim
  Z.blatt({
    x: 48,
    y: 1,
    l: 206,
    b: 45,
    prof: t => pow(sin(PI * pow(0.07 + 0.9 * t, 1.12)), 0.8),
    zahn: t => 1 + 0.04 * sin(t * 34),
    far: (t, s, x, y) => {
      const r = 1 - glatt(0.02, 0.1, abs(s)),
        h = 0.72 + 0.14 * t + 0.14 * r + 0.05 * (rausch(s * 9, t * 4) - 0.5) + 0.07 * glatt(0.8, 1, abs(s)),
        k = 1 - glatt(0.05, 0.34, t);
      Q[0] = clamp(h * misch(1, 1.05, k), 0, 1);
      Q[1] = clamp(h * misch(1, 1.32, k), 0, 1);
      Q[2] = clamp(h * misch(0.98, 1.05, k), 0, 1);
      Q[3] = 5 * abs(s) + 3 * sin(t * 34) * abs(s) - 4 * r;
    },
    d: 0.72,
    g: 0.35,
  });
});
ATLAS.melde('tag_staub', 72, 128, (Z, R) => {
  for (let i = 0; i < 7; i++) {
    const u = (i / 6) * 2 - 1;
    const P = [
      [36 + u * 3, 0],
      [36 + u * 14, 60],
      [36 + u * 27, 112 - abs(u) * 16],
    ];
    Z.strich(P, { b0: 1.4, b1: 1, c: '#e6d27a', c1: '#e2b45a' });
    Z.blatt({
      x: P[2][0] - 5,
      y: P[2][1],
      w: PI / 2 + u * 0.4,
      l: 11,
      b: 2.4,
      prof: PROF.lineal,
      far: blueh({ c0: '#7a4a1e', c1: '#a86a26', k: 0.15 }),
      d: 0.2,
      g: 0.2,
      z: 3,
    });
  }
});
// flowers of five petals packed on a dome, from above, pale with an eye
const dolde = (name, n, o) =>
  ATLAS.melde(name, n, n, (Z, R) => {
    const m = n / 2;
    if (o.boden)
      Z.rund({
        x: m,
        y: m,
        r: m * 0.86,
        R: f => 0.93 + 0.05 * sin(f * 6 + 1),
        far: (q, f, x, y) => {
          const h = 0.7 + 0.4 * rausch(x * 0.15, y * 0.15),
            C = hex(o.boden);
          for (let j = 0; j < 3; j++) Q[j] = C[j] * h;
          Q[3] = 0;
        },
        d: 0.1,
        g: 0.1,
      });
    for (let i = o.n; i > 0; i--) {
      const q = sqrt((i - 0.5) / o.n),
        a = i * 2.39996 + R.um(0, 0.15),
        r = o.r * R.v(0.88, 1.12),
        x = m + cos(a) * q * (m - o.r - 1),
        y = m + sin(a) * q * (m - o.r - 1),
        w0 = R() * 6,
        h = R.v(0.9, 1.08) * (1 - 0.1 * q * q);
      for (let j = 0; j < (o.bl || 5); j++)
        Z.blatt({
          x,
          y,
          w: w0 + (j / (o.bl || 5)) * P2,
          l: r,
          b: r * (o.b || 0.52),
          prof: PROF.bluete,
          kerbe: o.kerbe || null,
          far: o.farben
            ? blueh({ c0: o.farben[0], c1: o.farben[1], c2: o.farben[2], k: 0.08, s0: i })
            : (t, s) => {
                const k = h * misch(o.innen ?? 0.62, 0.88, glatt(0.05, 0.6, t)) - 0.05 * s;
                Q[0] = k;
                Q[1] = k * 0.99;
                Q[2] = k;
                Q[3] = 3 * (1 - s * s);
              },
          d: 0.7,
          g: 0.25,
          z: 10 * (1 - q),
          sch: j ? null : [1, -2, r * 0.7, 0.36],
        });
      if (o.auge) Z.punkt(x, y, r * 0.17, { c: o.auge, licht: 0.4, z: 12 });
    }
  });
dolde('phl_dolde', 224, { n: 46, r: 21, innen: 0.52, auge: '#8a4a72', boden: '#3d5228' });
dolde('sga_dolde', 224, {
  n: 260,
  r: 7.6,
  b: 0.55,
  farben: ['#a8861a', '#d8b42c', '#ecd258'],
  boden: '#7a6a28',
  auge: '#8f7a1c',
});
// … the white one of the white garden
dolde('sga_dolde_w', 224, {
  n: 260,
  r: 7.6,
  b: 0.55,
  farben: ['#c4bfae', '#e8e4d8', '#f7f4ec'],
  boden: '#878c6a',
  auge: '#b3a878',
});
// v25-blick: one of the small bunches a yarrow's flat head is put together from (near the eye the head is made of them)
dolde('sga_teil', 104, {
  n: 30,
  r: 11,
  b: 0.55,
  farben: ['#a8861a', '#dcb830', '#f0d968'],
  boden: '#7a6a28',
  auge: '#8f7a1c',
});
dolde('sga_teil_w', 104, {
  n: 30,
  r: 11,
  b: 0.55,
  farben: ['#c4bfae', '#e8e4d8', '#f7f4ec'],
  boden: '#878c6a',
  auge: '#b3a878',
});
dolde('eis_dolde', 144, { n: 62, r: 11, farben: ['#5b3488', '#8457b4', '#a27ccc'], boden: '#4a2f52', auge: '#3d2460' });
dolde('ste_dolde', 128, { n: 52, r: 10, bl: 4, farben: ['#c79a12', '#e8c224', '#f3da52'], boden: '#7f8a3a' });
dolde('wol_dolde', 160, {
  n: 26,
  r: 21,
  bl: 5,
  b: 0.42,
  farben: ['#a3a82a', '#d3cc34', '#c2c640'],
  auge: '#8d9a2a',
  boden: '#6d8436',
});
ATLAS.melde('sga_blatt', 104, 256, (Z, R) => {
  // yarrow: a feather of feathers, grey-green
  Z.strich(
    [
      [52, 0],
      [52, 250],
    ],
    { b0: 2.2, b1: 1, c: '#8a9c6c' }
  );
  for (let i = 0; i < 27; i++) {
    const t = (i + 0.5) / 27,
      l = 45 * pow(sin(PI * pow(t * 0.95 + 0.04, 0.7)), 0.8);
    for (const s of [-1, 1]) {
      const w = s * misch(1.15, 0.6, t),
        y = 10 + t * 234;
      Z.strich(
        [
          [52, y],
          [52 + sin(w) * l, y + cos(w) * l],
        ],
        { b0: 1.4, b1: 0.8, c: '#7f9562', c1: '#93a878' }
      );
      for (let j = 1; j < 6; j++) {
        const q = j / 6;
        for (const k of [-1, 1])
          Z.blatt({
            x: 52 + sin(w) * l * q,
            y: y + cos(w) * l * q,
            w: w + k * 0.75,
            l: l * 0.26 * (1.2 - q * 0.6),
            b: 1.5,
            prof: PROF.lanz,
            far: laub({ c0: '#728a56', c1: '#8fa576', k: 0.1, n: 1, rib: 0.2, s0: i }),
            d: 0.5,
            g: 0.25,
            z: 1,
          });
      }
    }
  }
});
ATLAS.melde('moh_blatt', 128, 256, (Z, R) => {
  // oriental poppy: cut deeply, coarse teeth, bristles that catch the light
  Z.strich(
    [
      [64, 0],
      [64, 250],
    ],
    { b0: 3.2, b1: 1.4, c: '#93a678', haar: 0.3 }
  );
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.4) / 9,
      l = 62 * pow(sin(PI * pow(t * 0.94 + 0.05, 0.75)), 0.8);
    for (const s of [-1, 1])
      Z.blatt({
        x: 64,
        y: 14 + t * 200,
        w: s * misch(1.05, 0.55, t),
        l,
        b: l * 0.25,
        prof: PROF.ei,
        zahn: zahn(5, 0.42),
        far: laub({
          c0: '#56703f',
          c1: '#6d8a54',
          ader: '#9db083',
          n: 5,
          k: 0.4,
          rib: 0.1,
          fleck: 0.24,
          rand: '#a9b996',
          falte: 0.12 * s,
          hoch: 2,
          s0: i,
          netz: 0.16,
        }),
        d: 0.42,
        g: 0.2,
        z: t * 6,
        sch: [2, -3, 5, 0.32],
      });
  }
  Z.blatt({
    x: 64,
    y: 206,
    l: 49,
    b: 13,
    prof: PROF.ei,
    zahn: zahn(4, 0.4),
    far: laub({ c0: '#5f7a46', c1: '#6d8a54', ader: '#9db083', n: 4, k: 0.4 }),
    d: 0.42,
    g: 0.2,
    z: 7,
  });
});
// a poppy's petal: crumpled silk, a dark blot at the foot (fleck)
const mohn = (name, n, o) =>
  ATLAS.melde(name, n, n, (Z, R) => {
    Z.blatt({
      x: n / 2,
      y: 1,
      l: n - 3,
      b: n / 2 - 1,
      prof: t => pow(sin(PI * pow(0.04 + 0.95 * t, 1.12) * 0.94), 0.55),
      kerbe: s => 0.03 * abs(sin(s * 11)) + 0.02 * abs(sin(s * 23 + 1)),
      far: (t, s, x, y) => {
        const f = rausch(s * 11 + 5, t * 1.6) - 0.5,
          k = rausch(s * 26, t * 3 + 9) - 0.5,
          A = hex(o.c[0]),
          C = hex(o.c[1]),
          D = hex('#241318'),
          h = 1 + 0.32 * f + 0.16 * k + 0.1 * glatt(0.85, 1, t) - 0.05 * s,
          d = o.fleck * (1 - glatt(0.14, 0.32, t + 0.08 * abs(s)));
        for (let j = 0; j < 3; j++) Q[j] = clamp(misch(misch(A[j], C[j], t) * h, D[j], d), 0, 1);
        Q[3] = 9 * f + 4 * k;
      },
      d: 0.85,
      g: 0.32,
    });
  });
mohn('moh_petal', 176, { c: ['#c23418', '#dc4a26'], fleck: 0.95 });
mohn('kla_petal', 144, { c: ['#b51d12', '#d32c1c'], fleck: 0.7 });
ATLAS.melde('moh_mitte', 112, 112, (Z, R) => {
  // the ring of dark stamens round the pale capsule with its star of stigmas
  for (let i = 0; i < 120; i++) {
    const a = R() * P2,
      r = R.v(26, 52);
    Z.strich(
      [
        [56, 56],
        [56 + cos(a) * r, 56 + sin(a) * r],
      ],
      { b0: 0.6, b1: 0.6, c: '#2c1c28' }
    );
    Z.punkt(56 + cos(a) * r, 56 + sin(a) * r, 2.5, { c: '#3a2834', c1: '#1c1018', licht: 0.8, z: 4 });
  }
  Z.punkt(56, 56, 21, { c: '#8fa06c', c1: '#6d8050', licht: 0.4, z: 6, sch: [1, -2, 6, 0.5] });
  for (let i = 0; i < 11; i++)
    Z.strich(
      [
        [56, 56],
        [56 + cos((i / 11) * P2) * 18, 56 + sin((i / 11) * P2) * 18],
      ],
      { b0: 1.8, b1: 1.2, c: '#4a3038', z: 10 }
    );
});
const zlaKugel = weiss => (Z, R) => {
  // an ornamental onion's globe from in front: stars of six petals on green rays
  for (let i = 0; i < 70; i++) {
    const a = i * 2.39996,
      r = 96 * sin((PI / 2) * sqrt((i + 0.5) / 70));
    Z.strich(
      [
        [104, 104],
        [104 + cos(a) * r, 104 + sin(a) * r],
      ],
      { b0: 1.1, b1: 0.8, c: '#6d7f4a', c1: weiss ? '#9aa87c' : '#7d5f8a' }
    );
  }
  for (let i = 110; i > 0; i--) {
    const u = (i - 0.5) / 110,
      a = i * 2.39996 + 0.4,
      e = (PI / 2) * sqrt(u),
      r = 88 * sin(e),
      x = 104 + cos(a) * r,
      y = 104 + sin(a) * r,
      k = misch(0.74, 1.04, cos(e)),
      w0 = R() * 6,
      l = 14.5 * R.v(0.9, 1.1);
    for (let j = 0; j < 6; j++) {
      const w = w0 + (j / 6) * P2,
        // a star at the rim is seen from the side
        q = 1 - (1 - k) * abs(cos(w - (PI / 2 - a)));
      Z.blatt({
        x,
        y,
        w,
        l: l * q,
        b: 2.5,
        prof: PROF.lanz,
        far: blueh(
          weiss
            ? { c0: '#c3c8b2', c1: '#e9ebdd', c2: '#f8f8f1', k: 0.06 }
            : { c0: '#6d3f8c', c1: '#9a68ba', c2: '#b48ccc', k: 0.08 }
        ),
        d: 0.6,
        g: 0.35,
        z: 20 * k,
        sch: j ? null : [1, -2, 7, 0.32],
      });
    }
    Z.punkt(x, y, 2.3, { c: '#5b6a3a', licht: 0.5, z: 24 * k });
  }
};
// … one of its stars from in front (near the eye the globe is made of them), and the dry globe: rays with their little capsules, air between them
const zlaStern = weiss => (Z, R) => {
  for (let j = 0; j < 6; j++)
    Z.blatt({
      x: 36,
      y: 36,
      w: (j / 6) * P2 + R.um(0, 0.08),
      l: 33 * R.v(0.92, 1.04),
      b: 6.2,
      prof: PROF.lanz,
      far: blueh(
        weiss
          ? { c0: '#c9cfb6', c1: '#eef0e4', c2: '#fbfbf6', k: 0.05 }
          : { c0: '#7a4a9c', c1: '#a878c8', c2: '#c9a6de', k: 0.07 }
      ),
      d: 0.7,
      g: 0.35,
      z: 4,
      sch: j ? null : [1, -2, 5, 0.35],
    });
  for (let j = 0; j < 6; j++) {
    const w = ((j + 0.5) / 6) * P2,
      x = 36 + sin(w) * 13,
      y = 36 + cos(w) * 13;
    Z.strich(
      [
        [36, 36],
        [x, y],
      ],
      { b0: 1.2, b1: 0.8, c: weiss ? '#e6ead2' : '#c7a4dc', z: 8 }
    );
    Z.punkt(x, y, 2, { c: weiss ? '#d9cf86' : '#6f5a86', licht: 0.5, z: 10 });
  }
  Z.punkt(36, 36, 5, { c: '#7d9450', licht: 0.6, z: 9 });
};
ATLAS.melde('zla_stern', 72, 72, zlaStern(false));
ATLAS.melde('zla_stern_w', 72, 72, zlaStern(true));
ATLAS.melde('zla_samen', 208, 208, (Z, R) => {
  for (let i = 0; i < 92; i++) {
    const a = i * 2.39996 + R.um(0, 0.1),
      u = sqrt((i + 0.5) / 92),
      r = 92 * sin((PI / 2) * (0.35 + 0.65 * u)) * R.v(0.9, 1.02),
      x = 104 + cos(a) * r,
      y = 104 + sin(a) * r,
      k = R.v(0.85, 1.12);
    Z.strich(
      [
        [104 + cos(a) * 5, 104 + sin(a) * 5],
        [x, y],
      ],
      { b0: 1.15, b1: 1, c: '#a58a5c', c1: '#c4ab78', k: 0.3 }
    );
    // the capsule: three lobes, often open, a black seed or two in it
    for (let j = 0; j < 3; j++)
      Z.punkt(x + cos(a + (j - 1) * 1.7) * 2.6, y + sin(a + (j - 1) * 1.7) * 2.6, 3 * k, {
        c: '#cdb684',
        c1: '#8f7748',
        licht: 0.55,
        z: 6,
      });
    if (R() < 0.4) Z.punkt(x + R.um(0, 1.5), y + R.um(0, 1.5), 1.3, { c: '#2c2620', licht: 0.3, z: 9 });
  }
});
ATLAS.melde('zla_kugel', 208, 208, zlaKugel(false));
ATLAS.melde('zla_kugel_w', 208, 208, zlaKugel(true));
ATLAS.melde('pur_blatt', 176, 176, (Z, R) => {
  // coral bells: rounded lobes, wine red with a silver bloom between dark veins
  Z.rund({
    x: 88,
    y: 82,
    r: 85,
    R: f => {
      const a = abs(f),
        p = f / 0.86,
        u = abs(p - round(p)) * 2;
      return (0.98 - 0.13 * u * u) * (0.985 + 0.015 * cos(f * 43)) * (a > 2.7 ? misch(0.95, 0.3, (a - 2.7) / 0.44) : 1);
    },
    far: (q, f, x, y) => {
      const p = f / 0.86,
        u = abs(p - round(p)) * 2,
        v = 1 - glatt(0.015, 0.07, u * max(0.12, q)),
        ph = q * 6 - u * 1.6,
        n2 = (1 - glatt(0, 0.16, abs(ph - round(ph)))) * glatt(0.2, 0.4, q),
        A = hex('#4f2434'),
        S = hex('#8d6f7c'),
        V = hex('#2e1420'),
        m = rausch(x * 0.05, y * 0.05),
        h = 1 + 0.2 * (m - 0.5) + 0.06 * cos(f - 0.7),
        sil = 0.62 * glatt(0.12, 0.4, q) * (1 - glatt(0.78, 0.98, q)) * (0.7 + 0.5 * m);
      for (let j = 0; j < 3; j++) {
        let c = misch(A[j], S[j], sil) * h;
        c += (V[j] - c) * max(v * 0.75, n2 * 0.5);
        Q[j] = clamp(c, 0, 1);
      }
      Q[3] = 5 * (1 - v) * (1 - u * u) - 3 * n2;
    },
    d: 0.4,
    g: 0.5,
  });
});
ATLAS.melde('pur_rispe', 72, 208, (Z, R) => {
  Z.strich(
    [
      [36, 0],
      [36, 204],
    ],
    { b0: 1.3, b1: 0.7, c: '#7a4a4c' }
  );
  for (let i = 0; i < 26; i++) {
    const t = i / 26,
      s = i % 2 ? 1 : -1,
      l = misch(23, 7, t) * R.v(0.7, 1.15),
      w = s * R.v(0.8, 1.25),
      e = [36 + sin(w) * l, 14 + t * 180 + cos(w) * l * 0.7];
    Z.strich([[36, 14 + t * 180], e], { b0: 0.8, b1: 0.6, c: '#8a5a58' });
    Z.blatt({
      x: e[0],
      y: e[1] + 3,
      w: PI - s * 0.3,
      l: 10,
      b: 3.2,
      prof: PROF.ei,
      far: blueh({ c0: '#d9a9a4', c1: '#f0e2da', k: 0.08 }),
      d: 0.6,
      g: 0.25,
      z: 3,
      sch: [1, -1.5, 3, 0.25],
    });
  }
});
ATLAS.melde('ste_matte', 208, 208, (Z, R) => {
  const m = 104;
  Z.rund({
    x: m,
    y: m,
    r: m * 0.8,
    R: f => 0.88 + 0.1 * sin(f * 5 + 2),
    far: (q, f, x, y) => {
      const h = 0.6 + 0.5 * rausch(x * 0.12, y * 0.12);
      Q[0] = 0.3 * h;
      Q[1] = 0.35 * h;
      Q[2] = 0.24 * h;
      Q[3] = 0;
    },
    d: 0.1,
    g: 0.1,
  });
  for (let i = 0; i < 74; i++) {
    const q = sqrt((i + 0.5) / 74),
      a = i * 2.39996,
      x = m + cos(a) * q * (m - 22),
      y = m + sin(a) * q * (m - 22),
      w0 = R() * 6;
    for (let j = 0; j < 7; j++)
      Z.blatt({
        x,
        y,
        w: w0 + j * 0.9,
        l: R.v(16, 22),
        b: 4.6,
        prof: PROF.verkehrt,
        far: laub({ c0: '#6f8060', c1: '#97a785', ader: '#aeb99c', n: 2, k: 0.15, rib: 0.12, fleck: 0.2, s0: i + j }),
        d: 0.35,
        g: 0.25,
        z: j,
        sch: [1.5, -2.5, 4, 0.36],
      });
  }
});

// ------------------------------------------------ the plants ------------------------------------------------
// a bowl of petals round c looking along n: m petals, how far they open (0 upright … 1 flat)
export function schale(B, o) {
  const { c, n, m, l, b, zelle, f, R, offen, seg = 2, bog = 0.4, ao = 1, w0 = 0 } = o,
    N = norm(n),
    a = norm(abs(N[1]) < 0.95 ? kreuz(N, [0, 1, 0]) : [1, 0, 0]),
    e = kreuz(N, a);
  for (let i = 0; i < m; i++) {
    const w = w0 + ((i + R.um(0, 0.14)) / m) * P2,
      d = [0, 1, 2].map(k => a[k] * cos(w) + e[k] * sin(w)),
      E = misch(1.35, 0.1, offen) + R.um(0, 0.12);
    B.blatt({
      p: add3(c, d, l * 0.05),
      d: norm([0, 1, 2].map(k => d[k] * cos(E) + N[k] * sin(E))),
      n: norm([0, 1, 2].map(k => N[k] * cos(E) - d[k] * sin(E))),
      l: l * R.v(0.92, 1.06),
      b: b * R.v(0.94, 1.06),
      zelle,
      f: mal(f, 0.8, ao * 0.8),
      f1: mal(f, R.v(0.94, 1.07), ao),
      seg,
      bog: bog * R.v(0.6, 1.4),
      drall: R.um(0, 0.25),
      gl: o.gl ?? 0.7,
    });
  }
}
const PFI = ['#cf6a92', '#e6bccb', '#b83a68'],
  PHL = ['#d480ab', '#ece6ea', '#b9528c'],
  TAG = ['#e08a34', '#e6b23c', '#b9482c'];
const E = {
  pfingstrose(B, s) {
    const { R, fein } = s,
      F = PFI[s.v % 3];
    B.ao = aoVon(0.75, 0.6, 0.22);
    B.wind = wehen(0.8, 0.035);
    triebe(B, s, {
      n: 10,
      h: 0.7,
      fuss: 0.13,
      neig: 0.42,
      dick: 0.0037,
      sc: '#7b8348',
      grob: 0.4,
      blatt: { n: 9, l: 0.21, b: 0.105, zelle: 'pfi_blatt', von: 0.14, bis: 0.95, el: 0.4, bog: 0.6, klein: 0.75 },
      kopf: (P, a, i, w) => {
        const n = norm(add3(P.t, [cos(a) * 0.3, 0.35, sin(a) * 0.3])),
          f = ton(F, R.v(0.94, 1.08));
        if (w === 'kn')
          return void B.kuppel({
            c: P[3],
            n: P.t,
            r: 0.015,
            h: 0.022,
            zelle: 'ros_mitte',
            f: mal(f, 0.85),
            seg: 7,
            ringe: 2,
            tief: 0.7,
          });
        if (w === 'sa') {
          for (let j = 0; j < 3; j++) {
            const q = a + j * 2.1;
            B.band({
              P: [P[3], add3(P[3], norm([cos(q), 0.9, sin(q)]), 0.032)],
              r: 0.006,
              zelle: 'stiel',
              f: ton('#8a8a52'),
            });
          }
          return;
        }
        const r = R.v(0.058, 0.07),
          g = w === 'vb' ? mal(f, 0.86) : f;
        schale(B, {
          c: P[3],
          n,
          m: 7,
          l: r,
          b: r * 0.52,
          zelle: 'ros_petal',
          f: g,
          R,
          offen: w === 'vb' ? 1.05 : 0.82,
          bog: 0.3,
          seg: fein > 0.7 ? 2 : 1,
          ao: 0.92,
        });
        if (fein > 0.7)
          schale(B, {
            c: P[3],
            n,
            m: 6,
            l: r * 0.84,
            b: r * 0.44,
            zelle: 'ros_petal',
            f: g,
            R,
            offen: 0.5,
            bog: -0.2,
            seg: 1,
            ao: 0.95,
            w0: 0.5,
          });
        B.teller({
          c: add3(P[3], n, r * 0.44),
          n,
          r: r * 0.72,
          hoch: -0.42,
          zelle: 'pfi_mitte',
          f: g,
          seg: fein > 0.7 ? 9 : 6,
          ringe:
            fein > 0.7
              ? [
                  [0.55, -0.1],
                  [1, -0.46],
                ]
              : null,
          w0: R() * 6,
          gl: 0.5,
        });
        if (w === 'bl') B.offen(add3(P[3], n, r * 0.45), n, r * 0.7);
      },
    });
  },
  taglilie(B, s) {
    const { R, fein } = s,
      F = TAG[s.v % 3];
    B.ao = aoVon(0.7, 0.6, 0.22);
    B.wind = wehen(0.75, 0.08);
    schopf(B, s, {
      n: 52,
      l: 0.66,
      b: 0.0095,
      el: [1.0, 1.52],
      fuss: 0.07,
      bogen: 1.85,
      zelle: 'riemen',
      gruen: '#64873f',
      seg: 4,
      falte: 0,
      drall: 0.4,
    });
    triebe(B, s, {
      n: 8,
      h: 0.7,
      fuss: 0.07,
      neig: 0.34,
      dick: 0.0032,
      sc: '#7f9850',
      grob: 0.4,
      kopf: (P, a, i, w) => {
        for (let j = 0; j < (fein > 0.7 ? 3 : 2); j++) {
          const wi = a + j * 2.2,
            S = bogen(add3(P[3], P.t, -j * 0.03), norm(add3(P.t, [cos(wi), 0.1, sin(wi)], 0.75)), 0.05, 1, 0),
            n = norm(add3(S.t, [cos(wi), 0.15, sin(wi)], 0.5)),
            f = ton(F, R.v(0.94, 1.08));
          B.band({ P: S, r: 0.0018, zelle: 'stiel', f: ton('#7f9850') });
          const z = j ? 'kn' : w;
          if (z === 'bl' || z === 'vb') {
            schale(B, {
              c: S[1],
              n,
              m: 6,
              l: 0.074,
              b: 0.0165,
              zelle: 'tag_blatt',
              f: z === 'vb' ? mal(f, 0.7) : f,
              R,
              offen: 0.42,
              bog: 1.1,
              seg: fein > 0.7 ? 3 : 2,
              w0: j,
            });
            if (fein > 0.7)
              B.blatt({
                p: S[1],
                d: n,
                n: [cos(wi + 1.5), 0, sin(wi + 1.5)],
                l: 0.056,
                b: 0.0155,
                zelle: 'tag_staub',
                f: [1, 1, 1, 1],
                gl: 0.4,
              });
            if (z === 'bl') B.offen(add3(S[1], n, 0.03), n, 0.026);
          } else if (z === 'kn')
            B.band({
              P: [S[1], add3(S[1], n, 0.042 * R.v(0.6, 1.1))],
              r: 0.0055,
              zelle: 'ros_knospe',
              f: j > 1 ? ton('#a3a85a') : ton(F, 0.95),
            });
          else B.kuppel({ c: S[1], n, r: 0.007, h: 0.018, zelle: 'stiel', f: ton('#8a7a4a'), seg: 5, ringe: 2 });
        }
      },
    });
  },
  phlox(B, s) {
    const { R, fein } = s,
      F = (s.farben || PHL)[s.v % 3];
    B.ao = aoVon(0.95, 0.5, 0.24);
    B.wind = wehen(1, 0.05);
    triebe(B, s, {
      n: 12,
      h: 0.84,
      fuss: 0.1,
      neig: 0.22,
      dick: 0.0032,
      sc: '#728a4a',
      grob: 0.45,
      blatt: {
        n: 8,
        l: 0.105,
        b: 0.0155,
        zelle: 'wei_blatt',
        paar: true,
        el: 0.3,
        bog: 0.6,
        klein: 0.75,
        bis: 0.92,
        seg: 1,
      },
      kopf: (P, a, i, w) => {
        const f =
            w === 'sa' ? ton('#94805a') : w === 'kn' ? ton('#a9a472') : ton(F, R.v(0.92, 1.1) * (w === 'vb' ? 0.8 : 1)),
          r = R.v(0.05, 0.062) * (w === 'bl' || w === 'vb' ? 1 : 0.7),
          m = fein > 0.7 ? 3 : 1;
        B.teller({
          c: add3(P[3], P.t, r * 1.0),
          n: P.t,
          r,
          zelle: 'phl_dolde',
          f,
          f1: mal(f, 0.95, 0.85),
          seg: fein > 0.7 ? 9 : 7,
          ringe: [
            [0.6, -0.18],
            [1, -0.78],
          ],
          w0: R() * 6,
          gl: 0.5,
        });
        for (let j = 0; j < m; j++) {
          const q = a + j * 2.1;
          B.teller({
            c: add3(add3(P[3], [cos(q), 0, sin(q)], r * 0.72), P.t, r * 0.18),
            n: norm(add3(P.t, [cos(q), 0, sin(q)], 0.9)),
            r: r * 0.6,
            hoch: -0.4,
            zelle: 'phl_dolde',
            f: mal(f, 0.95),
            seg: 7,
            w0: R() * 6,
            gl: 0.5,
          });
        }
        if (w === 'bl') B.offen(add3(P[3], P.t, r), P.t, r * 0.7);
      },
    });
  },
  schafgarbe(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.6, 0.7, 0.24);
    B.wind = wehen(0.65, 0.06);
    krone(B, s, {
      n: 38,
      el: [0.4, 1.35],
      stiel: [0.02, 0.05],
      l: [0.13, 0.19],
      b: 0.2,
      zelle: 'sga_blatt',
      sc: '#8a9c6c',
      sd: 0.0012,
      neig: 0.5,
      bogen: 0.7,
      gl: 0.7,
    });
    triebe(B, s, {
      n: 13,
      h: 0.6,
      fuss: 0.11,
      neig: 0.32,
      dick: 0.0026,
      sc: '#8a9c6a',
      grob: 0.4,
      blatt: { n: 5, l: 0.1, b: 0.02, zelle: 'sga_blatt', el: 0.6, bog: 0.5, bis: 0.78, seg: 1 },
      kopf: (P, a, i, w) => {
        const f =
            w === 'bl'
              ? wie(R, 0.08)
              : w === 'kn'
                ? [0.62, 0.86, 0.75, 1]
                : w === 'vb'
                  ? [0.72, 0.6, 0.6, 1]
                  : [0.42, 0.28, 0.35, 1],
          // v25-blick: eight to eleven centimetres broad, one in four a smaller side head; not a plate (seen from two metres it was a yellow pancake) but bunches,
          // each a little dome, standing on a flat vault: lumpy on top, the rim ragged, a warm and a light yellow side by side
          r = R() < 0.26 ? R.v(0.024, 0.034) : R.v(0.041, 0.054),
          n = norm(add3([0, 1, 0], P.t, 0.5)),
          e0 = norm(kreuz(n, [cos(a), 0.1, sin(a)])),
          e1 = kreuz(n, e0),
          nah = fein > 0.7,
          welk = w !== 'bl';
        // (the middle bunches first, then the ones round them, then the rim's; from farther off fewer and larger ones)
        for (const [m, q, g, h] of nah
          ? [
              [1, 0, 0.36, 0.02],
              [5, 0.42, 0.33, -0.03],
              [r < 0.036 ? 5 : 9, 0.78, 0.26, -0.15],
            ]
          : [
              [1, 0, 0.52, 0.02],
              [r < 0.036 ? 4 : 6, 0.66, 0.4, -0.12],
            ])
          for (let j = 0; j < m; j++) {
            const k = a + ((j + R.um(0, 0.22)) / m) * P2 + q,
              qq = q * R.v(0.86, 1.1),
              d = add3([e0[0] * cos(k), e0[1] * cos(k), e0[2] * cos(k)], e1, sin(k)),
              nn = norm(add3(n, d, q * 0.42 + R.um(0, 0.14))),
              hell = R();
            B.teller({
              c: add3(add3(P[3], d, r * qq), n, r * (0.14 + h + R.um(0, 0.05))),
              n: nn,
              r: r * g * R.v(0.82, 1.16),
              hoch: -0.42,
              zelle: s.farben ? 'sga_teil_w' : 'sga_teil',
              f:
                welk || s.farben
                  ? mal(f, 0.92 + 0.14 * hell)
                  : [f[0] * (1 + 0.04 * hell), f[1] * (0.86 + 0.2 * hell), f[2] * (0.5 + 0.9 * hell), f[3]], // warm … light yellow
              f1: mal(f, 0.86, 0.8),
              seg: nah ? 6 : 5,
              w0: R() * 6,
              gl: 0.3,
            });
          }
        if (nah)
          for (let j = 0; j < 3; j++) {
            const k = a + j * 2.094;
            B.blatt({
              p: add3(P[3], n, -r * 0.34),
              d: n,
              n: [cos(k + 1), 0, sin(k + 1)],
              l: r * 0.46,
              b: r * 0.8,
              zelle: 'sed_unten',
              f: [0.9, 0.9, 0.8, 0.6],
              gl: 0.4,
            });
          }
        if (w === 'bl') B.offen(add3(P[3], P.t, 0.006), [0, 1, 0], r * 0.7);
      },
    });
  },
  tuerkenmohn(B, s) {
    B.ao = aoVon(0.6, 0.6, 0.24);
    B.wind = wehen(0.8, 0.08);
    krone(B, s, {
      n: 24,
      el: [1.08, 1.5],
      stiel: [0.09, 0.15],
      l: [0.24, 0.34],
      b: 0.24,
      zelle: 'moh_blatt',
      sc: '#93a678',
      sd: 0.0026,
      neig: 0.42,
      mit: 3,
      bogen: 0.8,
      seg: 3,
      fuss: 0.05,
      gl: 0.7,
    });
    mohnblueten(B, s, {
      n: 8,
      h: 0.76,
      r: 0.068,
      petal: 'moh_petal',
      m: 5,
      neig: 0.3,
      fuss: 0.08,
      dick: 0.0026,
      mitte: 0.42,
    });
  },
  zierlauch(B, s) {
    const { R, fein } = s;
    B.ao = (x, y) => misch(0.4, 1, glatt(0, 0.2, y));
    B.wind = wehen(1, 0.05);
    schopf(B, s, {
      n: 8,
      l: 0.36,
      b: 0.02,
      el: [0.7, 1.25],
      fuss: 0.02,
      bogen: 1.3,
      zelle: 'riemen',
      gruen: '#8aa37a',
      falte: 0.25,
    });
    const m = s.bl + s.kn + s.vb + s.sa > 0.12 ? 1 : 0;
    for (let i = 0; i < m; i++) {
      const w = wahl(s),
        a = R() * P2,
        l = 0.88 * R.v(0.92, 1.06) * misch(0.4, 1, s.g),
        P = bogen([0, 0, 0], richt(a, 1.5), l, 4, R.um(0, 0.14)),
        r = w === 'kn' ? 0.02 : R.v(0.041, 0.05),
        c = add3(P[4], P.t, r * 0.9),
        f =
          w === 'bl'
            ? wie(R, 0.08)
            : w === 'kn'
              ? [0.75, 1.1, 0.6, 1]
              : w === 'vb'
                ? [0.85, 0.85, 0.7, 1]
                : ton('#b8a272', 1.6);
      B.band({
        P,
        r: [0.0042, 0.004, 0.0037, 0.0034, 0.0032],
        zelle: 'stiel',
        f: ton(w === 'sa' ? '#b5a06c' : '#8aa36a'),
      });
      const weiss = s.farben ? '_w' : '',
        nah = fein > 0.7;
      if (w === 'sa') {
        // dry: rays with their capsules, one sees through it
        for (let j = 0; j < (nah ? 6 : 4); j++) {
          const e = (j * PI) / (nah ? 5 : 3);
          B.teller({
            c,
            n: j === (nah ? 5 : 3) ? [0.1, 1, 0.05] : norm([cos(e), R.um(0, 0.3), sin(e)]),
            r: r * 1.1,
            zelle: 'zla_samen',
            f: ton('#e8dfd0', R.v(0.92, 1.08)),
            seg: 8,
            w0: j * 1.3,
            gl: 0.7,
          });
        }
        continue;
      }
      // a globe of stars on long rays, air between them. v25-blick: the domes with the picture of its face are only its dim inside now – the stars all round make the
      // outline, near the eye and farther off (from three metres it was a smooth glass ball with a light on it); lighter below, where the youngest open
      if (w === 'kn')
        for (const q of [1, -1])
          B.kuppel({
            c,
            n: [0, q, 0],
            r: r * 0.86,
            h: r * 0.86,
            zelle: 'zla_kugel' + weiss,
            f: mal(f, 1.05, 0.95),
            seg: nah ? 9 : 6,
            ringe: 2,
            w0: q,
            gl: 0.2,
          });
      else {
        const m = nah ? 96 : 34;
        for (const q of [1, -1])
          B.kuppel({
            c,
            n: [0, q, 0],
            r: r * (nah ? 0.6 : 0.68),
            h: r * (nah ? 0.6 : 0.68),
            zelle: 'zla_kugel' + weiss,
            f: mal(f, 0.72, 0.9),
            seg: nah ? 8 : 5,
            ringe: nah ? 2 : 1,
            w0: q,
            gl: 0.1,
          });
        for (let j = 0; j < m; j++) {
          const y = 1 - (2 * (j + 0.5)) / m,
            q = sqrt(1 - y * y),
            e = j * 2.39996,
            n = norm([cos(e) * q + R.um(0, 0.16), y + R.um(0, 0.16), sin(e) * q + R.um(0, 0.16)]),
            l = r * (nah ? R.v(0.32, 0.42) : R.v(0.46, 0.6)),
            d = norm(kreuz(n, abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])),
            o = add3(c, n, r * R.v(0.8, 1.04)),
            h = R.v(0.86, 1.12) * (1 - 0.2 * y);
          B.blatt({
            p: add3(o, d, -l),
            d,
            n,
            l: 2 * l,
            b: l,
            zelle: 'zla_stern' + weiss,
            f: mal(f, h),
            gl: 0.25,
          });
        }
      }
      if (w === 'bl')
        for (let j = 0; j < 3; j++) {
          const n = norm([cos(j * 2.1), 0.7, sin(j * 2.1)]);
          B.offen(add3(c, n, r * 0.95), n, r * 0.4);
        }
    }
  },
  purpurgloeckchen(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.22, 1.1, 0.22);
    B.wind = wehen(0.5, 0.06);
    krone(B, s, {
      n: 44,
      el: [0.86, 1.5],
      stiel: [0.11, 0.18],
      l: [0.066, 0.095],
      b: 0.5,
      zelle: 'pur_blatt',
      sc: '#7a4a4c',
      sd: 0.0013,
      neig: 0.6,
      ein: 0.1,
      bogen: 0.6,
      fuss: 0.05,
      f: () => (R() < 0.12 ? [1.45, 1.6, 1.1, 1] : wie(R, 0.16)),
    });
    const n = round(9 * anteil(s) * misch(1, fein, 0.4));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        P = bogen([cos(a) * 0.04, 0.02, sin(a) * 0.04], richt(a, 1.36), 0.3 * R.v(0.85, 1.1), 2, 0.12),
        S = bogen(P[2], P.t, 0.13, 2, 0.1);
      B.band({ P, r: 0.0011, zelle: 'stiel', f: ton('#7a4a4c') });
      B.band({
        P: S,
        r: 0.023,
        zelle: 'pur_rispe',
        f: wahl(s) === 'sa' ? [0.75, 0.6, 0.5, 1] : wie(R, 0.08),
        links: i % 2 === 0,
        gl: 0.5,
      });
      B.offen(S[1], [cos(a), 0.3, sin(a)], 0.008);
    }
  },
  eisenkraut(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(1.1, 0.4, 0.4);
    B.wind = wehen(1.25, 0.08);
    triebe(B, s, {
      n: 6,
      h: 1.0,
      fuss: 0.05,
      neig: 0.22,
      dick: 0.0024,
      sc: '#6f8050',
      grob: 0.6,
      blatt: { n: 4, l: 0.1, b: 0.009, zelle: 'mar_blatt', paar: true, el: 0.7, bog: 0.5, bis: 0.6, seg: 1 },
      kopf: (P, a, i, w) => {
        // it forks in threes, again and again
        const f = w === 'bl' || w === 'vb' ? wie(R, 0.1) : w === 'kn' ? [0.75, 0.9, 0.7, 1] : ton('#6d553c', 2.2);
        for (let j = 0; j < 3; j++) {
          const q = a + j * 2.1,
            S = bogen(
              j ? P[2] : P[3],
              norm(add3(P.t, [cos(q), 0, sin(q)], j ? 0.55 : 0.1)),
              j ? 0.3 * R.v(0.7, 1) : 0.1,
              2,
              -0.3
            ),
            m = fein > 0.7 ? 3 : 2;
          B.band({ P: S, r: 0.0013, zelle: 'stiel', f: ton('#6f8050') });
          for (let k = 0; k < m; k++) {
            const q2 = q + k * 2.1,
              e = bogen(S[2], norm(add3(S.t, [cos(q2), 0.1, sin(q2)], 0.8)), 0.035, 1, 0),
              r = R.v(0.013, 0.019);
            B.band({ P: e, r: 0.0009, zelle: 'stiel', f: ton('#6f8050') });
            B.teller({
              c: add3(e[1], e.t, r * 0.5),
              n: norm(add3(e.t, [0, 1, 0], 0.7)),
              r,
              hoch: -0.5,
              zelle: 'eis_dolde',
              f,
              seg: 7,
              w0: k,
              gl: 0.4,
            });
            if (w === 'bl' && !k) B.offen(e[1], [0, 1, 0], r * 0.7);
          }
        }
      },
    });
  },
  wolfsmilch(B, s) {
    B.ao = aoVon(0.36, 0.9, 0.22);
    B.wind = wehen(0.4, 0.03);
    triebe(B, s, {
      n: 24,
      h: 0.34,
      fuss: 0.12,
      neig: 0.62,
      dick: 0.0026,
      sc: '#8a9a55',
      grob: 0.45,
      blatt: { n: 11, l: 0.05, b: 0.0085, zelle: 'wei_blatt', el: 0.35, bog: 0.4, klein: 0.9, bis: 0.98, seg: 1 },
      kopf: (P, a, i, w) => {
        const f = w === 'bl' ? wie(s.R, 0.09) : w === 'kn' ? [0.72, 0.95, 0.9, 1] : [0.8, 0.72, 0.6, 1],
          r = s.R.v(0.032, 0.042);
        B.teller({ c: add3(P[3], P.t, 0.01), n: P.t, r, hoch: -0.28, zelle: 'wol_dolde', f, seg: 7, w0: i, gl: 0.6 });
        if (w === 'bl') B.offen(add3(P[3], P.t, 0.012), P.t, r * 0.6);
      },
    });
  },
  steinkraut(B, s) {
    B.ao = (x, y, z) => misch(0.36, 1, glatt(0, 0.12, y + 0.04 * hypot(x, z)));
    B.wind = () => 0.003;
    polster(B, s, {
      r: 0.21,
      h: 0.1,
      matte: 'ste_matte',
      n: 9,
      zweig: 'sal_blatt',
      zn: 60,
      zl: 0.055,
      zb: 0.16,
      bl: 'ste_dolde',
      bn: 72,
      br: 0.02,
      bh: -0.45,
    });
  },
  // ---- of the meadow and the field's edge ----
  klatschmohn(B, s) {
    B.ao = aoVon(0.4, 0.8, 0.34);
    B.wind = wehen(0.6, 0.14);
    krone(B, s, {
      n: 14,
      el: [1.05, 1.5],
      stiel: [0.03, 0.07],
      l: [0.11, 0.18],
      b: 0.24,
      zelle: 'moh_blatt',
      sc: '#93a678',
      sd: 0.0014,
      neig: 0.42,
      mit: 3,
      bogen: 0.55,
      fuss: 0.03,
      gl: 0.6,
    });
    mohnblueten(B, s, {
      n: 7,
      h: 0.55,
      r: 0.036,
      petal: 'kla_petal',
      m: 4,
      neig: 0.34,
      fuss: 0.03,
      dick: 0.0013,
      mitte: 0.4,
    });
  },
  kornblume(B, s) {
    const { R, fein } = s;
    B.ao = aoVon(0.5, 0.7, 0.36);
    B.wind = wehen(0.65, 0.13);
    triebe(B, s, {
      n: 8,
      h: 0.56,
      fuss: 0.035,
      neig: 0.32,
      dick: 0.0014,
      sc: '#8a9c80',
      grob: 0.5,
      blatt: {
        n: 6,
        l: 0.1,
        b: 0.0036,
        zelle: 'halm',
        f: () => ton('#849a7c', R.v(0.9, 1.1)),
        el: 0.8,
        bog: 0.6,
        bis: 0.86,
        seg: 2,
      },
      kopf: (P, a, i, w) => {
        const n = norm(add3(P.t, [R.um(0, 0.35), 0.4, R.um(0, 0.35)]));
        B.kuppel({
          c: add3(P[3], n, 0.006),
          n: [-n[0], -n[1], -n[2]],
          r: 0.0056,
          h: 0.012,
          zelle: 'stiel',
          f: ton(w === 'sa' ? '#b59e6c' : '#7f8a62'),
          seg: 6,
          ringe: 2,
        });
        if (w === 'sa') return;
        const c = add3(P[3], n, 0.007);
        if (w === 'kn')
          return void B.kuppel({ c, n, r: 0.0036, h: 0.007, zelle: 'stiel', f: ton('#4a5fae'), seg: 5, ringe: 1 });
        B.teller({
          c,
          n,
          r: R.v(0.019, 0.0235),
          zelle: 'kor_bluete',
          f: w === 'vb' ? [0.9, 0.85, 0.9, 1] : wie(R, 0.08),
          seg: fein > 0.7 ? 10 : 6,
          ringe:
            fein > 0.7
              ? [
                  [0.4, 0.2],
                  [1, 0.42],
                ]
              : [[1, 0.36]],
          w0: R() * 6,
          gl: 0.5,
        });
        if (w === 'bl') B.offen(add3(c, n, 0.006), n, 0.013);
      },
    });
  },
  // white clover: the same plant, creeping, half as high, its balls white
  weissklee: (B, s) => E.rotklee(B, s, true),
  rotklee(B, s, weiss = false) {
    const { R, fein } = s;
    B.ao = aoVon(0.28, 1, 0.3);
    B.wind = wehen(0.35, 0.07);
    krone(B, s, {
      n: weiss ? 62 : 34,
      el: [0.55, 1.45],
      stiel: weiss ? [0.045, 0.1] : [0.1, 0.17],
      l: weiss ? [0.028, 0.038] : [0.036, 0.05],
      b: 0.5,
      zelle: 'kle_blatt',
      sc: '#8a9a5c',
      sd: 0.0009,
      neig: 0.5,
      ein: 0.45,
      bogen: 0.2,
      fuss: weiss ? 0.13 : 0.07,
      seg: 1,
    });
    triebe(B, s, {
      n: weiss ? 13 : 10,
      h: weiss ? 0.155 : 0.27,
      fuss: weiss ? 0.12 : 0.06,
      neig: 0.45,
      dick: 0.0013,
      sc: '#8a9a5c',
      blatt: weiss ? null : { n: 2, l: 0.036, b: 0.018, zelle: 'kle_blatt', bis: 0.8, el: 0.4, bog: 0.2, seg: 1 },
      kopf: (P, a, i, w) => {
        const f =
            w === 'sa'
              ? [0.6, 0.5, 0.35, 1]
              : w === 'kn'
                ? [0.75, 1.1, 0.7, 1]
                : weiss
                  ? mal([1.2, 3.1, 1.75, 1], R.v(0.92, 1.05))
                  : wie(R, 0.1),
          r = R.v(0.011, 0.0145) * (weiss ? 0.86 : 1);
        B.teller({
          c: add3(P[3], P.t, r * 1.5),
          n: P.t,
          r,
          zelle: 'kle_kopf',
          f,
          f1: mal(f, 0.85, 0.85),
          seg: fein > 0.7 ? 8 : 6,
          ringe:
            fein > 0.7
              ? [
                  [0.7, -0.3],
                  [1, -0.95],
                  [0.72, -1.6],
                ]
              : [[1, -0.9]],
          w0: i,
          gl: 0.4,
        });
        if (w === 'bl') B.offen(add3(P[3], P.t, r * 1.5), P.t, r * 0.8);
      },
    });
  },
};
ATLAS.melde('kor_bluete', 176, 176, (Z, R) => {
  // cornflower: funnels with cut mouths in a ring, violet florets in the middle
  for (let i = 0; i < 11; i++) {
    const w = (i / 11) * P2 + R.um(0, 0.1),
      h = R.v(0.92, 1.08);
    for (let j = -2; j <= 2; j++)
      Z.blatt({
        x: 88 + sin(w) * 30,
        y: 88 + cos(w) * 30,
        w: w + j * 0.2,
        l: 54 - abs(j) * 7,
        b: 7.4,
        prof: t => (0.35 + 0.65 * glatt(0, 0.55, t)) * pow(max(0, 1 - pow(t, 4)), 0.8),
        far: (t, s) => {
          const A = hex('#2f3f9e'),
            C = hex('#4f6fd0'),
            k = h * (1 - 0.1 * s * s);
          for (let m = 0; m < 3; m++) Q[m] = clamp(misch(A[m], C[m], t) * k, 0, 1);
          Q[3] = 4 * (1 - s * s);
        },
        d: 0.75,
        g: 0.3,
        z: i % 2 ? 5 : 0,
        sch: j ? null : [1, -2, 7, 0.26],
      });
    Z.strich(
      [
        [88, 88],
        [88 + sin(w) * 36, 88 + cos(w) * 36],
      ],
      { b0: 2.4, b1: 4, c: '#3a4aa0', z: 2 }
    );
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996,
      r = sqrt((i + 0.5) / 26) * 27,
      w = PI / 2 - a;
    Z.blatt({
      x: 88 + cos(a) * r * 0.5,
      y: 88 + sin(a) * r * 0.5,
      w,
      l: 17,
      b: 2.6,
      prof: PROF.zunge,
      far: blueh({ c0: '#4a2a72', c1: '#6d4aa6', c2: '#c9b4e0', k: 0.12 }),
      d: 0.4,
      g: 0.3,
      z: 12,
      sch: [1, -1.5, 3, 0.35],
    });
  }
});
ATLAS.melde('kle_blatt', 144, 144, (Z, R) => {
  // three leaflets with the pale crescent
  for (const w of [-2.05, 2.05, 0])
    Z.blatt({
      x: 72,
      y: 62,
      w,
      l: w ? 62 : 78,
      b: w ? 27 : 31,
      prof: PROF.ei,
      far: (t, s, x, y) => {
        laub({
          c0: '#44692e',
          c1: '#527a38',
          ader: '#7f9e5a',
          n: 9,
          auf: 0.5,
          k: 0.28,
          w: 0.1,
          rib: 0.06,
          fleck: 0.2,
          falte: 0.1,
          hoch: 1.4,
          s0: w,
        })(t, s, x, y);
        const m = abs(t - 0.52 + 0.3 * abs(s));
        if (m < 0.075) {
          const k = 0.5 * (1 - m / 0.075);
          Q[0] += (0.68 - Q[0]) * k;
          Q[1] += (0.78 - Q[1]) * k;
          Q[2] += (0.6 - Q[2]) * k;
        }
      },
      d: 0.5,
      g: 0.28,
      sch: [2, -3, 6, 0.25],
    });
  Z.strich(
    [
      [72, 0],
      [72, 64],
    ],
    { b0: 2, b1: 1.6, c: '#8a9a5c' }
  );
});
ATLAS.melde('kle_kopf', 112, 112, (Z, R) => {
  for (let i = 70; i > 0; i--) {
    const q = sqrt((i - 0.5) / 70),
      a = i * 2.39996,
      w = PI / 2 - a + R.um(0, 0.2);
    Z.blatt({
      x: 56 + cos(a) * q * 36,
      y: 56 + sin(a) * q * 36,
      w,
      l: misch(12, 19, q),
      b: 3.6,
      prof: PROF.zunge,
      far: blueh({ c0: '#d9b3c4', c1: '#b0507e', c2: '#c56f98', k: 0.12, uebergang: 0.6 }),
      d: 0.6,
      g: 0.25,
      z: 12 * (1 - q),
      sch: [1, -1.5, 4, 0.34],
    });
  }
});
// poppies on their bristly stalks: open, in bud (nodding), fallen (the capsule)
function mohnblueten(B, s, o) {
  const { R, fein, g } = s,
    n = round(o.n * anteil(s) * misch(1, fein, 0.4));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.4),
      u = sqrt((i + 0.4) / n),
      w = wahl(s),
      P = bogen(
        [cos(a) * o.fuss * u, 0, sin(a) * o.fuss * u],
        richt(a, 1.54 - u * o.neig),
        o.h * R.v(0.74, 1.04) * misch(0.3, 1, g),
        4,
        w === 'kn' ? 0.5 : R.um(0, 0.16)
      );
    B.band({
      P,
      r: [o.dick, o.dick, o.dick * 0.92, o.dick * 0.85, o.dick * 0.8],
      zelle: 'stiel',
      f: ton(w === 'sa' ? '#a5976a' : '#8a9f68'),
    });
    if (w === 'kn') {
      const q = bogen(P[4], P.t, o.r * 0.55, 2, 1.7);
      B.band({ P: q, r: o.dick * 0.8, zelle: 'stiel', f: ton('#8a9f68') });
      B.band({ P: [q[2], add3(q[2], q.t, o.r * 0.62)], r: o.r * 0.21, zelle: 'ros_knospe', f: ton('#7f9562') });
      continue;
    }
    const N = norm(add3(P.t, [cos(a) * 0.35 + R.um(0, 0.3), 0.3, sin(a) * 0.35 + R.um(0, 0.3)]));
    if (w === 'sa') {
      B.kuppel({
        c: add3(P[4], N, o.r * 0.28),
        n: [-N[0], -N[1], -N[2]],
        r: o.r * 0.17,
        h: o.r * 0.3,
        zelle: 'stiel',
        f: ton('#b5a878'),
        seg: 7,
        ringe: 2,
      });
      B.teller({
        c: add3(P[4], N, o.r * 0.3),
        n: N,
        r: o.r * 0.2,
        zelle: 'ech_samen',
        f: [2.2, 2, 1.6, 1],
        seg: 7,
        gl: 0.3,
      });
      continue;
    }
    const f = w === 'vb' ? [0.95, 0.8, 0.8, 1] : wie(R, 0.08),
      r = o.r * R.v(0.88, 1.1);
    schale(B, {
      c: P[4],
      n: N,
      m: o.m,
      l: r,
      b: r * 0.66,
      zelle: o.petal,
      f,
      R,
      offen: R.v(0.4, 0.78),
      bog: 0.35,
      seg: fein > 0.7 ? 3 : 1,
      w0: R() * 6,
      gl: 0.6,
    });
    B.teller({
      c: add3(P[4], N, r * 0.12),
      n: N,
      r: r * o.mitte,
      hoch: 0.12,
      zelle: 'moh_mitte',
      f: [1, 1, 1, 1],
      seg: 8,
      w0: R() * 6,
      gl: 0.5,
    });
    if (w === 'bl') B.offen(add3(P[4], N, r * 0.16), N, r * 0.4);
  }
}
export { mohnblueten };
const M = {
  klatschmohn: [0.58, 0.25],
  kornblume: [0.6, 0.25],
  rotklee: [0.3, 0.3],
  weissklee: [0.17, 0.32],
  pfingstrose: [0.8, 0.75],
  taglilie: [0.75, 0.65],
  phlox: [0.95, 0.45],
  schafgarbe: [0.65, 0.45],
  tuerkenmohn: [0.8, 0.55],
  zierlauch: [0.95, 0.3],
  purpurgloeckchen: [0.45, 0.42],
  eisenkraut: [1.25, 0.45],
  wolfsmilch: [0.38, 0.42],
  steinkraut: [0.16, 0.45],
};
export const STAUDEN_E = Object.fromEntries(
  Object.entries(E).map(([k, bau]) => [k, { hoch: M[k][0], breit: M[k][1], bau }])
);
