// ===================== natur-stauden 4: daisies and grasses – built the way they grow (STAUDEN_C, pure) =====================
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { ton, wie, mal, add3, bogen, wehen, korbblume, stielblaetter } from './gb_staude_a.js';
import { wahl } from './gb_staude_b.js';
const { sin, cos, PI, min, max, sqrt, abs, round, pow, floor, hypot } = Math,
  { Q, PROF, zahn, laub, blueh, hex, clamp, misch, glatt, norm, richt, rausch, ATLAS } = K,
  P2 = 2 * PI;
const anteil = s => min(1, s.bl + s.kn + s.vb + s.sa);

// ------------------------------------------------ pictures the daisies share ------------------------------------------------
// the yellow middle: hundreds of tubular florets in spirals, the outer ones open, the inner ones still buds
ATLAS.melde('korb_mitte', 112, 112, (Z, R) => {
  Z.rund({
    x: 56,
    y: 56,
    r: 55,
    far: (q, f, x, y) => {
      Q[0] = 0.62 - 0.2 * q;
      Q[1] = 0.4 - 0.16 * q;
      Q[2] = 0.05;
      Q[3] = 14 * (1 - q * q);
    },
    d: 0,
    g: 0.2,
  });
  for (let i = 210; i > 0; i--) {
    const q = sqrt(i / 210),
      a = i * 2.39996,
      x = 56 + cos(a) * q * 51,
      y = 56 + sin(a) * q * 51,
      r = misch(2.4, 3.9, q);
    Z.punkt(x, y, r, {
      c: q < 0.4 ? '#c9b03a' : '#f0c02e',
      c1: q < 0.4 ? '#8f8a2a' : '#c98a14',
      licht: 0.75,
      z: 14 * (1 - q * q),
      sch: [1, -1.5, 2.4, 0.4],
    });
    if (q > 0.55 && R() < 0.6) Z.punkt(x + R.um(0, 1.4), y + R.um(0, 1.4), 1.3, { c: '#ffe27a', licht: 0.4, z: 15 });
  }
});
// rays seen from above, n of them round a clear middle; far(t, s) their colour
const kranz =
  (n, l0, b, far, o = {}) =>
  (Z, R) => {
    const m = Z.w / 2;
    for (let run = 0; run < 2; run++)
      for (let i = run; i < n; i += 2) {
        const w = ((i + R.um(0, 0.16)) / n) * P2,
          l = (m - 1) * R.v(0.92, 1) - l0;
        Z.blatt({
          x: m + sin(w) * l0,
          y: m + cos(w) * l0,
          w: w + R.um(0, 0.05),
          l,
          b: b * R.v(0.88, 1.08),
          prof: o.prof || PROF.zunge,
          kerbe: o.kerbe || null,
          bieg: R.um(0, 0.05),
          far: far(R),
          d: 0.75,
          g: 0.28,
          z: run * 4,
          sch: run ? [1, -2, 5, 0.26] : null,
        });
      }
  };
ATLAS.melde(
  'mar_strahlen',
  208,
  208,
  kranz(
    23,
    20,
    11.5,
    R => {
      const k = R.v(-0.03, 0.03);
      return (t, s, x, y) => {
        // white, a little grey-green at the foot, two folds along it
        const h =
          0.915 +
          k +
          0.035 * cos(s * 6.3) -
          0.09 * (1 - glatt(0, 0.3, t)) -
          0.05 * pow(abs(s), 5) +
          0.02 * (rausch(x * 0.2, y * 0.2) - 0.5);
        Q[0] = h;
        Q[1] = h * 0.995;
        Q[2] = h * 0.955;
        Q[3] = 2.4 * cos(s * 6.3);
      };
    },
    { kerbe: s => 0.03 * pow(abs(cos(s * 4.4)), 4) + 0.03 * s * s }
  )
);
// asters: twice as many, narrow, pale – tinted by the plant
ATLAS.melde(
  'ast_strahlen',
  176,
  176,
  kranz(47, 16, 4.6, R => {
    const k = R.v(-0.07, 0.05);
    return (t, s) => {
      const h = 0.8 + k + 0.09 * t - 0.08 * s * s;
      Q[0] = h;
      Q[1] = h;
      Q[2] = h;
      Q[3] = 2 * (1 - s * s);
    };
  })
);
// a daisy as a dish: two rings, the outer hangs or stands (el), the middle a dome
export function gaense(B, o) {
  const { c, n, r, R, fein, zelle, f, el = -0.08, mitte = 0.27, mh = 0.4, fm = [1, 1, 1, 1] } = o,
    N = norm(n);
  B.teller({
    c,
    n: N,
    r,
    zelle,
    f: mal(f, 0.86),
    f1: f,
    seg: fein > 0.7 ? 10 : 7,
    ringe:
      fein > 0.7
        ? [
            [0.45, 0.03],
            [1, el],
          ]
        : [[1, el]],
    w0: R() * 6,
    gl: 0.6,
  });
  B.kuppel({
    c,
    n: N,
    r: r * mitte,
    h: r * mitte * mh,
    zelle: 'korb_mitte',
    f: fm,
    seg: fein > 0.7 ? 8 : 5,
    ringe: fein > 0.7 ? 2 : 1,
    w0: R() * 6,
    gl: 0.7,
  });
}

