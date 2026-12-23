// ===================== natur-stauden 3: catmint, meadow sage, stonecrop, rose, cranesbill, delphinium – built the way they grow (STAUDEN_B, pure) =====================
// As gb_staude_a.js: first the pictures of a kind (painted once), then the plant from its shoots.
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { ton, wie, mal, add3, bogen, buschAO, wehen, lippe, stielblaetter } from './gb_staude_a.js';
const { sin, cos, PI, min, max, sqrt, abs, round, pow, floor, hypot, exp } = Math,
  { Q, PROF, zahn, laub, blueh, hex, clamp, misch, glatt, norm, kreuz, dreh, richt, rausch, ATLAS } = K,
  P2 = 2 * PI;
// one of a list by the plant's variant, so that near and far show the same colour
const vonV = (L, v) => L[v % L.length];

// a rounded bush of shoots whose tips lie on a dome: n shoots, r and h of the dome, l long, b half broad
export function dom(B, s, o) {
  const { R, fein } = s,
    {
      n: n0,
      r,
      h,
      l,
      b,
      zelle,
      f = null,
      auf = 0.42,
      bog = -0.3,
      el0 = 1.5,
      el1 = 0.12,
      k = 0.62,
      d = 0.1,
      gl = 1,
      haengt = 0,
      stiele = null,
    } = o,
    n = round(n0 * fein),
    gr = 1 / sqrt(fein);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.4),
      u = (i + 0.5) / n,
      el = misch(el0, el1, pow(u, k)) + R.um(0, 0.1),
      e = richt(a, el),
      lg = l * R.v(0.84, 1.14) * misch(1, gr, 0.6),
      rr = R.v(0.86, 1.08),
      tip = [e[0] * r * rr, 0.02 + e[1] * h * rr, e[2] * r * rr],
      dd = norm(add3(e, [0, auf, 0])),
      p = add3(tip, dd, -lg);
    p[1] = max(p[1], 0.005);
    // every second one with the stalk it grows on, out of the crown
    if (stiele && i % 2 === 0)
      B.band({ P: [[e[0] * 0.02, 0, e[2] * 0.02], add3(p, dd, lg * 0.1)], r: 0.0016, zelle: 'stiel', f: stiele });
    B.blatt({
      p,
      d: norm(add3(dd, [0, -0.1, 0])),
      n: norm(add3([0, 1, 0], e, 0.3)),
      l: lg,
      b: b * gr,
      zelle: Array.isArray(zelle) ? zelle[i % zelle.length] : zelle,
      f: f ? f(0.8) : wie(R, d, 0.8),
      f1: f ? f(1.05) : wie(R, d, 1.05),
      seg: fein > 0.7 ? 2 : 1,
      bog: bog + haengt * u,
      drall: R.um(0, 1.1),
      gl,
    });
  }
}
// which stage a stalk's flower is in: 'bl' open, 'kn' bud, 'vb' faded, 'sa' seed – by the shares of the day
export const wahl = s => {
  const x = s.R() * (s.bl + s.kn + s.vb + s.sa || 1);
  return x < s.bl ? 'bl' : x < s.bl + s.kn ? 'kn' : x < s.bl + s.kn + s.vb ? 'vb' : 'sa';
};
const anteil = s => min(1, s.bl + s.kn + s.vb + s.sa);

// ------------------------------------------------ catmint ------------------------------------------------
ATLAS.melde('nep_zweig', 128, 256, (Z, R) => {
  // a shoot (10 cm): soft grey-green leaves in crossed pairs, heart-shaped at the foot, round teeth
  Z.strich(
    [
      [64, 0],
      [66, 90],
      [63, 180],
      [64, 240],
    ],
    { b0: 3, b1: 1.8, c: '#86946f', c1: '#9aa886', haar: 0.12 }
  );
  const L = [];
  for (let i = 0; i < 8; i++) {
    const t = i / 7.6;
    for (const s of [-1, 1])
      L.push([
        64,
        10 + t * 206,
        s * misch(1.2, 0.5, t) * R.v(0.9, 1.1),
        misch(58, 26, t) * R.v(0.9, 1.1) * (i % 2 ? 1 : 0.72),
        t,
      ]);
  }
  L.push([64, 224, 0.1, 26, 1]);
  for (const [x, y, w, l, t] of L)
    Z.blatt({
      x: x + sin(w) * 5,
      y: y + cos(w) * 5,
      w,
      l,
      b: l * 0.34,
      bieg: -0.12 * w,
      prof: PROF.herz,
      zahn: zahn(7, 0.16, false),
      far: laub({
        c0: t < 0.4 ? '#647d4a' : '#738f58',
        c1: '#8ba56c',
        ader: '#5f7050',
        n: 5,
        k: 0.42,
        w: 0.14,
        rib: 0.09,
        rand: '#a7b794',
        fleck: 0.22,
        falte: 0.1,
        hoch: 1.6,
        s0: x + y,
        netz: 0.1,
      }),
      d: 0.45,
      g: 0.22,
      z: t * 12,
      sch: [2, -3, 5, 0.38],
    });
});
const nepAehre =
  (offen, trocken = false) =>
  (Z, R) => {
    Z.strich(
      [
        [36, 0],
        [37, 130],
        [36, 246],
      ],
      { b0: 2.3, b1: 1.3, c: trocken ? '#a3947a' : '#8d9a78', c1: trocken ? '#96876e' : '#8a83a0' }
    );
    [0.08, 0.27, 0.43, 0.56, 0.67, 0.76, 0.84, 0.905, 0.955].forEach((t, k) => {
      const y = t * 248,
        gr = 1 - 0.5 * pow(max(0, t - 0.35) / 0.65, 1.3),
        n = k > 6 ? 5 : 8;
      // two small leaves under every whorl
      if (!trocken && k < 6)
        for (const s of [-1, 1])
          Z.blatt({
            x: 36,
            y: y - 3,
            w: s * 1.35,
            l: 17 * gr,
            b: 5 * gr,
            prof: PROF.ei,
            far: laub({ c0: '#77896a', c1: '#8f9f80', n: 4, k: 0.3 }),
            d: 0.4,
            g: 0.2,
            z: 2,
          });
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 - 1,
          w = u * 1.35 + R.um(0, 0.12),
          l = 14 * gr * R.v(0.85, 1.15);
        Z.blatt({
          x: 36 + u * 4,
          y,
          w,
          l,
          b: 3.6 * gr,
          prof: t2 => pow(sin(PI * pow(t2 * 0.84 + 0.12, 0.9)), 0.6),
          far: blueh({
            c0: trocken ? '#8f8066' : '#7c7f86',
            c1: trocken ? '#b0a083' : '#8480b4',
            c2: trocken ? '#8a7a62' : '#6b64a0',
            n: 5,
            k: 0.14,
          }),
          d: 0.3,
          g: 0.2,
          z: 6 + (1 - abs(u)) * 6,
          sch: [1, -2, 3, 0.35],
        });
        if (!trocken && R() < offen)
          lippe(
            Z,
            R,
            36 + u * 4 + sin(w) * l * 1.12,
            y + cos(w) * l * 1.12,
            w * 0.75 + R.um(0, 0.5),
            R.v(7.6, 10) * misch(0.72, 1, gr),
            '#8f93dd',
            '#b6b9f0',
            '#6a62b4'
          );
      }
    });
  };
