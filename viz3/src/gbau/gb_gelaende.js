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
      K.walk(x0, x1, j === m ? y - 0.16 : yv - a, yv, z1); // (a leaning wall's top stands back: no gap before the terrace's floor)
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
        // (its shoe is let into the coping stone a little: no gap over the uneven stone)
        K.box('holz', x - 0.035, x + 0.035, y - 0.035, y + 0.035, z - 0.012, z + 0.86, 'z');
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
  // ---------------------------------------------------------------- the types ----------------------------------------------------------------
  // what a thing's size follows from (GBKAT.opts calls it after the choices are read): r is changed in place
  function passe(gel, r) {
    if (gel === 'trockenmauer') {
      // a free wall is as thick as its height asks; with a bed behind it as deep as wall, bed and bank need
      if (r.bauart === 'stuetz') r.d = clamp(r1(Math.max(r.d, 0.95 + MASS.BOESCH * r.h)), 0.4, 3);
      else r.d = mauerDick(r.h);
    } else if (gel === 'hangterrasse') {
      if (r.treppe !== 'ohne') r.w = Math.max(r.w, 2);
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
