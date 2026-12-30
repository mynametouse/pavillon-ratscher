// ===================== natur-haus2 (23.12.2026): what makes a room one likes to stay in – pure =====================
// Falko, 23.12.2026: „auch die Gebäude von innen … sollen wesentlich detaillierter sein und liebevoll ausgestattet … möglichst so, dass man sich einfach
// grundsätzlich wohlfühlen kann“. Cushions with piping and folds, a plaid thrown over the sofa, jackets on hooks, books, a storm lantern, candles, a bunch of
// flowers, herbs drying under the rafters. Each function builds one thing into a set (garden/details_haus2_netz.js): it stands on z = 0 with its front
// towards +y, or hangs from the hook at the origin with the wall towards −y (said at the function). No brands. Placed by garden/details_haus2_innen.js.
import { lin, mische, rausch, TAU, V3 } from './details_haus2_netz.js';
const { norm } = V3;
const L = (a, b, t) => mische(lin(a), lin(b), Math.max(0, Math.min(1, t)));
const mal = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const glatt = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const ring = (n, r, z, q = 1) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r * q, z]);
// ---------------- cloth ----------------
// a tartan: base colour and stripes [from, to, colour, how strong] (parts of s metres) repeating, the same along and across, crossing as threads do
export function karo(grund, s, S) {
  const A = lin(grund),
    B = S.map(q => [q[0], q[1], lin(q[2]), q[3] ?? 0.62]),
    eins = t => {
      const m = (((t % s) + s) % s) / s;
      for (const [a, b, c, k] of B) if (m >= a && m < b) return [c, k];
      return null;
    };
  return (x, y) => {
    let c = A;
    for (const q of [eins(x), eins(y)]) if (q) c = mische(c, q[0], q[1]);
    return c;
  };
}
export function streifen(farben, b) {
  const F = farben.map(lin);
  return x => F[((Math.floor(x / b) % F.length) + F.length) % F.length];
}
// the outline of a rectangle with rounded corners: (u 0 … 1 round it, r the radius) → [x, y, the way out x, y, how far into a corner 0 … 1]
export function umriss(hx, hy) {
  const U = 4 * (hx + hy),
    K = [
      [hx, -hy, 0, 1, 2 * hy],
      [hx, hy, -1, 0, 2 * hx],
      [-hx, hy, 0, -1, 2 * hy],
      [-hx, -hy, 1, 0, 2 * hx],
    ];
  return (u, r) => {
    let s = (((u % 1) + 1) % 1) * U;
    for (const [px, py, dx, dy, l] of K) {
      if (s <= l) {
        const nx = dy,
          ny = -dx,
          e = Math.min(s, l - s);
        if (e >= r) return [px + dx * s, py + dy * s, nx, ny, 0];
        const w = ((1 - e / r) * Math.PI) / 4,
          v = s < l - s ? -1 : 1,
          k = s < l - s ? r : l - r,
          ax = nx * Math.cos(w) + dx * v * Math.sin(w),
          ay = ny * Math.cos(w) + dy * v * Math.sin(w);
        return [px + dx * k - nx * r + ax * r, py + dy * k - ny * r + ay * r, ax, ay, 1 - e / r];
      }
      s -= l;
    }
    return [hx, -hy, 1, 0, 1];
  };
}
const farbfn = f =>
  typeof f === 'function'
    ? f
    : (
        c => () =>
          c
      )(lin(f));