// ------------------------------------------------ ox-eye daisy ------------------------------------------------
ATLAS.melde('mar_blatt', 72, 224, (Z, R) => {
  Z.blatt({
    x: 36,
    y: 1,
    l: 222,
    b: 30,
    prof: t => 0.24 + 0.76 * pow(sin(PI * pow(0.06 + 0.92 * t, 1.5)), 0.8) * (t > 0.94 ? (1 - t) / 0.06 : 1),
    zahn: (t, q) => {
      const x = t * 7 + (q < 0 ? 0.5 : 0),
        f = x - floor(x);
      return 1 - 0.36 * (1 - f) * (t > 0.12 ? 1 : 0);
    },
    far: laub({
      c0: '#44622f',
      c1: '#557840',
      ader: '#8fa671',
      n: 6,
      auf: 0.55,
      k: 0.45,
      w: 0.13,
      rib: 0.1,
      fleck: 0.22,
      falte: 0.1,
      hoch: 1.4,
      s0: R() * 9,
    }),
    d: 0.4,
    g: 0.42,
  });
});
function margerite(B, s) {
  const { R, fein, g } = s,
    h = 0.68 * misch(0.25, 1, g);
  B.ao = (x, y, z) => misch(0.28, 1, glatt(0, 0.5, y / 0.68 + hypot(x, z) * 0.9));
  B.wind = wehen(0.75, 0.12);
  const f = () => (R() < s.gelb ? [1.7, 1.2, 0.5, 1] : wie(R, 0.14)),
    nb = round(26 * misch(1, fein, 0.55));
  for (let i = 0; i < nb; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      l = R.v(0.1, 0.17) * misch(0.5, 1, g);
    B.blatt({
      p: [cos(a) * 0.05 * R(), 0, sin(a) * 0.05 * R()],
      d: richt(a, R.v(0.35, 1.1)),
      l,
      b: l * 0.17,
      zelle: 'mar_blatt',
      f: f(),
      seg: 2,
      bog: R.v(0.5, 1.2),
      drall: R.um(0, 0.4),
    });
  }
  const n = round(17 * misch(1, fein, 0.3));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.4),
      u = sqrt((i + 0.5) / n),
      l = h * R.v(0.72, 1.02),
      P = bogen([cos(a) * 0.08 * u, 0, sin(a) * 0.08 * u], richt(a, 1.53 - u * 0.36), l, 3, R.um(-0.16, 0.16)),
      c = s.tr > 0.6 ? ton('#94815a') : ton('#728a4c');
    B.band({ P, r: [0.002, 0.0017, 0.0015, 0.0013], zelle: 'stiel', f: [mal(c, 0.72), c, c, c] });
    if (s.tr < 0.7)
      stielblaetter(B, P, {
        R,
        n: fein > 0.7 ? 6 : 3,
        von: 0.08,
        bis: 0.72,
        l: 0.075,
        b: 0.011,
        zelle: 'mar_blatt',
        f,
        el: 0.55,
        bog: 0.6,
        falte: 0,
        seg: 1,
        a0: a,
      });
    if (R() > anteil(s)) continue;
    const w = wahl(s),
      N = norm(add3(P.t, [cos(a) * 0.35 + R.um(0, 0.25), 0.55, sin(a) * 0.35 + R.um(0, 0.25)])),
      r = R.v(0.024, 0.029);
    if (w === 'bl' || w === 'vb') {
      gaense(B, {
        c: P[3],
        n: N,
        r,
        R,
        fein,
        zelle: 'mar_strahlen',
        f: w === 'vb' ? [0.82, 0.72, 0.58, 1] : wie(R, 0.03),
        el: w === 'vb' ? -0.5 : R.v(-0.2, 0.06),
        fm: w === 'vb' ? [0.7, 0.55, 0.6, 1] : [1, 1, 1, 1],
      });
      if (w === 'bl') B.offen(add3(P[3], N, 0.004), N, r * 0.7);
    } else if (w === 'kn')
      B.kuppel({
        c: P[3],
        n: P.t,
        r: 0.006,
        h: 0.0065,
        zelle: 'stiel',
        f: ton('#8d9a62'),
        seg: 6,
        ringe: 2,
        tief: 0.6,
      });
    else B.kuppel({ c: P[3], n: N, r: 0.0075, h: 0.004, zelle: 'ech_samen', f: [2, 1.8, 1.5, 1], seg: 6, ringe: 1 });
  }
}

