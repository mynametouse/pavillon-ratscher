// ===================== planer: a building out of a picture that one can go into (BAUHAUS, pure) =====================
// Falko, 1.1.2027 (F23): „… gebäude begehbar zu machen … wie das bei bestehenden gebäuden der fall ist“. A building plan (bau_plan.js) is walls, a roof and something that looks like a door. Here
// its door is found – the plan names it (use: door), or it is told by its shape, its handle, its hinges –, what stands behind it is cut open, the leaf becomes a body of its own that turns on its
// hinge, and where a plan has drawn a house as one solid block it gets a floor, boarded walls and a ceiling inside. Then it is walked through from all sides: where one gets to, what stops one.
//   BAUHAUS.sieh(plan, K, R) → H or null      K, R: its pieces and the room they take (BAUORTE.koerper, raster)      null: nothing anybody could walk into or through
//     H: { trenne(piece, number): whose leaf it belongs to (BAUFORM.baue), tueren, schnitte, haut, gang }
//     gang: what the garden has to know, in the plan's own frame (bau_orte.js turns it round): { fest: [[x0, x1, z0, z1, top] …], boeden: [[x0, x1, z0, z1, height] …],
//       tueren: [{ teil: its leaf's name, x, z: its hinge, a: [x, z] along the leaf, b, y0, y1, nach: [x, z] where it opens to, schiebt }], innen: square metres under its roof, hoch: how high a door is }
//   BAUHAUS.mach(plan, E, H)      E: what BAUFORM.baue made of it with H.trenne: its openings cut, the leaves taken out, reveals and the inner skin put in → the materials that are new
import { BAUORTE } from './bau_orte.js';
export const BAUHAUS = (() => {
  const { abs, max, min, round, floor, ceil, hypot, sin, cos, atan2, PI } = Math,
    grenze = (v, a, b) => max(a, min(b, v)),
    { wege, gang, dach, zu, rechtecke } = BAUORTE;
  const NAME = /t(ü|ue)r(e|en)?($|[^a-zäöü])|(^|[^a-z])door|^leaf|(^|t(ü|ue)r)blatt$|fl(ü|ue)gel|pforte|^gate/i;

  // ---------------- what a piece takes up, seen from a wall ----------------
  // f: { c: [x, z] its middle, n: [x, z] out of the wall, u: [x, z] along it, to the right for somebody who stands before it, b: how broad, y0, y1, n0, n1: its faces across, from c }
  const rechts = ([x, z]) => [z, -x];
  // → [from, to] along it, up, out
  function spanne(P, { c, u, n }) {
    const S = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity],
      dazu = (e, v) => ((S[e] = min(S[e], v)), (S[e + 1] = max(S[e + 1], v)));
    for (const k of P)
      for (let i = 0; i < k.T.length; i += 3) {
        const [x, z] = [k.T[i] - c[0], k.T[i + 2] - c[1]];
        dazu(0, x * u[0] + z * u[1]);
        dazu(2, k.T[i + 1]);
        dazu(4, x * n[0] + z * n[1]);
      }
    return S;
  }
  // some pieces as one flat thing: across which direction are they thinnest
  function flach(P) {
    const L = [
      [0, 1],
      [1, 0],
    ];
    for (const k of P)
      for (const e of [0, 6]) {
        const [x, y, z] = k.s.M.slice(e, e + 3),
          l = hypot(x, z);
        if (l > 1e-6 && abs(y) < 0.2 * l && min(abs(x), abs(z)) > 0.02 * l) L.push([x / l, z / l]);
      }
    let best = null;
    for (const n of L) {
      const u = rechts(n),
        q = spanne(P, { c: [0, 0], u, n });
      if (!best || q[5] - q[4] < best.d - 0.01) best = { d: q[5] - q[4], n, u, q };
    }
    const { n, u, q } = best,
      [a, o] = [(q[0] + q[1]) / 2, (q[4] + q[5]) / 2];
    return { c: [u[0] * a + n[0] * o, u[1] * a + n[1] * o], n, u, b: q[1] - q[0], y0: q[2], y1: q[3], n0: q[4] - o, n1: q[5] - o, P }; // prettier-ignore
  }
  const gedreht = f => ({ ...f, n: [-f.n[0], -f.n[1]], u: [-f.u[0], -f.u[1]], n0: -f.n1, n1: -f.n0, B: { ...f.B, griff: -f.B.griff, baender: [f.B.baender[1], f.B.baender[0]] } }); // prettier-ignore
  // (a leaf is as thick as its boards, whatever sticks out of it)
  function tuerblatt(P) {
    const f = flach(P),
      L = P.map(k => spanne([k], f)).filter(s => (s[1] - s[0]) * (s[3] - s[2]) > 0.06 * f.b * (f.y1 - f.y0) || s[3] - s[2] > 0.6 * (f.y1 - f.y0)); // prettier-ignore
    return L.length ? { ...f, n0: min(...L.map(s => s[4])), n1: max(...L.map(s => s[5])) } : f;
  }
  // as large as a door, as thin as one
  const wieTuer = f => f.b > 0.48 && f.b < 1.5 && f.y1 - f.y0 > 1.42 && f.y1 - f.y0 < 2.65 && f.n1 - f.n0 < 0.2;

  // ---------------- how one knows a door ----------------
  // what is screwed on it: griff: where along it its handle is (0: none), bander: how many hinges on its left and on its right edge
  function beschlag(K, f) {
    const B = { griff: 0, baender: [0, 0], P: [] },
      H = [[], []];
    for (const k of K.K) {
      if (!k.T.length || k.art === 'plant' || (k.box[4] - k.box[1] > 2.4 && !f.P.includes(k))) continue;
      const s = spanne([k], f),
        [b, h] = [s[1] - s[0], s[3] - s[2]],
        [a, y] = [(s[0] + s[1]) / 2, (s[2] + s[3]) / 2];
      // (it lies on the leaf, not beside it, not in front of it, and no rivet)
      if (s[4] > f.n1 + 0.1 || s[5] < f.n0 - 0.1 || s[5] - s[4] > 0.2 || max(b, h) < 0.035 || y < f.y0 || y > f.y1) continue; // prettier-ignore
      const in_ = s[0] > -f.b / 2 - 0.01 && s[1] < f.b / 2 + 0.01,
        klein = b < 0.26 && h < 0.36,
        stange = (b < 0.07 && h < f.y1 - f.y0 + 0.02) || (h < 0.06 && b < 0.3),
        steht = max(s[5] - f.n1, f.n0 - s[4]);
      // (a handle stands out, where a hand finds it)
      if (
        in_ &&
        (klein || stange) &&
        y - f.y0 > 0.7 &&
        y - f.y0 < 1.4 &&
        f.b / 2 - abs(a) < 0.34 * f.b &&
        k.art !== 'glass' &&
        steht > (k.art === 'metal' ? 0.004 : 0.02) &&
        !(h > 0.6 && steht < 0.03)
      ) {
        // prettier-ignore
        if (!B.griff || k.art === 'metal') B.griff = a || 1e-3;
        B.P.push(k);
      }
      // (a hinge, or the strap of one: it begins at the edge)
      if (k.art === 'metal' && h < 0.2 && b < 0.65 * f.b && abs(a) < f.b / 2 + 0.05)
        for (const e of [0, 1])
          if (abs((e ? s[1] : s[0]) - (e ? f.b / 2 : -f.b / 2)) < 0.06 && !H[e].some(q => abs(q - y) < 0.3))
            H[e].push(y);
    }
    B.baender = H.map(L => (L.length > 1 ? L.length : 0));
    return B;
  }
  const heisst = (k, plan) => NAME.test(k.s.mat || '') || (k.s.in || []).some(a => NAME.test(a.use)) || NAME.test((plan.mats[k.s.mat] || {}).name || ''); // prettier-ignore
  // everything that could be the leaf of a door: [{ …f, punkte: how sure, B: what is screwed on it, U: its line in plan.use, wand: true: the leaf is a piece of the wall itself }]
  function kandidaten(plan, K) {
    const L = [],
      S = K.K.filter(k => k.T.length && k.art !== 'plant'),
      von = new Map(); // what stands in a group: 'name k' → its pieces
    for (const k of S) for (const a of k.s.in || []) (von.get(a.use + ' ' + a.k) || von.set(a.use + ' ' + a.k, []).get(a.use + ' ' + a.k)).push(k); // prettier-ignore
    const fest = new Set();
    // the plan says so
    for (const U of (plan.use || []).filter(u => u.do === 'door'))
      for (const [n, P] of von)
        if (n.slice(0, n.lastIndexOf(' ')) === U.group) {
          const f = tuerblatt(P);
          if (f.b < 0.35 || f.b > 4 || f.y1 - f.y0 < 1.2) continue;
          L.push({ ...f, punkte: 10, B: beschlag(K, f), U, nr: +n.slice(n.lastIndexOf(' ') + 1), M: P[0].s.in.find(a => a.use === U.group).M }); // prettier-ignore
          for (const k of P) fest.add(k);
        }
    // a group that stands there as a door does: the innermost one (the leaf, not the leaf with its casing)
    const G = [...von].map(([n, P]) => ({ n, P, f: tuerblatt(P) })).filter(g => wieTuer(g.f) && !g.P.some(k => fest.has(k))); // prettier-ignore
    for (const g of G) {
      if (G.some(q => q !== g && q.P.length < g.P.length && q.P.every(k => g.P.includes(k)))) continue;
      let f = g.f;
      // (a wooden leaf is one large piece with things on it. What stands round that is its casing and stays)
      const tafel = g.P.map(k => ({ k, f: flach([k]) })).filter(q => wieTuer(q.f)).sort((a, b) => b.f.b * (b.f.y1 - b.f.y0) - a.f.b * (a.f.y1 - a.f.y0))[0]; // prettier-ignore
      if (tafel && tafel.k.art !== 'glass' && tafel.f.b > 0.55 * f.b) f = { ...tafel.f, P: g.P.filter(k => drauf(k, tafel.f)) }; // prettier-ignore
      const B = beschlag(K, f);
      L.push({ ...f, B, punkte: (NAME.test(g.n) ? 4 : 0) + (B.griff ? 3 : 0) + (B.baender[0] || B.baender[1] ? 3 : 0) + (f.P.some(k => k.art === 'glass') ? 1 : 0) }); // prettier-ignore
      for (const k of g.P) fest.add(k);
    }
    // one piece
    const gross = k => max(k.box[3] - k.box[0], k.box[5] - k.box[2]) * (k.box[4] - k.box[1]);
    for (const k of S) {
      if (fest.has(k) || /soil|water|leaves|glow|cloth/.test(k.art)) continue;
      const f = flach([k]);
      if (!wieTuer(f) || f.n1 - f.n0 > 0.13) continue;
      const B = beschlag(K, f),
        name = heisst(k, plan);
      // (nobody has called it a door and nothing is screwed on it: then it is one only when no wall is made of the same)
      if (!name && !B.griff && !B.baender[0] && !B.baender[1] && S.some(q => q !== k && q.s.mat === k.s.mat && gross(q) > 1.15 * gross(k))) continue; // prettier-ignore
      L.push({ ...f, B, punkte: 1 + (name ? 4 : 0) + (B.griff ? 3 : 0) + (B.baender[0] || B.baender[1] ? 3 : 0) });
    }
    // two posts, two joints in a wall, with a handle or hinges between them: the wall itself opens there
    const V = S.filter(k => !fest.has(k) && max(k.box[3] - k.box[0], k.box[5] - k.box[2]) < 0.1 && k.box[4] - k.box[1] > 1.42 && k.box[4] - k.box[1] < 2.65); // prettier-ignore
    for (const [i, p] of V.entries())
      for (const q of V.slice(i + 1)) {
        const [x, z] = [0, 2].map(e => (q.box[e] + q.box[3 + e] - p.box[e] - p.box[3 + e]) / 2),
          d = hypot(x, z);
        if (d < 0.5 || d > 1.45 || min(abs(x), abs(z)) > 0.03) continue;
        if (abs(p.box[1] - q.box[1]) > 0.1 || abs(p.box[4] - q.box[4]) > 0.1) continue;
        const n = abs(x) > abs(z) ? [0, 1] : [1, 0],
          u = rechts(n),
          c = [0, 2].map(e => (q.box[e] + q.box[3 + e] + p.box[e] + p.box[3 + e]) / 4),
          [a, b] = [spanne([p], { c, u, n }), spanne([q], { c, u, n })],
          [l, r] = a[0] < b[0] ? [a[1], b[0]] : [b[1], a[0]],
          m = (l + r) / 2,
          f = { c: [c[0] + u[0] * m, c[1] + u[1] * m], n, u, b: r - l, y0: max(a[2], b[2]), y1: min(a[3], b[3]), n0: min(a[4], b[4]), n1: max(a[5], b[5]), P: [], wand: true, pfosten: p.s.mat }; // prettier-ignore
        // (the rail over it is no part of it)
        for (const k of S) {
          const s = spanne([k], f);
          if (s[3] - s[2] < 0.13 && s[1] - s[0] > 0.8 * f.b && s[0] < -0.4 * f.b && s[1] > 0.4 * f.b && s[2] > f.y1 - 0.4 && s[2] < f.y1 && s[4] < f.n1 + 0.06 && s[5] > f.n0 - 0.06) f.y1 = s[2]; // prettier-ignore
        }
        if (!wieTuer({ ...f, n0: 0, n1: 0 }) || L.some(g => g.punkte > 2 && ueber(f, g) > 0.3)) continue;
        const B = beschlag(K, f),
          name = [p, q].every(k => heisst(k, plan));
        if (!name && !B.griff && !(B.baender[0] || B.baender[1])) continue;
        // (a third post between the two: those are two doors)
        if (V.some(k => k !== p && k !== q && k.s.mat === p.s.mat && abs(k.box[1] - p.box[1]) < 0.12 && abs(k.box[4] - p.box[4]) < 0.15 && (s => abs(s[0] + s[1]) < 0.9 * f.b && s[4] < f.n1 + 0.05 && s[5] > f.n0 - 0.05)(spanne([k], f)))) continue; // prettier-ignore
        L.push({ ...f, B, punkte: (name ? 4 : 0) + (B.griff ? 3 : 0) + (B.baender[0] || B.baender[1] ? 3 : 0) });
      }
    return L.sort((a, b) => b.punkte - a.punkte);
  }
  // does a piece lie on this leaf
  function drauf(k, f) {
    const s = spanne([k], f),
      [a, y] = [(s[0] + s[1]) / 2, (s[2] + s[3]) / 2];
    return abs(a) < f.b / 2 && y > f.y0 && y < f.y1 && s[0] > -f.b / 2 - 0.05 && s[1] < f.b / 2 + 0.05 && s[2] > f.y0 - 0.05 && s[3] < f.y1 + 0.05 && s[4] < f.n1 + 0.12 && s[5] > f.n0 - 0.12; // prettier-ignore
  }
  // how much of the smaller of two leaves lies over the other (0 … 1)
  function ueber(f, g) {
    const [x, z] = [g.c[0] - f.c[0], g.c[1] - f.c[1]];
    if (abs(f.u[0] * g.u[0] + f.u[1] * g.u[1]) < 0.97 || abs(x * f.n[0] + z * f.n[1]) > 0.25) return 0;
    const a = x * f.u[0] + z * f.u[1],
      b = min(f.b / 2, a + g.b / 2) - max(-f.b / 2, a - g.b / 2),
      h = min(f.y1, g.y1) - max(f.y0, g.y0);
    return b > 0 && h > 0 ? (b * h) / min(f.b * (f.y1 - f.y0), g.b * (g.y1 - g.y0)) : 0;
  }

  // ---------------- what stands behind it ----------------
  // straight through a wall, at some points of an opening: per point what is met, from outside in: [{ t: how far out of its plane, k: the piece, aus: it looks outside }]
  function stiche(K, f, { weit = 0.5, nx = 5, ny = 7, ohne = null } = {}) {
    const Q = [],
      [bx, bz] = [(abs(f.u[0]) * f.b) / 2 + abs(f.n[0]) * weit, (abs(f.u[1]) * f.b) / 2 + abs(f.n[1]) * weit];
    for (const k of K.K) {
      const b = k.box;
      if (!k.T.length || k.art === 'plant' || (ohne && ohne.has(k))) continue;
      if (b[0] > f.c[0] + bx || b[3] < f.c[0] - bx || b[2] > f.c[1] + bz || b[5] < f.c[1] - bz || b[1] > f.y1 || b[4] < f.y0) continue; // prettier-ignore
      for (let i = 0; i < k.T.length; i += 9) {
        const P = [0, 3, 6].map(e => {
            const [x, z] = [k.T[i + e] - f.c[0], k.T[i + e + 2] - f.c[1]];
            return [x * f.u[0] + z * f.u[1], k.T[i + e + 1], x * f.n[0] + z * f.n[1]];
          }),
          [A, B, C] = P,
          d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
        if (abs(d) > 1e-9) Q.push({ A, B, C, d, k });
      }
    }
    const aus = [];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const x = (((i + 0.5) / nx) * 0.94 - 0.47) * f.b + 0.003,
          y = f.y0 + (((j + 0.5) / ny) * 0.94 + 0.03) * (f.y1 - f.y0) + 0.002,
          L = [];
        for (const { A, B, C, d, k } of Q) {
          const v = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / d,
            w = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / d;
          if (v < 0 || w < 0 || v + w > 1) continue;
          const t = A[2] + (B[2] - A[2]) * v + (C[2] - A[2]) * w;
          // (counter-clockwise as seen from outside: (u, up, out) is a right-handed frame)
          if (abs(t) <= weit) L.push({ t, k, aus: d > 0 });
        }
        aus.push(L.sort((a, b) => b.t - a.t));
      }
    return aus;
  }
  // the wall in an opening: { n0, n1: from its inner to its outer face, mat: what most of it is made of, massiv: one goes into it and never comes out (the house is one block) }, or null: there is none
  function wand(K, f, ohne) {
    const S = stiche(K, f, { ohne }),
      n = new Map();
    for (const L of S) for (const k of new Set(L.map(h => h.k))) n.set(k, (n.get(k) || 0) + 1);
    const W = [...n].filter(([, m]) => m > 0.3 * S.length).map(([k]) => k);
    if (!W.length) return null;
    const T = S.flatMap(L => L.filter(h => W.includes(h.k))),
      // (how deep: a board fastened inside belongs to it, a cupboard a hand behind does not)
      tief = S.map(L => {
        let t = null;
        for (const h of L.filter(h => W.includes(h.k))) {
          if (t !== null && h.aus && t - h.t > 0.13) break;
          t = h.t;
        }
        return t;
      }).filter(t => t !== null), // prettier-ignore
      massiv = S.filter(L => (M => M.length && M[M.length - 1].aus)(L.filter(h => W.includes(h.k)))).length > 0.5 * S.length, // prettier-ignore
      haupt = W.filter(k => k.art !== 'glass').sort((a, b) => n.get(b) - n.get(a))[0] || W[0];
    return { n0: min(...tief), n1: max(...T.map(h => h.t)), mat: haupt.s.mat, art: haupt.art, glas: W.every(k => k.art === 'glass'), massiv, W }; // prettier-ignore
  }
  // ---------------- its doors ----------------
  const ort = (R, c) => [R.o[0] + ((c % R.n[0]) + 0.5) * R.v, R.o[2] + (((c / R.n[0]) | 0) + 0.5) * R.v];
  // which of the closed rooms lies behind it: { z: the room, vorn: it lies where f.n does not point }, or null
  function zimmer(R, Z, f, hoch = 0.45) {
    let best = null;
    for (const z of Z) {
      if (abs(f.y0 - z.h) > hoch) continue;
      const d = [Infinity, Infinity];
      for (const c of z.Q) {
        const [x, y] = ort(R, c).map((v, e) => v - f.c[e]),
          t = x * f.n[0] + y * f.n[1],
          e = t > 0 ? 1 : 0;
        if (abs(x * f.u[0] + y * f.u[1]) < f.b / 2 + 0.02) d[e] = min(d[e], abs(t));
      }
      const e = d[1] < d[0] ? 1 : 0;
      if (d[e] < 0.95 && (!best || d[e] < best.d)) best = { z, vorn: !e, d: d[e] };
    }
    return best;
  }
  // (a place in a group, taken from its first copy to the k-th)
  function mit(M0, M, [x, z], s = 1) {
    const det = M0[0] * M0[8] - M0[6] * M0[2],
      [a, b] = [x - s * M0[9], z - s * M0[11]],
      [i, k] = [(a * M0[8] - b * M0[6]) / det, (b * M0[0] - a * M0[2]) / det];
    return [M[0] * i + M[6] * k + s * M[9], M[2] * i + M[8] * k + s * M[11]];
  }
  // how it opens: seite: the edge it hangs on (−1 left, +1 right, for somebody outside), aus: to the outside, or schiebt: so far to the right
  function geht(f, T, erste) {
    const { U, B } = f,
      neben = T.find(g => g !== f && abs(g.u[0] * f.u[0] + g.u[1] * f.u[1]) > 0.97 && abs((g.c[0] - f.c[0]) * f.n[0] + (g.c[1] - f.c[1]) * f.n[1]) < 0.1 && abs(hypot(g.c[0] - f.c[0], g.c[1] - f.c[1]) - (f.b + g.b) / 2) < 0.16), // prettier-ignore
      // (two leaves side by side open away from each other)
      dort = neben && (neben.c[0] - f.c[0]) * f.u[0] + (neben.c[1] - f.c[1]) * f.u[1];
    let seite = B.baender[0] !== B.baender[1] ? (B.baender[0] > B.baender[1] ? -1 : 1) : B.griff ? -Math.sign(B.griff) : dort ? -Math.sign(dort) : -1, // prettier-ignore
      aus = true;
    if (U) {
      const A = erste.M;
      if (U.slide) {
        const [x, z] = mit(A, f.M, U.slide, 0);
        return { seite: -1, aus, schiebt: x * f.u[0] + z * f.u[1] };
      }
      if (U.hinge) {
        const [x, z] = mit(A, f.M, U.hinge);
        seite = (x - f.c[0]) * f.u[0] + (z - f.c[1]) * f.u[1] < 0 ? -1 : 1;
      }
      // (from the hinge along the first leaf, turned as far as the plan says: is that outside)
      const g = erste,
        s0 = U.hinge ? ((U.hinge[0] - g.c[0]) * g.u[0] + (U.hinge[1] - g.c[1]) * g.u[1] < 0 ? 1 : -1) : -seite,
        w = (U.open * PI) / 180,
        [x, z] = [g.u[0] * s0, g.u[1] * s0];
      aus = (x * cos(w) - z * sin(w)) * g.n[0] + (x * sin(w) + z * cos(w)) * g.n[1] > 0;
    }
    return { seite, aus };
  }
  function tueren(plan, K, R, Z) {
    const T = [];
    for (const f0 of kandidaten(plan, K)) {
      if (T.length >= 6 || T.some(t => ueber(t, f0) > 0.2)) continue;
      const q = zimmer(R, Z, f0);
      // (one that nobody has called a door and that has no handle: only where there is no other into that room)
      if (!q || (f0.punkte < 3 && T.some(t => t.z === q.z))) continue;
      const f = { ...(q.vorn ? f0 : gedreht(f0)), z: q.z },
        an = new Set([...f.P, ...f.B.P, ...(f.wand ? [] : K.K.filter(k => k.T.length && drauf(k, f)))]),
        w = wand(K, f, an);
      if (f0.punkte < 3 && !f.wand && (!w || w.mat === f.P[0].s.mat) && !f.P.some(k => k.art === 'glass')) continue;
      if (f.wand && !w) continue;
      // (a leaf that hangs before a closed wall, a leaf in its opening, a piece of the wall)
      T.push({ ...f, an, w, teil: 'b' + T.length });
    }
    for (const t of T) Object.assign(t, geht(t, T, T.find(g => g.U === t.U && g.nr === 0) || t));
    return T;
  }

  // ---------------- a gate ----------------
  // what leads into no room and is gone through all the same: a door the plan names, and whatever hangs between two posts and does not touch the ground
  function tore(plan, K, R, H) {
    const T = [],
      unten = R.box[1],
      M = [(K.box[0] + K.box[3]) / 2, (K.box[2] + K.box[5]) / 2],
      dazu = (f, mehr) => {
        const Q = [];
        let h = unten;
        for (let c = 0; c < H.length; c++) {
          if (H[c] !== H[c]) continue;
          const [x, z] = ort(R, c).map((v, e) => v - f.c[e]),
            a = abs(x * f.u[0] + z * f.u[1]),
            t = x * f.n[0] + z * f.n[1];
          if (a > 0.3 * f.b || t > -0.25 || t < -0.7) continue;
          Q.push(c);
          if (H[c] <= f.y0 + 0.3) h = max(h, H[c]);
        }
        T.push({ ...f, z: { h, Q, q: 0 }, teil: 'b' + T.length, w: null, ...mehr });
      };
    for (const f0 of (plan.use || []).some(u => u.do === 'door') ? kandidaten(plan, K).filter(f => f.U) : []) {
      if (T.length > 5 || !wieTuer({ ...f0, y1: f0.y0 + max(1.5, f0.y1 - f0.y0) })) continue;
      // (it opens away from the thing's middle, in the middle to the front)
      const t = (f0.c[0] - M[0]) * f0.n[0] + (f0.c[1] - M[1]) * f0.n[1],
        f = (abs(t) > 0.15 ? t : f0.n[1] + 0.5 * f0.n[0]) < 0 ? gedreht(f0) : f0;
      dazu(f, { an: new Set([...f.P, ...f.B.P, ...K.K.filter(k => k.T.length && drauf(k, f))]) });
    }
    const [b, t, hoch] = [K.box[3] - K.box[0], K.box[5] - K.box[2], K.box[4] - unten];
    // (a panel of a fence hangs between two posts just so)
    if (
      !T.length &&
      (plan.kind || plan.name) &&
      /^gartentor$|(^|[^a-z])(garten|einfahrts|hof)?tor($|[^a-z])|pforte|(^|[^a-z])gate/i.test(
        plan.kind || plan.name
      ) &&
      hoch > 0.6 &&
      hoch < 3.2 &&
      min(b, t) < 0.95 &&
      max(b, t) > 0.75 &&
      max(b, t) < 6
    ) {
      const n = t > b ? [1, 0] : [0, 1],
        u = rechts(n),
        S = K.K.filter(k => k.T.length && k.art !== 'plant').map(k => ({ k, s: spanne([k], { c: M, u, n }) })),
        steht = S.filter(q => q.s[2] < unten + 0.035 && q.s[3] - unten > 0.45 * hoch),
        l = max(...steht.filter(q => q.s[0] + q.s[1] < 0).map(q => q.s[1])),
        r = min(...steht.filter(q => q.s[0] + q.s[1] > 0).map(q => q.s[0])),
        P = S.filter(q => q.s[0] > l - 0.06 && q.s[1] < r + 0.06 && q.s[2] > unten + 0.03 && q.s[2] < unten + 1.2),
        w = e => [min(...P.map(q => q.s[e])), max(...P.map(q => q.s[e + 1]))];
      if (!(r - l > 0.6 && r - l < 5) || !P.length) return T;
      const [[a0, a1], [y0, y1], [n0, n1]] = [w(0), w(2), w(4)];
      if (a1 - a0 < 0.85 * (r - l) || y0 > unten + 0.4 || y1 - y0 < 0.45 || n1 - n0 > 0.35) return T;
      const m = (l + r) / 2;
      for (const [p, q] of r - l > 1.75
        ? [
            [l, m],
            [m, r],
          ]
        : [[l, r]]) {
        // prettier-ignore
        const e = (p + q) / 2,
          f = { c: [M[0] + u[0] * e, M[1] + u[1] * e], n, u, b: q - p, y0: y0 - 0.004, y1: y1 + 0.004, n0: n0 - 0.004, n1: n1 + 0.004, P: [], wand: true, tor: true, punkte: 3 }; // prettier-ignore
        dazu({ ...f, B: beschlag(K, f) }, { an: new Set(), w: { n0: n0 - 0.004, n1: n1 + 0.004, mat: '', glas: true, W: [P[0].k] } }); // prettier-ignore
      }
    }
    for (const t of T) Object.assign(t, geht(t, T, T.find(g => g.U === t.U && g.nr === 0) || t));
    return T;
  }

  // ---------------- walking through it ----------------
  // the room it takes with its doors open      tritt: where a floor lies higher than a step and nothing leads up to it, one steps up all the same
  function auf(R, T, boden) {
    const { v, o, n } = R,
      [nx, ny, nz] = n,
      M = R.M.slice(),
      A = R.auf.slice(),
      dazu = (c, h) => (A[c] = [...(A[c] || []).filter(q => abs(q[0] - h) > 0.02), [h, 'wood']].sort((p, q) => p[0] - q[0])); // prettier-ignore
    for (const [c, y] of boden || []) dazu(c, y);
    for (const f of T) {
      const oben = max(f.y1, max(f.y0, f.z.h) + 1.84),
        innen = (f.w ? min(f.w.n0, f.n0) : f.n0) - 0.06,
        aussen = (f.w ? max(f.w.n1, f.n1) : f.n1) + 0.17,
        r = ceil(hypot(f.b / 2, 1.6) / v) + 1,
        [i0, k0] = [floor((f.c[0] - o[0]) / v), floor((f.c[1] - o[2]) / v)];
      for (let k = max(0, k0 - r); k <= min(nz - 1, k0 + r); k++)
        for (let i = max(0, i0 - r); i <= min(nx - 1, i0 + r); i++) {
          const c = k * nx + i,
            [x, z] = ort(R, c).map((q, e) => q - f.c[e]),
            a = x * f.u[0] + z * f.u[1],
            t = x * f.n[0] + z * f.n[1];
          if (abs(a) > f.b / 2) continue;
          if (t > innen && t < aussen) {
            for (let j = max(0, ceil((f.y0 - o[1]) / v - 0.3)); j < ny && o[1] + (j + 0.5) * v < oben; j++) M[(j * nz + k) * nx + i] = 0; // prettier-ignore
            if (A[c]) A[c] = A[c].filter(q => q[0] < f.y0 + 0.03 || q[0] > oben);
            // (no board lies in the opening: the floor goes through)
            if (t < 0.02 && !(A[c] || []).some(q => abs(q[0] - f.z.h) < 0.3)) dazu(c, min(f.y0, f.z.h));
          } else if (f.tritt && t >= aussen && t < aussen + f.tritt * 0.3) {
            const h = f.z.h - ((f.z.h - R.box[1]) * (1 + floor((t - aussen) / 0.3))) / (f.tritt + 1);
            if (!(A[c] || []).some(q => abs(q[0] - h) < 0.1)) dazu(c, h);
          }
        }
    }
    return { ...R, M, auf: A };
  }
  // what stops one and what one stands on, as rectangles
  function bahn(R, W, H) {
    const [nx, , nz] = R.n,
      y0 = R.box[1],
      da = (c, r = 1) => (i => i[0] >= R.box[0] - r * R.v && i[0] <= R.box[3] + r * R.v && i[1] >= R.box[2] - r * R.v && i[1] <= R.box[5] + r * R.v)(ort(R, c)), // prettier-ignore
      hoch = H.reduce((m, h, c) => (h > m && da(c) ? h : m), y0) + 1.8,
      F = new Int16Array(nx * nz), // what is in the way, a floor higher than a step, and where one stands
      P = new Int16Array(nx * nz),
      B = new Int16Array(nx * nz),
      // (heights that are nearly the same are one floor)
      S = [...new Set(Array.from(H, (h, c) => (h > y0 + 0.05 && da(c) ? round(h * 200) / 200 : 0)))].filter(Boolean).sort((a, b) => a - b), // prettier-ignore
      E = [];
    for (const h of S) if (E.length && h - E[E.length - 1][0] < 0.025) E[E.length - 1].push(h); else E.push([h]); // prettier-ignore
    const eben = E.map(L => L[L.length >> 1]),
      um = [],
      w = BAUORTE.LEIB.r / R.v + 1,
      tiefste = c => um.reduce((m, d) => (H[c + d] < m ? H[c + d] : m), Infinity),
      welche = h => eben.findIndex(e => abs(e - h) < 0.026) + 1;
    for (let b = -ceil(w); b <= w; b++)
      for (let a = -ceil(w); a <= w; a++) if (a * a + b * b <= w * w) um.push(b * nx + a);
    for (let c = 0; c < nx * nz; c++) {
      if (!da(c)) continue;
      // (the lowest place in a column with room for somebody over it: what is below that is in the way, a roof is not. A floor that lies on beams is as high as its boards)
      const frei = h => !W.mat(c, h + 0.24, h + 1.45),
        s = W.A[c].find(frei) ?? hoch,
        b = eben.findLast(e => e > s - 0.03 && W.A[c].some(h => abs(h - e) < 0.026) && frei(e));
      // (in millimetres. Nobody is stopped by a floor where he gets to on foot: with one foot on the first stair one touches the second)
      if (!b) F[c] = s - y0 > 0.27 ? 250 * ceil(4 * (min(s, hoch) - y0) - 0.1) : 0;
      else if (min(b, tiefste(c) + 0.26) - y0 > 0.29) P[c] = round((min(b, tiefste(c) + 0.26) - 0.02 - y0) * 1000);
      if (H[c] > y0 + 0.05) B[c] = welche(H[c]);
    }
    // (up to the wall, where nobody has the room to stand)
    for (let q = 0; q < 7; q++) {
      const V = B.slice();
      for (let c = nx; c < nx * nz - nx; c++) {
        if (V[c] || !da(c, 0)) continue;
        const e = V[c - 1] || V[c + 1] || V[c - nx] || V[c + nx];
        if (e && W.A[c].some(h => abs(h - eben[e - 1]) < 0.03)) B[c] = e;
      }
    }
    // (rectangles of cells n times as large: where a railing runs across or a roof is round there would be hundreds)
    const recht = (A, n, wert, wie = max) => {
        const [bx, bz] = [ceil(nx / n), ceil(nz / n)],
          G = new Int16Array(bx * bz).fill(wie === max ? 0 : 32767);
        for (let c = 0; c < nx * nz; c++) {
          const q = floor(((c / nx) | 0) / n) * bx + floor((c % nx) / n);
          G[q] = wie(G[q], A[c]);
        }
        return rechtecke(G, bx, bz).map(q => [R.o[0] + q.i * n * R.v, R.o[0] + (q.i + q.b) * n * R.v, R.o[2] + q.k * n * R.v, R.o[2] + (q.k + q.t) * n * R.v, wert(q.a)]); // prettier-ignore
      },
      // (… as long as one still gets wherever one got before)
      offen = L => {
        const zu = new Uint8Array(nx * nz),
          r = BAUORTE.LEIB.r;
        for (let c = 0; c < nx * nz; c++) {
          if (H[c] !== H[c]) continue;
          const [x, z] = ort(R, c);
          zu[c] = L.some(f => f[4] > H[c] + 0.25 && hypot(x - grenze(x, f[0], f[1]), z - grenze(z, f[2], f[3])) < r) ? 0 : 1; // prettier-ignore
        }
        const S = [0],
          da = new Uint8Array(nx * nz);
        da[0] = 1;
        let [n, m] = [0, 0];
        while (S.length) {
          const c = S.pop();
          for (const d of [c % nx ? c - 1 : -1, c % nx < nx - 1 ? c + 1 : -1, c - nx, c + nx])
            if (d >= 0 && d < nx * nz && !da[d] && zu[d] && abs(H[d] - H[c]) < 0.43) ((da[d] = 1), S.push(d));
        }
        for (let c = 0; c < nx * nz; c++) if (H[c] === H[c] && dach(W, c, H[c])) (m++, (n += da[c]));
        return n > 0.8 * m;
      };
    const hoeher = a => y0 + a / 1000,
      sockel = recht(P, 2, hoeher, min);
    let fest = recht(F, 1, hoeher),
      boeden = recht(B, 1, a => eben[a - 1]);
    if (fest.length > 40) {
      const g = recht(F, 2, hoeher);
      if (offen([...g, ...sockel])) fest = g;
    }
    for (const n of [2, 4]) if (boeden.length > 24) boeden = recht(B, n, a => eben[a - 1]);
    fest = [...fest, ...sockel];
    return { fest, boeden };
  }

  // ---------------- cutting it open ----------------
  // the points of a body collected anew: whole ones of it, and new ones between them      (st, when it has such: which piece of the plan its points belong to, bau_form.js)
  const FELD = [
    ['pos', 3],
    ['nor', 3],
    ['uv', 2],
    ['far', 3],
  ];
  const leer = (mat, teil, st) => ({ mat, ...(teil ? { teil } : {}), pos: [], nor: [], uv: [], far: [], idx: [], ...(st ? { st: [] } : {}) }); // prettier-ignore
  // V: a point: [x, y, z, nx, ny, nz, u, v, r, g, b]
  function punkt(Z, V, wer) {
    const i = Z.pos.length / 3;
    let o = 0;
    for (const [f, n] of FELD) for (let e = 0; e < n; e++) Z[f].push(V[o++]);
    if (Z.st) {
      const l = Z.st.length;
      if (l && Z.st[l - 3] === wer && Z.st[l - 2] + Z.st[l - 1] === i) Z.st[l - 1]++;
      else Z.st.push(wer, i, 1);
    }
    return i;
  }
  function faecher(Z, P, wer) {
    const I = P.map(V => punkt(Z, V, wer));
    for (let i = 2; i < I.length; i++) Z.idx.push(I[0], I[i - 1], I[i]);
  }
  // what of a body lies in an opening s { c, u, n, b, y0, y1, n0, n1 } is taken out of it → [what stays, what was in it], or null: nothing of it lies there
  function schneide(t, s) {
    const n = t.pos.length / 3,
      Q = new Float32Array(n * 3),
      G = [
        [0, -s.b / 2, 1],
        [0, s.b / 2, -1],
        [1, s.y0, 1],
        [1, s.y1, -1],
        [2, s.n0, 1],
        [2, s.n1, -1],
      ];
    for (let i = 0; i < n; i++) {
      const [x, z] = [t.pos[i * 3] - s.c[0], t.pos[i * 3 + 2] - s.c[1]];
      Q[i * 3] = x * s.u[0] + z * s.u[1];
      Q[i * 3 + 1] = t.pos[i * 3 + 1];
      Q[i * 3 + 2] = x * s.n[0] + z * s.n[1];
    }
    const trifft = k => G.every(([e, g, v]) => [0, 1, 2].some(q => (Q[t.idx[k + q] * 3 + e] - g) * v > 1e-5)),
      T = [];
    for (let k = 0; k < t.idx.length; k += 3) if (trifft(k)) T.push(k);
    if (!T.length) return null;
    const wer = i => {
        for (let q = 0; t.st && q < t.st.length; q += 3) if (i >= t.st[q + 1] && i < t.st[q + 1] + t.st[q + 2]) return t.st[q]; // prettier-ignore
        return 0;
      },
      ganz = i => FELD.flatMap(([f, m]) => Array.from({ length: m }, (_, e) => t[f][i * m + e])),
      drin = leer(t.mat, s.teil, t.st),
      neu = leer(t.mat, t.teil, t.st),
      heil = [];
    let etwas = false;
    const C = new Set(T);
    for (let k = 0; k < t.idx.length; k += 3) {
      if (!C.has(k)) {
        heil.push(t.idx[k], t.idx[k + 1], t.idx[k + 2]);
        continue;
      }
      let P = [0, 1, 2].map(q => (i => ({ V: ganz(i), Q: [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]] }))(t.idx[k + q]));
      const weg = [];
      for (const [e, g, v] of G) {
        const [A, B] = [[], []];
        for (let i = 0; i < P.length; i++) {
          const [p, q] = [P[i], P[(i + 1) % P.length]],
            [a, b] = [(p.Q[e] - g) * v, (q.Q[e] - g) * v];
          (a >= 0 ? A : B).push(p);
          if (a >= 0 === b >= 0) continue;
          const w = a / (a - b),
            m = { V: p.V.map((x, j) => x + (q.V[j] - x) * w), Q: p.Q.map((x, j) => x + (q.Q[j] - x) * w) };
          A.push(m);
          B.push(m);
        }
        if (B.length > 2) weg.push(B);
        P = A;
        if (P.length < 3) break;
      }
      if (P.length < 3) {
        heil.push(t.idx[k], t.idx[k + 1], t.idx[k + 2]);
        continue;
      }
      etwas = true;
      const w = wer(t.idx[k]);
      for (const B of weg) faecher(neu, B.map(q => q.V), w); // prettier-ignore
      faecher(drin, P.map(q => q.V), w); // prettier-ignore
    }
    if (!etwas) return null;
    return [dazu({ ...t, idx: Uint32Array.from(heil) }, neu), drin];
  }
  // one body after the other in one
  function dazu(t, z) {
    if (!z.pos.length) return t;
    const n = t.pos.length / 3,
      zwei = (F, a, b) => {
        const r = new F(a.length + b.length);
        r.set(a);
        r.set(b, a.length);
        return r;
      };
    for (const [f] of FELD) t[f] = zwei(Float32Array, t[f], z[f]);
    t.idx = zwei(Uint32Array, t.idx, z.idx.map(i => i + n)); // prettier-ignore
    if (t.st) t.st = zwei(Uint32Array, t.st, z.st.map((v, i) => (i % 3 === 1 ? v + n : v))); // prettier-ignore
    return t;
  }
  // a board in the frame of an opening: from … to along it, up and out      hell: how bright
  function brett(Z, f, [a0, a1], [y0, y1], [n0, n1], wer, hell = 1) {
    const S = [
        [a0, a1],
        [y0, y1],
        [n0, n1],
      ],
      lang = [0, 1, 2].sort((p, q) => S[q][1] - S[q][0] - (S[p][1] - S[p][0]))[0],
      ACHSE = [
        [f.u[0], 0, f.u[1]],
        [0, 1, 0],
        [f.n[0], 0, f.n[1]],
      ];
    for (let e = 0; e < 3; e++)
      for (const o of [0, 1]) {
        const [p, q] = o ? [(e + 1) % 3, (e + 2) % 3] : [(e + 2) % 3, (e + 1) % 3],
          s = o ? 1 : -1,
          [uu, vv] = q === lang ? [p, q] : [q, p];
        faecher(Z, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, k]) => {
          const L = [0, 0, 0];
          L[e] = S[e][o];
          L[p] = S[p][i];
          L[q] = S[q][k];
          return [f.c[0] + L[0] * f.u[0] + L[2] * f.n[0], L[1], f.c[1] + L[0] * f.u[1] + L[2] * f.n[1], ...ACHSE[e].map(v => v * s), L[uu] + 0.31 * e, L[vv], hell, hell, hell]; // prettier-ignore
        }), wer); // prettier-ignore
      }
  }
  // everything that is done to a built body: see above
  function mach(plan, E, H) {
    const mit = E.L.some(t => t.st),
      NEU = new Map(),
      her = (mat, teil = '') => NEU.get(mat + '\n' + teil) || NEU.set(mat + '\n' + teil, leer(mat, teil, mit)).get(mat + '\n' + teil); // prettier-ignore
    for (const i of H.haut) haut(i, her);
    const fertig = () => {
      for (const z of NEU.values()) {
        const t = E.L.find(t => t.mat === z.mat && (t.teil || '') === (z.teil || ''));
        if (t) dazu(t, z);
        else if (z.pos.length) E.L.push(dazu({ ...leer(z.mat, z.teil, mit), pos: new Float32Array(0), nor: new Float32Array(0), uv: new Float32Array(0), far: new Float32Array(0), idx: new Uint32Array(0), ...(mit ? { st: new Uint32Array(0) } : {}) }, z)); // prettier-ignore
      }
      NEU.clear();
    };
    fertig();
    for (const s of H.schnitte) {
      // (what grows and what hangs before it is not cut, and of a window's panes nothing)
      for (const [i, t] of E.L.entries()) {
        if (t.teil || /^·k?$/.test(t.mat) || (s.nur && !s.nur.has(t.mat))) continue;
        const r = schneide(t, s);
        if (!r) continue;
        E.L[i] = r[0];
        if (s.teil) for (const [k, z] of [[her(t.mat, s.teil), r[1]]]) (n => (FELD.forEach(([f]) => k[f].push(...z[f])), k.idx.push(...z.idx.map(i => i + n)), k.st && k.st.push(...z.st.map((v, i) => (i % 3 === 1 ? v + n : v)))))(k.pos.length / 3); // prettier-ignore
      }
      // the edges of the hole: boards along them, as deep as the wall; of a leaf that was part of the wall, its own edges too
      const { w } = s;
      if (w && !w.glas && w.n1 - w.n0 > 0.008) {
        const Z = her(w.mat),
          [l, d, p] = [s.b / 2, 0.012, w.W[0].i],
          // (a little beyond both its faces, or two boards lie in one plane)
          t = [w.n0 - 0.004, w.n1 + 0.003];
        for (const v of [-1, 1]) brett(Z, s, v < 0 ? [-l - d, -l] : [l, l + d], [s.y0, s.y1], t, p, 0.8);
        brett(Z, s, [-l - d, l + d], [s.y1, s.y1 + d], t, p, 0.7);
        if (!s.tuer || s.y0 > H.boden + 0.03) brett(Z, s, [-l - d, l + d], [s.y0 - d, s.y0], t, p, 0.9);
      }
      if (s.teil && !s.tor) {
        // (a pane cut out of a larger one gets a frame like the posts beside it)
        const Z = her(w.glas ? s.pfosten : w.mat, s.teil),
          [l, p] = [s.b / 2 - 0.003, w.W[0].i],
          [d, t] = w.glas ? [0.03, [w.n0 - 0.012, w.n1 + 0.012]] : [0.006, [w.n0 + 0.002, w.n1 - 0.002]];
        for (const v of [-1, 1]) brett(Z, s, v < 0 ? [-l, -l + d] : [l - d, l], [s.y0 + 0.004, s.y1 - 0.004], t, p, 0.85); // prettier-ignore
        for (const v of [s.y0 + 0.004, s.y1 - 0.004 - d]) brett(Z, s, [-l + d, l - d], [v, v + d], t, p, 0.85);
      }
      fertig();
    }
    E.dreiecke = E.L.reduce((n, t) => n + t.idx.length / 3, 0);
    return H.mats || {};
  }

  // ---------------- its inside ----------------
  // the nearest thing one sees from a point along d: { t: how far, vorn: one sees its right side }, or null
  function blicke(K) {
    const T = [];
    for (const k of K.K)
      if (k.art !== 'plant')
        for (let i = 0; i < k.T.length; i += 9) {
          const a = k.T.slice(i, i + 3),
            [p, q] = [3, 6].map(o => [0, 1, 2].map(e => k.T[i + o + e] - a[e]));
          T.push([a, p, q]);
        }
    return (o, d, weit = 14) => {
      let best = null;
      for (const [a, p, q] of T) {
        const h = [d[1] * q[2] - d[2] * q[1], d[2] * q[0] - d[0] * q[2], d[0] * q[1] - d[1] * q[0]],
          det = p[0] * h[0] + p[1] * h[1] + p[2] * h[2];
        if (abs(det) < 1e-10) continue;
        const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]],
          u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
        if (u < 0 || u > 1) continue;
        const g = [s[1] * p[2] - s[2] * p[1], s[2] * p[0] - s[0] * p[2], s[0] * p[1] - s[1] * p[0]],
          v = (d[0] * g[0] + d[1] * g[1] + d[2] * g[2]) / det;
        if (v < 0 || u + v > 1) continue;
        const t = (q[0] * g[0] + q[1] * g[1] + q[2] * g[2]) / det;
        if (t > 1e-4 && t < weit && (!best || t < best.t)) best = { t, vorn: det > 0 };
      }
      return best;
    };
  }
  // What one would see of a house from inside, and what is missing there: the walls of a block have no inner side, a hut on the lawn has no floor.
  // → { ring: its outline [[x, z, how high the ceiling is there] …], m: a place in its middle and the ceiling over it, h: its floor, waende, boden: lay one, or null }, or null: it is all there
  function innen(K, R, z, f) {
    const sieht = blicke(K),
      P = z.Q.map(c => ort(R, c)),
      s = [0, 1].map(e => P.reduce((n, p) => n + p[e], 0) / P.length),
      m = P.reduce((a, p) => (hypot(p[0] - s[0], p[1] - s[1]) < hypot(a[0] - s[0], a[1] - s[1]) ? p : a)),
      J = Array.from({ length: 9 }, (_, i) => P[floor((i * (P.length - 1)) / 8)]),
      N = 32,
      strahl = (x, y, [a, b]) => sieht([m[0], z.h + y, m[1]], [f.u[0] * a + f.n[0] * b, 0, f.u[1] * a + f.n[1] * b]), // prettier-ignore
      B = Array.from({ length: N }, (_, i) => strahl(0, 1.1, [cos((2 * PI * i) / N), sin((2 * PI * i) / N)])),
      waende = B.filter(q => !q || !q.vorn).length > 0.35 * N,
      unten = J.filter(p => (q => q && q.vorn && abs(q.t - 0.7) < 0.1)(sieht([p[0], z.h + 0.7, p[1]], [0, -1, 0], 1))),
      boden = unten.length < 5;
    if (!waende && !boden) return null;
    const e = waende ? 0.05 : 0.004,
      // (a house has corners where its walls meet: seen from the middle each side is as far as it is straight ahead)
      [r, l, v, h] = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => min(...[0.35, 1.1, 1.7].map(y => (q => (q ? q.t : 14))(strahl(0, y, d))))), // prettier-ignore
      soll = w => min(...[[cos(w), r, l], [sin(w), v, h]].map(([d, p, q]) => (abs(d) < 1e-6 ? 99 : (d > 0 ? p : q) / abs(d)))), // prettier-ignore
      eckig = B.filter((q, i) => q && abs(q.t - soll((2 * PI * i) / N)) < 0.1 + 0.06 * q.t).length > 0.7 * N,
      E = eckig
        ? [[r - e, v - e], [-l + e, v - e], [-l + e, -h + e], [r - e, -h + e]] // prettier-ignore
        : B.map((q, i) => ((w, t) => [cos(w) * t, sin(w) * t])((2 * PI * i) / N, (q ? q.t : 2) - e)),
      ring = [];
    if (max(r, l, v, h) > 13) return null;
    const oben = (a, b) => {
      const q = sieht([m[0] + f.u[0] * a + f.n[0] * b, z.h + 1, m[1] + f.u[1] * a + f.n[1] * b], [0, 1, 0], 8);
      return z.h + 1 + (q ? q.t : 1.4) - 0.04;
    };
    for (const [i, p] of E.entries()) {
      const q = E[(i + 1) % E.length],
        n = eckig ? max(1, ceil(hypot(q[0] - p[0], q[1] - p[1]) / 0.5)) : 1;
      for (let k = 0; k < n; k++) {
        const [a, b] = [0, 1].map(c => p[c] + ((q[c] - p[c]) * k) / n);
        ring.push([m[0] + f.u[0] * a + f.n[0] * b, m[1] + f.u[1] * a + f.n[1] * b, oben(a * 0.985, b * 0.985)]);
      }
    }
    const gross = K.K.filter(k => k.T.length && k.art !== 'plant').sort((p, q) => (q.box[3] - q.box[0]) * (q.box[4] - q.box[1]) * (q.box[5] - q.box[2]) - (p.box[3] - p.box[0]) * (p.box[4] - p.box[1]) * (p.box[5] - p.box[2]))[0]; // prettier-ignore
    return {
      z,
      ring,
      m: [...m, oben(0, 0)],
      h: z.h,
      waende,
      boden: boden ? z.h + 0.06 : null,
      wer: gross.i,
      art: gross.art,
    };
  }
  const inRing = (ring, x, z) => {
    let d = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [p, q] = [ring[i], ring[j]];
      if (p[1] > z !== q[1] > z && x < ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]) + p[0]) d = !d;
    }
    return d;
  };
  const STOFF = {
    '·innen': { kind: 'wood', color: 'dcc39a', pattern: 'boards', joint: [0.12, 2.4] },
    '·wand': { kind: 'paint', color: 'ece8de' },
    '·boden': { kind: 'wood', color: 'ab8a62', pattern: 'planks', joint: [2.4, 0.13], worn: 0.15 },
  };
  function haut(I, her) {
    const { ring, m, h } = I,
      n = ring.length,
      innenseite = /wood|straw|wicker|paint|cloth/.test(I.art) ? '·innen' : '·wand',
      punkt3 = (p, y, N, u, v, c) => [p[0], y, p[1], ...N, u, v, c, c, c];
    let weg = 0;
    for (let i = 0; i < n; i++) {
      const [p, q] = [ring[i], ring[(i + 1) % n]],
        l = hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 1e-4) continue;
      // (inwards: the ring runs the way x turns to z seen from above, or the other way)
      let N = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l];
      const vorn = N[0] * (m[0] - p[0]) + N[2] * (m[1] - p[1]) > 0;
      if (!vorn) N = N.map(v => -v);
      if (I.waende) {
        // (darker at the foot and under the ceiling, as corners are)
        const Y = [h, h + 0.35, max(h + 0.5, min(p[2], q[2]) - 0.35)];
        for (let k = 0; k < 3; k++) {
          const a = [punkt3(p, Y[k], N, weg, Y[k], [0.74, 0.92, 0.94][k]), punkt3(q, Y[k], N, weg + l, Y[k], [0.74, 0.92, 0.94][k])], // prettier-ignore
            o = k < 2 ? [Y[k + 1], Y[k + 1]] : [p[2], q[2]],
            b = [punkt3(q, o[1], N, weg + l, o[1], [0.92, 0.94, 0.76][k]), punkt3(p, o[0], N, weg, o[0], [0.92, 0.94, 0.76][k])]; // prettier-ignore
          faecher(her(innenseite), vorn ? [a[1], a[0], b[1], b[0]] : [...a, ...b], I.wer);
        }
        const c = [[p, p[2]], [q, q[2]], [m, m[2]]], // prettier-ignore
          k = [[0, 1, 2].map(e => [c[1][0][0] - c[0][0][0], c[1][1] - c[0][1], c[1][0][1] - c[0][0][1]][e]), [0, 1, 2].map(e => [c[2][0][0] - c[0][0][0], c[2][1] - c[0][1], c[2][0][1] - c[0][0][1]][e])], // prettier-ignore
          x = [k[0][1] * k[1][2] - k[0][2] * k[1][1], k[0][2] * k[1][0] - k[0][0] * k[1][2], k[0][0] * k[1][1] - k[0][1] * k[1][0]], // prettier-ignore
          g = hypot(...x) || 1,
          D = x.map(v => (x[1] > 0 ? -v : v) / g),
          T = c.map(([w, y], j) => punkt3(w, y, D, w[0], w[1], j < 2 ? 0.74 : 0.95));
        faecher(her(innenseite), x[1] > 0 ? [T[1], T[0], T[2]] : T, I.wer);
      }
      if (I.boden !== null) {
        const T = [p, q, m].map((w, j) => punkt3(w, I.boden, [0, 1, 0], w[0], w[1], j < 2 ? 0.78 : 1)),
          r = (q[1] - p[1]) * (m[0] - p[0]) - (q[0] - p[0]) * (m[1] - p[1]);
        faecher(her('·boden'), r > 0 ? T : [T[1], T[0], T[2]], I.wer);
      }
      weg += l;
    }
  }
  // the panes behind which a wall goes on: nobody could look out of them
  function fenster(K, R, z, T, zu) {
    const L = [];
    for (const k of K.K) {
      if (!k.T.length || k.art !== 'glass') continue;
      const f0 = { ...flach([k]), B: { griff: 0, baender: [0, 0] } };
      if (f0.n1 - f0.n0 > 0.09 || f0.b < 0.22 || f0.y1 - f0.y0 < 0.22 || T.some(t => t.an.has(k) || ueber(t, f0) > 0.3)) continue; // prettier-ignore
      const q = zimmer(R, [z], f0, 9);
      if (!q || L.length > 11) continue;
      const f = q.vorn ? f0 : gedreht(f0),
        w = wand(K, f, new Set(K.K.filter(o => /glass|cloth|leaves|water|glow/.test(o.art))));
      if (!w && !zu) continue;
      const W = w || { n0: f.n0, n1: f.n1, mat: '·innen', W: [k] },
        nur = new Set([...(w ? w.W.map(o => o.s.mat) : []), '·innen', '·wand']);
      // (through the boards of the inside too)
      L.push({ ...f, b: f.b - 0.02, y0: f.y0 + 0.01, y1: f.y1 - 0.01, n0: W.n0 - (zu ? 0.08 : 0.003), n1: W.n1 + 0.003, w: { ...W, n0: W.n0 - (zu ? 0.05 : 0) }, nur, teil: '' }); // prettier-ignore
    }
    return L;
  }

  // ---------------- all of it ----------------
  function sieh(plan, K, R) {
    if (K.box[4] - K.box[1] < 0.12) return null;
    const W = wege(R),
      H0 = gang(R, W, 0.28),
      niedrig = K.box[4] - K.box[1] < 1.85,
      Z = niedrig ? [] : zu(R, W, H0);
    let T = Z.length ? tueren(plan, K, R, Z) : [],
      [Ro, Wo, H, boden] = [R, W, H0, null],
      I = [];
    if (!T.length) T = tore(plan, K, R, H0);
    else
      for (const z of new Set(T.map(t => t.z))) {
        const i = innen(
          K,
          R,
          z,
          T.find(t => t.z === z)
        );
        if (!i) continue;
        I.push(i);
        if (i.boden === null) continue;
        boden = boden || [];
        for (let c = 0; c < H0.length; c++) if (inRing(i.ring, ...ort(R, c))) boden.push([c, i.boden]);
      }
    for (let runde = 0; runde < 4 && T.length; runde++) {
      Ro = auf(R, T, boden);
      Wo = wege(Ro);
      H = gang(Ro, Wo, 0.28);
      const drin = h => t => t.z.Q.some(c => h[c] === h[c]);
      if (T.every(drin(H))) break;
      const H2 = gang(Ro, Wo);
      if (T.filter(drin(H2)).length > T.filter(drin(H)).length) H = H2;
      const weg = T.filter(t => !drin(H)(t));
      if (!weg.length) break;
      // (no stairs in the plan: one steps up before the door)
      const hoeher = weg.filter(t => !t.tritt && t.z.h - R.box[1] > 0.4);
      if (hoeher.length) for (const t of hoeher) t.tritt = ceil((t.z.h - R.box[1]) / 0.27) - 1;
      else T = T.filter(t => !weg.includes(t));
    }
    if (!T.length) [Ro, Wo, H, I] = [R, W, H0, []];
    let [drin, unter, hoch, oben] = [0, 0, 3, 0];
    for (let c = 0; c < H.length; c++) {
      if (H[c] !== H[c]) continue;
      const [x, z] = ort(R, c);
      if (x < K.box[0] || x > K.box[3] || z < K.box[2] || z > K.box[5]) continue;
      drin++;
      if (H[c] > R.box[1] + 0.1) oben++;
      if (!dach(Wo, c, H[c])) continue;
      unter++;
      while (hoch > 1.75 && Wo.mat(c, H[c] + 1.5, H[c] + hoch)) hoch -= R.v;
    }
    const q = R.v * R.v,
      grund = (K.box[3] - K.box[0]) * (K.box[5] - K.box[2]);
    // (a block stays one: a cupboard, a stove, a house without a door)
    if (!T.length && (niedrig ? oben * q < 0.35 : drin * q < 0.2 || drin * q < 0.25 * grund)) return null;
    const wer = new Map(T.flatMap(t => [...t.an].map(k => [k.i, t.teil]))),
      // (how deep the hole goes: through the wall and the boards inside)
      tief = I.some(i => i.waende) ? 0.05 : 0,
      schnitte = T.filter(t => t.w).map(t => ({ ...t, teil: t.wand ? t.teil : '', tuer: true, b: t.b, n0: min(t.w.n0, t.w.massiv ? -0.02 : 0) - tief - 0.004, n1: t.w.n1 + 0.004, w: { ...t.w, n0: t.w.n0 - tief } })); // prettier-ignore
    for (const z of new Set(T.filter(t => t.z.q).map(t => t.z))) schnitte.push(...fenster(K, R, z, T, tief > 0));
    return {
      T,
      R: Ro,
      W: Wo,
      H,
      haut: I,
      schnitte,
      boden: T.length ? ((I.find(i => i.z === T[0].z) || {}).boden ?? T[0].z.h) : 0,
      mats: I.length ? STOFF : {},
      trenne: (_, i) => wer.get(i) || '',
      gang: {
        ...bahn(Ro, Wo, H),
        innen: unter * q,
        hoch: max(1.74, hoch),
        // (whoever knows what kind of thing it is decides whether it is meant to be a gate, or to be stood on: bau_tun.js)
        ...(T.length && T.every(t => t.tor) ? { tor: true } : {}),
        ...(!T.length && niedrig ? { flach: true } : {}),
        tueren: T.map(t => {
          const o = t.aus ? max(t.n1, t.wand ? t.w.n1 : -9) : min(t.n0, t.wand ? t.w.n0 : 9),
            r = t.seite * (t.b / 2),
            v = t.aus ? 1 : -1;
          return { teil: t.teil, x: t.c[0] + t.u[0] * r + t.n[0] * o, z: t.c[1] + t.u[1] * r + t.n[1] * o, a: t.u.map(q => q * -t.seite), b: t.b, y0: t.y0, y1: t.y1, nach: t.n.map(q => q * v), ...(t.schiebt ? { schiebt: t.schiebt * -t.seite } : {}) }; // prettier-ignore
        }),
      },
    };
  }
  return { sieh, mach, kandidaten, wand, drauf };
})();