ATLAS.melde('nep_bluete', 72, 256, nepAehre(0.62));
ATLAS.melde('nep_bluete2', 72, 256, nepAehre(0.4));
ATLAS.melde('nep_knospe', 72, 256, nepAehre(0.04));
ATLAS.melde('nep_samen', 72, 256, nepAehre(0, true));
function katzenminze(B, s) {
  const { R, fein } = s,
    g = s.g,
    r = 0.27 * misch(0.45, 1, g),
    h = 0.27 * misch(0.35, 1, g);
  B.ao = buschAO(r, h, 0.2);
  B.wind = (x, y) => (y > h * 0.8 ? 0.35 * (y - h * 0.8) : 0.03 * y);
  const st = ton('#7d8a66', 0.55);
  dom(B, s, {
    n: 96,
    r,
    h,
    l: 0.12 * misch(0.6, 1, g),
    b: 0.033,
    zelle: 'nep_zweig',
    auf: 0.35,
    bog: -0.15,
    haengt: 0.5,
    stiele: st,
  });
  dom(B, s, { n: 26, r: r * 0.62, h: h * 0.72, l: 0.11 * misch(0.6, 1, g), b: 0.036, zelle: 'nep_zweig', auf: 0.5 });
  const ns = round(52 * anteil(s) * misch(1, fein, 0.5));
  for (let i = 0; i < ns; i++) {
    const a = i * 2.39996 + R.um(0, 0.5),
      u = sqrt((i + 0.5) / ns),
      e = richt(a, misch(1.45, 0.42, u) + R.um(0, 0.12)),
      p = [e[0] * r * 0.72, 0.02 + e[1] * h * 0.78, e[2] * r * 0.72],
      w = wahl(s),
      la = R.v(0.1, 0.15),
      P = bogen(p, norm(add3(e, [0, 0.25, 0])), 0.075 + la, 3, R.um(-0.15, 0.4)),
      z =
        w === 'bl'
          ? R() < 0.6
            ? 'nep_bluete'
            : 'nep_bluete2'
          : w === 'kn'
            ? 'nep_knospe'
            : w === 'vb'
              ? 'nep_bluete2'
              : 'nep_samen';
    B.band({ P: P.slice(0, 2), r: 0.0012, zelle: 'stiel', f: ton('#8d9c78') });
    B.band({
      P: P.slice(1),
      r: [0.0165, 0.0165, 0.013],
      zelle: z,
      f: w === 'vb' ? [0.8, 0.74, 0.7, 1] : wie(R, 0.12),
      links: R() < 0.5,
    });
    if (w === 'bl') B.offen(P[2], add3([cos(a), 0.5, sin(a)], e, 0.4), 0.01);
  }
}

// ------------------------------------------------ meadow sage ------------------------------------------------
ATLAS.melde('sal_blatt', 80, 224, (Z, R) => {
  Z.blatt({
    x: 40,
    y: 2,
    l: 218,
    b: 33,
    prof: t => (t < 0.06 ? 0.16 : pow(sin(PI * pow((t - 0.04) / 0.96, 0.6)), 0.8)),
    zahn: zahn(15, 0.09, false),
    far: laub({
      c0: '#566b42',
      c1: '#66804e',
      ader: '#8fa277',
      n: 9,
      auf: 0.42,
      k: 0.55,
      w: 0.2,
      rib: 0.08,
      fleck: 0.25,
      rand: '#7d9166',
      hoch: 2.4,
      s0: R() * 9,
      netz: 0.16,
    }),
    d: 0.4,
    g: 0.25,
  });
});
const salAehre =
  (art = 'bl', weiss = false) =>
  (Z, R) => {
    const tr = art === 'sa',
      // stalk, calyx, petals – the white one's calyx is green
      F = weiss
        ? ['#6f8450', '#7f9458', '#557040', '#8ea768', '#6f8a4e', '#cfd0d8', '#ecebf0', '#fbfafc']
        : ['#6d5f78', '#5b3f86', '#4a3266', '#6a4a94', '#543579', '#4b349c', '#6a51c4', '#8d78dc'];
    Z.strich(
      [
        [28, 0],
        [28, 250],
      ],
      { b0: 2.4, b1: 1.4, c: tr ? '#8f7a5e' : F[0], c1: tr ? '#7d6a52' : F[1] }
    );
    for (let k = 0; k < 19; k++) {
      const t = 0.03 + k * 0.051,
        y = t * 250,
        gr = 1 - 0.55 * pow(t, 2.2);
      for (let i = 0; i < 6; i++) {
        const u = ((i + 0.5 + (k % 2) * 0.35) / 6) * 2 - 1,
          w = u * 1.3 + R.um(0, 0.14),
          l = 13 * gr * R.v(0.9, 1.15);
        Z.blatt({
          x: 28 + u * 3,
          y,
          w,
          l,
          b: 4.2 * gr,
          prof: PROF.ei,
          far: blueh({
            c0: tr ? '#6b5844' : F[2],
            c1: tr ? '#a18c6e' : F[3],
            c2: tr ? '#7e6a52' : F[4],
            n: 4,
            k: 0.14,
          }),
          d: 0.3,
          g: 0.25,
          z: 6 + (1 - abs(u)) * 5,
          sch: [1, -2, 3, 0.35],
        });
        if (!tr && t < (art === 'bl' ? 0.72 : 0.12) && R() < 0.62) {
          const x = 28 + u * 3 + sin(w) * l * 1.1,
            Y = y + cos(w) * l * 1.1;
          for (const [dw, q] of [
            [0, 1],
            [0.7, 0.62],
            [-0.7, 0.62],
          ])
            Z.blatt({
              x,
              y: Y,
              w: w * 0.9 + dw,
              l: 10 * q * gr,
              b: 3.4 * q,
              bieg: 0.3 * Math.sign(u),
              prof: PROF.zunge,
              far: blueh({ c0: F[5], c1: F[6], c2: F[7], k: 0.1 }),
              d: 0.7,
              g: 0.35,
              z: 12,
              sch: [1, -1, 2, 0.25],
            });
        }
      }
    }
  };
