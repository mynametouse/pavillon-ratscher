// ===================== natur-spass 1b: how timber, trunks and what the kit does not have look from near (GBSPFORM, pure, imports nothing) =====================
// The kit (gb_frei.js) says where a timber lies; here its picture from half a metre: planed edges broken by a few millimetres (they catch the
// light), the grain running along the piece whatever way it lies, every board cut from another place of the photo; peeled trunks that taper, lean
// and are never quite round. All as triangles in the garden's frame (x, up, −y): { pos, nor, uv } like GBGEL.netz.
//   GBSPFORM.holz(p)    the part p of the kit (box, prism, stab, pipe – its place and size stay what they are) with p.fase: 1 timber, 2 trunk
//   GBSPFORM.netz(p)    { t: 'form', art, … }: rinne (a split log hollowed out), kugel, rohr (a tube with a wall), schaufel … (null: not here)
//   GBSPFORM.sammler()  the collector the shapes are written with: .flach(a, b, c, n) .glatt(…) .viereck(…) → .fertig()
export const GBSPFORM = (() => {
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    eins = a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // the same place always gives the same number, 0 … 1
  const wurf = (...v) => {
    let h = 2166136261;
    for (const x of v) h = Math.imul(h ^ (Math.round(x * 997) | 0), 16777619);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  // ---------------------------------------------------------------- the collector ----------------------------------------------------------------
  // points and normals in the thing's own frame (x, y to the front, z up); a triangle that turns its back is turned round
  function sammler() {
    const P = [],
      N = [],
      U = [];
    const drei = (a, b, c, na, nb, nc, ua, ub, uc) => {
      const g = cross(sub(b, a), sub(c, a)),
        s = dot(g, na) + dot(g, nb) + dot(g, nc);
      for (const [q, n, u] of s >= 0
        ? [
            [a, na, ua],
            [b, nb, ub],
            [c, nc, uc],
          ]
        : [
            [a, na, ua],
            [c, nc, uc],
            [b, nb, ub],
          ]) {
        P.push(q[0], q[2], -q[1]);
        N.push(n[0], n[2], -n[1]);
        U.push(u[0], u[1]);
      }
    };
    const S = {
      drei,
      flach: (a, b, c, n, ua, ub, uc) => drei(a, b, c, n, n, n, ua, ub, uc),
      viereck(a, b, c, d, n, ua, ub, uc, ud) {
        drei(a, b, c, n, n, n, ua, ub, uc);
        drei(a, c, d, n, n, n, ua, uc, ud);
      },
      glatt(a, b, c, d, na, nb, nc, nd, ua, ub, uc, ud) {
        drei(a, b, c, na, nb, nc, ua, ub, uc);
        drei(a, c, d, na, nc, nd, ua, uc, ud);
      },
      // rows of rings: R[i][j] = [point, normal, uv], each ring closed by its last point
      ringe(R) {
        for (let i = 1; i < R.length; i++)
          for (let j = 1; j < R[i].length; j++) {
            const a = R[i - 1][j - 1],
              b = R[i - 1][j],
              c = R[i][j],
              d = R[i][j - 1];
            S.glatt(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], a[2], b[2], c[2], d[2]);
          }
        return S;
      },
      fertig: () => ({ pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(U) }),
      get n() {
        return P.length / 9;
      },
    };
    return S;
  }
  // ---------------------------------------------------------------- a timber ----------------------------------------------------------------
  // the polygon Q of a plane (s, t) pushed out from a0 to a1, its edges broken by c; g: the grain's direction in the plane (null: it runs the way
  // the polygon is pushed), map(s, t, a) → point
  function bohle(S, Q, a0, a1, c, g, map, k0) {
    const laengs = !g;
    g = g || [0, 1];
    // counter-clockwise, no points twice
    let F = 0;
    Q = Q.filter((q, i) => {
      const w = Q[(i + 1) % Q.length];
      return Math.hypot(q[0] - w[0], q[1] - w[1]) > 1e-4;
    });
    const n = Q.length;
    if (n < 3) return;
    for (let i = 0; i < n; i++) F += Q[i][0] * Q[(i + 1) % n][1] - Q[(i + 1) % n][0] * Q[i][1];
    if (F < 0) Q = Q.slice().reverse();
    const quer = [-g[1], g[0]],
      // another board of the same photo for every piece
      ou = wurf(k0, 1) * 7,
      ov = wurf(k0, 2) * 9,
      nul = map(0, 0, 0),
      ds = eins(sub(map(1, 0, 0), nul)),
      dt = eins(sub(map(0, 1, 0), nul)),
      da = eins(sub(map(0, 0, 1), nul)),
      nrm = (s, t, a) => eins(add(add(mul(ds, s), mul(dt, t)), mul(da, a)));
    const kante = Q.map((q, i) => {
      const w = Q[(i + 1) % n],
        l = Math.hypot(w[0] - q[0], w[1] - q[1]);
      return { e: [(w[0] - q[0]) / l, (w[1] - q[1]) / l], n: [(w[1] - q[1]) / l, -(w[0] - q[0]) / l], l };
    });
    c = Math.min(c, (a1 - a0) * 0.3, ...kante.map(k => k.l * 0.3));
    // the faces' own outline: every edge moved in by c
    const I = Q.map((q, i) => {
      const a = kante[(i + n - 1) % n].n,
        b = kante[i].n,
        d = 1 + a[0] * b[0] + a[1] * b[1];
      return d < 0.2 ? q.slice() : [q[0] - ((a[0] + b[0]) / d) * c, q[1] - ((a[1] + b[1]) / d) * c];
    });
    const uvF = q =>
        laengs
          ? [q[0] * 0.6 + ou, q[1] * 0.6 + ov] // the end of a board
          : [q[0] * quer[0] + q[1] * quer[1] + ou, q[0] * g[0] + q[1] * g[1] + ov],
      T = ohren(I);
    let um = 0; // the way round the outline
    for (const [a, s] of [
      [a0, -1],
      [a1, 1],
    ])
      for (const [i, j, k] of T)
        S.flach(
          map(I[i][0], I[i][1], a),
          map(I[j][0], I[j][1], a),
          map(I[k][0], I[k][1], a),
          mul(da, s),
          uvF(I[i]),
          uvF(I[j]),
          uvF(I[k])
        );
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        k = kante[i],
        // along the grain the photo runs on round the edge; at an end one sees it across, drawn together
        lang = Math.abs(k.e[0] * g[0] + k.e[1] * g[1]) > 0.5,
        um0 = um,
        uv = (q, a) => {
          if (laengs) return [um0 + (q === Q[i] ? 0 : k.l) + ou, a + ov];
          const f = uvF(q);
          return lang ? [a + ou + 0.37, f[1]] : [f[0], a * 0.25 + ov];
        },
        p = (q, a) => map(q[0], q[1], a),
        z0 = a0 + c,
        z1 = a1 - c;
      S.viereck(
        p(Q[i], z0),
        p(Q[j], z0),
        p(Q[j], z1),
        p(Q[i], z1),
        nrm(k.n[0], k.n[1], 0),
        uv(Q[i], z0),
        uv(Q[j], z0),
        uv(Q[j], z1),
        uv(Q[i], z1)
      );
      if (c > 0.0008)
        for (const [a, z, s] of [
          [a0, z0, -1],
          [a1, z1, 1],
        ])
          S.viereck(
            p(Q[i], z),
            p(Q[j], z),
            p(I[j], a),
            p(I[i], a),
            nrm(k.n[0], k.n[1], s),
            uv(Q[i], z),
            uv(Q[j], z),
            uv(Q[j], a),
            uv(Q[i], a)
          );
      um += k.l;
    }
  }
  // a simple polygon (counter-clockwise) as triangles: ears cut off one after another
  function ohren(Q) {
    const L = Q.map((_, i) => i),
      T = [],
      kr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let wache = 0;
    while (L.length > 3 && wache++ < 200) {
      let ok = false;
      for (let i = 0; i < L.length; i++) {
        const a = L[(i + L.length - 1) % L.length],
          b = L[i],
          c = L[(i + 1) % L.length];
        if (kr(Q[a], Q[b], Q[c]) <= 1e-12) continue;
        if (
          L.some(
            k =>
              k !== a &&
              k !== b &&
              k !== c &&
              kr(Q[a], Q[b], Q[k]) > 0 &&
              kr(Q[b], Q[c], Q[k]) > 0 &&
              kr(Q[c], Q[a], Q[k]) > 0
          )
        )
          continue;
        T.push([a, b, c]);
        L.splice(i, 1);
        ok = true;
        break;
      }
      if (!ok) break;
    }
    if (L.length >= 3) for (let i = 1; i < L.length - 1; i++) T.push([L[0], L[i], L[i + 1]]);
    return T;
  }
  const fase = (...m) => Math.min(0.006, 0.14 * Math.min(...m));
  function timber(p) {
    const S = sammler();
    if (p.t === 'box') {
      const [x0, x1, y0, y1, z0, z1] = p.a,
        w = x1 - x0,
        d = y1 - y0,
        h = z1 - z0,
        g = p.g || (h >= w && h >= d ? 'z' : w >= d ? 'x' : 'y'),
        k = wurf(x0, y0, z0),
        c = fase(w, d, h);
      // the broad face is the one with the grain in it: pushed out along the thinner of the two other ways
      const recht = (a, b) => [
        [a[0], b[0]],
        [a[1], b[0]],
        [a[1], b[1]],
        [a[0], b[1]],
      ];
      if (g === 'z') {
        if (w <= d) bohle(S, recht([y0, y1], [z0, z1]), x0, x1, c, [0, 1], (s, t, a) => [a, s, t], k);
        else bohle(S, recht([x0, x1], [z0, z1]), y0, y1, c, [0, 1], (s, t, a) => [s, a, t], k);
      } else if (g === 'x') {
        if (h <= d) bohle(S, recht([x0, x1], [y0, y1]), z0, z1, c, [1, 0], (s, t, a) => [s, t, a], k);
        else bohle(S, recht([x0, x1], [z0, z1]), y0, y1, c, [1, 0], (s, t, a) => [s, a, t], k);
      } else if (h <= w) bohle(S, recht([x0, x1], [y0, y1]), z0, z1, c, [0, 1], (s, t, a) => [s, t, a], k);
      else bohle(S, recht([y0, y1], [z0, z1]), x0, x1, c, [1, 0], (s, t, a) => [a, s, t], k);
    } else if (p.t === 'prism') {
      // the grain along the longest edge
      let b = [1, 0],
        l = 0,
        kurz = 1e9;
      p.poly.forEach((q, i) => {
        const w = p.poly[(i + 1) % p.poly.length],
          e = Math.hypot(w[0] - q[0], w[1] - q[1]);
        if (e > l) {
          l = e;
          b = [(w[0] - q[0]) / e, (w[1] - q[1]) / e];
        }
        if (e > 0.004) kurz = Math.min(kurz, e);
      });
      const map = p.ax === 'x' ? (s, t, a) => [a, s, t] : (s, t, a) => [s, a, t];
      bohle(
        S,
        p.poly,
        p.a0,
        p.a1,
        fase(p.a1 - p.a0, kurz),
        p.a1 - p.a0 > l * 1.2 ? null : b,
        map,
        wurf(p.a0, p.poly[0][0], p.poly[0][1])
      );
    } else if (p.t === 'stab') {
      const d = sub(p.bis, p.von),
        l = Math.hypot(...d) || 1e-3,
        u = mul(d, 1 / l),
        auf = p.n ? p.n : Math.abs(u[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1],
        v = eins(cross(u, auf)),
        w = cross(v, u),
        [b, h] = p.q;
      bohle(
        S,
        [
          [0, -h / 2],
          [l, -h / 2],
          [l, h / 2],
          [0, h / 2],
        ],
        -b / 2,
        b / 2,
        fase(b, h),
        [1, 0],
        (s, t, a) => add(add(add(p.von, mul(u, s)), mul(w, t)), mul(v, a)),
        wurf(...p.von)
      );
    } else return null;
    return S.fertig();
  }
  // ---------------------------------------------------------------- a peeled trunk ----------------------------------------------------------------
  // from A to B, r at its middle: thicker at its foot, a little bent (its ends stay where they are), never quite round; both ends sawn, their
  // edge broken. hirn: only the sawn ends (another material), sonst: only the mantle
  function stamm(A, B, r, o = {}) {
    const S = sammler(),
      d = sub(B, A),
      l = Math.hypot(...d) || 1e-3,
      u = mul(d, 1 / l),
      v = eins(cross(u, Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])),
      w = cross(u, v),
      k = wurf(...A, r),
      nw = o.nw || (r > 0.05 ? 14 : 8),
      nl = Math.max(2, Math.min(14, Math.round(l / 0.32))),
      // the thicker end below (lying: at A)
      zu = o.zopf ?? Math.min(0.16, 0.035 * l),
      sg = d[2] < -0.01 ? -1 : 1,
      krumm = Math.min(0.09 * r, 0.012) * Math.min(1, l / 2.5) * (o.gerade ? 0 : 1),
      ph = k * 6.283,
      ou = wurf(k, 3) * 5,
      ov = wurf(k, 4) * 6,
      rad = (t, a) =>
        r *
        (1 + zu * (0.5 - t) * sg) *
        (1 +
          0.035 * Math.cos(2 * (a - ph)) +
          0.018 * Math.cos(3 * a + ph * 2.3 + t * 2) +
          0.014 * Math.sin(t * l * 5.1 + a * 2 + ph)),
      mitte = t =>
        add(
          lerp(A, B, t),
          add(
            mul(v, krumm * Math.sin(Math.PI * t) * Math.cos(ph + t * 2.1) * 2),
            mul(w, krumm * Math.sin(Math.PI * t) * Math.sin(ph * 1.7 + t * 3.3) * 2)
          )
        ),
      ri = a => add(mul(v, Math.cos(a)), mul(w, Math.sin(a))),
      f = Math.min(0.006, r * 0.12);
    if (!o.hirn) {
      const R = [],
        ring = (t, dr, n) => {
          const L = [],
            m = mitte(t);
          for (let j = 0; j <= nw; j++) {
            const a = (j / nw) * 2 * Math.PI,
              q = ri(a);
            L.push([
              add(m, mul(q, rad(t, a) - dr)),
              n ? eins(add(q, mul(u, n))) : q,
              [(j / nw) * Math.max(0.3, Math.round(2 * Math.PI * r * 4) / 4) + ou, t * l + ov],
            ]);
          }
          return L;
        };
      R.push(ring(0, f, -1), ring(f / l, 0, 0));
      for (let i = 1; i < nl; i++) R.push(ring(i / nl, 0, 0));
      R.push(ring(1 - f / l, 0, 0), ring(1, f, 1));
      S.ringe(R);
    }
    if (o.hirn !== false)
      for (const [t, s] of [
        [0, -1],
        [1, 1],
      ]) {
        const m = mitte(t),
          n = mul(u, s);
        for (let j = 0; j < nw; j++) {
          const a = (j / nw) * 2 * Math.PI,
            b = ((j + 1) / nw) * 2 * Math.PI,
            e = q => add(m, mul(ri(q), rad(t, q) - f)),
            uv = q => [0.5 + 0.49 * Math.cos(q + ph), 0.5 + 0.49 * Math.sin(q + ph)];
          S.flach(m, e(a), e(b), n, [0.5, 0.5], uv(a), uv(b));
        }
      }
    return S.fertig();
  }
  // the ends of what the kit draws as a pipe or a round bar
  const enden = p => {
    if (p.t === 'stab') return [p.von, p.bis, p.q[0] / 2];
    const e = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[p.ax];
    return [sub(p.c, mul(e, p.len / 2)), add(p.c, mul(e, p.len / 2)), p.r];
  };
  function holz(p) {
    if (p.fase === 1) return timber(p);
    if (p.fase === 2 || p.fase === 3) {
      const [a, b, r] = enden(p);
      return stamm(a, b, r, { hirn: p.fase === 3, gerade: p.gerade, zopf: p.gerade ? 0 : undefined });
    }
    return null;
  }
  // ---------------------------------------------------------------- shapes of their own ----------------------------------------------------------------
  // a tube along points of space, round, its own radius everywhere (r a number or r(t)); zu: both ends closed
  function schlauch(S, pts, r, nw = 8, zu = true, uvm = 1) {
    const n = pts.length;
    let up = null,
      weg = 0;
    const R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)],
        u = eins(sub(b, a));
      if (!up) up = eins(cross(u, Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
      up = eins(sub(up, mul(u, dot(up, u))));
      const w = cross(u, up),
        q = typeof r === 'function' ? r(i / (n - 1)) : r;
      if (i) weg += Math.hypot(...sub(pts[i], pts[i - 1]));
      const L = [];
      for (let j = 0; j <= nw; j++) {
        const x = (j / nw) * 2 * Math.PI,
          d = add(mul(up, Math.cos(x)), mul(w, Math.sin(x)));
        L.push([add(pts[i], mul(d, q)), d, [(j / nw) * uvm * Math.max(0.05, 6.283 * q), weg * uvm]]);
      }
      R.push(L);
    }
    S.ringe(R);
    if (zu)
      for (const [L, s] of [
        [R[0], -1],
        [R[n - 1], 1],
      ]) {
        const i = s < 0 ? 0 : n - 1,
          u = mul(eins(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), s);
        for (let j = 1; j < L.length; j++) S.flach(pts[i], L[j - 1][0], L[j][0], u, [0, 0], L[j - 1][2], L[j][2]);
      }
    return S;
  }
  // turned on a lathe: the outline P [[r, z] …] (inside, outwards, over the rim, down the outside – what is seen lies to its left) round c; corners sharper than 40° stay corners.
  // flach: the picture lies on it as seen from above (the grain of a turned bowl), else once round it
  function gedreht(S, P, c, nw = 24, flach = 0) {
    const n = P.length,
      N = [];
    for (let i = 1; i < n; i++) {
      const d = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]],
        l = Math.hypot(...d) || 1;
      N.push([-d[1] / l, d[0] / l]);
    }
    let weg = 0;
    for (let i = 1; i < n; i++) {
      const an = k => {
          // the normal at the point k of the piece i: shared with the neighbour where the outline bends softly
          const a = N[i - 1],
            b = N[k === i ? i : i - 2];
          if (!b || a[0] * b[0] + a[1] * b[1] < 0.76) return a;
          const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
          return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
        },
        n0 = an(i - 1),
        n1 = an(i),
        l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]),
        ring = (q, m, v) => {
          const L = [];
          for (let j = 0; j <= nw; j++) {
            const a = (j / nw) * 2 * Math.PI,
              x = Math.cos(a),
              y = Math.sin(a);
            L.push([
              [c[0] + x * q[0], c[1] + y * q[0], c[2] + q[1]],
              [m[0] * x, m[0] * y, m[1]],
              flach ? [(c[0] + x * q[0]) * flach, (c[1] + y * q[0]) * flach] : [j / nw, v],
            ]);
          }
          return L;
        };
      S.ringe([ring(P[i - 1], n0, weg), ring(P[i], n1, weg + l)]);
      weg += l;
    }
    return S;
  }
  const ARTEN = {
    // half a log with a groove (gb_spass_murmel.js): a, b the groove's bottom at both ends, r the log, ri the groove; s 'borke' its bark, 'holz'
    // the split face, the groove, the sawn ends
    rinne(S, p) {
      const d = sub(p.b, p.a),
        l = Math.hypot(...d),
        u = mul(d, 1 / l),
        v = eins(cross([0, 0, 1], u)),
        w = cross(u, v),
        k = p.k || 0,
        n = Math.max(2, Math.round(l / 0.22)),
        na = 11,
        ou = wurf(k, 5) * 3,
        // a log is never quite round nor straight
        ra = (t, a) => p.r * (1 + 0.05 * Math.sin(t * 5.3 + k) * Math.sin(a * 2 + k) + 0.03 * Math.sin(t * 11 + a * 3)),
        m = t => add(add(p.a, mul(u, t)), mul(w, p.ri)),
        am = (t, r, a) => add(m(t), add(mul(v, Math.cos(a) * r), mul(w, Math.sin(a) * r))),
        W = j => Math.PI + (j / na) * Math.PI,
        ring = (t, innen) => {
          const L = [];
          for (let j = 0; j <= na; j++) {
            const a = W(j),
              r = innen ? p.ri : ra(t, a),
              s = innen ? -1 : 1;
            L.push([am(t, r, a), add(mul(v, Math.cos(a) * s), mul(w, Math.sin(a) * s)), [a * r + ou, t + ou]]);
          }
          return L;
        },
        R = [];
      for (let i = 0; i <= n; i++) R.push(ring((l * i) / n, p.s !== 'borke'));
      S.ringe(R);
      if (p.s === 'borke') return;
      // the split face on both sides of the groove
      for (let i = 0; i < n; i++)
        for (const a of [Math.PI, 2 * Math.PI]) {
          const t0 = (l * i) / n,
            t1 = (l * (i + 1)) / n,
            uv = (t, r) => [ou + 0.3 + (0.1 + r) * Math.cos(a), t + ou];
          S.viereck(
            am(t0, p.ri, a),
            am(t1, p.ri, a),
            am(t1, ra(t1, a), a),
            am(t0, ra(t0, a), a),
            w,
            uv(t0, p.ri),
            uv(t1, p.ri),
            uv(t1, p.r),
            uv(t0, p.r)
          );
        }
      for (const [t, sg] of [
        [0, -1],
        [l, 1],
      ])
        for (let j = 0; j < na; j++) {
          const q = [
              am(t, p.ri, W(j)),
              am(t, p.ri, W(j + 1)),
              am(t, ra(t, W(j + 1)), W(j + 1)),
              am(t, ra(t, W(j)), W(j)),
            ],
            uv = x => {
              const e = sub(x, m(t));
              return [dot(e, v) * 0.6 + ou, dot(e, w) * 0.6];
            };
          S.viereck(...q, mul(u, sg), ...q.map(uv));
        }
    },
    // a forked branch driven into the ground: a its foot, b where the pole lies in the fork (its lowest point), r
    gabel(S, p) {
      const k = p.k || 0,
        z = (f, g) => (wurf(k, f) - 0.5) * g,
        [x, y, h] = p.b,
        m = lerp(p.a, [x, y, h - 0.03], 0.55);
      schlauch(
        S,
        [
          p.a,
          lerp(p.a, m, 0.5),
          [m[0] + z(1, 0.035), m[1] + z(2, 0.03), m[2]],
          [x + z(3, 0.012), y + z(4, 0.01), h - 0.09],
          [x, y, h - 0.022],
        ],
        t => p.r * (1.16 - 0.26 * t),
        7,
        false
      );
      // the two arms of the fork end just below what lies on the pole
      for (const s of [-1, 1])
        schlauch(
          S,
          [
            [x, y, h - 0.05],
            [x + z(5 + s, 0.008), y + s * 0.023, h - 0.014],
            [x + z(9 + s, 0.014), y + s * 0.034, h + 0.012],
            [x + z(12 + s, 0.02), y + s * (0.036 + 0.008 * wurf(k, s + 20)), h + 0.03 + 0.006 * wurf(k, s + 8)],
          ],
          t => p.r * (0.86 - 0.24 * t),
          6
        );
    },
    // rope wound crosswise round two poles that cross at c in the plane y–z (quer: in the plane x–z): r their thickness together
    bund(S, p) {
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const L = [],
            o = (i - 1) * 0.009;
          for (let j = 0; j <= 12; j++) {
            const a = (j / 12) * 2 * Math.PI,
              q = Math.sin(a) * p.r * 1.06;
            const n = Math.cos(a) * (p.r * 0.86 + 0.002 * i),
              e = ((q + o) * s) / Math.SQRT2;
            L.push([p.c[0] + (p.quer ? e : n), p.c[1] + (p.quer ? n : e), p.c[2] + (q - o) / Math.SQRT2]);
          }
          schlauch(S, L, 0.0045, 4, false, 8);
        }
    },
    // a bowl with a hole, turned from one piece: ri the hole, ra and tan the cone the ball runs on, r its rim
    schale(S, p) {
      const h = (p.ra - p.ri) * p.tan;
      gedreht(
        S,
        [
          [p.ri, -0.016],
          [p.ri, 0],
          [p.ri + (p.ra - p.ri) * 0.33, h * 0.33],
          [p.ri + (p.ra - p.ri) * 0.66, h * 0.66],
          [p.ra, h],
          [p.ra + 0.007, h + 0.012],
          [p.ra + 0.012, h + 0.016],
          [p.r - 0.002, h + 0.014],
          [p.r, h + 0.007],
          [p.r - 0.004, h - 0.012],
          [p.r - 0.03, h - 0.034],
          [p.r * 0.62, 0.004],
          [p.r * 0.45, -0.014],
          [p.r * 0.43, -0.018],
          [p.ri, -0.016],
        ],
        p.c,
        36,
        1
      );
    },
    // a bell of brass, mouth down: c the middle of its dome
    kuppel(S, p) {
      const r = p.r,
        aus = [
          [0.0005, 1],
          [0.34, 0.94],
          [0.66, 0.75],
          [0.87, 0.48],
          [0.96, 0.15],
          [1, -0.2],
          [1.12, -0.44],
        ];
      gedreht(
        S,
        [
          ...aus.map(q => [q[0] * r, q[1] * r]),
          ...aus
            .slice()
            .reverse()
            .map(q => [q[0] * r * 0.9, q[1] * r - 0.004]),
        ],
        p.c,
        20
      );
    },
    // a zinc pail: c the middle of its bottom, r its rim, h; beads round it, a bail lying to the side
    eimer(S, p) {
      const { r, h, c } = p,
        b = r * 0.7,
        q = t => b + (r - b) * t,
        L = [];
      gedreht(
        S,
        [
          [0.0005, 0.012],
          [b - 0.004, 0.012],
          [b, 0],
          [q(0.05), h * 0.05],
          [q(0.36), h * 0.36],
          [q(0.38) + 0.004, h * 0.385],
          [q(0.41), h * 0.41],
          [q(0.66), h * 0.66],
          [q(0.68) + 0.004, h * 0.685],
          [q(0.71), h * 0.71],
          [r - 0.001, h * 0.985],
          [r + 0.006, h * 0.99],
          [r + 0.007, h],
          [r + 0.002, h + 0.006],
          [r - 0.003, h],
        ],
        c,
        28
      );
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI;
        L.push([
          c[0] + Math.cos(a) * (r + 0.008),
          c[1] + Math.sin(a) * (r + 0.02),
          c[2] + h * 0.93 - Math.sin(a) * h * 0.4,
        ]);
      }
      schlauch(S, L, 0.0032, 5);
      for (const s of [-1, 1])
        schlauch(
          S,
          [
            [c[0] + s * (r - 0.004), c[1], c[2] + h * 0.8],
            [c[0] + s * (r + 0.007), c[1], c[2] + h * 0.96],
          ],
          0.012,
          6
        );
    },
    // a box with rounded edges – sheet metal, cast housings: c its middle, mass [x, y, z], kr the rounding; the picture in metres
    rundbox(S, p) {
      const h = p.mass.map(q => q / 2),
        r = p.kr,
        K = q => [-q, -(q - r), q - r, q];
      for (let ax = 0; ax < 3; ax++)
        for (const s of [-1, 1]) {
          const u = (ax + 1) % 3,
            v = (ax + 2) % 3,
            at = (i, j) => {
              const q = [0, 0, 0];
              q[ax] = s * h[ax];
              q[u] = K(h[u])[i];
              q[v] = K(h[v])[j];
              const kern = q.map((w, k) => Math.max(r - h[k], Math.min(h[k] - r, w))),
                n = eins(sub(q, kern));
              return [add(p.c, add(kern, mul(n, r))), n, [q[u], q[v]]];
            };
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++) {
              const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
              S.glatt(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1], a[2], b[2], c[2], d[2]);
            }
        }
    },
    // a film reel, its axle along x: two flanges of sheet metal with three openings each (one sees the film between them); c, r, b their distance
    spule(S, p) {
      const { c, r, b } = p,
        at = (x, q, a) => [c[0] + x, c[1] + Math.cos(a) * q, c[2] + Math.sin(a) * q],
        uv = (q, a) => [Math.cos(a) * q, Math.sin(a) * q],
        blech = (x, r0, r1, a0, a1, n) => {
          for (let i = 0; i < n; i++) {
            const A = a0 + ((a1 - a0) * i) / n,
              E = a0 + ((a1 - a0) * (i + 1)) / n;
            for (const s of [-1, 1]) {
              const X = x + s * 0.0006;
              S.viereck(
                at(X, r0, A),
                at(X, r1, A),
                at(X, r1, E),
                at(X, r0, E),
                [s, 0, 0],
                uv(r0, A),
                uv(r1, A),
                uv(r1, E),
                uv(r0, E)
              );
            }
          }
        };
      for (const x of [-b / 2, b / 2]) {
        blech(x, r * 0.84, r, 0, 6.28319, 24);
        blech(x, 0.0004, r * 0.36, 0, 6.28319, 12);
        for (let k = 0; k < 3; k++) blech(x, r * 0.36, r * 0.84, k * 2.0944 - 0.3, k * 2.0944 + 0.3, 2);
      }
    },
    // a handful of straw at the bottom of a pail, so that nothing rattles: a low cushion
    kissen(S, p) {
      gedreht(
        S,
        [
          [0.0005, p.h],
          [p.r * 0.5, p.h * 0.94],
          [p.r * 0.85, p.h * 0.62],
          [p.r, 0],
        ],
        p.c,
        16,
        2.4
      );
    },
    // a pumpkin: twelve ribs, flat, sunk in at the stalk; the picture runs once round it (u) and from the blossom to the stalk (v)
    kuerbis(S, p) {
      const n = 12,
        nu = 13,
        nw = 48,
        k = p.k || 0,
        r = p.r,
        h = 0.76 + ((k * 5) % 4) * 0.035,
        ph = k * 1.3,
        at = (i, j) => {
          const a = (j / nw) * 2 * Math.PI,
            t = -Math.PI / 2 + (i / nu) * Math.PI,
            // round ribs, narrow valleys; two of them a little weaker
            tal = Math.pow(Math.abs(Math.cos((a * n) / 2 + ph)), 0.55) * (1 - 0.18 * Math.sin(a * 2 + ph)),
            c = Math.max(0, Math.cos(t)),
            q = Math.pow(c, 0.7) * (0.885 + 0.125 * tal) * (1 + 0.03 * Math.sin(a + ph)),
            s = Math.sin(t),
            tief = 0.24 * Math.pow(Math.abs(s), 7);
          return [
            p.c[0] + Math.cos(a) * r * q,
            p.c[1] + Math.sin(a) * r * q,
            p.c[2] + r * h * (s * (1 - tief) - 0.03 * (1 - tal) * c),
          ];
        },
        nr = (i, j) => {
          if (i < 0.5) return [0, 0, -1];
          if (i > nu - 0.5) return [0, 0, 1];
          const u = sub(at(i + 0.4, j), at(i - 0.4, j)),
            v = sub(at(i, j + 0.5), at(i, j - 0.5));
          return eins(cross(v, u));
        },
        R = [];
      for (let i = 0; i <= nu; i++) {
        const L = [];
        for (let j = 0; j <= nw; j++) L.push([at(i, j), nr(i, j), [j / nw + k * 0.13, i / nu]]);
        R.push(L);
      }
      S.ringe(R);
    },
    // its stalk: five-edged, bent, thicker where it sits
    kuerbisstiel(S, p) {
      const r = p.r,
        z = p.c[2] + r * 0.56,
        k = (p.k || 0) * 2.1,
        d = [Math.cos(k) * r * 0.28, Math.sin(k) * r * 0.28];
      schlauch(
        S,
        [
          [p.c[0], p.c[1], z],
          [p.c[0] + d[0] * 0.1, p.c[1] + d[1] * 0.1, z + r * 0.16],
          [p.c[0] + d[0] * 0.45, p.c[1] + d[1] * 0.45, z + r * 0.33],
          [p.c[0] + d[0], p.c[1] + d[1], z + r * 0.43],
        ],
        t => r * (t < 0.1 ? 0.2 : 0.105 + 0.03 * t),
        5
      );
    },
    // a ball: finer than the kit's, smooth
    kugel(S, p) {
      const nu = p.nu || 8,
        nw = p.nw || 14,
        R = [];
      for (let i = 0; i <= nu; i++) {
        const t = -Math.PI / 2 + (i / nu) * Math.PI,
          L = [];
        for (let j = 0; j <= nw; j++) {
          const a = (j / nw) * 2 * Math.PI,
            n = [Math.cos(t) * Math.cos(a), Math.cos(t) * Math.sin(a), Math.sin(t)];
          L.push([add(p.c, mul(n, p.r)), n, [(j / nw) * 2, i / nu]]);
        }
        R.push(L);
      }
      S.ringe(R);
    },
    // a metal pipe through points
    rohr(S, p) {
      schlauch(S, p.p, p.r, p.nw || 9);
    },
    // water running in a flume along y: b wide, from (y0, z0) to (y1, z1); its picture runs with it (as a brook's piece, gb_bau.js)
    lauf(S, p) {
      const n = 14,
        at = (i, s) => {
          const t = i / n,
            y = p.y0 + (p.y1 - p.y0) * t;
          return [p.c[0] + (s * p.b) / 2, y, p.z0 + (p.z1 - p.z0) * t + 0.004 * Math.sin(y * 17 + s) * (1 - t * 0.4)];
        },
        uv = q => [-q[1] / 0.7, q[0] / 0.7];
      for (let i = 0; i < n; i++) {
        const q = [at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)];
        S.viereck(...q, [0, 0, 1], ...q.map(uv));
      }
    },
    // the sheet of water over the flume's lip: c the middle of the lip, v its speed, tief how far it falls; it draws together
    fall(S, p) {
      const n = 9,
        m = 6,
        T = Math.sqrt((2 * p.tief) / 9.81),
        at = (i, j) => {
          const t = (T * i) / n,
            u = j / m - 0.5;
          return [
            p.c[0] + u * p.b * (1 - 0.3 * (i / n) * (i / n)) + 0.004 * Math.sin(i * 1.7 + j * 2.1),
            p.c[1] + p.v * t + 0.006 * Math.cos(j * 1.9),
            p.c[2] - 4.905 * t * t + 0.004 * Math.cos(j * 2.7 + i),
          ];
        };
      const R = [];
      for (let i = 0; i <= n; i++) {
        const L = [],
          t = (T * i) / n,
          nr = eins([0, 9.81 * t, p.v]);
        for (let j = 0; j <= m; j++)
          L.push([at(i, j), eins(add(nr, [0.25 * Math.sin(j * 2.3), 0, 0])), [j / m, i / n]]);
        R.push(L);
      }
      S.ringe(R);
    },
    // a rope or a cord through points; weich: a cable, it bends round them (so many pieces from one to the next)
    schnur(S, p) {
      let L = p.p;
      if (p.weich) {
        const P = p.p,
          am = i => P[Math.max(0, Math.min(P.length - 1, i))];
        L = [P[0]];
        for (let i = 1; i < P.length; i++)
          for (let k = 1; k <= p.weich; k++) {
            const t = k / p.weich,
              [a, b, c, d] = [am(i - 2), am(i - 1), am(i), am(i + 1)];
            L.push(
              b.map(
                (v, j) =>
                  0.5 *
                  (2 * v +
                    (c[j] - a[j]) * t +
                    (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t +
                    (3 * v - a[j] - 3 * c[j] + d[j]) * t * t * t)
              )
            );
          }
      }
      schlauch(S, L, p.r, p.nw || 6, true, 8);
    },
  };
  function netz(p) {
    if (p.art === 'stange') return stamm(p.a, p.b, p.r, { nw: p.nw || 9 });
    const f = ARTEN[p.art];
    if (!f) return null;
    const S = sammler();
    f(S, p);
    return S.fertig();
  }
  return {
    holz,
    netz,
    timber,
    stamm,
    schlauch,
    gedreht,
    sammler,
    bohle,
    ohren,
    ARTEN,
    wurf,
    v: { add, sub, mul, dot, cross, eins, lerp },
  };
})();
if (typeof window !== 'undefined') window.GBSPFORM = GBSPFORM;
