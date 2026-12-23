// ===================== natur-haus2 (22.12.2026): stains and traces painted into one small picture – pure (FLECKEN) =====================
// What rain, sun, rust, oil, mud and birds leave behind, as flat pictures laid on walls and floors (garden/details_haus2_netz.js fleck): 512 × 512
// points, 16 fields of 128 (bare ground takes four of them), drawn by arithmetic – nothing loaded. ZELLE: name → [u0, v0, u1, v1], v upwards in the
// picture (up the wall, away from one on the floor). malFeld(D, name) paints one field into the points D (Uint8Array RGBA, first row at the bottom, as a
// DataTexture wants it), malFlecken() all of them.
const N = 512,
  Q = 128;
const feld = (c, r, w = 1, h = 1) => {
  const e = 0.7 / N; // a hair inside, so a neighbour never shines through
  return [(c * Q) / N + e, (r * Q) / N + e, ((c + w) * Q) / N - e, ((r + h) * Q) / N - e];
};
const halb = (c, r, i, j) => {
  const e = 0.7 / N;
  return [
    (c * Q + i * 64) / N + e,
    (r * Q + j * 64) / N + e,
    (c * Q + (i + 1) * 64) / N - e,
    (r * Q + (j + 1) * 64) / N - e,
  ];
};
export const ZELLE = {
  oel: feld(0, 3),
  reifen: feld(1, 3),
  rostnase: feld(2, 3),
  rostkante: feld(3, 3),
  algen: feld(0, 2),
  spritz: feld(1, 2),
  kleckse: halb(2, 2, 0, 0),
  tasse: halb(2, 2, 1, 0),
  skizze: halb(2, 2, 0, 1),
  farbspritzer: halb(2, 2, 1, 1),
  netz: feld(3, 2),
  erde: feld(0, 0, 2, 2),
  saegemehl: feld(2, 1),
  laub: feld(3, 1),
  grau: feld(2, 0),
  kalender: feld(3, 0),
};
// a lattice of chance numbers, read smoothly (fast: a quarter of a million points are painted at the start)
const T = new Float32Array(4096);
{
  let s = 90317;
  for (let i = 0; i < 4096; i++) T[i] = ((s = (s * 16807) % 2147483647) % 100000) / 100000;
}
const ra = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g),
    a = T[(i & 63) | ((j & 63) << 6)],
    b = T[((i + 1) & 63) | ((j & 63) << 6)],
    c = T[(i & 63) | (((j + 1) & 63) << 6)],
    d = T[((i + 1) & 63) | (((j + 1) & 63) << 6)];
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
};
const klem = x => (x < 0 ? 0 : x > 1 ? 1 : x),
  st = (a, b, x) => {
    const t = klem((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mi = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// digits of 3 × 5 points for the calendar's days
const ZIFF = {
  0: [7, 5, 5, 5, 7],
  1: [2, 6, 2, 2, 7],
  2: [7, 1, 7, 4, 7],
  3: [7, 1, 7, 1, 7],
  4: [5, 5, 7, 1, 1],
  5: [7, 4, 7, 1, 7],
  6: [7, 4, 7, 5, 7],
  7: [7, 1, 1, 2, 2],
  8: [7, 5, 7, 5, 7],
  9: [7, 5, 7, 1, 7],
};
const BLATT = Array.from({ length: 34 }, (_, k) => {
  const i = 33 - k,
    w = T[i * 3 + 2] * 6.28,
    l = 0.035 + 0.045 * T[i * 19 + 4],
    h = T[i * 23 + 1],
    nadel = i % 3 === 0;
  return {
    x: 0.1 + 0.8 * T[i * 13 + 7],
    y: 0.1 + 0.8 * T[i * 17 + 9],
    c: Math.cos(w),
    s: Math.sin(w),
    l,
    r2: (l * 1.4) ** 2,
    nadel,
    f: nadel ? [110, 82, 48] : h < 0.4 ? [126, 82, 42] : h < 0.75 ? [152, 112, 54] : [104, 100, 48],
  };
});
// each field: (u, v) 0 … 1 → [[r, g, b] 0 … 255, alpha 0 … 1]
const F = {
  // old engine oil soaked into concrete: a dark middle, a paler halo, drops round it
  oel(u, v) {
    const x = u - 0.47,
      y = v - 0.52,
      r = Math.hypot(x, y) * (1 + 0.5 * (ra(u * 6 + 3, v * 6) - 0.5));
    let a = 0.8 * (1 - st(0.09, 0.2, r)) + 0.34 * (1 - st(0.2, 0.42, r));
    for (const [px, py, pr] of [
      [0.8, 0.7, 0.035],
      [0.75, 0.24, 0.05],
      [0.2, 0.8, 0.03],
      [0.16, 0.28, 0.045],
      [0.88, 0.46, 0.022],
    ])
      a = Math.max(a, 0.6 * (1 - st(pr * 0.6, pr, Math.hypot(u - px, v - py))));
    return [mi([30, 25, 20], [62, 54, 44], ra(u * 20, v * 20)), a * (0.8 + 0.2 * ra(u * 40, v * 40))];
  },
  // a tyre's print in mud: slanted blocks left and right, broken here and there; repeats along v
  reifen(u, v) {
    const x = Math.abs(u - 0.5),
      s = (v * 9 + (u < 0.5 ? u : 1 - u) * 5) % 1,
      b = x < 0.4 ? st(0.16, 0.24, s) * (1 - st(0.66, 0.74, s)) : 0,
      m = Math.min(1, 0.35 * (1 - st(0.36, 0.44, x)) + b * 0.75) * (x < 0.03 ? 0.3 : 1);
    return [
      mi([64, 52, 38], [92, 78, 58], ra(u * 30, v * 30)),
      m * 0.8 * st(0.28, 0.62, ra(u * 5 + 7, v * 5) * 0.6 + ra(u * 17, v * 17 + 4) * 0.4),
    ];
  },
  // rust running down from a screw at the top
  rostnase(u, v) {
    const k = 1 - v,
      m = 0.5 + 0.05 * (ra(3.3, v * 7) - 0.5),
      w = 0.045 + 0.1 * k,
      x = Math.abs(u - m) / w,
      str = 0.55 + 0.45 * ra(u * 46, v * 2.2 + 9);
    let a = (1 - st(0.35, 1, x)) * str * (0.95 - 0.95 * st(0.12, 0.95, k));
    const kopf = Math.hypot((u - 0.5) * 1, v - 0.94);
    a = Math.max(a * (k < 0.05 ? 0.4 : 1), 1 - st(0.022, 0.05, kopf));
    return [mi([112, 56, 26], [168, 104, 58], st(0, 0.7, k) * 0.7 + 0.3 * ra(u * 30, v * 9)), a];
  },
  // rust creeping up from a sheet's lower edge, holes of sound paint in it
  rostkante(u, v) {
    const h = 0.2 + 0.34 * ra(u * 5 + 2, 1.7) * ra(u * 13, 4.1) + 0.12 * ra(u * 29, 8.3),
      n = ra(u * 22, v * 22 + 3) * 0.6 + ra(u * 55, v * 55) * 0.4,
      a = (1 - st(h * 0.55, h, v + (n - 0.5) * 0.12)) * (0.72 + 0.28 * n);
    return [mi([92, 48, 26], [156, 92, 50], n * 0.6 + st(0, 0.4, v) * 0.4), a * 0.92];
  },
  // green film of algae: thick at the foot, in streaks and islands further up
  algen(u, v) {
    const n = ra(u * 9, v * 5 + 2) * 0.55 + ra(u * 26, v * 14) * 0.3 + ra(u * 60, v * 40) * 0.15,
      a = klem((1 - v * 1.12) * 1.5 * n + (1 - st(0, 0.2, v)) * 0.35 - 0.12) * st(0, 0.1, u) * (1 - st(0.9, 1, u));
    return [mi([58, 72, 36], [96, 106, 58], ra(u * 14, v * 14)), a * 0.78];
  },
  // soil thrown up by the rain: a brown foot, specks above it
  spritz(u, v) {
    const n = ra(u * 70, v * 70),
      m = ra(u * 8, v * 6 + 5),
      a =
        Math.max((1 - st(0.05, 0.42 + 0.3 * m, v)) * 0.62, n > 0.62 + v * 0.36 ? 0.6 * (1 - v) : 0) *
        st(0, 0.08, u) *
        (1 - st(0.92, 1, u));
    return [mi([92, 78, 56], [122, 106, 80], ra(u * 20, v * 20 + 7)), a];
  },
  // what swallows drop: white splashes with a dark middle
  kleckse(u, v) {
    let a = 0,
      d = 0;
    for (const [px, py, pr] of [
      [0.42, 0.5, 0.13],
      [0.68, 0.66, 0.08],
      [0.28, 0.27, 0.07],
      [0.7, 0.26, 0.1],
      [0.2, 0.72, 0.05],
      [0.5, 0.82, 0.04],
      [0.86, 0.47, 0.045],
    ]) {
      const w = Math.atan2(v - py, u - px),
        q = Math.hypot(u - px, v - py) / (pr * (0.75 + 0.6 * ra(w * 3 + px * 20, py * 30)));
      a = Math.max(a, 1 - st(0.75, 1, q));
      d = Math.max(d, 1 - st(0.16, 0.36, q));
    }
    return [mi([232, 230, 222], [92, 84, 66], d * 0.8), a * 0.93];
  },
  // the ring of a cup
  tasse(u, v) {
    const r = Math.hypot(u - 0.5, v - 0.5),
      w = Math.atan2(v - 0.5, u - 0.5),
      a =
        (1 - st(0.018, 0.045, Math.abs(r - 0.36))) * (0.35 + 0.65 * ra(w * 2 + 9, 2)) +
        (1 - st(0.02, 0.05, Math.hypot(u - 0.86, v - 0.2))) * 0.7;
    return [[84, 50, 28], a * 0.62];
  },
  // a sheet of paper with a pencil drawing of a box, a little yellowed
  skizze(u, v) {
    let k = 0;
    const l = (x0, y0, x1, y1) => {
      const dx = x1 - x0,
        dy = y1 - y0,
        t = klem(((u - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy));
      k = Math.max(k, 1 - st(0.006, 0.018, Math.hypot(u - x0 - t * dx, v - y0 - t * dy)));
    };
    for (const [a, b, c, d] of [
      [0.2, 0.2, 0.2, 0.62],
      [0.2, 0.62, 0.52, 0.55],
      [0.52, 0.55, 0.52, 0.14],
      [0.52, 0.14, 0.2, 0.2],
      [0.2, 0.62, 0.42, 0.78],
      [0.42, 0.78, 0.76, 0.7],
      [0.76, 0.7, 0.52, 0.55],
      [0.76, 0.7, 0.76, 0.3],
      [0.76, 0.3, 0.52, 0.14],
      [0.14, 0.2, 0.14, 0.62],
      [0.58, 0.9, 0.9, 0.9],
      [0.58, 0.85, 0.82, 0.85],
    ])
      l(a, b, c, d);
    const lo =
      1 - st(0.045, 0.06, Math.hypot(u - 0.36, v - 0.42)) - (1 - st(0.03, 0.045, Math.hypot(u - 0.36, v - 0.42)));
    k = Math.max(k, lo);
    return [mi(mi([238, 232, 214], [222, 210, 180], ra(u * 4, v * 4)), [70, 68, 66], k * 0.85), 1];
  },
  // drops of the hut's yellow paint
  farbspritzer(u, v) {
    let a = 0;
    for (let i = 0; i < 16; i++) {
      const px = 0.1 + 0.8 * T[i * 7 + 3],
        py = 0.1 + 0.8 * T[i * 11 + 5],
        pr = 0.012 + 0.045 * T[i * 5 + 1] * T[i * 5 + 1];
      a = Math.max(a, 1 - st(pr * 0.8, pr, Math.hypot(u - px, v - py)));
    }
    return [[226, 184, 44], a];
  },
  // a cobweb in a corner (the corner at the lower left): threads from it, drooping arcs between them, dust on some
  netz(u, v) {
    const r = Math.hypot(u, v),
      w = Math.atan2(v, u) / 1.5708;
    let a = 0;
    const s = [0.03, 0.2, 0.37, 0.52, 0.68, 0.84, 0.97];
    for (const q of s) a = Math.max(a, 1 - st(0.004, 0.013, Math.abs(w - q) * r * 1.57));
    let i = 0;
    while (i < 5 && w > s[i + 1]) i++;
    const t = klem((w - s[i]) / (s[i + 1] - s[i])),
      q = r * (1 + 0.13 * Math.sin(t * 3.14)),
      b = (q * 11.5 + 0.25 * T[i + 40]) % 1;
    a = Math.max(a, (1 - st(0.05, 0.14, Math.min(b, 1 - b))) * 0.85);
    return [[226, 228, 226], a * 0.5 * (1 - st(0.72 + 0.2 * ra(w * 6, 3), 0.96, r)) * (0.45 + 0.55 * ra(u * 9, v * 9))];
  },
  // ground on which no rain falls and nothing grows: dry soil, small stones, its edge frayed into the lawn
  erde(u, v) {
    const x = (u - 0.5) * 2,
      y = (v - 0.5) * 2,
      r = Math.pow(Math.pow(Math.abs(x), 3) + Math.pow(Math.abs(y), 3), 1 / 3),
      n = ra(u * 15, v * 15) * 0.5 + ra(u * 41, v * 41 + 6) * 0.3 + ra(u * 63, v * 63) * 0.2,
      a = 1 - st(0.5, 0.98, r + (n - 0.5) * 0.62),
      k = ra(u * 61 + 13, v * 61 + 5),
      stein = k > 0.83 ? 1 : 0;
    return [
      mi(
        mi([98, 84, 62], [138, 122, 94], n),
        stein ? [158, 152, 140] : [86, 72, 52],
        stein ? 0.7 : 0.25 * ra(u * 5, v * 5)
      ),
      a * (0.72 + 0.28 * n),
    ];
  },
  // sawdust: pale and speckled, thin at the edge
  saegemehl(u, v) {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2 * (1 + 0.35 * (ra(u * 5 + 1, v * 5) - 0.5)),
      n = ra(u * 63, v * 63),
      a = (1 - st(0.25, 0.95, r)) * (0.5 + 0.5 * n);
    return [mi([198, 164, 112], [232, 206, 158], n), r > 0.6 ? (n > 0.5 ? a : a * 0.3) : a];
  },
  // dry leaves and needles blown together
  laub(u, v) {
    for (const B of BLATT) {
      const dx = u - B.x,
        dy = v - B.y;
      if (dx * dx + dy * dy > B.r2) continue;
      const x = dx * B.c + dy * B.s,
        y = -dx * B.s + dy * B.c,
        q = B.nadel
          ? Math.hypot(x / (B.l * 1.3), y / 0.006)
          : Math.hypot(x / B.l, y / (B.l * 0.45 * (1 - 0.4 * Math.abs(x / B.l))));
      if (q < 1) return [B.nadel ? B.f : mi(B.f, [70, 48, 28], Math.abs(y) < 0.004 ? 0.6 : 0.25 * q), 1];
    }
    return [[120, 84, 44], 0];
  },
  // dark run-off from above: soot, dust and rain
  grau(u, v) {
    const n = ra(u * 40, v * 1.6 + 3) * 0.6 + ra(u * 15, v * 0.9) * 0.4,
      a = st(0.42, 0.85, n) * st(0.02, 1, v) * st(0, 0.12, u) * (1 - st(0.88, 1, u));
    return [mi([58, 54, 46], [84, 80, 66], ra(u * 20, v * 9)), a * 0.62];
  },
  // the leaf of a wall calendar: a picture of hills above, the days of a month below, corners curled and yellow
  kalender(u, v) {
    let c = mi([236, 230, 212], [206, 188, 150], st(0.3, 0.75, Math.hypot(u - 0.5, v - 0.5)) * 0.8);
    if (v > 0.5 && v < 0.95 && u > 0.06 && u < 0.94) {
      const y = (v - 0.5) / 0.45,
        x = (u - 0.06) / 0.88;
      c = mi([232, 214, 176], [138, 176, 204], st(0.45, 1, y));
      const h1 = 0.5 + 0.13 * Math.sin(x * 5 + 1) + 0.05 * Math.sin(x * 13),
        h2 = 0.34 + 0.09 * Math.sin(x * 4 + 4) + 0.03 * Math.sin(x * 17 + 1),
        h3 = 0.17 + 0.05 * Math.sin(x * 6 + 2);
      if (y < h1) c = [122, 142, 118];
      if (y < h2) c = mi([72, 98, 58], [94, 118, 66], ra(x * 40, y * 40));
      if (y < h3) c = mi([150, 158, 82], [176, 170, 96], ra(x * 30, y * 30));
    }
    if (v < 0.44 && v > 0.05 && u > 0.06 && u < 0.94) {
      const sp = Math.floor((u - 0.06) / 0.1257),
        ze = 4 - Math.floor((v - 0.05) / 0.078),
        px = ((u - 0.06) % 0.1257) * Q,
        py = ((v - 0.05) % 0.078) * Q,
        tag = ze * 7 + sp - 1;
      if (tag >= 1 && tag <= 31) {
        const zi = tag > 9 ? [Math.floor(tag / 10), tag % 10] : [tag],
          x0 = zi.length > 1 ? 4 : 6;
        zi.forEach((z, i) => {
          const a = Math.floor(px - x0 - i * 4),
            b = 4 - Math.floor(py - 2);
          if (a >= 0 && a < 3 && b >= 0 && b < 5 && (ZIFF[z][b] >> (2 - a)) & 1)
            c = sp === 6 ? [186, 48, 38] : [58, 54, 50];
        });
        // the day someone has marked with a pencil
        if (tag === 18 && Math.abs(Math.hypot((px - 8) / 7, (py - 4.5) / 5) - 1) < 0.2) c = [172, 60, 48];
      }
    }
    return [mi(c, [120, 104, 78], ra(u * 9, v * 9) > 0.78 ? 0.14 : 0), 1];
  },
};
// one field takes a few milliseconds: garden/details_haus2.js paints them one by one after the load
export const FELDER = Object.keys(ZELLE);
export function malFeld(D, k) {
  const z = ZELLE[k],
    x0 = Math.floor(z[0] * N),
    y0 = Math.floor(z[1] * N),
    w = Math.round((z[2] - z[0]) * N + 1.4),
    h = Math.round((z[3] - z[1]) * N + 1.4),
    f = F[k];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [c, a] = f((x + 0.5) / w, (y + 0.5) / h),
        i = ((y0 + y) * N + x0 + x) * 4;
      D[i] = c[0];
      D[i + 1] = c[1];
      D[i + 2] = c[2];
      D[i + 3] = Math.round(klem(a) * 255);
    }
}
export function malFlecken(D = new Uint8Array(N * N * 4)) {
  for (const k of FELDER) malFeld(D, k);
  return D;
}
export const FLECKEN_N = N;