ATLAS.melde('sal_bluete', 56, 256, salAehre('bl'));
ATLAS.melde('sal_knospe', 56, 256, salAehre('kn'));
ATLAS.melde('sal_samen', 56, 256, salAehre('sa'));
ATLAS.melde('sal_bluete_w', 56, 256, salAehre('bl', true));
ATLAS.melde('sal_knospe_w', 56, 256, salAehre('kn', true));
function salbei(B, s) {
  const { R, fein, g } = s,
    h = 0.5 * misch(0.3, 1, g);
  B.ao = (x, y, z) => misch(0.24, 1, glatt(0, 0.6, y / 0.5 + hypot(x, z) * 0.9));
  B.wind = wehen(0.55, 0.1);
  const f = () => (R() < s.gelb ? [1.6, 1.15, 0.5, 1] : wie(R, 0.13));
  const nb = round(20 * misch(1, fein, 0.6));
  for (let i = 0; i < nb; i++) {
    const a = i * 2.39996,
      l = R.v(0.1, 0.16) * misch(0.5, 1, g);
    B.blatt({
      p: [cos(a) * 0.04, 0.01, sin(a) * 0.04],
      d: richt(a, R.v(0.35, 1)),
      l,
      b: l * 0.19,
      zelle: 'sal_blatt',
      f: f(),
      seg: 2,
      falte: fein > 0.7 ? 0.3 : 0,
      bog: R.v(0.5, 1.1),
      drall: R.um(0, 0.4),
    });
  }
  const n = round(27 * misch(1, fein, 0.35));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.4),
      u = sqrt((i + 0.5) / n),
      l = h * R.v(0.62, 0.78),
      P = bogen([cos(a) * 0.07 * u, 0, sin(a) * 0.07 * u], richt(a, 1.52 - u * 0.5), l, 2, R.um(-0.2, 0.12));
    B.band({
      P,
      r: [0.0017, 0.0014, 0.0012],
      zelle: 'stiel',
      f: [ton('#6c6a55', 0.7), ton('#6c6a55'), ton(s.farben ? '#74895a' : '#64516f')],
    });
    if (s.tr < 0.7)
      stielblaetter(B, P, {
        R,
        n: fein > 0.7 ? 4 : 2,
        von: 0.12,
        bis: 0.86,
        l: 0.07,
        b: 0.014,
        zelle: 'sal_blatt',
        f,
        el: 0.35,
        bog: 0.7,
        falte: 0,
        seg: 1,
        paar: true,
        a0: a,
      });
    if (R() > anteil(s)) continue;
    const w = wahl(s),
      la = R.v(0.12, 0.19),
      S = bogen(P[2], P.t, la, 2, R.um(0, 0.12)),
      z = (w === 'bl' ? 'sal_bluete' : w === 'sa' ? 'sal_samen' : 'sal_knospe') + (s.farben && w !== 'sa' ? '_w' : '');
    B.band({
      P: S,
      r: [0.0135, 0.0125, 0.009],
      zelle: z,
      f: w === 'vb' ? [0.9, 0.72, 0.7, 1] : wie(R, 0.12),
      links: R() < 0.5,
    });
    if (w === 'bl') B.offen(add3(P[2], P.t, la * 0.4), [cos(a), 0.4, sin(a)], 0.009);
  }
}

