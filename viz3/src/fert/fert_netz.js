// ===================== natur-fertigung 1: shapes for machines (FNETZ, pure) =====================
// A machine is lacquer, metal, rubber: plates with broken edges, rails, screws, hoses. Everything here becomes triangles with a colour at every corner, sorted
// by the part that moves and by the kind of surface – so a whole machine is a handful of draw calls and its gantry is one object to push.
// The machine's own frame: x along its width, +y its front (the person stands there), z up, metres – as the things of the catalogue (gbau/gb_bau.js).
//   const N = FNETZ.neu(); N.teil('portal'); N.stoff('metall'); N.quader(x0, x1, y0, y1, z0, z1, '#c9cdd0', { f: 0.002 }) …
//   N.fertig()        { 'portal:metall': { pos, nor, col, idx } … } in three's frame (y up, z to the back)
//   FNETZ.inK(K, R)   the same as parts of the catalogue's builder (K.P: { t: 'netz' })
// Surfaces: 'lack' (painted, satin), 'metall' (bare aluminium, steel), 'matt' (rubber, felt, wood dust, printed), 'glas' (clear panels).
import { GPEFORM as F } from '../gplan/gp_ernte_form.js';
export const FNETZ = (() => {
  const { sin, cos, PI, hypot, max, min, abs } = Math,
    TAU = PI * 2,
    { lin, hell, mf, zufall } = F;
  const farbe = c => (typeof c === 'string' ? lin(c) : c);
  // v26-fluss: as fine as one sees it from an arm's length (a millimetre is a pixel there) – the router had 32 000 triangles, most of them in screws, in the
  // round of thin rods and in broken edges of a hand's breadth away: sides of a round bar by its radius, no broken edge on what is thinner than three centimetres
  const seiten = r => (r < 0.0045 ? 5 : r < 0.007 ? 6 : r < 0.012 ? 8 : r < 0.024 ? 10 : r < 0.05 ? 14 : 20),
    DUENN = 0.032;
  // placings in the machine's frame (z up): rows of a turn, then the shift
  const an = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z],
    um = {
      x: a => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0],
      y: a => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a), 0, 0, 0],
      z: a => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1, 0, 0, 0],
    },
    reihe = (...L) => L.reduce(F.mal, an(0, 0, 0));
  // V27c: what is built inside fn becomes coarse: fewer sides, no broken edges, a screw is a dot – for the still picture one passes by; the same shapes stay fine
  // for the machine one watches (fert/fert_typen.js, gg/gg_fertigung_fraese.js)
  let GROB = false;
  function grob(fn) {
    const alt = GROB;
    GROB = true;
    try {
      return fn();
    } finally {
      GROB = alt;
    }
  }
  function neu() {
    const T = new Map(),
      roh = GROB;
    let teil = 'fest',
      stoff = 'lack',
      M = null,
      FEIN = roh ? 0.62 : 1; // V27c: how much rounder than usual (N.fein(1.6))
    const G = () => {
      const k = teil + ':' + stoff;
      let g = T.get(k);
      if (!g) T.set(k, (g = { p: [], n: [], c: [], i: [] }));
      return g;
    };
    // a corner: place and normal in the machine's frame → three's frame
    function ecke(g, x, y, z, a, b, c, f) {
      if (M) {
        const m = M,
          X = m[0] * x + m[1] * y + m[2] * z + m[9],
          Y = m[3] * x + m[4] * y + m[5] * z + m[10],
          Z = m[6] * x + m[7] * y + m[8] * z + m[11],
          A = m[0] * a + m[1] * b + m[2] * c,
          B = m[3] * a + m[4] * b + m[5] * c,
          C = m[6] * a + m[7] * b + m[8] * c;
        x = X;
        y = Y;
        z = Z;
        a = A;
        b = B;
        c = C;
      }
      g.p.push(x, z, -y);
      g.n.push(a, c, -b);
      g.c.push(f[0], f[1], f[2]);
      return g.p.length / 3 - 1;
    }
    // a triangle, turned so that it looks where its corners' normals look
    function drei(g, a, b, c) {
      const p = g.p,
        n = g.n,
        ux = p[b * 3] - p[a * 3],
        uy = p[b * 3 + 1] - p[a * 3 + 1],
        uz = p[b * 3 + 2] - p[a * 3 + 2],
        wx = p[c * 3] - p[a * 3],
        wy = p[c * 3 + 1] - p[a * 3 + 1],
        wz = p[c * 3 + 2] - p[a * 3 + 2],
        x = uy * wz - uz * wy,
        y = uz * wx - ux * wz,
        z = ux * wy - uy * wx,
        s =
          x * (n[a * 3] + n[b * 3] + n[c * 3]) +
          y * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) +
          z * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
      if (x * x + y * y + z * z < 1e-20) return;
      if (s >= 0) g.i.push(a, b, c);
      else g.i.push(a, c, b);
    }
    const vier = (g, a, b, c, d) => {
      drei(g, a, b, c);
      drei(g, a, c, d);
    };
    // a block; f: how far its edges are broken (light runs round them)
    function quader(x0, x1, y0, y1, z0, z1, c, o = {}) {
      const g = G(),
        col = farbe(c),
        f =
          (roh && min(x1 - x0, y1 - y0, z1 - z0) < 0.09) || (!o.k && min(x1 - x0, y1 - y0, z1 - z0) < DUENN) // (V27c, o.k: seen from near – its edges are broken all the same)
            ? 0
            : min(o.f ?? 0.0025, (x1 - x0) * 0.45, (y1 - y0) * 0.45, (z1 - z0) * 0.45),
        dunkler = o.unten ? hell(col, o.unten) : col,
        E = [];
      for (let k = 0; k < 8; k++) {
        const sx = k & 1 ? 1 : -1,
          sy = k & 2 ? 1 : -1,
          sz = k & 4 ? 1 : -1,
          x = sx > 0 ? x1 : x0,
          y = sy > 0 ? y1 : y0,
          z = sz > 0 ? z1 : z0,
          q = sz > 0 ? col : dunkler;
        E.push([
          ecke(g, x, y - sy * f, z - sz * f, sx, 0, 0, q),
          ecke(g, x - sx * f, y, z - sz * f, 0, sy, 0, q),
          ecke(g, x - sx * f, y - sy * f, z, 0, 0, sz, q),
        ]);
      }
      const fl = (a, k) => vier(g, E[a[0]][k], E[a[1]][k], E[a[2]][k], E[a[3]][k]);
      fl([0, 2, 6, 4], 0);
      fl([1, 3, 7, 5], 0);
      fl([0, 1, 5, 4], 1);
      fl([2, 3, 7, 6], 1);
      fl([0, 1, 3, 2], 2);
      fl([4, 5, 7, 6], 2);
      if (f > 0.0004) {
        // the twelve edges and the eight corners between the faces
        for (const [a, b, i, j] of [
          [0, 1, 1, 2],
          [2, 3, 1, 2],
          [4, 5, 1, 2],
          [6, 7, 1, 2],
          [0, 2, 0, 2],
          [1, 3, 0, 2],
          [4, 6, 0, 2],
          [5, 7, 0, 2],
          [0, 4, 0, 1],
          [1, 5, 0, 1],
          [2, 6, 0, 1],
          [3, 7, 0, 1],
        ])
          vier(g, E[a][i], E[b][i], E[b][j], E[a][j]);
        for (const e of E) drei(g, e[0], e[1], e[2]);
      }
    }
    // v26-fluss: a mark on a face that looks up: a line of a scale, a scratch – two triangles instead of a block of twelve
    function strich(x0, x1, y0, y1, z, c) {
      const g = G(),
        f = farbe(c);
      vier(
        g,
        ecke(g, x0, y0, z, 0, 0, 1, f),
        ecke(g, x1, y0, z, 0, 0, 1, f),
        ecke(g, x1, y1, z, 0, 0, 1, f),
        ecke(g, x0, y1, z, 0, 0, 1, f)
      );
    }
    // … a round one, h over the point c of the axis: from its rim f into the middle m; s: which way it looks
    function scheibe(ax, c, r, h, f, m, s = 1) {
      if (roh && r < 0.012) {
        // (coarse: a small square, half as dark as its middle)
        const [u, v, w] = ax === 'z' ? c : ax === 'x' ? [c[1], c[2], c[0]] : [c[0], c[2], c[1]],
          q = r * 0.72,
          a = farbe(f),
          b = m ? farbe(m) : a;
        return blatt(
          ax,
          u - q,
          u + q,
          v - q,
          v + q,
          w + h + s * 0.0002,
          a.map((x, k) => (x + b[k]) / 2),
          s
        );
      }
      const g = G(),
        n = Math.ceil(seiten(r) * FEIN),
        W = (u, v, w) => (ax === 'z' ? [u, v, w] : ax === 'x' ? [w, u, v] : [u, w, v]),
        E = Array.from({ length: n }, (_, i) => {
          const w = (i / n) * TAU,
            q = W(r * cos(w), r * sin(w), h);
          return ecke(g, c[0] + q[0], c[1] + q[1], c[2] + q[2], ...W(0, 0, s), farbe(f));
        }),
        o = W(0, 0, h),
        M0 = m ? ecke(g, c[0] + o[0], c[1] + o[1], c[2] + o[2], ...W(0, 0, s), farbe(m)) : E[0];
      for (let i = m ? 0 : 1; i < (m ? n : n - 1); i++) drei(g, M0, E[i], E[(i + 1) % n]);
    }
    // v27c: a flat face of any convex outline, its corners in order; c: one colour, or one for every corner. It looks to where the order runs counter-clockwise,
    // or, given a point inside the body, away from that – broken edges on small things, nuts, the flutes of a cutter
    function flach(P, c, innen) {
      const g = G(),
        je = Array.isArray(c) && typeof c[0] !== 'number';
      let a = 0,
        b = 0,
        d = 0;
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length];
        a += (p[1] - q[1]) * (p[2] + q[2]);
        b += (p[2] - q[2]) * (p[0] + q[0]);
        d += (p[0] - q[0]) * (p[1] + q[1]);
      });
      const l = hypot(a, b, d);
      if (l < 1e-13) return;
      const um = innen && a * (P[0][0] - innen[0]) + b * (P[0][1] - innen[1]) + d * (P[0][2] - innen[2]) < 0,
        s = (um ? -1 : 1) / l,
        E = P.map((p, i) => ecke(g, p[0], p[1], p[2], a * s, b * s, d * s, farbe(je ? c[i] : c)));
      for (let i = 1; i < E.length - 1; i++) drei(g, E[0], E[i], E[i + 1]);
    }
    // turned about an axis: prof [[r, h] …], every length of it with an edge of its own (o.weich: one smooth skin)
    function dreh(ax, c, prof, col, o = {}) {
      const g = G(),
        von = o.von || 0,
        bis = o.bis || TAU,
        rm = max(...prof.map(q => q[0])),
        n = max(
          3,
          min(
            o.seg || 20,
            // (coarse: what is thick stays round, one sees its outline)
            Math.ceil((seiten(rm) * (roh && rm > 0.018 ? 1.05 : FEIN) * abs(bis - von)) / TAU)
          )
        ),
        fa = Array.isArray(col) && typeof col[0] !== 'number' ? col.map(farbe) : null,
        f0 = fa ? null : farbe(col),
        A =
          ax === 'z'
            ? (r, h, u, v) => [c[0] + r * u, c[1] + r * v, c[2] + h]
            : ax === 'x'
              ? (r, h, u, v) => [c[0] + h, c[1] + r * u, c[2] + r * v]
              : (r, h, u, v) => [c[0] + r * u, c[1] + h, c[2] + r * v],
        N =
          ax === 'z'
            ? (a, b, u, v) => [a * u, a * v, b]
            : ax === 'x'
              ? (a, b, u, v) => [b, a * u, a * v]
              : (a, b, u, v) => [a * u, b, a * v];
      const nk = prof.map((q, i) => {
        // the normal of a smooth skin at a point of the profile
        const a = prof[max(0, i - 1)],
          b = prof[min(prof.length - 1, i + 1)],
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      });
      for (let j = 0; j < prof.length - 1; j++) {
        const [r0, h0] = prof[j],
          [r1, h1] = prof[j + 1],
          l = hypot(r1 - r0, h1 - h0) || 1,
          nr = (h1 - h0) / l,
          nh = -(r1 - r0) / l,
          q0 = o.weich ? nk[j] : [nr, nh],
          q1 = o.weich ? nk[j + 1] : [nr, nh],
          f = fa ? fa[min(j, fa.length - 1)] : f0,
          R0 = [],
          R1 = [];
        for (let i = 0; i <= n; i++) {
          const w = von + ((bis - von) * i) / n,
            u = cos(w),
            v = sin(w),
            ff = o.wo ? o.wo(w, f) : f;
          R0.push(ecke(g, ...A(r0, h0, u, v), ...N(...q0, u, v), ff));
          R1.push(ecke(g, ...A(r1, h1, u, v), ...N(...q1, u, v), ff));
        }
        for (let i = 0; i < n; i++) vier(g, R0[i], R0[i + 1], R1[i + 1], R1[i]);
      }
    }
    // a round bar with broken ends, from h0 to h1 along an axis; c: a point of the axis
    const zyl = (ax, c, r, h0, h1, col, o = {}) => {
      const f = min(o.f ?? 0.0015, r * 0.4, (h1 - h0) * 0.4);
      if (r < 0.012 || f < 0.0008)
        return dreh(
          ax,
          c,
          [
            [0, h0],
            [r, h0],
            [r, h1],
            [0, h1],
          ],
          col,
          o
        );
      dreh(
        ax,
        c,
        [
          [0, h0],
          [r - f, h0],
          [r, h0 + f],
          [r, h1 - f],
          [r - f, h1],
          [0, h1],
        ],
        col,
        o
      );
    };
    // a hose, a cable: along points; r: number or r(t)
    function rohr(P, r, col, o = {}) {
      if (roh && P.length > 6 && typeof r === 'number') P = P.filter((q, i) => !(i % 2) || i === P.length - 1);
      const g = G(),
        n = P.length,
        seg = min(o.seg || 8, Math.ceil(seiten(typeof r === 'function' ? r(0.5, n >> 1) : r) * FEIN));
      let X = null,
        vor = null;
      for (let j = 0; j < n; j++) {
        const a = P[max(0, j - 1)],
          b = P[min(n - 1, j + 1)],
          d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          l = hypot(...d) || 1,
          D = d.map(v => v / l);
        if (!X) {
          const u = abs(D[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
          X = [u[1] * D[2] - u[2] * D[1], u[2] * D[0] - u[0] * D[2], u[0] * D[1] - u[1] * D[0]];
        }
        const q = X[0] * D[0] + X[1] * D[1] + X[2] * D[2];
        X = X.map((v, i) => v - D[i] * q);
        const lx = hypot(...X) || 1;
        X = X.map(v => v / lx);
        const Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]],
          t = j / (n - 1),
          rr = typeof r === 'function' ? r(t, j) : r,
          f = typeof col === 'function' ? farbe(col(t, j)) : farbe(col),
          R = [];
        for (let i = 0; i <= seg; i++) {
          const w = (i / seg) * TAU,
            u = cos(w),
            v = sin(w),
            nx = X[0] * u + Y[0] * v,
            ny = X[1] * u + Y[1] * v,
            nz = X[2] * u + Y[2] * v;
          R.push(ecke(g, P[j][0] + nx * rr, P[j][1] + ny * rr, P[j][2] + nz * rr, nx, ny, nz, f));
        }
        if (vor) for (let i = 0; i < seg; i++) vier(g, vor[i], vor[i + 1], R[i + 1], R[i]);
        vor = R;
      }
    }
    // a plate cut out along an outline [[u, v] …], thick from h0 to h1 along an axis: 'x' (u = y, v = z), 'y' (u = x, v = z), 'z' (u = x, v = y)
    function platte(ax, U, h0, h1, col, o = {}) {
      const g = G(),
        f = farbe(col),
        W = ax === 'z' ? (u, v, h) => [u, v, h] : ax === 'x' ? (u, v, h) => [h, u, v] : (u, v, h) => [u, h, v],
        fl = U.reduce((s, q, i) => s + q[0] * U[(i + 1) % U.length][1] - U[(i + 1) % U.length][0] * q[1], 0),
        L = fl < 0 ? U.slice().reverse() : U,
        T3 = ohren(L);
      for (const [h, s] of [
        [h0, -1],
        [h1, 1],
      ]) {
        const E = L.map(q => ecke(g, ...W(q[0], q[1], h), ...W(0, 0, s), f));
        for (const [a, b, c] of T3) drei(g, E[a], E[b], E[c]);
      }
      const rand = o.rand ? farbe(o.rand) : f;
      for (let i = 0; i < L.length; i++) {
        const a = L[i],
          b = L[(i + 1) % L.length],
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          n = W((b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0);
        vier(
          g,
          ecke(g, ...W(...a, h0), ...n, rand),
          ecke(g, ...W(...b, h0), ...n, rand),
          ecke(g, ...W(...b, h1), ...n, rand),
          ecke(g, ...W(...a, h1), ...n, rand)
        );
      }
    }
    // V27c: a plate with broken edges (f metres), for what one sees from near
    function tafel(ax, U, h0, h1, col, f = 0.001) {
      if (roh) return platte(ax, U, h0, h1, col);
      const g = G(),
        c = farbe(col),
        W = ax === 'z' ? (u, v, h) => [u, v, h] : ax === 'x' ? (u, v, h) => [h, u, v] : (u, v, h) => [u, h, v],
        fl = U.reduce((s, q, i) => s + q[0] * U[(i + 1) % U.length][1] - U[(i + 1) % U.length][0] * q[1], 0),
        L = fl < 0 ? U.slice().reverse() : U,
        n = L.length,
        // the outward normal of every side, the corner drawn in by f along both
        nr = L.map((a, i) => {
          const b = L[(i + 1) % n],
            l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
        }),
        I = L.map((p, i) => {
          const a = nr[(i + n - 1) % n],
            b = nr[i],
            k = f / max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
          return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k];
        }),
        T3 = ohren(L);
      for (const [h, s] of [
        [h0, -1],
        [h1, 1],
      ]) {
        const E = I.map(q => ecke(g, ...W(q[0], q[1], h), ...W(0, 0, s), c));
        for (const [a, b, d] of T3) drei(g, E[a], E[b], E[d]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          m = nr[i];
        for (const [A, ha, B, hb, q] of [
          [I, h0, L, h0 + f, -0.7],
          [L, h0 + f, L, h1 - f, 0],
          [L, h1 - f, I, h1, 0.7],
        ]) {
          const w = q ? 0.7 : 1,
            v = W(m[0] * w, m[1] * w, q);
          vier(
            g,
            ecke(g, ...W(...A[i], ha), ...v, c),
            ecke(g, ...W(...A[j], ha), ...v, c),
            ecke(g, ...W(...B[j], hb), ...v, c),
            ecke(g, ...W(...B[i], hb), ...v, c)
          );
        }
      }
    }
    // V27c: a plate with one hole: A its outline, B the hole's, as many points each, in the same order seen from the hole's middle; o.oben: only its upper
    // face, o.nur: without the outer rim, o.innen: the colour inside the hole
    function ring(ax, A, B, h0, h1, col, o = {}) {
      if (roh && A.length > 30) [A, B] = [A, B].map(L => L.filter((q, i) => !(i % 2)));
      const g = G(),
        c = farbe(col),
        ci = o.innen ? farbe(o.innen) : c,
        n = A.length,
        W = ax === 'z' ? (u, v, h) => [u, v, h] : ax === 'x' ? (u, v, h) => [h, u, v] : (u, v, h) => [u, h, v],
        mx = B.reduce((s, q) => s + q[0], 0) / n,
        my = B.reduce((s, q) => s + q[1], 0) / n,
        rein = q => {
          const l = hypot(q[0] - mx, q[1] - my) || 1;
          return W((mx - q[0]) / l, (my - q[1]) / l, 0);
        };
      for (const [h, s] of [
        [h0, -1],
        [h1, 1],
      ]) {
        if (o.oben && s < 0) continue;
        const E = A.map(q => ecke(g, ...W(q[0], q[1], h), ...W(0, 0, s), c)),
          F = B.map(q => ecke(g, ...W(q[0], q[1], h), ...W(0, 0, s), c));
        for (let i = 0; i < n; i++) vier(g, E[i], E[(i + 1) % n], F[(i + 1) % n], F[i]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          a = A[i],
          b = A[j],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        if (!o.nur && l > 1e-7) {
          const s = (b[1] - a[1]) * (a[0] - mx) - (b[0] - a[0]) * (a[1] - my) < 0 ? -1 : 1,
            m = W((s * (b[1] - a[1])) / l, (-s * (b[0] - a[0])) / l, 0);
          vier(
            g,
            ecke(g, ...W(...a, h0), ...m, c),
            ecke(g, ...W(...b, h0), ...m, c),
            ecke(g, ...W(...b, h1), ...m, c),
            ecke(g, ...W(...a, h1), ...m, c)
          );
        }
        vier(
          g,
          ecke(g, ...W(...B[i], h0), ...rein(B[i]), ci),
          ecke(g, ...W(...B[j], h0), ...rein(B[j]), ci),
          ecke(g, ...W(...B[j], h1), ...rein(B[j]), ci),
          ecke(g, ...W(...B[i], h1), ...rein(B[i]), ci)
        );
      }
    }
    // V27c: a mark on a face that looks along an axis (a line of a scale, a seam, a label): two triangles
    function blatt(ax, u0, u1, v0, v1, h, c, s = 1) {
      const g = G(),
        f = farbe(c),
        W = ax === 'z' ? (u, v, w) => [u, v, w] : ax === 'x' ? (u, v, w) => [w, u, v] : (u, v, w) => [u, w, v],
        m = W(0, 0, s);
      vier(
        g,
        ecke(g, ...W(u0, v0, h), ...m, f),
        ecke(g, ...W(u1, v0, h), ...m, f),
        ecke(g, ...W(u1, v1, h), ...m, f),
        ecke(g, ...W(u0, v1, h), ...m, f)
      );
    }
    // V27c: four corners in a plane, in order; it looks where they turn anti-clockwise
    function eck4(a, b, d, e, col) {
      const g = G(),
        c = farbe(col),
        u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = hypot(...n) || 1;
      vier(g, ...[a, b, d, e].map(q => ecke(g, ...q, n[0] / l, n[1] / l, n[2] / l, c)));
    }
    // a bar of extruded aluminium: a block with its slots as dark lines on the long sides
    function profil(ax, a0, a1, u, v, bu, bv, col = '#b9bec1', o = {}) {
      const s = stoff,
        nu = o.nu ?? max(1, Math.round(bu / 0.04)),
        nv = o.nv ?? max(1, Math.round(bv / 0.04)),
        kiste = (p0, p1, q0, q1, r0, r1, c, e) =>
          ax === 'x'
            ? quader(p0, p1, q0, q1, r0, r1, c, e)
            : ax === 'y'
              ? quader(q0, q1, p0, p1, r0, r1, c, e)
              : quader(q0, q1, r0, r1, p0, p1, c, e);
      kiste(a0, a1, u - bu / 2, u + bu / 2, v - bv / 2, v + bv / 2, col, { f: 0.0025 });
      stoff = 'matt';
      const t = 0.0004,
        w = 0.0042;
      for (let i = 0; i < nu; i++) {
        const q = u - bu / 2 + ((i + 0.5) * bu) / nu;
        for (const e of [-1, 1]) {
          const r = v + (e * bv) / 2;
          kiste(a0 + 0.001, a1 - 0.001, q - w, q + w, r - t, r + t, '#1d1f21', { f: 0 });
        }
      }
      for (let i = 0; i < nv; i++) {
        const r = v - bv / 2 + ((i + 0.5) * bv) / nv;
        for (const e of [-1, 1]) {
          const q = u + (e * bu) / 2;
          kiste(a0 + 0.001, a1 - 0.001, q - t, q + t, r - w, r + w, '#1d1f21', { f: 0 });
        }
      }
      stoff = s;
    }
    // a hexagon socket screw seen on a face: its head stands h over it, s: which way it looks
    function schraube(ax, x, y, z, r = 0.005, h = 0.004, s = 1, c = '#3b3f43') {
      if (roh) return scheibe(ax, [x, y, z], r, 0, c, null, s);
      const st = stoff;
      stoff = 'metall';
      // (v26-fluss: its side, and a top that runs dark into the socket – bevel and depth are tenths of a millimetre)
      dreh(
        ax,
        [x, y, z],
        s > 0
          ? [
              [r, 0],
              [r, h],
            ]
          : [
              [r, -h],
              [r, 0],
            ],
        c,
        { seg: 10 }
      );
      scheibe(ax, [x, y, z], r, s * h, c, '#101112', s);
      stoff = st;
    }
    const A = {
      teil: t => ((teil = t), A),
      stoff: s => ((stoff = s), A),
      fein: v => ((FEIN = roh ? FEIN : v), A),
      grob: roh,
      // everything built inside fn stands turned and shifted by m
      mit(m, fn) {
        const alt = M;
        M = alt ? F.mal(alt, m) : m;
        fn();
        M = alt;
        return A;
      },
      quader,
      strich,
      scheibe,
      flach,
      dreh,
      zyl,
      rohr,
      platte,
      tafel,
      ring,
      blatt,
      vier: eck4,
      profil,
      schraube,
      T,
      fertig() {
        const R = {};
        for (const [k, g] of T)
          if (g.i.length)
            R[k] = {
              pos: Float32Array.from(g.p),
              nor: Float32Array.from(g.n),
              col: Float32Array.from(g.c),
              idx: Uint32Array.from(g.i),
            };
        return R;
      },
    };
    return A;
  }
  // triangles of a simple outline running counter-clockwise (ears cut off one by one)
  function ohren(L) {
    const I = L.map((_, i) => i),
      T = [],
      kreuz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let halt = 0;
    while (I.length > 3 && halt++ < 4000) {
      let ging = false;
      for (let k = 0; k < I.length; k++) {
        const a = I[(k + I.length - 1) % I.length],
          b = I[k],
          c = I[(k + 1) % I.length];
        if (kreuz(L[a], L[b], L[c]) <= 1e-12) continue;
        if (
          I.some(
            q =>
              q !== a &&
              q !== b &&
              q !== c &&
              kreuz(L[a], L[b], L[q]) >= -1e-12 &&
              kreuz(L[b], L[c], L[q]) >= -1e-12 &&
              kreuz(L[c], L[a], L[q]) >= -1e-12
          )
        )
          continue;
        T.push([a, b, c]);
        I.splice(k, 1);
        ging = true;
        break;
      }
      if (!ging) break;
    }
    if (I.length === 3) T.push([I[0], I[1], I[2]]);
    return T;
  }
  // nets (three's frame) as parts of the catalogue's builder: { t: 'netz' } in the thing's own frame (gbau/gb_weg3d.js netz)
  function inK(K, R, ph = 1, bt = '', wohin = k => 'fert_' + k.slice(k.lastIndexOf(':') + 1)) {
    for (const [k, g] of Object.entries(R)) {
      const n = g.pos.length,
        pos = new Array(n),
        nor = new Array(n),
        a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; // its box: the booklet and the plan ask for it (gbau/gb_heft.js, gb_werk.js)
      for (let i = 0; i < n; i += 3) {
        pos[i] = g.pos[i];
        pos[i + 1] = -g.pos[i + 2];
        pos[i + 2] = g.pos[i + 1];
        for (let j = 0; j < 3; j++) {
          a[2 * j] = Math.min(a[2 * j], pos[i + j]);
          a[2 * j + 1] = Math.max(a[2 * j + 1], pos[i + j]);
        }
        nor[i] = g.nor[i];
        nor[i + 1] = -g.nor[i + 2];
        nor[i + 2] = g.nor[i + 1];
      }
      if (n) K.P.push({ t: 'netz', m: wohin(k), ph, bt, a, pos, nor, tri: Array.from(g.idx), c: Array.from(g.col) });
    }
  }
  // a net cut into what stands below the height z and the rest, triangle by triangle: [below, above]
  function schneide(R, z) {
    const aus = [{}, {}];
    for (const [k, g] of Object.entries(R)) {
      const neu = [0, 1].map(() => ({ q: { pos: [], nor: [], col: [], idx: [] }, m: new Map() }));
      for (let i = 0; i < g.idx.length; i += 3) {
        const h = (g.pos[g.idx[i] * 3 + 1] + g.pos[g.idx[i + 1] * 3 + 1] + g.pos[g.idx[i + 2] * 3 + 1]) / 3,
          N = neu[h < z ? 0 : 1];
        for (let j = 0; j < 3; j++) {
          const e = g.idx[i + j];
          let v = N.m.get(e);
          if (v === undefined) {
            N.m.set(e, (v = N.q.pos.length / 3));
            for (const f of ['pos', 'nor', 'col']) N.q[f].push(g[f][e * 3], g[f][e * 3 + 1], g[f][e * 3 + 2]);
          }
          N.q.idx.push(v);
        }
      }
      neu.forEach((N, i) => N.q.idx.length && (aus[i][k] = N.q));
    }
    return aus;
  }
  // V27c: a smooth line through the points P, k pieces between two of them – for hoses and cables
  function linie(P, k = 4) {
    const R = [];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[max(0, i - 1)],
        b = P[i],
        c = P[i + 1],
        d = P[min(P.length - 1, i + 2)];
      for (let j = 0; j < k; j++) {
        const t = j / k,
          t2 = t * t,
          t3 = t2 * t;
        R.push(
          [0, 1, 2].map(
            q =>
              0.5 *
              (2 * b[q] +
                (c[q] - a[q]) * t +
                (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 +
                (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)
          )
        );
      }
    }
    R.push(P[P.length - 1]);
    return R;
  }
  const dreiecke = R => Object.values(R).reduce((s, g) => s + g.idx.length / 3, 0);
  // a rounded rectangle [[x, y] …] about 0, counter-clockwise
  function rund(b, t, r, n = 6) {
    const P = [];
    for (const [cx, cy, a0] of [
      [b / 2 - r, t / 2 - r, 0],
      [-b / 2 + r, t / 2 - r, 90],
      [-b / 2 + r, -t / 2 + r, 180],
      [b / 2 - r, -t / 2 + r, 270],
    ])
      for (let i = 0; i <= n; i++) {
        const w = ((a0 + (90 * i) / n) * PI) / 180;
        P.push([cx + r * cos(w), cy + r * sin(w)]);
      }
    return P;
  }
  return { neu, grob, inK, schneide, dreiecke, rund, linie, ohren, an, um, reihe, lin, hell, mf, zufall };
})();