// ------------------------------------------------ yellow coneflower ------------------------------------------------
ATLAS.melde('rud_blatt', 96, 224, (Z, R) => {
  Z.blatt({
    x: 48,
    y: 1,
    l: 222,
    b: 42,
    prof: t => (t < 0.16 ? 0.12 + t * 0.5 : pow(sin(PI * pow((t - 0.1) / 0.9, 0.7)), 0.85)),
    zahn: zahn(5, 0.08),
    far: laub({
      c0: '#3c5a29',
      c1: '#486a32',
      ader: '#87a067',
      n: 4,
      auf: 0.8,
      k: 0.5,
      w: 0.1,
      rib: 0.07,
      fleck: 0.28,
      rand: '#5a7a3e',
      falte: 0.1,
      hoch: 1.8,
      s0: R() * 9,
      netz: 0.13,
    }),
    d: 0.4,
    g: 0.36,
  });
});
ATLAS.melde('rud_strahl', 72, 184, (Z, R) => {
  Z.blatt({
    x: 36,
    y: 1,
    l: 182,
    b: 32,
    prof: t => min(1, 0.4 + pow(t, 0.7) * 0.9) * pow(max(0, 1 - pow(t, 8)), 0.55),
    kerbe: s => 0.03 * pow(abs(cos(s * 3.4)), 6) + 0.02 * s * s,
    far: (t, s, x, y) => {
      const A = hex('#d08a12'),
        C = hex('#eeb21e'),
        E = hex('#f7c935'),
        l = (rausch(s * 8 + 3, t * 2) - 0.5) * 0.16,
        f = cos(s * 6.4),
        h = 1 + l + 0.07 * f - 0.1 * pow(abs(s), 6);
      for (let j = 0; j < 3; j++)
        Q[j] = clamp(misch(misch(A[j], C[j], glatt(0, 0.4, t)), E[j], glatt(0.5, 1, t)) * h, 0, 1);
      Q[3] = f * 2.4 + l * 4;
    },
    d: 0.8,
    g: 0.28,
  });
});
ATLAS.melde('rud_kegel', 96, 96, (Z, R) => {
  Z.rund({
    x: 48,
    y: 48,
    r: 47,
    far: (q, f) => {
      Q[0] = 0.13;
      Q[1] = 0.075;
      Q[2] = 0.05;
      Q[3] = 0;
    },
    d: 0,
    g: 0.2,
  });
  for (let i = 170; i > 0; i--) {
    const q = sqrt(i / 170),
      a = i * 2.39996,
      x = 48 + cos(a) * q * 43,
      y = 48 + sin(a) * q * 43;
    Z.punkt(x, y, misch(2.2, 3.4, q), {
      c: '#4a2f22',
      c1: '#1e120c',
      licht: 0.9,
      z: 12 * (1 - q),
      g: 0.4,
      sch: [1, -1.5, 2.2, 0.4],
    });
    if (q > 0.72 && q < 0.95 && R() < 0.45)
      Z.punkt(x + R.um(0, 2), y + R.um(0, 2), 1.4, { c: '#d9a52a', licht: 0.3, z: 14 });
  }
});
function sonnenhutGelb(B, s) {
  const { R, fein, g } = s,
    h = 0.62 * misch(0.25, 1, g);
  B.ao = (x, y, z) => misch(0.25, 1, glatt(0, 0.55, y / 0.62 + hypot(x, z) * 0.9));
  B.wind = wehen(0.7, 0.07);
  const f = () => (R() < s.gelb ? [1.8, 1.2, 0.5, 1] : wie(R, 0.14)),
    dur = s.tr > 0.6,
    nb = round(24 * misch(1, fein, 0.55) * (1 - s.tr));
  for (let i = 0; i < nb; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      l = R.v(0.13, 0.2) * misch(0.5, 1, g);
    B.blatt({
      p: [cos(a) * 0.06 * R(), 0, sin(a) * 0.06 * R()],
      d: richt(a, R.v(0.35, 1.05)),
      l,
      b: l * 0.2,
      zelle: 'rud_blatt',
      f: f(),
      seg: 2,
      bog: R.v(0.6, 1.3),
      drall: R.um(0, 0.4),
    });
  }
  const n = round(17 * misch(1, fein, 0.3));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.4),
      u = sqrt((i + 0.5) / n),
      l = h * R.v(0.72, 1.02),
      P = bogen([cos(a) * 0.09 * u, 0, sin(a) * 0.09 * u], richt(a, 1.53 - u * 0.38), l, 3, R.um(-0.12, 0.14)),
      c = dur ? ton('#6d553c') : ton('#5f7a40');
    B.band({ P, r: [0.0022, 0.002, 0.0018, 0.0016], zelle: 'stiel', f: [mal(c, 0.72), c, c, c] });
    if (!dur)
      stielblaetter(B, P, {
        R,
        n: fein > 0.7 ? 5 : 3,
        von: 0.1,
        bis: 0.75,
        l: 0.1,
        b: 0.019,
        zelle: 'rud_blatt',
        f,
        el: 0.55,
        bog: 0.8,
        falte: 0,
        seg: 1,
        a0: a,
      });
    if (R() > anteil(s)) continue;
    const w = wahl(s),
      N = norm(add3(P.t, [cos(a) * 0.3 + R.um(0, 0.25), 0.55, sin(a) * 0.3 + R.um(0, 0.25)]));
    if (w === 'bl' || w === 'vb') {
      korbblume(B, {
        c: P[3],
        n: N,
        R,
        fein,
        strahlen: 13,
        l: R.v(0.027, 0.032),
        b: 0.0062,
        haengt: w === 'vb' ? 0.9 : R.v(-0.02, 0.24),
        bog: 0.35,
        seg: 1,
        zelle: 'rud_strahl',
        kegel: 'rud_kegel',
        kr: 0.0085,
        kh: 0.0075,
        f: w === 'vb' ? [0.75, 0.55, 0.5, 1] : wie(R, 0.07),
      });
      if (w === 'bl') B.offen(add3(P[3], N, 0.007), N, 0.014);
    } else if (w === 'kn')
      B.kuppel({ c: P[3], n: N, r: 0.008, h: 0.006, zelle: 'stiel', f: ton('#7d8a4a'), seg: 6, ringe: 2, tief: 0.4 });
    else
      B.kuppel({
        c: P[3],
        n: N,
        r: 0.0085,
        h: 0.0085,
        zelle: 'rud_kegel',
        f: [0.9, 0.9, 0.9, 1],
        seg: 7,
        ringe: 2,
        tief: 0.3,
      });
  }
}

