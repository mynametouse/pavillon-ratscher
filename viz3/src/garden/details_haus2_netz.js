// ===================== natur-haus2 (22.12.2026): a small kit for things made by hand – pure, imports nothing (NETZ) =====================
// Falko, 22.12.2026: „wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude herum“ – nothing straight, evenly spaced and
// uniformly coloured where nature or a hand would make it uneven. One set (satz) gathers the triangles of many small things with their colours in the
// vertices, so all of a building's things are a handful of draw calls (garden/details_haus2.js makes the meshes). Everything is given in the building's
// own frame: metres, x and y on the ground, z up; the numbers come out in three's axes (x, z, −y).
//   const S = satz(seed)
//   S.an({ x, y, z, dreh, kipp, neig, s }, fn)   fn builds in a frame of its own: dreh about z (degrees, counter-clockwise), kipp about its x, neig about its y
//   S.kasten(x0, x1, y0, y1, z0, z1, f, o)       a box (o.w: its corners uneven by w metres)      S.stab(p, q, w, h, f, o)   a member from p to q
//   S.rund(p, q, r0, r1, f, o)                   a round bar or cone                               S.rohr(P, r, f, o)         a tube along points
//   S.dreh(P, f, o)                              a turned body about z, P = [[r, z] …] from below  S.kugel(c, r, f, o)        an egg, o.form(d) its bumps
//   S.tuch(nu, nv, fn, f, o)                     a cloth fn(u, v) → [x, y, z], seen from both sides S.blatt(p, d, L, B, f, o) a leaf from p along d
//   S.vieleck(P, z0, z1, f, o)                   a prism over a convex outline                     S.fleck(p, u, v, zelle, o) a stain: a flat picture
// f a colour (0xrrggbb) or fn(x, y, z, n) → [r, g, b] (linear) or [f0, f1] (from the start to the end, from below to above); o.k the kind of material:
// 'm' dull (default), 'g' glazed or plastic, 'b' sheet metal, 's' linen and cotton, 'y' wool (both with the photo of their weave: coordinates in metres),
// 'w' a flame and 'l' a bulb (their colour comes from the material; a flame is there only in the evening), 'k' clear glass; o.j how much the brightness of a piece varies (default 0.05).
//   S.netze(leeren)  → { m, g, b, s, y, w, l, k, f }: { p, n, c | u, i, t } typed arrays, i the triangles' corners, t their number   S.r() a random number of the set, S.z(a, b) one between
export const TAU = Math.PI * 2;
export function zufall(seed = 1) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const LIN = new Map();
export function lin(h) {
  let c = LIN.get(h);
  if (!c) {
    c = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(v => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    LIN.set(h, c);
  }
  return c;
}
export const mische = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm = a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
export const V3 = { sub, add, kreuz, punkt, norm };
// smooth value noise of one or two numbers, 0 … 1
const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export function rausch(x, y = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  );
}
const FEST = ['m', 'g', 'b', 's', 'y', 'w', 'l', 'k'],
  ARTEN = FEST.concat('f');
