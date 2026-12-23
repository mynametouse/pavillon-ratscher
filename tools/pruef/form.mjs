// natur-sinn: bodies and how they lie to each other – pure (no three.js needed beyond the triangles handed in). A body is a set of convex pieces: a box, a bar, a
// pole, a board as one piece, a turned or free shape as its triangles, split where nothing connects them.
//   koerper(tri: Float32Array | [x, y, z, …] (three points a triangle, z up), { konvex }) → [{ H: [Float64Array, …], box, tri }]   one per loose part of it
//   abstand(A, B) metres between two convex point sets (0: they touch or cut) · nah(a, b, tol) do two bodies come within tol?
//   tiefe(A, B) how far one must move one convex piece to get it out of the other (0: apart), sideways or up, whichever is least
//   gruppen(K, tol, amBoden) → groups of bodies that hold together, each with { L: indices, boden }
// ---------------------------------------------------------------- boxes ----------------------------------------------------------------
export const kasten = (P) => {
  const k = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const v = P[i + j];
      if (v < k[2 * j]) k[2 * j] = v;
      if (v > k[2 * j + 1]) k[2 * j + 1] = v;
    }
  return k;
};
export const kreuzt = (a, b, t = 0) =>
  a[0] < b[1] + t &&
  a[1] > b[0] - t &&
  a[2] < b[3] + t &&
  a[3] > b[2] - t &&
  a[4] < b[5] + t &&
  a[5] > b[4] - t;