// ------------------------------------------------ autumn aster ------------------------------------------------
ATLAS.melde('ast_zweig', 104, 256, (Z, R) => {
  // the leafy end of a stalk: narrow leaves one after the other, clasping
  Z.strich(
    [
      [52, 0],
      [53, 250],
    ],
    { b0: 2.6, b1: 1.6, c: '#75824f', c1: '#83945c' }
  );
  for (let i = 0; i < 17; i++) {
    const t = i / 17,
      s = i % 2 ? 1 : -1;
    Z.blatt({
      x: 52,
      y: 4 + t * 232,
      w: s * R.v(0.6, 0.95),
      l: misch(52, 30, t) * R.v(0.9, 1.1),
      b: misch(7, 4.6, t),
      bieg: s * 0.12,
      prof: PROF.lanz,
      far: laub({
        c0: '#46612f',
        c1: '#5d7c40',
        ader: '#8fa671',
        n: 3,
        auf: 0.9,
        k: 0.3,
        rib: 0.12,
        fleck: 0.22,
        falte: 0.1 * s,
        s0: i,
      }),
      d: 0.4,
      g: 0.3,
      z: t * 8,
      sch: [2, -3, 4, 0.36],
    });
  }
});
const ASTERN = ['#7f73c4', '#a487d6', '#c47fae'];
function aster(B, s) {
  const { R, fein, g } = s,
    h = 0.74 * misch(0.25, 1, g),
    farbe = (s.farben || ASTERN)[s.v % 3];
  B.ao = (x, y, z) => misch(0.24, 1, glatt(0, 0.75, y / 0.74 + hypot(x, z) * 0.5));
  B.wind = wehen(0.8, 0.07);
  const n = round(15 * misch(1, fein, 0.35)),
    dur = s.tr > 0.6,
    lf = () => (dur ? [1.2, 0.56, 0.46, 1] : R() < s.gelb ? [1.7, 1.15, 0.5, 1] : wie(R, 0.14));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      u = sqrt((i + 0.5) / n),
      l = h * R.v(0.72, 0.92),
      P = bogen([cos(a) * 0.08 * u, 0, sin(a) * 0.08 * u], richt(a, 1.53 - u * 0.4), l, 3, R.um(-0.1, 0.16)),
      c = dur ? ton('#8a7452') : ton(i % 3 ? '#6d7f48' : '#7c6b48');
    B.band({ P, r: [0.0028, 0.0025, 0.0021, 0.0016], zelle: 'stiel', f: [mal(c, 0.65), mal(c, 0.85), c, c] });
    // leaves all along it: shoots of them, crossed
    // (in winter two withered ones are left low on the stem)
    const m = dur ? 2 : fein > 0.7 ? 7 : 4;
    for (let j = 0; j < m; j++) {
      const t = misch(0.06, dur ? 0.4 : 0.86, j / (m - 1)) * 3,
        k = min(2, floor(t)),
        p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], t - k)),
        w = a + j * 2.4;
      B.blatt({
        p,
        d: norm(add3(P.t, [cos(w) * 0.55, 0, sin(w) * 0.55])),
        n: [cos(w + 1.6), 0.4, sin(w + 1.6)],
        l: 0.14,
        b: 0.03,
        zelle: 'ast_zweig',
        f: lf(),
        seg: 1,
        gl: 0.8,
      });
    }
    // a loose bunch at the end
    if (R() > anteil(s) * 1.05) continue;
    const q = fein > 0.7 ? 5 : 3;
    for (let j = 0; j < q; j++) {
      const w = a + j * 2.39996 + R(),
        e = add3(P[3], P[2], 0),
        t = R.v(0.55, 1),
        p = [0, 1, 2].map(x => misch(P[2][x], P[3][x], t)),
        S = bogen(p, richt(w, R.v(0.55, 1.2)), h * R.v(0.09, 0.2), 1, 0),
        z = wahl(s),
        N = norm(add3([0, 0.75, 0], [cos(w), 0.1, sin(w)], R.v(0.2, 0.8))),
        r = R.v(0.0145, 0.0185) * (fein > 0.7 ? 1 : 1.12);
      void e;
      B.band({ P: S, r: 0.001, zelle: 'stiel', f: c });
      if (z === 'bl' || z === 'vb') {
        gaense(B, {
          c: S[1],
          n: N,
          r,
          R,
          fein: 0.5,
          zelle: 'ast_strahlen',
          f: ton(farbe, R.v(0.92, 1.1) * (z === 'vb' ? 0.7 : 1)),
          el: z === 'vb' ? 0.5 : R.v(-0.1, 0.2),
          mitte: 0.25,
          fm: z === 'vb' ? [0.6, 0.35, 0.8, 1] : [1.02, 0.98, 1, 1],
        });
        if (z === 'bl' && j < 2) B.offen(add3(S[1], N, 0.003), N, r * 0.7);
      } else if (z === 'kn')
        B.kuppel({
          c: S[1],
          n: N,
          r: 0.0042,
          h: 0.0066,
          zelle: 'stiel',
          f: ton(j % 2 ? '#8d9a62' : farbe, 0.9),
          seg: 5,
          ringe: 1,
        });
      else
        B.teller({
          c: S[1],
          n: N,
          r: 0.009,
          hoch: 0.35,
          zelle: 'ast_strahlen',
          f: ton('#cbb795'),
          seg: 6,
          w0: R() * 6,
          gl: 0.2,
        });
    }
  }
}

