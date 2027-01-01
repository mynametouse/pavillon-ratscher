// ===================== planer: where on a thing out of a picture something can be done (BAUORTE, pure) =====================
// Falko, 1.1.2027 (F23): „finde auch einen weg aus bildern erstellte objekte interaktionsfähig und gebäude begehbar zu machen“. A building plan (bau_plan.js) says what a thing is made of, and
// if its author was asked for it also what one does with it (plan.use). Here that is checked against what really stands there – a seat is where a level face is, with air above it –, and where a
// plan says nothing of it (older ones, our own patterns, the answer of a chat) it is looked for in the parts. Which of it counts for which kind of thing: bau_tun.js.
//   BAUORTE.tut(plan) → { mass, gefragt: its author was asked, sitze, lichter, feuer, wasser, mitte }      worked out beside the page (grund/lazy/bauen.js), in the thing's own frame as the
//     library has it (gg/gg_dinge_daten.js): x across, y deep with the front at +y, z up, the origin on the ground under its middle; metres
//     sitze: [{ at: [x, y, z], yaw: where one looks (degrees clockwise from its front, from above), breit, tief, lehne: how much of a back it has, weich, liegt: room enough to lie }]
//     lichter: [{ at, r, h, farbe }]      feuer: [{ at: its foot, r, h }]      wasser: { at, liter }      mitte: the highest level face in its middle
//     gang: one can walk into it or through it (bau_haus.js sieh, H): { fest: [[x0, x1, y0, y1, top] …] what stops one, boeden: [[x0, x1, y0, y1, height] …] what one stands on,
//       tueren: [{ teil: the name of its leaf's bodies, at: the foot of its hinge, a: along the leaf, nach: where it opens to, b: broad, h: high, schiebt: so far along a }],
//       innen: m² under its roof, hoch: how high it is where it is lowest, tor: it is a gate if it is anything, flach: one can stand on it }
import { BAUFORM } from './bau_form.js';
import { BAUPLAN } from './bau_plan.js';
export const BAUORTE = (() => {
  const { abs, max, min, round, floor, ceil, hypot, atan2, PI } = Math;
  // ---------------- its pieces as bodies ----------------
  // a coarse build, every piece by itself: [{ s: the piece (BAUPLAN.stuecke), T: its triangles, nine numbers each, box }]      what grows is left out: nobody sits on leaves, and one walks through them
  function koerper(plan) {
    const S = BAUPLAN.stuecke(plan),
      E = BAUFORM.baue(plan, { grob: true, schatten: false, nur: s => s.is !== 'plant', trenne: (_, i) => i }),
      K = S.map((s, i) => ({ s, i, T: [], box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], art: s.is === 'plant' ? 'plant' : (plan.mats[s.mat] || {}).kind || 'wood' })); // prettier-ignore
    for (const t of E.L) {
      const k = K[+t.teil || 0];
      for (const i of t.idx) for (let e = 0; e < 3; e++) k.T.push(t.pos[i * 3 + e]);
    }
    for (const k of K)
      for (let i = 0; i < k.T.length; i++) {
        k.box[i % 3] = min(k.box[i % 3], k.T[i]);
        k.box[3 + (i % 3)] = max(k.box[3 + (i % 3)], k.T[i]);
      }
    return { K, box: E.box };
  }
  // ---------------- the room it takes, in small cells ----------------
  // M: what has matter in it (its faces, a hollow body is hollow)      auf: per column the level faces that look up, [height, material kind] from below
  const RAND = 12; // (so many cells of free ground all round)
  function raster({ K, box }, ohne = null) {
    const v = min(0.1, max(0.04, max(box[3] - box[0], box[5] - box[2], box[4] - box[1]) / 130)),
      o = [box[0] - RAND * v, box[1], box[2] - RAND * v],
      n = [
        ceil((box[3] - box[0]) / v) + 2 * RAND,
        ceil((box[4] - box[1]) / v) + 2,
        ceil((box[5] - box[2]) / v) + 2 * RAND,
      ],
      M = new Uint8Array(n[0] * n[1] * n[2]),
      auf = Array.from({ length: n[0] * n[2] }, () => null),
      R = { v, o, n, M, auf, box };
    for (const k of K) {
      if (k.art === 'plant' || (ohne && ohne.has(k.i))) continue;
      const T = k.T;
      for (let t = 0; t < T.length; t += 9) {
        const a = [T[t], T[t + 1], T[t + 2]],
          u = [T[t + 3] - a[0], T[t + 4] - a[1], T[t + 5] - a[2]],
          w = [T[t + 6] - a[0], T[t + 7] - a[1], T[t + 8] - a[2]],
          nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
          f = hypot(...nn);
        if (f < 1e-10) continue;
        const eben = nn[1] / f > 0.8,
          l = max(hypot(...u), hypot(...w), hypot(u[0] - w[0], u[1] - w[1], u[2] - w[2])),
          m = min(400, ceil(l / (v * 0.9)));
        for (let p = 0; p <= m; p++)
          for (let q = 0; q <= m - p; q++) {
            const x = a[0] + (u[0] * p + w[0] * q) / m,
              y = a[1] + (u[1] * p + w[1] * q) / m,
              z = a[2] + (u[2] * p + w[2] * q) / m,
              i = floor((x - o[0]) / v),
              j = floor((y - o[1]) / v),
              c = floor((z - o[2]) / v) * n[0] + i;
            M[j * n[0] * n[2] + c] = 1;
            if (!eben) continue;
            const L = (auf[c] = auf[c] || []),
              da = L.find(h => abs(h[0] - y) < 0.022);
            if (!da) L.push([y, k.art]);
            else if (y > da[0]) ((da[0] = y), (da[1] = k.art));
          }
      }
    }
    for (const L of auf) if (L) L.sort((a, b) => a[0] - b[0]);
    return R;
  }
  const voll = (R, i, j, k) =>
      i < 0 || j < 0 || k < 0 || i >= R.n[0] || j >= R.n[1] || k >= R.n[2] ? 0 : R.M[(j * R.n[2] + k) * R.n[0] + i],
    // is there anything over this cell between these two heights
    frei = (R, i, k, von, bis) => {
      for (let j = max(0, floor((von - R.o[1]) / R.v)); j < min(R.n[1], (bis - R.o[1]) / R.v); j++) if (voll(R, i, j, k)) return false; // prettier-ignore
      return true;
    };
  // ---------------- where one could sit ----------------
  // some cells that hang together, as the largest rectangles that lie in them; what fills its own rectangle well enough stays as it is
  function gerades(Q, nx, v) {
    const X = Q.map(c => c % nx),
      Z = Q.map(c => (c / nx) | 0),
      [x0, z0] = [X.reduce((a, b) => min(a, b)), Z.reduce((a, b) => min(a, b))],
      [b, t] = [X.reduce((a, b) => max(a, b)) - x0 + 1, Z.reduce((a, b) => max(a, b)) - z0 + 1];
    if (Q.length > 0.5 * b * t) return [Q];
    const A = new Uint8Array(b * t),
      L = [];
    for (let i = 0; i < Q.length; i++) A[(Z[i] - z0) * b + X[i] - x0] = 1;
    while (L.length < 4) {
      const H = new Int32Array(b); // (how many cells there are above each other up to this row)
      let g = null;
      for (let k = 0; k < t; k++) {
        for (let i = 0; i < b; i++) H[i] = A[k * b + i] ? H[i] + 1 : 0;
        for (let i = 0; i < b; i++)
          for (let j = i, h = H[i]; j < b && h; j++) {
            h = min(h, H[j]);
            if (!g || h * (j - i + 1) > g.q) g = { q: h * (j - i + 1), i, j, k, h };
          }
      }
      if (!g || g.q * v * v < 0.12 || min(g.j - g.i + 1, g.h) * v < 0.24) break;
      const q = [];
      for (let k = g.k - g.h + 1; k <= g.k; k++)
        for (let i = g.i; i <= g.j; i++) {
          A[k * b + i] = 0;
          q.push((k + z0) * nx + i + x0);
        }
      L.push(q);
    }
    return L.length ? L : [Q];
  }
  // a level face, as high as a seat, air above it. Slats lie apart: a gap as narrow as that belongs to it
  const HOCH = [0.26, 0.68],
    LUFT = 0.72;
  function flaechen(R, unten = null) {
    const [nx, , nz] = R.n,
      H = new Float32Array(nx * nz).fill(NaN),
      A = new Array(nx * nz);
    for (let c = 0; c < nx * nz; c++) {
      const L = R.auf[c];
      if (!L) continue;
      const i = c % nx,
        k = (c / nx) | 0;
      // (the highest one that has air above: on the cushion, not on the board below it)
      for (let q = L.length - 1; q >= 0; q--) {
        const h = L[q][0] - (unten ? unten[c] : R.box[1]);
        if (h < HOCH[0] || h > HOCH[1] || !frei(R, i, k, L[q][0] + 0.09, L[q][0] + LUFT)) continue;
        H[c] = L[q][0];
        A[c] = L[q][1];
        break;
      }
    }
    const weit = ceil(0.055 / R.v),
      Z = H.slice();
    for (let c = 0; c < nx * nz; c++) {
      if (H[c] === H[c]) continue;
      const i = c % nx,
        k = (c / nx) | 0;
      for (const [s, n, p] of [
        [1, nx, i],
        [nx, nz, k],
      ]) {
        let [a, b] = [NaN, NaN];
        for (let e = 1; e <= weit; e++) {
          if (a !== a && p - e >= 0) a = H[c - e * s];
          if (b !== b && p + e < n) b = H[c + e * s];
        }
        if (abs(a - b) < 0.04 && frei(R, i, k, a + 0.09, a + LUFT)) Z[c] = (a + b) / 2;
      }
    }
    // what hangs together
    const da = new Uint8Array(nx * nz),
      F = [];
    for (let c0 = 0; c0 < nx * nz; c0++) {
      if (da[c0] || Z[c0] !== Z[c0]) continue;
      const S = [c0],
        Q = [];
      da[c0] = 1;
      while (S.length) {
        const c = S.pop();
        Q.push(c);
        for (const d of [c - 1, c + 1, c - nx, c + nx]) {
          if (d < 0 || d >= nx * nz || da[d] || Z[d] !== Z[d] || abs(Z[d] - Z[c]) > 0.045 || abs((d % nx) - (c % nx)) > 1) continue; // prettier-ignore
          da[d] = 1;
          S.push(d);
        }
      }
      if (Q.length * R.v * R.v < 0.075) continue;
      // (a bench that goes round a corner, a bench and the shelf beside it: as many faces as it has straight pieces)
      for (const q of gerades(Q, nx, R.v)) {
        const P = q.map(c => [R.o[0] + ((c % nx) + 0.5) * R.v, R.o[2] + (((c / nx) | 0) + 0.5) * R.v]),
          y = q.map(c => Z[c]).sort((a, b) => a - b)[q.length >> 1],
          n = {};
        for (const c of q) if (A[c]) n[A[c]] = (n[A[c]] || 0) + 1;
        F.push({ Q: q, P, y, m: [0, 1].map(e => P.reduce((s, p) => s + p[e], 0) / P.length), art: Object.entries(n).sort((a, b) => b[1] - a[1])[0][0] }); // prettier-ignore
      }
    }
    return F;
  }
  // how far it reaches along a direction: [from, to] from its middle (a cell or two that stick out do not count)
  function reicht(F, [x, z]) {
    const L = F.P.map(p => (p[0] - F.m[0]) * x + (p[1] - F.m[1]) * z).sort((a, b) => a - b),
      r = floor(L.length * 0.02);
    return [L[r], L[L.length - 1 - r]];
  }
  // where its back is: matter that stands higher than an arm rest beside or on the edge of it (no table: T, its cells). → a unit vector from its middle to there, and how much of it there is, or null
  function lehne(R, F, T) {
    const [nx, , nz] = R.n,
      S = new Set(F.Q),
      r = ceil(0.16 / R.v),
      da = new Set(),
      B = [0, 0];
    let [g, n] = [0, 0];
    for (const c of F.Q) {
      const i = c % nx,
        k = (c / nx) | 0;
      for (let b = -r; b <= r; b++)
        for (let a = -r; a <= r; a++) {
          const [x, z] = [i + a, k + b],
            d = z * nx + x;
          if (x < 0 || z < 0 || x >= nx || z >= nz || da.has(d) || a * a + b * b > r * r) continue;
          da.add(d);
          if (T.has(d) || frei(R, x, z, F.y + 0.3, F.y + (S.has(d) ? 0.5 : 0.44))) continue;
          const p = [R.o[0] + (x + 0.5) * R.v - F.m[0], R.o[2] + (z + 0.5) * R.v - F.m[1]];
          B[0] += p[0];
          B[1] += p[1];
          g += hypot(...p);
          n++;
        }
    }
    const l = hypot(...B);
    return n && l > 0.35 * g ? { r: [B[0] / l, B[1] / l], n: n * R.v } : null;
  }
  // (a quarter turn is a quarter turn: what stands nearly straight stands straight)
  const gerade = ([x, z]) => (abs(x) < 0.28 ? [0, z < 0 ? -1 : 1] : abs(z) < 0.28 ? [x < 0 ? -1 : 1, 0] : [x, z]);
  // [{ m: the middle, r: where one looks, breit, tief, c: its back edge before the middle, y, lehne, weich, voll: how much of its rectangle it fills, Q: its cells }]
  function sitzflaechen(R, unten = null) {
    const T = tische(R, unten),
      TZ = new Set(T.flatMap(t => t.Q));
    return flaechen(R, unten).map(f => {
      const L = lehne(R, f, TZ),
        // (along which of its sides is it longer? One looks across it)
        quer = () => {
          let best = null;
          for (let w = 0; w < 12; w++) {
            const a = (w * PI) / 12,
              q = gerade([Math.sin(a), Math.cos(a)]),
              [u, o] = reicht(f, q);
            if (!best || o - u < best.b - 0.02) best = { b: o - u, q };
          }
          return best.q;
        },
        fuellt = r => {
          const [[a, b], [c, d]] = [reicht(f, [r[1], -r[0]]), reicht(f, r)];
          return (f.Q.length * R.v * R.v) / ((b - a + R.v) * (d - c + R.v));
        };
      let r = L && gerade([-L.r[0], -L.r[1]]);
      if (r && fuellt(r) < 0.55) {
        // (a bench in a corner has a wall behind it and one beside it: it looks away from the one behind)
        const q = quer(),
          s = q[0] * r[0] + q[1] * r[1];
        if (abs(s) > 0.25 && fuellt(q) > 0.7) r = s < 0 ? [-q[0], -q[1]] : q;
      }
      if (!r) {
        // (no back: to the table, or else to the front)
        r = quer();
        const t = T.map(t => ({ t, d: hypot(t.m[0] - f.m[0], t.m[1] - f.m[1]) - hypot(t.b, t.t) / 2 })).filter(q => q.d < 0.75).sort((a, b) => a.d - b.d)[0], // prettier-ignore
          s = t ? (t.t.m[0] - f.m[0]) * r[0] + (t.t.m[1] - f.m[1]) * r[1] : r[1] * 10 + r[0];
        if (s < 0) r = [-r[0], -r[1]];
      }
      const [a, b] = reicht(f, [r[1], -r[0]]),
        [c, d] = reicht(f, r),
        breit = b - a + R.v,
        tief = d - c + R.v;
      // (its middle along its width, whatever sticks out on one side)
      const m = [0, 1].map(e => f.m[e] + ([r[1], -r[0]][e] * (a + b)) / 2);
      return { m, r, breit, tief, c, d, y: f.y, lehne: L ? L.n : 0, weich: /cloth|wicker|straw/.test(f.art), art: f.art, voll: (f.Q.length * R.v * R.v) / (breit * tief), Q: f.Q }; // prettier-ignore
    });
  }
  // level faces as high as a table: [{ m, b, t, Q }]
  function tische(R, unten = null) {
    const [nx, , nz] = R.n,
      da = new Uint8Array(nx * nz),
      L = [],
      fuss = c => (unten ? unten[c] : R.box[1]),
      hoch = c => ((R.auf[c] || []).find(h => h[0] - fuss(c) > 0.6 && h[0] - fuss(c) < 0.95) || [NaN])[0],
      hat = c => hoch(c) === hoch(c);
    for (let c0 = 0; c0 < nx * nz; c0++) {
      if (da[c0] || !hat(c0)) continue;
      const S = [c0],
        Q = [];
      da[c0] = 1;
      while (S.length) {
        const c = S.pop();
        Q.push(c);
        for (const d of [c - 1, c + 1, c - nx, c + nx, c - 2, c + 2, c - 2 * nx, c + 2 * nx]) if (d >= 0 && d < nx * nz && !da[d] && hat(d)) ((da[d] = 1), S.push(d)); // prettier-ignore
      }
      // (level all over: the back of a lounger leans)
      const Y = Q.map(hoch).sort((a, b) => a - b);
      if (Q.length * R.v * R.v < 0.16 || Y[floor(Y.length * 0.95)] - Y[floor(Y.length * 0.05)] > 0.05) continue;
      const X = Q.map(c => c % nx),
        Z = Q.map(c => (c / nx) | 0),
        [x0, x1, z0, z1] = [min(...X), max(...X) + 1, min(...Z), max(...Z) + 1];
      if (Q.length < 0.45 * (x1 - x0) * (z1 - z0) || min(x1 - x0, z1 - z0) * R.v < 0.35) continue;
      L.push({ m: [R.o[0] + ((x0 + x1) / 2) * R.v, R.o[2] + ((z0 + z1) / 2) * R.v], b: (x1 - x0) * R.v, t: (z1 - z0) * R.v, Q }); // prettier-ignore
    }
    return L;
  }
  // the face nearest to a place somebody named: its height, or null when there is nothing one could sit on
  function dort(R, [x, y, z], weit = 0.22) {
    const [nx, , nz] = R.n,
      i0 = floor((x - R.o[0]) / R.v),
      k0 = floor((z - R.o[2]) / R.v),
      r = ceil(0.16 / R.v);
    let best = null;
    for (let k = k0 - r; k <= k0 + r; k++)
      for (let i = i0 - r; i <= i0 + r; i++) {
        if (i < 0 || k < 0 || i >= nx || k >= nz) continue;
        for (const [h] of R.auf[k * nx + i] || []) {
          const d = abs(h - y) + 0.3 * hypot(i - i0, k - k0) * R.v;
          if (abs(h - y) < weit && (!best || d < best.d)) best = { d, h };
        }
      }
    return best && best.h;
  }
  // ---------------- what shines and what burns ----------------
  // pieces of one kind that lie together are one lamp, one fire: [{ m, r: half as large, h: how high, von: its foot, mat }]
  function haufen(K, ja, weit) {
    const L = [];
    for (const k of K.K) {
      if (!k.T.length || !ja(k)) continue;
      const b = k.box.slice(),
        da = L.filter(
          q => q.mat === k.s.mat && [0, 1, 2].every(e => q.b[e] - weit < b[3 + e] && q.b[3 + e] + weit > b[e])
        );
      for (const q of da) {
        for (let e = 0; e < 3; e++) ((b[e] = min(b[e], q.b[e])), (b[3 + e] = max(b[3 + e], q.b[3 + e])));
        L.splice(L.indexOf(q), 1);
      }
      L.push({ mat: k.s.mat, b });
    }
    return L.map(({ mat, b }) => ({ mat, m: [0, 1, 2].map(e => (b[e] + b[3 + e]) / 2), r: max(b[3] - b[0], b[5] - b[2]) / 2, h: b[4] - b[1], von: b[1] })); // prettier-ignore
  }

  // ---------------- where one walks ----------------
  // A grown person (game/walkable.js): so broad, from so high above his feet to so high nothing may stand in his way, and so high he steps
  const LEIB = { r: 0.215, von: 0.27, bis: 1.74, stufe: 0.4 };
  // what stands over each spot of the ground, ready to be asked:
  //   { mat(c, a, b): is there matter between these two heights, geht(c, h): somebody can stand here with his feet at h, A: per cell the heights of all level faces, L: those one would stand at }
  function wege(R) {
    const [nx, ny, nz] = R.n,
      N = nx * nz,
      r = LEIB.r / R.v,
      O = [],
      REIHE = new Map(),
      S = new Uint16Array((ny + 1) * N),
      zeile = y => max(0, min(ny, y));
    for (let b = -ceil(r); b <= r; b++) for (let a = -ceil(r); a <= r; a++) if (a * a + b * b <= r * r) O.push([a, b]);
    for (let j = 0; j < ny; j++) for (let c = 0; c < N; c++) S[(j + 1) * N + c] = S[j * N + c] + R.M[j * N + c];
    const mat = (c, a, b) => S[zeile(ceil((b - R.o[1]) / R.v)) * N + c] > S[zeile(floor((a - R.o[1]) / R.v)) * N + c],
      // (who is so broad is stopped by all that stands nearer than that: worked out once for every height that is asked for)
      eng = h => {
        const [a, b] = [zeile(floor((h + LEIB.von - R.o[1]) / R.v)), zeile(ceil((h + LEIB.bis - R.o[1]) / R.v))],
          k = a * 9999 + b;
        if (!REIHE.has(k)) {
          const F = new Uint8Array(N),
            V = [];
          for (let c = 0; c < N; c++) if (S[b * N + c] !== S[a * N + c]) ((F[c] = 1), V.push(c));
          // (round its rim is enough: what lies within is in the way already)
          const D = F.slice();
          for (const c of V) {
            const i = c % nx,
              z = (c / nx) | 0;
            if (i && i < nx - 1 && z && z < nz - 1 && F[c - 1] && F[c + 1] && F[c - nx] && F[c + nx]) continue;
            for (const [p, q] of O) if (i + p >= 0 && i + p < nx && z + q >= 0 && z + q < nz) D[c + q * nx + p] = 1;
          }
          REIHE.set(k, D);
        }
        return REIHE.get(k);
      },
      // the heights in each column one could stand at, the ground first. Over a gap as narrow as a foot is long one steps without looking: between a stair and the sill, between two boards
      G = [R.box[1]],
      A = R.auf.map(L => (L ? [R.box[1], ...L.map(h => h[0]).filter(h => h > R.box[1] + 0.015)] : G)),
      weit = round(0.17 / R.v);
    for (const [s, n, p] of [
      [1, nx, c => c % nx],
      [nx, nz, c => (c / nx) | 0],
    ])
      for (let c = 0; c < N; c++) {
        if (A[c].length < 2) continue;
        for (const h of A[c].slice(1))
          if (h > R.box[1] + 0.1 && p(c) + 1 < n && !A[c + s].some(g => abs(g - h) < 0.32 && g > R.box[1] + 0.05))
            for (let e = 2; e <= weit && p(c) + e < n; e++) {
              const g = A[c + e * s].find(g => abs(g - h) < 0.32 && g > R.box[1] + 0.05);
              if (g === undefined) continue;
              for (let q = 1; q < e; q++) A[c + q * s] = [...A[c + q * s], min(g, h)].sort((a, b) => a - b);
              break;
            }
      }
    // (what lies less than a step under the next is not stood on)
    const L = A.map(H => {
      if (H.length < 2) return H;
      const Q = H.filter(h => h < R.box[1] + 1.6);
      return Q.filter((h, i) => !(i + 1 < Q.length && Q[i + 1] - h <= 0.3));
    });
    return { mat, A, L, geht: (c, h) => !eng(h)[c] };
  }
  // from the free ground all round, step by step, to wherever one gets: per cell the height one stands at there (NaN: one does not)
  function gang(R, W, stufe = LEIB.stufe) {
    const [nx, , nz] = R.n,
      N = nx * nz,
      H = new Float32Array(N).fill(NaN),
      da = new Uint16Array(N), // (bit by bit: which of its heights were reached)
      Z = [];
    const an = (c, h, i) => {
      if (da[c] & (1 << i) || !W.geht(c, h)) return;
      da[c] |= 1 << i;
      if (!(H[c] >= h)) H[c] = h;
      Z.push([c, h]);
    };
    for (let c = 0; c < N; c++) if (c < nx || c >= N - nx || c % nx === 0 || c % nx === nx - 1) an(c, W.L[c][0], 0);
    while (Z.length) {
      const [c, h] = Z.pop(),
        i = c % nx;
      for (const d of [i ? c - 1 : -1, i < nx - 1 ? c + 1 : -1, c - nx, c + nx])
        if (d >= 0 && d < N) W.L[d].forEach((g, e) => abs(g - h) <= stufe && an(d, g, e));
    }
    return H;
  }
  // is there something over one's head
  const dach = (W, c, h) => W.mat(c, h + 1.8, h + 3.8);
  // the rooms nobody gets into: free to stand in, under a roof, never reached → [{ Q: cells, h: its floor, q: square metres one can stand on }], the largest first
  function zu(R, W, H) {
    const [nx, , nz] = R.n,
      da = new Uint8Array(nx * nz),
      L = [],
      B = Float32Array.from(H, (h, c) => h === h ? NaN : (W.L[c].find(g => W.geht(c, g) && dach(W, c, g)) ?? NaN)); // prettier-ignore
    for (let c0 = 0; c0 < nx * nz; c0++) {
      if (da[c0] || B[c0] !== B[c0]) continue;
      const S = [c0],
        Q = [];
      da[c0] = 1;
      while (S.length) {
        const c = S.pop();
        Q.push(c);
        for (const d of [c - 1, c + 1, c - nx, c + nx]) {
          if (d < 0 || d >= nx * nz || da[d] || !(abs(B[d] - B[c]) < 0.3)) continue;
          da[d] = 1;
          S.push(d);
        }
      }
      if (Q.length * R.v * R.v > 0.12) L.push({ Q, h: Q.map(c => B[c]).sort((a, b) => a - b)[Q.length >> 1], q: Q.length * R.v * R.v }); // prettier-ignore
    }
    return L.sort((a, b) => b.q - a.q);
  }
  // as few rectangles as cover these cells, each of one kind: [{ i, k, b, t, a }]      A: per cell its kind, 0: none
  function rechtecke(A, nx, nz) {
    const L = [],
      F = A.slice();
    for (let k = 0; k < nz; k++)
      for (let i = 0; i < nx; i++) {
        const a = F[k * nx + i];
        if (!a) continue;
        const gut = (x, z) => x < nx && z < nz && F[z * nx + x] === a;
        let best = null;
        // (first as broad as it goes and then as deep, or the other way round: whichever covers more)
        for (const quer of [0, 1]) {
          let [b, t] = [1, 1];
          if (quer) {
            while (gut(i, k + t)) t++;
            while (Array.from({ length: t }, (_, e) => gut(i + b, k + e)).every(Boolean)) b++;
          } else {
            while (gut(i + b, k)) b++;
            while (Array.from({ length: b }, (_, e) => gut(i + e, k + t)).every(Boolean)) t++;
          }
          if (!best || b * t > best.b * best.t) best = { i, k, b, t, a };
        }
        for (let z = k; z < k + best.t; z++) for (let x = i; x < i + best.b; x++) F[z * nx + x] = 0;
        L.push(best);
      }
    return L;
  }

  // the floor each cell stands on: where one walks nearest to it      H: gang()
  function unterlage(R, H) {
    const [nx, , nz] = R.n,
      F = Float32Array.from(H),
      weit = ceil(1 / R.v);
    let Z = [];
    for (let c = 0; c < nx * nz; c++) if (F[c] === F[c]) Z.push(c);
    for (let q = 0; q < weit && Z.length; q++) {
      const N = [];
      for (const c of Z)
        for (const d of [c % nx ? c - 1 : -1, c % nx < nx - 1 ? c + 1 : -1, c - nx, c + nx])
          if (d >= 0 && d < nx * nz && F[d] !== F[d]) ((F[d] = F[c]), N.push(d));
      Z = N;
    }
    return F.map(h => (h === h ? h : R.box[1]));
  }

  // ---------------- all of it ----------------
  const r3 = v => round(v * 1000) / 1000;
  // (H: what of it one walks into and through, bau_haus.js sieh; B: how large it came out, with all that grows on it)
  function tut(plan, K = koerper(plan), R = raster(K), H = null, B = K.box) {
    if (!K.K.some(k => k.T.length)) return null;
    const unten = H && unterlage(R, H.H),
      M = [(B[0] + B[3]) / 2, B[1], (B[2] + B[5]) / 2],
      // into the thing's own frame: its front at +y, and so its right is its left
      her = (x, y, z) => [r3(M[0] - x), r3(z - M[2]), r3(y - M[1])],
      dahin = ([x, z]) => (round((atan2(-x, z) * 180) / PI) + 360) % 360,
      // whoever wrote it was asked for it: what he does not say is not there
      gefragt = !!(plan.use || plan.steps || plan.made),
      U = plan.use || [],
      mats = plan.mats,
      aus = { v: 1, gefragt, mass: [0, 1, 2].map(e => r3(B[3 + e] - B[e])), sitze: [] };
    const setze = (x, y, z, r, mehr) => aus.sitze.push({ at: her(x, y, z), yaw: dahin(r), ...mehr });
    if (gefragt)
      for (const u of U.filter(q => q.do === 'sit' || q.do === 'lie')) {
        const r = gerade([Math.sin((u.turn * PI) / 180), Math.cos((u.turn * PI) / 180)]),
          h = dort(R, u.at);
        if (h === null) continue;
        setze(u.at[0], h, u.at[2], r, { breit: r3(u.wide), tief: u.do === 'lie' ? 1.9 : 0.5, lehne: 1, ...(u.do === 'lie' ? { liegt: 1 } : {}) }); // prettier-ignore
      }
    else
      for (const s of sitzflaechen(R, unten)) {
        if (s.breit < 0.3 || s.tief < 0.17 || s.voll < 0.55 || /soil|water|gravel|leaves|glow/.test(s.art)) continue;
        // (one sits a hand before the back, not in the middle of a deep sofa)
        const vor = s.lehne ? s.c + min(0.55 * s.tief, 0.42) : (s.c + s.d) / 2,
          liegt = s.tief > 1.45 && s.breit > 0.42;
        const fuss = unten ? unten[s.Q[0]] - B[1] : 0;
        setze(s.m[0] + s.r[0] * (liegt ? (s.c + s.d) / 2 : vor), s.y, s.m[1] + s.r[1] * (liegt ? (s.c + s.d) / 2 : vor), s.r, { breit: r3(s.breit), tief: r3(s.tief), lehne: r3(s.lehne), ...(s.weich ? { weich: 1 } : {}), ...(liegt ? { liegt: 1 } : {}), ...(fuss > 0.02 ? { fuss: r3(fuss) } : {}) }); // prettier-ignore
      }
    const gl = k => (mats[k.s.mat] || {}).kind === 'glow',
      brennt = k => gl(k) && mats[k.s.mat].color2;
    // the lamps: what a plan names, or whatever glows without being a flame
    const wer = U.filter(u => u.do === 'light').map(u => u.mat),
      L = haufen(K, k => (gefragt ? wer.includes(k.s.mat) : gl(k) && !brennt(k)), 0.12);
    if (L.length) aus.lichter = L.sort((a, b) => b.r * b.h - a.r * a.h).slice(0, 8).map(q => ({ at: her(...q.m), r: r3(q.r), h: r3(q.h), farbe: mats[q.mat].color })); // prettier-ignore
    const F = gefragt ? U.filter(u => u.do === 'fire').map(u => {
        const q = haufen(K, gl, 0.1).sort((a, b) => hypot(...a.m.map((v, e) => v - u.at[e])) - hypot(...b.m.map((v, e) => v - u.at[e])))[0]; // prettier-ignore
        return q && hypot(...q.m.map((v, e) => v - u.at[e])) < 0.6 ? q : { m: u.at, r: 0.16, h: 0.3, von: u.at[1] };
      }) : haufen(K, brennt, 0.1); // prettier-ignore
    if (F.length) aus.feuer = F.slice(0, 3).map(q => ({ at: her(q.m[0], q.von, q.m[2]), r: r3(grenze(q.r, 0.03, 0.5)), h: r3(grenze(q.h, 0.05, 0.9)) })); // prettier-ignore
    // water one can draw: how much of it
    let w = [0, 0, 0, 0];
    R.auf.forEach((q, c) => {
      const o = q && q[q.length - 1];
      if (o && o[1] === 'water') w = [w[0] + 1, w[1] + R.o[0] + ((c % R.n[0]) + 0.5) * R.v, w[2] + o[0], w[3] + R.o[2] + (((c / R.n[0]) | 0) + 0.5) * R.v]; // prettier-ignore
    });
    // the highest level face in its middle: where a bowl without a flame would burn, a nest without a level seat would be sat in
    const nah = dort(R, [M[0], B[1] + 0.45, M[2]], 0.45);
    if (nah !== null) aus.mitte = her(M[0], nah, M[2]);
    if (H) {
      const { gang: g } = H,
        recht = ([x0, x1, z0, z1, h]) => [r3(M[0] - x1), r3(M[0] - x0), r3(z0 - M[2]), r3(z1 - M[2]), r3(h - M[1])];
      aus.gang = {
        fest: g.fest.map(recht),
        boeden: g.boeden.map(recht),
        innen: r3(g.innen),
        hoch: r3(g.hoch),
        ...(g.tor ? { tor: true } : {}),
        ...(g.flach ? { flach: true } : {}),
        tueren: g.tueren.map(t => ({ teil: t.teil, at: her(t.x, t.y0, t.z), a: [r3(-t.a[0]), r3(t.a[1])], nach: [r3(-t.nach[0]), r3(t.nach[1])], b: r3(t.b), h: r3(t.y1 - t.y0), ...(t.schiebt ? { schiebt: r3(t.schiebt) } : {}) })), // prettier-ignore
      };
    }
    if (w[0] * R.v * R.v > 0.02) aus.wasser = { at: her(w[1] / w[0], w[2] / w[0], w[3] / w[0]), liter: round(w[0] * R.v * R.v * 300) }; // prettier-ignore
    return aus;
  }
  const grenze = (v, a, b) => max(a, min(b, v));

  return { tut, koerper, raster, sitzflaechen, tische, flaechen, frei, LEIB, wege, gang, dach, zu, rechtecke };
})();