const einzeln = (P) => {
  const S = new Set(),
    out = [];
  for (let i = 0; i < P.length; i += 3) {
    const k =
      Math.round(P[i] * 1e4) +
      "," +
      Math.round(P[i + 1] * 1e4) +
      "," +
      Math.round(P[i + 2] * 1e4);
    if (S.has(k)) continue;
    S.add(k);
    out.push(P[i], P[i + 1], P[i + 2]);
  }
  return Float64Array.from(out);
};
// ---------------------------------------------------------------- one thing's loose parts ----------------------------------------------------------------
export function koerper(T, { konvex = false } = {}) {
  if (!T.length) return [];
  if (konvex) {
    const H = einzeln(T);
    return [{ H: [H], box: kasten(H), tri: T, konvex: true }];
  }
  // triangles that share a corner belong together
  const n = T.length / 9,
    U = Int32Array.from({ length: n }, (_, i) => i),
    f = (i) => {
      while (U[i] !== i) i = U[i] = U[U[i]];
      return i;
    },
    wo = new Map();
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      const j = 9 * i + 3 * k,
        q =
          (Math.round(T[j] * 2e3) * 73856093) ^
          (Math.round(T[j + 1] * 2e3) * 19349663) ^
          (Math.round(T[j + 2] * 2e3) * 83492791),
        m = wo.get(q);
      if (m == null) wo.set(q, i);
      else U[f(i)] = f(m);
    }
  const G = new Map();
  for (let i = 0; i < n; i++) {
    const w = f(i);
    if (!G.has(w)) G.set(w, []);
    G.get(w).push(i);
  }
  return [...G.values()].map((L) => {
    const tri = new Float64Array(L.length * 9);
    L.forEach((i, k) => {
      for (let q = 0; q < 9; q++) tri[9 * k + q] = T[9 * i + q];
    });
    return { H: null, box: kasten(tri), tri, konvex: false };
  });
}
// ---------------------------------------------------------------- the distance of two convex sets (GJK) ----------------------------------------------------------------
const stuetz = (P, x, y, z) => {
  let b = 0,
    m = -Infinity;
  for (let i = 0; i < P.length; i += 3) {
    const d = P[i] * x + P[i + 1] * y + P[i + 2] * z;
    if (d > m) {
      m = d;
      b = i;
    }
  }
  return b;
};
// the point nearest to the origin on a segment, a triangle, a tetrahedron: hands back the corners it needs and the point
function aufStrecke(a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2,
    t = l > 0 ? -(a[0] * ab[0] + a[1] * ab[1] + a[2] * ab[2]) / l : 0;
  if (t <= 0) return [[a], a];
  if (t >= 1) return [[b], b];
  return [
    [a, b],
    [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t],
  ];
}
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  kreuz = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
function aufDreieck(a, b, c) {
  const ab = minus(b, a),
    ac = minus(c, a),
    d1 = -mal(ab, a),
    d2 = -mal(ac, a);
  if (d1 <= 0 && d2 <= 0) return [[a], a];
  const d3 = -mal(ab, b),
    d4 = -mal(ac, b);
  if (d3 >= 0 && d4 <= d3) return [[b], b];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return aufStrecke(a, b);
  const d5 = -mal(ab, c),
    d6 = -mal(ac, c);
  if (d6 >= 0 && d5 <= d6) return [[c], c];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return aufStrecke(a, c);
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return aufStrecke(b, c);
  const s = va + vb + vc;
  if (!(s > 1e-18)) {
    // a sliver: its three sides
    let m = null;
    for (const q of [aufStrecke(a, b), aufStrecke(b, c), aufStrecke(a, c)])
      if (!m || mal(q[1], q[1]) < mal(m[1], m[1])) m = q;
    return m;
  }
  const v = vb / s,
    w = vc / s;
  return [
    [a, b, c],
    [
      a[0] + ab[0] * v + ac[0] * w,
      a[1] + ab[1] * v + ac[1] * w,
      a[2] + ab[2] * v + ac[2] * w,
    ],
  ];
}
function aufTetra(a, b, c, d) {
  let m = null;
  for (const [p, q, r, s] of [
    [a, b, c, d],
    [a, c, d, b],
    [a, d, b, c],
    [b, d, c, a],
  ]) {
    const n = kreuz(minus(q, p), minus(r, p)),
      o = -mal(n, p),
      t = mal(n, minus(s, p));
    if (o * t >= 0 && Math.abs(t) > 1e-15) continue; // the origin lies on the inner side of this face
    const e = aufDreieck(p, q, r);
    if (!m || mal(e[1], e[1]) < mal(m[1], m[1])) m = e;
  }
  return (
    m || [
      [a, b, c, d],
      [0, 0, 0],
    ]
  );
}
// the distance; as soon as it is surely more than `bis`: Infinity
export function abstand(A, B, bis = Infinity) {
  let v = [A[0] - B[0], A[1] - B[1], A[2] - B[2]],
    S = [];
  for (let k = 0; k < 40; k++) {
    const vv = mal(v, v);
    if (vv < 1e-12) return 0;
    const i = stuetz(A, -v[0], -v[1], -v[2]),
      j = stuetz(B, v[0], v[1], v[2]),
      w = [A[i] - B[j], A[i + 1] - B[j + 1], A[i + 2] - B[j + 2]],
      vw = mal(v, w);
    if (vw > 0 && vw * vw > vv * bis * bis) return Infinity;
    if (
      vv - vw <= 1e-7 * vv ||
      S.some(
        (q) =>
          Math.abs(q[0] - w[0]) +
            Math.abs(q[1] - w[1]) +
            Math.abs(q[2] - w[2]) <
          1e-12,
      )
    )
      return Math.sqrt(vv);
    S.push(w);
    const [T, p] =
      S.length === 1
        ? [S, w]
        : S.length === 2
          ? aufStrecke(...S)
          : S.length === 3
            ? aufDreieck(...S)
            : aufTetra(...S);
    S = T;
    v = p;
  }
  return Math.sqrt(mal(v, v));
}
const dreieck = (K, i) => K.tri.subarray(9 * i, 9 * i + 9);
const kastenVon = (T, i) => {
  const j = 9 * i;
  return [
    Math.min(T[j], T[j + 3], T[j + 6]),
    Math.max(T[j], T[j + 3], T[j + 6]),
    Math.min(T[j + 1], T[j + 4], T[j + 7]),
    Math.max(T[j + 1], T[j + 4], T[j + 7]),
    Math.min(T[j + 2], T[j + 5], T[j + 8]),
    Math.max(T[j + 2], T[j + 5], T[j + 8]),
  ];
};
const fein = (K) =>
  K.kd ||
  (K.kd = Array.from({ length: K.tri.length / 9 }, (_, i) =>
    kastenVon(K.tri, i),
  ));