// a cushion w × h, d thick, lying on z = 0, its top edge at +y: piping round the seam, folds running in from the corners, the dent of a hand at the top.
// f: a colour or fn(x, y) → [r, g, b]; o.k 's' linen | 'y' wool; o.paspel the piping's colour; o.knick how deep the dent
export function kissen(S, w = 0.42, h = 0.42, d = 0.15, f = 0xc9b48f, o = {}) {
  const ph = S.z(0, 9),
    N = o.n || 20,
    F = farbfn(f),
    P0 = o.paspel === undefined ? null : farbfn(o.paspel),
    ort = (X, Y) => [X * w * (1 - 0.06 * Math.cos(Math.PI * Y)), Y * h * (1 - 0.06 * Math.cos(Math.PI * X))],
    dick = (X, Y) => Math.pow(Math.max(0, (1 - Math.abs(2 * X) ** 2.5) * (1 - Math.abs(2 * Y) ** 2.5)), 0.44),
    falte = (X, Y) => {
      const cx = Math.sign(X || 1) * 0.5 - X,
        cy = Math.sign(Y || 1) * 0.5 - Y,
        r = Math.hypot(cx, cy);
      return (
        0.11 *
          Math.sin(Math.atan2(Math.abs(cy), Math.abs(cx)) * 11 + ph + (X > 0 ? 2 : 0) + (Y > 0 ? 5 : 0)) *
          Math.exp(-(((r - 0.17) / 0.12) ** 2)) +
        0.12 * (rausch(X * 5 + ph, Y * 5 + ph) - 0.5)
      );
    },
    knick = (X, Y) => (o.knick ?? 0.7) * 0.42 * Math.exp(-((X / 0.13) ** 2)) * Math.exp(-(((Y - 0.5) / 0.24) ** 2));
  for (const s of [1, -1])
    S.tuch(
      N,
      N,
      (u, v) => {
        // (closer together towards the seam, where it curves most)
        const X = (s > 0 ? 1 : -1) * 0.5 * Math.sin((u - 0.5) * Math.PI),
          Y = 0.5 * Math.sin((v - 0.5) * Math.PI),
          [x, y] = ort(X, Y),
          q = knick(X, Y);
        return [x, y - q * h * 0.16, d / 2 + s * (d / 2) * dick(X, Y) * (1 + falte(X, Y) - q)];
      },
      (x, y) => {
        const X = x / w,
          Y = y / h;
        return mal(F(x, y), 0.7 + 0.3 * dick(X, Y) + 0.9 * falte(X, Y) - 0.25 * knick(X, Y));
      },
      { k: o.k || 's', beide: false, j: 0 }
    );
  if (o.paspel !== false) {
    const P = [];
    for (let i = 0; i < 44; i++) {
      const t = (i / 44) * 4,
        k = Math.floor(t),
        q = 0.5 * Math.sin((t - k - 0.5) * Math.PI),
        [X, Y] = [
          [0.5, q],
          [-q, 0.5],
          [-0.5, -q],
          [q, -0.5],
        ][k],
        [x, y] = ort(X, Y);
      P.push([x, y - knick(X, Y) * h * 0.16, d / 2]);
    }
    S.rohr(P, 0.0048, P0 || ((x, y) => mal(F(x, y), 0.8)), { k: o.k || 's', seg: 5, zu: true, j: 0 });
  }
}
// an upholstery pad w × d, h high, standing on z = 0: rounded edges with piping, the top a little full, folds, o.knoepfe [[x, y], …] buttons drawn in
export function polster(S, w, d, h, o = {}) {
  const R = umriss(w / 2, d / 2),
    re = o.re ?? 0.045,
    ph = S.z(0, 9),
    KN = o.knoepfe || [],
    voll = o.voll ?? 0.022,
    F = o.f ? farbfn(o.f) : () => [1, 1, 1],
    oben = (x, y, q) => {
      let z =
        h +
        voll * (1 - q * q) +
        0.006 * (rausch(x * 7 + ph, y * 7) - 0.5) +
        0.0035 * Math.sin(y * 46 + x * 9 + ph) * q * q;
      for (const [a, b] of KN) z -= 0.034 * Math.exp(-(((x - a) ** 2 + (y - b) ** 2) / 0.0026));
      return z;
    },
    punkt = (u, v) => {
      if (v < 0.08) {
        const [x, y] = R(u, 0.05);
        return [x * (v / 0.08) * (1 - re / w), y * (v / 0.08) * (1 - re / d), 0];
      }
      if (v < 0.68) {
        const t = (v - 0.08) / 0.6,
          bogen = t < 0.3 ? t / 0.3 - 1 : t > 0.6 ? (t - 0.6) / 0.4 : 0,
          a = (bogen * Math.PI) / 2,
          [x, y, nx, ny] = R(u, 0.05 + 0.03 * Math.abs(bogen)),
          aus = re * (Math.cos(a) - 1) + 0.006 * (1 - Math.abs(bogen)),
          z =
            bogen < 0
              ? re * (1 + Math.sin(a))
              : bogen > 0
                ? h - re + re * Math.sin(a)
                : re + (h - 2 * re) * ((t - 0.3) / 0.3);
        return [x + nx * aus, y + ny * aus, z];
      }
      const q = 1 - (v - 0.68) / 0.32,
        [x, y] = R(u, 0.08),
        X = x * q * (1 - re / w) ** 2,
        Y = y * q * (1 - re / d) ** 2;
      return [X, Y, oben(X, Y, q)];
    };
  S.tuch(
    o.nu || 48,
    26,
    punkt,
    (x, y, z) => {
      let k = 0.8 + 0.2 * glatt(0, 0.1, z);
      for (const [a, b] of KN) k -= 0.32 * Math.exp(-(((x - a) ** 2 + (y - b) ** 2) / 0.0012)) * (z > h * 0.6 ? 1 : 0);
      return mal(F(x, y), k + 0.1 * (rausch(x * 9 + ph, y * 9 + z * 7) - 0.5));
    },
    { k: 's', beide: false, j: 0 }
  );
  for (const z of [h - re * 0.28, re * 0.28])
    S.rohr(
      Array.from({ length: 52 }, (_, i) => {
        const [x, y, nx, ny] = R(i / 52, 0.065);
        return [x - nx * re * 0.25, y - ny * re * 0.25, z];
      }),
      0.0055,
      (x, y) => mal(F(x, y), 0.82),
      { k: 's', seg: 5, zu: true, j: 0 }
    );
  for (const [a, b] of KN)
    S.kugel([a, b, oben(a, b, 0.4) + 0.003], [0.014, 0.014, 0.007], (x, y) => mal(F(x, y), 0.8), {
      k: 's',
      n: 9,
      m: 5,
      j: 0,
    });
}
// a blanket thrown over something: P its way [y, z, how freely it hangs 0 … 1], b wide along x (its middle at 0); fringes at both ends (o.fransen 1: at the last only, false: none).
// f(x, s) → colour, s the length along the cloth
export function ueberwurf(S, P, b, f, o = {}) {
  const LS = [0];
  for (let i = 1; i < P.length; i++) LS.push(LS[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const l = LS[LS.length - 1],
    ph = S.z(0, 9),
    ort = s => {
      s = Math.max(0, Math.min(l, s));
      let i = 1;
      while (i < P.length - 1 && LS[i] < s) i++;
      const t = (s - LS[i - 1]) / (LS[i] - LS[i - 1] || 1);
      return [0, 1, 2].map(k => P[i - 1][k] + (P[i][k] - P[i - 1][k]) * t);
    },
    // the way, its corners taken round
    weich = s => {
      const q = [-1, -0.5, 0, 0.5, 1].map(k => ort(s + k * 0.035));
      return [0, 1, 2].map(k => (q[0][k] + 2 * q[1][k] + 3 * q[2][k] + 2 * q[3][k] + q[4][k]) / 9);
    },
    schief = o.schief ?? 0.05,
    seite = o.seite ?? 1, // which side of the way is up: the cloth lies on that side
    punkt = (u, v) => {
      const s = v * l,
        [y0, z0, k] = weich(s),
        [y1, z1] = weich(Math.min(l, s + 0.01)),
        [y2, z2] = weich(Math.max(0, s - 0.01)),
        n = norm([0, -(z1 - z2) * seite, (y1 - y2) * seite]),
        x = (u - 0.5) * b,
        welle =
          0.0065 +
          (0.004 + 0.022 * k) * (1 + Math.sin(x * 21 + ph + s * 1.3)) +
          0.006 * k * (1 + Math.sin(x * 43 + ph * 2 - s * 3)) +
          0.0025 * (1 + Math.sin(s * 23 + x * 7));
      return [
        x * (1 - 0.06 * k) + schief * (s / l - 0.5) + 0.01 * Math.sin(s * 9 + ph),
        y0 + n[1] * welle,
        z0 + n[2] * welle,
      ];
    },
    nu = Math.round(b / (o.q || 0.026)),
    nv = Math.round(l / (o.q || 0.026));
  S.tuch(nu, nv, punkt, (x, y, z, n, t, u) => mal(f((u - 0.5) * b, t * l), 0.86 + 0.22 * rausch(u * 17 + ph, t * 23)), {
    k: 'y',
    j: 0,
    dicke: 0.004,
  });
  if (o.fransen !== false) {
    const m = Math.round(nu * 1.4);
    for (const v of o.fransen === 1 ? [1] : [0, 1])
      for (let i = 0; i <= m; i++) {
        const u = i / m,
          p = punkt(u, v),
          q = punkt(u, v ? 0.985 : 0.015),
          d = norm([p[0] - q[0], p[1] - q[1], p[2] - q[2]]),
          e = S.z(0.046, 0.062),
          c = f((u - 0.5) * b, v * l);
        S.rohr(
          [
            p,
            [p[0] + d[0] * e * 0.5 + S.z(-0.004, 0.004), p[1] + d[1] * e * 0.5, p[2] + d[2] * e * 0.5],
            [p[0] + d[0] * e + S.z(-0.008, 0.008), p[1] + d[1] * e, p[2] + d[2] * e],
          ],
          0.0026,
          () => c,
          { k: 'y', seg: 3, kappe: false, j: 0.12 }
        );
      }
  }
}
// a folded blanket w × d lying on z = 0, n layers: one cloth going to and fro, its folds round at the front (+y); → its height
export function faltdecke(S, w = 0.42, d = 0.32, n = 4, f = 0x9aa889, o = {}) {
  const t = 0.0145,
    P = [],
    r = t / 2,
    F = farbfn(f),
    ph = S.z(0, 9);
  for (let i = 0; i < n; i++) {
    const hin = i % 2 === 0,
      z = r + i * t,
      a = -d / 2 + r,
      b = d / 2 - r;
    for (let k = 0; k <= 5; k++) P.push([hin ? a + ((b - a) * k) / 5 : b - ((b - a) * k) / 5, z]);
    if (i < n - 1)
      for (let k = 1; k < 5; k++) {
        const w2 = -Math.PI / 2 + (k / 5) * Math.PI;
        P.push([(hin ? b : a) + (hin ? 1 : -1) * Math.cos(w2) * r * 1.5, z + r + Math.sin(w2) * r]);
      }
  }
  let l = 0;
  const m = P.length - 1,
    LS = P.map((p, i) => (i ? (l += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])) : 0));
  S.tuch(
    12,
    m,
    (u, v) => {
      const p = P[Math.round(v * m)],
        x = (u - 0.5) * w;
      return [
        x + 0.004 * Math.sin(p[1] * 260 + ph),
        p[0] + 0.004 * Math.sin(x * 13 + p[1] * 90 + ph),
        p[1] + 0.0025 * Math.sin(x * 11 + ph) * (p[1] / (n * t)),
      ];
    },
    (x, y, z, e, v) => mal(F(x, LS[Math.round(v * m)]), 0.82 + 0.2 * rausch(x * 12 + ph, LS[Math.round(v * m)] * 12)),
    { k: o.k || 'y', dicke: t * 0.26, j: 0.03 }
  );
  return n * t + 0.004;
}
// ---------------- what hangs by the door ----------------
// a board with n double hooks, w long, the wall towards −y, its middle at the origin; → where the hooks are [x, y, z]
export function hakenleiste(S, w = 0.6, n = 3, f = 0x9c7447) {
  const H = [];
  S.kasten(-w / 2, w / 2, 0, 0.019, -0.042, 0.042, (x, y, z) => L(f, 0x7a5836, rausch(x * 3, z * 60) * 0.7), {
    w: 0.0012,
  });
  for (const s of [-1, 1])
    S.rund([s * (w / 2 - 0.03), 0.018, 0], [s * (w / 2 - 0.03), 0.0215, 0], 0.0055, 0.005, 0x8a7a55, {
      k: 'b',
      seg: 8,
    });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n);
    S.kasten(x - 0.011, x + 0.011, 0.019, 0.022, -0.03, 0.03, 0x4a4540, { k: 'b', w: 0.0006 });
    for (const [P, r] of [
      [
        [
          [x, 0.021, 0.012],
          [x, 0.045, 0.014],
          [x, 0.066, 0.028],
          [x, 0.07, 0.047],
        ],
        0.0042,
      ],
      [
        [
          [x, 0.021, -0.012],
          [x, 0.036, -0.026],
          [x, 0.049, -0.022],
          [x, 0.052, -0.008],
        ],
        0.004,
      ],
    ])
      S.rohr(P, t => r + 0.0022 * glatt(0.8, 1, t), 0x4a4540, { k: 'b', seg: 7 });
    H.push([x, 0.05, 0.0135]);
  }
  return H;
}
// a jacket hanging by its loop from the hook at the origin (its peg along +y), the wall at y = −0.05: art 'regen' the yellow oilskin, 'strick' a knitted
// cardigan, 'arbeit' the blue work jacket
export function jacke(S, art = 'regen') {
  const D = {
      regen: { f: 0xd9a51f, f2: 0xb98414, k: 'g', l: 0.86, a: 0.145, saum: 0.2, falten: 0.2 },
      strick: { f: 0x6f7f63, f2: 0x55634c, k: 'y', l: 0.66, a: 0.14, saum: 0.17, falten: 0.14 },
      arbeit: { f: 0x3b5674, f2: 0x2c4059, k: 's', l: 0.7, a: 0.142, saum: 0.182, falten: 0.16 },
    }[art],
    A = lin(D.f),
    B = lin(D.f2),
    ph = S.z(0, 9),
    wand = -0.045,
    // half its width and how far it stands off, from the neck (t 0) to the hem (1)
    a = t =>
      0.03 +
      (D.a - 0.03) * Math.pow(glatt(0, 0.34, t), 0.8) +
      (D.saum - D.a) * glatt(0.3, 1, t) +
      0.01 * t * Math.sin(t * 7 + ph),
    tief = t => 0.03 + 0.034 * glatt(0, 0.2, t) + 0.012 * t,
    f = (x, y, z) => {
      const c = mische(A, B, 0.15 + 0.7 * rausch(x * 9 + ph, z * 7));
      return art === 'strick'
        ? mal(c, 0.82 + 0.26 * (0.5 + 0.5 * Math.sin(x * 420)))
        : art === 'arbeit'
          ? mische(c, lin(0x7d8ea0), 0.22 * rausch(x * 21, z * 17 + ph) ** 2)
          : c;
    };
  // the body: a bag hanging from its neck, its folds deeper towards the hem
  S.tuch(
    44,
    22,
    (u, t) => {
      const w = u * TAU,
        fa = 1 + D.falten * t * Math.sin(w * 5 + ph + t * 1.4) * 0.7 + 0.05 * Math.sin(w * 11 + ph * 2) * t,
        y = wand + 0.006 + tief(t) * (1 + Math.sin(w) * fa);
      return [
        Math.cos(w) * a(t) * fa + 0.012 * t,
        Math.max(wand + 0.004, y),
        -0.04 -
          t * D.l +
          0.02 * Math.cos(w * 2) * (t > 0.95 ? 1 : 0) -
          0.03 * Math.abs(Math.cos(w)) * glatt(0.02, 0.16, t),
      ];
    },
    f,
    { k: D.k, dicke: 0.004, j: 0 }
  );
  // the sleeves, heavy, creased at the elbow
  for (const s of [-1, 1]) {
    const q = [
      [s * 0.072, 0.024, -0.105],
      [s * 0.128, 0.034, -0.185],
      [s * 0.166, 0.04, -0.33],
      [s * 0.182 + 0.008, 0.052, -0.49],
      [s * 0.178, 0.05, -0.62],
    ];
    S.rohr(
      Array.from({ length: 19 }, (_, i) => {
        const t = (i / 18) * 4,
          k = Math.min(3, Math.floor(t)),
          e = t - k;
        return [0, 1, 2].map(j => q[k][j] + (q[k + 1][j] - q[k][j]) * e);
      }),
      t =>
        0.03 +
        0.019 * glatt(0, 0.3, t) -
        0.005 * t +
        0.0045 * Math.sin(t * 31 + ph) * (1 - Math.abs(t - 0.5)) +
        (t > 0.93 ? 0.004 : 0),
      f,
      { k: D.k, seg: 11, j: 0.03 }
    );
    S.kugel([s * 0.178, 0.05, -0.621], [0.036, 0.036, 0.004], 0x2a241d, { n: 9, m: 4 });
  }
  // the hood, or a collar
  if (art === 'regen') {
    S.kugel([0.004, 0.034, -0.09], [0.088, 0.05, 0.085], f, {
      k: D.k,
      n: 18,
      m: 10,
      form: d => 1 + 0.08 * Math.sin(d[0] * 9 + ph) - (d[1] > 0.2 && d[2] > -0.2 ? 0.1 : 0),
    });
    S.kugel([0.004, 0.064, -0.068], [0.05, 0.026, 0.036], 0x4a3a12, { n: 12, m: 7 });
  } else {
    // folded over: from the crease round the neck down onto the shoulders, open in front, its two points lower; dark inside the neck
    const breit = art === 'strick' ? 0.03 : 0.036;
    S.tuch(
      28,
      5,
      (u, v) => {
        const w = (104 + u * 332) * (Math.PI / 180),
          e = Math.pow(Math.abs(2 * u - 1), 4),
          q = v + 0.12 * Math.sin(v * Math.PI);
        return [
          Math.cos(w) * (0.043 + breit * q) * (1 + 0.1 * e * v),
          Math.max(wand + 0.004, -0.003 + Math.sin(w) * (0.037 + 0.026 * q) + 0.012 * e * v),
          -0.046 - 0.008 * Math.sin(w) - v * (0.034 + 0.038 * e) - 0.012 * v * v * Math.abs(Math.cos(w)),
        ];
      },
      (x, y, z) => mal(f(x, y, z), 0.94),
      { k: D.k, dicke: 0.0045, j: 0.02 }
    );
    S.kugel([0, -0.004, -0.058], [0.041, 0.034, 0.003], 0x1f2226, { n: 16, m: 4 });
  }
  // the placket with its buttons, a pocket each side
  const vorn = z => wand + 0.01 + tief(Math.max(0, (-z - 0.04) / D.l)) * 2;
  S.tuch(
    2,
    14,
    (u, v) => {
      const z = -0.15 - v * (D.l - 0.17);
      return [0.004 + (u - 0.5) * 0.034 + 0.012 * v, vorn(z) + 0.004, z];
    },
    (x, y, z) => mal(f(x, y, z), 0.9),
    { k: D.k, dicke: 0.003 }
  );
  for (let i = 0; i < 5; i++) {
    const z = -0.19 - (i * (D.l - 0.3)) / 4,
      x = 0.006 + 0.012 * (i / 4);
    S.rund([x, vorn(z) + 0.004, z], [x, vorn(z) + 0.009, z], 0.0095, 0.009, art === 'regen' ? 0xe8e2cf : 0x3a2d22, {
      k: 'g',
      seg: 10,
    });
  }
  for (const s of [-1, 1]) {
    const z = -D.l * 0.68;
    S.tuch(
      4,
      4,
      (u, v) => [s * 0.085 + (u - 0.5) * 0.1, vorn(z) - 0.01 + 0.006 * Math.sin(u * Math.PI), z - v * 0.125],
      (x, y, q) => mal(f(x, y, q), q > z - 0.03 ? 0.78 : 0.95),
      { k: D.k, dicke: 0.004 }
    );
  }
  // the loop over the peg
  S.rohr(
    [
      [-0.018, -0.015, -0.05],
      [-0.008, -0.008, 0.004],
      [0.008, -0.008, 0.004],
      [0.018, -0.015, -0.05],
    ],
    0.0028,
    D.f2,
    { k: 's', seg: 5 }
  );
}
// a linen apron hanging by its neck band from the hook at the origin, the wall at y = −0.05: gathered into folds, clay and paint wiped on it
export function schuerze(S, f = 0xc9bda3, eng = 1) {
  const ph = S.z(0, 9),
    FL = Array.from({ length: 15 }, () => [
      S.z(0.2, 0.8),
      S.z(0.3, 0.95),
      S.z(0.025, 0.07),
      lin([0x8b8176, 0x2d4f8c, 0xc0883a, 0xa8432f, 0x8b8176, 0xe9e4d6][Math.floor(S.r() * 6)]),
    ]),
    A = lin(f),
    band = 0xb5a98f;
  S.tuch(
    34,
    26,
    (u, v) => {
      const br = 0.085 + 0.02 * v + 0.1 * glatt(0.3, 0.42, v),
        w = u * TAU * (1.5 + 2 * glatt(0.28, 0.4, v)) + ph;
      return [
        (u - 0.5) * 2 * br * (1 + (eng - 1) * glatt(0.2, 0.45, v)),
        -0.034 + (0.012 + 0.024 * glatt(0.25, 0.6, v)) * (1 + Math.sin(w)) + 0.004 * Math.sin(v * 17 + u * 5),
        -0.15 - v * 0.8 + 0.012 * Math.sin(u * 9) * (v > 0.98 ? 1 : 0),
      ];
    },
    (x, y, z, n, v, u) => {
      let c = mal(A, 0.82 + 0.25 * rausch(u * 9 + ph, v * 9));
      for (const [a, b, r, h] of FL) {
        const q = Math.hypot((u - a) * 0.6, v - b) / r;
        if (q < 1) c = mische(c, h, 0.75 * (1 - q * q));
      }
      return c;
    },
    { k: 's', dicke: 0.0025, j: 0 }
  );
  for (const s of [-1, 1]) {
    S.rohr(
      [
        [s * 0.08, -0.024, -0.152],
        [s * 0.04, -0.018, -0.06],
        [s * 0.004, -0.006, 0.005],
      ],
      0.0042,
      band,
      { k: 's', seg: 4 }
    );
    S.rohr(
      [
        [s * 0.176 * eng, 0, -0.44],
        [s * 0.196 * eng, 0.004, -0.55],
        [s * 0.185 * eng, 0.006, -0.72],
        [s * 0.2 * eng, 0.008, -0.84],
      ],
      0.0042,
      band,
      { k: 's', seg: 4 }
    );
  }
}
// a straw hat hung over the hook at the origin, its crown towards the room, the wall at y = −0.05
export function strohhut(S, band = 0x8a3b32) {
  S.an({ y: -0.02, z: -0.045, kipp: -82 }, () =>
    S.drehe(
      [
        [0.185, 0],
        [0.186, 0.004],
        [0.13, 0.008],
        [0.092, 0.014],
        [0.0875, 0.03],
        [0.0875, 0.036],
        [0.083, 0.07],
        [0.07, 0.098],
        [0.03, 0.108],
        [0, 0.109],
      ],
      (x, y, z) => {
        const r = Math.hypot(x, y);
        return z > 0.017 && z < 0.037 && r > 0.08
          ? lin(band)
          : L(0xd9bd7c, 0xb8954f, 0.5 + 0.5 * Math.sin(r * 620 + Math.sin(Math.atan2(y, x) * 40) * 1.2));
      },
      { seg: 34, form: (w, z) => 1 + (z < 0.01 ? 0.035 * Math.sin(w * 3 + 1) + 0.02 * Math.sin(w * 7) : 0) }
    )
  );
}
// a knitted scarf over the hook at the origin: two ends of different length
export function schal(S, f = 0xb0502e, f2 = 0xe2cfa8) {
  const m = streifen([f, f, f, f2], 0.055);
  for (const [s, l, y] of [
    [-1, 0.62, 0],
    [1, 0.5, 0.014],
  ])
    S.tuch(
      10,
      26,
      (u, v) => {
        const q = u - 0.5;
        return [
          s * (0.004 + 0.045 * glatt(0, 0.3, v)) + q * (0.05 + 0.075 * glatt(0, 0.35, v)),
          y - 0.012 + 0.014 * Math.sin(q * 9 + v * 3 + s) + 0.012 * (1 - v),
          0.01 - v * l,
        ];
      },
      (x, yy, z, n, v) => mal(m(v * l + 0.02), 0.85 + 0.2 * Math.abs(Math.sin(x * 300))),
      { k: 'y', dicke: 0.007, j: 0 }
    );
}
// ---------------- books ----------------
const BUCH = [
  0x7a3b2e, 0x3f5a46, 0x2f4561, 0xb08d57, 0x8c6b4f, 0xcfc2a6, 0x5b4a6e, 0x9a5b3a, 0x46524e, 0xb89a5c, 0x32302e,
  0x93a084, 0xa8483a, 0x5d7f94,
];
// one book standing: b thick along x (0 … b), h high, d deep, its back towards +y at y = 0
export function buch(S, b, h, d, f) {
  const c = lin(f),
    q = 0.0018,
    y = 0.0022,
    art = Math.floor(S.r() * 4),
    g = [0xd9bd72, 0xe9e2cf, 0x2a2724, 0xd9bd72][art];
  S.kasten(0, q, -d, -0.003, 0, h, () => c, { k: 'g', j: 0.04 });
  S.kasten(b - q, b, -d, -0.003, 0, h, () => c, { k: 'g', j: 0.04 });
  S.kasten(q, b - q, -d + 0.004, -0.004, 0.003, h - 0.003, x => mal(lin(0xe6dcc2), 0.86 + 0.12 * Math.sin(x * 2600)), {
    j: 0.05,
  });
  // the back, a little round, worn at its ends, with bands and a title
  S.tuch(
    4,
    3,
    (u, v) => [u * b, -0.003 + 0.0045 * Math.sin(u * Math.PI), v * h],
    (x, yy, z) => mische(c, lin(0xb9a98c), (z < 0.006 || z > h - 0.006 ? 0.45 : 0) + 0.12 * rausch(x * 200, z * 60)),
    { k: 'g' }
  );
  if (b > 0.014) {
    if (art !== 1) for (const z of [h * 0.14, h * 0.86]) S.kasten(b * 0.1, b * 0.9, 0, y, z, z + 0.0022, g);
    S.kasten(b * 0.3, b * 0.7, 0, y + 0.0004, h * 0.42, h * S.z(0.6, 0.76), g);
  }
}
// books standing in a row along x (0 … l), now and then one leaning; → the length they take
export function buecherreihe(S, l, o = {}) {
  const hoch = o.hoch ?? 0.24;
  let x = 0;
  while (x < l - 0.03) {
    const b = S.z(0.013, 0.038),
      h = hoch * S.z(0.68, 1),
      d = S.z(0.115, o.tief ?? 0.165),
      f = BUCH[Math.floor(S.r() * BUCH.length)],
      n = x > 0.1 && (x + b + 0.09 > l || S.r() < 0.05) ? S.z(8, 13) : 0,
      a = (n * Math.PI) / 180,
      platz = n ? h * Math.sin(a) + b * Math.cos(a) : b;
    if (x + platz > l) break;
    // a leaning one: its foot away from the row, its upper edge against the last book
    if (n) S.an({ x: x + h * Math.sin(a), y: S.z(-0.012, 0), neig: -n }, () => buch(S, b, h, d, f));
    else S.an({ x, y: S.z(-0.014, 0) }, () => buch(S, b, h, d, f));
    x += platz + 0.0012;
  }
  return x;
}
// n books lying on each other, each turned a little, their backs towards +y; → the height
export function buecherstapel(S, n = 4) {
  let z = 0;
  for (let i = 0; i < n; i++) {
    const b = S.z(0.016, 0.036),
      h = S.z(0.19, 0.25) * (1 - i * 0.03),
      d = S.z(0.13, 0.165);
    S.an({ x: S.z(-0.01, 0.01), y: S.z(-0.008, 0.008), z, dreh: S.z(-9, 9) }, () =>
      S.an({ x: h / 2, y: d / 2, neig: -90 }, () => buch(S, b, h, d, BUCH[Math.floor(S.r() * BUCH.length)]))
    );
    z += b;
  }
  return z;
}
// a book lying open, its lines printed, a ribbon in it; about 30 × 21 cm, its lower edge towards −y
export function offenesbuch(S, f = 0x7a3b2e) {
  const w = 0.148,
    h = 0.208,
    hoch = (s, x) =>
      0.0055 + 0.0165 * Math.sin(Math.pow(Math.min(1, Math.abs(x) / w), 0.55) * Math.PI * 0.86) * (s > 0 ? 1 : 0.82);
  S.kasten(-w - 0.005, w + 0.005, -h / 2 - 0.004, h / 2 + 0.004, 0, 0.0028, f, { k: 'g' });
  for (const s of [-1, 1]) {
    // (x runs to the right on both pages, so the paper looks up)
    const X = u => (s > 0 ? u * w : -w + u * w);
    S.tuch(
      12,
      4,
      (u, v) => [X(u), (v - 0.5) * h, hoch(s, X(u))],
      (x, y) => mal(L(0xf0e7d0, 0xe0d2b2, rausch(x * 40, y * 30)), 0.72 + 0.28 * glatt(0, 0.022, Math.abs(x))),
      { beide: false, j: 0.01 }
    );
    // the block of pages at its three open edges
    S.tuch(
      1,
      2,
      (u, v) => [s * w, (u - 0.5) * h, 0.0028 + v * (hoch(s, w) - 0.0028)],
      (x, y, z) => mal(lin(0xe3d8bc), 0.8 + 0.2 * Math.sin(z * 5000)),
      {}
    );
    for (const e of [-1, 1])
      S.tuch(10, 1, (u, v) => [X(u), (e * h) / 2, 0.0028 + v * (hoch(s, X(u)) - 0.0028)], 0xdccfae, {});
    for (let i = s > 0 ? 0 : 7; i < 17; i++) {
      const y = h * 0.4 - i * 0.0098,
        x0 = s > 0 ? 0.018 : -w + 0.016,
        x1 = x0 + (w - 0.034) * (i % 6 === 5 ? S.z(0.3, 0.8) : 1);
      S.tuch(
        5,
        1,
        (u, v) => {
          const x = x0 + (x1 - x0) * u;
          return [x, y - 0.0012 + v * 0.0024, hoch(s, x) + 0.0004];
        },
        0x6b655c,
        { beide: false, j: 0.2 }
      );
    }
  }
  // on the left page a little ink drawing of hills
  S.tuch(
    8,
    5,
    (u, v) => {
      const x = -0.132 + u * 0.104;
      return [x, 0.018 + v * 0.062, hoch(-1, x) + 0.0005];
    },
    (x, y, z, n, v, u) =>
      v > 0.45 + 0.2 * Math.sin(u * 5)
        ? lin(0xd9e0dc)
        : v > 0.2 + 0.12 * Math.sin(u * 8 + 1)
          ? lin(0x8fa08a)
          : lin(0x55684e),
    { beide: false, j: 0 }
  );
  S.rohr(
    [
      [0, h / 2, 0.008],
      [0.003, 0.03, 0.0085],
      [0.006, -h / 2, 0.012],
      [0.014, -h / 2 - 0.05, 0.002],
    ],
    0.0016,
    0xa8322a,
    { seg: 4 }
  );
}
// reading glasses, folded open, lying on z = 0
export function brille(S, f = 0x4a2f22) {
  const g = { k: 'g', seg: 5 };
  for (const s of [-1, 1]) {
    S.rohr(
      Array.from({ length: 16 }, (_, i) => [
        s * 0.034 + Math.cos((i / 16) * TAU) * 0.0245,
        0,
        0.0215 + Math.sin((i / 16) * TAU) * 0.0195,
      ]),
      0.0021,
      f,
      { k: 'g', seg: 5, zu: true }
    );
    S.rohr(
      [
        [s * 0.0585, 0, 0.026],
        [s * 0.063, -0.004, 0.026],
        [s * 0.061, -0.09, 0.0135],
        [s * 0.058, -0.135, 0.002],
      ],
      0.0019,
      f,
      g
    );
  }
  S.rohr(
    [
      [-0.0105, 0, 0.025],
      [0, 0.001, 0.0285],
      [0.0105, 0, 0.025],
    ],
    0.0019,
    f,
    g
  );
}
// ---------------- light ----------------
// a flame of height h standing at the point p
export function flamme(S, p, h = 0.03) {
  S.an({ x: p[0], y: p[1], z: p[2], dreh: S.z(0, 90) }, () =>
    S.drehe(
      [
        [0, 0],
        [0.17 * h, 0.1 * h],
        [0.23 * h, 0.27 * h],
        [0.18 * h, 0.5 * h],
        [0.08 * h, 0.78 * h],
        [0, h],
      ],
      0xffffff,
      { k: 'w', seg: 8 }
    )
  );
}
// a candle r × h: its rim melted, a run of wax down one side, the wick, its flame
export function kerze(S, r = 0.018, h = 0.12, f = 0xefe3c4) {
  const w0 = S.z(0, TAU);
  S.drehe(
    [
      [0, 0],
      [r, 0],
      [r, h * 0.92],
      [r * 0.96, h],
      [r * 0.78, h * 0.985],
      [r * 0.3, h * 0.95],
      [0, h * 0.95],
    ],
    (x, y, z) => L(f, 0xfff4d8, z > h * 0.8 ? (z / h - 0.8) * 4 : 0),
    {
      k: 'g',
      seg: 14,
      form: (w, z) => 1 + (z > h * 0.3 && z < h * 0.95 ? 0.1 * Math.max(0, Math.cos(w - w0)) ** 12 : 0),
    }
  );
  S.rohr(
    [
      [0, 0, h * 0.94],
      [0.0008, 0, h + 0.004],
      [0.002, 0, h + 0.009],
    ],
    0.0011,
    0x1d1815,
    { seg: 4 }
  );
  flamme(S, [0.0018, 0, h + 0.005], 0.03);
}
// a candle in a jam jar on a little sand
export function kerzenglas(S, r = 0.036, h = 0.092) {
  S.drehe(
    [
      [0, 0.003],
      [r * 0.93, 0.003],
      [r * 0.93, 0.02],
      [0, 0.021],
    ],
    (x, y) => L(0xd2bd92, 0xb39a6c, rausch(x * 300, y * 300)),
    { seg: 14 }
  );
  S.an({ z: 0.02 }, () => kerze(S, 0.017, 0.036));
  S.drehe(
    [
      [0, 0],
      [r * 0.95, 0],
      [r, 0.006],
      [r, h * 0.82],
      [r * 0.9, h * 0.9],
      [r * 0.93, h],
    ],
    0xffffff,
    { k: 'k', seg: 18 }
  );
  S.rohr(ring(18, r * 0.92, h * 0.88), 0.0016, 0x9a7b4a, { seg: 4, zu: true });
}
// a storm lantern as one has had for a hundred years: tank, burner, a bulged glass between two tubes, the cap, the bail; it burns
// (o.haengt: its bail upright, for a hook 0.336 over its foot)
export function sturmlaterne(S, f = 0x355a4c, o = {}) {
  const lack = (x, y, z) => (rausch(x * 50 + 3, y * 50 + z * 40) > 0.8 ? lin(0x6b4a38) : lin(f)),
    b = { k: 'g', seg: 18 },
    draht = 0x8c8f90;
  S.drehe(
    [
      [0, 0.004],
      [0.074, 0.004],
      [0.078, 0],
      [0.081, 0.008],
      [0.079, 0.042],
      [0.064, 0.054],
      [0.036, 0.06],
      [0.036, 0.072],
      [0, 0.072],
    ],
    lack,
    b
  );
  S.rund([0.055, 0, 0.05], [0.06, 0, 0.062], 0.011, 0.011, 0x9c8a5a, { k: 'b', seg: 9 });
  S.drehe(
    [
      [0.03, 0.072],
      [0.031, 0.086],
      [0.022, 0.094],
      [0, 0.095],
    ],
    0xb08d4a,
    { k: 'b', seg: 14 }
  );
  S.stab([0, 0, 0.094], [0, 0, 0.1], 0.014, 0.003, 0xd9cdb0);
  flamme(S, [0, 0, 0.098], 0.036);
  S.drehe(
    [
      [0.031, 0.086],
      [0.046, 0.108],
      [0.053, 0.138],
      [0.049, 0.17],
      [0.038, 0.196],
      [0.034, 0.206],
    ],
    0xffffff,
    { k: 'k', seg: 20 }
  );
  S.drehe(
    [
      [0.04, 0.204],
      [0.043, 0.212],
      [0.034, 0.218],
      [0.034, 0.238],
      [0.047, 0.244],
      [0.043, 0.256],
      [0.026, 0.266],
      [0, 0.269],
    ],
    lack,
    b
  );
  for (const s of [-1, 1]) {
    S.rohr(
      [
        [s * 0.07, 0, 0.03],
        [s * 0.083, 0, 0.055],
        [s * 0.086, 0, 0.13],
        [s * 0.076, 0, 0.215],
        [s * 0.05, 0, 0.246],
        [s * 0.03, 0, 0.246],
      ],
      0.0068,
      lack,
      { k: 'g', seg: 7 }
    );
    S.kugel([s * 0.0915, 0, 0.176], 0.006, draht, { k: 'b', n: 7, m: 5 });
  }
  // (guard wires round the glass, the bail leaning back)
  for (const z of [0.115, 0.165]) S.rohr(ring(16, 0.078, z, 0.8), 0.0014, draht, { k: 'b', seg: 4, zu: true });
  S.rohr(
    Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI;
      return [
        Math.cos(a) * 0.0935,
        o.haengt ? 0 : -Math.sin(a) * 0.045,
        0.176 + Math.sin(a) * (o.haengt ? 0.16 : 0.145),
      ];
    }),
    0.002,
    draht,
    { k: 'b', seg: 5 }
  );
}
// ---------------- flowers and herbs ----------------
const dolde = (S, p, r, f, n) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = r * Math.sqrt((i + 0.5) / n);
    S.kugel([p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q, p[2] - q * q * 2.4], r * 0.22, f, { n: 5, m: 4, j: 0.16 });
  }
};
// a flower's head at p, looking along d
function bluete(S, art, p, d) {
  const neig = (Math.acos(Math.max(-1, Math.min(1, d[2]))) * 180) / Math.PI,
    dreh = (Math.atan2(d[1], d[0]) * 180) / Math.PI,
    kranz = (n, l, b, h, f, hang = 0.12) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + S.z(-0.08, 0.08);
        S.blatt(
          [Math.cos(a) * 0.003, Math.sin(a) * 0.003, 0],
          [Math.cos(a), Math.sin(a), h + S.z(-0.12, 0.12)],
          l * S.z(0.88, 1.1),
          b,
          Array.isArray(f) ? f[i % f.length] : f,
          { hang, j: 0.07 }
        );
      }
    };
  S.an({ x: p[0], y: p[1], z: p[2], dreh, neig }, () => {
    if (art === 'margerite') {
      kranz(13, 0.022, 0.0085, 0.03, 0xf4f1e8);
      S.kugel([0, 0, 0.002], [0.0085, 0.0085, 0.0055], (x, y) => L(0xe3ae22, 0xb97d14, rausch(x * 900, y * 900)), {
        n: 9,
        m: 5,
      });
    } else if (art === 'kornblume') {
      kranz(11, 0.017, 0.009, 0.6, [0x3f5fc0, 0x5676d8, 0x34499a], 0.1);
      S.kugel([0, 0, 0.006], [0.005, 0.005, 0.006], 0x4a3a86, { n: 6, m: 4 });
      S.kugel([0, 0, -0.006], [0.006, 0.006, 0.009], 0x4c6a3a, { n: 7, m: 5 });
    } else if (art === 'mohn') {
      for (let i = 0; i < 4; i++)
        S.tuch(
          4,
          4,
          (u, v) => {
            const w = (i / 4) * TAU + (u - 0.5) * 1.9,
              r = 0.028 * Math.pow(v, 0.8) * (1 - 0.25 * Math.abs(2 * u - 1) ** 2);
            return [
              Math.cos(w) * r,
              Math.sin(w) * r,
              0.016 * v * v + 0.002 * Math.sin(u * 14 + v * 5) + (i % 2) * 0.002,
            ];
          },
          [0x5a1812, 0xd23a22],
          { j: 0.08 }
        );
      S.kugel([0, 0, 0.006], [0.0055, 0.0055, 0.006], 0x33401f, { n: 8, m: 5 });
    } else {
      kranz(15, 0.024, 0.0065, 0.1, 0xb3487a, 0.1);
      S.an({ z: 0.002 }, () => kranz(11, 0.017, 0.0065, 0.5, 0xc8608e, 0.1));
      S.kugel([0, 0, 0.004], [0.0065, 0.0065, 0.004], 0xd9a52e, { n: 7, m: 4 });
    }
  });
}
// a jug on z = 0, h high; f its glaze, o.band a painted ring
export function krug(S, r = 0.055, h = 0.16, f = 0xd9d2bf, o = {}) {
  const band = o.band && lin(o.band),
    c = lin(f);
  S.drehe(
    [
      [0, 0.002],
      [r * 0.72, 0],
      [r * 0.78, h * 0.03],
      [r, h * 0.32],
      [r * 0.98, h * 0.5],
      [r * 0.72, h * 0.76],
      [r * 0.66, h * 0.86],
      [r * 0.78, h],
      [r * 0.72, h * 0.995],
      [r * 0.6, h * 0.86],
      [r * 0.6, h * 0.6],
    ],
    (x, y, z) =>
      band && ((z > h * 0.4 && z < h * 0.46) || (z > h * 0.52 && z < h * 0.545))
        ? band
        : mal(c, 0.93 + 0.1 * rausch(x * 60, z * 40)),
    { k: 'g', seg: 22, form: (w, z) => 1 + (z > h * 0.9 ? 0.2 * Math.max(0, Math.cos(w)) ** 6 : 0) }
  );
  if (o.henkel !== false)
    S.rohr(
      [
        [-r * 0.66, 0, h * 0.88],
        [-r * 1.05, 0, h * 0.93],
        [-r * 1.42, 0, h * 0.78],
        [-r * 1.42, 0, h * 0.55],
        [-r * 0.98, 0, h * 0.4],
      ],
      r * 0.11,
      () => c,
      { k: 'g', seg: 7 }
    );
}
const STRAUSS = {
  sommer: ['margerite', 'kornblume', 'mohn', 'gras', 'margerite', 'aster', 'garbe', 'blatt', 'kornblume', 'spitz'],
  trocken: ['garbe', 'lavendel', 'hafer', 'lavendel', 'stroh', 'hafer', 'garbe', 'stroh', 'lavendel', 'gras'],
  winter: ['tanne', 'tanne', 'hagebutte', 'tanne', 'hagebutte', 'tanne'],
};
// a bunch of garden flowers in a jug, art 'sommer' | 'trocken' (what one dries: yarrow, lavender, oats, strawflowers) | 'winter' (fir and rose hips)
export function strauss(S, art = 'sommer', o = {}) {
  const h = o.h ?? 0.16,
    r = o.r ?? 0.055,
    n = o.n ?? 24;
  if (o.krug !== false) {
    krug(S, r, h, o.f ?? 0xd9d2bf, { band: o.band ?? 0x4a6a8c, henkel: o.henkel });
    S.drehe(
      [
        [r * 0.6, h * 0.83],
        [0, h * 0.832],
      ],
      0x2b3326,
      { seg: 14 }
    );
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + S.z(-0.2, 0.2),
      nei = 0.12 + 0.62 * Math.sqrt((i + 0.3) / n),
      l = (0.17 + 0.09 * (1 - i / n)) * (o.l ?? 1) * S.z(0.88, 1.12),
      p0 = [Math.cos(a + 2.6) * r * 0.25, Math.sin(a + 2.6) * r * 0.25, h * 0.72],
      q = [Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46, h * 0.97],
      e = [q[0] + Math.cos(a) * Math.sin(nei) * l, q[1] + Math.sin(a) * Math.sin(nei) * l, q[2] + Math.cos(nei) * l],
      mi = [
        (q[0] + e[0]) / 2 - Math.cos(a) * 0.012,
        (q[1] + e[1]) / 2 - Math.sin(a) * 0.012,
        (q[2] + e[2]) / 2 + 0.008,
      ],
      d = norm([e[0] - mi[0], e[1] - mi[1], e[2] - mi[2]]),
      auf = (A, B, t) => [0, 1, 2].map(j => A[j] + (B[j] - A[j]) * t),
      k = STRAUSS[art][i % STRAUSS[art].length];
    S.rohr(
      [p0, q, mi, e],
      k === 'tanne' ? 0.0026 : 0.0014,
      art === 'sommer' ? 0x55733a : k === 'tanne' ? 0x5a4632 : 0xa08e5a,
      { seg: 4, kappe: false }
    );
    if (['margerite', 'kornblume', 'mohn', 'aster'].includes(k))
      bluete(S, k, e, norm([d[0] * 0.8, d[1] * 0.8, d[2] + 0.25]));
    else if (k === 'garbe') dolde(S, e, 0.024, art === 'trocken' ? 0xcaa23a : 0xefeadb, 13);
    else if (k === 'stroh')
      for (let j = 0; j < 12; j++) {
        const w = j * 2.4;
        S.blatt(
          e,
          [Math.cos(w) * (1 - j * 0.06), Math.sin(w) * (1 - j * 0.06), 0.2 + j * 0.13],
          0.016,
          0.0075,
          [0xc8562c, 0xd98a34, 0xb93f4a][i % 3],
          { hang: 0 }
        );
      }
    else if (k === 'lavendel' || k === 'spitz')
      for (let j = 0; j < 11; j++) {
        const t = j / 10 - 0.6,
          w = j * 2.1;
        S.kugel(
          [
            e[0] + d[0] * t * 0.06 + Math.cos(w) * 0.004,
            e[1] + d[1] * t * 0.06 + Math.sin(w) * 0.004,
            e[2] + d[2] * t * 0.06,
          ],
          0.0046 * (0.8 - 0.6 * t),
          k === 'spitz' ? [0x7a4fae, 0x9a6fc8][j % 2] : [0x6f62a0, 0x8a80b8][j % 2],
          { n: 5, m: 4 }
        );
      }
    else if (k === 'hafer' || k === 'gras')
      for (let j = 0; j < 7; j++)
        S.blatt(
          auf(mi, e, 0.45 + (0.55 * j) / 6),
          [Math.cos(j * 2.4) * 0.8, Math.sin(j * 2.4) * 0.8, 0.45],
          0.021,
          0.0055,
          k === 'hafer' ? 0xd2b878 : 0x9aa860,
          { hang: 0.9 }
        );
    else if (k === 'blatt')
      for (let j = 0; j < 6; j++)
        S.blatt(
          auf(mi, e, j / 5),
          [Math.cos(j * 2.6 + a), Math.sin(j * 2.6 + a), 0.4],
          0.042,
          0.018,
          [0x4f7238, 0x638a48][j % 2],
          { hang: 0.3 }
        );
    else if (k === 'tanne')
      for (let j = 0; j < 44; j++)
        S.blatt(
          auf(q, e, 0.12 + (0.88 * j) / 43),
          [d[0] + Math.cos(j * 2.4) * 1.2, d[1] + Math.sin(j * 2.4) * 1.2, d[2] * 0.7],
          0.03,
          0.0058,
          [0x35573a, 0x48703f, 0x2c4a30][j % 3],
          { hang: 0 }
        );
    else
      for (let j = 0; j < 4; j++)
        S.kugel(
          [
            e[0] - d[0] * j * 0.02 + Math.cos(j * 2.4) * 0.012,
            e[1] - d[1] * j * 0.02 + Math.sin(j * 2.4) * 0.012,
            e[2] - d[2] * j * 0.02,
          ],
          [0.0062, 0.0062, 0.0085],
          0xb8321f,
          { k: 'g', n: 8, m: 6 }
        );
  }
}
// a bunch of herbs tied up and hung upside down to dry from the nail at the origin (in a beam above it); art 'lavendel' | 'rosen' | 'salbei' | 'hafer'
export function kraeuterbund(S, art = 'lavendel', l = 0.34) {
  const zb = -0.075,
    F = {
      lavendel: [0x7a705a, 0x7a6cae],
      rosen: [0x6a6a48, 0x9c4a55],
      salbei: [0x7d8468, 0x8b9a7a],
      hafer: [0xb59c62, 0xd0b574],
    }[art],
    n = art === 'rosen' ? 11 : 22;
  S.rohr(
    [
      [0, 0, 0.004],
      [0.002, 0, zb * 0.5],
      [0, 0, zb],
    ],
    0.0014,
    0xb59a6a,
    { seg: 4 }
  );
  for (let i = 0; i < 4; i++) S.rohr(ring(10, 0.0135, zb - 0.004 - i * 0.003), 0.0019, 0xb59a6a, { seg: 4, zu: true });
  for (let i = 0; i < n; i++) {
    const a = i * 2.399,
      q = Math.sqrt((i + 0.4) / n),
      m = [Math.cos(a) * q * 0.011, Math.sin(a) * q * 0.011, zb - 0.008],
      o1 = [Math.cos(a) * q * 0.02, Math.sin(a) * q * 0.02, zb + S.z(0.03, 0.06)],
      e = [Math.cos(a) * q * l * 0.26, Math.sin(a) * q * l * 0.26, zb - l * S.z(0.72, 0.92)],
      d = norm([e[0] - m[0], e[1] - m[1], e[2] - m[2]]),
      auf = t => [0, 1, 2].map(j => m[j] + (e[j] - m[j]) * t);
    S.rohr([o1, m, e], 0.0013, F[0], { seg: 3, kappe: false, j: 0.15 });
    if (art === 'lavendel')
      for (let j = 0; j < 7; j++)
        S.kugel(
          [
            e[0] + d[0] * j * 0.007 + Math.cos(j * 2.2) * 0.003,
            e[1] + d[1] * j * 0.007 + Math.sin(j * 2.2) * 0.003,
            e[2] + d[2] * j * 0.007,
          ],
          0.0042,
          F[1],
          { n: 5, m: 3, j: 0.2 }
        );
    else if (art === 'rosen') {
      S.kugel(e, [0.013, 0.013, 0.015], (x, y, z) => L(F[1], 0x6a2f38, rausch(x * 260, y * 260 + z * 120)), {
        n: 8,
        m: 6,
        form: v => 1 + 0.12 * Math.sin(Math.atan2(v[1], v[0]) * 4 + v[2] * 5),
      });
      for (let j = 0; j < 4; j++)
        S.blatt(auf(0.4 + j * 0.13), [Math.cos(a + j * 2), Math.sin(a + j * 2), -0.6], 0.03, 0.013, 0x6e7350, {
          hang: 0.4,
        });
    } else
      for (let j = 0; j < 7; j++)
        S.blatt(
          auf(0.4 + j * 0.09),
          [Math.cos(a + j * 2.4), Math.sin(a + j * 2.4), -0.9],
          art === 'salbei' ? 0.036 : 0.024,
          art === 'salbei' ? 0.0125 : 0.006,
          F[1],
          { hang: 0.25 }
        );
  }
}
// ---------------- table things ----------------
// a wooden tray with a teapot, two cups, a plate of biscuits, a spoon; about 45 × 31 cm
export function teetablett(S, f = 0x5d7f94) {
  const c = lin(f),
    glasur = (x, y, z) => mal(c, 0.9 + 0.14 * rausch(x * 70, y * 70 + z * 50) + (z < 0.012 ? -0.25 : 0)),
    g = seg => ({ k: 'g', seg });
  S.drehe(
    [
      [0, 0.003],
      [0.205, 0],
      [0.222, 0.006],
      [0.228, 0.026],
      [0.22, 0.026],
      [0.212, 0.011],
      [0, 0.0105],
    ],
    (x, y) => L(0xb98a55, 0x8f6538, rausch(x * 4, y * 70) * 0.9),
    { seg: 30, form: w => 1 / Math.hypot(Math.cos(w), Math.sin(w) * 1.45) }
  );
  S.an({ x: -0.085, y: 0.03, z: 0.011, dreh: 25 }, () => {
    S.drehe(
      [
        [0, 0.002],
        [0.042, 0],
        [0.062, 0.02],
        [0.073, 0.052],
        [0.066, 0.086],
        [0.04, 0.107],
        [0.033, 0.109],
        [0.033, 0.114],
        [0.02, 0.124],
        [0, 0.127],
      ],
      glasur,
      g(22)
    );
    S.kugel([0, 0, 0.134], [0.0105, 0.0105, 0.0095], glasur, { k: 'g', n: 9, m: 6 });
    S.rohr(
      [
        [0.055, 0, 0.045],
        [0.088, 0, 0.058],
        [0.108, 0, 0.088],
        [0.121, 0, 0.107],
      ],
      t => 0.0165 - 0.009 * t,
      glasur,
      g(9)
    );
    S.rohr(
      [
        [-0.05, 0, 0.092],
        [-0.092, 0, 0.1],
        [-0.112, 0, 0.07],
        [-0.1, 0, 0.038],
        [-0.062, 0, 0.03],
      ],
      0.0068,
      glasur,
      g(7)
    );
  });
  for (const [x, y, w] of [
    [0.075, 0.062, 40],
    [0.06, -0.066, 160],
  ])
    S.an({ x, y, z: 0.011, dreh: w }, () => {
      S.drehe(
        [
          [0, 0.002],
          [0.032, 0],
          [0.056, 0.008],
          [0.054, 0.0095],
          [0.03, 0.004],
          [0, 0.0045],
        ],
        () => c,
        g(18)
      );
      S.an({ z: 0.0045 }, () => {
        S.drehe(
          [
            [0, 0],
            [0.02, 0],
            [0.034, 0.02],
            [0.039, 0.048],
            [0.0375, 0.048],
            [0.032, 0.024],
          ],
          (px, py, z) => (z > 0.044 ? lin(0x8a6a3a) : c),
          g(18)
        );
        S.drehe(
          [
            [0.0345, 0.036],
            [0, 0.0365],
          ],
          0x8a4a1c,
          { k: 'g', seg: 14, j: 0 }
        );
        S.rohr(
          [
            [0.036, 0, 0.04],
            [0.053, 0, 0.038],
            [0.053, 0, 0.02],
            [0.033, 0, 0.015],
          ],
          0.0032,
          () => c,
          g(6)
        );
      });
    });
  S.an({ x: 0.148, y: -0.004, z: 0.011 }, () => {
    S.drehe(
      [
        [0, 0.002],
        [0.036, 0],
        [0.058, 0.009],
        [0.056, 0.0105],
        [0.034, 0.004],
        [0, 0.0045],
      ],
      0xe9e2cf,
      g(20)
    );
    for (const [x, y, z, w] of [
      [-0.018, 0.012, 0.005, 10],
      [0.017, 0.006, 0.005, 70],
      [-0.002, -0.02, 0.006, 30],
      [0.004, 0.004, 0.0145, 120],
    ])
      S.an({ x, y, z, dreh: w, neig: z > 0.01 ? 9 : 3 }, () =>
        S.drehe(
          [
            [0, 0],
            [0.019, 0],
            [0.0205, 0.004],
            [0.018, 0.009],
            [0, 0.0095],
          ],
          (a, b, q) => L(0xc98f4a, 0x8f5a26, rausch(a * 240, b * 240) + (q < 0.003 ? 0.4 : 0)),
          { seg: 12, form: a => 1 + 0.05 * Math.cos(a * 9) }
        )
      );
  });
  S.an({ x: -0.02, y: -0.1, z: 0.0125, dreh: -14 }, () => {
    S.kugel([0.045, 0, 0.002], [0.017, 0.011, 0.0035], 0xc9ced1, { k: 'b', n: 10, m: 5 });
    S.rohr(
      [
        [0.028, 0, 0.002],
        [-0.01, 0, 0.0045],
        [-0.06, 0, 0.0022],
      ],
      0.0024,
      0xc9ced1,
      { k: 'b', seg: 5 }
    );
  });
}
// a willow basket r × h, woven; o.wolle: balls of yarn in it, the needles stuck in them
export function korb(S, r = 0.17, h = 0.22, o = {}) {
  const lage = z => Math.floor(z / 0.013),
    g = (x, y, z) =>
      mal(
        L(0xa9794a, 0x7a5230, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 14 + (lage(z) % 2) * Math.PI)),
        0.75 + 0.3 * Math.abs(Math.sin((z / 0.013) * Math.PI))
      ),
    form = (w, z) => 1 + 0.008 * Math.sin(w * 14 + (lage(z) % 2) * Math.PI) + 0.015 * Math.sin(w * 2 + 1),
    P = [];
  for (let z = 0; z <= h + 1e-6; z += 0.013) P.push([r * (0.8 + 0.2 * Math.sin((z / h) * 1.45)), z]);
  const rr = P[P.length - 1][0] - 0.005;
  S.drehe([[0, 0.002]].concat(P), g, { seg: 42, form });
  S.drehe(
    P.slice(4)
      .reverse()
      .map(q => [q[0] - 0.012, q[1]]),
    (x, y, z) => mal(g(x, y, z), 0.45 + 0.4 * (z / h)),
    { seg: 28, form }
  );
  S.rohr(
    ring(30, rr, h - 0.004),
    0.0105,
    (x, y) => L(0xa9794a, 0x7a5230, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 40)),
    { seg: 6, zu: true }
  );
  for (const s of [-1, 1])
    S.rohr(
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * Math.PI;
        return [s * (rr + 0.012 * Math.sin(a)), Math.cos(a) * 0.055, h - 0.01 + Math.sin(a) * 0.055];
      }),
      0.0075,
      0x8f6538,
      { seg: 6 }
    );
  if (!o.wolle) return;
  S.drehe(
    [
      [r * 0.9, h * 0.5],
      [0, h * 0.52],
    ],
    0x3a2d22,
    { seg: 14 }
  );
  [
    [-0.055, 0.02, 0.07, 0xb0502e],
    [0.06, 0.045, 0.062, 0xd9c9a8],
    [0.03, -0.065, 0.066, 0x5d7f94],
    [-0.02, -0.01, 0.052, 0x93a77f],
  ].forEach(([x, y, q, f], i) => {
    const z = h * 0.5 + q + (i === 3 ? 0.075 : 0);
    S.kugel([x, y, z], q * 0.96, f, { k: 'y', n: 14, m: 9 });
    for (let k = 0; k < 7; k++)
      S.an({ x, y, z, dreh: k * 47 + i * 20, kipp: k * 31 }, () =>
        S.rohr(ring(13, q * 0.97, ((k % 5) - 2) * 0.005), 0.0022, f, { k: 'y', seg: 3, zu: true, j: 0.14 })
      );
  });
  for (const [a, b] of [
    [
      [-0.09, 0.02, h * 0.62],
      [0.04, -0.05, h + 0.17],
    ],
    [
      [-0.06, 0.05, h * 0.62],
      [0.01, -0.09, h + 0.155],
    ],
  ]) {
    S.rund(a, b, 0.0024, 0.0024, 0xb9a06a, { k: 'g', seg: 6 });
    S.kugel(b, 0.0065, 0x8a3b32, { k: 'g', n: 7, m: 5 });
  }
}
// felt slippers side by side, their toes towards +y
export function pantoffeln(S, f = 0x7d7468) {
  for (const [s, x, d, y] of [
    [-1, -0.07, 6, 0],
    [1, 0.075, -11, 0.03],
  ])
    S.an({ x, y, dreh: d }, () => {
      const P = Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * TAU;
        return [Math.cos(a) * (0.04 + 0.008 * Math.sin(a)) + (Math.sin(a) > 0 ? s * -0.004 : 0), Math.sin(a) * 0.132];
      });
      S.vieleck(P, 0, 0.011, 0x4a3a2c);
      S.vieleck(
        P.map(q => [q[0] * 0.94, q[1] * 0.96]),
        0.011,
        0.016,
        0xcdbb9a
      );
      // the upper from the toe to the instep, open behind
      S.tuch(
        12,
        10,
        (u, v) => {
          const y2 = 0.13 - v * 0.15,
            b = 0.0455 * Math.sqrt(Math.max(0, 1 - (y2 / 0.137) ** 2)) + 0.001,
            a = u * Math.PI;
          return [Math.cos(a) * b, y2, 0.011 + Math.sin(a) * (0.016 + 0.043 * glatt(0, 0.75, v))];
        },
        (px, py, z) => mal(lin(f), 0.82 + 0.3 * rausch(px * 60, py * 60 + z * 40)),
        { k: 'y', dicke: 0.004 }
      );
      S.rohr(
        Array.from({ length: 11 }, (_, i) => [
          Math.cos((i / 10) * Math.PI) * 0.046,
          -0.02,
          0.012 + Math.sin((i / 10) * Math.PI) * 0.06,
        ]),
        0.0042,
        0xb0502e,
        { k: 'y', seg: 5 }
      );
    });
}
// a painter's brushes in a jar (o.krug: in a clay pot of that colour), n of them, their bristles up
export function pinselglas(S, n = 9, o = {}) {
  const r = 0.038,
    h = 0.115;
  if (o.krug) krug(S, r * 1.15, h, o.krug, { henkel: false });
  else
    S.drehe(
      [
        [0, 0],
        [r * 0.95, 0],
        [r, 0.006],
        [r, h * 0.9],
        [r * 0.94, h],
      ],
      0xffffff,
      { k: 'k', seg: 16 }
    );
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + S.z(-0.2, 0.2),
      p = [Math.cos(a + 3) * r * 0.45, Math.sin(a + 3) * r * 0.45, 0.004],
      l = S.z(0.17, 0.25),
      d = norm([Math.cos(a) * S.z(0.14, 0.27), Math.sin(a) * S.z(0.14, 0.27), 1]),
      q = t => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t],
      b = S.z(0.0035, 0.0075);
    S.rohr(
      [q(0), q(l * 0.5), q(l)],
      t => 0.0022 + 0.0022 * Math.sin(Math.min(1, t * 1.15) * 2.7),
      [0x8a3b2a, 0x2a2724, 0xb58a52, 0x35536b, 0xc4a06a][i % 5],
      { k: 'g', seg: 6 }
    );
    S.rund(q(l), q(l + 0.022), 0.0036, b * 0.85, 0xb9bdbf, { k: 'b', seg: 7 });
    S.rohr(
      [q(l + 0.022), q(l + 0.034), q(l + 0.05)],
      t => b * (1 - 0.75 * t * t),
      [0x6b4a2c, [0x2d4f8c, 0xc0883a, 0x8a3b32, 0x3f5a35][i % 4]],
      { seg: 7 }
    );
  }
}
// what one brings home from a walk and keeps on the sill: pebbles, a bit of blue glass, a fir cone, a feather; along x, about 30 cm
export function fundstuecke(S) {
  for (const [x, y, a, b, c, f] of [
    [-0.12, 0, 0.021, 0.016, 0.01, 0x9a948a],
    [-0.085, 0.012, 0.014, 0.012, 0.008, 0xc9c0b0],
    [-0.1, -0.018, 0.012, 0.0095, 0.007, 0x6d6a68],
    [-0.06, -0.006, 0.0175, 0.013, 0.0085, 0xb08d78],
  ])
    S.kugel(
      [x, y, c * 0.94],
      [a, b, c],
      (px, py, z) => mal(lin(f), 0.86 + 0.22 * rausch(px * 130 + a * 900, py * 130 + z * 200)),
      { k: 'g', n: 12, m: 8 }
    );
  S.kugel([-0.017, 0.012, 0.0062], [0.0135, 0.0095, 0.0065], 0x3f7f9a, { k: 'g', n: 8, m: 5 });
  S.an({ x: 0.045, y: 0, z: 0.0165, dreh: 24, neig: 90 }, () => {
    for (let i = 0; i < 46; i++) {
      const t = i / 45,
        a = i * 2.399,
        r = 0.0145 * Math.sin(0.35 + t * 2.55);
      S.blatt(
        [Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, -0.03 + t * 0.055],
        [Math.cos(a), Math.sin(a), 0.75],
        0.0125,
        0.0105,
        [0x7a5636, 0x8f6a44, 0x65452c][i % 3],
        { hang: -0.1 }
      );
    }
  });
  S.rohr(
    [
      [0.1, 0.015, 0.0025],
      [0.13, -0.004, 0.006],
      [0.178, -0.02, 0.005],
    ],
    t => 0.0013 * (1.2 - t),
    0xe2dac6,
    { seg: 4 }
  );
  S.tuch(
    6,
    10,
    (u, v) => {
      const t = 0.22 + v * 0.78,
        w = (u - 0.5) * 0.02 * Math.sin(Math.min(1, v * 1.4 + 0.12) * 2.4);
      return [0.1 + t * 0.078 + w * 0.35, 0.015 - t * 0.035 + w, 0.0045 + 0.003 * Math.sin(t * 3) + Math.abs(w) * 0.22];
    },
    (x, y, z, n, v) => L(0x8b8f94, 0x3f444a, 0.5 + 0.5 * Math.sin(v * 21)),
    { j: 0.02 }
  );
}
// a little bird of glazed clay, made here; it sits on z = 0 and looks along +x (k its size: 1 is 8 cm)
export function tonvogel(S, f = 0x9dbfae, k = 1) {
  S.an({ s: k }, () => {
    const c = lin(f),
      g = (x, y, z) => mische(c, lin(0x6b4a30), z < 0.009 ? 0.8 : 0.25 * rausch(x * 140, y * 140 + z * 90)),
      o = (n, m, form) => ({ k: 'g', n, m, form });
    S.kugel(
      [0, 0, 0.0225],
      [0.038, 0.025, 0.026],
      g,
      o(16, 10, d => (d[2] < -0.86 ? 0.86 / -d[2] : 1) * (1 + (d[0] < -0.5 ? 0.5 * (-d[0] - 0.5) : 0)))
    );
    S.kugel([0.026, 0, 0.0485], [0.0175, 0.0155, 0.0155], g, o(12, 8));
    S.rund([0.041, 0, 0.0485], [0.054, 0, 0.0465], 0.0045, 0.0006, 0xc0883a, { k: 'g', seg: 7 });
    for (const s of [-1, 1]) {
      S.kugel([0.033, s * 0.0125, 0.0525], 0.0019, 0x1d1815, o(6, 4));
      S.kugel([-0.006, s * 0.0235, 0.0265], [0.022, 0.005, 0.012], (x, y, z) => mal(g(x, y, z), 0.82), o(10, 6));
    }
  });
}
// a small potted plant: art 'kaktus' | 'basilikum' | 'sukkulente'; the pot of clay, r at its rim
export function topfpflanze(S, art = 'basilikum', r = 0.045) {
  const h = r * 1.75,
    erde = h * 0.88;
  S.drehe(
    [
      [0, 0.002],
      [r * 0.7, 0],
      [r * 0.74, 0.003],
      [r * 0.93, h * 0.76],
      [r * 1.03, h * 0.77],
      [r * 1.04, h],
      [r * 0.93, h],
      [r * 0.88, h * 0.86],
    ],
    (x, y, z) => L(0xb4653f, 0xc98f6c, rausch(x * 60 + 2, y * 60 + z * 40) * (z < h * 0.3 ? 1 : 0.5)),
    { seg: 18 }
  );
  S.drehe(
    [
      [r * 0.9, h * 0.87],
      [0, h * 0.89],
    ],
    (x, y) => L(0x3a2d22, 0x5a4636, rausch(x * 240, y * 240)),
    { seg: 14 }
  );
  if (art === 'kaktus') {
    const rippe = d => 1 + 0.07 * Math.cos(Math.atan2(d[1], d[0]) * 11);
    S.kugel(
      [0, 0, erde + r * 0.82],
      [r * 0.66, r * 0.66, r * 0.92],
      (x, y) => L(0x3f6a42, 0x7f9f6a, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 11)),
      { n: 22, m: 9, form: rippe }
    );
    S.kugel([r * 0.52, 0.004, erde + r * 1.3], [r * 0.3, r * 0.3, r * 0.4], 0x5a8152, { n: 16, m: 7, form: rippe });
    for (let i = 0; i < 40; i++) {
      const a = ((i % 11) / 11) * TAU,
        b = 0.15 + ((i * 7) % 10) * 0.12,
        p = [
          Math.cos(a) * r * 0.7 * Math.cos(b),
          Math.sin(a) * r * 0.7 * Math.cos(b),
          erde + r * 0.82 + Math.sin(b) * r * 0.96,
        ];
      S.rund(p, [p[0] + Math.cos(a) * 0.006, p[1] + Math.sin(a) * 0.006, p[2] + 0.004], 0.0005, 0.0001, 0xf0e8d0, {
        seg: 3,
        kappe: false,
      });
    }
    dolde(S, [0, 0, erde + r * 1.76], 0.009, 0xd8607e, 5);
  } else if (art === 'sukkulente')
    for (let i = 0; i < 34; i++) {
      const a = i * 2.399,
        t = i / 34,
        q = Math.sqrt(1 - t);
      S.blatt(
        [Math.cos(a) * r * 0.18 * q, Math.sin(a) * r * 0.18 * q, erde + t * r * 0.5],
        [Math.cos(a) * q, Math.sin(a) * q, 0.18 + t * 1.6],
        r * (0.55 + 0.6 * q),
        r * 0.42,
        [0x7fa08a, 0x93b39c, 0x6b8f78][i % 3],
        { k: 'g', hang: -0.28 }
      );
    }
  else
    for (let i = 0; i < 14; i++) {
      const a = i * 2.399,
        q = r * 0.85 * Math.sqrt((i + 0.4) / 14),
        p = [Math.cos(a) * q * 0.6, Math.sin(a) * q * 0.6, erde - 0.002],
        e = [Math.cos(a) * q * 2, Math.sin(a) * q * 2, erde + r * S.z(1.7, 2.8)],
        auf = t => [0, 1, 2].map(j => p[j] + (e[j] - p[j]) * t);
      S.rohr([p, auf(0.5), e], 0.0013, 0x5c7d3c, { seg: 4, kappe: false });
      for (let j = 0; j < 7; j++)
        S.blatt(
          auf(0.35 + j * 0.108),
          [Math.cos(a + j * 1.57), Math.sin(a + j * 1.57), 0.35],
          S.z(0.018, 0.028),
          0.014,
          [0x4f8a3a, 0x67a04a, 0x3f7531][(i + j) % 3],
          { hang: 0.35 }
        );
    }
}
// an umbrella, rolled up, hanging by its crook from the hook at the origin, the wall at y = −0.05
export function schirm(S, f = 0x2f4a5a) {
  const ph = S.z(0, 9);
  S.rohr(
    Array.from({ length: 12 }, (_, i) => {
      const a = Math.PI * (1.15 - (1.15 * i) / 11);
      return [0.033 + Math.cos(a) * 0.033, 0.006, Math.sin(a) * 0.033 + 0.002];
    }).concat([
      [0.066, 0.006, -0.06],
      [0.066, 0.006, -0.12],
    ]),
    0.0072,
    0x7a4a2a,
    { k: 'g', seg: 8 }
  );
  S.tuch(
    22,
    12,
    (u, v) => {
      const w = u * TAU,
        r =
          (0.012 + 0.021 * Math.sin(Math.min(1, v * 1.6 + 0.12) * 2.2)) *
          (1 - 0.55 * glatt(0.75, 1, v)) *
          (1 + 0.24 * Math.sin(w * 6 + v * 5 + ph));
      return [0.066 + Math.cos(w) * r, 0.006 + Math.sin(w) * r, -0.11 - v * 0.56];
    },
    (x, y, z) => mal(lin(f), 0.75 + 0.45 * rausch(x * 90, z * 30)),
    { k: 's', beide: false, j: 0 }
  );
  S.rohr(
    ring(12, 0.0305, -0.36).map(p => [p[0] + 0.066, p[1] + 0.006, p[2]]),
    0.0035,
    f,
    { k: 's', seg: 4, zu: true }
  );
  S.rund([0.066, 0.006, -0.66], [0.066, 0.006, -0.73], 0.0055, 0.0035, 0x9aa0a2, { k: 'b', seg: 7 });
}
// a curtain b wide, l long, drawn aside: it hangs from its rings on a rod along x at the origin (its middle), the wall towards −y; o.band: tied back
// at that part of its length
export function vorhang(S, b, l, f = 0xeee6d3, o = {}) {
  const ph = S.z(0, 9),
    n = Math.round(b / 0.045),
    A = lin(f),
    B = o.streifen && lin(o.streifen);
  // (v59: four steps a fold and ten down its length: the caravan's fourteen curtains were 22,000 triangles)
  S.tuch(
    n * 4,
    o.band ? 10 : 5,
    (u, v) => {
      const eng = o.band ? 1 - 0.62 * Math.exp(-(((v - o.band) / 0.16) ** 2)) - 0.18 * glatt(o.band, 1, v) : 1,
        w = u * TAU * n + ph;
      return [
        ((u - 0.5) * eng + (o.band ? (o.zu ?? 0) * 0.5 * (1 - eng) : 0)) * b,
        0.012 * (0.8 + 0.5 * v) * Math.sin(w) + 0.004 * Math.sin(w * 0.5 + v * 6),
        -0.012 - v * l + 0.004 * Math.sin(u * 13) * v,
      ];
    },
    (x, y, z, m, v) => {
      const c = B && v > 0.88 && v < 0.93 ? B : A;
      return mal(c, 0.86 + 0.22 * glatt(-0.014, 0.014, y));
    },
    { k: 's', dicke: 0.0012, j: 0 }
  );
  for (let i = 0; i < n; i++)
    S.rohr(
      ring(7, 0.0135, 0).map(p => [((i + 0.5) / n - 0.5) * b, p[0], p[1] - 0.0015]),
      0.0016,
      0xb08d4a,
      { k: 'b', seg: 3, zu: true }
    );
  if (o.band) {
    const m = 1 - 0.62;
    S.rohr(
      ring(16, 0.5 * b * m + 0.006, -0.012 - o.band * l, 0.42).map(p => [
        p[0] + (o.zu ?? 0) * 0.5 * (1 - m) * b,
        p[1],
        p[2],
      ]),
      0.006,
      o.kordel ?? 0xb9a27a,
      { k: 's', seg: 5, zu: true }
    );
  }
}
// ---------------- the caravan's kitchen and table ----------------
// an enamelled kettle on z = 0, its spout towards +x
export function teekessel(S, f = 0xc8562c) {
  const c = lin(f),
    g = (x, y, z) => (rausch(x * 60 + 4, y * 60 + z * 50) > 0.86 ? lin(0x2a2724) : z < 0.006 ? lin(0x2a2724) : c);
  S.drehe(
    [
      [0, 0.002],
      [0.082, 0],
      [0.09, 0.006],
      [0.094, 0.03],
      [0.086, 0.072],
      [0.06, 0.1],
      [0.047, 0.106],
      [0.046, 0.112],
      [0.024, 0.12],
      [0, 0.122],
    ],
    g,
    { k: 'g', seg: 24 }
  );
  S.kugel([0, 0, 0.13], [0.012, 0.012, 0.011], 0x24211f, { k: 'g', n: 10, m: 7 });
  S.rohr(
    [
      [0.07, 0, 0.05],
      [0.108, 0, 0.07],
      [0.128, 0, 0.102],
      [0.14, 0, 0.112],
    ],
    t => 0.0185 - 0.009 * t,
    g,
    { k: 'g', seg: 10 }
  );
  for (const s of [-1, 1])
    S.rund([s * 0.062, 0, 0.092], [s * 0.066, 0, 0.115], 0.006, 0.006, 0x8f9598, { k: 'b', seg: 7 });
  S.rohr(
    Array.from({ length: 11 }, (_, i) => [
      -Math.cos((i / 10) * Math.PI) * 0.068,
      0,
      0.112 + Math.sin((i / 10) * Math.PI) * 0.082,
    ]),
    t => 0.0045 + 0.0055 * Math.max(0, 1 - Math.abs(t - 0.5) * 3.4),
    (x, y, z) => lin(z > 0.168 ? 0x24211f : 0x9aa0a2),
    { k: 'g', seg: 8 }
  );
}
// an espresso pot of cast aluminium, eight-sided
export function espressokanne(S) {
  const g = { k: 'b', seg: 8 },
    f = (x, y, z) => L(0x9aa0a2, 0xc6cbcd, rausch(x * 50, y * 50 + z * 30));
  S.drehe(
    [
      [0, 0.002],
      [0.043, 0],
      [0.046, 0.006],
      [0.034, 0.066],
      [0.037, 0.072],
      [0.037, 0.08],
      [0.031, 0.086],
      [0.043, 0.148],
      [0, 0.158],
    ],
    f,
    g
  );
  S.rund([0, 0, 0.157], [0, 0, 0.176], 0.006, 0.008, 0x24211f, { k: 'g', seg: 8 });
  S.rohr(
    [
      [-0.036, 0, 0.138],
      [-0.074, 0, 0.144],
      [-0.078, 0, 0.12],
      [-0.066, 0, 0.076],
    ],
    0.0078,
    0x24211f,
    { k: 'g', seg: 7 }
  );
  S.stab([0.038, 0, 0.136], [0.055, 0, 0.15], 0.018, 0.012, f, { k: 'b' });
}
// a tap over a sink: it stands at the origin and reaches forward (+y) by l
export function wasserhahn(S, l = 0.15) {
  const g = { k: 'b', seg: 9 },
    f = 0xc3c8ca;
  S.drehe(
    [
      [0, 0],
      [0.024, 0],
      [0.022, 0.008],
      [0.012, 0.014],
      [0.0105, 0.05],
    ],
    f,
    { k: 'b', seg: 14 }
  );
  S.rohr(
    [
      [0, 0, 0.04],
      [0, 0, 0.13],
      [0, l * 0.25, 0.185],
      [0, l * 0.72, 0.18],
      [0, l, 0.14],
    ],
    0.0085,
    f,
    g
  );
  S.rund([0.012, 0, 0.034], [0.05, 0, 0.044], 0.0055, 0.0045, f, g);
  S.kugel([0.053, 0, 0.045], 0.0085, 0xb5402c, { k: 'g', n: 8, m: 6 });
}
// a tea towel over a rail along x at the origin, the cupboard's front towards −y (12 mm behind the rail)
export function geschirrtuch(S, w = 0.24, l = 0.4, f = 0xe9e4d6, f2 = 0xa8322a) {
  const A = lin(f),
    B = lin(f2),
    ph = S.z(0, 9);
  for (const s of [-1, 1])
    S.tuch(
      16,
      12,
      (u, v) => {
        const q = u - 0.5,
          a = Math.min(1, v * 6);
        return [
          q * w * (1 - 0.12 * v) + 0.006 * s * v,
          s * 0.0085 * a + 0.006 * (s > 0 ? 1 : 0.25) * v * (1 + Math.sin(q * 21 + ph)),
          0.0085 * Math.sqrt(Math.max(0, 1 - a * a)) - v * l * (s > 0 ? 1 : 0.8),
        ];
      },
      (x, y, z, n, v, u) =>
        mal(
          (v > 0.8 && v < 0.88) || (v > 0.91 && v < 0.94) || u < 0.09 || u > 0.91 ? B : A,
          0.88 + 0.2 * rausch(u * 9 + ph, v * 9)
        ),
      { k: 's', dicke: 0.0014, j: 0 }
    );
}
// a picture postcard pinned to a wall, its middle at the origin; i chooses the picture (hills, sea, flowers, a town)
export function postkarte(S, i = 0, w = 0.148, h = 0.105) {
  const B = [
    (u, v) =>
      v > 0.55 + 0.12 * Math.sin(u * 5) ? 0x9fc3da : v > 0.32 + 0.09 * Math.sin(u * 7 + 2) ? 0x6e8f5a : 0x48683c,
    (u, v) =>
      v > 0.56 ? (Math.hypot(u - 0.72, (v - 0.78) * 0.7) < 0.09 ? 0xf6e3a0 : 0xe9b98a) : v > 0.2 ? 0x3f7f9a : 0xd9c08f,
    (u, v) =>
      Math.hypot(((u * 3) % 1) - 0.5, ((v * 2.2) % 1) - 0.5) < 0.3
        ? [0xc8463c, 0xe8b93a, 0xb3487a][Math.floor(u * 3)]
        : 0x5d7f45,
    (u, v) =>
      v > 0.62 + 0.1 * (Math.floor(u * 6) % 2)
        ? 0xa9c7d8
        : v > 0.3
          ? [0xc9a27a, 0xb98f63, 0xd9c08f][Math.floor(u * 6) % 3]
          : 0x8f8a80,
  ][i % 4];
  S.tuch(1, 1, (u, v) => [(0.5 - u) * w, 0.0012, (v - 0.5) * h], 0xf2ede0, { beide: false });
  S.tuch(
    14,
    10,
    (u, v) => [(0.5 - u) * w * 0.92, 0.0016 + 0.002 * Math.abs(u - 0.5) * v, (v - 0.5) * h * 0.89],
    (x, y, z, n, v, u) => lin(B(Math.min(0.999, 1 - u), v)),
    { k: 'g', beide: false, j: 0.02 }
  );
  S.kugel([S.z(-0.01, 0.01), 0.0045, h * 0.44], 0.0042, [0xb5402c, 0x2f4f86, 0xd2a62a, 0x39604a][i % 4], {
    k: 'g',
    n: 7,
    m: 5,
  });
}
// playing cards on a table: a fan, a stack, one turned up
export function karten(S) {
  const karte = (x, y, z, a, f) =>
    S.an({ x, y, z, dreh: a }, () => {
      S.kasten(-0.029, 0.029, -0.0445, 0.0445, 0, 0.0005, 0xf4f0e6, { k: 'g', j: 0.02 });
      if (f)
        for (const [px, py] of [
          [0, 0],
          [-0.014, 0.028],
          [0.014, 0.028],
          [-0.014, -0.028],
          [0.014, -0.028],
        ])
          S.kasten(px - 0.0045, px + 0.0045, py - 0.0045, py + 0.0045, 0.0005, 0.0007, f, { j: 0 });
      else S.kasten(-0.025, 0.025, -0.04, 0.04, 0.0005, 0.0007, 0x9c4a36, { k: 'g', j: 0.02 });
    });
  for (let i = 0; i < 9; i++) karte(0.0004 * i, 0.0003 * i, i * 0.00055, 4 + (i % 3), 0);
  karte(0.085, 0.01, 0.0002, -12, 0xb5301f);
  for (let i = 0; i < 6; i++)
    karte(
      -0.13 + i * 0.013,
      -0.02 + 0.003 * Math.abs(i - 2.5),
      0.0002 + i * 0.0009,
      26 - i * 10,
      i % 2 ? 0x24211f : 0xb5301f
    );
}
// a crocheted doily, r its radius, lying on z = 0
export function deckchen(S, r = 0.17, f = 0xefe8d6) {
  const c = lin(f);
  S.drehe(
    [
      [r, 0.0004],
      [r * 0.985, 0.0016],
      [r * 0.72, 0.0014],
      [r * 0.7, 0.0018],
      [r * 0.4, 0.0014],
      [0, 0.0016],
    ],
    (x, y) => {
      const q = Math.hypot(x, y) / r,
        w = Math.atan2(y, x);
      return mal(c, 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(w * 16 + (q > 0.7 ? 0 : 1.6)) * Math.sin(q * 26)));
    },
    { k: 's', seg: 64, form: (w, z) => 1 + (z < 0.0017 ? 0.028 * Math.abs(Math.sin(w * 8)) : 0) }
  );
}
// a cupboard's front in the plane y = 0 (towards +y): x0 … x1, z0 … z1 divided into n doors by their joints, a knob each; o.klappe: flaps with the knob below
export function schrankfront(S, x0, x1, z0, z1, n = 2, o = {}) {
  const fuge = 0x3a2a1c,
    knopf = o.knopf ?? 0xe9e2cf;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    S.kasten(x - 0.0016, x + 0.0016, 0, 0.0009, z0, z1, fuge, { fest: false, j: 0 });
  }
  for (const z of [z0, z1]) S.kasten(x0, x1, 0, 0.0009, z - 0.0016, z + 0.0016, fuge, { fest: false, j: 0 });
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n,
      b = x0 + ((x1 - x0) * (i + 1)) / n,
      x = o.klappe ? (a + b) / 2 : i % 2 ? a + 0.045 : b - 0.045,
      z = o.klappe ? z0 + 0.05 : (o.hoch ?? z1 - 0.09);
    S.rund([x, 0, z], [x, 0.012, z], 0.0055, 0.0065, 0x9a7a45, { k: 'b', seg: 8 });
    S.kugel([x, 0.0165, z], [0.0145, 0.0085, 0.0145], knopf, { k: 'g', n: 12, m: 7 });
  }
}
// wooden spoons and a whisk in a jar
export function kochloeffel(S, f = 0x8f6a42) {
  krug(S, 0.05, 0.13, f, { henkel: false });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3 + 0.4,
      d = norm([Math.cos(a) * 0.24, Math.sin(a) * 0.24, 1]),
      q = t => [Math.cos(a + 3) * 0.014 + d[0] * t, Math.sin(a + 3) * 0.014 + d[1] * t, 0.012 + d[2] * t],
      l = S.z(0.21, 0.27);
    S.rohr([q(0), q(l * 0.5), q(l)], 0.0045, [0xc9a26c, 0xb5854f][i % 2], { seg: 7 });
    S.kugel(q(l + 0.02), [0.019, 0.007, 0.027], [0xc9a26c, 0xb5854f][i % 2], { n: 10, m: 7 });
  }
}
// a rubber plant: a pot of colour f on its saucer, a stem or two, n leathery leaves with their light rib, about h high; r the pot's rim
export function gummibaum(S, h = 0.6, r = 0.1, f = 0xb4653f, n = 15) {
  const ht = r * 1.65,
    erde = ht * 0.88;
  S.drehe(
    [
      [0, 0.002],
      [r * 0.98, 0],
      [r * 1.06, 0.014],
      [r * 1.02, 0.014],
      [r * 0.92, 0.006],
      [0, 0.006],
    ],
    f,
    { k: 'g', seg: 24 }
  );
  S.drehe(
    [
      [r * 0.72, 0.006],
      [r * 0.92, ht * 0.8],
      [r * 1.0, ht * 0.81],
      [r * 1.01, ht],
      [r * 0.92, ht],
      [r * 0.88, erde],
    ],
    (x, y, z) => L(f, 0xd9b9a0, rausch(x * 40 + 2, y * 40 + z * 24) * (z < ht * 0.35 ? 0.7 : 0.25)),
    { seg: 24 }
  );
  S.drehe(
    [
      [r * 0.9, erde],
      [0, erde + 0.004],
    ],
    (x, y) => L(0x3a2d22, 0x5f4a38, rausch(x * 170, y * 170)),
    { seg: 18 }
  );
  const st = [
    [
      [0.01, 0, erde],
      [0.02, 0.01, erde + h * 0.3],
      [-0.005, 0.02, erde + h * 0.62],
      [0.01, 0.01, h * 0.96],
    ],
    [
      [-0.02, -0.01, erde],
      [-0.05, -0.03, erde + h * 0.22],
      [-0.075, -0.035, erde + h * 0.44],
    ],
  ];
  st.forEach((P, i) => S.rohr(P, t => 0.0075 - 0.003 * t - i * 0.0012, [0x6b4a34, 0x5f7a45], { seg: 7 }));
  for (let i = 0; i < n; i++) {
    const zwei = i % 4 === 3,
      P = st[zwei ? 1 : 0],
      t = zwei ? 0.45 + 0.55 * ((i * 0.37) % 1) : 0.22 + 0.78 * (i / (n - 1)),
      q = t * (P.length - 1),
      k = Math.min(P.length - 2, Math.floor(q)),
      p = [0, 1, 2].map(j => P[k][j] + (P[k + 1][j] - P[k][j]) * (q - k)),
      a = i * 2.4 + S.z(-0.25, 0.25),
      auf = 0.25 + 0.75 * t + S.z(-0.12, 0.12), // the young leaves on top stand steeper
      l = h * S.z(0.26, 0.34) * (1 - 0.28 * t),
      b = l * 0.5,
      stiel = 0.035,
      d = [Math.cos(a), Math.sin(a)],
      hang = S.z(0.35, 0.75) * (1.25 - t);
    S.rohr([p, [p[0] + d[0] * stiel, p[1] + d[1] * stiel, p[2] + stiel * auf]], 0.0027, 0x7a8f4a, { seg: 5 });
    const ort = (u, v) => {
      // v along the leaf, u across it; it folds up a little along its rib and bends down towards its tip
      const w = b * Math.sin(Math.pow(v, 0.72) * Math.PI) * (1 - 0.12 * v),
        q2 = (u - 0.5) * w,
        s2 = stiel + l * v,
        z =
          p[2] +
          stiel * auf +
          l * v * auf * 0.8 -
          l * hang * v * v * 0.75 +
          Math.abs(q2) * 0.3 +
          0.004 * Math.sin(v * 15 + i) * Math.abs(u - 0.5);
      return [p[0] + d[0] * s2 * 0.92 - d[1] * q2, p[1] + d[1] * s2 * 0.92 + d[0] * q2, z];
    };
    S.tuch(
      6,
      9,
      ort,
      (x, y, z, m, v, u) =>
        Math.abs(u - 0.5) < 0.06
          ? lin(0x9fb56a)
          : L([0x2f5a34, 0x3b6b3a, 0x27502f][i % 3], 0x5a8a4a, 0.35 * t + 0.25 * Math.abs(Math.sin(v * 21))),
      { k: 'g', j: 0.08 }
    );
  }
}
// an enamelled lamp shade hanging over its bulb (the bulb's middle at the origin): the cone with its rolled dark rim, the neck over the socket. The outside
// goes into the kind 'g'; `innen` true: only what the bulb lights from below (a set of its own, its material glows with the lamp)
export function schirm2(S, innen = false) {
  const P = [
    [0.021, 0.115],
    [0.03, 0.108],
    [0.05, 0.088],
    [0.12, 0.038],
    [0.185, 0.0],
    [0.198, -0.012],
  ];
  if (innen)
    S.drehe(
      P.map(q => [q[0] - 0.0015, q[1] - 0.003]),
      0xffffff,
      { k: 'l', seg: 34 }
    );
  else {
    S.drehe(
      P.map(q => q.slice()).reverse(),
      (x, y, z) =>
        rausch(x * 60 + 5, y * 60) > 0.93 ? lin(0x3a3632) : L(0xf0ede4, 0xe0dccf, rausch(x * 9, y * 9 + z * 20)),
      { k: 'g', seg: 34 }
    );
    S.rohr(ring(34, 0.198, -0.012), 0.0032, 0x2f3a4a, { k: 'g', seg: 6, zu: true });
    S.drehe(
      [
        [0.0225, 0.1],
        [0.0225, 0.128],
        [0.012, 0.142],
        [0.006, 0.146],
      ],
      0x2f3a4a,
      { k: 'g', seg: 16 }
    );
  }
}
