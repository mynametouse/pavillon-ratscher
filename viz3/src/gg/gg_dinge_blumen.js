// ===================== natur-aussen: cut and climbing flowers, vessels, bouquets (GGBLUMEN, pure) =====================
// Falko, 23.12.2026: „vielleicht aber auch Dekos, Blumensträuße, ja, alles was so schöne Gartendekoration“. A flower one recognises is built, not painted:
// whorls of petals round its axis, each petal a small curved strip – a rose closed in the middle and curling outwards, a tulip's cup, a dahlia's rows, the
// flat rays of a daisy round its yellow button. Everything seeded, in the thing's frame (x across, y to the front, z up), metres.
import { GGHILF as H } from './gg_dinge_hilf.js';
export const GGBLUMEN = (() => {
  const TAU = Math.PI * 2,
    { sin, cos, abs, max, sqrt } = Math;
  // a whorl: n petals, turned by v of their spacing; along a petal from foot to tip its distance from the axis R, its height Z, its half width W (in radii of
  // the head); rund: it wraps round the axis (a cup), else it is flat across; c: its edges raised (+) or hanging (−); wild: how unevenly they stand
  const SORTEN = {
    rose: {
      q: [
        { n: 3, R: [0.06, 0.2, 0.15], Z: [0.1, 0.62, 1.0], W: [0.14, 0.34, 0.2], rund: 1 },
        { n: 4, v: 0.3, R: [0.08, 0.36, 0.33], Z: [0.06, 0.52, 0.93], W: [0.16, 0.42, 0.3], rund: 1 },
        { n: 5, v: 0.1, R: [0.1, 0.52, 0.62, 0.7], Z: [0.03, 0.36, 0.7, 0.74], W: [0.18, 0.44, 0.4, 0.16], rund: 0.8 },
        { n: 5, v: 0.6, R: [0.1, 0.62, 0.92, 1.02], Z: [0.0, 0.16, 0.4, 0.34], W: [0.2, 0.5, 0.46, 0.18], rund: 0.55 },
      ],
      kelch: 0.62,
    },
    // a climbing rose from two steps away: fewer petals, the same shape
    roeschen: {
      q: [
        { n: 3, R: [0.06, 0.26, 0.2], Z: [0.1, 0.55, 0.92], W: [0.16, 0.42, 0.24], rund: 1 },
        { n: 5, v: 0.2, R: [0.1, 0.62, 0.86], Z: [0, 0.3, 0.52], W: [0.2, 0.52, 0.3], rund: 0.7 },
        { n: 5, v: 0.7, R: [0.1, 0.72, 1.05], Z: [0, 0.08, 0.16], W: [0.2, 0.5, 0.26], rund: 0.4 },
      ],
    },
    knospe: {
      q: [
        { n: 3, R: [0.1, 0.42, 0.16], Z: [0, 0.7, 1.7], W: [0.2, 0.56, 0.12], rund: 1 },
        { n: 3, v: 0.5, R: [0.12, 0.5, 0.3], Z: [0, 0.6, 1.5], W: [0.2, 0.56, 0.14], rund: 1 },
      ],
      kelch: 0.8,
    },
    tulpe: {
      q: [
        { n: 3, R: [0.05, 0.62, 0.72, 0.4], Z: [0, 0.4, 1.3, 2.1], W: [0.2, 0.62, 0.66, 0.08], rund: 1, wild: 0.06 },
        {
          n: 3,
          v: 0.5,
          R: [0.05, 0.56, 0.66, 0.46],
          Z: [0, 0.42, 1.35, 2.2],
          W: [0.2, 0.6, 0.62, 0.08],
          rund: 1,
          wild: 0.06,
        },
      ],
    },
    dahlie: {
      q: [
        { n: 13, R: [0.12, 0.66, 1.0], Z: [0.0, 0.06, -0.06], W: [0.06, 0.17, 0.05], c: 0.7 },
        { n: 12, v: 0.5, R: [0.1, 0.56, 0.86], Z: [0.04, 0.22, 0.2], W: [0.06, 0.16, 0.05], c: 0.7 },
        { n: 10, v: 0.2, R: [0.08, 0.42, 0.64], Z: [0.08, 0.36, 0.44], W: [0.05, 0.14, 0.04], c: 0.7 },
        { n: 8, v: 0.6, R: [0.06, 0.27, 0.38], Z: [0.1, 0.44, 0.62], W: [0.05, 0.12, 0.04], c: 0.6 },
        { n: 5, R: [0.03, 0.12, 0.1], Z: [0.12, 0.46, 0.68], W: [0.04, 0.1, 0.03], rund: 1 },
      ],
    },
    margerite: {
      q: [{ n: 17, R: [0.2, 0.66, 1.0], Z: [0.02, 0.09, 0.0], W: [0.05, 0.11, 0.05], c: -0.3 }],
      mitte: { r: 0.29, s: 0.5, z: 0.05 },
    },
    sonnenblume: {
      q: [
        { n: 16, R: [0.42, 0.8, 1.08], Z: [0.02, 0.1, 0.0], W: [0.07, 0.12, 0.02], c: 0.4, wild: 0.35 },
        { n: 15, v: 0.5, R: [0.4, 0.74, 0.98], Z: [0.06, 0.18, 0.16], W: [0.07, 0.12, 0.02], c: 0.4, wild: 0.35 },
      ],
      mitte: { r: 0.5, s: 0.32, z: 0.05, seg: [14, 6] },
      kern: { r: 0.25, s: 0.4, z: 0.15 },
    },
    kosmee: {
      q: [{ n: 8, R: [0.1, 0.62, 1.0], Z: [0.03, 0.14, 0.1], W: [0.06, 0.31, 0.26], c: 0.25 }],
      mitte: { r: 0.17, s: 0.6, z: 0.05 },
    },
    mohn: {
      q: [
        { n: 2, R: [0.05, 0.62, 0.98], Z: [0, 0.26, 0.5], W: [0.16, 0.74, 0.62], c: 0.35, wild: 0.1 },
        { n: 2, v: 0.5, R: [0.05, 0.56, 0.9], Z: [0.02, 0.32, 0.62], W: [0.16, 0.7, 0.6], c: 0.35, wild: 0.1 },
      ],
      mitte: { r: 0.17, s: 1, z: 0.16 },
    },
    kornblume: {
      q: [
        { n: 9, R: [0.12, 0.6, 1.0], Z: [0.1, 0.36, 0.42], W: [0.04, 0.1, 0.24], c: 0.3 },
        { n: 7, v: 0.4, R: [0.06, 0.26, 0.36], Z: [0.1, 0.4, 0.62], W: [0.03, 0.06, 0.05] },
      ],
      kelch: 0.4,
    },
  };
  // one head at c (its foot), looking along n, its radius g; M: the stuff of its whorls from the middle outwards (the last one for what is left), o.mitte,
  // o.kern: stuff of its button; o.gruen: of its sepals
  function kopf(K, R, art, c, n, g, M, o = {}) {
    const S = SORTEN[art],
      ax = H.norm(n),
      [u, w] = H.quer(ax),
      dreh = R() * TAU;
    S.q.forEach((Q, qi) => {
      const v = [],
        idx = [],
        m = Q.R.length;
      for (let i = 0; i < Q.n; i++) {
        const a = dreh + ((i + (Q.v || 0) + R.r(-0.5, 0.5) * (Q.wild ?? 0.2)) / Q.n) * TAU,
          k = R.r(0.92, 1.08),
          hoch = R.r(-0.05, 0.05),
          b = v.length / 3;
        for (let j = 0; j < m; j++)
          for (const s of [-1, 0, 1]) {
            const r = Q.R[j] * k,
              wd = s * Q.W[j] * k,
              // round the axis or straight across
              f = Q.rund || 0,
              wa = wd / max(0.12, r),
              rr = r * (1 - f) + r * f * cos(wa),
              t = wd * (1 - f) + r * f * sin(wa),
              z = Q.Z[j] * k + (hoch * j) / (m - 1) + abs(s) * (Q.c || 0) * Q.W[j];
            for (let e = 0; e < 3; e++)
              v.push(
                c[e] + g * (ax[e] * z + (u[e] * cos(a) + w[e] * sin(a)) * rr + (w[e] * cos(a) - u[e] * sin(a)) * t)
              );
          }
        for (let j = 0; j < m - 1; j++)
          for (const s of [0, 1]) {
            const p = b + j * 3 + s;
            idx.push(p, p + 1, p + 3, p + 1, p + 4, p + 3);
          }
      }
      K.netz(M[Math.min(qi, M.length - 1)], v, idx);
    });
    const knopf = (q, m, seg) =>
      K.kugel(m, H.plus(c, ax, q.z * g), q.r * g, {
        s: [1, 1, q.s],
        seg: q.seg || seg,
        kipp: neigung(ax, H.plus(c, ax, q.z * g)),
      });
    if (S.mitte && o.mitte) knopf(S.mitte, o.mitte, [7, 4]);
    if (S.kern && o.kern) knopf(S.kern, o.kern, [8, 4]);
    if (S.kelch && o.gruen) {
      const B = [];
      for (let i = 0; i < 5; i++) {
        const a = dreh + (i / 5) * TAU;
        B.push([a, S.kelch]);
      }
      const v = [],
        idx = [];
      for (const [a, l] of B) {
        const b = v.length / 3,
          P = (r, z, t) => {
            for (let e = 0; e < 3; e++)
              v.push(
                c[e] + g * (ax[e] * z + (u[e] * cos(a) + w[e] * sin(a)) * r + (w[e] * cos(a) - u[e] * sin(a)) * t)
              );
          };
        P(0.05, -0.12, -0.12);
        P(0.05, -0.12, 0.12);
        P(l, 0.02, 0);
        idx.push(b, b + 1, b + 2);
      }
      K.netz(o.gruen, v, idx);
    }
  }
  // turns that lay what stands upright (z) along the axis n, about the point p – for the kit's `kipp`
  function neigung(n, p) {
    const el = (Math.acos(Math.max(-1, Math.min(1, n[2]))) * 180) / Math.PI,
      yaw = (Math.atan2(n[0], n[1]) * 180) / Math.PI;
    return [
      ['x', -el, p],
      ['z', -yaw, p],
    ];
  }
  // tiny white stars on hair-thin stems (gypsophila), n of them round c in a cloud of the radius r
  function schleier(K, R, m, stiel, fuss, c, r, n, g = 0.0055) {
    const v = [],
      idx = [],
      S = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R.r(-0.3, 0.3),
        u = 1 - (1.35 * (i + 0.5)) / n,
        q = sqrt(max(0, 1 - u * u)) * r * R.r(0.75, 1.1),
        p = [c[0] + cos(a) * q, c[1] + sin(a) * q, c[2] + u * r * 0.8],
        s = g * R.r(0.7, 1.2),
        b = v.length / 3;
      // an octahedron, a little bent
      for (const [x, y, z] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 0.8],
        [0, 0, -0.8],
      ])
        v.push(p[0] + x * s, p[1] + y * s, p[2] + z * s);
      for (const [x, y] of [
        [0, 2],
        [2, 1],
        [1, 3],
        [3, 0],
      ])
        idx.push(b + x, b + y, b + 4, b + y, b + x, b + 5);
      if (i % 4 === 0) S.push(p);
    }
    K.netz(m, v, idx);
    for (const p of S) K.rund(stiel, fuss, p, 0.0009, { seg: 3 });
  }
  // a bouquet standing in something: mund its mouth [x, y, z], rm the mouth's radius, tief how far the stems go down;
  // L: [{ art, M, n, g: [from, to] radius, h: [from, to] length over the mouth, weit: 0 … 1 how far it spreads, mitte, kern }];
  // o.gruen: leaves [[stuff, form, size0, size1, how many, spread]], o.stiel
  function strauss(K, R, mund, rm, tief, L, o = {}) {
    const st = o.stiel || 'stiel',
      Bl = {},
      setz = (m, f, l) => (Bl[m + '|' + f] = Bl[m + '|' + f] || []).push(l),
      alle = L.flatMap(q => Array.from({ length: q.n }, () => q)),
      N = alle.length;
    // the kinds mixed: every flower its own place in the round, big ones not all on one side
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [alle[i], alle[j]] = [alle[j], alle[i]];
    }
    alle.forEach((q, i) => {
      const t = sqrt((i + 0.6) / N),
        a = i * 2.39996 + R.r(-0.25, 0.25),
        neig = t * (q.weit ?? 0.9) * 1.12, // from upright in the middle to hanging out at the rim
        l = R.r(q.h[0], q.h[1]) * (1 - 0.16 * t),
        d = [cos(a) * sin(neig), sin(a) * sin(neig), cos(neig)],
        rand = [mund[0] + cos(a) * rm * 0.72 * t, mund[1] + sin(a) * rm * 0.72 * t, mund[2] - 0.004],
        auge = [rand[0] + d[0] * l, rand[1] + d[1] * l, rand[2] + d[2] * l - 0.05 * t * t * l],
        blick = H.norm([d[0] * 1.15, d[1] * 1.15, d[2] * 0.8 + 0.12]),
        g = R.r(q.g[0], q.g[1]),
        mitte = [
          (rand[0] + auge[0]) / 2 - d[0] * 0.12 * l,
          (rand[1] + auge[1]) / 2 - d[1] * 0.12 * l,
          (rand[2] + auge[2]) / 2 + 0.02 * l,
        ];
      K.rohr(
        q.stiel || st,
        [[mund[0] - cos(a) * rm * 0.35 * t, mund[1] - sin(a) * rm * 0.35 * t, mund[2] - tief], rand, mitte, auge],
        q.dick || 0.0022,
        { seg: 6, rad: 3 }
      );
      kopf(K, R, q.art, auge, blick, g, q.M, { mitte: q.mitte, kern: q.kern, gruen: q.kelch });
      // leaves of its own
      for (let k = 0; k < (q.blatt || 0); k++) {
        const s = R.r(0.25, 0.8),
          p = [0, 1, 2].map(e => rand[e] + (mitte[e] - rand[e]) * s);
        setz(q.laub || 'blatt', q.form || 'oval', [
          p[0],
          p[1],
          p[2],
          90 - (a * 180) / Math.PI + R.r(-80, 80),
          R.r(-5, 40),
          R.r(...(q.lg || [0.05, 0.08])),
          R.r(-20, 20),
        ]);
      }
    });
    for (const [m, f, g0, g1, n, weit] of o.gruen || [])
      for (let i = 0; i < n; i++) {
        const t = sqrt((i + 0.5) / n),
          a = i * 2.39996 * 1.07 + 0.7,
          h = (o.gh || 0.12) * R.r(0.3, 1) * (1.2 - t * 0.9);
        setz(m, f, [
          mund[0] + cos(a) * rm * weit * t,
          mund[1] + sin(a) * rm * weit * t,
          mund[2] + h * (1 - 0.6 * t),
          90 - (a * 180) / Math.PI + R.r(-40, 40),
          62 - 78 * t + R.r(-15, 15),
          R.r(g0, g1),
          R.r(-25, 25),
        ]);
      }
    // a collar of foliage where the stems leave the vase: [picture (GGHILF.LAUB), how many, size from, to]
    if (o.kragen) {
      const [z, n, g0, g1] = o.kragen,
        C = [];
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          t = R.r(0.5, 1.2);
        C.push([
          mund[0] + cos(a) * rm * t,
          mund[1] + sin(a) * rm * t,
          mund[2] + R.r(0.0, 0.03),
          90 - (a * 180) / Math.PI + R.r(-30, 30),
          R.r(-14, 50),
          R.r(g0, g1),
          R.r(-45, 45),
          R.r(0, 360),
        ]);
      }
      K.karte('laubkarte', H.LAUB[z], C, { mitte: [mund[0], mund[1], mund[2] - 0.04] });
    }
    for (const k of Object.keys(Bl)) K.blatt(...k.split('|'), Bl[k]);
  }
  // a sprig with leaves in pairs (eucalyptus, olive) from a to b, bending down by `haengt`
  function zweig(K, R, a, b, n, g, m, f, stiel, haengt = 0.1) {
    const P = t => {
        const p = H.mix(a, b, t);
        p[2] += haengt * (4 * t * (1 - t)) * 0.5 - haengt * t * t * 0.4;
        return p;
      },
      B = [];
    K.rohr(stiel, [P(0), P(0.35), P(0.7), P(1)], 0.0018, { seg: 7, rad: 3 });
    const yaw = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
    for (let i = 0; i < n; i++) {
      const p = P(0.22 + (0.76 * i) / n),
        k = g * (1.1 - (0.5 * i) / n) * R.r(0.88, 1.1);
      for (const s of [-1, 1]) B.push([...p, yaw + s * R.r(52, 78), R.r(4, 34), k, s * R.r(5, 30)]);
    }
    B.push([...P(1), yaw, 20, g * 0.6, 0]);
    K.blatt(m, f, B);
  }
  return { SORTEN, kopf, neigung, schleier, strauss, zweig };
})();
