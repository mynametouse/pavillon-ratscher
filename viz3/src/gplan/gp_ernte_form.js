// ===================== natur-ernte 3: what one harvests, hangs up, cooks – real small models (GPEFORM, pure) =====================
// Falko, 23.12.2026: „Vom Beet auf den Teller“, „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht“. A truss of
// tomatoes, a bunch of thyme, a willow basket, a jar with its label, the pot on the tripod: triangles with a colour at every corner, no pictures, no page –
// gg/gg_ernte_bild.js puts them into one material the page has already. Tested in node: viz3/test/unit/natur_ernte_form.test.mjs.
//   GPEFORM.ding(name, { k, reif, trocken })  → { pos, nor, col, idx } in metres, three's frame (y up), standing on (or hanging from) its origin
//   GPEFORM.MASS[name]    { r: half its breadth, h: its height, g: grams, liegt } – how much room it takes
//   GPEFORM.setz(G, name, M, o)   the same, added to a net of many (M: a placing, see lage)
//   GPEFORM.packe(liste, form)    where each piece lies in a basket, a pot, on a plate: filled from below, nothing floats
// Sizes and colours as the kitchen knows them: an apple 7.5 cm, a carrot 17 cm, dried thyme grey-green.
export const GPEFORM = (() => {
  const { sin, cos, PI, min, max, sqrt, abs, hypot, pow, floor, round, atan2 } = Math,
    TAU = PI * 2,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = (a, b, v) => {
      const t = clamp((v - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    },
    mix = (a, b, t) => a + (b - a) * t;
  function zufall(k) {
    let a = (Math.imul((k | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ 0x5bd1e995) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const LIN = new Map();
  // '#rrggbb' → linear r, g, b
  function lin(hex) {
    let c = LIN.get(hex);
    if (!c) {
      const n = parseInt(hex.slice(1), 16);
      c = [16, 8, 0].map(s => {
        const v = ((n >> s) & 255) / 255;
        return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4);
      });
      LIN.set(hex, c);
    }
    return c;
  }
  const mf = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
    hell = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  // a soft noise on a ball or along a stem: a few waves of different length
  const rausch = (x, y, z, k) =>
    0.5 + 0.28 * sin(x * 5.1 + k) * cos(y * 4.3 - k * 1.7) + 0.22 * sin(z * 9.7 + x * 7.3 + k * 2.3);

  // ---------------- placings: a turn (3 × 3) and a shift ----------------
  const EIN = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  function mal(A, B) {
    const C = new Array(12);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) C[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c];
      C[9 + r] = A[r * 3] * B[9] + A[r * 3 + 1] * B[10] + A[r * 3 + 2] * B[11] + A[9 + r];
    }
    return C;
  }
  const an = (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z],
    gross = (x, y = x, z = x) => [x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0],
    um = {
      x: a => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0],
      y: a => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a), 0, 0, 0],
      z: a => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1, 0, 0, 0],
    },
    reihe = (...L) => L.reduce(mal, EIN);
  // o: { x, y, z, dreh (about y), kipp (about x), roll (about z), s }
  const lage = o =>
    reihe(
      an(o.x || 0, o.y || 0, o.z || 0),
      um.y(o.dreh || 0),
      um.x(o.kipp || 0),
      um.z(o.roll || 0),
      gross(o.s === undefined ? 1 : o.s)
    );
  const pkt = (M, p) => [
    M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[9],
    M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + M[10],
    M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + M[11],
  ];
  // a placing whose y axis runs along d (unit)
  function entlang(p, d) {
    const u = abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0],
      x = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]],
      l = hypot(...x) || 1,
      X = x.map(v => v / l),
      Z = [X[1] * d[2] - X[2] * d[1], X[2] * d[0] - X[0] * d[2], X[0] * d[1] - X[1] * d[0]];
    return [X[0], d[0], Z[0], X[1], d[1], Z[1], X[2], d[2], Z[2], p[0], p[1], p[2]];
  }

  // ---------------- a net: corners, colours, triangles; the light's normals from the faces of each piece ----------------
  const neu = () => ({ p: [], n: [], c: [], i: [] });
  // P: points of one smooth piece in its own frame, I: triangles, C: a colour per point
  function stueck(G, M, P, I, C) {
    const v0 = G.p.length / 3,
      Q = P.map(p => pkt(M, p)),
      N = P.map(() => [0, 0, 0]),
      det =
        M[0] * (M[4] * M[8] - M[5] * M[7]) - M[1] * (M[3] * M[8] - M[5] * M[6]) + M[2] * (M[3] * M[7] - M[4] * M[6]);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t],
        b = det < 0 ? I[t + 2] : I[t + 1],
        c = det < 0 ? I[t + 1] : I[t + 2],
        A = Q[a],
        B = Q[b],
        D = Q[c],
        ux = B[0] - A[0],
        uy = B[1] - A[1],
        uz = B[2] - A[2],
        wx = D[0] - A[0],
        wy = D[1] - A[1],
        wz = D[2] - A[2],
        nx = uy * wz - uz * wy,
        ny = uz * wx - ux * wz,
        nz = ux * wy - uy * wx;
      if (nx * nx + ny * ny + nz * nz < 1e-22) continue;
      for (const k of [a, b, c]) {
        N[k][0] += nx;
        N[k][1] += ny;
        N[k][2] += nz;
      }
      G.i.push(v0 + a, v0 + b, v0 + c);
    }
    Q.forEach((q, k) => {
      const l = hypot(...N[k]) || 1;
      G.p.push(q[0], q[1], q[2]);
      G.n.push(N[k][0] / l, N[k][1] / l || (l === 1 && !N[k][0] ? 1 : 0), N[k][2] / l);
      const c = C[k];
      G.c.push(c[0], c[1], c[2]);
    });
  }
  // a turned body: prof [[r, y] …] from below; farbe(t, a, r, y) → colour; o.wo(a, t) → factor of the radius, o.schief(t) → [x, z]
  function dreh(G, M, prof, seg, farbe, o = {}) {
    const P = [],
      C = [],
      I = [],
      n = prof.length;
    prof.forEach(([r, y], j) => {
      const t = j / (n - 1),
        s = o.schief ? o.schief(t) : [0, 0];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * TAU,
          f = o.wo ? o.wo(a, t) : 1,
          h = o.hoch ? o.hoch(a, t) : 0;
        P.push([cos(a) * r * f + s[0], y + h, sin(a) * r * f + s[1]]);
        C.push(farbe(t, a, r, y));
      }
      if (j)
        for (let i = 0; i < seg; i++) {
          const a = (j - 1) * seg + i,
            b = (j - 1) * seg + ((i + 1) % seg);
          I.push(a, a + seg, b, b, a + seg, b + seg);
        }
    });
    stueck(G, M, P, I, C);
  }
  // a ball (or an egg): n rings; the poles are single corners pulled together
  const kugelProf = (r, h, n, y0 = 0) =>
    Array.from({ length: n + 1 }, (_, j) => [r * sin((j / n) * PI), y0 + (h / 2) * (1 - cos((j / n) * PI))]);
  // a tube along points; r: number or r(t); farbe(t, a)
  function rohr(G, M, L, r, seg, farbe, o = {}) {
    const P = [],
      C = [],
      I = [],
      n = L.length;
    let X = null;
    for (let j = 0; j < n; j++) {
      const a = L[max(0, j - 1)],
        b = L[min(n - 1, j + 1)],
        d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = hypot(...d) || 1,
        D = d.map(v => v / l);
      if (!X) {
        const u = abs(D[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        X = [u[1] * D[2] - u[2] * D[1], u[2] * D[0] - u[0] * D[2], u[0] * D[1] - u[1] * D[0]];
      }
      // carried along the curve without turning about it
      const q = X[0] * D[0] + X[1] * D[1] + X[2] * D[2];
      X = X.map((v, i) => v - D[i] * q);
      const lx = hypot(...X) || 1;
      X = X.map(v => v / lx);
      const Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]],
        t = j / (n - 1),
        rr = typeof r === 'function' ? r(t) : r;
      for (let i = 0; i < seg; i++) {
        const g = (i / seg) * TAU,
          f = o.wo ? o.wo(g, t) : 1,
          c = cos(g) * rr * f,
          s = sin(g) * rr * f * (o.flach || 1);
        P.push([L[j][0] + X[0] * c + Y[0] * s, L[j][1] + X[1] * c + Y[1] * s, L[j][2] + X[2] * c + Y[2] * s]);
        C.push(farbe(t, g));
      }
      if (j)
        for (let i = 0; i < seg; i++) {
          const v = (j - 1) * seg + i,
            w = (j - 1) * seg + ((i + 1) % seg);
          I.push(v, w, v + seg, w, w + seg, v + seg);
        }
    }
    // closed ends
    if (o.zu !== false)
      for (const [j, s] of [
        [0, 1],
        [n - 1, -1],
      ]) {
        const m = P.length;
        P.push(L[j].slice());
        C.push(o.ende ? o.ende(j ? 1 : 0) : farbe(j ? 1 : 0, 0));
        for (let i = 0; i < seg; i++) {
          const a = j * seg + i,
            b = j * seg + ((i + 1) % seg);
          if (s > 0) I.push(m, b, a);
          else I.push(m, a, b);
        }
      }
    stueck(G, M, P, I, C);
  }
  // a curve through a few points, m pieces between two of them
  function kurve(L, m = 4) {
    const o = [];
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[max(0, i - 1)],
        b = L[i],
        c = L[i + 1],
        d = L[min(L.length - 1, i + 2)];
      for (let j = 0; j < m; j++) {
        const t = j / m,
          t2 = t * t,
          t3 = t2 * t;
        o.push(
          [0, 1, 2].map(
            k =>
              0.5 *
              (2 * b[k] +
                (c[k] - a[k]) * t +
                (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 +
                (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)
          )
        );
      }
    }
    o.push(L[L.length - 1].slice());
    return o;
  }
  // a leaf from the origin along +y, its face to +z, bending back; both sides (its own triangles each)
  // o: { l, b, n (along), m (across, even), prof(t), bogen, rinne (its edges stand up), welle: [amplitude, waves], farbe(t, s) , quer: colour factor of the back }
  function blatt(G, M, o) {
    const n = o.n || 4,
      m = o.m || 2,
      P = [],
      C = [],
      I = [],
      prof = o.prof || (t => pow(sin(PI * pow(clamp(t, 0.02, 0.985), 0.8)), 0.8));
    let y = 0,
      z = 0;
    const st = o.l / n;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        b = (o.b / 2) * prof(t),
        e = (o.bogen || 0) * pow(t, 1.25);
      for (let i = 0; i <= m; i++) {
        const s = (i / m) * 2 - 1,
          w = o.welle
            ? o.welle[0] *
              sin(t * o.welle[1] * TAU + s * 2.1 + (o.k || 0)) *
              pow(abs(s), 1.4) *
              sin(PI * min(1, t * 1.15))
            : 0,
          r = (o.rinne || 0) * b * s * s;
        P.push([s * b * (1 - 0.18 * abs(o.rinne || 0) * s * s), y + sin(e) * (r + w), z + cos(e) * (r + w)]);
        C.push(o.farbe(t, s));
      }
      y += cos(e) * st;
      z -= sin(e) * st;
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const a = j * (m + 1) + i,
          b = a + 1,
          c = a + m + 1,
          d = c + 1;
        I.push(a, b, c, b, d, c);
      }
    stueck(G, M, P, I, C);
    const q = o.quer ?? 0.8,
      J = [];
    for (let t = 0; t < I.length; t += 3) J.push(I[t], I[t + 2], I[t + 1]);
    stueck(G, M, P, J, o.quer === null ? C : C.map(c => hell(c, q)));
  }
  const fertig = G => ({
    pos: new Float32Array(G.p),
    nor: new Float32Array(G.n),
    col: new Float32Array(G.c),
    idx: G.p.length / 3 > 65535 ? new Uint32Array(G.i) : new Uint16Array(G.i),
  });

  // ================================================ fruit ================================================
  const STIEL = lin('#6b5234'),
    GRUEN = lin('#5f8038');
  // a round fruit: its profile, the ground colour and the cheek on its sunny side, speckles, a stalk
  function frucht(G, M, R, o) {
    const g = lin(o.grund),
      b = lin(o.backe || o.grund),
      p = o.prof || kugelProf(o.r, o.h, 9),
      k = R() * 9;
    dreh(
      G,
      M,
      p,
      o.seg || 12,
      (t, a) => {
        const s =
            glatt(-0.35, 0.75, cos(a - 1.1) + (rausch(a, t * 3, a * 2, k) - 0.5) * (o.streif ?? 0.9)) * (o.voll ?? 1),
          c = mf(g, b, s * (0.55 + 0.45 * sin(PI * t))),
          e = t > 0.94 ? (o.grube ? 0.55 : 0.85) : t < 0.05 ? 0.7 : 1;
        return hell(
          o.reif ? mf(c, lin(o.reif), glatt(0.4, 1, t) * (o.reifk ?? 0.35)) : c,
          e * (0.94 + 0.12 * rausch(a * 2, t * 7, 1, k + 3))
        );
      },
      { wo: o.wo }
    );
    if (o.stiel) {
      const [l, r, top] = o.stiel;
      rohr(
        G,
        M,
        kurve(
          [
            [0, top, 0],
            [l * 0.12, top + l * 0.5, 0.0],
            [l * 0.34, top + l, l * 0.1],
          ],
          2
        ),
        t => r * (1 + 0.5 * pow(t, 4)),
        4,
        () => o.stielc || STIEL
      );
    }
  }
  const APFEL = [
    [0, 0.0062],
    [0.008, 0.0035],
    [0.018, 0.001],
    [0.0285, 0.0075],
    [0.0355, 0.019],
    [0.038, 0.034],
    [0.0368, 0.0475],
    [0.031, 0.0595],
    [0.021, 0.0655],
    [0.0105, 0.0635],
    [0.0045, 0.0575],
    [0, 0.0545],
  ];
  const BIRNE = [
    [0, 0.0045],
    [0.009, 0.0025],
    [0.02, 0.003],
    [0.0305, 0.0125],
    [0.0342, 0.0265],
    [0.0325, 0.041],
    [0.0262, 0.0545],
    [0.0195, 0.066],
    [0.0155, 0.077],
    [0.0125, 0.0855],
    [0.007, 0.0905],
    [0, 0.0895],
  ];
  function kelch(G, M, R, y, r, n, o = {}) {
    // the green star on a tomato or a strawberry
    for (let i = 0; i < n; i++)
      blatt(G, mal(M, reihe(an(0, y, 0), um.y((i / n) * TAU + R() * 0.3), um.x((o.auf ?? 1.75) + R() * 0.25))), {
        l: r * (0.9 + 0.3 * R()),
        b: r * (o.b ?? 0.3),
        n: 3,
        m: 2,
        bogen: o.bogen ?? -0.6,
        rinne: 0.4,
        prof: t => (1 - t) * 0.85 + 0.15 * sin(PI * t),
        farbe: t => mf(lin('#4c7330'), lin('#7a9c4a'), t),
      });
  }
  function tomate(G, M, R, reif = 1, r = 0.031, stiel = true) {
    const g = reif > 0.75 ? '#d8331c' : reif > 0.35 ? '#d98a2e' : '#8fa94c',
      b = reif > 0.75 ? '#b81d14' : reif > 0.35 ? '#c9551f' : '#a3b95c',
      n = 5 + floor(R() * 2);
    frucht(G, M, R, {
      grund: g,
      backe: b,
      seg: 14,
      streif: 0.5,
      reif: reif > 0.35 && reif < 0.95 ? '#b5a83c' : null,
      reifk: 0.5,
      prof: [
        [0, 0.0008],
        [0.35, 0.02],
        [0.72, 0.14],
        [0.95, 0.42],
        [1, 0.78],
        [0.93, 1.16],
        [0.72, 1.44],
        [0.42, 1.56],
        [0.16, 1.5],
        [0, 1.42],
      ].map(([x, y]) => [x * r, y * r]),
      wo: (a, t) => 1 - 0.045 * glatt(0.45, 0.95, t) * pow(abs(cos((n * a) / 2)), 3),
    });
    kelch(G, M, R, r * 1.47, r * 0.75, 5);
    if (stiel)
      rohr(
        G,
        M,
        [
          [0, r * 1.42, 0],
          [r * 0.05, r * 1.8, 0],
          [r * 0.25, r * 2.15, r * 0.1],
        ],
        r * 0.07,
        4,
        () => hell(GRUEN, 0.9)
      );
  }

  // ================================================ the things ================================================
  const D = {};
  const M_ = {};
  // mass: [half breadth, height, grams, lies on its side?]
  function def(name, mass, bau) {
    D[name] = bau;
    M_[name] = { r: mass[0], h: mass[1], g: mass[2], liegt: !!mass[3], l: mass[4] || 0 };
  }
  const apfelArt = (grund, backe, voll) => (G, M, R) =>
    frucht(G, mal(M, gross(0.94 + 0.12 * R())), R, {
      prof: APFEL,
      seg: 14,
      grund,
      backe,
      voll,
      grube: true,
      stiel: [0.017, 0.0011, 0.055],
      wo: a => 1 + 0.018 * cos(a * 5),
    });
  def('apfel', [0.038, 0.066, 160], apfelArt('#c9b84a', '#b8281f', 1));
  def('apfel-gelb', [0.038, 0.066, 150], apfelArt('#d3c552', '#cf6a2e', 0.55));
  def('quitte', [0.04, 0.078, 260], (G, M, R) =>
    frucht(G, mal(M, gross(1.12, 1.16, 1.12)), R, {
      prof: APFEL,
      seg: 12,
      grund: '#d9b93a',
      backe: '#e2cb55',
      stiel: [0.01, 0.0016, 0.055],
      wo: (a, t) => 1 + 0.05 * sin(a * 3 + t * 4),
    })
  );
  const birne = (grund, backe) => (G, M, R) =>
    frucht(G, mal(M, gross(0.95 + 0.12 * R())), R, {
      prof: BIRNE,
      seg: 12,
      grund,
      backe,
      voll: 0.7,
      stiel: [0.024, 0.0014, 0.088],
      wo: a => 1 + 0.02 * cos(a * 3),
    });
  def('birne', [0.035, 0.092, 180, true, 0.09], birne('#a9a84a', '#b5793a'));
  const pflaume = (r, h, grund, reif, backe) => (G, M, R) =>
    frucht(G, M, R, {
      r,
      h,
      grund,
      backe: backe || grund,
      reif,
      reifk: 0.55,
      seg: 11,
      stiel: [0.012, 0.0008, h * 0.97],
      stielc: lin('#7b8a45'),
      wo: a => 1 - 0.07 * pow(max(0, cos(a)), 14),
    });
  def('zwetsche', [0.0155, 0.04, 28, true, 0.04], pflaume(0.0155, 0.04, '#2f2850', '#7f86ab', '#43264a'));
  def('mirabelle', [0.0135, 0.025, 10], pflaume(0.0135, 0.025, '#dfb233', '#ecd27a', '#cc7a35'));
  def('reneklode', [0.018, 0.034, 25], pflaume(0.018, 0.034, '#93a645', '#c2c984', '#b3a24a'));
  def('aprikose', [0.022, 0.041, 45], pflaume(0.022, 0.041, '#e59a35', '#eeb75c', '#cf5a2c'));
  def('pfirsich', [0.034, 0.062, 140], pflaume(0.034, 0.062, '#dfa04a', '#c9803e', '#a8252a'));
  // cherries hang in pairs
  const kirsche = (c, d) => (G, M, R) => {
    const top = [0, 0.05, 0];
    for (const s of [-1, 1]) {
      const x = s * (0.0115 + R() * 0.002),
        q = 0.94 + 0.14 * R();
      frucht(G, mal(M, reihe(an(x, 0, R() * 0.004), gross(q))), R, {
        r: 0.0112,
        h: 0.021,
        grund: c,
        backe: d,
        seg: 10,
        streif: 0.4,
      });
      rohr(G, M, kurve([[x, 0.02 * q, 0], [x * 0.62, 0.036, 0.002], top], 2), 0.0006, 3, () => lin('#7f9446'));
    }
  };
  def('kirsche', [0.023, 0.022, 14], kirsche('#7a0f1d', '#4a0a16'));
  def('sauerkirsche', [0.023, 0.022, 12], kirsche('#b8161c', '#8a0f18'));
  def('tomate', [0.031, 0.05, 95], (G, M, R, o) => tomate(G, mal(M, gross(0.88 + 0.26 * R())), R, o.reif ?? 1));
  // a truss: a bent stalk, the fruits left and right of it, the last ones smaller and later
  // the same truss as it hangs on the plant: its stalk leaves the stem at the origin and bends down along z, the lowest one ripens last
  def('tomatenrispe', [0.055, 0.2, 430], (G, M, R, o) => {
    const L = kurve(
        [
          [0, 0, 0],
          [0, 0.004, 0.035],
          [0.003, -0.035, 0.066],
          [-0.002, -0.105, 0.072],
          [0, -0.17, 0.066],
        ],
        4
      ),
      n = o.n || 6,
      gruen = lin('#64803a');
    rohr(
      G,
      M,
      L,
      t => 0.0033 - 0.0015 * t,
      5,
      () => gruen
    );
    for (let i = 0; i < n; i++) {
      const t = 0.42 + (i / n) * 0.57,
        p = L[round(t * (L.length - 1))],
        s = i % 2 ? 1 : -1,
        r = 0.029 - 0.0012 * i,
        x = p[0] + s * (r * 0.92 + 0.003),
        y = p[1] - r * 1.72,
        z = p[2] + (R() - 0.35) * 0.016;
      tomate(
        G,
        mal(M, reihe(an(x, y, z), um.z(s * 0.16), um.y(R() * 6))),
        R,
        clamp((o.reif ?? 1) * 1.5 - 0.5 * (i / n) - (i > n - 2 ? 0.12 : 0), 0, 1),
        r,
        false
      );
      rohr(
        G,
        M,
        [
          [p[0], p[1], p[2]],
          [x * 0.6 + p[0] * 0.4, p[1] - 0.002, (z + p[2]) / 2],
          [x - s * 0.004, y + r * 1.62, z],
        ],
        0.0015,
        3,
        () => gruen
      );
    }
  });
  def('tomatenzweig', [0.075, 0.055, 430, true, 0.19], (G, M, R, o) => {
    const L = kurve(
        [
          [0, 0.052, -0.095],
          [0.006, 0.064, -0.04],
          [0, 0.06, 0.02],
          [-0.006, 0.05, 0.085],
        ],
        4
      ),
      n = o.n || 6;
    rohr(
      G,
      M,
      L,
      t => 0.0032 - 0.0014 * t,
      5,
      () => lin('#64803a')
    );
    for (let i = 0; i < n; i++) {
      const t = 0.14 + (i / n) * 0.84,
        p = L[round(t * (L.length - 1))],
        s = i % 2 ? 1 : -1,
        r = 0.029 - 0.0011 * i,
        x = p[0] + s * (r + 0.004);
      tomate(
        G,
        mal(M, reihe(an(x, 0, p[2]), um.z(s * 0.34), um.y(R() * 6))),
        R,
        clamp((o.reif ?? 1) - (i > n - 2 ? 0.22 : 0), 0, 1),
        r,
        false
      );
      rohr(
        G,
        M,
        [
          [p[0], p[1], p[2]],
          [x * 0.55 + p[0] * 0.45, p[1] + 0.002, p[2]],
          [x - s * 0.008, r * 1.55, p[2]],
        ],
        0.0015,
        3,
        () => lin('#64803a')
      );
    }
  });
  def('erdbeere', [0.015, 0.032, 14, true, 0.03], (G, M, R, o) => {
    const s = 0.86 + 0.3 * R(),
      Q = mal(M, gross(s)),
      reif = o.reif ?? 1,
      k = R() * 9,
      rot = reif > 0.6 ? lin('#bf161b') : lin('#d9cfa0'),
      prof = [
        [0, 0],
        [0.0045, 0.0012],
        [0.0095, 0.006],
        [0.0135, 0.0125],
        [0.0155, 0.0195],
        [0.0148, 0.0255],
        [0.0105, 0.0292],
        [0, 0.0298],
      ];
    dreh(G, Q, prof, 12, (t, a) => hell(mf(rot, lin('#8e0f14'), 0.4 * rausch(a, t * 4, 2, k)), t > 0.88 ? 1.35 : 1), {
      wo: a => 1 + 0.05 * cos(a * 3 + k),
    });
    // the little nuts, set in rows that turn
    for (let j = 1; j < 6; j++)
      for (let i = 0, n = [0, 4, 7, 9, 9, 7][j]; i < n; i++) {
        const [r0, y0] = prof[j],
          [r1, y1] = prof[j + 1],
          a = ((i + (j % 2) * 0.5) / n) * TAU + 0.2,
          r = (r0 + r1) / 2 + 0.0004,
          y = (y0 + y1) / 2,
          c = lin(reif > 0.6 ? '#dcb04c' : '#a8a05a'),
          e = 0.00085;
        stueck(
          G,
          mal(Q, reihe(um.y(-a), an(r * (1 + 0.05 * cos(a * 3 + k)), y, 0), um.z(atan2(r0 - r1, y1 - y0)))),
          [
            [0, -e * 1.5, 0],
            [0, 0, e],
            [0, e * 1.5, 0],
            [0, 0, -e],
            [e * 0.6, 0, 0],
          ],
          [0, 4, 3, 3, 4, 2, 2, 4, 1, 1, 4, 0],
          [c, c, c, c, hell(c, 1.2)]
        );
      }
    kelch(G, Q, R, 0.0292, 0.0125, 8, { auf: 1.5, b: 0.42, bogen: -0.4 });
    rohr(
      G,
      Q,
      [
        [0, 0.029, 0],
        [0.002, 0.037, 0],
        [0.006, 0.043, 0.001],
      ],
      0.0009,
      3,
      () => lin('#7c9a4a')
    );
  });
  // a berry of many small drops
  const brom = (c, d, r, h) => (G, M, R) => {
    const rot = lin(c),
      tief = lin(d);
    for (let j = 0; j < 5; j++) {
      const t = (j + 0.6) / 5.2,
        n = [5, 8, 9, 8, 5][j],
        rr = r * [0.42, 0.78, 0.92, 0.88, 0.62][j];
      for (let i = 0; i < n; i++) {
        const a = ((i + (j % 2) * 0.5) / n) * TAU + R() * 0.15,
          q = r * (0.27 + 0.05 * R());
        dreh(G, mal(M, an(cos(a) * rr, h * t - q * 0.7, sin(a) * rr)), kugelProf(q, q * 2, 4), 5, () =>
          hell(mf(rot, tief, R() * 0.6), 0.85 + 0.4 * t)
        );
      }
    }
    kelch(G, M, R, h * 0.98, r * 0.9, 5, { auf: 1.4, b: 0.35 });
  };
  def('himbeere', [0.0095, 0.021, 4], brom('#c0283f', '#96152f', 0.0095, 0.021));
  def('brombeere', [0.0105, 0.025, 6], brom('#241826', '#3b1b33', 0.0105, 0.025));
  // small berries hanging on a stalk: currants, grapes, elder, rowan
  const traube = o => (G, M, R) => {
    const L = o.l,
      S = kurve(
        [
          [0, L, 0],
          [0.004, L * 0.62, 0.002],
          [0, L * 0.25, -0.002],
          [0.001, 0.004, 0],
        ],
        2
      ),
      c = lin(o.c),
      d = lin(o.d || o.c);
    rohr(G, M, S, 0.0009 * (o.dick || 1), 3, () => lin('#7d9246'));
    for (let i = 0; i < o.n; i++) {
      const t = (i + 0.5) / o.n,
        y = L * (0.88 - 0.86 * t),
        a = i * 2.39996 + R() * 0.4,
        w = (o.weit ?? 1) * o.r * (1.25 + 0.5 * R()) * (o.kegel ? 1.9 * (1 - t) + 0.55 : 1),
        r = o.r * (1.08 - 0.3 * t * (o.spitz ?? 1)) * (0.9 + 0.2 * R()),
        x = cos(a) * w,
        z = sin(a) * w;
      dreh(G, mal(M, an(x, y - r, z)), kugelProf(r, r * 2 * (o.lang || 1), o.fein || 5), o.seg || 6, tt =>
        hell(mf(c, d, R() * 0.5), 0.72 + 0.5 * tt)
      );
      if (o.stielchen !== false)
        rohr(
          G,
          M,
          [
            [x * 0.95, y + r * 0.8, z * 0.95],
            [0, y + r * 1.6, 0],
          ],
          0.0004,
          3,
          () => lin('#8a9a50'),
          { zu: false }
        );
    }
  };
  def(
    'johannisbeere',
    [0.013, 0.075, 9, true, 0.07],
    traube({ l: 0.075, n: 14, r: 0.0046, c: '#c8151c', d: '#e0402f' })
  );
  def(
    'johannisbeere-schwarz',
    [0.013, 0.06, 8, true, 0.055],
    traube({ l: 0.06, n: 10, r: 0.0054, c: '#1d1420', d: '#33223a' })
  );
  def(
    'trauben',
    [0.045, 0.15, 260, true, 0.15],
    traube({ l: 0.15, n: 52, r: 0.0088, c: '#33204a', d: '#5d3f6e', kegel: true, dick: 2.4, seg: 7, stielchen: false })
  );
  def(
    'trauben-hell',
    [0.045, 0.15, 260, true, 0.15],
    traube({ l: 0.15, n: 52, r: 0.0088, c: '#8c9a3f', d: '#b9bd62', kegel: true, dick: 2.4, seg: 7, stielchen: false })
  );
  const kugelbeere =
    (r, c, d, o = {}) =>
    (G, M, R) => {
      const n = o.n || 5;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + R(),
          w = i ? r * 1.15 * sqrt(i) : 0,
          x = cos(a) * w,
          z = sin(a) * w;
        dreh(
          G,
          mal(M, reihe(an(x, 0, z), um.y(R() * 6), um.x((R() - 0.5) * 0.8))),
          kugelProf(r * (0.9 + 0.2 * R()), r * 2 * (o.lang || 1), 6),
          8,
          (t, g) =>
            hell(
              mf(lin(c), lin(d), o.streif ? pow(abs(cos(g * 4)), 6) : 0.5 * rausch(g, t * 3, i, 2)),
              t > 0.9 ? 0.6 : 1
            )
        );
      }
    };
  def('stachelbeere', [0.022, 0.018, 20], kugelbeere(0.0088, '#a8b452', '#d5d98f', { streif: true, lang: 1.12 }));
  def('heidelbeere', [0.018, 0.014, 8], kugelbeere(0.0068, '#33406e', '#7584ad', { n: 6 }));
  def('maibeere', [0.018, 0.012, 6], kugelbeere(0.0055, '#39456f', '#8791b5', { n: 5, lang: 2 }));
  def('goumi', [0.018, 0.012, 7], kugelbeere(0.006, '#c0281f', '#dd6a4a', { n: 5, lang: 1.5 }));
  def('kornelkirsche', [0.018, 0.013, 8], kugelbeere(0.0062, '#a8151d', '#c9352c', { n: 5, lang: 1.55 }));
  def('hagebutte', [0.018, 0.016, 9], kugelbeere(0.0066, '#bb2517', '#dd5a28', { n: 5, lang: 1.55 }));
  def('kiwibeere', [0.024, 0.018, 28], kugelbeere(0.0092, '#7f9440', '#a3ab5e', { n: 4, lang: 1.35 }));
  def('kleinbeere', [0.018, 0.011, 7], kugelbeere(0.0048, '#7a2030', '#a83a3a', { n: 9 }));
  def('aronia', [0.016, 0.011, 8], kugelbeere(0.0053, '#1e1522', '#3a2436', { n: 8 }));
  // an umbel of black berries on red stalks
  def('holunder', [0.055, 0.04, 60], (G, M, R) => {
    const m = [0.012, 0, 0];
    for (let i = 0; i < 6; i++) {
      const a = (i / 5) * TAU + R() * 0.3,
        w0 = i < 5 ? 0.032 : 0,
        e = [cos(a) * w0, 0.03 + (i < 5 ? 0 : 0.005), sin(a) * w0];
      rohr(G, M, [m, [e[0] * 0.5, 0.018, e[2] * 0.5], e], 0.0011, 3, () => lin('#7a2238'));
      for (let j = 0; j < 15; j++) {
        const g = j * 2.39996 + R(),
          w = 0.0052 * sqrt(j),
          x = e[0] + cos(g) * w,
          z = e[2] + sin(g) * w;
        dreh(G, mal(M, an(x, e[1] + 0.003 * cos(w * 60) + R() * 0.003, z)), kugelProf(0.0036, 0.0071, 4), 5, t =>
          hell(lin('#1a1220'), 0.8 + 0.9 * t)
        );
        if (j % 2)
          rohr(
            G,
            M,
            [
              [e[0], e[1] - 0.004, e[2]],
              [x, e[1] + 0.003, z],
            ],
            0.0005,
            3,
            () => lin('#8a2a40'),
            { zu: false }
          );
      }
    }
  });
  def('walnuss', [0.018, 0.038, 12], (G, M, R) =>
    dreh(
      G,
      M,
      kugelProf(0.0175, 0.038, 10),
      16,
      (t, a) => hell(mf(lin('#a87f4e'), lin('#7d5a34'), rausch(a * 3, t * 11, a, 4)), abs(sin(a)) < 0.12 ? 1.15 : 1),
      { wo: (a, t) => 1 + 0.035 * sin(a * 9 + t * 14) * sin(PI * t) + (abs(sin(a)) < 0.1 ? 0.06 : 0) }
    )
  );
  def('haselnuss', [0.018, 0.018, 9], (G, M, R) => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + R();
      const Q = mal(M, reihe(an(cos(a) * 0.0102, 0, sin(a) * 0.0102), um.x((R() - 0.5) * 0.5)));
      dreh(
        G,
        Q,
        [
          [0, 0],
          [0.0055, 0.0008],
          [0.0078, 0.005],
          [0.0082, 0.0095],
          [0.0058, 0.0145],
          [0, 0.0172],
        ],
        9,
        t => hell(mf(lin('#a06f3c'), lin('#c79a62'), t < 0.25 ? 1 : 0), 1)
      );
    }
  });
  // ---------------- roots, bulbs, vegetables ----------------
  // carrot tops, parsley, dill: a stalk with fine side leaves
  function fieder(G, M, R, l, o) {
    const n = o.paare || 6,
      c0 = lin(o.c || '#4f7d33'),
      c1 = lin(o.d || '#7aa14c'),
      L = kurve(
        [
          [0, 0, 0],
          [0, l * 0.5, -l * 0.03 * (o.bogen ?? 1)],
          [0, l * 0.93, -l * 0.2 * (o.bogen ?? 1)],
        ],
        3
      );
    rohr(
      G,
      M,
      L,
      t => (o.r || 0.0012) * (1 - 0.6 * t),
      3,
      () => (o.stielc ? lin(o.stielc) : hell(c0, 1.15))
    );
    for (let i = 0; i < n; i++) {
      const t = (o.von ?? 0.34) + ((i + 0.2) / n) * (1 - (o.von ?? 0.34)),
        p = L[min(L.length - 1, round(t * (L.length - 1)))];
      for (const s of i === n - 1 ? [0] : [-1, 1]) {
        const ll = l * (o.breit ?? 0.26) * (1 - 0.5 * abs(t - 0.62)) * (0.8 + 0.4 * R());
        blatt(G, mal(M, reihe(an(...p), um.z(-s * (0.95 - t * 0.35)), um.y((R() - 0.5) * 0.9), um.x(-0.25))), {
          l: ll,
          b: ll * (o.b ?? 0.55),
          n: o.fein || 4,
          m: 2,
          rinne: 0.3,
          welle: [ll * 0.05, 2],
          k: R() * 6,
          // cut deep: the outline steps in and out
          prof: q =>
            (0.55 + 0.45 * pow(abs(sin(q * PI * (o.zacken || 3.4))), 0.8)) * sin(PI * pow(clamp(q, 0.03, 0.97), 0.72)),
          farbe: (q, e) => hell(mf(c0, c1, q * 0.8 + abs(e) * 0.2), 0.86 + 0.28 * R()),
        });
      }
    }
  }
  function ruebe(G, M, R, o) {
    const c = lin(o.c),
      k = R() * 9;
    dreh(
      G,
      M,
      o.prof,
      9,
      (t, a) =>
        hell(
          mf(c, lin(o.d), 0.5 * rausch(a, t * 9, 1, k) + (t > 0.93 ? 0.5 : 0)),
          sin(t * 52 + sin(a * 2 + k)) > 0.86 ? 0.8 : 1
        ),
      {
        wo: (a, t) => 1 + 0.045 * sin(t * 47 + a) + 0.05 * sin(a * 2 + k),
        schief: t => [o.krumm * sin(t * 2.4 + k), o.krumm * cos(t * 1.9 + k)],
      }
    );
  }
  const moehre = kurz => (G, M, R) => {
    const s = 0.82 + 0.34 * R(),
      Q = mal(M, gross(1, s, 1));
    ruebe(G, Q, R, {
      c: '#dd7420',
      d: '#c05a14',
      krumm: 0.0028,
      prof: [
        [0.0004, -0.012],
        [0.0012, 0.004],
        [0.0045, 0.03],
        [0.0078, 0.065],
        [0.0112, 0.105],
        [0.0136, 0.14],
        [0.0142, 0.156],
        [0.0118, 0.165],
        [0.0052, 0.168],
        [0, 0.166],
      ],
    });
    for (let i = 0; i < (kurz ? 4 : 6); i++)
      fieder(
        G,
        mal(M, reihe(an(cos(i) * 0.003, 0.164 * s, sin(i) * 0.003), um.y(i * 1.1 + R()), um.x(0.16 + 0.24 * R()))),
        R,
        kurz ? 0.018 + 0.012 * R() : 0.085 + 0.05 * R(),
        { paare: kurz ? 1 : 3, von: 0.4, breit: 0.42, stielc: '#7f9d4a' }
      );
  };
  def('moehre', [0.014, 0.17, 85, true, 0.24], moehre(false));
  // … as it lies in the basket: its green twisted off, a tuft left
  def('moehre-kurz', [0.0145, 0.17, 85, true, 0.185], moehre(true));
  def('kartoffel', [0.026, 0.044, 90], (G, M, R) => {
    const k = R() * 20,
      s = 0.82 + 0.36 * R();
    dreh(
      G,
      mal(M, gross(s * 1.16, s, s)),
      kugelProf(0.0262, 0.044, 9),
      12,
      (t, a) => {
        const f = rausch(a * 2, t * 8, a + t, k);
        return hell(
          mf(lin('#c2a062'), lin('#8d6c40'), pow(f, 1.6) * 0.9),
          sin(a * 2 + k) * sin(t * 9 + k) > 0.93 ? 0.6 : 1
        );
      },
      { wo: (a, t) => 1 + 0.07 * sin(a * 2 + k) * sin(PI * t) + 0.05 * sin(a * 3 - k + t * 5) }
    );
  });
  const zwiebelProf = [
    [0, 0],
    [0.007, 0.0004],
    [0.0185, 0.0055],
    [0.0272, 0.0165],
    [0.0288, 0.0268],
    [0.0238, 0.0388],
    [0.0135, 0.0478],
    [0.006, 0.0555],
    [0.0036, 0.066],
    [0.0024, 0.082],
    [0.0006, 0.092],
  ];
  def('zwiebel', [0.029, 0.06, 110], (G, M, R) => {
    const k = R() * 9;
    dreh(
      G,
      mal(M, gross(0.88 + 0.24 * R())),
      zwiebelProf,
      16,
      (t, a) =>
        hell(
          mf(lin('#b3702c'), lin('#d9a862'), 0.35 + 0.35 * sin(a * 8 + k) + (t > 0.62 ? 0.35 : 0)),
          0.86 + 0.2 * rausch(a * 4, t * 2, 1, k)
        ),
      { schief: t => [t > 0.6 ? (t - 0.6) * 0.03 : 0, 0] }
    );
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      rohr(
        G,
        M,
        [
          [cos(a) * 0.003, 0.001, sin(a) * 0.003],
          [cos(a) * 0.009, -0.003, sin(a) * 0.009],
        ],
        0.0004,
        3,
        () => lin('#cdb88c'),
        { zu: false }
      );
    }
  });
  def('knoblauch', [0.024, 0.045, 45], (G, M, R) =>
    dreh(
      G,
      M,
      zwiebelProf.map(([r, y]) => [r * 0.84, y * 0.92]),
      20,
      (t, a) => hell(mf(lin('#e6dccb'), lin('#b48aa0'), pow(abs(sin(a * 5 + t)), 5) * 0.55), 1),
      { wo: (a, t) => 1 + 0.085 * cos(a * 9) * sin(PI * min(1, t * 1.6)) }
    )
  );
  def('lauch', [0.02, 0.42, 220, true, 0.42], (G, M, R) => {
    dreh(
      G,
      M,
      [
        [0, 0],
        [0.0155, 0.001],
        [0.0185, 0.008],
        [0.0162, 0.02],
        [0.0158, 0.1],
        [0.0162, 0.16],
        [0.0172, 0.2],
      ],
      10,
      t => mf(lin('#ece8d4'), lin('#9fb86a'), glatt(0.5, 1, t))
    );
    for (let i = 0; i < 7; i++)
      blatt(
        G,
        mal(
          M,
          reihe(
            an(0, 0.17 + i * 0.004, 0),
            um.y((i % 2) * PI + (R() - 0.5) * 0.4),
            um.x(0.05 + i * 0.035),
            an(0, 0, 0.013 - i * 0.0014)
          )
        ),
        {
          l: 0.2 - i * 0.012,
          b: 0.036 - i * 0.0018,
          n: 4,
          m: 2,
          bogen: 0.5 + 0.3 * R(),
          rinne: 0.75,
          prof: t => (t > 0.86 ? 1 - (t - 0.86) * 5 : 1),
          farbe: (t, s) => mf(mf(lin('#8fae62'), lin('#466b41'), glatt(0, 0.6, t)), lin('#6b8c5c'), abs(s) * 0.4),
        }
      );
    for (let i = 0; i < 12; i++)
      rohr(
        G,
        M,
        [
          [cos(i) * 0.006, 0.002, sin(i) * 0.006],
          [cos(i) * 0.014, -0.012 - R() * 0.008, sin(i) * 0.014],
        ],
        0.0005,
        3,
        () => lin('#e4dcc2'),
        { zu: false }
      );
  });
  // heads of leaves
  function kopf(G, M, R, o) {
    const c0 = lin(o.innen),
      c1 = lin(o.aussen),
      rippe = lin(o.rippe || '#dfe5b8');
    for (let i = 0; i < o.n; i++) {
      const u = i / (o.n - 1),
        az = i * 2.39996 + R() * 0.3,
        auf = mix(o.auf[0], o.auf[1], pow(u, o.e || 1.2)),
        l = o.l * mix(0.62, 1.05, u) * (0.9 + 0.2 * R());
      blatt(G, mal(M, reihe(um.y(az), an(0, 0.004 + (1 - u) * 0.014, -0.004 - 0.012 * u), um.x(-auf))), {
        l,
        b: l * o.b,
        n: o.fein || 5,
        m: 4,
        bogen: mix(o.bogen[0], o.bogen[1], u),
        rinne: mix(0.9, 0.25, u),
        welle: [l * (o.kraus ?? 0.1), o.wellen || 3.2],
        k: R() * 6,
        prof: t => pow(sin(PI * clamp(0.1 + 0.84 * pow(t, 0.7), 0, 1)), 0.6),
        farbe: (t, s) =>
          hell(
            mf(mf(c0, c1, u * 0.7 + t * 0.35), rippe, (1 - glatt(0.02, 0.2 - 0.12 * t, abs(s))) * 0.75 * (1 - t * 0.6)),
            0.82 + 0.26 * t
          ),
      });
    }
  }
  def('salat', [0.11, 0.13, 320], (G, M, R) =>
    kopf(G, M, R, {
      n: 24,
      l: 0.125,
      b: 0.95,
      innen: '#c9d777',
      aussen: '#6fa03c',
      auf: [0.05, 1.18],
      bogen: [-0.75, 0.55],
      kraus: 0.11,
    })
  );
  def('salatblatt', [0.05, 0.02, 25], (G, M, R) => {
    for (let i = 0; i < 4; i++)
      blatt(G, mal(M, reihe(an(0, 0.004 + i * 0.004, -0.05), um.y((i - 1.5) * 0.5), um.x(PI / 2 - 0.18 - 0.1 * i))), {
        l: 0.12,
        b: 0.09,
        n: 5,
        m: 4,
        bogen: 0.3,
        rinne: 0.4,
        welle: [0.013, 3],
        k: i,
        prof: t => pow(sin(PI * clamp(0.1 + 0.84 * pow(t, 0.7), 0, 1)), 0.6),
        farbe: (t, s) =>
          mf(mf(lin('#b7cc68'), lin('#5f9334'), t), lin('#dfe8bd'), (1 - glatt(0.03, 0.16, abs(s))) * 0.6),
      });
  });
  def('kohl', [0.095, 0.17, 1400], (G, M, R) => {
    dreh(
      G,
      mal(M, an(0, 0.012, 0)),
      kugelProf(0.078, 0.148, 12),
      18,
      (t, a) =>
        hell(
          mf(lin('#b9c98e'), lin('#8fae72'), 0.5 + 0.5 * sin(a * 3 + t * 5)),
          pow(abs(sin(a * 7 + t * 3)), 12) > 0.6 ? 1.22 : 1
        ),
      { wo: (a, t) => 1 + 0.014 * sin(a * 5 + t * 7) }
    );
    kopf(G, M, R, {
      n: 11,
      l: 0.16,
      b: 0.95,
      innen: '#a4bb82',
      aussen: '#6d9478',
      auf: [0.42, 0.92],
      bogen: [-1.15, -0.2],
      kraus: 0.05,
      wellen: 2,
      rippe: '#d9e2bd',
      e: 1,
    });
  });
  const blattgemuese = o => (G, M, R) => {
    for (let i = 0; i < o.n; i++) {
      const Q = mal(
        M,
        reihe(
          an((i - (o.n - 1) / 2) * 0.016, 0.008 + (i % 2) * 0.008, -0.02),
          um.y((i - (o.n - 1) / 2) * 0.12 + (R() - 0.5) * 0.1),
          um.x(PI / 2 - 0.05)
        )
      );
      rohr(
        G,
        Q,
        kurve(
          [
            [0, -0.12, 0],
            [0, -0.03, 0.002],
            [0, 0.07, 0],
          ],
          2
        ),
        t => o.sr * (1.15 - 0.7 * t),
        6,
        t => hell(lin(o.stiel), 0.9 + 0.2 * t),
        { flach: 0.5 }
      );
      blatt(G, mal(Q, an(0, 0, 0.003)), {
        l: o.l * (0.85 + 0.3 * R()),
        b: o.b,
        n: 7,
        m: 4,
        bogen: 0.25,
        rinne: 0.35,
        welle: [o.kraus, o.wellen],
        k: R() * 6,
        prof: t => pow(sin(PI * clamp(0.08 + 0.86 * pow(t, 0.75), 0, 1)), 0.6),
        farbe: (t, s) =>
          hell(
            mf(mf(lin(o.c), lin(o.d), t), lin(o.stiel), (1 - glatt(0.02, 0.15 - 0.1 * t, abs(s))) * 0.85),
            0.8 + 0.3 * abs(s)
          ),
      });
    }
  };
  def(
    'mangold',
    [0.05, 0.03, 170, true, 0.3],
    blattgemuese({
      n: 4,
      l: 0.2,
      b: 0.115,
      sr: 0.0085,
      stiel: '#c93a4a',
      c: '#3f6a30',
      d: '#4f7f3a',
      kraus: 0.011,
      wellen: 3.4,
    })
  );
  def(
    'gruenkohl',
    [0.05, 0.035, 190, true, 0.3],
    blattgemuese({
      n: 4,
      l: 0.21,
      b: 0.09,
      sr: 0.005,
      stiel: '#a9bb82',
      c: '#3c5f3c',
      d: '#56784a',
      kraus: 0.021,
      wellen: 7,
    })
  );
  def('rhabarber', [0.03, 0.03, 520, true, 0.36], (G, M, R) => {
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.021,
        y = 0.011 + (i % 2) * 0.012;
      rohr(
        G,
        M,
        kurve(
          [
            [x, y, -0.17],
            [x * 1.05, y + 0.003, 0],
            [x * 1.3, y, 0.17],
          ],
          4
        ),
        t => 0.0115 - 0.003 * t,
        9,
        (t, a) =>
          mf(mf(lin('#c2384a'), lin('#93a352'), glatt(0.45, 1, t)), lin('#e4a0a0'), pow(abs(sin(a * 4.5)), 6) * 0.35),
        {
          wo: a => 1 + 0.07 * cos(a * 9),
          ende: e => (e ? lin('#b6bf7a') : lin('#e7d9c0')),
        }
      );
      for (const s of [-1, 0, 1])
        blatt(G, mal(M, reihe(an(x * 1.3, y, 0.168), um.y(s * 0.7), um.x(PI / 2 - 0.2))), {
          l: 0.035,
          b: 0.03,
          n: 3,
          m: 2,
          bogen: 0.4,
          farbe: () => lin('#6b8f3f'),
        });
    }
  });
  const huelse =
    (l, r, c, d, o = {}) =>
    (G, M, R) => {
      const n = o.n || 7;
      for (let i = 0; i < n; i++) {
        const b = (R() - 0.5) * 0.5,
          ll = l * (0.85 + 0.3 * R()),
          Q = mal(
            M,
            reihe(
              an((i - (n - 1) / 2) * r * 2.5 + (R() - 0.5) * 0.01, r * (0.9 + (i % 2) * 1.5), 0),
              um.y((R() - 0.5) * 0.6),
              um.x(PI / 2)
            )
          );
        rohr(
          G,
          Q,
          kurve(
            [
              [0, -ll / 2, 0],
              [b * 0.012, -ll * 0.18, 0],
              [b * 0.012, ll * 0.2, 0],
              [-b * 0.01, ll / 2, 0],
            ],
            3
          ),
          t =>
            r *
            pow(sin(PI * clamp(0.06 + 0.9 * t, 0, 1)), 0.5) *
            (1 + (o.beul || 0) * pow(abs(sin(t * PI * (o.kerne || 6))), 2)),
          6,
          t => hell(mf(lin(c), lin(d), rausch(t * 6, i, 1, 2)), 1),
          { flach: o.flach || 0.8 }
        );
        rohr(
          G,
          Q,
          [
            [-b * 0.01, ll / 2 - 0.002, 0],
            [-b * 0.012 + 0.002, ll / 2 + 0.008, 0.001],
          ],
          0.0011,
          3,
          () => lin('#5f7d38')
        );
      }
    };
  def('bohne', [0.045, 0.018, 45, true, 0.13], huelse(0.12, 0.0042, '#5f8f36', '#7faa4c', { beul: 0.12, kerne: 6 }));
  def(
    'erbse',
    [0.045, 0.02, 40, true, 0.085],
    huelse(0.08, 0.0068, '#6da53f', '#93bf5c', { beul: 0.2, kerne: 6, flach: 0.75, n: 6 })
  );
  def('zucchini', [0.024, 0.046, 260, true, 0.19], (G, M, R) => {
    const k = R() * 9;
    rohr(
      G,
      mal(M, an(0, 0.022, 0)),
      kurve(
        [
          [0, 0, -0.092],
          [0.003, 0.001, -0.03],
          [0.002, 0.001, 0.04],
          [0, 0.002, 0.088],
        ],
        3
      ),
      t => 0.0225 * (t < 0.05 ? 0.55 : t > 0.94 ? 0.5 : 0.86 + 0.16 * sin(PI * (1 - t) * 0.7)),
      12,
      (t, a) =>
        mf(lin('#33571f'), lin('#8fae58'), pow(abs(sin(a * 5 + k)), 8) * 0.4 + (sin(t * 90 + a * 13) > 0.93 ? 0.3 : 0)),
      {
        ende: () => lin('#a8b36a'),
      }
    );
    rohr(
      G,
      mal(M, an(0, 0.022, 0)),
      [
        [0, 0.002, 0.086],
        [0.001, 0.004, 0.1],
        [0.003, 0.008, 0.113],
      ],
      t => 0.0085 - 0.0018 * t,
      6,
      () => lin('#8d9f52'),
      { wo: a => 1 + 0.14 * cos(a * 5) }
    );
  });
  // ---------------- what the general planner brought (grund/klima/arten_neu.js) ----------------
  // a cucumber: longer and darker than a courgette, pale at its tip, small warts, a thin stalk
  def('gurke', [0.025, 0.05, 320, true, 0.27], (G, M, R) => {
    const k = R() * 9,
      krumm = 0.004 + 0.008 * R(),
      Q = mal(M, reihe(an(0, 0.024, 0), gross(1, 1, 0.92 + 0.16 * R())));
    rohr(
      G,
      Q,
      kurve(
        [
          [0, 0, -0.128],
          [krumm, 0.001, -0.05],
          [krumm, 0.001, 0.045],
          [0, 0.002, 0.12],
        ],
        5
      ),
      t => 0.0235 * pow(sin(PI * clamp(0.035 + 0.93 * t, 0, 1)), 0.4),
      16,
      (t, a) =>
        hell(
          mf(
            mf(lin('#2f5c22'), lin('#4b7a30'), rausch(a * 2, t * 9, 1, k)),
            lin('#a9c07a'),
            pow(abs(sin(a * 4 + k)), 6) * glatt(0.62, 0.02, t) * 0.75
          ),
          sin(t * 70 + a * 11) > 0.9 ? 1.25 : 1
        ),
      { wo: (a, t) => 1 + 0.028 * max(0, sin(t * 70 + a * 11)) }
    );
    rohr(
      G,
      Q,
      [
        [0, 0.002, 0.116],
        [0.001, 0.005, 0.128],
        [0.004, 0.011, 0.14],
      ],
      t => 0.0034 + 0.0012 * abs(t - 0.4),
      5,
      () => lin('#7f9a4c')
    );
  });
  // a bell pepper: four shoulders round a sunken green stalk
  def('paprika', [0.038, 0.098, 170], (G, M, R) => {
    const k = R() * 9,
      n = R() < 0.6 ? 4 : 3,
      Q = mal(M, gross(0.92 + 0.16 * R(), 0.9 + 0.2 * R(), 0.92 + 0.16 * R()));
    dreh(
      G,
      Q,
      [
        [0, 0.0075],
        [0.009, 0.0035],
        [0.0185, 0.0008],
        [0.0265, 0.0065],
        [0.0305, 0.021],
        [0.0338, 0.041],
        [0.0362, 0.0595],
        [0.0348, 0.073],
        [0.0272, 0.081],
        [0.0168, 0.0795],
        [0.0085, 0.0735],
        [0, 0.0725],
      ],
      24,
      (t, a) =>
        hell(
          mf(lin('#b3170f'), lin('#d8371c'), rausch(a * 1.4, t * 3, 1, k)),
          (t > 0.86 ? 0.78 : 1) * (0.86 + 0.22 * pow(max(0, cos((a * n) / 2)), 2))
        ),
      { wo: (a, t) => 1 + (0.05 + 0.06 * abs(t - 0.45)) * cos(a * n + 0.2) }
    );
    dreh(
      G,
      mal(Q, an(0, 0.0725, 0)),
      [
        [0.0125, 0.0012],
        [0.0085, 0.0042],
        [0.0046, 0.0066],
        [0.0036, 0.016],
        [0.0044, 0.0275],
        [0, 0.028],
      ],
      7,
      t => mf(lin('#4f7a34'), lin('#86a357'), t),
      { schief: t => [0.005 * t * t, 0.003 * t] }
    );
  });
  // leaves that stand up from a bulb, as cut or as pulled: n of them, l long
  function schopf(G, M, R, o) {
    for (let i = 0; i < o.n; i++) {
      const a = i * 2.39996 + R() * 0.4,
        r = o.r * sqrt((i + 0.4) / o.n),
        w = o.weit * sqrt((i + 0.4) / o.n) * (0.75 + 0.5 * R()),
        l = o.l * (0.8 + 0.35 * R()),
        st = l * (o.stiel ?? 0.45),
        Q = mal(M, reihe(an(cos(a) * r, o.y, sin(a) * r), um.y(PI / 2 - a), um.x(w)));
      rohr(
        G,
        Q,
        [
          [0, -0.004, 0],
          [0, st * 0.5, 0],
          [0, st, 0],
        ],
        t => o.dick * (1 - 0.4 * t),
        5,
        t => hell(mf(lin(o.sc), lin(o.sd || o.sc), t), 0.9 + 0.2 * R())
      );
      if (o.b)
        blatt(G, mal(Q, an(0, st * 0.96, 0)), {
          l: l - st,
          b: o.b * (0.8 + 0.4 * R()),
          n: 5,
          m: 2,
          bogen: 0.45 + 0.5 * R(),
          rinne: 0.35,
          welle: [o.b * 0.09, 2.6],
          k: R() * 6,
          prof: o.prof || (t => pow(sin(PI * clamp(0.06 + 0.88 * pow(t, 0.8), 0, 1)), 0.7)),
          farbe: (t, s) =>
            mf(mf(lin(o.c), lin(o.d), t), lin(o.sc), (1 - glatt(0.04, 0.2, abs(s))) * 0.6 * (1 - 0.5 * t)),
        });
    }
  }
  // a bunch of radishes as one pulls it: eight red bulbs with their white tails, the leaves tied
  def('radieschen', [0.036, 0.05, 130, true, 0.19], (G, M, R) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        r = 0.0245 * sqrt((i + 0.2) / n),
        s = 0.86 + 0.28 * R(),
        Q = mal(M, reihe(an(cos(a) * r, 0.018 + (i % 3) * 0.006, sin(a) * r), um.y(PI / 2 - a), um.x(0.55 * (r / 0.0245)), gross(s))); // prettier-ignore
      dreh(
        G,
        Q,
        [
          [0.0003, -0.034],
          [0.0008, -0.022],
          [0.0021, -0.0125],
          [0.0075, -0.0075],
          [0.0118, 0.001],
          [0.0124, 0.0068],
          [0.0098, 0.0128],
          [0.0048, 0.0162],
          [0, 0.017],
        ],
        11,
        (t, w) =>
          hell(mf(lin('#f3e6e2'), lin('#c81f3c'), glatt(0.24, 0.42, t)), 0.92 + 0.14 * rausch(w * 2, t * 6, 1, i))
      );
    }
    schopf(G, M, R, { n: 15, l: 0.125, r: 0.009, y: 0.034, weit: 0.42, stiel: 0.42, dick: 0.0013, b: 0.028, sc: '#b8848c', sd: '#9db56e', c: '#4d8335', d: '#74a34c' }); // prettier-ignore
    schnurwickel(G, mal(M, an(0, 0.052, 0)), 0.0105, 4);
  });
  // a kohlrabi: a pale ball over the ground, the stubs of its leaves around it, the smallest left on
  def('kohlrabi', [0.043, 0.085, 320], (G, M, R) => {
    const k = R() * 9,
      Q = mal(M, gross(0.92 + 0.16 * R()));
    dreh(
      G,
      Q,
      [
        [0, 0.0005],
        [0.0105, 0],
        [0.0125, 0.006],
        [0.026, 0.0115],
        [0.0385, 0.0255],
        [0.0425, 0.0425],
        [0.0375, 0.0595],
        [0.0245, 0.0715],
        [0.0105, 0.0755],
        [0, 0.076],
      ],
      18,
      (t, a) =>
        hell(
          mf(lin('#a9c57f'), lin('#d3dfb4'), 0.35 + 0.5 * rausch(a * 1.5, t * 4, 1, k)),
          t < 0.12 ? 0.72 : pow(abs(sin(a * 2.5 + t * 8 + k)), 24) > 0.6 ? 1.12 : 1
        )
    );
    // where a leaf was: a stub, cut across
    for (let i = 0; i < 7; i++) {
      const a = i * 2.39996 + k,
        h = 0.03 + (i / 7) * 0.036,
        r = 0.0425 * sqrt(max(0.05, 1 - pow((h - 0.0425) / 0.036, 2))),
        l = 0.007 + 0.008 * R();
      rohr(
        G,
        mal(Q, reihe(an(cos(a) * r * 0.94, h, sin(a) * r * 0.94), um.y(PI / 2 - a), um.x(0.95 - (i / 7) * 0.5))),
        [
          [0, -0.004, 0],
          [0, l * 0.5, 0],
          [0, l, 0],
        ],
        t => 0.0042 - 0.0008 * t,
        6,
        () => lin('#9dbb74'),
        { ende: j => lin(j ? '#e3ebca' : '#9dbb74'), flach: 0.55 }
      );
    }
    schopf(G, Q, R, { n: 5, l: 0.062, r: 0.008, y: 0.074, weit: 0.55, stiel: 0.4, dick: 0.0018, b: 0.022, sc: '#a9c47c', c: '#5b8a5c', d: '#7fa873' }); // prettier-ignore
  });
  // a beetroot, its leaves twisted off a hand's breadth above, the root left on so that it does not bleed
  def('rote-bete', [0.034, 0.09, 180], (G, M, R) => {
    const k = R() * 9,
      s = 0.88 + 0.24 * R(),
      Q = mal(M, gross(s));
    dreh(
      G,
      mal(Q, reihe(an(0, 0.0275, 0))),
      [
        [0.0006, -0.0275],
        [0.0018, -0.0205],
        [0.0062, -0.0135],
        [0.0205, -0.006],
        [0.0315, 0.007],
        [0.0338, 0.0215],
        [0.0288, 0.0355],
        [0.0165, 0.0445],
        [0.008, 0.0475],
        [0, 0.048],
      ],
      16,
      (t, a) =>
        hell(
          mf(lin('#4a1526'), lin('#7a2a3c'), rausch(a * 2, t * 7, 1, k) * 0.8),
          sin(t * 60 + a) > 0.9 ? 1.3 : t > 0.9 ? 0.75 : 1
        ),
      { wo: (a, t) => 1 + 0.03 * sin(a * 3 + k) * sin(PI * t), schief: t => [t < 0.25 ? (0.25 - t) * 0.03 : 0, 0] }
    );
    schopf(G, Q, R, { n: 9, l: 0.042, r: 0.0085, y: 0.0725, weit: 0.4, stiel: 1, dick: 0.0026, b: 0, sc: '#a11f42', sd: '#c23a58' }); // prettier-ignore
  });
  def(
    'spinat',
    [0.05, 0.03, 120, true, 0.19],
    (G, M, R) =>
    blattgemuese({ n: 7, l: 0.17, b: 0.1, sr: 0.0042, stiel: '#93b85f', c: '#2b6126', d: '#47823a', kraus: 0.009, wellen: 2.1 })(G, mal(M, gross(0.62)), R) // prettier-ignore
  );
  // a fig: a purple drop with paler ribs, its neck greenish, the eye below
  def('feige', [0.024, 0.052, 45], (G, M, R) => {
    const k = R() * 9;
    dreh(
      G,
      mal(M, gross(0.9 + 0.2 * R())),
      [
        [0, 0.0022],
        [0.0035, 0.0002],
        [0.0125, 0.0022],
        [0.0205, 0.0092],
        [0.0238, 0.0185],
        [0.0216, 0.0285],
        [0.0146, 0.0375],
        [0.0082, 0.0445],
        [0.0052, 0.0505],
        [0.0044, 0.0565],
        [0, 0.0575],
      ],
      16,
      (t, a) =>
        hell(
          mf(
            mf(lin('#36203a'), lin('#5d3553'), rausch(a * 2, t * 4, 1, k)),
            lin(t > 0.6 ? '#8b9a55' : '#9b6f86'),
            t > 0.6 ? glatt(0.62, 0.95, t) * 0.9 : pow(abs(sin(a * 6 + k)), 14) * 0.5
          ),
          t < 0.1 ? 0.7 : 1
        ),
      { wo: (a, t) => 1 + 0.02 * cos(a * 12) * sin(PI * t), schief: t => [t > 0.6 ? (t - 0.6) * 0.012 : 0, 0] }
    );
  });
  // three chestnuts: a glossy brown shell, flat on one side, pointed, with its pale scar
  def('kastanie', [0.033, 0.024, 40], (G, M, R) => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + R() * 0.5,
        s = 0.9 + 0.2 * R(),
        k = R() * 9;
      dreh(
        G,
        mal(M, reihe(an(cos(a) * 0.0178, 0, sin(a) * 0.0178), um.y(R() * 6), um.x((R() - 0.5) * 0.4), gross(s, s, s))),
        [
          [0, 0.0006],
          [0.0085, 0],
          [0.0128, 0.0028],
          [0.0152, 0.0088],
          [0.0138, 0.0158],
          [0.0078, 0.0212],
          [0.0022, 0.0238],
          [0.0005, 0.0278],
          [0, 0.028],
        ],
        13,
        (t, w) =>
          hell(
            t < 0.2 ? lin('#cbb083') : mf(lin('#4a2210'), lin('#7f4320'), 0.5 + 0.5 * sin(w * 11 + k) * 0.35 + 0.3 * t),
            t > 0.86 ? 1.5 : 1
          ),
        { wo: w => (cos(w - k) > 0.55 ? 1 - 0.3 * (cos(w - k) - 0.55) : 1) }
      );
    }
  });
  def('blutpflaume', [0.0125, 0.026, 12], pflaume(0.0125, 0.026, '#4f1024', '#8d4c62', '#7e1a2e'));
  // ---- the gardens of Sicily (grund/klima/arten_sued.js)
  // a lemon: an egg with a nipple at its end (below, it hangs), the skin full of pores; an orange: a ball, a little flat, with the green star of its stalk
  const ZITRONE = [
    [0, 0],
    [0.0052, 0.0014],
    [0.0082, 0.006],
    [0.0135, 0.0105],
    [0.0225, 0.0185],
    [0.0282, 0.0305],
    [0.0292, 0.042],
    [0.0262, 0.0555],
    [0.0185, 0.0665],
    [0.0095, 0.0722],
    [0.0046, 0.075],
    [0, 0.0752],
  ];
  const agrume = (prof, seg, schale, tief, gruen) => (G, M, R, o) => {
    const k = R() * 9,
      g = 0.92 + 0.16 * R(),
      unreif = o && o.reif !== undefined ? 1 - o.reif : 0;
    dreh(G, mal(M, gross(g)), prof, seg, (t, a) => hell(mf(mf(lin(schale), lin(tief), rausch(a * 2.4, t * 6, 2, k) * 0.55), lin(gruen), min(0.9, unreif + glatt(0.9, 1, t) * 0.5)), t < 0.06 ? 0.84 : 1), { wo: (a, t) => 1 + 0.012 * sin(a * 7 + t * 19 + k) }); // prettier-ignore
    const h = prof[prof.length - 1][1] * g;
    rohr(G, M, [[0, h - 0.001, 0], [0.0012, h + 0.007, 0.001], [0.0036, h + 0.016, 0.002]], 0.0019, 5, () => hell(GRUEN, 0.9)); // prettier-ignore
  };
  def('zitrone', [0.029, 0.075, 120], agrume(ZITRONE, 14, '#efc920', '#e3b31a', '#7f9a34'));
  def('orange', [0.038, 0.07, 190], agrume([[0, 0.0006], [0.012, 0.0008], [0.024, 0.0068], [0.0335, 0.0178], [0.038, 0.0325], [0.0362, 0.0475], [0.028, 0.0615], [0.0155, 0.0692], [0.0048, 0.071], [0, 0.0702]], 15, '#ee8417', '#db6a0e', '#7d8f30')); // prettier-ignore
  // olives: two or three at one stalk, green, turning violet, black
  def('olive', [0.018, 0.026, 9], (G, M, R, o) => {
    const reif = o && o.reif !== undefined ? o.reif : 1,
      n = 2 + floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R(),
        q = [cos(a) * 0.009, 0.001 + 0.006 * R(), sin(a) * 0.009],
        r = 0.0068 * (0.9 + 0.2 * R()),
        ton = reif * (0.55 + 0.6 * R()),
        f = mf(mf(lin('#8a9a4a'), lin('#6a3f52'), min(1, ton * 1.5)), lin('#2a2130'), glatt(0.55, 1, ton));
      dreh(G, mal(M, an(...q)), kugelProf(r, 0.02, 7), 9, t => hell(f, 0.86 + 0.24 * t));
      rohr(G, M, [[q[0], q[1] + 0.0195, q[2]], [q[0] * 0.5, 0.0245, q[2] * 0.5], [0, 0.031, 0]], 0.0007, 3, () => GRUEN); // prettier-ignore
    }
  });
  // a ripe almond: the grey-green furry husk has split, the pale shell shows in the gap
  def('mandel', [0.014, 0.038, 6], (G, M, R) => {
    const k = R() * 9;
    dreh(G, mal(M, gross(1, 1, 0.68)), [[0, 0], [0.0062, 0.0022], [0.0108, 0.0085], [0.0136, 0.0175], [0.0126, 0.0265], [0.0078, 0.034], [0.0028, 0.0378], [0, 0.0384]], 14, (t, a) => (abs(Math.sin((a + 0.2) / 2)) < 0.16 && t > 0.08 && t < 0.9 ? mf(lin('#c79a63'), lin('#e0bd88'), rausch(a * 9, t * 9, 3, k)) : hell(mf(lin('#97a374'), lin('#b9bd94'), rausch(a * 3, t * 5, 1, k)), 0.86 + 0.2 * t)), { wo: a => (abs(Math.sin((a + 0.2) / 2)) < 0.16 ? 0.9 : 1) }); // prettier-ignore
  });
  // a prickly pear: a small barrel, hollow above, with its cushions of bristles in rows – red, orange or yellow
  def('kaktusfeige', [0.026, 0.072, 130], (G, M, R, o) => {
    const k = R() * 9,
      W = [['#b5283a', '#8a1a30'], ['#d8622a', '#b8401e'], ['#e0a52c', '#c8801c']][((o && o.k) ?? floor(R() * 3)) % 3], // prettier-ignore
      prof = [[0, 0], [0.0125, 0.0022], [0.0195, 0.0125], [0.0242, 0.0285], [0.0262, 0.046], [0.0246, 0.0605], [0.0206, 0.0695], [0.0172, 0.0712], [0.01, 0.0662], [0, 0.0648]]; // prettier-ignore
    dreh(G, M, prof, 13, (t, a) =>
      hell(mf(lin(W[0]), lin(W[1]), rausch(a * 2, t * 4, 2, k)), t > 0.86 ? 0.66 : 0.9 + 0.2 * t)
    );
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++) {
        const a = ((i + (j % 2) / 2) / 6) * TAU,
          y = 0.016 + j * 0.0148,
          r = [0.0212, 0.0246, 0.0262, 0.0236][j];
        dreh(G, mal(M, reihe(an(cos(a) * r, y, sin(a) * r), um.y(-a), um.z(-PI / 2))), [[0.0017, -0.0004], [0.0013, 0.0011], [0, 0.0024]], 4, () => lin('#d9c48c')); // prettier-ignore
      }
  });
  def('kuerbis', [0.082, 0.125, 1300], (G, M, R) => {
    const c = lin('#d85f16'),
      s = 0.9 + 0.2 * R();
    dreh(
      G,
      mal(M, gross(s)),
      [
        [0, 0.007],
        [0.022, 0.001],
        [0.048, 0.007],
        [0.072, 0.03],
        [0.082, 0.056],
        [0.078, 0.082],
        [0.06, 0.1],
        [0.036, 0.109],
        [0.016, 0.106],
        [0, 0.102],
      ],
      40,
      (t, a) => hell(mf(c, lin('#ee8a2a'), 0.5 + 0.5 * cos(a * 10)), 0.9 + 0.14 * cos(a * 10)),
      { wo: (a, t) => 1 + 0.045 * (pow(abs(cos(a * 5)), 0.7) - 0.6) * sin(PI * clamp(t * 1.02, 0, 1)) }
    );
    rohr(
      G,
      mal(M, gross(s)),
      kurve(
        [
          [0, 0.1, 0],
          [0.002, 0.115, 0],
          [0.012, 0.133, 0.004],
        ],
        2
      ),
      t => 0.0105 - 0.0045 * sin(PI * t * 0.8),
      7,
      () => lin('#a3945a'),
      { wo: a => 1 + 0.18 * cos(a * 5) }
    );
  });
  // ---------------- blossoms to pick ----------------
  const bluetenkopf = (c, d, r, n) => (G, M, R) => {
    for (let q = 0; q < 2; q++)
      for (let i = 0; i < n; i++)
        blatt(
          G,
          mal(
            M,
            reihe(
              an(0, 0.004 + q * 0.002, 0),
              um.y(((i + q * 0.5) / n) * TAU),
              um.x(PI / 2 - 0.16 - q * 0.22),
              an(0, r * 0.22, 0)
            )
          ),
          {
            l: r * (0.78 - q * 0.1),
            b: r * 0.3,
            n: 2,
            m: 2,
            bogen: 0.2,
            rinne: 0.3,
            prof: t => 0.55 + 0.45 * sin(PI * min(0.86, t)),
            farbe: t => mf(hell(lin(c), 0.75), lin(c), t),
          }
        );
    dreh(
      G,
      mal(M, an(0, 0.002, 0)),
      [
        [r * 0.33, 0],
        [r * 0.31, r * 0.12],
        [r * 0.18, r * 0.2],
        [0, r * 0.2],
      ],
      10,
      (t, a) => hell(lin(d), 0.75 + 0.5 * abs(sin(a * 5 + t * 20)))
    );
  };
  def('ringelblume', [0.026, 0.012, 3], bluetenkopf('#e88a14', '#9a5a18', 0.026, 15));
  def('sonnenblume', [0.075, 0.03, 90], bluetenkopf('#e6a818', '#3d2716', 0.075, 20));

  // ================================================ bunches of herbs ================================================
  // sprigs that spread from where they are tied; hanging they point downwards (the caller turns the bunch over). Dried (0 … 1): grey-green to straw,
  // the leaves curl and shrink, the bunch gets thinner
  const ZWEIG = {
    thymian: {
      n: 24,
      l: [0.12, 0.17],
      weit: 0.42,
      stiel: ['#7a6248', 0.0008],
      c: '#5f7a42',
      d: '#8d9c63',
      tr: '#8a8c68',
      bl: 'winzig',
    },
    rosmarin: {
      n: 11,
      l: [0.17, 0.23],
      weit: 0.34,
      stiel: ['#8a7350', 0.0015],
      c: '#3f5c3b',
      d: '#6f8a62',
      tr: '#737a5a',
      bl: 'nadel',
    },
    salbei: {
      n: 9,
      l: [0.16, 0.21],
      weit: 0.42,
      stiel: ['#9aa07c', 0.0016],
      c: '#7d916a',
      d: '#a5b392',
      tr: '#a3a58c',
      bl: 'oval',
      bb: 0.36,
      bl_l: 0.052,
      paare: 5,
    },
    minze: {
      n: 9,
      l: [0.18, 0.24],
      weit: 0.4,
      stiel: ['#6d5a4a', 0.0015],
      c: '#3f7a36',
      d: '#6ba251',
      tr: '#5f6f48',
      bl: 'oval',
      bb: 0.5,
      bl_l: 0.045,
      paare: 7,
      zahn: 1,
    },
    lavendel: {
      n: 34,
      l: [0.22, 0.29],
      weit: 0.24,
      stiel: ['#8c9a78', 0.0009],
      c: '#6a58a8',
      d: '#8f7fc6',
      tr: '#7d76a0',
      bl: 'aehre',
    },
    liebstoeckel: {
      n: 6,
      l: [0.24, 0.31],
      weit: 0.46,
      stiel: ['#8dab58', 0.0028],
      c: '#3f7431',
      d: '#6c9a48',
      tr: '#6e7448',
      bl: 'fieder',
      o: { paare: 5, breit: 0.34, b: 0.8, zacken: 2.4, von: 0.45 },
    },
    petersilie: {
      n: 13,
      l: [0.15, 0.2],
      weit: 0.55,
      stiel: ['#7fa650', 0.0014],
      c: '#357a2c',
      d: '#5f9f43',
      tr: '#667a45',
      bl: 'fieder',
      o: { paare: 4, breit: 0.3, b: 0.9, zacken: 3.4, von: 0.55, fein: 5 },
    },
    dill: {
      n: 9,
      l: [0.2, 0.28],
      weit: 0.42,
      stiel: ['#7ea455', 0.0013],
      c: '#5c8f45',
      d: '#8fb566',
      tr: '#7f8658',
      bl: 'faden',
    },
    schnittlauch: {
      n: 46,
      l: [0.18, 0.25],
      weit: 0.2,
      stiel: ['#4f8a38', 0.0014],
      c: '#4f8a38',
      d: '#74a852',
      tr: '#8d9a5c',
      bl: 'rohr',
    },
    baerlauch: {
      n: 13,
      l: [0.17, 0.23],
      weit: 0.4,
      stiel: ['#a3c070', 0.0016],
      c: '#3f7f30',
      d: '#66a047',
      tr: '#76854a',
      bl: 'lanze',
    },
    waldmeister: {
      n: 12,
      l: [0.13, 0.17],
      weit: 0.45,
      stiel: ['#6f9350', 0.0009],
      c: '#4f8a3f',
      d: '#79aa56',
      tr: '#6c7a4c',
      bl: 'quirl',
    },
    kapuzinerkresse: {
      n: 9,
      l: [0.12, 0.17],
      weit: 0.7,
      stiel: ['#9dba6a', 0.0015],
      c: '#5f9a48',
      d: '#8cbb66',
      tr: '#7c8a52',
      bl: 'schild',
    },
    basilikum: {
      n: 8,
      l: [0.15, 0.2],
      weit: 0.5,
      stiel: ['#8db35a', 0.0018],
      c: '#3a8428',
      d: '#74b348',
      tr: '#5c663a',
      bl: 'oval',
      bb: 0.64,
      bl_l: 0.052,
      paare: 4,
    },
    oregano: {
      n: 15,
      l: [0.17, 0.23],
      weit: 0.4,
      stiel: ['#8d5d4e', 0.0011],
      c: '#527a3a',
      d: '#7f9f57',
      tr: '#7d825c',
      bl: 'oval',
      bb: 0.62,
      bl_l: 0.019,
      paare: 8,
    },
    ringelblume: {
      n: 9,
      l: [0.17, 0.22],
      weit: 0.42,
      stiel: ['#7f9c56', 0.0018],
      c: '#6f9448',
      d: '#8fae60',
      tr: '#8c8a5a',
      bl: 'korb',
      blc: '#e88a14',
    },
  };
  const DUNKELTROCKEN = lin('#6b5a3c');
  function bund(G, M, R, art, tr = 0, o = {}) {
    const Z = ZWEIG[art];
    if (!Z) return;
    const c0 = mf(lin(Z.c), lin(Z.tr), min(1, tr * 1.05)),
      c1 = mf(lin(Z.d), hell(lin(Z.tr), 1.18), min(1, tr * 1.05)),
      cs = mf(lin(Z.stiel[0]), DUNKELTROCKEN, tr * 0.6),
      eng = 1 - 0.3 * tr,
      kl = 1 - 0.34 * tr,
      n = o.n || Z.n;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + R() * 0.5,
        s = sqrt((i + 0.4) / n),
        w = Z.weit * s * eng * (0.8 + 0.4 * R()),
        l = mix(Z.l[0], Z.l[1], R()) * (1 - 0.12 * s),
        // out of the string's ring: 9 mm wide
        r0 = 0.0075 * s,
        L = kurve(
          [
            [-cos(a) * r0 * 1.4, -0.045 - R() * 0.018, -sin(a) * r0 * 1.4],
            [cos(a) * r0 * 0.6, 0, sin(a) * r0 * 0.6],
            [cos(a) * (r0 + sin(w) * l * 0.42), cos(w * 0.7) * l * 0.5, sin(a) * (r0 + sin(w) * l * 0.42)],
            [
              cos(a) * (r0 + sin(w) * l * (0.95 + 0.12 * tr)),
              cos(w) * l,
              sin(a) * (r0 + sin(w) * l * (0.95 + 0.12 * tr)),
            ],
          ],
          3
        );
      const ort = t => {
          const f = clamp(t, 0, 0.9999) * (L.length - 1),
            j = floor(f),
            u = f - j;
          return [0, 1, 2].map(k => mix(L[j][k], L[j + 1][k], u));
        },
        richt = t => {
          const p = ort(max(0, t - 0.05)),
            q = ort(min(1, t + 0.05)),
            d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
            ll = hypot(...d) || 1;
          return d.map(v => v / ll);
        },
        eig = 0.84 + 0.32 * R();
      if (Z.bl === 'rohr') {
        rohr(
          G,
          M,
          L,
          t => Z.stiel[1] * (1 - 0.6 * t) * kl,
          4,
          t => hell(mf(c0, c1, t), eig)
        );
        continue;
      }
      rohr(
        G,
        M,
        L,
        t => Z.stiel[1] * (1 - 0.45 * t),
        3,
        () => hell(cs, eig)
      );
      const blaettchen = (t, az, ab, ll, bb, extra = {}) =>
        blatt(
          G,
          reihe(M, entlang(ort(t), richt(t)), um.y(az), um.x(ab)),
          Object.assign(
            {
              l: ll * kl,
              b: bb * kl * (1 - 0.35 * tr),
              n: 2,
              m: 2,
              bogen: 0.5 + tr * 1.5,
              rinne: 0.3 + tr * 0.8,
              farbe: (q, e) => hell(mf(c0, c1, 0.35 + 0.5 * q + 0.15 * abs(e)), eig * (0.86 + 0.2 * q)),
            },
            extra
          )
        );
      if (Z.bl === 'winzig')
        for (let j = 0; j < 15; j++)
          blaettchen(
            0.32 + (j / 15) * 0.68,
            j * 1.5708 + i,
            0.95 - j * 0.02,
            0.0085 * (1.15 - 0.4 * (j / 15)),
            0.0042,
            { n: 2, m: 1 }
          );
      else if (Z.bl === 'nadel')
        for (let j = 0; j < 34; j++)
          blaettchen(0.3 + (j / 34) * 0.7, j * 2.39996, 0.8 - 0.35 * (j / 34), 0.024 * (1.1 - 0.4 * (j / 34)), 0.0031, {
            n: 2,
            m: 1,
            bogen: 0.25,
          });
      else if (Z.bl === 'oval') {
        for (let j = 0; j < Z.paare; j++)
          for (const e of [0, PI]) {
            const t = 0.36 + (j / Z.paare) * 0.62,
              ll = Z.bl_l * (1.05 - 0.55 * (j / Z.paare)) * (0.85 + 0.3 * R());
            blaettchen(t, j * 1.5708 + e + R() * 0.3, 0.95 - 0.35 * (j / Z.paare), ll, ll * Z.bb, {
              n: 3,
              bogen: 0.55 + tr * 1.7,
              welle: Z.zahn ? [ll * 0.03, 5] : null,
            });
          }
      } else if (Z.bl === 'quirl')
        for (let j = 0; j < 5; j++)
          for (let e = 0; e < 7; e++)
            blaettchen(0.3 + j * 0.165, (e / 7) * TAU + j * 0.4, 1.35 - j * 0.09, 0.027 * (1 - 0.09 * j), 0.0062, {
              n: 2,
            });
      else if (Z.bl === 'lanze')
        blaettchen(0.42, R() * 6, 0.06, l * 0.62, 0.042, { n: 5, bogen: 0.5 + tr * 1.4, rinne: 0.35 });
      else if (Z.bl === 'schild') {
        const Q = reihe(M, entlang(ort(1), richt(1)), um.x(0.35 + R() * 0.4));
        dreh(
          G,
          Q,
          [
            [0, 0],
            [0.012, 0.0015],
            [0.023 * kl, 0.001 - 0.004 * tr],
          ],
          11,
          (t, g) => hell(mf(hell(c1, 1.3), c0, t), 0.85 + 0.3 * abs(cos(g * 4.5)))
        );
        dreh(
          G,
          Q,
          [
            [0.023 * kl, 0.0008 - 0.004 * tr],
            [0.012, 0.0009],
            [0, -0.0004],
          ],
          11,
          () => hell(c0, 0.8)
        );
        if (i % 3 === 0)
          bluetenkopf('#ec7a12', '#a8330f', 0.02, 5)(G, reihe(M, an(...ort(0.86)), um.x(R() - 0.5), um.y(R() * 6)), R);
      } else if (Z.bl === 'aehre') {
        const t0 = 0.72;
        for (let j = 0; j < 6; j++) {
          const t = t0 + (j / 6) * 0.28,
            q = ort(t);
          dreh(
            G,
            reihe(M, entlang(q, richt(t)), um.y(j + i), gross(1, 1, 0.92)),
            kugelProf(0.0052 * (1.08 - 0.1 * j) * (1 - 0.12 * tr), 0.0112, 3),
            5,
            u => hell(mf(c0, c1, u), eig)
          );
        }
        for (const e of [0, 2.2])
          blaettchen(0.3 + e * 0.05, e + i, 0.5, 0.035, 0.003, {
            n: 2,
            farbe: () => mf(lin('#93a284'), lin('#a09a80'), tr),
          });
      } else if (Z.bl === 'faden') {
        for (let j = 0; j < 7; j++)
          for (const s of [-1, 1]) {
            const t = 0.36 + (j / 7) * 0.6,
              p = ort(t),
              ll = 0.052 * (1.1 - 0.5 * (j / 7)) * kl,
              g = a + s * 1.4 + R() * 0.5;
            for (let q = 0; q < 4; q++) {
              const h = g + (q - 1.5) * 0.5,
                e = [
                  p[0] + cos(h) * ll * 0.8,
                  p[1] + ll * (0.55 + 0.12 * q) * (1 - tr * 0.5),
                  p[2] + sin(h) * ll * 0.8,
                ];
              rohr(
                G,
                M,
                [p, [mix(p[0], e[0], 0.5), mix(p[1], e[1], 0.42), mix(p[2], e[2], 0.5)], e],
                0.0005,
                3,
                () => hell(mf(c0, c1, R()), eig),
                { zu: false }
              );
            }
          }
      } else if (Z.bl === 'fieder') {
        fieder(
          G,
          reihe(M, entlang(ort(0.42), richt(0.5)), um.y(R() * 6)),
          R,
          l * 0.72,
          Object.assign({}, Z.o, {
            c: hexOf(c0),
            d: hexOf(c1),
            stielc: hexOf(cs),
            bogen: 1 + tr * 3,
            breit: Z.o.breit * kl,
            r: Z.stiel[1] * 0.7,
          })
        );
      } else if (Z.bl === 'korb') {
        for (let j = 0; j < 4; j++) blaettchen(0.3 + j * 0.13, j * 2.4 + i, 0.7, 0.05, 0.013, { n: 3 });
        bluetenkopf(
          hexOf(mf(lin(Z.blc), lin('#c08a3a'), tr * 0.7)),
          '#8a5218',
          0.024 * kl,
          13
        )(G, reihe(M, entlang(ort(0.99), richt(1)), um.x(0.2)), R);
      }
    }
    // the string: five turns and two loose ends
    schnurwickel(G, M, 0.0098 * eng + 0.0012, o.schnur ?? 5);
  }
  const hexOf = c =>
    '#' +
    c
      .map(v =>
        clamp(round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * pow(v, 1 / 2.4) - 0.055)), 0, 255)
          .toString(16)
          .padStart(2, '0')
      )
      .join('');
  const GARN = lin('#b99a68');
  function schnurwickel(G, M, r, n) {
    const L = [];
    for (let i = 0; i <= n * 10; i++) {
      const a = (i / 10) * TAU;
      L.push([cos(a) * r, -0.006 + (i / (n * 10)) * 0.012, sin(a) * r]);
    }
    rohr(G, M, L, 0.0013, 4, t => hell(GARN, 0.85 + 0.25 * sin(t * 300)));
    rohr(
      G,
      M,
      kurve(
        [
          [r, 0, 0],
          [r + 0.012, -0.012, 0.004],
          [r + 0.014, -0.034, 0.007],
        ],
        3
      ),
      0.0011,
      3,
      () => GARN
    );
  }
  for (const k of Object.keys(ZWEIG))
    def('bund-' + k, [0.05, 0.055, k === 'lavendel' ? 45 : 35, true, ZWEIG[k].l[1] + 0.06], (G, M, R, o) =>
      bund(G, M, R, k, o.trocken || 0, o)
    );

  // ================================================ the basket and what stands in the kitchen ================================================
  // a willow basket: 42 × 32 cm, stakes and woven rods, a braided rim, a handle over it; the origin on the ground, its middle
  const KORB = { a: 0.2, b: 0.15, h: 0.17, boden: 0.012 };
  const korbR = y => 0.8 + 0.2 * pow(clamp(y / KORB.h, 0, 1), 0.8); // the sides lean out
  def('korb', [0.21, 0.4, 900], (G, M, R) => {
    const { a, b, h } = KORB,
      ns = 22,
      rute = t => mf(lin('#8a5f35'), lin('#b98a52'), t);
    // the floor
    dreh(
      G,
      mal(M, gross(a * 0.79, 1, b * 0.79)),
      [
        [0, 0.013],
        [0.5, 0.0135],
        [1, 0.013],
        [1.02, 0.004],
        [0.96, 0.0005],
        [0, 0.0005],
      ],
      30,
      (t, g) => hell(rute(0.35 + 0.4 * abs(sin(g * 11))), t < 0.45 ? 0.55 + 0.2 * abs(sin(t * 60)) : 0.7)
    );
    // the weave: rods going before one stake and behind the next
    const reihen = 15;
    for (let j = 0; j < reihen; j++) {
      const y = 0.012 + (j / (reihen - 1)) * (h - 0.022),
        f = korbR(y),
        L = [],
        m = ns * 3;
      for (let i = 0; i <= m; i++) {
        const g = (i / m) * TAU,
          w = 0.0042 * cos((ns * g) / 2 + j * PI);
        L.push([cos(g) * (a * f + w), y + 0.0014 * sin(g * 3 + j), sin(g) * (b * f + w)]);
      }
      const ton = R();
      rohr(G, M, L, 0.0056, 4, t => hell(rute(ton * 0.8 + 0.15 * sin(t * 40 + j)), 0.72 + 0.32 * (j / reihen)), {
        zu: false,
      });
    }
    // inside it is dark between the rods
    dreh(
      G,
      mal(M, gross(a, 1, b)),
      [0, 0.35, 0.7, 1].map(t => [korbR(h * t) * 0.975, 0.012 + (h - 0.02) * t]).reverse(),
      30,
      t => hell(lin('#7d5630'), 0.62 - 0.3 * t)
    );
    for (let i = 0; i < ns; i++) {
      const g = (i / ns) * TAU;
      rohr(
        G,
        M,
        [0, 0.33, 0.66, 1].map(t => [cos(g) * a * korbR(h * t), 0.004 + h * t, sin(g) * b * korbR(h * t)]),
        0.0034,
        4,
        () => hell(rute(0.2), 0.7),
        { zu: false }
      );
    }
    // the rim: three rods laid round each other
    for (let q = 0; q < 3; q++) {
      const L = [];
      for (let i = 0; i <= 96; i++) {
        const g = (i / 96) * TAU,
          w = g * 16 + (q / 3) * TAU;
        L.push([cos(g) * (a + cos(w) * 0.0055), h + sin(w) * 0.0055, sin(g) * (b + cos(w) * 0.0055)]);
      }
      rohr(G, M, L, 0.0048, 4, () => rute(0.35 + q * 0.25), { zu: false });
    }
    // the handle: two stout rods, a thinner one wound round them
    const B = t => [cos(PI * t) * (a - 0.002), h - 0.05 + sin(PI * t) * 0.27, 0];
    for (const s of [-1, 1])
      rohr(
        G,
        M,
        Array.from({ length: 19 }, (_, i) => [B(i / 18)[0], B(i / 18)[1], s * 0.0075]),
        0.0072,
        6,
        t => hell(rute(0.45 + 0.2 * s), 0.92 + 0.1 * sin(t * 30))
      );
    rohr(
      G,
      M,
      Array.from({ length: 121 }, (_, i) => {
        const t = 0.16 + (i / 120) * 0.68,
          p = B(t),
          w = i * 0.72,
          n = [cos(PI * t), sin(PI * t)];
        return [p[0] + n[0] * cos(w) * 0.0105, p[1] + n[1] * cos(w) * 0.0105, sin(w) * 0.0165];
      }),
      0.0027,
      4,
      () => rute(0.85),
      { zu: false }
    );
  });

  // ---------------- a jar: 370 ml, its lid with a cloth or bare, what is in it, a label ----------------
  // o.c, o.d: the colours of what is in it, o.stueck: pieces show, o.stoff: a cloth over the lid (its colour)
  const GLAS = { r: 0.0385, h: 0.098 };
  const glasProf = [
    [0, 0.0015],
    [0.034, 0.0006],
    [0.0385, 0.005],
    [0.0385, 0.072],
    [0.036, 0.08],
    [0.0318, 0.0855],
    [0.0318, 0.094],
  ];
  def('glas', [0.039, 0.11, 420], (G, M, R, o) => {
    const c = lin(o.c || '#a8231c'),
      d = lin(o.d || o.c || '#7c1614'),
      k = R() * 9;
    // full to a finger's breadth under the lid
    dreh(
      G,
      M,
      [
        [0, 0.004],
        [0.0335, 0.0042],
        [0.0365, 0.008],
        [0.0365, 0.07],
        [0.0338, 0.0775],
        [0.031, 0.0812],
        [0, 0.0812],
      ],
      22,
      (t, a) => {
        const f = o.stueck ? pow(rausch(a * 3, t * 14, a * 2 + t * 5, k), 2.2) * 1.7 : 0.3 * rausch(a, t * 3, 1, k);
        // light falls through at the edge and near the top
        return hell(mf(c, d, clamp(f, 0, 1)), (t > 0.93 ? 1.25 : 1) * (0.92 + 0.16 * cos(a - 0.8)));
      }
    );
    // the lid
    if (o.stoff) {
      const s = lin(o.stoff);
      dreh(
        G,
        M,
        [
          [0.047, 0.066],
          [0.041, 0.079],
          [0.0355, 0.0888],
          [0.0352, 0.0915],
          [0.0365, 0.096],
          [0.0355, 0.1075],
          [0.03, 0.1105],
          [0, 0.1115],
        ],
        30,
        (t, a) => hell(sin(a * 15) * sin(t * 46) > 0.15 ? s : mf(s, lin('#f3ede0'), 0.82), t < 0.2 ? 0.86 : 1),
        { wo: (a, t) => 1 + (t < 0.32 ? 0.075 * sin(a * 11) * (1 - t * 3) : 0) }
      );
      schnurwickel(G, mal(M, an(0, 0.0905, 0)), 0.0365, 2);
    } else {
      dreh(
        G,
        M,
        [
          [0.0325, 0.0868],
          [0.0352, 0.087],
          [0.0356, 0.0885],
          [0.0356, 0.1005],
          [0.034, 0.1022],
          [0.026, 0.1022],
          [0.0245, 0.1012],
          [0, 0.1012],
        ],
        30,
        (t, a) => hell(lin(o.deckel || '#c9a24a'), t < 0.55 ? 0.85 + 0.25 * abs(sin(a * 15)) : 1.05)
      );
    }
    // the label: cream paper round the front, three lines of writing
    const P = [],
      C = [],
      I = [],
      m = 10;
    for (let j = 0; j <= 6; j++)
      for (let i = 0; i <= m; i++) {
        const a = PI / 2 + (i / m - 0.5) * 1.35;
        P.push([cos(a) * (GLAS.r + 0.0006), 0.022 + (j / 6) * 0.036, sin(a) * (GLAS.r + 0.0006)]);
        const rand = i === 0 || i === m || j === 0 || j === 6,
          schrift = (j === 4 && i > 1 && i < m - 1) || (j === 2 && i > 2 && i < m - 2 && i % 4 !== 1);
        C.push(
          rand
            ? lin(o.stoff || '#8c6a3a')
            : schrift
              ? mf(lin('#4a3a30'), lin('#f1e8d2'), j === 4 ? 0.25 : 0.5)
              : lin('#f1e8d2')
        );
      }
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < m; i++) {
        const a = j * (m + 1) + i;
        I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
      }
    stueck(G, M, P, I, C);
  });
  // the glass itself, for a clear material
  def('glashaut', [0.039, 0.1, 0], (G, M) => dreh(G, M, glasProf, 22, t => hell(lin('#dfeae4'), t < 0.1 ? 1.2 : 1)));

  // rings of an apple on a string: the ring lies in the plane x, y; dried it is brown at the edge, smaller, wavy
  def('apfelring', [0.036, 0.007, 12], (G, M, R, o) => {
    const tr = o.trocken || 0,
      r = 0.036 * (1 - 0.3 * tr),
      k = R() * 9,
      fl = mf(lin('#efe3b4'), lin('#c99f5e'), tr),
      sch = mf(lin('#b8362a'), lin('#7c3a24'), tr),
      we = a => tr * 0.006 * sin(a * 3 + k);
    const Q = mal(M, um.x(PI / 2));
    dreh(
      G,
      Q,
      [
        [0.0095, -0.003],
        [r * 0.55, -0.0033],
        [r * 0.95, -0.003],
        [r, -0.0012],
        [r, 0.0012],
        [r * 0.95, 0.003],
        [r * 0.55, 0.0033],
        [0.0095, 0.003],
        [0.0088, 0],
        [0.0095, -0.003],
      ],
      24,
      (t, a, rr) =>
        rr > r * 0.97
          ? sch
          : hell(mf(fl, lin('#8d6a34'), (rr < 0.012 ? 0.35 : 0) + 0.25 * tr * rausch(a, rr * 60, 1, k)), 1),
      {
        hoch: a => we(a),
      }
    );
  });

  // ---------------- the fire's kitchen ----------------
  const RUSS = lin('#1e1b1a'),
    EISEN = lin('#3a3735');
  // a tripod of three hazel poles 1.85 m long, tied at the top, a chain down the middle
  def('dreibein', [0.75, 1.62, 3000], (G, M, R, o) => {
    const H = 1.55,
      w = 0.72;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5,
        f = [cos(a) * w, 0, sin(a) * w],
        e = [-cos(a) * 0.07 + sin(a) * 0.03, H + 0.1, -sin(a) * 0.07 - cos(a) * 0.03],
        k = R() * 9;
      rohr(
        G,
        M,
        kurve(
          [
            f,
            [mix(f[0], e[0], 0.35) + 0.008, H * 0.37, mix(f[2], e[2], 0.35)],
            [mix(f[0], e[0], 0.7), H * 0.74, mix(f[2], e[2], 0.7) + 0.008],
            e,
          ],
          4
        ),
        t => 0.0185 - 0.006 * t,
        7,
        (t, g) => hell(mf(lin('#6d5339'), lin('#9a7b55'), rausch(g, t * 21, i, k)), sin(t * 70 + k) > 0.97 ? 0.6 : 1),
        { ende: () => lin('#c9a877') }
      );
    }
    // the lashing
    const L = [];
    for (let i = 0; i <= 70; i++)
      L.push([
        cos(i * 0.63) * (0.032 + 0.004 * sin(i * 1.9)),
        H - 0.05 + (i / 70) * 0.07,
        sin(i * 0.63) * (0.032 + 0.004 * cos(i * 2.3)),
      ]);
    rohr(G, M, L, 0.0032, 4, () => GARN);
    // the chain: links by turns, down to the hook
    const u = o.kette ?? 0.62;
    for (let y = H - 0.05, i = 0; y > u + 0.03; y -= 0.0235, i++) {
      const K = Array.from({ length: 11 }, (_, j) => {
        const g = (j / 10) * TAU;
        return [cos(g) * 0.0072, sin(g) * 0.0142, 0];
      });
      rohr(G, reihe(M, an(0, y - 0.012, 0), um.y(i % 2 ? PI / 2 : 0)), K, 0.0019, 4, () => EISEN, { zu: false });
    }
    rohr(
      G,
      M,
      kurve(
        [
          [0, u + 0.045, 0],
          [0, u + 0.02, 0],
          [0.012, u, 0],
          [0, u - 0.013, 0],
          [-0.013, u - 0.002, 0],
        ],
        3
      ),
      0.0032,
      5,
      () => EISEN
    );
  });
  // an enamel pot, 5 l, sooty from below, with a bail; o.c: what is in it (null: empty)
  const TOPF = { r: 0.118, h: 0.135, rand: 0.128 };
  def('topf', [0.13, 0.16, 1500], (G, M, R, o) => {
    const e = lin(o.email || '#31506b'),
      k = R() * 9;
    dreh(
      G,
      M,
      [
        [0, 0.001],
        [0.095, 0],
        [0.11, 0.004],
        [TOPF.r, 0.016],
        [TOPF.r, 0.128],
        [0.1235, 0.1335],
        [0.1265, 0.1355],
        [0.1235, 0.1375],
        [0.1165, 0.135],
        [0.1135, 0.128],
        [0.1135, 0.02],
        [0.105, 0.012],
        [0, 0.011],
      ],
      32,
      (t, a, r, y) => {
        if (r > 0.119 && y > 0.13) return lin('#16202b');
        const innen = r < 0.114 && y > 0.0105 && t > 0.6;
        if (innen) return lin('#d9d8cf');
        const s = glatt(0.115, 0.0, y + 0.03 * rausch(a, y * 40, 1, k));
        return mf(sin(a * 31 + y * 400) * sin(a * 17 - y * 310) > 0.86 ? hell(e, 2.2) : e, RUSS, s);
      }
    );
    for (const s of [-1, 1]) {
      dreh(
        G,
        reihe(M, an(s * 0.1195, 0.115, 0), um.z(PI / 2)),
        [
          [0, -0.003],
          [0.012, -0.003],
          [0.012, 0.003],
          [0, 0.003],
        ],
        10,
        () => hell(e, 0.8)
      );
    }
    rohr(
      G,
      M,
      Array.from({ length: 21 }, (_, i) => {
        const a = (i / 20) * PI;
        return [cos(a) * 0.128, 0.115 + sin(a) * (o.buegel ?? 0.155), 0];
      }),
      0.0024,
      5,
      () => EISEN
    );
    dreh(
      G,
      reihe(M, an(-0.022, 0.115 + (o.buegel ?? 0.155) - 0.0005, 0), um.z(-PI / 2)),
      [
        [0.0005, 0],
        [0.0068, 0.002],
        [0.0075, 0.022],
        [0.0068, 0.042],
        [0.0005, 0.044],
      ],
      9,
      () => lin('#7a5535')
    );
    if (o.c) suppe(G, mal(M, an(0, o.voll ?? 0.098, 0)), R, 0.1128, o);
  });
  // what cooks in it: a surface with pieces coming through
  function suppe(G, M, R, r, o) {
    const c = lin(o.c),
      d = lin(o.d || o.c),
      k = R() * 9;
    dreh(
      G,
      M,
      [
        [0, 0.0015],
        [r * 0.35, 0.001],
        [r * 0.7, 0.0004],
        [r, 0.0012],
      ].reverse(),
      24,
      (t, a, rr) => hell(mf(c, d, rausch(cos(a) * rr * 30, sin(a) * rr * 30, a, k) * 0.7), 0.9 + 0.25 * t),
      { hoch: (a, t) => 0.0012 * sin(a * 3 + t * 9 + k) }
    );
    (o.stuecke || []).forEach((f, j) => {
      for (let i = 0; i < 7; i++) {
        const a = (i + j * 0.37) * 2.39996 + j,
          w = r * 0.86 * sqrt((i + 0.4 + 0.2 * j) / 7.6),
          s = 0.0085 + 0.004 * R();
        dreh(
          G,
          reihe(M, an(cos(a) * w, -0.003 + 0.002 * R(), sin(a) * w), um.y(R() * 6), um.x((R() - 0.5) * 0.9)),
          [
            [0, 0],
            [s * 0.85, 0.0006],
            [s, 0.004],
            [s * 0.8, 0.0085],
            [0, 0.0095],
          ],
          6 + (i % 3),
          () => hell(lin(f), 0.82 + 0.3 * R())
        );
      }
    });
  }
  // slices that fry in a pan or lie on a plate: o.inhalt [[colour, how many, radius]], weit: how far they spread, y0: what they lie on, hauf: heaped
  function bratgut(G, M, R, o, weit, y0, hauf = 0) {
    (o.inhalt || []).forEach(([f, n, s], j) => {
      for (let i = 0; i < n; i++) {
        const a = (i + j * 0.41) * 2.39996 + j * 1.7,
          w = weit * sqrt((i + 0.3) / n),
          q = s * (0.8 + 0.4 * R()),
          b = o.braun ?? 0.6;
        dreh(
          G,
          reihe(
            M,
            an(cos(a) * w, y0 + 0.006 * R() + j * 0.003 + hauf * (1 - w / weit), sin(a) * w),
            um.y(R() * 6),
            um.x((R() - 0.5) * 0.7),
            um.z((R() - 0.5) * 0.5)
          ),
          [
            [0, 0],
            [q * 0.92, 0.0008],
            [q, 0.0045],
            [q * 0.9, 0.008],
            [0, 0.0085],
          ],
          7,
          (t, g) => mf(lin(f), lin('#7a4a1e'), b * (abs(t - 0.5) > 0.3 ? 0.55 : 0.2) * rausch(g * 2, i, t, j + 2))
        );
      }
    });
  }
  // an iron pan, 28 cm, its long handle to +x; o.inhalt: what fries in it
  const PFANNE = { r: 0.132, h: 0.04 };
  def('pfanne', [0.145, 0.05, 2200], (G, M, R, o) => {
    dreh(
      G,
      M,
      [
        [0, 0.0005],
        [0.108, 0],
        [0.122, 0.006],
        [0.14, 0.036],
        [0.1435, 0.0405],
        [0.14, 0.0415],
        [0.135, 0.037],
        [0.118, 0.0095],
        [0.106, 0.0055],
        [0, 0.005],
      ],
      34,
      (t, a, r, y) => hell(mf(RUSS, EISEN, 0.35 + (t > 0.6 ? 0.5 : 0) + 0.2 * rausch(a * 3, r * 60, 1, 3)), 1)
    );
    rohr(
      G,
      M,
      kurve(
        [
          [0.135, 0.03, 0],
          [0.2, 0.05, 0],
          [0.31, 0.082, 0],
          [0.385, 0.093, 0],
        ],
        4
      ),
      t => 0.0095 + 0.004 * sin(PI * t) - 0.002 * t,
      8,
      () => hell(EISEN, 0.9),
      { flach: 0.45 }
    );
    bratgut(G, M, R, o, 0.1, 0.006);
  });
  // a hazel stick with bread dough wound round its peeled end; o.gar 0 … 1: from dough to golden brown. The stick along +y, the dough at its top
  def('stockbrot', [0.03, 1.1, 250], (G, M, R, o) => {
    const g = o.gar ?? 1,
      c = mf(lin('#ecdcb4'), lin('#b8732c'), glatt(0.15, 1, g)),
      d = mf(lin('#e2cd9c'), lin('#6e3a14'), glatt(0.45, 1.25, g));
    rohr(
      G,
      M,
      kurve(
        [
          [0, 0, 0],
          [0.005, 0.4, 0.004],
          [0, 0.8, 0],
          [0.002, 1.1, 0.002],
        ],
        4
      ),
      t => 0.0095 - 0.0035 * t,
      6,
      t => (t > 0.76 ? lin('#e0c998') : hell(lin('#75593c'), 0.9 + 0.2 * sin(t * 60))),
      { ende: () => lin('#d9c08c') }
    );
    const L = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        a = t * TAU * 5;
      L.push([cos(a) * 0.0125, 0.87 + t * 0.2, sin(a) * 0.0125]);
    }
    rohr(
      G,
      M,
      L,
      t => (0.0115 + 0.0035 * g) * pow(sin(PI * clamp(0.05 + 0.9 * t, 0, 1)), 0.35),
      8,
      (t, a) => mf(c, d, clamp(0.5 * rausch(t * 22, a, a * 2, 2) + 0.45 * abs(cos(a)), 0, 1))
    );
  });
  // a potato out of the embers: ash on its skin, cut open
  def('glutkartoffel', [0.03, 0.045, 120], (G, M, R) => {
    const k = R() * 9;
    dreh(
      G,
      mal(M, gross(1.2, 0.95, 1)),
      kugelProf(0.029, 0.046, 10),
      16,
      (t, a) => {
        const auf = t > 0.74 && abs(cos(a)) * (1 - t) < 0.16 && abs(sin(a)) < 0.99;
        return auf ? lin('#efd98e') : mf(lin('#4a3524'), lin('#a89c8c'), pow(rausch(a * 2, t * 9, a, k), 2));
      },
      { wo: (a, t) => 1 + 0.06 * sin(a * 2 + k) - (t > 0.8 ? 0.1 * pow(abs(sin(a)), 3) : 0) }
    );
  });

  // ---------------- the table ----------------
  const KERAMIK = lin('#e4ddcb'),
    RAND = lin('#5b7f8c');
  const tellerProf = [
    [0, 0.004],
    [0.062, 0.0035],
    [0.07, 0],
    [0.076, 0.0005],
    [0.082, 0.006],
    [0.12, 0.0195],
    [0.1235, 0.0215],
    [0.12, 0.0225],
    [0.083, 0.0098],
    [0.072, 0.0068],
    [0, 0.0066],
  ];
  const tellerFarbe = (t, a, r) =>
    r > 0.114 ? RAND : r > 0.098 && r < 0.1 ? RAND : hell(KERAMIK, 0.94 + 0.08 * sin(r * 300));
  def('teller', [0.124, 0.023, 500], (G, M) => dreh(G, M, tellerProf, 36, tellerFarbe));
  def('schuessel', [0.08, 0.06, 380], (G, M, R, o) => {
    dreh(
      G,
      M,
      [
        [0, 0.004],
        [0.034, 0.003],
        [0.036, 0],
        [0.042, 0.0008],
        [0.06, 0.018],
        [0.0745, 0.046],
        [0.0765, 0.0575],
        [0.0745, 0.0595],
        [0.0715, 0.057],
        [0.069, 0.046],
        [0.055, 0.02],
        [0.036, 0.009],
        [0, 0.0075],
      ],
      30,
      (t, a, r, y) => (y > 0.052 ? RAND : hell(KERAMIK, 0.96))
    );
    if (o.c)
      suppe(
        G,
        mal(M, an(0, 0.043 - 0.027 * (o.leer || 0), 0)),
        R,
        0.067 - 0.024 * (o.leer || 0),
        Object.assign({}, o, { stuecke: (o.stuecke || []).slice(0, 4) })
      );
    if (o.kraut && !(o.leer > 0.5))
      for (let i = 0; i < 9; i++)
        blatt(G, reihe(M, an((R() - 0.5) * 0.06, 0.0455, (R() - 0.5) * 0.06), um.y(R() * 6), um.x(PI / 2 - 0.3)), {
          l: 0.013,
          b: 0.008,
          n: 2,
          m: 2,
          bogen: 0.4,
          farbe: () => lin('#3f7f2c'),
        });
  });
  // a wooden cooking spoon along +y: its bowl at the origin, 32 cm
  def('kochloeffel', [0.025, 0.32, 40], (G, M, R) => {
    const h = lin('#c79a63'),
      n = lin('#8a5f38'),
      f = y => hell(mf(n, h, clamp(0.35 + y * 7, 0, 1)), 0.9 + 0.16 * rausch(1, y * 60, 2, 3));
    rohr(
      G,
      M,
      [
        [0, 0.045, 0.004],
        [0, 0.12, 0.001],
        [0.001, 0.22, 0],
        [0, 0.32, 0.001],
      ],
      t => 0.0052 + 0.0016 * t,
      8,
      t => f(0.045 + 0.275 * t)
    );
    // the bowl: a shallow oval, hollow in front
    dreh(
      G,
      reihe(M, an(0, 0.022, 0), um.x(PI / 2), gross(0.72, 1, 1)),
      [
        [0, -0.0065],
        [0.018, -0.004],
        [0.031, 0.002],
        [0.0325, 0.0045],
        [0.0305, 0.0045],
        [0.017, -0.0005],
        [0, -0.0025],
      ],
      20,
      (t, g, r) => hell(n, 0.8 + 0.25 * t)
    );
  });
  // a portion from the pan, heaped on a plate (its own origin: the plate's)
  def('portion', [0.08, 0.04, 200], (G, M, R, o) =>
    bratgut(
      G,
      M,
      R,
      { inhalt: (o.inhalt || []).map(([f, n, q]) => [f, max(1, round(n * (o.rest ?? 1) * 0.7)), q]), braun: 0.8 },
      0.062,
      0.011,
      0.012
    )
  );
  // a spoon of quark with chives
  def('quark', [0.03, 0.02, 60], (G, M, R) => {
    const w = lin('#f3efe4');
    dreh(
      G,
      M,
      [
        [0, 0],
        [0.026, 0.0006],
        [0.03, 0.006],
        [0.021, 0.014],
        [0.008, 0.0195],
        [0, 0.021],
      ],
      16,
      (t, g) => hell(w, 0.92 + 0.12 * rausch(g * 2, t * 4, 1, 3)),
      { wo: (g, t) => 1 + 0.09 * sin(g * 3 + t * 4) }
    );
    for (let i = 0; i < 16; i++) {
      const g = R() * TAU,
        q = 0.024 * sqrt(R());
      rohr(
        G,
        reihe(M, an(cos(g) * q, 0.0185 - q * 0.42, sin(g) * q), um.y(R() * 6), um.z(PI / 2 - 0.2)),
        [
          [0, -0.0022, 0],
          [0, 0.0022, 0],
        ],
        0.0007,
        4,
        () => lin('#4a8a34')
      );
    }
  });
  // a grate on three chains under the tripod, for the pan: its middle at the origin, the chains meet o.auf above it
  def('rost', [0.21, 0.02, 1800], (G, M, R, o) => {
    const e = () => hell(EISEN, 0.8),
      r = 0.205,
      auf = o.auf ?? 0.42;
    rohr(
      G,
      M,
      Array.from({ length: 33 }, (_, i) => [cos((i / 32) * TAU) * r, 0, sin((i / 32) * TAU) * r]),
      0.0048,
      6,
      e
    );
    for (let i = -4; i <= 4; i++) {
      const x = (i / 4.7) * r,
        z = sqrt(max(0, r * r - x * x));
      rohr(
        G,
        M,
        [
          [x, 0.004, -z],
          [x, 0.004, z],
        ],
        0.0032,
        5,
        e
      );
    }
    for (let i = 0; i < 3; i++) {
      const g = (i / 3) * TAU + 0.5;
      rohr(
        G,
        M,
        [
          [cos(g) * r, 0, sin(g) * r],
          [cos(g) * r * 0.5, auf * 0.5, sin(g) * r * 0.5],
          [0, auf, 0],
        ],
        0.0021,
        5,
        t => hell(EISEN, 0.8 + 0.3 * sin(t * 260))
      );
    }
  });
  // a stump to sit on: bark round it, the rings on top
  def('klotz', [0.18, 0.43, 9000], (G, M, R, o) => {
    const k = R() * 9,
      h = o.h || 0.43,
      r = o.r || 0.175,
      rinde = lin('#5d4a38'),
      furche = lin('#2f251c'),
      holzc = lin('#c79f6a');
    dreh(
      G,
      M,
      [
        [0, 0],
        [r * 1.04, 0.002],
        [r * 1.02, h * 0.3],
        [r, h * 0.7],
        [r * 0.99, h - 0.006],
        [r * 0.965, h],
        [r * 0.7, h + 0.0004],
        [r * 0.36, h + 0.0005],
        [0, h + 0.0005],
      ],
      40,
      (t, g, q, y) =>
        q < r * 0.97 && y > h * 0.9
          ? hell(holzc, 0.78 + 0.3 * abs(sin((q / r) * 34 + rausch(g, 1, 2, k) * 3)))
          : mf(furche, rinde, clamp(0.35 + 0.8 * rausch(g * 7, y * 9, 2, k), 0, 1)),
      { wo: (g, t) => 1 + 0.025 * sin(g * 5 + k) + 0.014 * sin(g * 13 + t * 5) }
    );
  });
  // a linen runner along x, o.l × o.b m, two woven stripes at each end
  def('laeufer', [0.5, 0.002, 200], (G, M, R, o) => {
    const l = o.l || 0.96,
      b = o.b || 0.3,
      nx = 48,
      nz = 10,
      P = [],
      C = [],
      I = [],
      g = lin(o.c || '#ece4d2'),
      q = lin(o.d || '#a24a38');
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const x = (i / nx - 0.5) * l,
          e = l / 2 - abs(x);
        P.push([x, 0.0016 + 0.0009 * sin(i * 1.7 + j) * (e < 0.02 ? 0 : 1), (j / nz - 0.5) * b]);
        C.push(hell((e > 0.04 && e < 0.062) || (e > 0.078 && e < 0.09) ? q : g, 0.93 + 0.1 * ((i + j) % 2)));
      }
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const a0 = i * (nz + 1) + j;
        I.push(a0, a0 + 1, a0 + nz + 1, a0 + 1, a0 + nz + 2, a0 + nz + 1);
      }
    stueck(G, M, P, I, C);
  });
  // a candle in a jar, burnt down a little (its flame: gg/gg_ernte_kueche.js)
  def('kerze', [0.024, 0.07, 90], (G, M, R) => {
    dreh(
      G,
      M,
      [
        [0, 0.004],
        [0.0225, 0.004],
        [0.023, 0.01],
        [0.0228, 0.052],
        [0.0215, 0.0555],
        [0.014, 0.0525],
        [0, 0.0515],
      ],
      18,
      () => lin('#f0e6cc')
    );
    rohr(
      G,
      M,
      [
        [0, 0.051, 0],
        [0.0006, 0.06, 0.0004],
      ],
      0.0009,
      4,
      () => lin('#2a2420')
    );
  });
  // a crock of grey stoneware with a flower painted in cobalt, as they stand in the cellars here: for gherkins and cabbage
  def('steintopf', [0.1, 0.233, 3200], (G, M, R) => {
    const grau = lin('#9b988f'),
      blau = lin('#2a4170'),
      k = R() * 9,
      haut = (t, a, r, y) => hell(grau, 0.84 + 0.22 * rausch(a * 4, y * 60, a * 9 + y * 90, k) + 0.1 * sin(y * 30 + 1));
    dreh(
      G,
      M,
      [
        [0, 0.004],
        [0.078, 0],
        [0.084, 0.006],
        [0.0905, 0.034],
        [0.0935, 0.052],
        [0.0955, 0.08],
        [0.096, 0.11],
        [0.0955, 0.14],
        [0.094, 0.165],
        [0.0905, 0.177],
        [0.0925, 0.184],
        [0.0965, 0.19],
        [0.0965, 0.1975],
        [0.0915, 0.1995],
        [0.0885, 0.196],
        [0.088, 0.186],
        [0, 0.185],
      ],
      34,
      haut
    );
    dreh(
      G,
      M,
      [
        [0, 0.19],
        [0.086, 0.1895],
        [0.0872, 0.195],
        [0.083, 0.203],
        [0.05, 0.2085],
        [0.016, 0.21],
        [0.0125, 0.2145],
        [0.0155, 0.222],
        [0.0135, 0.23],
        [0, 0.2325],
      ],
      30,
      (t, a, r, y) => (r > 0.0865 || abs(r - 0.05) < 0.002 ? blau : haut(t, a, r, y))
    );
    // on the wall of the pot: a – round it, y – up; a stroke of the brush lies half in the glaze
    const wand = y => {
        const L = [
          [0, 0.084],
          [0.034, 0.0905],
          [0.052, 0.0935],
          [0.08, 0.0955],
          [0.11, 0.096],
          [0.14, 0.0955],
          [0.165, 0.094],
          [0.2, 0.0905],
        ];
        let i = 1;
        while (i < L.length - 1 && L[i][0] < y) i++;
        return mix(L[i - 1][1], L[i][1], clamp((y - L[i - 1][0]) / (L[i][0] - L[i - 1][0]), 0, 1));
      },
      ort = (u, y) => {
        const r = wand(y) + 0.0002,
          a = PI / 2 - u / 0.096;
        return [cos(a) * r, y, sin(a) * r];
      },
      strich = (L, d) =>
        rohr(
          G,
          M,
          kurve(
            L.map(q => ort(q[0], q[1])),
            3
          ),
          t => (d / 4) * (0.45 + 0.75 * sin(clamp(t, 0.04, 0.96) * PI)),
          6,
          t => hell(blau, 0.85 + 0.35 * sin(t * PI)),
          { flach: 4 }
        );
    // two lines round the pot, above and below
    for (const y of [0.026, 0.158])
      rohr(
        G,
        M,
        Array.from({ length: 41 }, (_, i) => ort((i / 40) * TAU * 0.096, y)),
        0.0005,
        4,
        () => blau,
        { flach: 3 }
      );
    for (const s of [-1, 1]) {
      strich(
        [
          [0, 0.04],
          [s * 0.017, 0.056],
          [s * 0.034, 0.075],
          [s * 0.05, 0.079],
        ],
        0.0021
      );
      for (const [u, y] of [
        [0.02, 0.05],
        [0.036, 0.064],
      ])
        strich(
          [
            [s * u, y + 0.008],
            [s * (u + 0.013), y + 0.001],
            [s * (u + 0.027), y - 0.002],
          ],
          0.0034
        );
      // a bud at the end of each side stem
      for (const w of [-0.5, 0.15, 0.8])
        strich(
          [
            [s * 0.05, 0.079],
            [s * (0.05 + 0.011 * cos(w)), 0.079 + 0.011 * sin(w) + 0.004],
            [s * (0.05 + 0.02 * cos(w)), 0.079 + 0.02 * sin(w) + 0.004],
          ],
          0.0026
        );
    }
    strich(
      [
        [0, 0.036],
        [0.002, 0.06],
        [-0.001, 0.086],
        [0, 0.1],
      ],
      0.0022
    );
    for (let i = 0; i < 7; i++) {
      const w = (i / 7) * TAU + 0.2;
      strich(
        [
          [0.007 * cos(w), 0.112 + 0.007 * sin(w)],
          [0.016 * cos(w - 0.16), 0.112 + 0.016 * sin(w - 0.16)],
          [0.0265 * cos(w), 0.112 + 0.0265 * sin(w)],
        ],
        0.0044
      );
    }
    for (let i = 0; i < 6; i++) {
      const w = i * 1.05;
      strich(
        [
          [0.0028 * cos(w), 0.112 + 0.0028 * sin(w)],
          [0.004 * cos(w + 0.5), 0.112 + 0.004 * sin(w + 0.5)],
        ],
        0.0017
      );
    }
    for (const s of [-1, 1])
      rohr(
        G,
        M,
        kurve(
          [
            [s * 0.0915, 0.146, -0.026],
            [s * 0.108, 0.15, -0.017],
            [s * 0.113, 0.151, 0],
            [s * 0.108, 0.15, 0.017],
            [s * 0.0915, 0.146, 0.026],
          ],
          3
        ),
        0.0072,
        7,
        (t, a) => hell(grau, 0.86 + 0.12 * sin(a)),
        { flach: 1.2 }
      );
  });
  // a ball of twine, its end lying loose
  def('garn', [0.045, 0.07, 100], (G, M, R) => {
    const f = lin('#b99a63'),
      r = 0.0335,
      o = mal(M, an(0, r + 0.0012, 0));
    dreh(G, o, kugelProf(r - 0.0012, 2 * r - 0.0024, 9, -r + 0.0012), 14, () => hell(f, 0.32));
    // layer on layer, each wound another way
    const lagen = [
      [0.3, 0.2, 1.0],
      [1.45, 0.9, 1.012],
      [0.9, 2.3, 1.024],
    ];
    lagen.forEach(([kipp, dr, s], j) => {
      const Q = reihe(o, um.y(dr), um.x(kipp));
      for (let i = 0; i < 11; i++) {
        const v = (i / 10 - 0.5) * 1.5,
          c = cos(v) * r * s,
          y = sin(v) * r * s;
        rohr(
          G,
          Q,
          Array.from({ length: 17 }, (_, m) => {
            const a = (m / 16) * TAU;
            return [cos(a) * c, y + 0.0022 * sin(a * 2 + i), sin(a) * c];
          }),
          0.0014,
          3,
          t => hell(f, 0.82 + 0.3 * abs(sin(t * 60 + i * 2 + j))),
          { zu: false }
        );
      }
    });
    rohr(
      G,
      M,
      kurve(
        [
          [r * 0.92, 0.024, 0.004],
          [r * 1.05, 0.006, 0.01],
          [r * 1.1, 0.0014, 0.022],
          [r * 0.8, 0.0014, 0.036],
          [r * 0.2, 0.0014, 0.034],
          [-r * 0.3, 0.0014, 0.042],
        ],
        4
      ),
      0.0012,
      4,
      t => hell(f, 0.85 + 0.25 * abs(sin(t * 50)))
    );
  });
  // a small bowl of a basket for bread: slices leaning in it
  def('brotkorb', [0.11, 0.07, 500], (G, M, R) => {
    dreh(
      G,
      M,
      [
        [0, 0.003],
        [0.075, 0],
        [0.082, 0.004],
        [0.1, 0.045],
        [0.103, 0.052],
        [0.098, 0.051],
        [0.079, 0.01],
        [0, 0.008],
      ],
      36,
      (t, g, r, y) => hell(lin('#b98d55'), 0.72 + 0.4 * abs(sin(g * 18 + (floor(y * 180) % 2) * 1.6)))
    );
    for (let i = 0; i < 5; i++) {
      const krume = lin('#e3cda0'),
        rinde = lin('#8a5a2c');
      dreh(
        G,
        reihe(
          M,
          an(-0.046 + i * 0.021, 0.051, (i % 2) * 0.008 - 0.004),
          um.z(0.5 + 0.04 * i),
          um.x(PI / 2),
          gross(0.86, 1, 0.7)
        ),
        [
          [0, 0],
          [0.05, 0],
          [0.053, 0.004],
          [0.053, 0.009],
          [0.05, 0.0125],
          [0, 0.0125],
        ],
        20,
        (t, g, r) =>
          r > 0.0485 ? hell(rinde, 0.8 + 0.3 * R()) : hell(krume, 0.88 + 0.2 * rausch(g * 6, r * 200, i, 2))
      );
    }
  });
  def('becher', [0.042, 0.09, 300], (G, M, R, o) => {
    dreh(
      G,
      M,
      [
        [0, 0.002],
        [0.033, 0],
        [0.037, 0.004],
        [0.0385, 0.03],
        [0.0395, 0.08],
        [0.041, 0.0875],
        [0.0385, 0.089],
        [0.0365, 0.082],
        [0.0355, 0.03],
        [0.034, 0.008],
        [0, 0.007],
      ],
      26,
      (t, a, r, y) => (y > 0.082 ? RAND : hell(KERAMIK, 0.96))
    );
    rohr(
      G,
      M,
      kurve(
        [
          [0.038, 0.068, 0],
          [0.058, 0.07, 0],
          [0.066, 0.046, 0],
          [0.056, 0.024, 0],
          [0.037, 0.022, 0],
        ],
        3
      ),
      0.0052,
      7,
      () => KERAMIK,
      { flach: 0.7 }
    );
    if (!o.leer)
      dreh(
        G,
        mal(M, an(0, 0.077, 0)),
        [
          [0.0363, 0],
          [0.02, 0.0004],
          [0, 0.0005],
        ],
        22,
        (t, a) => hell(lin(o.c || '#a07a2c'), 0.85 + 0.3 * t)
      );
  });
  def('kanne', [0.1, 0.16, 700], (G, M, R, o) => {
    const e = lin(o.email || '#e6e0d2');
    dreh(
      G,
      M,
      [
        [0, 0.002],
        [0.055, 0],
        [0.068, 0.012],
        [0.074, 0.045],
        [0.066, 0.088],
        [0.047, 0.113],
        [0.043, 0.12],
        [0.0445, 0.1235],
        [0.041, 0.1245],
        [0.02, 0.1335],
        [0.0065, 0.1375],
        [0.005, 0.1425],
        [0.0095, 0.149],
        [0.006, 0.156],
        [0, 0.157],
      ],
      28,
      (t, a, r, y) => (y > 0.118 && y < 0.125 ? RAND : hell(e, 0.96))
    );
    rohr(
      G,
      M,
      kurve(
        [
          [0.066, 0.04, 0],
          [0.098, 0.062, 0],
          [0.114, 0.102, 0],
          [0.132, 0.118, 0],
        ],
        4
      ),
      t => 0.0165 - 0.0095 * t,
      10,
      () => e,
      { zu: false }
    );
    rohr(
      G,
      M,
      kurve(
        [
          [-0.06, 0.096, 0],
          [-0.1, 0.104, 0],
          [-0.112, 0.066, 0],
          [-0.07, 0.03, 0],
        ],
        4
      ),
      0.0062,
      7,
      () => e,
      { flach: 0.7 }
    );
  });
  const holz = (t, g, k = 1) => hell(mf(lin('#a9783f'), lin('#cfa066'), rausch(g, t * 13, 1, k)), 1);
  def('loeffel', [0.012, 0.012, 60, true, 0.2], (G, M, R, o) => {
    const c = o.holz ? null : lin('#9b9a96'),
      f = (t, g) => c || holz(t, g);
    rohr(
      G,
      mal(M, um.x(PI / 2)),
      kurve(
        [
          [0, -0.1, -0.004],
          [0, -0.02, -0.0065],
          [0, 0.05, -0.004],
        ],
        3
      ),
      t => 0.0042 - 0.0012 * t,
      6,
      f,
      { flach: 0.6 }
    );
    dreh(
      G,
      reihe(M, an(0, 0.0035, 0.068), gross(0.72, 1, 1)),
      [
        [0, 0],
        [0.012, 0.0008],
        [0.02, 0.0048],
        [0.0225, 0.0082],
        [0.02, 0.0076],
        [0.012, 0.0036],
        [0, 0.0026],
      ],
      16,
      f
    );
  });
  def('messer', [0.012, 0.018, 90, true, 0.2], (G, M) => {
    const Q = mal(M, um.x(PI / 2));
    rohr(
      G,
      Q,
      kurve(
        [
          [0, -0.1, -0.008],
          [0, -0.05, -0.0085],
          [0, 0.0, -0.008],
        ],
        3
      ),
      t => 0.0088 - 0.0015 * sin(PI * t),
      8,
      (t, g) => hell(holz(t, g, 4), 0.62),
      { flach: 0.62 }
    );
    const P = [
        [-0.0008, 0, -0.016],
        [0.0008, 0, -0.016],
        [0, 0, 0.0],
        [-0.0007, 0.06, -0.0145],
        [0.0007, 0.06, -0.0145],
        [0, 0.055, 0.0008],
        [0, 0.095, -0.012],
      ],
      s = lin('#b9bcbc');
    stueck(
      G,
      Q,
      P.concat(P),
      [0, 3, 2, 2, 3, 5, 3, 6, 5, 7 + 1, 7 + 2, 7 + 4, 7 + 2, 7 + 5, 7 + 4, 7 + 4, 7 + 5, 7 + 6],
      P.concat(P).map((p, i) => hell(s, i % 7 === 2 || i % 7 === 5 ? 1.35 : 0.9))
    );
  });
  // garden scissors: two blades crossing; o.auf: how far open (rad)
  def('schere', [0.03, 0.02, 200, true, 0.19], (G, M, R, o) => {
    const w = o.auf ?? 0.25,
      st = lin('#a9adae'),
      gr = lin('#a8332a');
    for (const s of [-1, 1]) {
      const Q = reihe(M, an(0, 0.006 + s * 0.0014, 0), um.y(s * w * 0.5));
      const P = [
        [-0.0045, 0.0012, 0],
        [0.0045, 0.0012, 0],
        [s * 0.001, 0.0012, 0.072],
        [-0.0045, -0.0012, 0],
        [0.0045, -0.0012, 0],
        [s * 0.001, -0.0012, 0.072],
      ];
      stueck(
        G,
        Q,
        P,
        [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4],
        P.map((p, i) => hell(st, i % 3 === 2 ? 1.3 : 1))
      );
      rohr(
        G,
        Q,
        kurve(
          [
            [0, 0, 0.004],
            [-s * 0.01, 0, -0.022],
            [-s * 0.021, 0, -0.062],
            [-s * 0.012, 0, -0.105],
          ],
          4
        ),
        t => 0.004 + 0.0032 * sin(PI * min(1, t * 1.2)),
        7,
        () => gr,
        { flach: 0.8 }
      );
    }
    dreh(
      G,
      mal(M, an(0, 0.004, 0)),
      [
        [0.0045, 0],
        [0.0045, 0.005],
        [0, 0.0056],
      ],
      8,
      () => hell(st, 0.7)
    );
  });
  def('brett', [0.13, 0.02, 700], (G, M) => {
    // a small end-grain board: squares of light and dark wood
    const nx = 8,
      nz = 5,
      s = 0.032,
      P = [],
      I = [],
      C = [];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = (i - nx / 2) * s,
          z = (j - nz / 2) * s,
          c = hell((i + j) % 2 ? lin('#c79a62') : lin('#8d5f35'), 0.9 + 0.2 * abs(sin(i * 5 + j * 3))),
          v = P.length;
        P.push([x, 0.02, z], [x + s, 0.02, z], [x + s, 0.02, z + s], [x, 0.02, z + s]);
        C.push(c, c, c, c);
        I.push(v, v + 2, v + 1, v, v + 3, v + 2);
      }
    stueck(G, M, P, I, C);
    const X = (nx / 2) * s,
      Z = (nz / 2) * s;
    for (const [a, b] of [
      [
        [-X, -Z],
        [X, -Z],
      ],
      [
        [X, -Z],
        [X, Z],
      ],
      [
        [X, Z],
        [-X, Z],
      ],
      [
        [-X, Z],
        [-X, -Z],
      ],
    ]) {
      const c = lin('#9a6d3f');
      stueck(
        G,
        M,
        [
          [a[0], 0, a[1]],
          [b[0], 0, b[1]],
          [b[0], 0.02, b[1]],
          [a[0], 0.02, a[1]],
        ],
        [0, 3, 1, 1, 3, 2],
        [hell(c, 0.7), hell(c, 0.7), c, c]
      );
    }
  });
  // a string from a to b that sags; for the caller with its own points
  function schnur(G, M, a, b, durch, o = {}) {
    const L = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      return [mix(a[0], b[0], t), mix(a[1], b[1], t) - durch * 4 * t * (1 - t), mix(a[2], b[2], t)];
    });
    rohr(G, M, L, o.r || 0.0016, 4, t => hell(GARN, 0.85 + 0.2 * sin(t * 200)));
    return t => {
      const f = clamp(t, 0, 0.9999) * 16,
        j = floor(f);
      return [0, 1, 2].map(k => mix(L[j][k], L[j + 1][k], f - j));
    };
  }

  // ================================================ for the caller ================================================
  function setz(G, name, M, o = {}) {
    const f = D[name];
    if (!f) return false;
    f(G, M || EIN, zufall((o.k | 0) * 7919 + 13), o);
    return true;
  }
  function ding(name, o = {}) {
    const G = neu();
    setz(G, name, o.lage ? lage(o.lage) : EIN, o);
    return fertig(G);
  }
  // ---------------- things lying in a vessel: a small landscape of heights, each piece goes where it is lowest ----------------
  // form: { a, b: half length and breadth (an ellipse) or eckig, h: how high its rim stands, boden }; liste: [{ ding, k }] → [{ ding, k, x, y, z, dreh, kipp, roll }]
  function packe(liste, form) {
    const R = zufall(form.k || 5),
      N = 18,
      H = Array.from({ length: N * N }, () => form.boden || 0),
      zx = i => (((i + 0.5) / N) * 2 - 1) * form.a,
      zz = j => (((j + 0.5) / N) * 2 - 1) * form.b,
      drin = (x, z, r) =>
        form.eckig
          ? abs(x) + r <= form.a && abs(z) + r <= form.b
          : hypot(x / max(0.01, form.a - r), z / max(0.01, form.b - r)) <= 1,
      out = [];
    for (const e of liste) {
      const m = M_[e.ding];
      if (!m) continue;
      const lang = m.liegt && m.l > m.r * 2.2,
        dick = m.liegt ? min(m.r * 2, m.h) : m.h,
        // a long thing lies along the vessel, more or less
        w = lang ? (R() - 0.5) * 1.1 + (R() < 0.5 ? PI : 0) + PI / 2 : R() * TAU,
        rx = lang ? max(m.r, (m.l / 2) * abs(sin(w)) * 0.72) : m.r,
        rz = lang ? max(m.r, (m.l / 2) * abs(cos(w)) * 0.72) : m.r,
        // very long things lie across the rim, their ends beyond it
        ueber = !form.eckig && lang && m.l > form.a * 1.62,
        rr = min(min(form.a, form.b) * 0.86, lang ? m.l * (ueber ? 0.3 : 0.5) : m.r);
      let best = null;
      for (let q = 0; q < 26; q++) {
        const a = R() * TAU,
          s = sqrt(R()),
          x = cos(a) * s * max(0, form.a - rr),
          z = sin(a) * s * max(0, form.b - rr);
        if (!drin(x, z, rr * 0.9)) continue;
        let h = 0,
          su = 0,
          n = 0;
        for (let i = 0; i < N; i++)
          for (let j = 0; j < N; j++) {
            const dx = (zx(i) - x) / rx,
              dz = (zz(j) - z) / rz;
            if (dx * dx + dz * dz <= 1) {
              h = max(h, H[i * N + j]);
              su += H[i * N + j];
              n++;
            }
          }
        // it does not balance on the one highest point below it: it settles between the others
        if (n) h = 0.42 * h + (0.58 * su) / n;
        if (!n)
          h =
            H[
              clamp(floor(((x / form.a + 1) / 2) * N), 0, N - 1) * N +
                clamp(floor(((z / form.b + 1) / 2) * N), 0, N - 1)
            ];
        if (ueber) h = max(h, form.h - dick * 0.6);
        // a vessel is narrower at its foot
        const eng = form.eckig ? 1 : 0.62 + 0.38 * clamp(h / form.h, 0, 1),
          zu =
            form.eckig || ueber
              ? 0
              : max(0, hypot(x / max(0.01, form.a * eng - rr * 0.8), z / max(0.01, form.b * eng - rr * 0.8)) - 1),
          wert = h + 0.012 * s + zu * 0.3;
        if (!best || wert < best.wert) best = { x, z, h, wert };
      }
      if (!best) best = { x: 0, z: 0, h: H[floor(N / 2) * N + floor(N / 2)] };
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const dx = (zx(i) - best.x) / rx,
            dz = (zz(j) - best.z) / rz,
            d2 = dx * dx + dz * dz;
          if (d2 <= 1) H[i * N + j] = max(H[i * N + j], best.h + dick * 0.86 * sqrt(1 - d2 * 0.75));
        }
      out.push({
        ding: e.ding,
        k: e.k | 0,
        x: best.x,
        // sunk a little into what lies below: round things nestle
        y: max(form.boden || 0, best.h - dick * 0.1),
        z: best.z,
        dreh: w,
        // upright fruits lean a little; long things lie
        kipp: m.liegt ? PI / 2 : (R() - 0.5) * 0.7,
        roll: m.liegt ? 0 : (R() - 0.5) * 0.7,
        liegt: m.liegt,
        halb: m.liegt ? min(m.r, m.h / 2) : 0,
        lang: m.l,
      });
    }
    out.hoehe = max(...H);
    return out;
  }
  // the placing of a packed piece: one that lies goes by its middle
  const platzM = (e, st = 1) => {
    if (!e.liegt) return reihe(an(e.x, e.y, e.z), um.y(e.dreh), um.x(e.kipp), um.z(e.roll), gross(st));
    return e.aufrecht
      ? EIN
      : reihe(an(e.x, e.y + e.halb, e.z), um.y(e.dreh), um.x(PI / 2), an(0, -e.lang / 2, 0), gross(st));
  };
  // those that lie by themselves already (built lying): no turn
  const LIEGT_SCHON = new Set([
    'tomatenzweig',
    'mangold',
    'gruenkohl',
    'rhabarber',
    'bohne',
    'erbse',
    'zucchini',
    'gurke',
    'spinat',
    'salatblatt',
    'loeffel',
    'messer',
    'schere',
  ]);
  const stell = e => (LIEGT_SCHON.has(e.ding) ? reihe(an(e.x, e.y, e.z), um.y(e.dreh + PI / 2)) : platzM(e));
  const NAMEN = Object.keys(D);
  return {
    NAMEN,
    MASS: M_,
    KORB,
    GLAS,
    TOPF,
    PFANNE,
    KRAEUTER: Object.keys(ZWEIG),
    LIEGT_SCHON,
    neu,
    fertig,
    setz,
    ding,
    packe,
    stell,
    lage,
    mal,
    an,
    um,
    gross,
    reihe,
    entlang,
    pkt,
    schnur,
    rohr,
    kurve,
    dreh,
    kugelProf,
    blatt,
    lin,
    mf,
    hell,
    zufall,
    glatt,
    clamp,
    atan2,
    // natur-korb: what the dishes are made with (gp_teller_form.js)
    def,
    stueck,
    rausch,
    suppe,
  };
})();