// ------------------------------------------------ stonecrop ------------------------------------------------
ATLAS.melde('sed_blatt', 96, 144, (Z, R) => {
  // fleshy, a bloom of wax on it, blunt teeth, hardly any veins
  Z.blatt({
    x: 48,
    y: 1,
    l: 141,
    b: 43,
    prof: t => pow(sin(PI * pow(t * 0.97 + 0.03, 0.95)), 0.72),
    zahn: (t, q) => 1 - (t > 0.3 ? 0.07 * abs(sin(t * 16 + (q < 0 ? 0.8 : 0))) : 0),
    far: laub({
      c0: '#6f9160',
      c1: '#84a572',
      ader: '#9dba8a',
      n: 3,
      auf: 0.5,
      k: 0.22,
      w: 0.12,
      rib: 0.07,
      fleck: 0.28,
      rand: '#b3bf9c',
      falte: 0.05,
      hoch: 1,
      s0: R() * 9,
      netz: 0.03,
    }),
    d: 0.28,
    g: 0.45,
  });
});
// a flat head from above: hundreds of small stars in cushions; neutral, tinted by the day (green buds, rose, rust)
ATLAS.melde('sed_dolde', 256, 256, (Z, R) => {
  const P = [];
  for (let i = 0; i < 430; i++) {
    const q = sqrt((i + 0.5) / 430),
      a = i * 2.39996 + R.um(0, 0.1);
    // cushions: seven lobes round a middle one
    P.push([
      128 + cos(a) * q * 118 * (0.93 + 0.07 * cos(a * 7)),
      128 + sin(a) * q * 118 * (0.93 + 0.07 * cos(a * 7)),
      q,
    ]);
  }
  Z.rund({
    x: 128,
    y: 128,
    r: 116,
    R: f => 0.94 + 0.05 * cos((PI / 2 - f) * 7),
    far: (q, f, x, y) => {
      const h = 0.24 + 0.1 * rausch(x * 0.2, y * 0.2);
      Q[0] = h * 1.05;
      Q[1] = h;
      Q[2] = h * 0.8;
      Q[3] = 0;
    },
    d: 0.1,
    g: 0.1,
  });
  for (const [x, y, q] of P) {
    const w0 = R() * 6,
      r = R.v(6.4, 8.2),
      h = R.v(0.8, 1.06) * (1 - 0.14 * pow(q, 4)) * (0.86 + 0.2 * rausch(x * 0.035, y * 0.035));
    for (let i = 0; i < 5; i++)
      Z.blatt({
        x,
        y,
        w: w0 + (i / 5) * P2,
        l: r,
        b: r * 0.3,
        prof: PROF.lanz,
        far: (t, s) => {
          const k = h * (0.7 + 0.26 * t - 0.1 * s * s);
          Q[0] = k;
          Q[1] = k * 0.985;
          Q[2] = k * 0.99;
          Q[3] = 2;
        },
        d: 0.45,
        g: 0.25,
        z: 8 * (1 - q),
        sch: i ? null : [1, -2, 5, 0.42],
      });
    Z.punkt(x, y, r * 0.26, { c: '#a86a70', c1: '#d8b8b4', licht: 0.5, z: 10 });
  }
});
ATLAS.melde('sed_unten', 160, 96, (Z, R) => {
  // the forked stalks under a head
  for (let i = 0; i < 13; i++) {
    const u = (i / 12) * 2 - 1;
    Z.strich(
      [
        [80 + u * 5, 0],
        [80 + u * 34, 40 + R() * 6],
        [80 + u * 72, 80 - abs(u) * 14],
      ],
      { b0: 2.8, b1: 1.8, c: '#9db286', c1: '#b0bd94', sch: [1, -2, 4, 0.3] }
    );
  }
});
function fetthenne(B, s) {
  const { R, fein, g } = s,
    h = 0.46 * misch(0.25, 1, g);
  B.ao = (x, y, z) => misch(0.28, 1, glatt(0, 0.62, y / 0.46 + hypot(x, z) * 0.7));
  B.wind = wehen(0.5, 0.035);
  const n = round(11 * misch(1, fein, 0.25));
  // buds pale green, open rose, then russet and brown
  const T = {
    bl: ['#cc7f97', '#c4728c', '#d08aa0'],
    kn: ['#b9c79f', '#c3c9a8', '#cdbfae'],
    vb: ['#a4504e', '#9a4a4c', '#a95a50'],
    sa: ['#6d3a2c', '#5f3427', '#74422f'],
  };
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      u = sqrt((i + 0.4) / n),
      l = h * R.v(0.82, 1.02),
      P = bogen([cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u], richt(a, 1.54 - u * 0.42), l, 3, R.um(-0.22, 0.1)),
      dur = s.tr > 0.6,
      c = dur ? ton('#7a5a42') : ton('#93ab80');
    B.band({ P, r: [0.0042, 0.0038, 0.0034, 0.003], zelle: 'stiel', f: [mal(c, 0.75), c, c, c] });
    if (!dur)
      stielblaetter(B, P, {
        R,
        n: fein > 0.7 ? 7 : 5,
        von: 0.1,
        bis: 0.86,
        l: 0.062 * misch(0.6, 1, g),
        b: 0.019 * misch(0.6, 1, g),
        zelle: 'sed_blatt',
        f: () => (R() < s.gelb ? [1.55, 1.12, 0.55, 1] : mal(wie(R, 0.13), 0.9)),
        el: 0.42,
        bog: 0.35,
        falte: 0,
        seg: fein > 0.7 ? 2 : 1,
        klein: 0.72,
        paar: true,
        a0: a,
      });
    if (R() > anteil(s)) {
      // no flowers yet: the shoot ends in a tuft of young leaves, not in a bare stalk
      if (!dur)
        for (let j = 0; j < (fein > 0.7 ? 6 : 3); j++)
          B.blatt({
            p: P[3],
            d: richt(a + j * 2.39996, j < 2 ? 1.35 : 0.75),
            l: 0.036 * R.v(0.75, 1.1) * misch(0.6, 1, g),
            b: 0.0125 * misch(0.6, 1, g),
            zelle: 'sed_blatt',
            f: mal(wie(R, 0.1), 0.98),
            seg: 1,
            bog: 0.3,
          });
      continue;
    }
    const w = wahl(s),
      f = ton(vonV(T[w], s.v), R.v(0.92, 1.08)),
      kopf = P[3],
      r = R.v(0.042, 0.06) * (w === 'kn' ? 0.85 : 1),
      N = norm(add3([0, 1, 0], P.t, 0.5));
    // a broad head and smaller ones round it, a little lower
    const m = fein > 0.7 ? 3 : 0;
    for (let j = 0; j <= m; j++) {
      const w2 = j * 2.094 + a,
        rr = j ? r * R.v(0.5, 0.66) : r,
        q = j ? add3(kopf, [cos(w2) * r * 0.95, -r * R.v(0.12, 0.34), sin(w2) * r * 0.95]) : kopf,
        nn = norm(add3(N, [cos(w2), 0, sin(w2)], j ? 0.34 : 0));
      B.teller({
        c: add3(q, nn, rr * 0.3),
        n: nn,
        r: rr,
        zelle: 'sed_dolde',
        f,
        f1: mal(f, 0.94, 0.8),
        seg: j || fein <= 0.7 ? 7 : 9,
        ringe: j
          ? [[1, -0.24]]
          : [
              [0.62, -0.07],
              [1, -0.3],
            ],
        w0: R() * 6,
        gl: 0.7,
      });
      if (fein > 0.7)
        B.blatt({
          p: add3(q, nn, -rr * 0.5),
          d: nn,
          n: [cos(w2 + 1), 0, sin(w2 + 1)],
          l: rr * 0.62,
          b: rr * 0.92,
          zelle: 'sed_unten',
          f: dur ? [0.8, 0.6, 0.5, 0.7] : [1, 1, 1, 0.7],
          f1: [1, 1, 1, 0.55],
          gl: 0.5,
        });
    }
    if (w === 'bl')
      for (let j = 0; j < 2; j++) B.offen(add3(kopf, [R.um(0, r * 0.5), r * 0.32, R.um(0, r * 0.5)], 1), N, r * 0.6);
  }
}