// ------------------------------------------------ grasses ------------------------------------------------
ATLAS.melde('halm', 40, 256, (Z, R) => {
  // a blade, pale: tinted by its kind; fine veins along it, a lighter midrib, its edge rough and light
  Z.blatt({
    x: 20,
    y: 0,
    l: 255,
    b: 18,
    prof: PROF.halm,
    far: (t, s, x, y) => {
      const v = 0.05 * cos(s * 26) + 0.05 * (rausch(s * 6 + 3, t * 26) - 0.5),
        r = 1 - glatt(0.05, 0.16, abs(s)),
        h = 0.76 + 0.07 * t + v + 0.12 * r + 0.06 * glatt(0.85, 1, abs(s)) - 0.05 * s + 0.08 * (rausch(3, t * 7) - 0.5);
      Q[0] = h * misch(0.99, 1.05, t);
      Q[1] = h;
      Q[2] = h * misch(0.97, 0.9, t);
      Q[3] = 6 * abs(s) - 3 * r + cos(s * 26) * 0.5;
    },
    d: 0.6,
    g: 0.42,
  });
});
// plumes, pale and silky: fl(Z, R) draws hairs and spikelets
const haare = (Z, R, n, wo, l, w, b, h0, h1) => {
  for (let i = 0; i < n; i++) {
    const [x, y, s] = wo(i / n),
      h = R.v(h0, h1);
    Z.blatt({
      x,
      y,
      w: s * R.v(w[0], w[1]),
      l: l * R.v(0.7, 1.2),
      b,
      bieg: s * R.um(0.12, 0.12),
      prof: t => 1 - 0.8 * t,
      far: (t, q) => {
        const k = h * (0.86 + 0.2 * t);
        Q[0] = k;
        Q[1] = k * 0.975;
        Q[2] = k * 0.94;
        Q[3] = 1.5;
      },
      d: 0.85,
      g: 0.35,
      z: i * 0.02,
    });
  }
};
ATLAS.melde('mis_feder', 144, 256, (Z, R) => {
  // eulalia: a fan of silky fingers that hang to one side
  for (let k = 0; k < 11; k++) {
    const u = (k / 10) * 2 - 1,
      la = R.v(0.78, 1.04),
      P = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      // air between them, all ends lean the same way
      P.push([
        72 + u * 5 + (u * 41 + 15) * pow(t, 1.5) * la,
        34 + 214 * la * t * (1 - 0.2 * t * abs(u) - 0.06 * t) - abs(u) * 34 * t,
      ]);
    }
    Z.strich(P, { b0: 0.9, b1: 0.5, c: '#c9b296' });
    haare(
      Z,
      R,
      30,
      t => {
        const q = 0.08 + 0.92 * t,
          j = min(9, floor(q * 10)),
          f = q * 10 - j;
        return [misch(P[j][0], P[j + 1][0], f), misch(P[j][1], P[j + 1][1], f), R() < 0.5 ? -1 : 1];
      },
      12,
      [0.15, 0.75],
      0.9,
      0.72,
      0.98
    );
  }
  Z.strich(
    [
      [72, 0],
      [72, 60],
    ],
    { b0: 1.6, b1: 1.2, c: '#bfae7e' }
  );
});
ATLAS.melde('cal_feder', 56, 256, (Z, R) => {
  // feather reed grass: a narrow upright brush of short branchlets lying close
  Z.strich(
    [
      [28, 0],
      [28, 250],
    ],
    { b0: 1.5, b1: 0.7, c: '#c7b27c' }
  );
  haare(
    Z,
    R,
    420,
    t => [28 + R.um(0, 6) * sin(PI * pow(t, 0.7)), 4 + t * 226, R() < 0.5 ? -1 : 1],
    22,
    [0.04, 0.36],
    1.5,
    0.66,
    0.96
  );
});
ATLAS.melde('pen_feder', 88, 224, (Z, R) => {
  // fountain grass: a bottle brush, long bristles round it, soft spikelets inside
  Z.strich(
    [
      [44, 0],
      [44, 214],
    ],
    { b0: 1.6, b1: 1, c: '#b9a27a' }
  );
  haare(Z, R, 330, t => [44, 14 + t * 186, R() < 0.5 ? -1 : 1], 33, [0.6, 1.25], 0.7, 0.7, 0.98);
  haare(Z, R, 220, t => [44 + R.um(0, 3), 10 + t * 186, R() < 0.5 ? -1 : 1], 14, [0.3, 0.9], 2, 0.6, 0.86);
});
ATLAS.melde('sti_feder', 96, 256, (Z, R) => {
  // feather grass: long fine awns streaming one way
  for (let i = 0; i < 74; i++) {
    const h = R.v(0.74, 0.98),
      s = R.um(0, 1);
    Z.blatt({
      x: 48 + s * 4,
      y: 2 + R() * 70,
      w: s * 0.24,
      l: R.v(130, 215),
      b: 0.75,
      bieg: s * 0.3 + 0.1,
      prof: t => 1 - 0.6 * t,
      far: () => {
        Q[0] = h;
        Q[1] = h * 0.965;
        Q[2] = h * 0.86;
        Q[3] = 1;
      },
      d: 0.9,
      g: 0.45,
    });
  }
  haare(Z, R, 60, t => [48 + R.um(0, 4), 4 + t * 80, R() < 0.5 ? -1 : 1], 16, [0.05, 0.4], 1.7, 0.62, 0.85);
});
ATLAS.melde('fes_feder', 40, 128, (Z, R) => {
  Z.strich(
    [
      [20, 0],
      [20, 122],
    ],
    { b0: 1, b1: 0.6, c: '#c2b586' }
  );
  for (let i = 0; i < 13; i++)
    for (const s of [-1, 1])
      Z.blatt({
        x: 20,
        y: 8 + i * 8.4,
        w: s * 0.34,
        l: 17 * (1 - i / 20),
        b: 3,
        prof: PROF.ei,
        far: blueh({ c0: '#b0a273', c1: '#d2c69a', k: 0.12 }),
        d: 0.5,
        g: 0.3,
        z: i,
      });
});
// a blade is stiff at its foot and nods at its tip
const biege = (w, n) => (n === 4 ? [0.06, 0.16, 0.31, 0.47] : [0.25, 0.75]).map(k => k * w);
// a tuft: blades out of a tight foot, arching over; some dry ones among them; its heads on stems of their own
function gras(o) {
  return (B, s) => {
    const { R, fein, g } = s,
      H = o.h * misch(0.22, 1, g),
      n = round(o.halme * fein),
      br = (o.breit * misch(1, 1 / sqrt(fein), 0.75)) / 2,
      tr = s.tr;
    B.ao = (x, y, z) => misch(0.22, 1, glatt(0, 0.6, y / o.h + hypot(x, z) * 0.35));
    B.wind = wehen(o.h, 0.13);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R.um(0, 0.5),
        u = R(),
        l = H * o.lang * R.v(0.6, 1.08),
        el = misch(1.54, o.steil, u) + R.um(0, 0.07),
        dry = R() < 0.05 + 0.95 * tr + 0.25 * s.gelb,
        f0 = dry ? ton('#b79d68', R.v(0.8, 1.05)) : ton(o.gruen, R.v(0.82, 1.12)),
        f1 = dry ? ton('#cdb684', R.v(0.9, 1.1)) : ton(o.spitze, R.v(0.85, 1.15));
      B.blatt({
        p: [cos(a) * o.fuss * sqrt(u), 0, sin(a) * o.fuss * sqrt(u)],
        d: richt(a + R.um(0, 0.5), el),
        l,
        b: br * R.v(0.75, 1.2),
        zelle: 'halm',
        f: mal(f0, 0.8),
        f1,
        seg: fein > 0.7 ? 4 : 2,
        kurve: biege(o.bogen * R.v(0.5, 1.3), fein > 0.7 ? 4 : 2),
        drall: R.um(0, 1.1),
        gl: 0.8,
      });
    }
    const sh = min(1, s.bl + s.sa + s.vb),
      m = round(o.n * misch(1, fein, 0.4) * sh);
    for (let i = 0; i < m; i++) {
      const a = i * 2.39996 + 1 + R.um(0, 0.4),
        u = sqrt((i + 0.4) / m),
        l = o.h * o.ueber * R.v(0.86, 1.06),
        P = bogen(
          [cos(a) * o.fuss * 0.7 * u, 0, sin(a) * o.fuss * 0.7 * u],
          richt(a, 1.54 - u * o.neig),
          l,
          3,
          o.neig * R.v(0.2, 0.7)
        ),
        reif = R() < s.sa || tr > 0.5,
        c = reif ? ton('#c3aa74') : ton('#93a062'),
        fk = ton(reif ? o.reif : o.bluete, R.v(0.9, 1.12)),
        lk = o.kl * R.v(0.85, 1.12),
        S = bogen(P[3], P.t, lk, fein > 0.7 ? 3 : 2, o.nick ?? 0.4);
      B.band({ P, r: [o.dick, o.dick * 0.9, o.dick * 0.75, o.dick * 0.6], zelle: 'stiel', f: [mal(c, 0.7), c, c, c] });
      B.band({ P: S, r: o.kr, zelle: o.kopf, f: mal(fk, 0.95), links: R() < 0.5, gl: 0.8 });
    }
  };
}
const GRAS = {
  chinaschilf: {
    h: 1.5,
    halme: 116,
    fuss: 0.12,
    breit: 0.015,
    lang: 0.98,
    steil: 1.2,
    bogen: 1.5,
    gruen: '#5a7a34',
    spitze: '#8aa352',
    kopf: 'mis_feder',
    n: 13,
    ueber: 1.12,
    neig: 0.2,
    kl: 0.27,
    kr: 0.075,
    nick: 0.35,
    dick: 0.0032,
    bluete: '#b98a78',
    reif: '#e0d2b4',
  },
  reitgras: {
    h: 1.35,
    halme: 100,
    fuss: 0.1,
    breit: 0.0085,
    lang: 0.62,
    steil: 1.3,
    bogen: 1.0,
    gruen: '#5b7b36',
    spitze: '#8da557',
    kopf: 'cal_feder',
    n: 30,
    ueber: 1.0,
    neig: 0.12,
    kl: 0.25,
    kr: 0.017,
    nick: 0.12,
    dick: 0.0032, // (v25-stimmig: at 1.8 mm the culms were thinner than a pixel from three metres on, their spikes floated over the lawn)
    bluete: '#b49a80',
    reif: '#d5b878',
  },
  lampenputzer: {
    h: 0.72,
    halme: 118,
    fuss: 0.085,
    breit: 0.0062,
    lang: 0.95,
    steil: 1.08,
    bogen: 2.1,
    gruen: '#63823a',
    spitze: '#98ae5e',
    kopf: 'pen_feder',
    n: 24,
    ueber: 0.92,
    neig: 0.6,
    kl: 0.12,
    kr: 0.024,
    nick: 0.4,
    dick: 0.0013,
    bluete: '#8d6f66',
    reif: '#b89c78',
  },
  federgras: {
    h: 0.5,
    halme: 110,
    fuss: 0.05,
    breit: 0.0026,
    lang: 0.95,
    steil: 1.25,
    bogen: 1.7,
    gruen: '#87994f',
    spitze: '#bcb878',
    kopf: 'sti_feder',
    n: 30,
    ueber: 0.82,
    neig: 0.5,
    kl: 0.22,
    kr: 0.022,
    nick: 0.9,
    dick: 0.0008,
    bluete: '#c9b886',
    reif: '#cdb888',
  },
  blauschwingel: {
    h: 0.22,
    halme: 120,
    fuss: 0.045,
    breit: 0.0024,
    lang: 0.95,
    steil: 0.55,
    bogen: 0.5,
    gruen: '#7b989c',
    spitze: '#a9c0c0',
    kopf: 'fes_feder',
    n: 9,
    ueber: 1.5,
    neig: 0.35,
    kl: 0.05,
    kr: 0.0075,
    nick: 0.3,
    dick: 0.0008,
    bluete: '#b5ae88',
    reif: '#cbb98c',
  },
};

