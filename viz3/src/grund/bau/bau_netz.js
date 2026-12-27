// ===================== bau3d: triangles by material (BAUNETZ, pure) =====================
// Every maker of this folder (houses, hedges, ways …) fills one of these bags: triangles in the coordinates of the packet (x east, y north, z up, metres from the
// origin `ort`), sorted by the name of their material (bau_stoff.js). bau.js turns a bag into three meshes, one per name; the tests look into it without three.
//   const N = BAUNETZ.neu()
//   N.dreieck(stoff, a, b, c, o)         counter-clockwise seen from outside
//   N.viereck(stoff, a, b, c, d, o)      four corners (cut a–c)
//   N.vieleck(stoff, P, o)               a flat outline [[x, y, z] …], counter-clockwise seen from outside, may be concave
//   N.kasten(stoff, m, A, B, C, o)       a box: its middle and three half axes (A × B towards C); o.ohne: sides left out, 'A+ B- C+' …
//   N.rohr(stoff, L, r, o)               a round bar along a line; o.n: sides (6), o.zu: closed ends
//   N.dazu(M)                            another bag on top
//   o: { farbe: linear [r, g, b] (BAUNETZ.farbe('#rrggbb')), n: one normal, or one per corner, uv: [[u, v] …] per corner, u: the direction in which the picture runs }
//   without uv the picture lies on the plane itself, in metres: u level, v up the wall or the slope (on the level: u east, v north), counted from the origin
//   N.teile: Map(name → { pos, nor, uv, col, idx }),  N.zahl(): triangles,  N.grenzen(): [[x, y, z] low, high]
export const BAUNETZ = (() => {
  const { hypot, cos, sin, PI } = Math;
  const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const farbe = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mal = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    eins = a => {
      const l = hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // normal of a flat outline (Newell); its length is twice the area
  const normale = P => {
    const n = [0, 0, 0];
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      n[0] += (a[1] - b[1]) * (a[2] + b[2]);
      n[1] += (a[2] - b[2]) * (a[0] + b[0]);
      n[2] += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return n;
  };
  // how a picture lies on a plane: u level, v upwards
  const achsen = (n, u) => {
    let U = u && minus(u, mal(n, punkt(u, n)));
    if (!U || hypot(U[0], U[1], U[2]) < 1e-3) U = hypot(n[0], n[1]) > 1e-3 ? [-n[1], n[0], 0] : [1, 0, 0];
    U = eins(U);
    return [U, kreuz(n, U)];
  };
  // triangles of a flat outline: ears, in the plane that shows it best
  function ohren(P, n) {
    const [U, V] = achsen(n),
      Q = P.map(p => [punkt(p, U), punkt(p, V)]),
      I = P.map((_, i) => i),
      T = [],
      ori = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let wache = P.length * P.length + 10;
    while (I.length > 3 && wache-- > 0) {
      let g = -1,
        best = 1e-12;
      for (let i = 0; i < I.length && g < 0; i++) {
        const a = Q[I[(i + I.length - 1) % I.length]],
          b = Q[I[i]],
          c = Q[I[(i + 1) % I.length]];
        if (ori(a, b, c) <= best) continue;
        g = I.every(j => {
          const q = Q[j];
          return (
            q === a || q === b || q === c || !(ori(a, b, q) >= -1e-9 && ori(b, c, q) >= -1e-9 && ori(c, a, q) >= -1e-9)
          );
        })
          ? i
          : -1;
      }
      if (g < 0)
        g = I.findIndex((_, i) => ori(Q[I[(i + I.length - 1) % I.length]], Q[I[i]], Q[I[(i + 1) % I.length]]) > 1e-9); // (a slit: any corner that bulges)
      if (g < 0) g = 0;
      const a = I[(g + I.length - 1) % I.length],
        b = I[g],
        c = I[(g + 1) % I.length];
      if (ori(Q[a], Q[b], Q[c]) > 1e-10) T.push([a, b, c]);
      I.splice(g, 1);
    }
    if (I.length === 3 && ori(Q[I[0]], Q[I[1]], Q[I[2]]) > 1e-10) T.push([I[0], I[1], I[2]]);
    return T;
  }
  const WEISS = [1, 1, 1];

  function neu() {
    const teile = new Map();
    const teil = s => {
      let t = teile.get(s);
      if (!t) teile.set(s, (t = { pos: [], nor: [], uv: [], col: [], idx: [] }));
      return t;
    };
    // corners of one flat piece → the number of the first
    function ecken(t, P, n, o) {
      const k = t.pos.length / 3,
        c = o.farbe || WEISS,
        eigen = o.n && Array.isArray(o.n[0]);
      let A = null;
      if (!o.uv) A = achsen(eigen ? n : o.n || n, o.u);
      for (let i = 0; i < P.length; i++) {
        const p = P[i],
          m = eigen ? o.n[i] : o.n || n,
          f = Array.isArray(c[0]) ? c[i] : c;
        t.pos.push(p[0], p[1], p[2]);
        t.nor.push(m[0], m[1], m[2]);
        if (o.uv) t.uv.push(o.uv[i][0], o.uv[i][1]);
        else t.uv.push(punkt(p, A[0]), punkt(p, A[1]));
        t.col.push(f[0], f[1], f[2]);
      }
      return k;
    }
    const N = {
      teile,
      teil,
      dreieck(stoff, a, b, c, o = {}) {
        const n = normale([a, b, c]);
        if (hypot(...n) < 1e-9) return N;
        const t = teil(stoff),
          k = ecken(t, [a, b, c], eins(n), o);
        t.idx.push(k, k + 1, k + 2);
        return N;
      },
      viereck(stoff, a, b, c, d, o = {}) {
        const n = normale([a, b, c, d]);
        if (hypot(...n) < 1e-9) return N;
        const t = teil(stoff),
          k = ecken(t, [a, b, c, d], eins(n), o);
        t.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
        return N;
      },
      vieleck(stoff, P, o = {}) {
        if (P.length === 3) return N.dreieck(stoff, P[0], P[1], P[2], o);
        const nn = normale(P);
        if (hypot(...nn) < 1e-9) return N;
        const n = eins(nn),
          t = teil(stoff),
          k = ecken(t, P, n, o);
        for (const [a, b, c] of ohren(P, n)) t.idx.push(k + a, k + b, k + c);
        return N;
      },
      kasten(stoff, m, A, B, C, o = {}) {
        const ohne = o.ohne || '',
          a = mal(A, -1),
          b = mal(B, -1),
          c = mal(C, -1);
        for (const [name, F, U, V] of [
          ['A+', A, B, C],
          ['A-', a, C, B],
          ['B+', B, C, A],
          ['B-', b, A, C],
          ['C+', C, A, B],
          ['C-', c, B, A],
        ]) {
          if (ohne.includes(name)) continue;
          const p = plus(m, F),
            q = plus(p, U, -1),
            r = plus(p, U);
          N.viereck(stoff, plus(q, V, -1), plus(r, V, -1), plus(r, V), plus(q, V), { farbe: o.farbe, u: o.u });
        }
        return N;
      },
      rohr(stoff, L, r, o = {}) {
        const n = o.n || 6,
          t = teil(stoff),
          c = o.farbe || WEISS,
          von = o.von ?? 0,
          bis = o.bis ?? 2 * PI,
          rund = bis - von > 2 * PI - 1e-6;
        let s = 0,
          vor = null,
          q = null;
        const m = L.length,
          k0 = t.pos.length / 3;
        for (let i = 0; i < m; i++) {
          const d = eins(minus(L[Math.min(m - 1, i + 1)], L[Math.max(0, i - 1)]));
          if (i) s += hypot(...minus(L[i], L[i - 1]));
          // a frame that does not twist: side stays level where the bar is not upright
          let seite = hypot(d[0], d[1]) > 0.05 ? eins([-d[1], d[0], 0]) : q || [1, 0, 0];
          if (vor && punkt(seite, vor) < 0) seite = mal(seite, -1);
          vor = seite;
          q = seite;
          const auf = kreuz(d, seite);
          for (let j = 0; j <= n; j++) {
            const w = von + ((bis - von) * j) / n,
              v = plus(mal(seite, cos(w)), auf, sin(w));
            t.pos.push(...plus(L[i], v, r));
            t.nor.push(...v);
            t.uv.push((r * (bis - von) * j) / n, s);
            t.col.push(c[0], c[1], c[2]);
          }
        }
        for (let i = 0; i < m - 1; i++)
          for (let j = 0; j < n; j++) {
            const a = k0 + i * (n + 1) + j,
              b = a + 1,
              e = a + n + 1,
              f = e + 1;
            t.idx.push(a, b, f, a, f, e);
          }
        if (o.zu && rund)
          for (const i of [0, m - 1]) {
            const d = eins(minus(L[Math.min(m - 1, i + 1)], L[Math.max(0, i - 1)])),
              v = i ? d : mal(d, -1),
              k = t.pos.length / 3;
            for (let j = 0; j < n; j++) {
              const e = (k0 + i * (n + 1) + j) * 3;
              t.pos.push(t.pos[e], t.pos[e + 1], t.pos[e + 2]);
              t.nor.push(...v);
              t.uv.push(cos((2 * PI * j) / n) * r, sin((2 * PI * j) / n) * r);
              t.col.push(c[0], c[1], c[2]);
            }
            for (let j = 1; j < n - 1; j++) i ? t.idx.push(k, k + j, k + j + 1) : t.idx.push(k, k + j + 1, k + j);
          }
        return N;
      },
      dazu(M) {
        for (const [s, q] of M.teile) {
          const t = teil(s),
            k = t.pos.length / 3;
          for (const a of ['pos', 'nor', 'uv', 'col']) for (let i = 0; i < q[a].length; i++) t[a].push(q[a][i]);
          for (let i = 0; i < q.idx.length; i++) t.idx.push(q.idx[i] + k);
        }
        return N;
      },
      zahl() {
        let z = 0;
        for (const t of teile.values()) z += t.idx.length / 3;
        return z;
      },
      grenzen() {
        const a = [Infinity, Infinity, Infinity],
          b = [-Infinity, -Infinity, -Infinity];
        for (const t of teile.values())
          for (let i = 0; i < t.pos.length; i++) {
            const k = i % 3;
            if (t.pos[i] < a[k]) a[k] = t.pos[i];
            if (t.pos[i] > b[k]) b[k] = t.pos[i];
          }
        return [a, b];
      },
    };
    return N;
  }
  return { neu, farbe, normale, achsen, ohren, plus, minus, mal, punkt, kreuz, eins };
})();