// ------------------------------------------------ rose ------------------------------------------------
ATLAS.melde('ros_blatt', 224, 256, (Z, R) => {
  // a leaf of five leaflets: glossy, sharply toothed, the youngest edge a little red
  const f = o =>
    laub(
      Object.assign(
        {
          c0: '#33502a',
          c1: '#426433',
          ader: '#7d9860',
          n: 7,
          auf: 0.4,
          bog: 0.14,
          k: 0.42,
          w: 0.13,
          rib: 0.065,
          rand: '#5d5a38',
          fleck: 0.26,
          falte: 0.13,
          hoch: 2.2,
          s0: R() * 9,
          netz: 0.09,
        },
        o
      )
    );
  Z.strich(
    [
      [112, 0],
      [113, 70],
      [112, 150],
    ],
    { b0: 2.6, b1: 1.9, c: '#6f7a48', c1: '#6a7f45' }
  );
  for (const s of [-1, 1])
    for (const [y, l, w] of [
      [52, 78, 1.12],
      [112, 88, 0.98],
    ])
      Z.blatt({
        x: 112 + s * 6,
        y,
        w: s * (w + R.um(0, 0.05)),
        l,
        b: l * 0.36,
        bieg: -s * 0.06,
        prof: PROF.ei,
        zahn: zahn(12, 0.17),
        far: f({ falte: 0.13 * s }),
        d: 0.38,
        g: 0.72,
        z: 6,
        sch: [3, -5, 7, 0.34],
      });
  Z.blatt({
    x: 112,
    y: 148,
    w: R.um(0, 0.05),
    l: 106,
    b: 40,
    prof: PROF.ei,
    zahn: zahn(13, 0.16),
    far: f({}),
    d: 0.38,
    g: 0.72,
    z: 10,
    sch: [3, -5, 7, 0.34],
  });
});
// a petal, pale: its colour comes from the plant; velvet light, fine fan-like veins, a rim that turns over
ATLAS.melde('ros_petal', 144, 144, (Z, R) => {
  Z.blatt({
    x: 72,
    y: 1,
    l: 141,
    b: 69,
    prof: t => pow(sin(PI * pow(0.05 + 0.95 * t, 1.25) * 0.93), 0.62),
    zahn: t => 1 + 0.02 * sin(t * 31),
    kerbe: s => 0.035 * exp(-s * s * 40) + 0.02 * abs(sin(s * 7 + 1)),
    far: (t, s, x, y) => {
      const v = pow(abs(sin(s * 11 + sin(t * 5) * 0.4)), 8) * 0.05,
        m = rausch(x * 0.05, y * 0.05) - 0.5,
        rim = glatt(0.84, 1, max(t, abs(s))),
        h = 0.62 + 0.3 * glatt(0, 0.65, t) - v + 0.07 * m + 0.1 * rim - 0.05 * s;
      Q[0] = h;
      Q[1] = h * (0.97 + 0.03 * rim);
      Q[2] = h * (0.97 + 0.03 * rim);
      Q[3] = 5 * sin(t * 3) + rim * 4 - v * 20;
    },
    d: 0.7,
    g: 0.3,
  });
});
// the inner rose from above: petal in petal, each in the shade of the one round it
ATLAS.melde('ros_mitte', 224, 224, (Z, R) => {
  for (let i = 0; i < 24; i++) {
    const t = i / 23,
      r = 92 * pow(1 - t, 0.82) + 7,
      a = i * 2.2 + R.um(0, 0.15),
      off = r * 0.2 * (1 - t);
    Z.rund({
      x: 112 + cos(a) * off,
      y: 112 + sin(a) * off,
      r,
      R: f => 1 - 0.05 * pow(abs(cos((f - a) * 1.5)), 4) + 0.018 * sin(f * 9 + i),
      far: (q, f, x, y) => {
        // bright at its rolled rim, deep inside
        const rim = glatt(0.74, 0.93, q),
          h =
            misch(0.38, 0.9, rim) * misch(0.94, 1.04, rausch(x * 0.05 + i, y * 0.05)) * (0.94 + 0.09 * cos(f - 0.6)) -
            0.12 * glatt(0.96, 1, q);
        Q[0] = h;
        Q[1] = h * misch(0.8, 0.97, rim);
        Q[2] = h * misch(0.82, 0.97, rim);
        Q[3] = r * 0.24 * rim;
      },
      d: 0.45,
      g: 0.3,
      z: i * 3,
      sch: [0, 0, 9, 0.4],
    });
  }
});
ATLAS.melde('ros_knospe', 72, 144, (Z, R) => {
  // a bud: petals wrapped round one another out of green sepals (the petals pale, tinted; the sepals drawn over the lower half in their green
  // stay green enough under a red tint only as brown – so the sepals are a cell of their own)
  Z.blatt({
    x: 36,
    y: 6,
    l: 134,
    b: 27,
    prof: t => pow(sin(PI * pow(t, 0.72)), 0.62),
    far: (t, s, x, y) => {
      const w = sin(s * 3 + t * 5),
        h = 0.7 + 0.14 * w - 0.2 * s * s + 0.12 * t;
      Q[0] = h;
      Q[1] = h * 0.96;
      Q[2] = h * 0.96;
      Q[3] = 22 * sqrt(max(0, 1 - s * s));
    },
    d: 0.4,
    g: 0.35,
  });
  for (const [w, x] of [
    [0.34, 24],
    [-0.3, 50],
  ])
    Z.blatt({
      x,
      y: 34,
      w,
      l: 98,
      b: 17,
      prof: PROF.ei,
      far: (t, s) => {
        const h = 0.8 + 0.16 * t - 0.16 * (s * (w > 0 ? 1 : -1));
        Q[0] = h;
        Q[1] = h * 0.96;
        Q[2] = h * 0.96;
        Q[3] = 6;
      },
      d: 0.5,
      g: 0.35,
      z: 20,
      sch: [1, -2, 5, 0.4],
    });
});
ATLAS.melde('ros_kelch', 96, 96, (Z, R) => {
  for (let i = 0; i < 5; i++)
    Z.blatt({
      x: 48,
      y: 48,
      w: (i / 5) * P2,
      l: 46,
      b: 9.5,
      prof: PROF.ei,
      far: laub({ c0: '#5f7b3f', c1: '#7e9556', n: 3, k: 0.2, fleck: 0.2, s0: i }),
      d: 0.4,
      g: 0.3,
    });
  Z.punkt(48, 48, 12, { c: '#6c8745', licht: 0.4, z: 4 });
});
ATLAS.melde('ros_staub', 64, 64, (Z, R) => {
  for (let i = 0; i < 46; i++) {
    const a = R() * P2,
      r = R.v(8, 28);
    Z.strich(
      [
        [32, 32],
        [32 + cos(a) * r, 32 + sin(a) * r],
      ],
      { b0: 0.8, b1: 0.6, c: '#d8c06a' }
    );
    Z.punkt(32 + cos(a) * r, 32 + sin(a) * r, 2.2, { c: '#d9a02e', c1: '#a8741c', licht: 0.6, z: 4 });
  }
  Z.punkt(32, 32, 8, { c: '#c9b04c', licht: 0.4, z: 5 });
});
// a full rose at c looking along n: an outer ring of petals that roll back, one or two that stand, the wrapped middle
function rosenbluete(B, o) {
  const { c, n, r, f, R, fein, offen = 1 } = o,
    N = norm(n),
    a = norm(abs(N[1]) < 0.95 ? kreuz(N, [0, 1, 0]) : [1, 0, 0]),
    e = kreuz(N, a),
    ringe =
      fein > 0.7
        ? [
            [5, 0.92, misch(1.1, 0.24, offen), 1.0, 0.9, 2],
            [5, 0.76, misch(1.25, 0.72, offen), 0.45, 0.96, 1],
          ]
        : [[5, 0.9, misch(1.1, 0.4, offen), 0.7, 0.9, 1]];
  B.teller({
    c: add3(c, N, -r * 0.06),
    n: N,
    r: r * 0.62,
    hoch: 0.35,
    zelle: 'ros_kelch',
    f: [1, 1, 1, 0.7],
    seg: 5,
    gl: 0.5,
  });
  ringe.forEach(([m, l, el, bog, ao, sg], j) => {
    for (let i = 0; i < m; i++) {
      const w = ((i + j * 0.5) / m) * P2 + R.um(0, 0.12),
        d = [0, 1, 2].map(k => a[k] * cos(w) + e[k] * sin(w)),
        E = el + R.um(0, 0.1),
        dd = norm([0, 1, 2].map(k => d[k] * cos(E) + N[k] * sin(E))),
        nn = norm([0, 1, 2].map(k => N[k] * cos(E) - d[k] * sin(E)));
      B.blatt({
        p: add3(c, d, r * 0.07),
        d: dd,
        n: nn,
        l: r * l,
        b: r * 0.47 * (j ? 0.95 : 1),
        zelle: 'ros_petal',
        f: mal(f, 0.72, ao * 0.7),
        f1: mal(f, R.v(0.96, 1.08), ao),
        seg: sg,
        bog: bog * R.v(0.7, 1.3),
        drall: R.um(0, 0.3),
        gl: 0.7,
      });
    }
  });
  B.teller({
    c: add3(c, N, r * misch(0.42, 0.3, offen)),
    n: N,
    r: r * misch(0.5, 0.62, offen),
    zelle: 'ros_mitte',
    f: mal(f, 1.02),
    f1: f,
    seg: fein > 0.7 ? 8 : 5,
    hoch: -misch(0.24, 0.1, offen),
    gl: 0.6,
    w0: R() * 6,
  });
}
const ROSEN = { rose: ['#d98299', '#e6b4be', '#c8506e'], beetrose: ['#b3142c', '#d97a92', '#e9e2d6'] };
function rose(B, s) {
  const { R, fein, g } = s,
    h = 0.82 * misch(0.4, 1, g),
    farbe = vonV(s.farben || ROSEN.rose, s.v);
  B.ao = (x, y, z) => misch(0.26, 1, glatt(0.02, 0.72, y / 0.82 + hypot(x, z) * 0.55));
  B.wind = wehen(0.9, 0.05);
  const n = 6,
    laubF = () => (R() < s.gelb ? [2.2, 1.35, 0.5, 1] : R() < 0.09 ? [1.75, 0.9, 0.95, 1] : wie(R, 0.16));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      u = sqrt((i + 0.5) / n),
      l = h * R.v(0.72, 0.98),
      P = bogen([cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u], richt(a, 1.5 - u * 0.62), l, 4, R.um(0.05, 0.35)),
      c = ton('#5f7040');
    B.band({
      P,
      r: [0.0062, 0.0052, 0.0044, 0.0036, 0.0028],
      zelle: 'stiel',
      f: [ton('#7a6a4a', 0.8), ton('#6d6c44'), c, c, ton('#75703f')],
    });
    // thorns
    if (fein > 0.7)
      for (let j = 0; j < 3; j++) {
        const t = R.v(0.1, 0.8) * 4,
          k = min(3, floor(t)),
          p = [0, 1, 2].map(m => misch(P[k][m], P[k + 1][m], t - k)),
          w = R() * P2;
        B.blatt({
          p,
          d: norm([cos(w), -0.25, sin(w)]),
          n: [0, 1, 0],
          l: 0.0075,
          b: 0.0024,
          b1: 0,
          zelle: 'stiel',
          f: ton('#9a5a3a'),
        });
      }
    stielblaetter(B, P, {
      R,
      n: round((fein > 0.7 ? 10 : 6) * misch(0.4, 1, g) * (1 - s.tr)),
      von: 0.12,
      bis: 0.97,
      l: 0.105,
      b: 0.046,
      zelle: 'ros_blatt',
      f: laubF,
      el: 0.38,
      bog: 0.75,
      falte: 0,
      seg: fein > 0.7 ? 2 : 1,
      klein: 0.75,
      a0: a,
      gl: 1,
    });
    // side shoots with leaves of their own fill the bush
    const enden = [P[4]];
    enden[0].t = P.t;
    for (let j = 0; j < 3; j++) {
      const t = R.v(0.42, 0.86) * 4,
        k = min(3, floor(t)),
        p = [0, 1, 2].map(m => misch(P[k][m], P[k + 1][m], t - k)),
        w = a + j * 2.1 + R.um(0, 0.5),
        S = bogen(p, richt(w, R.v(0.5, 1.05)), h * R.v(0.16, 0.3), 2, R.um(-0.1, 0.2));
      B.band({ P: S, r: [0.0028, 0.0022, 0.0018], zelle: 'stiel', f: c });
      stielblaetter(B, S, {
        R,
        n: round((fein > 0.7 ? 6 : 4) * misch(0.4, 1, g) * (1 - s.tr)),
        von: 0.1,
        bis: 0.95,
        l: 0.098,
        b: 0.043,
        zelle: 'ros_blatt',
        f: laubF,
        el: 0.35,
        bog: 0.7,
        falte: 0,
        seg: 1,
        klein: 0.8,
        a0: w,
      });
      S[2].t = S.t;
      enden.push(S[2]);
    }
    for (const e of enden) {
      if (R() > anteil(s) * 0.64) continue;
      // a small cluster: one open, a bud or two beside it
      const w = wahl(s),
        m = 1 + (R() < 0.55 ? 1 : 0);
      for (let j = 0; j < m; j++) {
        const wi = R() * P2,
          d = norm(add3(e.t, [cos(wi) * (j ? 0.8 : 0.15), 0.35, sin(wi) * (j ? 0.8 : 0.15)])),
          S = bogen(e, d, R.v(0.03, 0.055), 1, 0),
          art = j ? (R() < 0.6 && s.bl > 0.04 ? 'kn' : w) : w, // (v25-stimmig: no bud beside the hips of January)
          nn = norm(add3(S.t, [cos(wi) * 0.4, 0.3, sin(wi) * 0.4])),
          f = ton(farbe, R.v(0.92, 1.1));
        B.band({ P: S, r: 0.0017, zelle: 'stiel', f: ton('#7b7a45') });
        if (art === 'bl' || art === 'vb') {
          const r = R.v(0.036, 0.045);
          rosenbluete(B, {
            c: S[1],
            n: nn,
            r,
            f: art === 'vb' ? mal(f, 0.8) : f,
            R,
            fein,
            offen: art === 'vb' ? 1 : R.v(0.45, 1),
          });
          if (art === 'bl') B.offen(add3(S[1], nn, r * 0.3), nn, r * 0.6);
        } else if (art === 'kn') {
          const l2 = R.v(0.02, 0.028);
          B.band({ P: [S[1], add3(S[1], nn, l2)], r: l2 * 0.4, zelle: 'ros_knospe', f: mal(f, 0.95) });
          B.teller({
            c: add3(S[1], nn, l2 * 0.1),
            n: nn,
            r: l2 * 0.62,
            hoch: 0.9,
            zelle: 'ros_kelch',
            f: [0.9, 0.95, 0.9, 1],
            seg: 5,
            gl: 0.5,
          });
        } else
          B.kuppel({
            c: S[1],
            n: nn,
            r: 0.0062,
            h: 0.0095,
            zelle: 'stiel',
            f: ton('#b8431f'),
            seg: 6,
            ringe: 2,
            tief: 0.6,
            gl: 1.4,
          });
      }
    }
  }
}
export { rosenbluete };