export function nah(a, b, tol) {
  if (!kreuzt(a.box, b.box, tol)) return false;
  if (a.konvex && b.konvex) return abstand(a.H[0], b.H[0], tol) <= tol;
  if (a.konvex) [a, b] = [b, a];
  // a: triangles
  const FA = fein(a);
  if (b.konvex) {
    for (let i = 0; i < FA.length; i++)
      if (
        kreuzt(FA[i], b.box, tol) &&
        abstand(dreieck(a, i), b.H[0], tol) <= tol
      )
        return true;
    return false;
  }
  const FB = fein(b),
    IA = [],
    IB = [];
  for (let i = 0; i < FA.length; i++) if (kreuzt(FA[i], b.box, tol)) IA.push(i);
  for (let i = 0; i < FB.length; i++) if (kreuzt(FB[i], a.box, tol)) IB.push(i);
  if (IA.length * IB.length > 4e5) {
    // many: sorted along x
    IB.sort((p, q) => FB[p][0] - FB[q][0]);
  }
  for (const i of IA)
    for (const j of IB) {
      if (!kreuzt(FA[i], FB[j], tol)) continue;
      if (abstand(dreieck(a, i), dreieck(b, j), tol) <= tol) return true;
    }
  return false;
}
// how near two bodies come (metres), looked for up to `bis`
export function weite(a, b, bis = 1) {
  let m = bis;
  if (!kreuzt(a.box, b.box, m)) return Infinity;
  if (a.konvex && b.konvex) return abstand(a.H[0], b.H[0]);
  if (a.konvex) [a, b] = [b, a];
  const FA = fein(a);
  if (b.konvex) {
    for (let i = 0; i < FA.length; i++)
      if (kreuzt(FA[i], b.box, m))
        m = Math.min(m, abstand(dreieck(a, i), b.H[0], m));
    return m;
  }
  const FB = fein(b);
  for (let i = 0; i < FA.length; i++) {
    if (!kreuzt(FA[i], b.box, m)) continue;
    for (let j = 0; j < FB.length; j++)
      if (kreuzt(FA[i], FB[j], m))
        m = Math.min(m, abstand(dreieck(a, i), dreieck(b, j), m));
    if (m <= 0) return 0;
  }
  return m;
}
// ---------------------------------------------------------------- how deep one sticks in the other ----------------------------------------------------------------
// the directions to try: the faces' normals and the edges' of both (from the triangles), each once
const RICHT = new WeakMap();
function richtungen(K) {
  if (RICHT.has(K)) return RICHT.get(K);
  const N = [],
    E = [],
    dazu = (L, v) => {
      const l = Math.hypot(...v);
      if (l < 1e-9) return;
      const u = v.map((q) => q / l);
      if (!L.some((q) => Math.abs(mal(q, u)) > 0.9995)) L.push(u);
    };
  for (let i = 0; i < K.tri.length && N.length < 30; i += 9) {
    const a = K.tri.slice(i, i + 3),
      b = K.tri.slice(i + 3, i + 6),
      c = K.tri.slice(i + 6, i + 9),
      ab = minus(b, a),
      ac = minus(c, a),
      bc = minus(c, b);
    dazu(N, kreuz(ab, ac));
    for (const e of [ab, ac, bc]) if (E.length < 14) dazu(E, e);
  }
  const r = { N, E };
  RICHT.set(K, r);
  return r;
}
export function tiefe(a, b) {
  if (!kreuzt(a.box, b.box, 0) || !a.konvex || !b.konvex) return 0;
  const A = a.H[0],
    B = b.H[0],
    ra = richtungen(a),
    rb = richtungen(b);
  let m = Infinity;
  const pruefe = (n) => {
    let a0 = Infinity,
      a1 = -Infinity,
      b0 = Infinity,
      b1 = -Infinity;
    for (let i = 0; i < A.length; i += 3) {
      const d = A[i] * n[0] + A[i + 1] * n[1] + A[i + 2] * n[2];
      if (d < a0) a0 = d;
      if (d > a1) a1 = d;
    }
    for (let i = 0; i < B.length; i += 3) {
      const d = B[i] * n[0] + B[i + 1] * n[1] + B[i + 2] * n[2];
      if (d < b0) b0 = d;
      if (d > b1) b1 = d;
    }
    m = Math.min(m, a1 - b0, b1 - a0);
    return m > 0;
  };
  for (const n of [...ra.N, ...rb.N]) if (!pruefe(n)) return 0;
  for (const e of ra.E)
    for (const f of rb.E) {
      const n = kreuz(e, f),
        l = Math.hypot(...n);
      if (l > 0.05 && !pruefe(n.map((v) => v / l))) return 0;
    }
  return m === Infinity ? 0 : m;
}
// ---------------------------------------------------------------- what holds together ----------------------------------------------------------------
// K: bodies; amBoden(k, i): does it stand on the ground (or hang on what is not here)? → [{ L: [i …], boden }]
export function gruppen(K, tol, amBoden) {
  const n = K.length,
    U = Int32Array.from({ length: n }, (_, i) => i),
    f = (i) => {
      while (U[i] !== i) i = U[i] = U[U[i]];
      return i;
    },
    I = [...K.keys()].sort((p, q) => K[p].box[0] - K[q].box[0]);
  // big bodies first: most hang on a few (a floor, a post)
  let aktiv = [];
  for (const i of I) {
    const b = K[i].box;
    aktiv = aktiv.filter((j) => K[j].box[1] > b[0] - tol);
    for (const j of aktiv)
      if (f(i) !== f(j) && nah(K[i], K[j], tol)) U[f(i)] = f(j);
    aktiv.push(i);
  }
  const G = new Map();
  for (let i = 0; i < n; i++) {
    const w = f(i);
    if (!G.has(w)) G.set(w, { L: [], boden: false });
    const g = G.get(w);
    g.L.push(i);
    if (!g.boden && amBoden(K[i], i)) g.boden = true;
  }
  return [...G.values()];
}
