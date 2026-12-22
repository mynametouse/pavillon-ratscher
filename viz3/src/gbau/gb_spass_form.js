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
  // the polygon Q of a plane (s, t) pushed out from a0 to a1, its edges broken by c; g: the grain's direction in the plane, map(s, t, a) → point
  function bohle(S, Q, a0, a1, c, g, map, k0) {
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
    const uvF = q => [q[0] * quer[0] + q[1] * quer[1] + ou, q[0] * g[0] + q[1] * g[1] + ov],
      T = ohren(I);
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
        uv = (q, a) => {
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
      bohle(S, p.poly, p.a0, p.a1, fase(p.a1 - p.a0, kurz), b, map, wurf(p.a0, p.poly[0][0], p.poly[0][1]));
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
      return stamm(a, b, r, { hirn: p.fase === 3 });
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
  const ARTEN = {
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
    // a rope or a cord through points
    schnur(S, p) {
      schlauch(S, p.p, p.r, p.nw || 6, true, 8);
    },
  };
  function netz(p) {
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
    sammler,
    bohle,
    ohren,
    ARTEN,
    wurf,
    v: { add, sub, mul, dot, cross, eins, lerp },
  };
})();
if (typeof window !== 'undefined') window.GBSPFORM = GBSPFORM;