// ------------------------------------------------ cranesbill ------------------------------------------------
ATLAS.melde('ger_blatt', 208, 208, (Z, R) => {
  // five deeply cut lobes, each with a few coarse teeth, paler where the veins run
  for (const [w, l] of [
    [2.15, 74],
    [-2.15, 74],
    [1.08, 92],
    [-1.08, 92],
    [0, 104],
  ])
    Z.blatt({
      x: 104,
      y: 92,
      w,
      l,
      b: l * 0.4,
      prof: t => pow(sin(PI * pow(0.1 + 0.9 * t, 1.18)), 0.8),
      zahn: (t, q) => {
        const x = t * 4.4 + (q < 0 ? 0.5 : 0),
          f = x - floor(x);
        return t > 0.36 ? 1 - 0.34 * (1 - f) : 1;
      },
      far: laub({
        c0: '#4f7338',
        c1: '#5d8242',
        ader: '#a3b981',
        n: 4,
        auf: 0.75,
        k: 0.55,
        w: 0.12,
        rib: 0.06,
        fleck: 0.24,
        rand: '#6f9152',
        falte: 0.09,
        hoch: 2,
        s0: R() * 9,
        netz: 0.12,
      }),
      d: 0.48,
      g: 0.28,
      z: 2,
      sch: [1, -2, 5, 0.18],
    });
  Z.punkt(104, 92, 7, { c: '#a3b981', licht: 0.2, z: 2 });
});
ATLAS.melde('ger_bluete', 144, 144, (Z, R) => {
  // a saucer of five broad petals: violet blue, white in the middle, dark veins running out
  for (let i = 0; i < 5; i++)
    Z.blatt({
      x: 72,
      y: 72,
      w: (i / 5) * P2 + 0.2,
      l: 70,
      b: 34,
      prof: PROF.bluete,
      kerbe: s => 0.06 * pow(1 - abs(s), 4),
      far: (t, s, x, y) => {
        const W = hex('#f2eef6'),
          A = hex('#6f6cc8'),
          C = hex('#8d86dc'),
          v = pow(abs(cos(s * 5.6 + s * t * 2)), 14) * (1 - glatt(0.55, 0.95, t)) * 0.45,
          h = 1 + 0.06 * (rausch(x * 0.1, y * 0.1) - 0.5) - 0.06 * s;
        for (let j = 0; j < 3; j++)
          Q[j] = clamp(misch(misch(W[j], A[j], glatt(0.16, 0.46, t)), C[j], glatt(0.5, 1, t)) * h * (1 - v), 0, 1);
        Q[3] = 3 * t * (1 - s * s);
      },
      d: 0.8,
      g: 0.25,
      z: i,
      sch: [1, -1, 5, 0.16],
    });
  for (let i = 0; i < 10; i++)
    Z.punkt(72 + cos(i * 0.628) * 10, 72 + sin(i * 0.628) * 10, 2.6, {
      c: '#4a4a86',
      licht: 0.5,
      z: 8,
      sch: [1, -2, 3, 0.3],
    });
  Z.punkt(72, 72, 4.4, { c: '#c0668e', licht: 0.4, z: 9 });
});
function storchschnabel(B, s) {
  const { R, fein, g } = s;
  B.ao = (x, y, z) => misch(0.22, 1, glatt(0.02, 0.24, y + hypot(x, z) * 0.16));
  B.wind = wehen(0.4, 0.08);
  const n = round(92 * misch(1, fein, 0.55) * misch(0.35, 1, g));
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      u = sqrt((i + 0.6) / n),
      l = misch(0.17, 0.27, u) * R.v(0.85, 1.1) * misch(0.5, 1, g),
      P = bogen([cos(a) * 0.05 * u, 0, sin(a) * 0.05 * u], richt(a, misch(1.5, 0.5, u) + R.um(0, 0.1)), l, 2, 0.45),
      r = R.v(0.031, 0.045) * misch(0.6, 1, g) * (fein > 0.7 ? 1 : 1.2),
      N = norm([cos(a) * u * R.v(0.1, 0.7), 1, sin(a) * u * R.v(0.1, 0.7)]),
      aus = norm(add3([cos(a), 0, sin(a)], N, -(cos(a) * N[0] + sin(a) * N[2]))),
      f = R() < s.gelb ? (R() < 0.5 ? [2, 0.95, 0.5, 1] : [1.7, 1.2, 0.5, 1]) : wie(R, 0.14);
    if (P[2][1] < 0.02) P[2][1] = 0.02;
    B.band({ P, r: 0.0011, zelle: 'stiel', f: ton('#8a9a5c') });
    // the blade: its stalk comes in a little below its middle; folded along its middle lobe
    B.blatt({
      p: add3(P[2], aus, -r * 0.9),
      d: norm(add3(aus, N, 0.1)),
      n: N,
      l: r * 2,
      b: r,
      zelle: 'ger_blatt',
      f,
      f1: f,
      seg: fein > 0.7 ? 2 : 1,
      falte: 0,
      bog: 0.6,
      drall: R.um(0, 0.3),
      gl: 0.8,
    });
  }
  const nb = round(24 * anteil(s) * misch(1, fein, 0.4));
  for (let i = 0; i < nb; i++) {
    const a = i * 2.39996 + 0.8,
      u = sqrt((i + 0.5) / nb),
      P = bogen(
        [cos(a) * 0.1 * u, 0.1, sin(a) * 0.1 * u],
        richt(a, misch(1.45, 0.62, u)),
        misch(0.2, 0.26, u) * R.v(0.9, 1.15),
        2,
        0.2
      ),
      w = wahl(s),
      N = norm([cos(a) * R.v(0.2, 1.1), 1, sin(a) * R.v(0.2, 1.1)]);
    B.band({ P, r: 0.0009, zelle: 'stiel', f: ton('#8a8f5a') });
    if (w === 'bl' || w === 'vb') {
      const r = R.v(0.025, 0.031);
      B.teller({
        c: P[2],
        n: N,
        r,
        zelle: 'ger_bluete',
        f: w === 'vb' ? [0.85, 0.72, 0.82, 1] : wie(R, 0.1),
        seg: 10,
        ringe:
          fein > 0.7
            ? [
                [0.5, 0.06],
                [1, 0.24],
              ]
            : [[1, 0.24]],
        w0: R() * 6,
        gl: 0.6,
      });
      if (w === 'bl') B.offen(add3(P[2], N, 0.003), N, r * 0.8);
    } else
      B.kuppel({
        c: P[2],
        n: P.t,
        r: 0.004,
        h: 0.009,
        zelle: 'stiel',
        f: w === 'kn' ? ton('#8c8aa8') : ton('#8d7d52'),
        seg: 5,
        ringe: 2,
      });
  }
}