export function satz(seed = 1) {
  const r = zufall(seed),
    z = (a, b) => a + (b - a) * r(),
    N = {
      m: { p: [], n: [], i: [], c: [] },
      g: { p: [], n: [], i: [], c: [] },
      b: { p: [], n: [], i: [], c: [] },
      s: { p: [], n: [], i: [], c: [], u: [] },
      y: { p: [], n: [], i: [], c: [], u: [] },
      w: { p: [], n: [], i: [], c: [] },
      l: { p: [], n: [], i: [], c: [] },
      k: { p: [], n: [], i: [], c: [] },
      f: { p: [], n: [], i: [], u: [] },
    };
  // the frame: three rows of four (a turn, a scale the same in all directions, a shift)
  let M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    MS = 1;
  const pt = p => [
      M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[3],
      M[4] * p[0] + M[5] * p[1] + M[6] * p[2] + M[7],
      M[8] * p[0] + M[9] * p[1] + M[10] * p[2] + M[11],
    ],
    ri = n => [
      (M[0] * n[0] + M[1] * n[1] + M[2] * n[2]) / MS,
      (M[4] * n[0] + M[5] * n[1] + M[6] * n[2]) / MS,
      (M[8] * n[0] + M[9] * n[1] + M[10] * n[2]) / MS,
    ];
  const mal = (A, B) => {
    const o = [];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        o.push(A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j] + (j === 3 ? A[i * 4 + 3] : 0));
    return o;
  };
  function an(o, fn) {
    const a = ((o.dreh || 0) * Math.PI) / 180,
      b = ((o.kipp || 0) * Math.PI) / 180,
      c = ((o.neig || 0) * Math.PI) / 180,
      s = o.s || 1,
      [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)],
      M0 = M,
      S0 = MS;
    // about z · about y · about x
    const Z = [ca, -sa, 0, o.x || 0, sa, ca, 0, o.y || 0, 0, 0, 1, o.z || 0],
      Y = [cc, 0, sc, 0, 0, 1, 0, 0, -sc, 0, cc, 0],
      X = [s, 0, 0, 0, 0, s * cb, -s * sb, 0, 0, s * sb, s * cb, 0];
    M = mal(M0, mal(Z, mal(Y, X)));
    MS = S0 * s;
    try {
      fn();
    } finally {
      M = M0;
      MS = S0;
    }
  }
  // the colour of a piece: a function of the place in the thing's own frame, brighter or darker as a whole by chance
  function farbe(f, j = 0.05) {
    const k = 1 + (r() * 2 - 1) * j;
    if (typeof f === 'function')
      return (p, n, t, u) => {
        const c = f(p[0], p[1], p[2], n, t, u);
        return [c[0] * k, c[1] * k, c[2] * k];
      };
    if (Array.isArray(f) && f.length === 2) {
      const a = lin(f[0]),
        b = lin(f[1]);
      return (p, n, t) => {
        const c = mische(a, b, t || 0);
        return [c[0] * k, c[1] * k, c[2] * k];
      };
    }
    const a = lin(f),
      c = [a[0] * k, a[1] * k, a[2] * k];
    return () => c;
  }
  // a corner – its place, where it looks, its colour, its place in the weave – and its number in the net: triangles that share it name the number
  const ecke = (K, p, n, c, u) => {
    // (pt and ri, written out: some hundred thousand corners, and each of the two made a list for its three numbers)
    const x = p[0],
      y = p[1],
      z = p[2],
      a = n[0],
      b = n[1],
      d = n[2];
    K.p.push(
      M[0] * x + M[1] * y + M[2] * z + M[3],
      M[8] * x + M[9] * y + M[10] * z + M[11],
      -(M[4] * x + M[5] * y + M[6] * z + M[7])
    );
    K.n.push(
      (M[0] * a + M[1] * b + M[2] * d) / MS,
      (M[8] * a + M[9] * b + M[10] * d) / MS,
      -((M[4] * a + M[5] * b + M[6] * d) / MS)
    );
    K.c.push(c[0], c[1], c[2]);
    if (K.u) K.u.push(u ? u[0] : p[0] + p[2] * 0.5, u ? u[1] : p[1] + p[2]);
    return K.p.length / 3 - 1;
  };
  // a flat piece through the points P (convex, in turn), facing n
  function flach(K, P, n, F, T) {
    const g = kreuz(sub(P[1], P[0]), sub(P[2], P[0])),
      um = punkt(g, n) < 0,
      a = K.p.length / 3;
    P.forEach((q, i) => ecke(K, q, n, F(q, n, T ? T[i] : 0)));
    for (let i = 1; i + 1 < P.length; i++) um ? K.i.push(a, a + i + 1, a + i) : K.i.push(a, a + i, a + i + 1);
  }
  function hexa(K, C, F, T) {
    // corners: 0–3 the lower face (x0y0, x1y0, x1y1, x0y1), 4–7 the upper one
    const m = C.reduce((a, c) => add(a, c, 1 / 8), [0, 0, 0]);
    for (const I of [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ]) {
      const P = I.map(i => C[i]);
      let n = norm(kreuz(sub(P[1], P[0]), sub(P[3], P[0])));
      if (!(Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) > 0.5)) n = norm(kreuz(sub(P[2], P[1]), sub(P[3], P[1])));
      if (punkt(n, sub(P[0], m)) < 0) n = [-n[0], -n[1], -n[2]];
      flach(K, P, n, F, T && I.map(i => T[i]));
    }
  }
  function kasten(x0, x1, y0, y1, z0, z1, f, o = {}) {
    const w = o.w || 0,
      j = () => (w ? z(-w, w) : 0),
      C = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ].map(c => [c[0] + j(), c[1] + j(), c[2] + (c[2] === z0 && o.fest !== false ? 0 : j())]);
    hexa(N[o.k || 'm'], C, farbe(f, o.j), [0, 0, 0, 0, 1, 1, 1, 1]);
  }
  // across a member: s sideways, u upwards (o.oben: which way is up for it)
  function quer(d, oben) {
    let s = kreuz(d, oben || [0, 0, 1]);
    if (Math.hypot(s[0], s[1], s[2]) < 1e-4) s = kreuz(d, [0, 1, 0]);
    s = norm(s);
    return [s, kreuz(s, d)];
  }
  function stab(p, q, w, h, f, o = {}) {
    const d = norm(sub(q, p)),
      [s, u] = quer(d, o.oben),
      j = o.w || 0,
      e = (m, a, b) => {
        const c = add(add(m, s, (a * w) / 2), u, (b * h) / 2);
        return j ? [c[0] + z(-j, j), c[1] + z(-j, j), c[2] + z(-j, j)] : c;
      };
    hexa(
      N[o.k || 'm'],
      [e(p, -1, -1), e(p, 1, -1), e(p, 1, 1), e(p, -1, 1), e(q, -1, -1), e(q, 1, -1), e(q, 1, 1), e(q, -1, 1)],
      farbe(f, o.j),
      [0, 0, 0, 0, 1, 1, 1, 1]
    );
  }
  function rund(p, q, r0, r1, f, o = {}) {
    const K = N[o.k || 'm'],
      seg = o.seg || 10,
      d = norm(sub(q, p)),
      L = Math.hypot(...sub(q, p)),
      [s, u] = quer(d, o.oben),
      F = farbe(f, o.j),
      FK = o.kf === undefined ? F : farbe(o.kf, o.j),
      st = (r0 - r1) / (L || 1),
      ring = (m, rad) =>
        Array.from({ length: seg }, (_, i) => {
          const a = (i / seg) * TAU + (o.a0 || 0),
            k = o.form ? o.form(a) : 1;
          return add(add(m, s, Math.cos(a) * rad * k), u, Math.sin(a) * rad * k);
        }),
      A = ring(p, r0),
      B = ring(q, r1),
      nr = i => {
        const a = (i / seg) * TAU + (o.a0 || 0);
        return norm(add(add([d[0] * st, d[1] * st, d[2] * st], s, Math.cos(a)), u, Math.sin(a)));
      };
    const a = K.p.length / 3;
    A.forEach((p0, i) => ecke(K, p0, nr(i), F(p0, nr(i), 0)));
    B.forEach((p1, i) => ecke(K, p1, nr(i), F(p1, nr(i), 1)));
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg,
        b = a + seg;
      // (s to u turns against d: the corners in this order look outwards)
      if (r0 > 1e-5) K.i.push(a + i, b + j, a + j);
      if (r1 > 1e-5) K.i.push(a + i, b + i, b + j);
    }
    if (o.kappe !== false) {
      if (r0 > 1e-4 && o.kappe !== 1) flach(K, A, [-d[0], -d[1], -d[2]], FK);
      if (r1 > 1e-4 && o.kappe !== 0)
        flach(
          K,
          B,
          d,
          FK,
          A.map(() => 1)
        );
    }
  }
  function rohr(P, rad, f, o = {}) {
    const K = N[o.k || 'm'],
      seg = o.seg || 6,
      n = P.length,
      zu = !!o.zu,
      F = farbe(f, o.j),
      R = typeof rad === 'function' ? rad : () => rad,
      tan = i => norm(sub(P[zu ? (i + 1) % n : Math.min(n - 1, i + 1)], P[zu ? (i - 1 + n) % n : Math.max(0, i - 1)])),
      ringe = [];
    let [s] = quer(tan(0), o.oben),
      weg = 0; // along the tube, for the weave of cloth
    for (let i = 0; i < n; i++) {
      const d = tan(i);
      if (i) weg += Math.hypot(...sub(P[i], P[i - 1]));
      s = norm(sub(s, [d[0] * punkt(s, d), d[1] * punkt(s, d), d[2] * punkt(s, d)]));
      const u = kreuz(s, d),
        t = n > 1 ? i / (n - 1) : 0,
        q = R(t);
      ringe.push(
        Array.from({ length: seg }, (_, k) => {
          const a = (k / seg) * TAU,
            m = add(add([0, 0, 0], s, Math.cos(a)), u, Math.sin(a));
          return { p: add(P[i], m, q), m, t, u: [a * q, weg] };
        })
      );
    }
    const a0 = K.p.length / 3;
    for (const G of ringe) for (const q of G) ecke(K, q.p, q.m, F(q.p, q.m, q.t), q.u);
    for (let i = 0; i < (zu ? n : n - 1); i++) {
      const A = a0 + i * seg,
        B = a0 + ((i + 1) % n) * seg;
      // (a tube's rings turn the other way round: outside stays outside)
      for (let k = 0; k < seg; k++) {
        const l = (k + 1) % seg;
        K.i.push(A + k, B + k, B + l, A + k, B + l, A + l);
      }
    }
    if (!zu && o.kappe !== false) {
      const E = (R1, d, t) =>
        flach(
          K,
          R1.map(q => q.p),
          d,
          F,
          R1.map(() => t)
        );
      E(
        ringe[0],
        tan(0).map(v => -v),
        0
      );
      E(ringe[n - 1], tan(n - 1), 1);
    }
  }
  function drehe(P, f, o = {}) {
    const K = N[o.k || 'm'],
      seg = o.seg || 14,
      F = farbe(f, o.j),
      n = P.length,
      // each stretch's normal in the (r, z) plane, smoothed with its neighbour where they do not meet at an edge
      E = [];
    for (let i = 0; i + 1 < n; i++) {
      const dr = P[i + 1][0] - P[i][0],
        dz = P[i + 1][1] - P[i][1],
        l = Math.hypot(dr, dz) || 1;
      E.push([dz / l, -dr / l]);
    }
    const an2 = (i, j) => {
      if (j < 0 || j >= E.length) return E[i];
      const c = E[i][0] * E[j][0] + E[i][1] * E[j][1];
      if (c < 0.78) return E[i];
      const m = [E[i][0] + E[j][0], E[i][1] + E[j][1]],
        l = Math.hypot(m[0], m[1]) || 1;
      return [m[0] / l, m[1] / l];
    };
    const z0 = Math.min(...P.map(q => q[1])),
      z1 = Math.max(...P.map(q => q[1])),
      bogen = o.bogen || TAU;
    for (let i = 0; i + 1 < n; i++) {
      const a0 = an2(i, i - 1),
        a1 = an2(i, i + 1);
      const e = (w, q, m) => {
          const kf = o.form ? o.form(w, q[1]) : 1,
            p = [Math.cos(w) * q[0] * kf, Math.sin(w) * q[0] * kf, q[1]],
            no = [Math.cos(w) * m[0], Math.sin(w) * m[0], m[1]];
          ecke(K, p, no, F(p, no, (q[1] - z0) / (z1 - z0 || 1)));
        },
        a = K.p.length / 3,
        b = a + seg + 1;
      for (let k = 0; k <= seg; k++) e((k / seg) * bogen + (o.a0 || 0), P[i], a0);
      for (let k = 0; k <= seg; k++) e((k / seg) * bogen + (o.a0 || 0), P[i + 1], a1);
      for (let k = 0; k < seg; k++) {
        if (P[i][0] > 1e-5) K.i.push(a + k, a + k + 1, b + k + 1);
        if (P[i + 1][0] > 1e-5) K.i.push(a + k, b + k + 1, b + k);
      }
    }
  }
  function kugel(c, rad, f, o = {}) {
    const K = N[o.k || 'm'],
      R3 = Array.isArray(rad) ? rad : [rad, rad, rad],
      n = o.n || 9,
      m = o.m || 6,
      F = farbe(f, o.j),
      form = o.form || (() => 1),
      e = (i, k) => {
        const a = (i / n) * TAU,
          b = (k / m) * Math.PI - Math.PI / 2,
          d = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)],
          q = form(d),
          p = [c[0] + d[0] * R3[0] * q, c[1] + d[1] * R3[1] * q, c[2] + d[2] * R3[2] * q],
          no = norm([d[0] / R3[0], d[1] / R3[1], d[2] / R3[2]]);
        ecke(K, p, no, F(p, no, k / m));
      },
      a = K.p.length / 3;
    for (let k = 0; k <= m; k++) for (let i = 0; i < n; i++) e(i, k);
    for (let k = 0; k < m; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          u = a + k * n,
          v = u + n;
        if (k > 0) K.i.push(u + i, u + j, v + j);
        if (k < m - 1) K.i.push(u + i, v + j, v + i);
      }
  }
  function tuch(nu, nv, fn, f, o = {}) {
    const K = N[o.k || 'm'],
      F = farbe(f, o.j),
      G = [];
    for (let i = 0; i <= nu; i++) {
      G.push([]);
      for (let k = 0; k <= nv; k++) G[i].push(fn(i / nu, k / nv));
    }
    // the weave runs with the cloth: its own lengths along u and v
    const lu = [0],
      lv = [0];
    if (K.u) {
      const m = nu >> 1,
        q = nv >> 1,
        x0 = r() * 3;
      for (let i = 0; i < nu; i++) lu.push(lu[i] + Math.hypot(...sub(G[i + 1][q], G[i][q])));
      for (let k = 0; k < nv; k++) lv.push(lv[k] + Math.hypot(...sub(G[m][k + 1], G[m][k])));
      lu.forEach((_, i) => (lu[i] += x0));
    }
    const nn = (i, k) => {
        const a = sub(G[Math.min(nu, i + 1)][k], G[Math.max(0, i - 1)][k]),
          b = sub(G[i][Math.min(nv, k + 1)], G[i][Math.max(0, k - 1)]);
        return norm(kreuz(a, b));
      },
      seiten = o.beide === false ? [1] : [1, -1],
      d = o.dicke || 0;
    for (const s of seiten) {
      const a = K.p.length / 3;
      for (let i = 0; i <= nu; i++)
        for (let k = 0; k <= nv; k++) {
          const m = nn(i, k),
            n2 = s > 0 ? m : [-m[0], -m[1], -m[2]],
            p = d && s < 0 ? add(G[i][k], n2, d) : G[i][k];
          ecke(K, p, n2, F(p, n2, k / nv, i / nu), K.u ? [lu[i], lv[k]] : null);
        }
      for (let i = 0; i < nu; i++)
        for (let k = 0; k < nv; k++) {
          const q = a + i * (nv + 1) + k,
            r1 = q + nv + 1;
          if (s > 0) K.i.push(q, r1, r1 + 1, q, r1 + 1, q + 1);
          else K.i.push(q, r1 + 1, r1, q, q + 1, r1 + 1);
        }
    }
  }
  // a leaf from p along d, folded a little along its rib, seen from both sides (o.hang: how far its tip bends down)
  function blatt(p, d, L, B, f, o = {}) {
    const K = N[o.k || 'm'],
      F = farbe(f, o.j ?? 0.14),
      D = norm(d),
      [s, u] = quer(D),
      hang = o.hang ?? 0.25,
      q = (t, b, h) => {
        const m = add(add(add(p, D, L * t), s, b), u, h);
        m[2] -= L * hang * t * t;
        return m;
      },
      P = [q(0, 0, 0), q(0.38, B / 2, B * 0.16), q(0.42, 0, 0), q(0.38, -B / 2, B * 0.16), q(1, 0, 0)];
    for (const I of [
      [0, 1, 2],
      [0, 2, 3],
      [1, 4, 2],
      [2, 4, 3],
    ]) {
      const n = norm(kreuz(sub(P[I[1]], P[I[0]]), sub(P[I[2]], P[I[0]])));
      for (const e of I) K.i.push(ecke(K, P[e], n, F(P[e], n, 0)));
      const m = [-n[0], -n[1], -n[2]];
      for (const e of [I[0], I[2], I[1]]) K.i.push(ecke(K, P[e], m, F(P[e], m, 0)));
    }
  }
  function vieleck(P, z0, z1, f, o = {}) {
    const K = N[o.k || 'm'],
      F = farbe(f, o.j),
      FD = o.deckel === undefined ? F : farbe(o.deckel, o.j),
      m = P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]);
    flach(
      K,
      P.map(q => [q[0], q[1], z1]),
      [0, 0, 1],
      FD,
      P.map(() => 1)
    );
    flach(
      K,
      P.map(q => [q[0], q[1], z0]),
      [0, 0, -1],
      FD
    );
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length];
      let n = norm([b[1] - a[1], a[0] - b[0], 0]);
      if (n[0] * (a[0] - m[0]) + n[1] * (a[1] - m[1]) < 0) n = [-n[0], -n[1], 0];
      flach(
        K,
        [
          [a[0], a[1], z0],
          [b[0], b[1], z0],
          [b[0], b[1], z1],
          [a[0], a[1], z1],
        ],
        n,
        o.seite && o.seite[i] !== undefined ? farbe(o.seite[i], o.j) : F,
        [0, 0, 1, 1]
      );
    });
  }
  // a stain: the picture of cell `zelle` = [u0, v0, u1, v1] on the flat piece p ± u ± v (v: upwards in the picture), facing u × v
  function fleck(p, u, v, zelle, o = {}) {
    const K = N.f,
      n = norm(kreuz(u, v)),
      ab = o.ab ?? 0.002,
      C = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => add(add(add(p, n, ab), u, a), v, b)),
      [u0, v0, u1, v1] = o.spiegel ? [zelle[2], zelle[1], zelle[0], zelle[3]] : zelle,
      U = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ];
    const a = K.p.length / 3;
    K.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
    for (let i = 0; i < 4; i++) {
      const q = pt(C[i]),
        m = ri(n);
      K.p.push(q[0], q[2], -q[1]);
      K.n.push(m[0], m[2], -m[1]);
      K.u.push(U[i][0], U[i][1]);
    }
  }
  // (leeren: the lists they were gathered in are let go of – the set's r and z live on in whatever a thing does later, and with them 38 MB of numbers did)
  const netze = leeren => {
    const o = {};
    for (const k of ARTEN) {
      const K = N[k];
      if (!K.p.length) continue;
      o[k] = {
        p: new Float32Array(K.p),
        n: new Float32Array(K.n),
        i: K.p.length / 3 > 65535 ? new Uint32Array(K.i) : new Uint16Array(K.i),
        t: K.i.length / 3,
      };
      if (K.u) o[k].u = new Float32Array(K.u);
      if (K.c) o[k].c = new Float32Array(K.c);
      if (leeren) for (const l in K) K[l] = [];
    }
    return o;
  };
  // where the triangles made since `von` lie: { x0, x1, y0, y1, z0, z1 } in the set's own frame (tests; von: S.stand())
  const stand = () => FEST.map(k => N[k].p.length);
  const kiste = (von = []) => {
    const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    FEST.forEach((k, i) => {
      const P = N[k].p;
      for (let j = von[i] || 0; j < P.length; j += 3) {
        const q = [P[j], -P[j + 2], P[j + 1]];
        for (let a = 0; a < 3; a++) {
          if (q[a] < b[a * 2]) b[a * 2] = q[a];
          if (q[a] > b[a * 2 + 1]) b[a * 2 + 1] = q[a];
        }
      }
    });
    return b;
  };
  return { r, z, an, kasten, stab, rund, rohr, drehe, kugel, tuch, blatt, vieleck, fleck, netze, stand, kiste };
}
