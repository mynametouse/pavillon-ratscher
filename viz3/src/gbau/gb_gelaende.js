// ===================== echt-bauen, Thema „gelaende“ 1: walls, terraces, steps, a sunken seat, mounds, boulders (GBGEL, pure) =====================
// Falko, 22.12.2026: „Es geht um das ganze Gelände, also auch Landschaftsbau, den Bach …“ – and it must be built as one really builds it:
// a dry-stone wall in courses with staggered joints, leaning back (batter), on a bed of ballast below the ground, drained behind,
// coping stones on top. The garden is level in the model; what is built here shapes it locally and carries the walker.
//   GBGEL.baue(K, T0, o, B)   the parts, colliders, walk surfaces and the list of one thing (gb_bau.js klein() calls it: T0.gel)
//   GBGEL.netz(p)             { pos, nor, uv, n } the triangles of a stone in three's frame (x, up, −y) – any renderer draws it with
//                             four lines (gb_3d.js geoOf, tools/werkbank); pos/nor/uv: Float32Array, three points a triangle
//   GBGEL.huelle(p)           [x0, x1, y0, y1, z0, z1] the box of any part of gb_bau.js (contact, weights: gb_gelaende_werk.js, tests)
//   GBGEL.MASS                the measures of the trade used below (assumed values are named so in the work plans)
// A stone is a part of its own: { t: 'stein', m, ax: the axis it is seen along ('y' a stone in a wall along x, 'x' one in a wall along y,
// 'z' a slab), P: its outline [[u, v] …] counter-clockwise across ax (u: x or – for ax 'x' – y; v: z or – for ax 'z' – y), a0: its back,
// a1: its face (a1 < a0: it looks the other way), r: how round its edges are, w: how far its face bulges, an: how far the face leans
// back per metre of height, k: its seed, zu: the back is closed too }.
// Its box stands in `a` ([x0, x1, y0, y1, z0, z1]) for everything that only asks where it is.
// Every part carries wk: the group it is set with (course by course) – gb_gelaende_werk.js makes the work plan from them.
export const GBGEL = (() => {
  // deterministic scatter (the one of gb_bau.js): the same wall looks the same every time it is built
  const rnd = (i, k = 0) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r2 = v => Math.round(v * 100) / 100,
    r1 = v => Math.round(v * 10) / 10;
  const BRUCH = ['gel_stein1', 'gel_stein2', 'gel_stein3'];
  const MASS = {
    ANLAUF: 0.12, // batter: 12 cm a metre
    FUND: 0.3, // ballast below a wall (m deep)
    EIN: 0.07, // how deep the lowest course stands in the ground
    DECK: 0.07, // coping stones
    TIEF: 0.28, // depth of a stone in the wall
    DRAEN: 0.2, // drainage gravel behind a wall
    BOESCH: 1.5, // a bank runs 1.5 m for one metre of height
    LAGE: 0.145, // a course
    STUFE: 0.18, // the highest step
    DICHTE: 2.4, // t per m³ of sandstone or limestone
    HOHL: 0.72, // share of stone in a dry wall
    AUF: 1.25, // dug soil takes a quarter more room
    KARRE: 0.08, // m³ in a wheelbarrow
    MUTTER: 0.15, // topsoil taken off under a fill
  };
  // ---------------------------------------------------------------- the triangles of a stone ----------------------------------------------------------------
  function netz(p) {
    if (p.form === 'huegel') return netzHuegel(p);
    if (p.form === 'findling') return netzFindling(p);
    const N = netzStein(p);
    if (p.dreh) {
      // turned about the middle of the thing (a wall in a circle): local y looks along the angle p.dreh, 0 at the front, clockwise from above
      const co = Math.cos(p.dreh),
        si = Math.sin(p.dreh);
      for (const A of [N.pos, N.nor])
        for (let i = 0; i < A.length; i += 3) {
          const x = A[i],
            y = -A[i + 2];
          A[i] = x * co + y * si;
          A[i + 2] = x * si - y * co;
        }
    }
    return N;
  }
  function netzStein(p) {
    const P = p.P,
      n = P.length,
      s = p.a1 >= p.a0 ? 1 : -1,
      dick = Math.abs(p.a1 - p.a0),
      r = Math.min(p.r ?? 0.018, dick * 0.4),
      w = p.w ?? 0.012,
      an = p.an || 0,
      k = p.k || 0;
    let cu = 0,
      cv = 0,
      u0 = 1e9,
      u1 = -1e9,
      v0 = 1e9,
      v1 = -1e9;
    for (const q of P) {
      cu += q[0] / n;
      cv += q[1] / n;
      u0 = Math.min(u0, q[0]);
      u1 = Math.max(u1, q[0]);
      v0 = Math.min(v0, q[1]);
      v1 = Math.max(v1, q[1]);
    }
    const duenn = Math.min(u1 - u0, v1 - v0) * 0.27; // a thin stone is rounded less than half its height
    // outward normals of the outline at its corners
    const N = P.map((q, i) => {
      const a = P[(i + n - 1) % n],
        b = P[(i + 1) % n],
        x = b[1] - a[1],
        y = a[0] - b[0],
        l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    });
    // how far the face is drawn in at each corner: less than a thin stone is thick, and at a knocked-off corner less than its two legs –
    // else the face would fold over there
    const E = P.map((q, i) => Math.min(r * (0.85 + 0.7 * rnd(k + i, 21)), duenn));
    for (let i = 0; i < n; i++) {
      const z = P[(i + n - 1) % n],
        a = P[i],
        b = P[(i + 1) % n],
        c = P[(i + 2) % n];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.06) continue;
      const ab = (p0, p1, q) =>
          Math.abs((p1[0] - p0[0]) * (q[1] - p0[1]) - (p1[1] - p0[1]) * (q[0] - p0[0])) /
          (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1),
        g = 0.75 * Math.min(ab(z, a, b), ab(b, c, a));
      E[i] = Math.min(E[i], g);
      E[(i + 1) % n] = Math.min(E[(i + 1) % n], g);
    }
    // … and where it still would (a sharp corner of a small stone): less all round
    for (let v = 0; v < 5; v++) {
      const Q = P.map((q, i) => [q[0] - N[i][0] * E[i], q[1] - N[i][1] * E[i]]),
        mu = Q.reduce((s, q) => s + q[0], 0) / n,
        mv = Q.reduce((s, q) => s + q[1], 0) / n;
      if (Q.every((q, i) => (q[0] - mu) * (Q[(i + 1) % n][1] - mv) - (q[1] - mv) * (Q[(i + 1) % n][0] - mu) > 1e-6))
        break;
      for (let i = 0; i < n; i++) E[i] *= 0.55;
    }
    const lehn = v => -s * an * v,
      // rings [u, v, depth, nu, nv, nd]: the face inside its rounding, its edge, the back
      A = P.map((q, i) => {
        const u = q[0] - N[i][0] * E[i],
          v = q[1] - N[i][1] * E[i];
        return [u, v, p.a1 + s * w * 0.45 * (rnd(k + i, 22) - 0.4) + lehn(v), N[i][0] * 0.42, N[i][1] * 0.42, s * 0.9];
      }),
      C = P.map((q, i) => [
        q[0],
        q[1],
        p.a1 - s * r * (0.75 + 0.5 * rnd(k + i, 23)) + lehn(q[1]),
        N[i][0] * 0.94,
        N[i][1] * 0.94,
        s * 0.34,
      ]),
      ko = p.zu ? r * 0.6 : 0.006,
      D = P.map((q, i) => [q[0] - N[i][0] * ko, q[1] - N[i][1] * ko, p.a0 + lehn(q[1]), N[i][0], N[i][1], 0]),
      M = [
        A.reduce((s, q) => s + q[0], 0) / n,
        A.reduce((s, q) => s + q[1], 0) / n,
        p.a1 + s * w + lehn(cv),
        (rnd(k, 26) - 0.5) * 0.16,
        (rnd(k, 27) - 0.5) * 0.16,
        s,
      ],
      R = [cu, cv, p.a0 + lehn(cv), 0, 0, -s];
    const nt = n * (p.zu ? 6 : 5),
      pos = new Float32Array(nt * 9),
      nor = new Float32Array(nt * 9),
      uv = new Float32Array(nt * 6);
    let ip = 0,
      iu = 0;
    // a stone's own piece of the picture: turned and moved
    const wi = Math.floor(rnd(k, 28) * 4) * (Math.PI / 2) + (rnd(k, 29) - 0.5) * 0.4,
      co = Math.cos(wi),
      si = Math.sin(wi),
      ou = rnd(k, 30) * 1.5,
      ov = rnd(k, 31) * 1.5,
      put = (q, tu, tv) => {
        const l = Math.hypot(q[3], q[4], q[5]) || 1,
          a = q[3] / l,
          b = q[4] / l,
          c = q[5] / l;
        // (u, v, depth) → the group's frame: x = local x, y = up, z = −local y
        if (p.ax === 'y') {
          pos.set([q[0], q[1], -q[2]], ip);
          nor.set([a, b, -c], ip);
        } else if (p.ax === 'x') {
          pos.set([q[2], q[1], -q[0]], ip);
          nor.set([c, b, -a], ip);
        } else {
          pos.set([q[0], q[2], -q[1]], ip);
          nor.set([a, c, -b], ip);
        }
        ip += 3;
        uv[iu++] = tu;
        uv[iu++] = tv;
      },
      face = q => [ou + (q[0] - cu) * co - (q[1] - cv) * si, ov + (q[0] - cu) * si + (q[1] - cv) * co],
      // counter-clockwise round ax: for ax 'y' x × z looks along −y
      vor = (p.ax === 'y' ? -1 : 1) * s > 0,
      tri = (a, ta, b, tb, c, tc) => {
        put(a, ta[0], ta[1]);
        if (vor) {
          put(b, tb[0], tb[1]);
          put(c, tc[0], tc[1]);
        } else {
          put(c, tc[0], tc[1]);
          put(b, tb[0], tb[1]);
        }
      };
    let lauf = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        l = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
      tri(M, face(M), A[i], face(A[i]), A[j], face(A[j]));
      tri(A[i], face(A[i]), C[i], face(C[i]), C[j], face(C[j]));
      tri(A[i], face(A[i]), C[j], face(C[j]), A[j], face(A[j]));
      const c0 = [ou + lauf, ov],
        c1 = [ou + lauf + l, ov],
        d0 = [ou + lauf, ov + dick],
        d1 = [ou + lauf + l, ov + dick];
      tri(C[i], c0, D[i], d0, D[j], d1);
      tri(C[i], c0, D[j], d1, C[j], c1);
      if (p.zu) tri(R, face(R), D[j], face(D[j]), D[i], face(D[i]));
      lauf += l;
    }
    return { pos, nor, uv, n: nt };
  }
  // the box of a part (any type of gb_bau.js)
  function huelle(p) {
    if (p.t === 'box') return p.a.slice();
    if (p.t === 'plane') return [p.a[0], p.a[1], p.a[2], p.a[3], p.z, p.z];
    if (p.t === 'huelle') return p.a.slice();
    const mm = (L, i) => [Math.min(...L.map(q => q[i])), Math.max(...L.map(q => q[i]))];
    if (p.t === 'prism') {
      const b = mm(p.poly, 0),
        z = mm(p.poly, 1);
      return p.ax === 'x' ? [p.a0, p.a1, ...b, ...z] : [...b, p.a0, p.a1, ...z];
    }
    if (p.t === 'pipe') {
      const r = Math.max(p.r, p.r2 ?? p.r),
        l = p.len / 2,
        [x, y, z] = p.c;
      return p.ax === 'x'
        ? [x - l, x + l, y - r, y + r, z - r, z + r]
        : p.ax === 'y'
          ? [x - r, x + r, y - l, y + l, z - r, z + r]
          : [x - r, x + r, y - r, y + r, z - l, z + l];
    }
    if (p.t === 'stein' && p.form) {
      if (p.a) return p.a.slice();
      const a = netz(p).pos,
        h = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (let i = 0; i < a.length; i += 3)
        [a[i], -a[i + 2], a[i + 1]].forEach((v, k) => {
          h[2 * k] = Math.min(h[2 * k], v);
          h[2 * k + 1] = Math.max(h[2 * k + 1], v);
        });
      return h;
    }
    if (p.t === 'stab') {
      // a slanting bar: its two ends and half its thickness
      const e = Math.max(p.q[0], p.q[1]) / 2,
        l = Math.hypot(...[0, 1, 2].map(i => p.bis[i] - p.von[i])) || 1;
      return [0, 1, 2].flatMap(i => {
        const q = e * Math.sqrt(Math.max(0, 1 - ((p.bis[i] - p.von[i]) / l) ** 2));
        return [Math.min(p.von[i], p.bis[i]) - q, Math.max(p.von[i], p.bis[i]) + q];
      });
    }
    if (p.t === 'stein' && p.dreh) {
      const [x0, x1, y0, y1, z0, z1] = huelle(Object.assign({}, p, { dreh: 0 })),
        co = Math.cos(p.dreh),
        si = Math.sin(p.dreh),
        E = [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ].map(([x, y]) => [x * co + y * si, y * co - x * si]);
      return [...mm(E, 0), ...mm(E, 1), z0, z1];
    }
    if (p.t === 'stein') {
      const u = mm(p.P, 0),
        v = mm(p.P, 1),
        s = p.a1 >= p.a0 ? 1 : -1,
        an = p.an || 0,
        // the face leans with the height: its two ends
        f = [p.a0, p.a1 + s * (p.w ?? 0.012)].flatMap(a => (an ? [a - s * an * v[0], a - s * an * v[1]] : [a])),
        d = [Math.min(...f), Math.max(...f)];
      return p.ax === 'y' ? [...u, ...d, ...v] : p.ax === 'x' ? [...d, ...u, ...v] : [...u, ...v, ...d];
    }
    if (p.t === 'ball') {
      const sx = (p.s && p.s[0]) || 1,
        sy = (p.s && p.s[1]) || 1,
        k = p.knorrig != null ? 1.12 : 1,
        rr = p.r * Math.max(sx, sy) * k,
        rz = p.r * (p.sz || 1) * k;
      return [p.c[0] - rr, p.c[0] + rr, p.c[1] - rr, p.c[1] + rr, p.c[2] - rz, p.c[2] + rz];
    }
    // a plant: its foot
    return [p.c[0] - 0.1, p.c[0] + 0.1, p.c[1] - 0.1, p.c[1] + 0.1, p.c[2], p.c[2] + 0.4 * (p.h || 1)];
  }
  // ---------------------------------------------------------------- how a wall is laid ----------------------------------------------------------------
  // the outline of a stone between two upright joints (l0/l1: the left one at the foot and at the top, r0/r1 the right one) and two bed
  // joints (functions of u): corners knocked off, the middle of its bed and its head following the joints
  function umriss(l0, l1, r0, r1, zu, zo, k, f = 0.011) {
    const h = f / 2,
      J = (i, d) => (rnd(k, 40 + i) - 0.5) * d,
      L0 = l0 + h,
      L1 = l1 + h,
      R0 = r0 - h,
      R1 = r1 - h,
      hoch = zo((l1 + r1) / 2) - zu((l0 + r0) / 2) - f,
      breit = Math.min(R0 - L0, R1 - L1),
      dd = clamp(hoch / 0.1 - 0.25, 0, 1), // a thin stone is hollowed less
      c = i => Math.min(hoch * 0.34, breit * 0.3, 0.012 + 0.026 * rnd(k, 50 + i)),
      um = (L0 + R0) / 2 + J(1, breit * 0.2),
      om = (L1 + R1) / 2 + J(2, breit * 0.2),
      P = [
        [L0 + c(0), zu(L0 + c(0)) + h],
        [um, zu(um) + h + (0.002 + 0.007 * rnd(k, 60)) * dd],
        [R0 - c(1), zu(R0 - c(1)) + h],
        [R0, zu(R0) + h + c(2)],
        [R1, zo(R1) - h - c(3)],
        [R1 - c(4), zo(R1 - c(4)) - h],
        [om, zo(om) - h - (0.001 + 0.008 * rnd(k, 61)) * dd],
        [L1 + c(5), zo(L1 + c(5)) - h],
        [L1, zo(L1) - h - c(6)],
        [L0, zu(L0) + h + c(7)],
      ];
    return P;
  }
  // the bed joints of a wall: the courses' heights grow smaller upwards, no two alike; between them the joints swing a little
  function lager(H, seed, lage = MASS.LAGE, min = 2) {
    const n = Math.max(min, Math.round(H / lage)),
      F = [],
      Z = [0];
    for (let i = 0; i < n; i++) F.push((1.2 - (n > 1 ? (0.4 * i) / (n - 1) : 0)) * (0.84 + 0.32 * rnd(seed + i, 1)));
    const S = F.reduce((a, b) => a + b, 0);
    for (let i = 0; i < n; i++) Z.push(Z[i] + (H * F[i]) / S);
    Z[n] = H;
    return Z;
  }
  // one course after the other: [{ i, z0, z1, steine: [{ P, u0, u1, hoch }] }]. Z: the bed joints; von(i), bis(i): where course i begins and
  // ends; every upright joint keeps 9 cm away from the ones below; now and then a stone goes through two courses, or two thin
  // ones lie on each other. fest: the joints swing out to nothing this close to both ends (stones of two walls meet there)
  function lagen(Z, von, bis, seed, o = {}) {
    const n = Z.length - 1,
      A = o.welle ?? 0.013,
      ph = rnd(seed, 3) * 6,
      fuge = i => u => {
        if (i <= 0 || i >= n) return Z[clamp(i, 0, n)];
        const a = von(Math.min(i, n - 1)),
          b = bis(Math.min(i, n - 1)),
          rand = clamp(Math.min(u - a, b - u) / 0.35, 0, 1);
        return Z[i] + A * rand * (0.6 * Math.sin(u * 5.1 + ph + i * 1.9) + 0.4 * Math.sin(u * 11.3 + ph * 2 + i * 3.1));
      },
      out = [];
    let unten = [],
      durch = [];
    for (let i = 0; i < n; i++) {
      const hi = Z[i + 1] - Z[i],
        a0 = von(i),
        b0 = bis(i),
        neu = [],
        neuDurch = [],
        steine = [];
      // what stones from the course below leave free
      let frei = [[a0, b0]];
      for (const [p, q] of durch)
        frei = frei.flatMap(([a, b]) =>
          q <= a || p >= b
            ? [[a, b]]
            : [
                [a, p],
                [q, b],
              ].filter(e => e[1] - e[0] > 0.05)
        );
      let q = 0;
      for (const [a, b] of frei) {
        let u = a,
          tl = 0;
        if (a > a0 + 1e-6) neu.push(a);
        while (b - u > 1e-6) {
          const k = seed + i * 61 + q++ * 7.3;
          let l = clamp(hi * (1.55 + 2.3 * rnd(k, 2)), 0.17, 0.62 * (o.grob || 1));
          const rest = b - u;
          if (rest - l < 0.17) l = rest > 0.64 ? rest * (0.42 + 0.16 * rnd(k, 4)) : rest;
          let e = u + l;
          if (e < b - 1e-6) {
            // no joint over a joint: the place nearest to the wished one that keeps 9 cm away from all below (or as far as there is room)
            const weit = v => Math.min(1, ...unten.map(j => Math.abs(v - j))),
              O = [e, ...unten.flatMap(j => [j - 0.095, j + 0.095])].map(v => clamp(v, u + 0.13, b - 0.13)),
              gut = O.filter(v => weit(v) >= 0.0899);
            e = gut.length
              ? gut.reduce((p, v) => (Math.abs(v - e) < Math.abs(p - e) ? v : p))
              : O.reduce((p, v) => (weit(v) > weit(p) ? v : p));
          }
          const ende = e >= b - 1e-6,
            tr = ende ? 0 : (rnd(k, 5) - 0.5) * Math.min(0.035, hi * 0.22),
            breit = e - u;
          // a stone through two courses, or two flat ones
          const hochStein =
              i > 0 &&
              i < n - 1 &&
              breit > 0.17 &&
              breit < 0.36 &&
              u > a0 + 0.2 &&
              e < b0 - 0.2 &&
              u >= von(i + 1) &&
              rnd(k, 6) < 0.2,
            zwei = !hochStein && hi > 0.115 && breit > 0.22 && rnd(k, 7) < 0.13;
          if (hochStein) {
            steine.push({
              P: umriss(u + tl, u - tl, e + tr, e - tr, fuge(i), fuge(i + 2), k),
              u0: u,
              u1: e,
              hoch: 2,
              k,
            });
            neuDurch.push([u, e]);
          } else if (zwei) {
            const t = 0.4 + 0.2 * rnd(k, 8),
              mitte = v => fuge(i)(v) * (1 - t) + fuge(i + 1)(v) * t;
            steine.push(
              {
                P: umriss(u + tl, u + tl * 0.2, e + tr, e + tr * 0.2, fuge(i), mitte, k + 0.31),
                u0: u,
                u1: e,
                hoch: 0.5,
                k: k + 0.31,
              },
              {
                P: umriss(u - tl * 0.2, u - tl, e - tr * 0.2, e - tr, mitte, fuge(i + 1), k + 0.62),
                u0: u,
                u1: e,
                hoch: 0.5,
                k: k + 0.62,
              }
            );
          } else
            steine.push({
              P: umriss(u + tl, u - tl, e + tr, e - tr, fuge(i), fuge(i + 1), k),
              u0: u,
              u1: e,
              hoch: 1,
              k,
            });
          if (!ende) neu.push(e);
          u = e;
          tl = tr;
        }
        if (b < b0 - 1e-6) neu.push(b);
      }
      out.push({ i, z0: Z[i], z1: Z[i + 1], steine });
      unten = neu;
      durch = neuDurch;
    }
    return out;
  }
  const steinMat = k => BRUCH[rnd(k, 9) < 0.46 ? 0 : rnd(k, 9) < 0.78 ? 1 : 2];
  // the stones of a wall's face. G: { ax: 'x' it runs along x (faces ±y) | 'y' along y (faces ±x), s: ±1 the way its face looks, fuss: the
  // face's place at z = 0, Z, von, bis, seed, tief, an, wk: i → the group's name, m }
  function wand(K, G) {
    const L = lagen(G.Z, G.von, G.bis, G.seed, { welle: G.welle, grob: G.grob });
    for (const l of L) {
      // bond stones: in the course halfway up one a metre reaches deep into the wall (G.binder: how deep)
      const binderlage = l.i === Math.max(1, Math.floor((G.Z.length - 1) / 2));
      let ab = G.von(l.i) + (G.s > 0 ? 0.45 : 0.95);
      for (const q of l.steine) {
        const bind = !!G.binder && binderlage && q.hoch === 1 && (q.u0 + q.u1) / 2 >= ab;
        if (bind) ab = (q.u0 + q.u1) / 2 + 1;
        const t = bind ? G.binder : (G.tief || MASS.TIEF) * (0.86 + 0.28 * rnd(q.k, 10)) * (q.hoch > 1 ? 0.8 : 1),
          vor = (rnd(q.k, 11) - 0.5) * 0.022;
        K.stein(G.m ? G.m(q.k) : steinMat(q.k), {
          ax: G.ax === 'x' ? 'y' : 'x',
          P: q.P,
          a0: G.fuss - G.s * t,
          a1: G.fuss + G.s * vor,
          r: 0.013 + 0.012 * rnd(q.k, 12),
          w: 0.008 + 0.016 * rnd(q.k, 13),
          an: G.an ?? MASS.ANLAUF,
          k: q.k,
          zu: G.zu !== false,
          wk: G.wk(l.i),
          bind: bind || undefined,
        });
      }
    }
    return L;
  }
  // slabs laid flat in a row (coping stones, the slabs of a tread): along `ax` from a to b, across it from c to d, between z0 and z1; the
  // edges of c or d that show (rau: [c, d]) are broken, not sawn
  function platten(K, ax, a, b, c, d, z0, z1, seed, o = {}) {
    const n = o.n || Math.max(1, Math.round((b - a) / (o.lang || 0.52))),
      F = [];
    for (let i = 0; i < n; i++) F.push(0.8 + 0.4 * rnd(seed + i, 71));
    const S = F.reduce((s, v) => s + v, 0),
      rau = o.rau || [1, 1],
      f = o.fuge ?? 0.008;
    let u = a;
    for (let i = 0; i < n; i++) {
      const e = i === n - 1 ? b : u + ((b - a) * F[i]) / S,
        k = seed + i * 3.7,
        J = (q, w) => (rnd(k, 72 + q) - 0.5) * w,
        g = q => Math.min(0.05, (e - u) * 0.12) * (0.4 + 0.6 * rnd(k, 80 + q)),
        cc = q => c + rau[0] * (0.004 + 0.018 * rnd(k, 84 + q)),
        dd = q => d - rau[1] * (0.004 + 0.018 * rnd(k, 88 + q)),
        u0 = u + f / 2,
        u1 = e - f / 2,
        P = [
          [u0 + g(0), cc(0)],
          [(u0 + u1) / 2 + J(0, 0.08), cc(1) - rau[0] * 0.004],
          [u1 - g(1), cc(2)],
          [u1, c + 0.03 + rau[0] * 0.01],
          [u1, d - 0.03 - rau[1] * 0.01],
          [u1 - g(2), dd(0)],
          [(u0 + u1) / 2 + J(1, 0.08), dd(1) + rau[1] * 0.004],
          [u0 + g(3), dd(2)],
          [u0, d - 0.03 - rau[1] * 0.01],
          [u0, c + 0.03 + rau[0] * 0.01],
        ],
        // ax 'y': the row runs along y – u and v change places, the outline turned round
        Q = ax === 'x' ? P : P.map(q => [q[1], q[0]]).reverse();
      K.stein(o.m || steinMat(k), {
        ax: 'z',
        P: Q,
        a0: z0 + (o.uneben ? 0.006 * rnd(k, 92) : 0),
        a1: z1 - 0.004 - 0.006 * rnd(k, 93),
        r: o.r ?? 0.012,
        w: 0.004,
        k,
        zu: true,
        wk: o.wk,
      });
      u = e;
    }
    return n;
  }
  // an area cut into irregular cells (the outlines of flagstones, of the stones in a wire basket): a jittered grid's Voronoi cells, each drawn in by
  // half a joint; cells at the edge are cut straight
  function zellen(x0, x1, y0, y1, sx, sy, seed, f = 0.012, streu = 0.62) {
    const nx = Math.max(1, Math.round((x1 - x0) / sx)),
      ny = Math.max(1, Math.round((y1 - y0) / sy)),
      dx = (x1 - x0) / nx,
      dy = (y1 - y0) / ny,
      at = (i, j) => [
        x0 + (i + 0.5 + (j % 2 ? 0.25 : -0.25) + (rnd(seed + i * 17 + j * 131, 101) - 0.5) * streu) * dx,
        y0 + (j + 0.5 + (rnd(seed + i * 31 + j * 57, 102) - 0.5) * streu) * dy,
      ],
      out = [];
    for (let j = 0; j < ny; j++)
      for (let i = -1; i <= nx; i++) {
        const c = at(i, j);
        let P = [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ];
        for (let b = -2; b <= 2 && P.length; b++)
          for (let a = -2; a <= 2 && P.length; a++) {
            if (!a && !b) continue;
            const q = at(i + a, j + b);
            if (i + a < -1 || i + a > nx || j + b < 0 || j + b >= ny) continue;
            const mx = (c[0] + q[0]) / 2,
              my = (c[1] + q[1]) / 2,
              ux = q[0] - c[0],
              uy = q[1] - c[1];
            P = halb(P, mx, my, ux, uy);
          }
        P = einziehen(P, f / 2);
        if (P && flaeche(P) > sx * sy * 0.16) out.push({ P, k: seed + i * 7.7 + j * 91.3 });
      }
    return out;
  }
  // the part of a convex polygon on the near side of the line through m across u
  function halb(P, mx, my, ux, uy) {
    const out = [],
      d = q => (q[0] - mx) * ux + (q[1] - my) * uy;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        da = d(a),
        db = d(b);
      if (da <= 0) out.push(a);
      if (da < 0 !== db < 0 && Math.abs(da - db) > 1e-12) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  const flaeche = P => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };
  // a convex outline drawn in by e on every side; points closer than 2 cm become one
  function einziehen(P, e) {
    if (P.length < 3) return null;
    let Q = P;
    for (let i = 0; i < P.length && Q.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const nx = (b[1] - a[1]) / l,
        ny = -(b[0] - a[0]) / l;
      Q = halb(Q, a[0] - nx * e, a[1] - ny * e, nx, ny);
    }
    const out = [];
    for (const q of Q) {
      const l = out[out.length - 1];
      if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.02) out.push(q);
    }
    if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 0.02)
      out.pop();
    return out.length >= 3 ? out : null;
  }
  // parts put since `n` belong to the group wk
  const marke = (K, wk, tu) => {
    const n = K.P.length;
    tu();
    for (let i = n; i < K.P.length; i++) if (K.P[i].wk === undefined) K.P[i].wk = wk;
  };
  // a bed of ballast 30 cm deep under walls and steps, rammed in two layers ('grund1', 'grund2'); R: [[x0, x1, y0, y1] …], tief: its depth, mitte: where
  // the two layers meet
  function schotter(K, R, tief = MASS.FUND, mitte = -tief / 2) {
    for (const [wk, z0, z1] of [
      ['grund1', -tief, mitte],
      ['grund2', mitte, 0.012],
    ])
      marke(K, wk, () => {
        for (const [x0, x1, y0, y1] of R)
          K.prism('kies', 'x', x0, x1, [
            [y0, z0],
            [y1, z0],
            [y1, z1],
            [y0, z1],
          ]);
      });
  }
  // ---------------------------------------------------------------- the dry-stone wall standing free ----------------------------------------------------------------
  // Two faces leaning towards each other, small stones packed between them, a head stone through the whole wall at each end of every
  // course (long and short by turns), coping stones across. Thickness at the foot: 35 cm + a quarter of the height.
  const mauerDick = h => r1(0.35 + 0.25 * h);
  function mauerFrei(K, o, B) {
    const hw = o.w / 2,
      T = mauerDick(o.h),
      an = 0.1,
      H = o.h - MASS.DECK,
      seed = 11 + Math.round(o.w * 10) + Math.round(o.h * 100),
      Z = lager(H + MASS.EIN, seed).map(z => z - MASS.EIN),
      n = Z.length - 1,
      kopf = [0, 1].map(e => Z.map((z, i) => ((i + e) % 2 ? 0.37 : 0.24) * (0.92 + 0.16 * rnd(seed + i + e * 50, 14)))),
      von = i => -hw + kopf[0][clamp(i, 0, n - 1)],
      bis = i => hw - kopf[1][clamp(i, 0, n - 1)];
    K.phase(1);
    schotter(K, [[-hw - 0.1, hw + 0.1, -T / 2 - 0.1, T / 2 + 0.1]]);
    K.phase(2);
    for (const s of [1, -1])
      wand(K, {
        ax: 'x',
        s,
        fuss: (s * T) / 2,
        Z,
        von,
        bis,
        seed: seed + (s > 0 ? 0 : 500),
        tief: Math.min(MASS.TIEF, T * 0.46),
        binder: T * 0.76,
        an,
        wk: i => 'lage' + i,
      });
    for (let i = 0; i < n; i++) {
      const y0 = T / 2 - an * Z[i],
        y1 = T / 2 - an * Z[i + 1];
      // head stones: seen from the end, both long sides show too
      for (const e of [0, 1]) {
        const sg = e ? 1 : -1,
          k = seed + 900 + i * 5 + e;
        K.stein(steinMat(k), {
          ax: 'x',
          P: umriss(
            -y0,
            -y1,
            y0,
            y1,
            () => Z[i],
            () => Z[i + 1],
            k
          ),
          a0: sg * (hw - kopf[e][i] + 0.006),
          a1: sg * (hw - 0.006 * rnd(k, 15)),
          r: 0.02,
          w: 0.014,
          k,
          zu: true,
          wk: 'lage' + i,
        });
      }
      // what is packed between the faces
      marke(K, 'lage' + i, () =>
        K.prism('gel_fuge', 'x', von(i) - 0.04, bis(i) + 0.04, [
          [-y0 + 0.13, Z[i]],
          [y0 - 0.13, Z[i]],
          [y1 - 0.13, Z[i + 1] - 0.012],
          [-y1 + 0.13, Z[i + 1] - 0.012],
        ])
      );
    }
    K.phase(3);
    const yo = T / 2 - an * H + 0.03;
    platten(K, 'x', -hw - 0.02, hw + 0.02, -yo, yo, H, o.h, seed + 70, { wk: 'deck', uneben: true });
    if (o.h <= 0.55) K.walk(-hw, hw, -yo, yo, o.h); // low enough to sit and stand on
    K.col(-hw, hw, -T / 2, T / 2, 0, o.h);
    const V = o.w * (T - an * H) * H,
      t = V * MASS.HOHL * MASS.DICHTE;
    liste(K, {
      1: [['Schotter 0/32 für das Fundament (30 cm)', (o.w + 0.2) * (T + 0.2) * MASS.FUND, 'm³']],
      2: [
        ['Mauersteine Naturstein, bruchrau, 10 bis 40 cm', t, 't'],
        ['Hintermauerung und Zwicker (kleine Steine, Bruch)', V * 0.18 * 1.6, 't'],
      ],
      3: [['Decksteine Naturstein, 7 cm stark', o.w, 'm']],
    });
    B.top = o.h;
    B.hy = T / 2;
    B.info = {
      gel: {
        art: 'mauer',
        T,
        an,
        H,
        Z,
        n,
        t: r1(t + V * 0.18 * 1.6),
        aushub: r2((o.w + 0.2) * (T + 0.2) * (MASS.FUND + 0.02)),
        lagen: n,
      },
    };
    B.phasen = phasen(o, B.info.gel);
    return B;
  }
  // [phase]: rows of the list – name, amount, unit
  function liste(K, L) {
    for (const ph of Object.keys(L)) {
      K.phase(+ph);
      for (const [bez, m, e] of L[ph]) if (m > 0.004) K.fl('Garten', bez, e === 'Stück' ? Math.ceil(m) : r2(m), e);
    }
  }
  // ---------------------------------------------------------------- a terrace lifted above the garden ----------------------------------------------------------------
  // o.w × o.d: its whole place (without the steps in front). A retaining wall in front and at both sides, behind it the ground runs up
  // as a bank (1 : 1.5) – or, where that leaves too little room (or on request), a wall at the back too. The side walls step down with the
  // bank. Drainage gravel behind the walls, a drain at their foot, the fill in layers. Steps in front of the wall.
  const stufenMass = h => {
    const n = Math.max(1, Math.ceil(h / 0.1751)),
      s = h / n;
    return { n, s, a: clamp(r2(0.64 - 2 * s), 0.3, 0.38) };
  };
  // how the ground behind is held: the bank's run, the level area's depth
  const terrMass = o => {
    const lauf = MASS.BOESCH * o.h;
    const bank = o.hinten !== 'mauer' && o.d - lauf - 0.4 >= (o.bauart ? 0.35 : 1.6);
    return { bank, lauf: bank ? lauf : 0, tief: r2(bank ? o.d - lauf : o.d) };
  };
  function terrasse(K, o, B, x = {}) {
    const hw = o.w / 2,
      hd = o.d / 2,
      h = o.h,
      art = o.stuetz || 'stein',
      an = art === 'stein' ? MASS.ANLAUF : 0,
      TM = terrMass(o),
      yb = -hd + TM.lauf, // where the level area begins
      seed = 23 + Math.round(o.w * 10) + Math.round(o.h * 100) * 3 + Math.round(o.d * 10) * 7,
      mitBank = TM.bank,
      ST = x.treppe && x.treppe !== 'ohne' ? stufenMass(h) : null,
      bT = 1.12,
      xT = !ST ? 0 : x.treppe === 'links' ? -hw + 0.4 + bT / 2 : x.treppe === 'rechts' ? hw - 0.4 - bT / 2 : 0;
    // ---- the walls ----
    const W =
      art === 'palisaden'
        ? palisaden(K, o, { hw, hd, h, yb, mitBank, seed })
        : art === 'gabionen'
          ? gabionen(K, o, { hw, hd, h, yb, mitBank, seed })
          : steinwaende(K, o, { hw, hd, h, yb, mitBank, seed, an });
    // ---- behind them: drainage, the fill layer by layer ----
    const tW = W.tief, // the walls' depth at their foot
      nL = Math.max(2, Math.ceil(h / 0.24)),
      oben = h - x.belagDick,
      yBack = z => (mitBank ? -hd + 0.02 + MASS.BOESCH * z : -hd + tW),
      li = -hw + tW,
      re = hw - tW,
      vo = hd - tW;
    K.phase(2);
    marke(K, 'rohr', () => {
      K.pipe('gel_rohr', 'x', [0, vo - 0.09, 0.06], o.w - 2 * tW - 0.1, 0.05, { seg: 8, cap: true });
    });
    for (let i = 0; i < nL; i++) {
      const z0 = (oben * i) / nL,
        z1 = (oben * (i + 1)) / nL;
      marke(K, 'fuell' + i, () => {
        K.box('gel_draen', li, re, vo - MASS.DRAEN, vo, z0 + 0.001, z1, 'x');
        for (const s of [-1, 1])
          K.box(
            'gel_draen',
            s < 0 ? li : re - MASS.DRAEN,
            s < 0 ? li + MASS.DRAEN : re,
            Math.min(vo - MASS.DRAEN, yBack(z1) + 0.02),
            vo - MASS.DRAEN,
            z0 + 0.001,
            z1,
            'y'
          );
        K.prism('gel_erde', 'x', li + MASS.DRAEN, re - MASS.DRAEN, [
          [yBack(z0), z0],
          [vo - MASS.DRAEN, z0],
          [vo - MASS.DRAEN, z1],
          [yBack(z1), z1],
        ]);
        // … and under the bank out to the side walls
        if (mitBank)
          for (const s of [-1, 1])
            K.prism('gel_erde', 'x', s < 0 ? li - 0.1 : re - MASS.DRAEN, s < 0 ? li + MASS.DRAEN : re + 0.1, [
              [yBack(z0), z0],
              [Math.min(vo - MASS.DRAEN, yBack(z1) + 0.02), z0],
              [Math.min(vo - MASS.DRAEN, yBack(z1) + 0.02), z1],
              [yBack(z1), z1],
            ]);
      });
    }
    K.phase(3);
    // the bank: topsoil and grass
    if (mitBank) {
      marke(K, 'bank', () =>
        K.prism('gel_rasen', 'x', -hw + W.bankInnen, hw - W.bankInnen, [
          [-hd - 0.03, -0.01],
          [yb, h - 0.004],
          [yb, h - 0.07],
          [-hd + 0.09, -0.04],
        ])
      );
      // the walker goes up it in steps of 12 cm
      const ns = Math.max(1, Math.ceil(h / 0.12));
      for (let i = 0; i < ns; i++)
        K.walk(
          -hw + 0.1,
          hw - 0.1,
          -hd + (TM.lauf * i) / ns,
          -hd + (TM.lauf * (i + 1)) / ns + 0.01,
          (h * (i + 0.5)) / ns
        );
    }
    // ---- what one walks on ----
    const I = W.innen, // [x0, x1, y0, y1] inside the coping
      belag = [I[0], I[1], mitBank ? yb : I[2], I[3]];
    x.belag(belag, W);
    K.walk(-hw + 0.02, hw - 0.02, yb, hd - an * h, h);
    // colliders: from the garden the wall is a wall (up to knee height one steps up)
    if (h > 0.36) {
      const y1 = hd,
        y0 = hd - 0.3;
      if (ST) {
        if (xT - bT / 2 > -hw) K.col(-hw, xT - bT / 2, y0, y1, 0, h);
        if (xT + bT / 2 < hw) K.col(xT + bT / 2, hw, y0, y1, 0, h);
      } else K.col(-hw, hw, y0, y1, 0, h);
      // the side walls: in pieces, as high as the bank behind them
      const yy = mitBank ? [yb, ...[0.66, 0.4].map(t => -hd + TM.lauf * t)] : [-hd];
      let top = hd;
      yy.forEach((y, i) => {
        const zt = i === 0 ? h : ((y + hd) / TM.lauf) * h + 0.15;
        for (const s of [-1, 1]) K.col(s < 0 ? -hw : hw - 0.3, s < 0 ? -hw + 0.3 : hw, y, top, 0, zt);
        top = y;
      });
      if (!mitBank) K.col(-hw, hw, -hd, -hd + 0.3, 0, h);
    } else K.col(-hw, -hw + 0.12, hd - 0.12, hd, 0, 0.12);
    // ---- the steps in front ----
    if (ST) {
      treppe(K, {
        x0: xT - bT / 2,
        x1: xT + bT / 2,
        y: hd,
        ...ST,
        seed: seed + 300,
        art: x.stufen || 'block',
        wk: 'stufe',
      });
      B.ver = r2((ST.n - 1) * ST.a);
    }
    B.bareL = [[-hw - 0.12, hw + 0.12, -hd - (mitBank ? 0 : 0.12), hd + 0.12]];
    if (ST && ST.n > 1) B.bareL.push([xT - bT / 2 - 0.1, xT + bT / 2 + 0.1, hd, hd + (ST.n - 1) * ST.a + 0.12]);
    const lauf = 2 * (o.d - (mitBank ? TM.lauf / 2 : 0)) + o.w + (mitBank ? 0 : o.w - 0.8),
      Vf = Math.max(0, (o.w - 2 * tW) * (o.d - (mitBank ? TM.lauf / 2 : tW) - tW) * oben);
    const Vm = (o.w - 2 * tW) * (o.d - tW) * MASS.MUTTER;
    return { ST, xT, bT, W, TM, belag, lauf, Vf, Vm, nL, yb, hw, hd, seed, an, tW };
  }
  // the trench of the walls round a terrace, 10 cm wider than they are: in front, at both sides, at the back when there is no bank
  const rundum = (hw, hd, T, mitBank) => [
    [-hw - 0.1, hw + 0.1, hd - T - 0.1, hd + 0.1],
    [-hw - 0.1, -hw + T + 0.1, mitBank ? -hd : -hd + T + 0.1, hd - T - 0.1],
    [hw - T - 0.1, hw + 0.1, mitBank ? -hd : -hd + T + 0.1, hd - T - 0.1],
    ...(mitBank ? [] : [[-hw - 0.1, hw + 0.1, -hd - 0.1, -hd + T + 0.1]]),
  ];
  // a long high wall is built of larger stones (and stays below 25 000 triangles): how much larger, from the area of its faces
  const groesser = (o, h, mitBank) =>
    clamp(Math.sqrt(((o.w + (mitBank ? 1.7 : 2) * o.d + (mitBank ? 0 : o.w)) * h) / 10.5), 1, 1.36);
  // the retaining walls of natural stone: in front along x, at both sides along y (and at the back); corners bonded: course by course the
  // stones of the one wall and of the other run through to the corner
  function steinwaende(K, o, q) {
    const { hw, hd, h, yb, mitBank, seed, an } = q,
      H = h - MASS.DECK,
      grob = groesser(o, h, mitBank),
      Z = lager(H + MASS.EIN, seed, MASS.LAGE * grob).map(z => z - MASS.EIN),
      n = Z.length - 1,
      zm = i => (Z[clamp(i, 0, n - 1)] + Z[clamp(i, 0, n - 1) + 1]) / 2,
      T = 0.42, // the wall's thickness at its foot: face stones and what is packed behind them
      ecke = 0.3,
      // front: runs through at the even courses
      vx = i => hw - an * zm(i) - (i % 2 ? ecke : 0),
      sy1 = i => hd - an * zm(i) - (i % 2 ? 0 : ecke),
      // the side walls step down with the bank: a course begins where the bank reaches its bed
      sy0 = i =>
        mitBank
          ? Math.max(-hd + 0.04, -hd + MASS.BOESCH * Math.max(0, Z[clamp(i, 0, n - 1)] - 0.02))
          : -hd + an * zm(i) + (i % 2 ? 0 : ecke);
    K.phase(1);
    schotter(K, rundum(hw, hd, T, mitBank));
    K.phase(2);
    const wk = i => 'lage' + i;
    wand(K, { ax: 'x', s: 1, fuss: hd, Z, von: i => -vx(i), bis: vx, seed, an, wk, grob, binder: T + 0.06 });
    for (const s of [-1, 1])
      wand(K, {
        ax: 'y',
        s,
        fuss: s * hw,
        Z,
        von: sy0,
        bis: sy1,
        seed: seed + 100 + s * 40,
        an,
        wk,
        grob,
        binder: T + 0.06,
      });
    if (!mitBank)
      wand(K, {
        ax: 'x',
        s: -1,
        fuss: -hd,
        Z,
        von: i => -vx(i),
        bis: vx,
        seed: seed + 200,
        an,
        wk,
        grob,
        binder: T + 0.06,
      });
    // small stones packed behind the face
    for (let i = 0; i < n; i++)
      marke(K, wk(i), () => {
        const z0 = Math.max(-0.05, Z[i]),
          z1 = Z[i + 1] - 0.01,
          b = 0.2 + an * z1;
        K.box('gel_fuge', -hw + b, hw - b, hd - T, hd - b, z0, z1, 'x');
        for (const s of [-1, 1])
          K.box(
            'gel_fuge',
            s < 0 ? -hw + b : hw - T,
            s < 0 ? -hw + T : hw - b,
            sy0(i) + (mitBank ? 0.42 : 0.05),
            hd - T,
            z0,
            z1,
            'y'
          );
        if (!mitBank) K.box('gel_fuge', -hw + b, hw - b, -hd + b, -hd + T, z0, z1, 'x');
      });
    // coping: across the corners in front, then along the sides
    K.phase(3);
    const yo = hd - an * H + 0.03,
      xo = hw - an * H + 0.03,
      bD = 0.36;
    platten(K, 'x', -xo, xo, yo - bD, yo, H, h, seed + 70, { wk: 'deck', rau: [0.4, 1], uneben: true });
    for (const s of [-1, 1])
      platten(
        K,
        'y',
        mitBank ? yb - 0.05 : -yo + bD,
        yo - bD,
        s < 0 ? -xo : xo - bD,
        s < 0 ? -xo + bD : xo,
        H,
        h,
        seed + 80 + s,
        {
          wk: 'deck',
          rau: s < 0 ? [1, 0.4] : [0.4, 1],
          uneben: true,
        }
      );
    if (!mitBank) platten(K, 'x', -xo, xo, -yo, -yo + bD, H, h, seed + 90, { wk: 'deck', rau: [1, 0.4], uneben: true });
    return {
      tief: T,
      bankInnen: 0.24,
      innen: [-xo + bD + 0.004, xo - bD - 0.004, -yo + bD + 0.004, yo - bD - 0.004],
      kante: [xo, yo],
      Z,
      n,
      deckLang: 2 * xo + 2 * (yo - bD - (mitBank ? yb : -yo + bD)) + (mitBank ? 0 : 2 * xo),
    };
  }
  // round palisades side by side, a third of their length in the ground; along a bank they grow shorter with it
  function palisaden(K, o, q) {
    const { hw, hd, h, yb, mitBank, seed } = q,
      D = 0.12,
      ein = Math.max(0.3, h * 0.5);
    let nP = 0,
      lfm = 0;
    K.phase(1);
    schotter(K, rundum(hw, hd, 0.12, mitBank), ein + 0.1, -ein); // the palisades stand on the lower layer, the upper one is packed round them
    K.phase(2);
    let i = 0;
    const setz = (x, y, zt, wk) => {
      const k = seed + i++,
        d = D * (0.96 + 0.07 * rnd(k, 110)),
        t = zt + (rnd(k, 111) - 0.5) * 0.012;
      K.pipe(
        'gel_palisade',
        'z',
        [x + (rnd(k, 112) - 0.5) * 0.006, y + (rnd(k, 113) - 0.5) * 0.006, (t - ein) / 2],
        t + ein,
        d / 2,
        {
          seg: 9,
          cap: true,
          rot: rnd(k, 114) * 6,
          wk,
        }
      );
      nP++;
      lfm += Math.ceil((t + ein) * 20) / 20;
    };
    const reihe = (a, b) => {
      const n = Math.max(1, Math.round((b - a) / D));
      return Array.from({ length: n }, (_, j) => a + ((b - a) * (j + 0.5)) / n);
    };
    for (const x of reihe(-hw, hw)) setz(x, hd - D / 2, h, 'reihe0');
    for (const s of [-1, 1])
      for (const y of reihe(-hd, hd - D))
        setz(
          s * (hw - D / 2),
          y,
          mitBank && y < yb ? Math.max(0.07, ((y + hd) / (yb + hd)) * h + 0.05) : h,
          s < 0 ? 'reihe1' : 'reihe2'
        );
    if (!mitBank) for (const x of reihe(-hw + D, hw - D)) setz(x, -hd + D / 2, h, 'reihe3');
    return {
      tief: D + 0.03,
      bankInnen: D * 0.8,
      innen: [-hw + D, hw - D, -hd + D, hd - D],
      kante: [hw, hd],
      n: mitBank ? 3 : 4,
      nP,
      lfm,
      ein,
      D,
    };
  }
  // wire baskets filled with stones: baskets of 1 m (the last one of a row as it fits), 50 cm deep up to half a metre, two rows above
  function gabionen(K, o, q) {
    const { hw, hd, h, yb, mitBank, seed } = q,
      T = h > 0.55 ? 0.5 : 0.4,
      R = h > 0.55 ? [0, r2(h / 2), h] : [0, h],
      n = R.length - 1,
      gr = groesser(o, h * 1.25, mitBank) ** 1.4; // (the tops show too)
    let nK = 0,
      nr = 0;
    K.phase(1);
    schotter(K, rundum(hw, hd, T, mitBank));
    K.phase(2);
    // one basket: the stones that show at its faces (S: which), the wire round it
    const korb = (x0, x1, y0, y1, z0, z1, S, wk) => {
      const e = 0.012,
        k0 = seed + 1000 * ++nr,
        kd = wk + '.k' + nr + 'd'; // the wire of basket nr; its stones: … 's'
      nK++;
      marke(K, wk + '.k' + nr + 's', () => {
        K.box('gel_fuge', x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.05, z0, z1 - 0.04, 'x');
        const seite = (ax, s, a0, a1, tiefe) => {
          for (const c of zellen(
            a0 + e,
            a1 - e,
            z0 + e,
            z1 - e,
            0.155 * gr,
            0.125 * gr,
            k0 + (ax === 'y' ? 0 : 400) + s,
            0.006,
            0.7
          ))
            K.stein(steinMat(c.k), {
              ax,
              P: c.P,
              a0: tiefe - s * 0.06,
              a1: tiefe - s * (0.014 + 0.02 * rnd(c.k, 120)),
              r: 0.024,
              w: 0.012,
              k: c.k,
              zu: false,
            });
          // the wire: a sheet with the picture of its bars (gb_3d.js stabmatte), four rods at the edges
          if (ax === 'y')
            K.box(
              'gel_draht',
              a0,
              a1,
              s > 0 ? tiefe - 0.002 : tiefe - 0.001,
              s > 0 ? tiefe + 0.001 : tiefe + 0.002,
              z0,
              z1,
              'x',
              { cast: false, wk: kd }
            );
          else
            K.box(
              'gel_draht',
              s > 0 ? tiefe - 0.002 : tiefe - 0.001,
              s > 0 ? tiefe + 0.001 : tiefe + 0.002,
              a0,
              a1,
              z0,
              z1,
              'y',
              { cast: false, wk: kd }
            );
        };
        if (S.v) seite('y', 1, x0, x1, y1);
        if (S.h) seite('y', -1, x0, x1, y0);
        if (S.r) seite('x', 1, y0, y1, x1);
        if (S.l) seite('x', -1, y0, y1, x0);
        // the top: stones and wire where it shows
        if (S.o)
          for (const c of zellen(x0 + e, x1 - e, y0 + e, y1 - e, 0.17 * gr, 0.15 * gr, k0 + 800, 0.006, 0.7))
            K.stein(steinMat(c.k), {
              ax: 'z',
              P: c.P,
              a0: z1 - 0.07,
              a1: z1 - 0.012 - 0.014 * rnd(c.k, 121),
              r: 0.022,
              w: 0.008,
              k: c.k,
              zu: false,
            });
        for (const [x, y] of [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ])
          K.box('stahl', x - 0.003, x + 0.003, y - 0.003, y + 0.003, z0, z1, 'z', { cast: false, wk: kd });
        for (const y of [y0, y1])
          K.box('stahl', x0, x1, y - 0.003, y + 0.003, z1 - 0.003, z1 + 0.003, 'x', { cast: false, wk: kd });
      });
    };
    const teile = (a, b) => {
      const m = Math.max(1, Math.round((b - a) / 1.0));
      return Array.from({ length: m }, (_, j) => [a + ((b - a) * j) / m, a + ((b - a) * (j + 1)) / m]);
    };
    for (let i = 0; i < n; i++) {
      const z0 = R[i],
        z1 = R[i + 1],
        ob = i === n - 1,
        wk = 'lage' + i;
      const F = teile(-hw, hw);
      F.forEach(([a, b], j) => korb(a, b, hd - T, hd, z0, z1, { v: 1, l: j === 0, r: j === F.length - 1, o: ob }, wk));
      for (const s of [-1, 1]) {
        const ya = mitBank ? Math.max(-hd, -hd + MASS.BOESCH * z0 * 0.9) : -hd + T,
          S = teile(ya, hd - T);
        S.forEach(([a, b], j) =>
          korb(
            s < 0 ? -hw : hw - T,
            s < 0 ? -hw + T : hw,
            a,
            b,
            z0,
            z1,
            { l: s < 0, r: s > 0, h: j === 0 && mitBank, o: ob || (mitBank && a < -hd + MASS.BOESCH * R[i + 1]) },
            wk
          )
        );
      }
      if (!mitBank)
        F.forEach(([a, b], j) =>
          korb(a, b, -hd, -hd + T, z0, z1, { h: 1, l: j === 0, r: j === F.length - 1, o: ob }, wk)
        );
    }
    return { tief: T, bankInnen: T, innen: [-hw + T, hw - T, -hd + T, hd - T], kante: [hw, hd], n, nK, Z: R };
  }
  // ---------------------------------------------------------------- steps of stone in front of a wall ----------------------------------------------------------------
  // q: { x0, x1, y: the wall's line, n rises (the last one is the terrace), s: the rise, a: the tread, seed, wk }. Layer by layer: three
  // block stones in front, each layer 5 cm under the next, stones at both sides, gravel packed between, down to a bed of ballast.
  function treppe(K, q) {
    const { x0, x1, y, n, s, a, seed } = q,
      m = n - 1,
      front = j => y + (n - j) * a; // the front edge of step j (1 … m)
    if (m < 1) return;
    K.phase(1);
    schotter(K, [[x0 - 0.08, x1 + 0.08, y + 0.1, front(1) + 0.1]]);
    K.phase(3);
    for (let j = 1; j <= m; j++) {
      const z0 = j === 1 ? -0.05 : (j - 1) * s,
        z1 = j * s,
        yv = front(j),
        yh = Math.max(y + 0.015, yv - a - 0.06),
        wk = q.wk + j;
      // the tread's block stones, their joints staggered from step to step
      const w = x1 - x0,
        T = j % 2 ? [0, 0.36, 0.7, 1] : [0, 0.3, 0.63, 1];
      for (let i = 0; i < 3; i++) {
        const k = seed + j * 11 + i,
          u0 = x0 + w * T[i],
          u1 = x0 + w * T[i + 1];
        blockstein(K, u0, u1, yh, yv, z0, z1, k, wk);
      }
      if (yh > y + 0.05) {
        // its two sides, back to the wall
        const nS = Math.max(1, Math.round((yh - y) / 0.42));
        for (const sg of [-1, 1])
          for (let i = 0; i < nS; i++) {
            const k = seed + 200 + j * 17 + i * 3 + sg;
            blockstein(
              K,
              sg < 0 ? x0 : x1 - 0.3,
              sg < 0 ? x0 + 0.3 : x1,
              y + 0.015 + ((yh - y - 0.015) * i) / nS,
              y + 0.015 + ((yh - y - 0.015) * (i + 1)) / nS,
              z0,
              z1,
              k,
              wk
            );
          }
        marke(K, wk, () =>
          K.box('gel_fuge', x0 + 0.29, x1 - 0.29, y + 0.02, yh + 0.01, Math.max(z0, 0), z1 - 0.01, 'x')
        );
      }
      K.walk(x0, x1, yv - a, yv, z1);
    }
  }
  // a hewn block: seen from above (its tread), with broken edges
  function blockstein(K, x0, x1, y0, y1, z0, z1, k, wk, m) {
    const f = 0.004,
      j = q => 0.012 * rnd(k, 130 + q),
      c = q => 0.012 + 0.018 * rnd(k, 140 + q),
      a = x0 + f,
      b = x1 - f,
      u = y0 + f,
      v = y1;
    K.stein(m || steinMat(k), {
      ax: 'z',
      P: [
        [a + c(0), u + j(0)],
        [(a + b) / 2, u + j(1)],
        [b - c(1), u + j(2)],
        [b - j(3), u + c(2)],
        [b - j(4), v - c(3)],
        [b - c(4), v - j(5)],
        [(a + b) / 2 + 0.06 * (rnd(k, 150) - 0.5), v - j(6)],
        [a + c(5), v - j(7)],
        [a + j(8), v - c(6)],
        [a + j(9), u + c(7)],
      ],
      a0: z0,
      a1: z1 - 0.003 * rnd(k, 151),
      r: 0.014,
      w: 0.002,
      k,
      zu: true,
      wk,
    });
  }
  // ---------------------------------------------------------------- what lies on a terrace ----------------------------------------------------------------
  // [x0, x1, y0, y1] at the height z: lawn, gravel, flagstones (irregular, in chippings) or boards on bearers. → rows of the list
  function belag(K, art, R, z, seed) {
    const [x0, x1, y0, y1] = R,
      A = (x1 - x0) * (y1 - y0);
    if (art === 'kies') {
      marke(K, 'belag', () => {
        K.box('gel_kies', x0, x1, y0, y1, z - 0.06, z - 0.008, 'x');
        const n = Math.min(260, Math.round(A * 12));
        for (let i = 0; i < n; i++)
          K.ball(
            i % 3 ? 'kiesel1' : 'kiesel2',
            [x0 + 0.05 + rnd(i, 11) * (x1 - x0 - 0.1), y0 + 0.05 + rnd(i, 12) * (y1 - y0 - 0.1), z - 0.006],
            0.022 + rnd(i, 13) * 0.024,
            0.5,
            0
          );
      });
      return [['Kies 8/16, 5 cm', A, 'm²']];
    }
    if (art === 'platten') {
      marke(K, 'bett', () => K.box('gel_kies', x0, x1, y0, y1, z - 0.09, z - 0.018, 'x'));
      let n = 0;
      for (const c of zellen(x0, x1, y0, y1, 0.52, 0.44, seed + 40, 0.03, 0.72)) {
        K.stein(steinMat(c.k), {
          ax: 'z',
          P: c.P,
          a0: z - 0.045,
          a1: z - 0.002 - 0.004 * rnd(c.k, 122),
          r: 0.007,
          w: 0.002,
          k: c.k,
          zu: false,
          wk: 'belag',
        });
        n++;
      }
      return [
        ['Natursteinplatten 3–4 cm (Sandstein, Muschelkalk)', A, 'm²'],
        ['Splittbett 2/5, 5 cm, darunter Schotter', A, 'm²'],
      ];
    }
    if (art === 'dielen') {
      const nb = Math.max(2, Math.ceil((x1 - x0 - 0.1) / 0.5) + 1),
        nd = Math.max(2, Math.round((y1 - y0) / 0.15)),
        st = (y1 - y0) / nd;
      marke(K, 'bett', () => {
        K.box('gel_kies', x0, x1, y0, y1, z - 0.13, z - 0.1, 'x');
        for (let i = 0; i < nb; i++) {
          const x = x0 + 0.06 + ((x1 - x0 - 0.12) * i) / (nb - 1);
          K.box('holz', x - 0.03, x + 0.03, y0 + 0.02, y1 - 0.02, z - 0.1, z - 0.028, 'y');
        }
      });
      marke(K, 'belag', () => {
        for (let i = 0; i < nd; i++)
          K.box('boden', x0, x1, y0 + i * st + 0.003, y0 + (i + 1) * st - 0.003, z - 0.028, z, 'x');
      });
      K.holz('Garten', 'Lagerhölzer', [6, 7], y1 - y0 - 0.04, nb);
      return [
        ['Dielen Lärche 28 mm', A, 'm²'],
        ['Kies 8/16, 5 cm', A, 'm²'],
        ['Terrassenschrauben 5 × 80, Edelstahl', nd * nb * 2, 'Stück'],
      ];
    }
    // lawn; art 'beet': a bed with plants
    if (art === 'beet') {
      marke(K, 'belag', () => K.box('gel_mulch', x0, x1, y0, y1, z - 0.06, z - 0.012, 'x'));
      return [
        ['Rindenmulch oder Häcksel, 5 cm', A, 'm²'],
        ['Stauden im 9-cm-Topf (6 bis 8 je m²)', Math.max(3, Math.round(A * 6)), 'Stück'],
      ];
    }
    marke(K, 'belag', () => K.box('gel_rasen', x0, x1, y0, y1, z - 0.06, z - 0.006, 'x'));
    return [['Rasensaat (Kräuter- oder Gebrauchsrasen, 25 g je m²)', A, 'm²']];
  }
  // the thickness of what lies on the fill
  const BELAG = { rasen: 0.06, kies: 0.06, platten: 0.09, dielen: 0.13, beet: 0.06 };
  // a wooden railing along the coping: posts every 1.4 m, handrail, knee rail; P: [[x, y] …] an open line, z its foot
  function gelaender(K, P, z, aus) {
    let nP = 0,
      len = 0;
    for (let i = 0; i + 1 < P.length; i++) {
      const [ax, ay] = P[i],
        [bx, by] = P[i + 1],
        l = Math.hypot(bx - ax, by - ay);
      if (l < 0.3) continue;
      const m = Math.max(1, Math.ceil(l / 1.4)),
        quer = Math.abs(bx - ax) > Math.abs(by - ay);
      len += l;
      for (let j = 0; j <= m; j++) {
        if (j === 0 && i > 0 && !(aus && aus(i))) continue;
        const x = ax + ((bx - ax) * j) / m,
          y = ay + ((by - ay) * j) / m;
        K.box('holz', x - 0.035, x + 0.035, y - 0.035, y + 0.035, z, z + 0.86, 'z');
        nP++;
      }
      const x0 = Math.min(ax, bx),
        x1 = Math.max(ax, bx),
        y0 = Math.min(ay, by),
        y1 = Math.max(ay, by);
      if (quer) {
        K.box('moebel', x0 - 0.05, x1 + 0.05, y0 - 0.045, y0 + 0.045, z + 0.86, z + 0.9, 'x');
        for (const zz of [0.3, 0.58])
          K.box('moebel', x0, x1, y0 + 0.035, y0 + 0.057, z + zz, z + zz + 0.09, 'x', { cast: false });
        K.col(x0, x1, y0 - 0.05, y0 + 0.05, z, z + 0.9);
      } else {
        K.box('moebel', x0 - 0.045, x0 + 0.045, y0 - 0.05, y1 + 0.05, z + 0.86, z + 0.9, 'y');
        const sg = x0 > 0 ? 1 : -1;
        for (const zz of [0.3, 0.58])
          K.box(
            'moebel',
            x0 + (sg > 0 ? 0.035 : -0.057),
            x0 + (sg > 0 ? 0.057 : -0.035),
            y0,
            y1,
            z + zz,
            z + zz + 0.09,
            'y',
            { cast: false }
          );
        K.col(x0 - 0.05, x0 + 0.05, y0, y1, z, z + 0.9);
      }
    }
    return { nP, len };
  }
  // ================================================================ earth and boulders ================================================================
  // Parts of type 'stein' with a form of their own: 'huegel' – a surface of earth or grass over the ground (a mound, the bank beside a
  // stair, the ring round a sunken seat), p.hg says which –, 'findling' – a boulder, p.c its middle, p.g its half axes.
  const weich = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const uneben = (k, x, y) =>
    0.5 * Math.sin(x * 2.1 + k) * Math.sin(y * 2.7 + k * 1.7) + 0.5 * Math.sin(x * 4.3 + y * 3.1 + k * 2.3);
  // the height of the stair's line at y: from its front edge g.yv up to the landing at g.yp
  const steigung = (g, y) => clamp((g.h * (g.yv - y)) / (g.yv - g.yp), 0, g.h);
  const lauf15 = z => 2 * z + 0.15; // the run of a rounded bank that is nowhere steeper than 1 : 1.35
  // how high the earth lies at (x, y). hg: { art: 'wall', a: half the length of its spine, b: half its width at the foot, L: the run of its slope } |
  // { art: 'ring', ri, ro, L, tor: half the angle of the gap at the front, quer: the run of the slope down to it } | { art: 'hang', xi, yv, yp, yb }
  // beside and behind a stair; all: h, k: a seed, cut: only so high (while it is being filled)
  function hoehe(g, x, y) {
    let z = 0;
    if (g.art === 'wall') z = g.h * weich((g.b - Math.hypot(Math.max(0, Math.abs(x) - g.a), y)) / g.L);
    else if (g.art === 'ring') {
      const r = Math.hypot(x, y);
      z = g.h * weich((g.ro - r) / g.L) * weich(((Math.abs(Math.atan2(x, y)) - g.tor) * r) / g.quer);
    } else {
      const t = steigung(g, Math.max(y, g.yb)),
        d = Math.hypot(Math.max(0, Math.abs(x) - g.xi), Math.max(0, g.yb - y));
      z = t * weich(1 - d / lauf15(t));
    }
    return Math.min(g.cut ?? 99, Math.max(0, z + 0.028 * uneben(g.k || 0, x, y) * weich(z / 0.3)));
  }
  // its surface as a net of points [[x, y] …] rows from the inside outwards
  function gitter(g) {
    const out = [];
    if (g.art === 'wall') {
      const nb = 9,
        ng = Math.max(1, Math.round(g.a / 0.35)),
        U = [];
      for (let i = 0; i <= nb; i++) U.push([g.a, -Math.PI / 2 + (Math.PI * i) / nb]);
      for (let i = 1; i < ng; i++) U.push([g.a - (2 * g.a * i) / ng, Math.PI / 2]);
      for (let i = 0; i <= nb; i++) U.push([-g.a, Math.PI / 2 + (Math.PI * i) / nb]);
      for (let i = 1; i < ng; i++) U.push([-g.a + (2 * g.a * i) / ng, Math.PI * 1.5]);
      U.push(U[0]);
      const S = [1, ...(g.b - g.L > 0.1 ? [g.L / g.b] : []), ...[0.84, 0.68, 0.52, 0.36, 0.2, 0.08, 0].map(t => (t * g.L) / g.b)];
      for (const [x, w] of U) {
        // the foot is no compasses' work
        const e = 1 + 0.05 * Math.sin(w * 3 + (g.k || 0)) + 0.03 * Math.sin(w * 5 + x);
        out.push(S.map(s => [x + Math.cos(w) * g.b * (1 - s) * (1 + (e - 1) * (1 - s)), Math.sin(w) * g.b * (1 - s) * (1 + (e - 1) * (1 - s))]));
      }
    } else if (g.art === 'ring') {
      const n = Math.max(24, Math.round((2 * Math.PI - 2 * g.tor) * g.ro * 2.2)),
        nv = 8;
      for (let i = 0; i <= n; i++) {
        // closer together at the two ends, where the bank comes down
        const t = i / n,
          w = g.tor + (2 * Math.PI - 2 * g.tor) * (t - 0.045 * Math.sin(2 * Math.PI * t) * 1.6),
          Z = [];
        for (let j = 0; j <= nv; j++) {
          const r = g.ri + (g.ro * (1 + 0.025 * Math.sin(w * 5 + (g.k || 0))) - g.ri) * Math.pow(j / nv, 0.9);
          Z.push([Math.sin(w) * r, Math.cos(w) * r]);
        }
        out.push(Z);
      }
    } else {
      const U = [],
        ny = Math.max(3, Math.round((g.yv - g.yb) / 0.28)),
        nx = Math.max(2, Math.round((2 * g.xi) / 0.5)),
        nb = 5;
      for (let i = 0; i <= ny; i++) U.push([-g.xi, g.yv + ((g.yb - g.yv) * i) / ny, -1, 0]);
      for (let i = 1; i <= nb; i++) U.push([-g.xi, g.yb, -Math.cos((Math.PI * i) / 2 / nb), -Math.sin((Math.PI * i) / 2 / nb)]);
      for (let i = 1; i <= nx; i++) U.push([-g.xi + (2 * g.xi * i) / nx, g.yb, 0, -1]);
      for (let i = 1; i <= nb; i++) U.push([g.xi, g.yb, Math.sin((Math.PI * i) / 2 / nb), -Math.cos((Math.PI * i) / 2 / nb)]);
      for (let i = 1; i <= ny; i++) U.push([g.xi, g.yb + ((g.yv - g.yb) * i) / ny, 1, 0]);
      for (const [x, y, nx1, ny1] of U) {
        const L = lauf15(steigung(g, y));
        out.push([0, 0.12, 0.26, 0.42, 0.58, 0.74, 0.88, 1].map(t => [x + nx1 * L * t, y + ny1 * L * t]));
      }
    }
    return out;
  }
  function netzHuegel(p) {
    const g = p.hg,
      G = gitter(g),
      T = [],
      E = 0.03,
      P = G.map(Z =>
        Z.map(([x, y], j) => {
          const z = j === Z.length - 1 ? -0.03 : hoehe(g, x, y),
            nx = -(hoehe(g, x + E, y) - hoehe(g, x - E, y)) / (2 * E),
            ny = -(hoehe(g, x, y + E) - hoehe(g, x, y - E)) / (2 * E),
            l = Math.sqrt(nx * nx + ny * ny + 1);
          return [x, y, z, nx / l, ny / l, 1 / l];
        })
      ),
      kreuz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
      dazu = (a, b, c) => {
        const f = kreuz(a, b, c);
        if (Math.abs(f) > 1e-7) T.push(f > 0 ? [a, b, c] : [a, c, b]);
      };
    for (let i = 0; i + 1 < P.length; i++)
      for (let j = 0; j + 1 < P[i].length; j++) {
        dazu(P[i][j], P[i][j + 1], P[i + 1][j + 1]);
        dazu(P[i][j], P[i + 1][j + 1], P[i + 1][j]);
      }
    return dreiecke(T, q => [q[0], q[1]]);
  }
  // triangles [[x, y, z, nx, ny, nz] × 3] → the arrays of a geometry (x, z, −y)
  function dreiecke(T, bild) {
    const pos = new Float32Array(T.length * 9),
      nor = new Float32Array(T.length * 9),
      uv = new Float32Array(T.length * 6);
    let i = 0,
      u = 0;
    for (const D of T)
      for (const q of D) {
        pos.set([q[0], q[2], -q[1]], i);
        nor.set([q[3], q[5], -q[4]], i);
        i += 3;
        const [a, b] = bild(q, D);
        uv[u++] = a;
        uv[u++] = b;
      }
    return { pos, nor, uv, n: T.length };
  }
  // a ball of 20 · 4ᵈ triangles, once for all boulders
  const KUGEL = {};
  function kugel(d) {
    if (KUGEL[d]) return KUGEL[d];
    const t = (1 + Math.sqrt(5)) / 2,
      V = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ].map(eins);
    let F = '0 11 5,0 5 1,0 1 7,0 7 10,0 10 11,1 5 9,5 11 4,11 10 2,10 7 6,7 1 8,3 9 4,3 4 2,3 2 6,3 6 8,3 8 9,4 9 5,2 4 11,6 2 10,8 6 7,9 8 1'
      .split(',')
      .map(s => s.split(' ').map(Number));
    for (let k = 0; k < d; k++) {
      const M = new Map(),
        mit = (a, b) => {
          const s = a < b ? a + '_' + b : b + '_' + a;
          if (!M.has(s)) {
            M.set(s, V.length);
            V.push(eins([0, 1, 2].map(i => V[a][i] + V[b][i])));
          }
          return M.get(s);
        };
      F = F.flatMap(([a, b, c]) => {
        const x = mit(a, b),
          y = mit(b, c),
          z = mit(c, a);
        return [
          [a, x, z],
          [b, y, x],
          [c, z, y],
          [x, y, z],
        ];
      });
    }
    return (KUGEL[d] = { V, F });
  }
  function eins(v) {
    const l = Math.hypot(...v) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  // a boulder: the ball pushed in and out a little and cut flat where it broke long ago; edges worn round
  function netzFindling(p) {
    const { V, F } = kugel(p.det ?? 2),
      k = p.k || 0,
      [rx, ry, rz] = p.g,
      co = Math.cos(p.rot || 0),
      si = Math.sin(p.rot || 0),
      S = Array.from({ length: 11 }, (_, i) => {
        const w = rnd(k + i, 171) * 6.2832,
          h = i === 0 ? 0.95 : i === 1 ? -0.8 : (rnd(k + i, 172) - 0.45) * 1.5,
          c = Math.sqrt(Math.max(0, 1 - Math.min(1, h * h)));
        return { n: eins([Math.cos(w) * c, Math.sin(w) * c, h]), d: 0.68 + 0.24 * rnd(k + i, 173) };
      }),
      Q = V.map(v => {
        const w = 1 + 0.09 * Math.sin(v[0] * 3.1 + k) * Math.cos(v[1] * 2.7 + k * 1.3) + 0.05 * Math.sin(v[2] * 5.3 + v[0] * 4 + k * 2.1);
        let q = v.map(e => e * w);
        for (const e of S) {
          const t = q[0] * e.n[0] + q[1] * e.n[1] + q[2] * e.n[2] - e.d;
          if (t > 0) q = q.map((s, i) => s - e.n[i] * t * 0.94);
        }
        const x = q[0] * rx,
          y = q[1] * ry;
        return [p.c[0] + x * co - y * si, p.c[1] + x * si + y * co, p.c[2] + q[2] * rz];
      }),
      N = Q.map(() => [0, 0, 0]),
      flach = F.map(([a, b, c]) => {
        const u = Q[b].map((v, i) => v - Q[a][i]),
          w = Q[c].map((v, i) => v - Q[a][i]),
          n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        for (const i of [a, b, c]) for (let j = 0; j < 3; j++) N[i][j] += n[j];
        return eins(n);
      });
    N.forEach((n, i) => (N[i] = eins(n)));
    // the picture from the side it is seen from most: no smearing on steep faces
    return dreiecke(
      F.map((f, i) => Object.assign(f.map(a => [...Q[a], ...eins(N[a].map((v, j) => v * 0.55 + flach[i][j] * 0.45))]), { f: flach[i] })),
      (q, D) => {
        const n = D.f.map(Math.abs);
        return n[2] >= n[0] && n[2] >= n[1] ? [q[0] + k, q[1]] : n[0] >= n[1] ? [q[1] + k, q[2]] : [q[0] + k, q[2]];
      }
    );
  }
  // m³ of a closed net (a boulder)
  function raumNetz(N) {
    let V = 0;
    for (let i = 0; i < N.pos.length; i += 9) {
      const [a, b, c, d, e, f, g, h, j] = N.pos.subarray(i, i + 9);
      V += a * (e * j - f * h) - b * (d * j - f * g) + c * (d * h - e * g);
    }
    return Math.abs(V) / 6;
  }
  // m³ of earth under a surface, and its m² seen from above
  function raumHuegel(g) {
    const R = [].concat(...gitter(g)),
      x0 = Math.min(...R.map(q => q[0])),
      x1 = Math.max(...R.map(q => q[0])),
      y0 = Math.min(...R.map(q => q[1])),
      y1 = Math.max(...R.map(q => q[1])),
      q = Math.max(0.05, Math.sqrt(((x1 - x0) * (y1 - y0)) / 6000));
    let V = 0,
      A = 0;
    for (let x = x0 + q / 2; x < x1; x += q)
      for (let y = y0 + q / 2; y < y1; y += q) {
        if (g.art === 'ring' && Math.hypot(x, y) < g.ri) continue;
        if (g.art === 'hang' && Math.abs(x) < g.xi && y > g.yb) continue;
        const z = hoehe(g, x, y);
        if (z > 0.004) {
          V += z * q * q;
          A += q * q;
        }
      }
    return { V, A };
  }
  const huegel = (K, m, hg, x = {}) => K.stein(m, Object.assign({ form: 'huegel', hg }, x));
  const findling = (K, m, c, g, k, x = {}) => K.stein(m, Object.assign({ form: 'findling', c, g, k, rot: rnd(k, 174) * 6.28 }, x));
  // steps of 15 cm for the walker over a mound: rectangles laid into the oval of every height
  function laufWall(K, hg, dz = 0.15) {
    const n = Math.max(1, Math.round(hg.h / dz));
    for (let i = 0; i < n; i++) {
      const z = (hg.h * (i + 0.6)) / n;
      // where the slope is that high (weich turned round by halving)
      let a = 0,
        b = 1;
      for (let j = 0; j < 18; j++) (weich((a + b) / 2) * hg.h < z ? (a = (a + b) / 2) : (b = (a + b) / 2));
      const r = hg.b - a * hg.L;
      if (r < 0.12) continue;
      for (const [u, v] of [
        [0.93, 0.37],
        [0.71, 0.71],
        [0.37, 0.93],
      ])
        K.walk(-hg.a - r * u, hg.a + r * u, -r * v, r * v, r2(z));
    }
  }
  // ---------------------------------------------------------------- a mound ----------------------------------------------------------------
  function erdwall(K, o, B) {
    const b = o.d / 2,
      hg = { art: 'wall', a: Math.max(0, o.w / 2 - b), b, L: Math.min(b, Math.max(2 * o.h, b * 0.84)), h: o.h, k: 3 + Math.round(o.w * 7 + o.d * 3) },
      kern = Object.assign({}, hg, { b: b - 0.1, h: o.h - MASS.MUTTER }),
      art = o.bewuchs || 'wiese',
      { V, A } = raumHuegel(hg);
    K.phase(1);
    huegel(K, 'gel_erde', kern, { wk: 'kern' });
    K.phase(2);
    huegel(K, art === 'stauden' ? 'gel_mulch' : 'gel_rasen', hg, { wk: 'haut' });
    K.phase(3);
    // what grows on it: denser below than on the dry top
    const n = Math.round(clamp(A * (art === 'stauden' ? 3.4 : art === 'wiese' ? 2.2 : 0.8), 12, 64)),
      WAS =
        art === 'stauden'
          ? ['katzenminze', 'lavendel', 'fetthenne', 'frauenmantel', 'sonnenhut_gelb', 'aster', 'blauschwingel', 'lampenputzergras']
          : art === 'wiese'
            ? ['reitgras', 'katzenminze', 'blauschwingel', 'sonnenhut_gelb', 'reitgras', 'aster', 'fetthenne']
            : ['blauschwingel', 'frauenmantel', 'reitgras'];
    let nP = 0;
    for (let i = 0; i < n * 3 && nP < n; i++) {
      const x = (rnd(i, 180) - 0.5) * (o.w - 0.5),
        y = (rnd(i, 181) - 0.5) * (o.d - 0.4),
        z = hoehe(hg, x, y);
      if (z < 0.05) continue;
      K.pflanze(WAS[Math.floor(rnd(Math.floor(x * 1.4) + Math.floor(y * 1.6) * 7, 182) * WAS.length)], [x, y, z - 0.015], 0.7 + 0.25 * rnd(i, 183), 1200 + i * 3, { wk: 'pflanzen' });
      nP++;
    }
    // two, three stones at its foot
    let nS = 0,
      tS = 0;
    for (let i = 0; i < 3; i++) {
      const w = 0.5 + i * 0.42 + rnd(i, 184) * 0.2,
        r = 0.17 + 0.12 * rnd(i, 185),
        x = hg.a * 0.6 + Math.cos(w) * b * 0.8,
        y = Math.sin(w) * b * 0.8;
      findling(K, BRUCH[i % 3], [x, y, hoehe(hg, x, y) + r * 0.3], [r * 1.25, r, r * 0.85], 70 + i * 13, { wk: 'steine', det: 2 });
      tS += (raumNetz(netz(K.P[K.P.length - 1])) * 2.6);
      nS++;
    }
    laufWall(K, hg);
    // what stands in the way inside it, lower than its surface: nobody walks through a mound
    K.col(-hg.a - b * 0.4, hg.a + b * 0.4, -b * 0.4, b * 0.4, 0, r2(hoehe(hg, hg.a + b * 0.4, b * 0.4) * 0.8));
    const Vm = Math.max(0, V - raumHuegel(kern).V);
    liste(K, {
      1: [['Füllboden (Aushub aus dem eigenen Garten)', (V - Vm) * MASS.AUF, 'm³']],
      2: [
        ['Mutterboden, 15 cm obenauf', Vm * MASS.AUF, 'm³'],
        ...(art === 'stauden' ? [['Rindenmulch oder Häcksel, 5 cm', A, 'm²']] : []),
      ],
      3: [
        art === 'stauden'
          ? ['Stauden im 9-cm-Topf (6 bis 8 je m²)', A * 6, 'Stück']
          : art === 'wiese'
            ? ['Blumenwiesen-Saatgut für magere Böschung (3 g je m²)', A, 'm²']
            : ['Rasensaat (Kräuter- oder Gebrauchsrasen, 25 g je m²)', A, 'm²'],
        ['Findlinge für den Fuß, 30 bis 50 cm', tS, 't'],
      ],
    });
    B.top = o.h;
    B.info = { gel: { art: 'wall', V: r2(V), A: r1(A), Vm: r2(Vm), lauf: hg.L, hg, kern, nS, steil: Math.round((Math.atan((1.5 * o.h) / hg.L) * 180) / Math.PI), bewuchs: art } };
    B.phasen = phasen(o, B.info.gel);
    return B;
  }
  // ---------------------------------------------------------------- boulders ----------------------------------------------------------------
  // o.form: 'gruppe' – three, five, seven of different size as the ice left them –, 'sitz' – flat ones round a middle –, 'kreis' – standing
  // stones in a ring, the tallest at the back
  function findlinge(K, o, B) {
    const hw = o.w / 2,
      hd = o.d / 2,
      form = o.form || 'gruppe',
      R = Math.min(hw, hd),
      L = []; // [x, y, rx, ry, rz, deep share]
    if (form === 'kreis') {
      const n = clamp(Math.round((2 * Math.PI * (R - 0.3)) / 1.15), 5, 11);
      for (let i = 0; i < n; i++) {
        const w = ((i + 0.5) / n) * 2 * Math.PI + 0.05 * (rnd(i, 190) - 0.5),
          hoch = o.h * (0.62 + 0.38 * (0.5 - 0.5 * Math.cos(w))) * (0.94 + 0.12 * rnd(i, 191)),
          b = 0.2 + 0.05 * rnd(i, 192);
        L.push([Math.sin(w) * (R - 0.3), Math.cos(w) * (R - 0.3), b, b * 0.72, hoch * 0.72, 0.28, -w]);
      }
    } else if (form === 'sitz') {
      const n = clamp(Math.round(R * 2.4), 3, 7);
      for (let i = 0; i < n; i++) {
        const w = ((i + 0.5) / n) * 2 * Math.PI,
          r = 0.27 + 0.07 * rnd(i, 193);
        L.push([Math.sin(w) * (R - 0.36), Math.cos(w) * (R - 0.36), r * 1.2, r, 0.27, 0.2, -w]);
      }
    } else {
      // the big one behind the middle, the others leaning towards it, smaller outwards
      const n = o.w * o.d > 7 ? 7 : o.w * o.d > 3 ? 5 : 3,
        g = Math.min(o.h, Math.min(o.w, o.d) * 0.62);
      L.push([-o.w * 0.08, -o.d * 0.08, g * 0.66, g * 0.55, g * 0.62, 0.2, 0.4]);
      for (let i = 1; i < n; i++) {
        const w = (i / (n - 1)) * 5.2 + 0.5,
          s = g * (0.62 - 0.34 * (i / n)) * (0.85 + 0.3 * rnd(i, 194)),
          e = (g * 0.62 + s * 0.52) * (1 + 0.12 * i / n);
        L.push([
          clamp(-o.w * 0.08 + Math.sin(w) * e * 1.05, -hw + s * 0.62, hw - s * 0.62),
          clamp(-o.d * 0.08 + Math.cos(w) * e, -hd + s * 0.55, hd - s * 0.55),
          s * 0.62,
          s * 0.5,
          s * 0.55,
          0.22,
          w,
        ]);
      }
    }
    K.phase(1);
    // a bed of gravel, seen between them
    const bett = form === 'gruppe' ? 0.92 : 0.98;
    K.pipe('gel_kies', 'z', [0, 0, 0.012], 0.024, R * bett, { cap: true, seg: 24, uvm: 1, wk: 'bett' });
    let t = 0,
      gr = 0;
    const kg = [];
    K.phase(2);
    L.forEach(([x, y, rx, ry, rz, tief, rot], i) => {
      const zc = rz * (1 - 2 * tief);
      findling(K, BRUCH[(i * 2 + (i > 2 ? 1 : 0)) % 3], [x, y, zc], [rx, ry, rz], 31 + i * 17 + form.length * 7, { wk: 'stein' + i, det: i ? 2 : 3, rot });
      const p = K.P[K.P.length - 1],
        M = Math.round(raumNetz(netz(p)) * 2600);
      kg.push(M);
      t += M / 1000;
      gr = Math.max(gr, M);
      const h = huelle(p);
      K.col(x - Math.min(rx, 0.8 * rx + 0.05), x + Math.min(rx, 0.8 * rx + 0.05), y - ry * 0.85, y + ry * 0.85, 0, r2(h[5] * 0.96));
      if (form === 'sitz') K.walk(x - rx * 0.6, x + rx * 0.6, y - ry * 0.6, y + ry * 0.6, r2(h[5]));
    });
    K.phase(3);
    // grasses and low perennials in the lee of the stones
    const nP = form === 'gruppe' ? 8 : 6;
    for (let i = 0; i < nP; i++) {
      const [x, y, rx, ry] = L[i % L.length],
        w = rnd(i, 196) * 6.28,
        e = 0.12 + 0.1 * rnd(i, 197),
        px = clamp(x + Math.sin(w) * (rx + e), -hw, hw),
        py = clamp(y + Math.cos(w) * (ry + e), -hd, hd);
      if (form !== 'gruppe' && Math.hypot(px, py) < R * 0.6) continue;
      K.pflanze(['blauschwingel', 'fetthenne', 'lampenputzergras', 'katzenminze'][i % 4], [px, py, 0.015], 0.6 + 0.25 * rnd(i, 198), 1500 + i * 7, { wk: 'pflanzen' });
    }
    liste(K, {
      1: [['Schotter 0/32 unter den Steinen (15 cm)', Math.PI * R * R * bett * bett * 0.15, 'm³'], ['Kies 8/16, 5 cm', Math.PI * R * R * bett * bett, 'm²']],
      2: [['Findlinge, Lieferung mit Kranwagen', t, 't']],
      3: [['Stauden im 9-cm-Topf (6 bis 8 je m²)', nP * 2, 'Stück']],
    });
    B.top = o.h;
    B.info = { gel: { art: 'findling', n: L.length, t: r2(t), gr, kg, form, R: r2(R * bett) } };
    B.phasen = phasen(o, B.info.gel);
    return B;
  }
  // ---------------------------------------------------------------- a stair in a bank ----------------------------------------------------------------
  // Up to a landing: before a door, a terrace, or on a mound. The garden is level in the model, so the stair brings its own bank along: earth beside it and
  // behind it, 1 : 1.5. stein: block steps of natural stone, each a hand under the next; holz: round timbers held by stakes, gravel behind them.
  const treppMass = o => {
    const st = stufenMass(o.h),
      a = o.material === 'holz' ? Math.max(0.36, st.a) : st.a,
      p = 0.95, // the landing
      f = o.seiten === 'frei' ? 0 : lauf15(o.h);
    return { n: st.n, s: st.s, a, p, f, tief: r2(st.n * a - a + p + (o.hinten === 'wand' ? 0 : f)), breit: b => r2(b + 2 * f) };
  };
  function hangtreppe(K, o, B) {
    const M = treppMass(o),
      holz = o.material === 'holz',
      h = o.h,
      hd = o.d / 2,
      hinten = o.hinten === 'wand' ? 0 : M.f,
      yv = hd, // the first riser
      yp = yv - (M.n - 1) * M.a, // the landing's front edge
      yb = -hd + hinten,
      xi = o.w / 2 - M.f,
      b = 2 * xi,
      seed = 61 + Math.round(o.w * 10) + Math.round(h * 100),
      hg = { art: 'hang', xi: xi - 0.04, yv, yp, yb, h, k: seed },
      { V, A } = raumHuegel(hg),
      // the earth under the stair itself
      Vt = b * h * (yp - yb + ((M.n - 1) * M.a) / 2) * 0.8;
    // ---- the bank, and the core under the steps ----
    K.phase(1);
    marke(K, 'grund1', () => K.box('kies', -xi, xi, yp - 0.05, yv + 0.05, -0.05, 0.004, 'x'));
    for (let j = 1; j <= M.n; j++) {
      // the core rises with the steps: earth below, a hand of ballast under each step
      const y1 = j === M.n ? yp - 0.02 : yv - j * M.a + (holz ? 0.08 : 0.02),
        z1 = j * M.s - (holz ? 0.12 : M.s) - 0.004;
      if (y1 - yb > 0.05 && z1 > (j - 1) * M.s * 0 + 0.02)
        marke(K, 'kern' + j, () => K.box('gel_erde', -xi + 0.02, xi - 0.02, yb + 0.01, y1, Math.max(0, z1 - M.s), z1, 'x'));
    }
    K.phase(2);
    for (let j = 1; j <= M.n; j++) {
      const z0 = j === 1 ? -0.05 : (j - 1) * M.s - 0.004,
        z1 = j * M.s,
        v = yv - (j - 1) * M.a,
        letzte = j === M.n,
        hint = letzte ? v - 0.34 : v - M.a - 0.05;
      if (holz) {
        // a round timber on edge of the tread, two stakes before it, gravel behind it
        const r = Math.min(0.08, M.s / 2 + 0.004),
          zc = z1 - r;
        marke(K, 'stufe' + j, () => {
          K.pipe('gel_palisade', 'x', [0, v - r, zc], b, r, { seg: 10, cap: true });
          if (zc - r > z0 + 0.02) K.pipe('gel_palisade', 'x', [0, v - r - 0.01, Math.max(z0 + 0.02, zc - 2 * r) + 0.0], b, r * 0.96, { seg: 8, cap: true });
          for (const s of [-1, 1]) K.pipe('gel_pflock', 'z', [s * (xi - 0.16), v + 0.026, (z1 - 0.03 - 0.05) / 2], z1 - 0.03 + 0.05, 0.028, { seg: 7, cap: true });
          if (!letzte) K.box('gel_kies', -xi + 0.01, xi - 0.01, v - M.a + 0.0, v - r, z1 - 0.09, z1 - 0.012, 'x');
        });
      } else {
        const T = b < 1.15 ? (j % 2 ? [0, 0.46, 1] : [0, 0.6, 1]) : j % 2 ? [0, 0.34, 0.68, 1] : [0, 0.28, 0.62, 1];
        for (let i = 0; i + 1 < T.length; i++) blockstein(K, -xi + b * T[i], -xi + b * T[i + 1], hint, v, z0, z1, seed + j * 11 + i, 'stufe' + j);
      }
      if (!letzte) K.walk(-xi, xi, v - M.a, v, r2(z1));
    }
    K.phase(3);
    // the landing
    const yq = holz ? yp - 0.12 : yp - 0.35;
    if (holz)
      marke(K, 'podest', () => {
        K.box('gel_kies', -xi + 0.01, xi - 0.01, yb + 0.01, yq + 0.02, h - 0.08, h - 0.012, 'x');
      });
    else {
      marke(K, 'podest', () => K.box('gel_kies', -xi + 0.01, xi - 0.01, yb + 0.01, yq, h - 0.09, h - 0.02, 'x'));
      for (const c of zellen(-xi + 0.01, xi - 0.01, yb + 0.02, yq - 0.005, 0.46, 0.4, seed + 40, 0.026, 0.7))
        K.stein(steinMat(c.k), { ax: 'z', P: c.P, a0: h - 0.045, a1: h - 0.002 - 0.004 * rnd(c.k, 122), r: 0.007, w: 0.002, k: c.k, zu: false, wk: 'podest' });
    }
    K.walk(-xi, xi, yb, yp, h);
    huegel(K, 'gel_rasen', hg, { wk: 'bank' });
    // up the banks too, in steps of 15 cm
    const nz = Math.max(1, Math.round(h / 0.15));
    for (let i = 0; i < nz; i++) {
      const z = (h * (i + 0.4)) / nz,
        l = lauf15(h) * (1 - (i + 0.75) / nz) + 0.06,
        yz = yv - ((yv - yp) * z) / h - 0.2;
      for (const s of [-1, 1]) K.walk(s < 0 ? -xi - l : xi - 0.03, s < 0 ? -xi + 0.03 : xi + l, yb - (hinten ? l * 0.7 : 0), yz, r2(z));
      if (hinten) K.walk(-xi, xi, yb - l, yb + 0.02, r2(z));
    }
    K.col(-xi, xi, yb, yp - 0.1, 0, r2(h - 0.2 > 0.05 ? h - 0.2 : 0.05));
    let nP = 0;
    for (let i = 0; i < 40 && nP < Math.round(6 + A * 0.7); i++) {
      const s = i % 2 ? 1 : -1,
        y = yb + rnd(i, 200) * (yv - yb) * 0.9,
        l = lauf15(steigung(hg, y)),
        x = s * (xi + 0.14 + rnd(i, 201) * Math.max(0, l - 0.3)),
        z = hoehe(hg, x, y);
      if (z < 0.05) continue;
      K.pflanze(PFL[Math.floor(rnd(i, 202) * 4)], [x, y, z - 0.015], 0.6 + 0.2 * rnd(i, 203), 1700 + i * 5, { wk: 'pflanzen' });
      nP++;
    }
    const lfm = b * M.n;
    if (holz) {
      K.phase(2);
      K.holz('Garten', 'Stufenhölzer, Rundholz Ø 15 cm', [15, 15], r2(b), M.n);
      K.holz('Garten', 'Pfähle vor den Stufen, Ø 6 cm', [6, 6], 0.6, M.n * 2);
    }
    liste(K, {
      1: [
        ['Füllboden (Aushub aus dem eigenen Garten)', (V + Vt) * MASS.AUF, 'm³'],
        ['Schotter 0/32 unter den Stufen (15 cm)', b * ((M.n - 1) * M.a + 0.3) * 0.15, 'm³'],
      ],
      2: holz ? [['Kies 8/16, 5 cm', b * M.a * (M.n - 1), 'm²']] : [['Blockstufen Naturstein, bruchrau', lfm, 'm']],
      3: [
        holz ? ['Kies 8/16 für das Podest, 5 cm', b * (yp - yb), 'm²'] : ['Natursteinplatten 3–4 cm (Sandstein, Muschelkalk)', b * (yq - yb), 'm²'],
        ['Mutterboden, 15 cm obenauf', A * MASS.MUTTER * MASS.AUF, 'm³'],
        ['Rasensaat (Kräuter- oder Gebrauchsrasen, 25 g je m²)', A, 'm²'],
        ['Stauden im 9-cm-Topf (6 bis 8 je m²)', nP, 'Stück'],
      ],
    });
    B.top = h;
    B.info = { gel: { art: 'treppe', n: M.n, stufen: M.n, s: M.s, a: M.a, p: M.p, b: r2(b), V: r2(V + Vt), Vb: r2(V), A: r1(A), hg, xi, yv, yp, yb, holz, yq, wand: o.hinten === 'wand' } };
    B.phasen = phasen(o, B.info.gel);
    return B;
  }
  // ---------------------------------------------------------------- a sunken seat ----------------------------------------------------------------
  // A round place below the garden round it: a dry wall in a circle, earth banked up behind it, a gap to walk in, a bench along the wall, a fire in the
  // middle – out of the wind, warmed by the stones. (In the model the garden's ground stays level: the floor lies at its height, the soil taken out for
  // floor and foundations makes the bank.) Local polar frame: w = 0 at the front (+y), growing towards +x.
  const senkMass = o => {
    const h = o.h,
      L = 2 * h,
      Ra = o.w / 2,
      Ri = r2(Ra - L - 0.56 - 0.1 * h),
      tor = 0.62 / Ri;
    return { h, L, Ra, Ri, tor };
  };
  const pol = (r, w) => [Math.sin(w) * r, Math.cos(w) * r];
  // a piece of a ring, lying: between two radii and two angles
  function sektor(K, m, r0, r1, w0, w1, z0, z1, x = {}) {
    const n = Math.max(1, Math.ceil(((w1 - w0) * r1) / 0.42)),
      P = [];
    for (let i = 0; i <= n; i++) P.push(pol(r0, w0 + ((w1 - w0) * i) / n));
    for (let i = n; i >= 0; i--) P.push(pol(r1, w0 + ((w1 - w0) * i) / n));
    // (counter-clockwise from above: with growing w one goes clockwise)
    K.stein(m, Object.assign({ ax: 'z', P, a0: z0, a1: z1, r: 0.006, w: 0.001, k: Math.round(w0 * 100), zu: false }, x));
  }
  function senkgarten(K, o, B) {
    const M = senkMass(o),
      { h, L, Ra, Ri, tor } = M,
      an = 0.12,
      seed = 83 + Math.round(o.w * 10) + Math.round(h * 100),
      H = h - MASS.DECK,
      Z = lager(H + MASS.EIN, seed).map(z => z - MASS.EIN),
      n = Z.length - 1,
      U = 2 * (Math.PI - tor) * Ri,
      // its two ends step down towards the gap as the bank does
      ab = i => clamp(i, 0, n) * 0.23,
      von = i => ab(i),
      bis = i => U - ab(i),
      wAt = u => tor + u / Ri,
      grob = clamp(U / 13, 1, 1.35);
    K.phase(1);
    const nG = Math.max(6, Math.round(U / 1.3));
    for (let i = 0; i < nG; i++)
      sektor(K, 'kies', Ri - 0.12, Ri + 0.42, tor - 0.06 + ((2 * Math.PI - 2 * tor + 0.12) * i) / nG, tor - 0.06 + ((2 * Math.PI - 2 * tor + 0.12) * (i + 1)) / nG, -0.05, 0.012, { wk: 'grund2' });
    // ---- the wall: laid out along its foot, every stone turned to the middle ----
    K.phase(2);
    const Q = lagen(Z, von, bis, seed, { grob });
    let nSt = 0;
    for (const l of Q) {
      for (const q of l.steine) {
        const uc = (q.u0 + q.u1) / 2,
          f = (Ri + an * Math.max(0, (l.z0 + l.z1) / 2)) / Ri,
          t = MASS.TIEF * (0.86 + 0.28 * rnd(q.k, 10)) * (q.hoch > 1 ? 0.8 : 1);
        K.stein(steinMat(q.k), {
          ax: 'y',
          P: q.P.map(([u, v]) => [(u - uc) * f, v]),
          a0: Ri + t,
          a1: Ri - (rnd(q.k, 11) - 0.5) * 0.022,
          r: 0.013 + 0.012 * rnd(q.k, 12),
          w: 0.008 + 0.016 * rnd(q.k, 13),
          an,
          k: q.k,
          zu: true,
          dreh: wAt(uc),
          wk: 'lage' + l.i,
        });
        nSt++;
      }
      // small stones and gravel behind the course
      const w0 = wAt(von(l.i)) + 0.05,
        w1 = wAt(bis(l.i)) - 0.05,
        nF = Math.max(4, Math.round(((w1 - w0) * Ri) / 1.6));
      for (let i = 0; i < nF; i++)
        sektor(K, 'gel_fuge', Ri + 0.15 + an * Math.max(0, l.z0), Ri + 0.4, w0 + ((w1 - w0) * i) / nF, w0 + ((w1 - w0) * (i + 1)) / nF, Math.max(0, l.z0), l.z1 - 0.008, { wk: 'fuell' + l.i });
    }
    // ---- coping stones, the bank ----
    K.phase(3);
    const rd = Ri + an * H,
      d0 = wAt(von(n - 1)) - 0.02,
      d1 = wAt(bis(n - 1)) + 0.02,
      nD = Math.max(6, Math.round(((d1 - d0) * rd) / 0.52)),
      F = [];
    for (let i = 0; i < nD; i++) F.push(0.8 + 0.4 * rnd(seed + i, 71));
    const S = F.reduce((a, b) => a + b, 0);
    let w = d0;
    for (let i = 0; i < nD; i++) {
      const e = w + ((d1 - d0) * F[i]) / S,
        k = seed + 300 + i * 3.7,
        g = 0.006 / rd,
        j = q => 0.02 * rnd(k, 84 + q),
        mw = (w + e) / 2;
      K.stein(steinMat(k), {
        ax: 'z',
        P: [pol(rd - 0.035 + j(0), w + g), pol(rd - 0.05 + j(1), mw), pol(rd - 0.035 + j(2), e - g), pol(rd + 0.33 - j(3), e - g), pol(rd + 0.35 - j(4), mw), pol(rd + 0.33 - j(5), w + g)],
        a0: H,
        a1: h - 0.006 * rnd(k, 93),
        r: 0.012,
        w: 0.004,
        k,
        zu: true,
        wk: 'deck',
      });
      w = e;
    }
    const hg = { art: 'ring', ri: Ri + 0.3, ro: Ra - 0.04, L, tor: tor + 0.02, quer: 2 * h, h: h - 0.03, k: seed },
      { V, A } = raumHuegel(hg),
      stauden = o.bewuchs !== 'rasen';
    huegel(K, stauden ? 'gel_mulch' : 'gel_rasen', hg, { wk: 'bank' });
    // ---- the floor and the way in ----
    const Ai = Math.PI * Ri * Ri;
    K.pipe('gel_kies', 'z', [0, 0, 0.012], 0.024, Ri - 0.02, { cap: true, seg: 40, uvm: 1, wk: 'boden' });
    marke(K, 'boden', () => K.box('gel_kies', -0.56, 0.56, Ri - 0.25, Ra - 0.05, 0, 0.018, 'x'));
    for (let i = 0; i < 3; i++) {
      const y = Ri + 0.1 + ((Ra - Ri - 0.45) * i) / 2,
        k = seed + 500 + i,
        x = (rnd(k, 210) - 0.5) * 0.14;
      blockstein(K, x - 0.36, x + 0.36, y - 0.2, y + 0.22, -0.02, 0.034, k, 'boden');
    }
    // ---- the bench ----
    const sitz = o.sitz || 'holz',
      zs = 0.45,
      bank = sitz !== 'ohne' && h > zs + 0.08;
    let nB = 0,
      lfm = 0;
    if (bank) {
      const b0 = wAt(ab(n) + 0.12),
        b1 = 2 * Math.PI - b0,
        nS = Math.max(5, Math.round(((b1 - b0) * (Ri - 0.2)) / 0.92)),
        ri = Ri - 0.4;
      for (let i = 0; i <= nS; i++) {
        const m = b0 + ((b1 - b0) * i) / nS,
          k = seed + 600 + i,
          e = 0.11 / Ri;
        K.stein(steinMat(k), {
          ax: 'z',
          P: [pol(ri + 0.06, m - e * 1.1), pol(ri + 0.05, m), pol(ri + 0.06, m + e * 1.1), pol(Ri - 0.02, m + e), pol(Ri - 0.01, m), pol(Ri - 0.02, m - e)],
          a0: -0.04,
          a1: zs - (sitz === 'holz' ? 0.045 : 0.07),
          r: 0.014,
          w: 0.004,
          k,
          zu: false,
          wk: 'sitzfuss',
        });
      }
      for (let i = 0; i < nS; i++) {
        const m0 = b0 + ((b1 - b0) * i) / nS + 0.004,
          m1 = b0 + ((b1 - b0) * (i + 1)) / nS - 0.004;
        if (sitz === 'holz')
          for (let q = 0; q < 4; q++) {
            const r = ri + 0.045 + q * 0.103,
              a = pol(r, m0),
              c = pol(r, m1);
            K.stab('boden', [a[0], a[1], zs - 0.0225], [c[0], c[1], zs - 0.0225], [0.09, 0.045], { wk: 'sitz' });
            lfm += Math.hypot(a[0] - c[0], a[1] - c[1]);
            nB++;
          }
        else {
          const mw = (m0 + m1) / 2;
          K.stein(steinMat(seed + 700 + i), { ax: 'z', P: [pol(ri, m0), pol(ri - 0.01, mw), pol(ri, m1), pol(Ri + 0.02, m1), pol(Ri + 0.02, mw), pol(Ri + 0.02, m0)], a0: zs - 0.07, a1: zs, r: 0.013, w: 0.003, k: seed + 700 + i, zu: true, wk: 'sitz' });
          nB++;
        }
        const c = pol(Ri - 0.2, (m0 + m1) / 2);
        K.walk(c[0] - 0.24, c[0] + 0.24, c[1] - 0.24, c[1] + 0.24, zs);
      }
      if (sitz === 'holz') K.holz('Garten', 'Sitzlatten 9 × 4,5 cm', [9, 4.5], r2(lfm / nB), nB);
    }
    // ---- the fire ----
    let tF = 0;
    if (o.mitte !== 'frei') {
      marke(K, 'feuer', () => {
        K.pipe('asche', 'z', [0, 0, 0.03], 0.03, 0.42, { cap: true, seg: 18 });
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * 2 * Math.PI;
          findling(K, BRUCH[i % 3], [Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.085], [0.15, 0.115, 0.12], 40 + i * 5, { det: 1, rot: a + Math.PI / 2 });
          tF += raumNetz(netz(K.P[K.P.length - 1])) * 2.6;
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 2 * Math.PI + 0.3;
          K.stab('scheit', [Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.05], [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.42], [0.07, 0.075]);
        }
      });
      K.col(-0.6, 0.6, -0.6, 0.6, 0, 0.24);
    }
    // ---- what grows on the bank ----
    let nP = 0;
    const ziel = Math.round(clamp(A * (stauden ? 2.4 : 0.6), 10, 60));
    for (let i = 0; i < ziel * 3 && nP < ziel; i++) {
      const wi = hg.tor + 0.1 + rnd(i, 211) * (2 * Math.PI - 2 * hg.tor - 0.2),
        r = Ri + 0.62 + rnd(i, 212) * (Ra - Ri - 0.8),
        [x, y] = pol(r, wi),
        z = hoehe(hg, x, y);
      if (z < 0.06) continue;
      K.pflanze(
        (stauden ? ['lavendel', 'katzenminze', 'fetthenne', 'frauenmantel', 'lampenputzergras', 'sonnenhut_gelb', 'aster'] : ['blauschwingel', 'frauenmantel'])[
          Math.floor(rnd(Math.floor(wi * 4), 213) * (stauden ? 7 : 2))
        ],
        [x, y, z - 0.015],
        0.65 + 0.25 * rnd(i, 214),
        1900 + i * 3,
        { wk: 'pflanzen' }
      );
      nP++;
    }
    // ---- the wall stops the walker, and so does the planted bank ----
    const nC = Math.round(U / 0.42);
    for (let i = 0; i < nC; i++) {
      const [x, y] = pol(Ri + 0.2, tor + ((2 * Math.PI - 2 * tor) * (i + 0.5)) / nC);
      K.col(r2(x - 0.2), r2(x + 0.2), r2(y - 0.2), r2(y + 0.2), 0, h);
    }
    const rb = Ra - L * 0.42,
      nR = Math.round((2 * (Math.PI - tor) * rb) / 0.8);
    for (let i = 1; i + 1 < nR; i++) {
      const [x, y] = pol(rb, tor + ((2 * Math.PI - 2 * tor) * (i + 0.5)) / nR);
      K.col(r2(x - 0.34), r2(x + 0.34), r2(y - 0.34), r2(y + 0.34), 0, r2(h * 0.7));
    }
    const Vw = U * 0.36 * H,
      t = Vw * MASS.HOHL * MASS.DICHTE,
      aus = r2(Ai * 0.25 + U * 0.5 * 0.1 + (Ra - Ri) * 1.2 * 0.2);
    liste(K, {
      1: [['Schotter 0/32 für Fundament und Boden', U * 0.54 * MASS.FUND + Ai * 0.18, 'm³']],
      2: [
        ['Mauersteine Naturstein, bruchrau, 10 bis 40 cm', t, 't'],
        ['Hintermauerung und Zwicker (kleine Steine, Bruch)', U * 0.2 * H * 1.6, 't'],
        ['Füllboden (Aushub aus dem eigenen Garten)', Math.max(0, V - aus) * MASS.AUF, 'm³'],
      ],
      3: [
        ['Decksteine Naturstein, 7 cm stark', (d1 - d0) * rd, 'm'],
        ['Kies 8/16, 5 cm', Ai + (Ra - Ri) * 1.2, 'm²'],
        ...(bank && sitz === 'stein' ? [['Blockstufen Naturstein als Sitzplatten', (nB * (Ri - 0.2) * (2 * Math.PI - 2 * tor)) / nB, 'm']] : []),
        ...(tF ? [['Findlinge für die Feuerstelle', tF, 't']] : []),
        ['Mutterboden, 15 cm obenauf', A * MASS.MUTTER * MASS.AUF, 'm³'],
        stauden ? ['Stauden im 9-cm-Topf (6 bis 8 je m²)', A * 5, 'Stück'] : ['Rasensaat (Kräuter- oder Gebrauchsrasen, 25 g je m²)', A, 'm²'],
      ],
    });
    B.top = h;
    B.info = { gel: { art: 'senk', Ra, Ri, tor, L, H, Z, n, t: r1(t), V: r2(V), A: r1(A), Ai: r1(Ai), aushub: aus, hg, bank, sitz, feuer: o.mitte !== 'frei', nSt, deckLang: r1((d1 - d0) * rd), U: r1(U) } };
    B.phasen = phasen(o, B.info.gel);
    return B;
  }
  // ---------------------------------------------------------------- the types ----------------------------------------------------------------
  // what a thing's size follows from (GBKAT.opts calls it after the choices are read): r is changed in place
  function passe(gel, r) {
    if (gel === 'trockenmauer') {
      // a free wall is as thick as its height asks; with a bed behind it as deep as wall, bed and bank need
      if (r.bauart === 'stuetz') r.d = clamp(r1(Math.max(r.d, 0.95 + MASS.BOESCH * r.h)), 0.4, 3);
      else r.d = mauerDick(r.h);
    } else if (gel === 'hangterrasse') {
      if (r.treppe !== 'ohne') r.w = Math.max(r.w, 2);
    } else if (gel === 'erdwall') {
      // nowhere steeper than 1 : 1.35
      r.d = r1(clamp(Math.max(r.d, 4.1 * r.h), 1.5, 5.5));
      r.w = Math.max(r.w, r.d);
    } else if (gel === 'natursteintreppe' || gel === 'holzstufen') {
      r.material = gel === 'holzstufen' ? 'holz' : 'stein';
      const M = treppMass(r);
      r.d = M.tief;
      r.w = r2(Math.max(r.w, M.breit(0.9)));
    } else if (gel === 'senkgarten') {
      r.w = r1(Math.max(r.w, 2 * (2 * r.h + 0.56 + 0.1 * r.h + 1.75)));
      r.d = r.w;
    } else if (gel === 'findlinge') {
      if (r.form === 'kreis' || r.form === 'sitz') r.d = r.w = Math.max(r.w, r.form === 'kreis' ? 2.6 : 2);
      if (r.form === 'sitz') r.h = Math.min(r.h, 0.5);
    }
  }
  // ---------------------------------------------------------------- words: phases, the adviser ----------------------------------------------------------------
  const de = (v, n = 1) => v.toFixed(n).replace('.', ','),
    cm = v => Math.round(v * 100) + ' cm',
    karren = V => Math.max(1, Math.ceil((V * MASS.AUF) / MASS.KARRE));
  const WAND = { stein: 'Naturstein', palisaden: 'Holzpalisaden', gabionen: 'Gabionen' };
  const BELAG_WORT = {
    rasen: 'Mutterboden auftragen und Rasen ansäen.',
    kies: 'Vlies und 5 cm Kies einbringen.',
    platten: 'Splitt abziehen und die Natursteinplatten einklopfen, mit 2 % Gefälle nach vorn.',
    dielen: 'Lagerhölzer auf ein Kiesbett legen und die Dielen mit 6 mm Fuge verschrauben.',
    beet: 'Mulchen und bepflanzen: polsterwüchsige Stauden an die Kante, höhere dahinter.',
  };
  // B.phasen: { n: [id, name, short name, text] } – „Aufbau zeigen“ (gbau/gb_aufbau.js)
  function phasen(o, g) {
    if (g.art === 'mauer')
      return {
        1: [
          'fundament',
          'Fundament',
          'Fundament',
          `Einen Graben ausheben, 32 cm tief und rundum 10 cm breiter als der Mauerfuß: ${de(g.aushub, 1)} m³, etwa ${karren(g.aushub)} Schubkarren. In zwei Lagen mit Schotter füllen und jede Lage stampfen.`,
        ],
        2: [
          'mauer',
          'Mauer aus Naturstein',
          'Mauer',
          `${g.n} Lagen setzen, die größten Steine unten: zuerst die Kopfsteine an beiden Enden, dann beide Seiten, dazwischen kleine Steine. Fugen versetzen, beide Seiten 10 cm je Meter nach innen lehnen, je Meter ein Binder tief in die Mauer.`,
        ],
        3: [
          'deck',
          'Decksteine',
          'Decksteine',
          'Große flache Steine quer über die Mauer legen, 3 cm Überstand an jeder Seite. Sie halten sie mit ihrem Gewicht zusammen und den Regen aus dem Kern.',
        ],
      };
    const tr = g.stufen > 1,
      st = g.art === 'stuetz';
    return {
      1: [
        'fundament',
        'Fundament',
        'Fundament',
        `Mutterboden 15 cm abtragen und zur Seite legen. Unter den Mauern${tr ? ' und der Treppe' : ''} einen Graben ausheben (${de(g.aushub, 1)} m³) und mit Schotter in zwei gestampften Lagen füllen.`,
      ],
      2: [
        'mauer',
        'Stützmauer, Auffüllung',
        'Mauer',
        (g.wand === 'palisaden'
          ? `${g.nP} Rundhölzer dicht an dicht stellen, ein Drittel im Boden, und mit Schotter feststampfen. `
          : g.wand === 'gabionen'
            ? `${g.nK} Drahtkörbe aufstellen, verbinden und mit frostfesten Steinen füllen. `
            : `${g.n} Lagen Naturstein setzen, 12 cm je Meter nach hinten geneigt. `) +
          `Dahinter Dränrohr und 20 cm Dränagekies, dann den Boden in Schichten von 25 cm auffüllen und stampfen.`,
      ],
      3: [
        'belag',
        st ? 'Decksteine und Beet' : tr ? 'Treppe und Belag' : 'Belag',
        st ? 'Beet' : 'Belag',
        (g.wand === 'stein' ? 'Decksteine auflegen. ' : '') +
          (tr ? `Die Treppe von unten nach oben setzen, ${g.stufen} Stufen zu ${de(g.s * 100, 0)} cm. ` : '') +
          BELAG_WORT[g.belag] +
          (g.bank ? ' Die Böschung mit Mutterboden abdecken und einsäen.' : ''),
      ],
    };
  }
  // what the adviser says (gbau/gb_regeln.js): [[level, key, text, reason] …]. it: the thing, items: all planned things, grenze: metres to
  // the boundary
  const ABSTURZ = 'Thüringer Bauordnung § 38 (Umwehrungen)';
  function rat(it, items, grenze) {
    const B = it.B,
      o = B.o,
      g = (B.extra && B.extra.gel) || null,
      out = [];
    if (!g) return out;
    if (g.art === 'mauer') {
      out.push([
        'tipp',
        'mauer',
        `Trockenmauer: am Fuß ${cm(g.T)} dick, ${g.n} Lagen, rund ${de(g.t)} t Stein.`,
        `Sie steht durch ihr Gewicht, ohne Mörtel: 30 cm gestampfter Schotter darunter, beide Seiten 10 cm je Meter nach innen geneigt, jede Fuge über einem Stein, je Meter ein langer Binder quer. Regen läuft einfach durch, und in den Fugen leben Eidechsen und Wildbienen. Höher als 1 m nur mit einem Statiker.`,
      ]);
    } else if (g.art === 'terrasse' || g.art === 'stuetz') {
      const V = (g.fuell + g.mutter) * MASS.AUF;
      out.push([
        'tipp',
        'auffuellung',
        g.art === 'stuetz'
          ? `Mauer mit Beet: rund ${de(V)} m³ Boden dahinter, ${Math.ceil(V / MASS.KARRE)} Schubkarren.`
          : `Hangterrasse: ${de(g.nutz, 0)} m² Fläche, dafür rund ${de(V)} m³ Boden, ${Math.ceil(V / MASS.KARRE)} Schubkarren.`,
        'In Schichten von höchstens 25 cm einbauen und jede stampfen, sonst sackt die Fläche. Den Mutterboden vorher abtragen: Er kommt obenauf. Als Stütze ist die Mauer für einen Garten gerechnet, nicht für Auto oder Haus darüber – und höher als 1 m nur mit einem Statiker.',
      ]);
      out.push([
        'tipp',
        'draenage',
        'Hinter die Stützmauer gehören Dränagekies, Vlies und ein Dränrohr mit freiem Auslass.',
        'Nicht die Erde drückt Mauern um, sondern Wasser, das dahinter steht und friert. Das Rohr endet dort, wo das Wasser versickern kann, nicht auf dem Weg oder beim Nachbarn. Der Belag fällt mit 2 % nach vorn.',
      ]);
      if (g.art === 'terrasse' && o.h >= 0.5 && o.rand !== 'gelaender')
        out.push([
          'hint',
          'absturz',
          `Die Kante liegt ${cm(o.h)} über dem Garten – ein Geländer oder ein Pflanzstreifen davor hilft Kindern und im Dunkeln.`,
          `Pflicht ist eine Umwehrung bei mehr als 1 m Höhe (${ABSTURZ}), dann mindestens 90 cm hoch; ab einem halben Meter ist sie ratsam. In den Eigenschaften unter „Kante“ einschalten.`,
        ]);
      if (g.stufen > 1)
        out.push([
          'gut',
          'stufen',
          `Treppe: ${g.stufen} gleiche Stufen zu ${de(g.s * 100)} cm mit ${cm(g.a)} Auftritt – bequem zu gehen.`,
          'Zweimal die Steigung und einmal der Auftritt ergeben eine Schrittlänge, 60 bis 65 cm. Wichtig ist, dass alle Stufen gleich hoch sind.',
        ]);
      // soil from a planned pond
      const T = (items || []).filter(q => q !== it && q.B && q.B.extra && q.B.extra.teich),
        Vt = T.reduce((s, q) => s + (q.B.extra.teich / 1000) * 1.2 * MASS.AUF, 0);
      if (Vt > 0)
        out.push([
          'gut',
          'aushub-passt',
          `Der Aushub vom Teich, etwa ${de(Vt)} m³ lose, ${Vt >= V ? 'reicht für die ganze Auffüllung' : 'deckt ' + Math.round((Vt / V) * 100) + ' % der Auffüllung'}.`,
          'Zuerst den Teich graben und den Boden gleich hierher fahren: Das spart Abfuhr und gekauften Füllboden. Den Mutterboden getrennt lagern.',
        ]);
    }
    if (grenze != null && grenze < Math.max(0.5, o.h) && g.art !== 'findling')
      out.push([
        'hint',
        'mauer-grenze',
        `Nur ${de(Math.max(0, grenze))} m bis zur Grenze: vorher mit dem Nachbarn sprechen.`,
        'Fundament und Dränrohr bleiben auf dem eigenen Grund, und Wasser darf nicht hinüberlaufen. Ob eine Mauer oder Aufschüttung direkt an der Grenze erlaubt ist, sagt das Bauamt.',
      ]);
    return out;
  }
  // may these two stand on each other's place? walls meet at a corner, steps lead up to a terrace, boulders lie anywhere
  const vertraegt = (a, b) => !!(a.B.facts.gel && b.B.facts.gel);
  const PFL = ['katzenminze', 'lavendel', 'frauenmantel', 'fetthenne', 'sonnenhut_gelb', 'aster'];
  function baue(K, T0, o, B) {
    if (T0.gel === 'trockenmauer') {
      if (o.bauart !== 'stuetz') return mauerFrei(K, o, B);
      return stuetzmauer(K, o, B);
    }
    if (T0.gel === 'hangterrasse') return hangterrasse(K, o, B);
    if (T0.gel === 'erdwall') return erdwall(K, o, B);
    if (T0.gel === 'findlinge') return findlinge(K, o, B);
    if (T0.gel === 'natursteintreppe' || T0.gel === 'holzstufen') return hangtreppe(K, o, B);
    if (T0.gel === 'senkgarten') return senkgarten(K, o, B);
    return B;
  }
  // the rows of the retaining walls, the fill and the drainage
  function wandListe(K, o, Q, art) {
    const h = o.h,
      W = Q.W,
      F = Q.lauf * h; // the walls' face, m²
    const L = { 1: [], 2: [], 3: [] };
    if (art === 'palisaden') {
      L[1].push([
        'Schotter 0/32 für das Fundament (30 cm)',
        Q.lauf * 0.28 * (W.ein + 0.1) - W.nP * 0.0113 * W.ein,
        'm³',
      ]);
      K.phase(2);
      K.holz('Garten', 'Palisaden, Rundholz Ø 12 cm', [12, 12], r2(W.lfm / W.nP), W.nP);
      L[2].push(['Noppenbahn hinter dem Holz', F, 'm²']);
    } else {
      L[1].push(['Schotter 0/32 für das Fundament (30 cm)', Q.lauf * (Q.tW + 0.2) * MASS.FUND, 'm³']);
      if (art === 'gabionen') {
        L[2].push(
          ['Gabionenkörbe verzinkt, Maschen 10 × 10 cm', W.nK, 'Stück'],
          ['Gabionensteine 60/120, frostfest', Q.lauf * W.tief * h * 1.6, 't']
        );
      } else {
        const V = Q.lauf * (Q.tW - 0.06) * (h - MASS.DECK),
          t = V * MASS.HOHL * MASS.DICHTE;
        L[2].push(
          ['Mauersteine Naturstein, bruchrau, 10 bis 40 cm', t, 't'],
          ['Hintermauerung und Zwicker (kleine Steine, Bruch)', V * 0.25, 't']
        );
        L[3].push(['Decksteine Naturstein, 7 cm stark', W.deckLang, 'm']);
        Q.t = r1(t + V * 0.25);
      }
    }
    L[2].push(
      ['Dränagekies 16/32 hinter der Mauer (20 cm)', Q.lauf * MASS.DRAEN * h, 'm³'],
      ['Filtervlies hinter der Mauer', F * 1.2, 'm²'],
      ['Dränrohr DN 100 mit Auslass', o.w + 2, 'm'],
      // (under the fill the topsoil is taken off, 15 cm – it comes back on top; the loose fill is rammed to four fifths)
      ['Füllboden (Aushub aus dem eigenen Garten)', (Q.Vf + Q.Vm) * MASS.AUF, 'm³']
    );
    liste(K, L);
  }
  function hangterrasse(K, o, B) {
    const zB = BELAG[o.belag] || 0.06,
      seed = 40 + Math.round(o.w * 10);
    let rows = null;
    const Q = terrasse(K, o, B, {
      belagDick: zB,
      treppe: o.treppe,
      belag: R => (rows = belag(K, o.belag, R, o.h, seed)),
    });
    const h = o.h,
      an = Q.an,
      xo = Q.hw - an * h - 0.1,
      yo = Q.hd - an * h - 0.1;
    // tufts of perennials that hang over the coping's inner edge
    if (o.belag === 'rasen' || o.belag === 'kies')
      for (let i = 0; i < Math.min(9, Math.round(o.w * 1.3)); i++) {
        const x = -Q.hw + 0.55 + rnd(i, 160) * (o.w - 1.1);
        if (Q.ST && Math.abs(x - Q.xT) < Q.bT / 2 + 0.25) continue;
        K.pflanze(PFL[Math.floor(rnd(i, 161) * 4)], [x, Q.belag[3] - 0.12, h - 0.02], 0.7, 900 + i * 3, {
          wk: 'pflanzen',
        });
      }
    if (o.rand === 'gelaender') {
      K.phase(3);
      const yb = Q.TM.bank ? Q.yb + 0.1 : -yo,
        P = [];
      let G1 = { nP: 0, len: 0 },
        G2 = G1;
      marke(K, 'gelaender', () => {
        if (Q.ST) {
          G1 = gelaender(
            K,
            [
              [-xo, yb],
              [-xo, yo],
              [Q.xT - Q.bT / 2 - 0.06, yo],
            ],
            h
          );
          G2 = gelaender(
            K,
            [
              [Q.xT + Q.bT / 2 + 0.06, yo],
              [xo, yo],
              [xo, yb],
            ],
            h
          );
        } else
          G1 = gelaender(
            K,
            [
              [-xo, yb],
              [-xo, yo],
              [xo, yo],
              [xo, yb],
            ],
            h
          );
        if (!Q.TM.bank)
          G2 = {
            nP: G2.nP,
            len:
              G2.len +
              gelaender(
                K,
                [
                  [-xo, yb],
                  [xo, yb],
                ],
                h
              ).len,
          };
      });
      const len = G1.len + G2.len;
      K.holz('Garten', 'Geländerpfosten', [7, 7], 0.9, G1.nP + G2.nP);
      K.holz('Garten', 'Handlauf', [9, 4], r2(len), 1);
      K.holz('Garten', 'Knieleisten', [9, 2.2], r2(len), 2);
      K.fl('Garten', 'Pfostenträger zum Aufdübeln', G1.nP + G2.nP, 'Stück');
      B.top = h + 0.9;
    }
    wandListe(K, o, Q, o.stuetz);
    const L = { 3: rows };
    if (Q.ST) L[3] = [...rows, ['Blockstufen Naturstein, je Stufe 3 Steine', (Q.ST.n - 1) * 3, 'Stück']];
    if (Q.TM.bank) L[3].push(['Rasensaat für die Böschung', o.w * Q.TM.lauf * 1.2, 'm²']);
    liste(K, L);
    if (!B.top) B.top = h;
    const nutz = [Q.belag[1] - Q.belag[0], Q.belag[3] - Q.belag[2]];
    B.info = {
      gel: {
        art: 'terrasse',
        wand: o.stuetz,
        belag: o.belag,
        nutz: r1(
          (Q.belag[1] - Q.belag[0] + (o.stuetz === 'stein' ? 0.7 : 0)) * (nutz[1] + (o.stuetz === 'stein' ? 0.35 : 0))
        ),
        bank: Q.TM.bank,
        lauf: r2(Q.lauf),
        fuell: r2(Q.Vf),
        mutter: r2(Q.Vm),
        nL: Q.nL,
        stufen: Q.ST ? Q.ST.n : 0,
        s: Q.ST ? r2(Q.ST.s) : 0,
        a: Q.ST ? Q.ST.a : 0,
        xT: Q.xT,
        bT: Q.bT,
        yb: Q.yb,
        n: Q.W.n,
        Z: Q.W.Z,
        t: Q.t || 0,
        tW: Q.tW,
        nP: Q.W.nP || 0,
        nK: Q.W.nK || 0,
        ein: Q.W.ein || 0,
        aushub: r2(
          Q.lauf * (Q.tW + 0.2) * (MASS.FUND + 0.02) + (Q.ST ? 1.3 * ((Q.ST.n - 1) * Q.ST.a + 0.1) * MASS.FUND : 0)
        ),
      },
    };
    B.phasen = phasen(o, B.info.gel);
    return B;
  }
  // a wall with a bed behind it: one face of stone, drained, backfilled, planted on top; behind the bed the bank runs down to the garden
  function stuetzmauer(K, o, B) {
    const zB = BELAG.beet;
    let rows = null;
    const Q = terrasse(K, Object.assign({}, o, { stuetz: 'stein', hinten: 'bank', bauart: 'stuetz' }), B, {
      belagDick: zB,
      treppe: 'ohne',
      belag: R => {
        rows = belag(K, 'beet', R, o.h, 7);
        // cushions near the edge, taller ones behind
        const nx = Math.max(2, Math.round((R[1] - R[0]) / 0.36)),
          ny = Math.max(1, Math.round((R[3] - R[2]) / 0.36));
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            const k = i * 31 + j * 17 + 5;
            K.pflanze(
              PFL[Math.floor(rnd(Math.floor(i / 2) * 7 + j * 5, 162) * PFL.length)],
              [
                R[0] + ((i + 0.5) * (R[1] - R[0])) / nx + (rnd(k, 163) - 0.5) * 0.12,
                R[2] + ((j + 0.5) * (R[3] - R[2])) / ny + (rnd(k, 164) - 0.5) * 0.1,
                o.h - 0.015,
              ],
              j === ny - 1 ? 0.75 : 1,
              k * 3 + 1,
              { wk: 'pflanzen' }
            );
          }
      },
    });
    wandListe(K, o, Q, 'stein');
    liste(K, { 3: [...rows, ['Rasensaat für die Böschung', o.w * Q.TM.lauf * 1.2, 'm²']] });
    B.top = o.h + 0.05;
    B.info = {
      gel: {
        art: 'stuetz',
        wand: 'stein',
        belag: 'beet',
        bank: true,
        lauf: r2(Q.lauf),
        fuell: r2(Q.Vf),
        mutter: r2(Q.Vm),
        nL: Q.nL,
        stufen: 0,
        yb: Q.yb,
        n: Q.W.n,
        Z: Q.W.Z,
        t: Q.t || 0,
        tW: Q.tW,
        aushub: r2(Q.lauf * (Q.tW + 0.2) * (MASS.FUND + 0.02)),
      },
    };
    B.phasen = phasen(o, B.info.gel);
    return B;
  }
  return {
    MASS,
    BELAG,
    WAND,
    passe,
    rat,
    vertraegt,
    baue,
    belag,
    gelaender,
    netz,
    huelle,
    rnd,
    lager,
    lagen,
    wand,
    platten,
    zellen,
    umriss,
    mauerDick,
    mauerFrei,
    terrasse,
    terrMass,
    stufenMass,
    treppe,
    blockstein,
    marke,
    liste,
    steinMat,
    flaeche,
    einziehen,
  };
})();
if (typeof window !== 'undefined') window.GBGEL = GBGEL;