// ------------------------------------------------ delphinium ------------------------------------------------
ATLAS.melde('del_blatt', 224, 224, (Z, R) => {
  for (const [w, l] of [
    [2.3, 78],
    [-2.3, 78],
    [1.45, 98],
    [-1.45, 98],
    [0.7, 112],
    [-0.7, 112],
    [0, 118],
  ])
    Z.blatt({
      x: 112,
      y: 100,
      w,
      l,
      b: l * 0.25,
      prof: t => pow(sin(PI * pow(0.06 + 0.94 * t, 1.15)), 0.75),
      zahn: (t, q) => {
        const x = t * 5 + (q < 0 ? 0.45 : 0),
          f = x - floor(x);
        return t > 0.3 ? 1 - 0.5 * (1 - f) : 1;
      },
      far: laub({
        c0: '#48692f',
        c1: '#587b3a',
        ader: '#8fa76c',
        n: 5,
        auf: 0.9,
        k: 0.45,
        w: 0.12,
        rib: 0.07,
        fleck: 0.24,
        falte: 0.1,
        hoch: 1.8,
        s0: R() * 9,
        netz: 0.1,
      }),
      d: 0.45,
      g: 0.32,
      sch: [1, -2, 5, 0.18],
    });
});
// one floret from in front: five sepals, silky, a small white or dark eye of petals; pale, tinted by the plant
const delBl = auge => (Z, R) => {
  for (let i = 0; i < 5; i++)
    Z.blatt({
      x: 56,
      y: 56,
      w: (i / 5) * P2,
      l: 54,
      b: 27,
      prof: PROF.bluete,
      far: (t, s, x, y) => {
        const h =
          (0.68 + 0.24 * t) * (1 + 0.1 * (rausch(s * 5 + i * 3, t * 3) - 0.5) * 2 - 0.07 * s) -
          0.1 * pow(1 - abs(s), 9);
        Q[0] = h * misch(1, 1.12, 1 - t);
        Q[1] = h;
        Q[2] = h;
        Q[3] = 5 * (1 - s * s);
      },
      d: 0.7,
      g: 0.35,
      z: i,
      sch: [1, -2, 6, 0.24],
    });
  for (let i = 0; i < 4; i++)
    Z.blatt({
      x: 56,
      y: 54,
      w: (i - 1.5) * 0.75,
      l: 19,
      b: 8,
      prof: PROF.zunge,
      far: blueh({ c0: auge[0], c1: auge[1], k: 0.15 }),
      d: 0.5,
      g: 0.3,
      z: 9,
      sch: [1, -2, 4, 0.35],
    });
};
ATLAS.melde('del_bluete', 112, 112, delBl(['#d8d4c4', '#f6f4ec']));
ATLAS.melde('del_bluete2', 112, 112, delBl(['#2a2230', '#4a3f4c']));
const DELPH = ['#4960c6', '#7f97de', '#5b4cb0'];
function rittersporn(B, s) {
  const { R, fein, g } = s,
    h = 1.45 * misch(0.2, 1, g),
    farbe = vonV(s.farben || DELPH, s.v);
  B.ao = (x, y, z) => misch(0.28, 1, glatt(0, 0.42, y / 1.45 + hypot(x, z) * 0.7));
  B.wind = wehen(1.5, 0.045);
  const f = () => (R() < s.gelb ? [1.7, 1.2, 0.5, 1] : wie(R, 0.13));
  // the leafy lower half: long-stalked hands
  const nb = round(26 * misch(1, fein, 0.6) * (1 - s.tr));
  for (let i = 0; i < nb; i++) {
    const a = i * 2.39996 + R.um(0, 0.3),
      t = i / nb,
      y0 = t * 0.62 * h,
      l = misch(0.24, 0.13, t) * R.v(0.85, 1.1) * misch(0.5, 1, g),
      P = bogen([cos(a) * 0.05, y0, sin(a) * 0.05], richt(a, misch(0.95, 0.5, t)), l, 2, 0.6),
      r = misch(0.075, 0.045, t) * R.v(0.85, 1.12) * misch(0.5, 1, g),
      N = norm([cos(a) * 0.45, 1, sin(a) * 0.45]),
      aus = norm(add3([cos(a), 0, sin(a)], N, -(cos(a) * N[0] + sin(a) * N[2])));
    B.band({ P, r: 0.0018, zelle: 'stiel', f: ton('#7d9156') });
    B.blatt({
      p: add3(P[2], aus, -r * 0.9),
      d: aus,
      n: N,
      l: r * 2,
      b: r,
      zelle: 'del_blatt',
      f: f(),
      seg: fein > 0.7 ? 2 : 1,
      falte: fein > 0.7 ? 0.2 : 0,
      bog: 0.7,
      drall: R.um(0, 0.3),
    });
  }
  const n = fein > 0.7 ? 5 : 4;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + 0.5,
      l = h * R.v(0.86, 1.02) * (i ? 0.92 : 1),
      P = bogen([cos(a) * 0.05, 0, sin(a) * 0.05], richt(a, 1.51), l, 4, R.um(0, 0.06)),
      w = wahl(s),
      bl = R() < anteil(s);
    B.band({
      P,
      r: [0.0055, 0.005, 0.0042, 0.0032, 0.0014],
      zelle: 'stiel',
      f:
        s.tr > 0.6
          ? ton('#a08c64')
          : [ton('#6f8550', 0.8), ton('#76904f'), ton('#76904f'), ton('#7c8a6a'), ton('#77799a')],
    });
    if (!bl) continue;
    // florets round the upper third, the lowest open first, buds to the tip
    const m = fein > 0.7 ? 40 : 20,
      um = fein > 0.7 ? 1 : 1.35;
    for (let j = 0; j < m; j++) {
      const t = j / (m - 1),
        q = misch(0.62, 0.985, t) * 4,
        k = min(3, floor(q)),
        p = [0, 1, 2].map(x => misch(P[k][x], P[k + 1][x], q - k)),
        wi = j * 2.39996 + a,
        offen = w === 'kn' ? t < 0.15 : w === 'sa' ? false : t < 0.8,
        aus = norm([cos(wi), 0.22 + 0.4 * t, sin(wi)]),
        ab = misch(0.03, 0.008, t) * (w === 'sa' ? 0.7 : 1),
        c = add3(p, aus, ab),
        r = misch(0.026, 0.011, pow(t, 1.4)) * um * R.v(0.9, 1.1);
      if (offen) {
        const N = norm(add3(aus, [R.um(0, 0.2), R.um(0.05, 0.2), R.um(0, 0.2)]));
        B.teller({
          c,
          n: N,
          r,
          hoch: 0.3,
          zelle: s.v === 2 ? 'del_bluete2' : 'del_bluete',
          f: ton(farbe, R.v(0.88, 1.12) * (w === 'vb' ? 0.8 : 1)),
          seg: 5,
          w0: R() * 6,
          gl: 0.8,
        });
        if (j % 4 === 0 && w === 'bl') B.offen(c, N, r * 0.7);
      } else
        B.band({
          P: [p, add3(p, aus, ab + r * 1.1)],
          r: r * 0.55,
          zelle: 'ros_knospe',
          f: w === 'sa' ? ton('#94805a') : ton(t > 0.93 ? '#8b9a72' : farbe, 0.85),
        });
    }
  }
}

export const STAUDEN_B = {
  katzenminze: { hoch: 0.42, breit: 0.6, bau: katzenminze },
  salbei: { hoch: 0.5, breit: 0.45, bau: salbei },
  fetthenne: { hoch: 0.48, breit: 0.45, bau: fetthenne },
  rose: { hoch: 0.95, breit: 0.75, bau: rose },
  storchschnabel: { hoch: 0.38, breit: 0.6, bau: storchschnabel },
  rittersporn: { hoch: 1.45, breit: 0.6, bau: rittersporn },
};