// ------------------------------------------------ thyme ------------------------------------------------
ATLAS.melde('thy_zweig', 96, 192, (Z, R) => {
  Z.strich(
    [
      [48, 0],
      [50, 100],
      [48, 180],
    ],
    { b0: 2, b1: 1.2, c: '#8a6a4c', c1: '#8f8a58' }
  );
  for (let i = 0; i < 13; i++)
    for (const s of [-1, 1]) {
      const t = i / 13;
      Z.blatt({
        x: 48,
        y: 5 + t * 172,
        w: s * R.v(0.7, 1.15),
        l: misch(25, 15, t) * R.v(0.85, 1.15),
        b: misch(6.6, 4.6, t),
        prof: PROF.ei,
        far: laub({
          c0: '#4f6a36',
          c1: '#738f52',
          ader: '#93aa6c',
          n: 3,
          k: 0.25,
          rib: 0.14,
          rand: '#8aa266',
          fleck: 0.24,
          falte: 0.1 * s,
          s0: i + s,
        }),
        d: 0.35,
        g: 0.42,
        z: t * 8 + (s > 0 ? 1 : 0),
        sch: [1.5, -2.5, 4, 0.4],
      });
    }
});
ATLAS.melde('thy_bluete', 112, 112, (Z, R) => {
  // a round head of tiny lipped flowers
  for (let i = 0; i < 38; i++) {
    const q = sqrt((i + 0.5) / 38),
      a = i * 2.39996,
      x = 56 + cos(a) * q * 40,
      y = 56 + sin(a) * q * 40,
      w = PI / 2 - a;
    if (i % 3 === 0)
      Z.blatt({
        x: x - sin(w) * 6,
        y: y - cos(w) * 6,
        w,
        l: 14,
        b: 4,
        prof: PROF.ei,
        far: blueh({ c0: '#6b5a52', c1: '#8a5a72', k: 0.1 }),
        d: 0.3,
        g: 0.2,
        z: 2,
      });
    for (const [dw, l] of [
      [-0.8, 0.8],
      [0, 1],
      [0.8, 0.8],
      [PI, 0.7],
    ])
      Z.blatt({
        x,
        y,
        w: w + dw,
        l: 12 * l,
        b: 5 * l,
        prof: PROF.zunge,
        far: blueh({ c0: '#9a4f94', c1: '#c585c0', c2: '#dba9d6', k: 0.08 }),
        d: 0.7,
        g: 0.3,
        z: 10 * (1 - q),
        sch: [1, -2, 4, 0.3],
      });
  }
});
function thymian(B, s) {
  const { R, fein } = s;
  B.ao = (x, y, z) => misch(0.34, 1, glatt(0, 0.05, y + 0.02 * hypot(x, z)));
  B.wind = () => 0.002;
  // a mat: shoots all over it, those at its rim lying outwards
  const m = round(230 * fein),
    gr = 1 / sqrt(fein);
  for (let i = 0; i < m; i++) {
    const q = sqrt((i + 0.5) / m) * R.v(0.92, 1.06),
      a = i * 2.39996 + R.um(0, 0.3),
      l = R.v(0.03, 0.045) * misch(1, gr, 0.7);
    B.blatt({
      p: [cos(a) * q * 0.185, 0.022 * (1 - q * q) * R(), sin(a) * q * 0.185],
      d: norm([cos(a) * q * 0.9 + R.um(0, 0.5), 1.05 - 0.7 * q, sin(a) * q * 0.9 + R.um(0, 0.5)]),
      n: [cos(a), 0.8, sin(a)],
      l,
      b: l * 0.29,
      zelle: 'thy_zweig',
      f: wie(R, 0.16, 0.75),
      f1: wie(R, 0.16, 1.05),
      seg: 1,
      bog: 0,
      drall: R.um(0, 1),
    });
  }
  const n = round(70 * s.bl * misch(1, fein, 0.6));
  for (let i = 0; i < n; i++) {
    const a = R() * P2,
      q = sqrt(R()),
      p = [cos(a) * q * 0.2, 0.02 + 0.05 * (1 - q * q) + R.v(0.006, 0.022), sin(a) * q * 0.2],
      N = norm([cos(a) * q * 0.7 + R.um(0, 0.3), 1, sin(a) * q * 0.7 + R.um(0, 0.3)]);
    B.teller({
      c: p,
      n: N,
      r: R.v(0.007, 0.0105) * misch(1.3, 1, fein),
      hoch: -0.4,
      zelle: 'thy_bluete',
      f: wie(R, 0.12),
      seg: fein > 0.7 ? 6 : 5,
      w0: R() * 6,
      gl: 0.5,
    });
    if (i < 14) B.offen(p, N, 0.006);
  }
}

export const STAUDEN_C = Object.assign(
  {
    margerite: { hoch: 0.7, breit: 0.42, bau: margerite },
    sonnenhut_gelb: { hoch: 0.65, breit: 0.42, bau: sonnenhutGelb },
    aster: { hoch: 0.75, breit: 0.5, bau: aster },
    thymian: { hoch: 0.055, breit: 0.42, bau: thymian },
  },
  Object.fromEntries(
    Object.entries(GRAS).map(([k, o]) => [
      k,
      {
        hoch: { chinaschilf: 1.7, reitgras: 1.45, lampenputzer: 0.75, federgras: 0.5, blauschwingel: 0.26 }[k],
        bau: gras(o),
      },
    ])
  )
);
