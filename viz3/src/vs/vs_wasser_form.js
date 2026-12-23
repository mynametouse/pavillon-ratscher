// ===================== natur-wasser: shapes for pumps, vessels, filters, pipes (VSWFORM, pure, imports nothing) =====================
// The kit of gbau/gb_bau.js knows boxes, straight pipes and balls; a pump has a turned body, a bent spout and a gauge with a needle. Here are the
// shapes for that. A part made here is a part like any other: { t: 'stein', vsw: { … }, m, a: its box } – whoever does not know `vsw` sees its
// box (plan, booklet, laws of the work plan), gbau/gb_3d.js geoOf asks VSWFORM.netz(p) for the triangles.
// All of them share one material: the colour is a cell of one small picture (FARBE; vs_wasser_bild.js paints it with roughness and metal of
// each cell), so a whole device is one draw call. Faces with a picture – a gauge, a sign, a label – take a piece of the same picture (BILD).
//   const F = VSWFORM.kit(K)
//   F.kasten(farbe, x0, x1, y0, y1, z0, z1, r = 0.004)   a box with softened edges (r = 0: sharp)
//   F.dreh(farbe, c, profil, x)                          turned about an axis through c: profil [[r, z, 1?] …] from below; 1: a sharp edge
//                                                        x: { ax: 'x'|'y'|'z' | [x, y, z], seg }
//   F.rohr(farbe, punkte, r, x)                          a pipe along points, its bends rounded   x: { biege, seg, zu }
//   F.ring(farbe, c, R, r, x)                            a torus (hand wheel, hoop)   x: { ax }
//   F.bild(name, c, w, h, x)                             a picture facing out   x: { n: 'v'|'h'|'l'|'r'|'o', kipp }
//   F.m = 'vsw_klar'                                     … the parts after it in another material ('vsw', 'vsw_klar', 'vsw_nass')
export const VSWFORM = (() => {
  // colours: [hex, roughness, metal]
  const FARBE = {
    guss: [0x2c4a37, 0.62, 0.25],
    gusshell: [0x3d6249, 0.55, 0.25],
    schwarz: [0x1b1c1e, 0.5, 0.05],
    gummi: [0x141414, 0.85, 0], // prettier-ignore
    pe: [0x17181a, 0.42, 0],
    peblau: [0x2467b4, 0.45, 0],
    blau: [0x2f6fb5, 0.4, 0.05],
    dunkelblau: [0x1d3f73, 0.38, 0.1], // prettier-ignore
    messing: [0xc09a4a, 0.32, 0.9],
    kupfer: [0xb8714a, 0.3, 0.9],
    edelstahl: [0xc3c8cb, 0.28, 0.9],
    matt: [0xa9afb2, 0.5, 0.85], // prettier-ignore
    chrom: [0xdfe3e6, 0.12, 1],
    zink: [0x9aa1a4, 0.5, 0.6],
    rost: [0x7a4a2c, 0.95, 0.1],
    stahl: [0x6d7276, 0.5, 0.7], // prettier-ignore
    weiss: [0xf1f1ec, 0.38, 0],
    creme: [0xe7e0cf, 0.6, 0],
    grau: [0x8b9094, 0.6, 0],
    anthrazit: [0x3a3e42, 0.55, 0.05], // prettier-ignore
    rot: [0xc2352a, 0.42, 0],
    gelb: [0xe9bd2a, 0.45, 0],
    orange: [0xe0762a, 0.45, 0],
    gruen: [0x3f8a4c, 0.5, 0], // prettier-ignore
    hellblau: [0x8fc0e2, 0.4, 0],
    kerze: [0xf4efe2, 0.95, 0],
    kohle: [0x222222, 0.98, 0],
    harz: [0xa8733a, 0.9, 0], // prettier-ignore
    tuerkis: [0x2a9a9a, 0.4, 0],
    emaille: [0xf4f3ec, 0.16, 0],
    braun: [0x6a4a32, 0.8, 0],
    tank: [0x2f3b34, 0.65, 0], // prettier-ignore
    sand: [0xcdb98c, 0.98, 0],
    stein: [0x9c958a, 0.95, 0],
    beton: [0xa6a39b, 0.95, 0],
    erde: [0x5a4636, 1, 0], // prettier-ignore
    leuchtblau: [0x6fb4ff, 0.3, 0],
    leuchtgruen: [0x5fe08a, 0.3, 0],
    faser: [0xe9f0f2, 0.7, 0],
    ocker: [0xb98a3e, 0.8, 0], // prettier-ignore
    schilf: [0x8a9a4e, 0.9, 0],
    schilfalt: [0xb7a468, 0.95, 0],
    kolben: [0x7a5f45, 0.98, 0],
    halmgruen: [0x5f8a3c, 0.85, 0], // prettier-ignore
  };
  const N = 512, // the picture's edge; the colours: cells of 32 px from the top, 16 in a row
    KEYS = Object.keys(FARBE);
  const zelle = f => {
    const i = Math.max(0, KEYS.indexOf(f));
    return [((i % 16) * 32 + 16) / N, 1 - (Math.floor(i / 16) * 32 + 16) / N];
  };
  // pictures: [x, y, w, h] in px from the top left
  const BILD = {
    druck: [0, 128, 128, 128],
    kalt: [128, 128, 64, 64],
    warm: [192, 128, 64, 64],
    keintrink: [256, 128, 128, 96],
    trink: [384, 128, 128, 96],
    uhr: [128, 192, 128, 64],
    uv: [256, 224, 128, 64],
    steuer: [384, 224, 128, 64],
    pfeil: [0, 256, 128, 32],
    skala: [0, 288, 32, 160],
    'l-sieb': [32, 288, 96, 48],
    'l-eisen': [128, 288, 96, 48],
    'l-fein': [224, 288, 96, 48],
    'l-kohle': [320, 288, 96, 48],
    'l-uf': [416, 288, 96, 48],
    'l-uv': [32, 336, 96, 48],
    'l-osmose': [128, 336, 96, 48],
    'l-winter': [224, 336, 96, 48],
    'l-probe': [320, 336, 96, 48],
    thermo: [416, 336, 64, 64],
    herz: [32, 384, 64, 64],
    deckel: [128, 384, 128, 128],
    gitter: [256, 384, 128, 128],
    feuchte: [384, 400, 64, 64],
  };

  // ---------------- a bag of triangles ----------------
  const beutel = () => ({ pos: [], nor: [], uv: [] });
  const tri = (B, a, b, c, na, nb, nc, u) => {
    B.pos.push(...a, ...b, ...c);
    B.nor.push(...na, ...nb, ...nc);
    B.uv.push(...u[0], ...u[1], ...u[2]);
  };
  const viereck = (B, a, b, c, d, na, nb, nc, nd, u) => {
    tri(B, a, b, c, na, nb, nc, [u, u, u]);
    tri(B, a, c, d, na, nc, nd, [u, u, u]);
  };
  const plus = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
    minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    eins = a => {
      const l = Math.hypot(...a) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // two vectors across an axis, right-handed: u × v = axis
  const quer = w => {
    const h = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1],
      u = eins(kreuz(h, w));
    return [u, kreuz(w, u)];
  };
  const achse = a => (Array.isArray(a) ? eins(a) : a === 'x' ? [1, 0, 0] : a === 'y' ? [0, 1, 0] : [0, 0, 1]);

  // ---------------- the shapes ----------------
  function kasten(B, v) {
    const [x0, x1, y0, y1, z0, z1] = v.q,
      c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
      h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2],
      r = Math.min(v.r, h[0] * 0.98, h[1] * 0.98, h[2] * 0.98),
      u = zelle(v.f);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3,
        k = (i + 2) % 3,
        gj = r > 0 ? [-h[j], -h[j] + r, h[j] - r, h[j]] : [-h[j], h[j]],
        gk = r > 0 ? [-h[k], -h[k] + r, h[k] - r, h[k]] : [-h[k], h[k]];
      for (const s of [-1, 1]) {
        const ecke = (a, b) => {
          const p = [0, 0, 0],
            n = [0, 0, 0];
          p[i] = s * h[i];
          p[j] = gj[a];
          p[k] = gk[b];
          if (!(r > 0)) {
            n[i] = s;
            return [plus(c, p), n];
          }
          const e = p.map((q, m) => Math.max(-h[m] + r, Math.min(h[m] - r, q))),
            d = eins(minus(p, e));
          return [plus(plus(c, e), d, r), d];
        };
        for (let a = 0; a + 1 < gj.length; a++)
          for (let b = 0; b + 1 < gk.length; b++) {
            // (the corner cells meet in the corner's middle: without them the box would have holes of a millimetre)
            const E = [ecke(a, b), ecke(a + 1, b), ecke(a + 1, b + 1), ecke(a, b + 1)],
              O = s > 0 ? E : [E[0], E[3], E[2], E[1]];
            viereck(B, ...O.map(e => e[0]), ...O.map(e => e[1]), u);
          }
      }
    }
  }
  function dreh(B, v) {
    const w = achse(v.ax),
      [e1, e2] = quer(w),
      P = v.p,
      n = v.seg,
      u = zelle(v.f),
      ST = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const dr = P[i + 1][0] - P[i][0],
        dz = P[i + 1][1] - P[i][1],
        l = Math.hypot(dr, dz) || 1;
      ST.push([dz / l, -dr / l]);
    }
    // a normal for each end of each stretch: the mean at a soft corner, its own at a sharp one
    const nn = (i, e) => {
      const k = i + e,
        a = ST[i],
        b = ST[e ? i + 1 : i - 1];
      if (!b || P[k][2] || a[0] * b[0] + a[1] * b[1] < 0.55) return a;
      const s = [a[0] + b[0], a[1] + b[1]],
        l = Math.hypot(...s) || 1;
      return [s[0] / l, s[1] / l];
    };
    for (let i = 0; i + 1 < P.length; i++) {
      const [r0, z0] = P[i],
        [r1, z1] = P[i + 1],
        n0 = nn(i, 0),
        n1 = nn(i, 1);
      if (Math.hypot(r1 - r0, z1 - z0) < 1e-6) continue;
      for (let k = 0; k < n; k++) {
        const D = [k, k + 1].map(q => {
            const t = (q / n) * 2 * Math.PI;
            return plus(
              e1.map(x => x * Math.cos(t)),
              e2,
              Math.sin(t)
            );
          }),
          pt = (r, z, d) => plus(plus(v.c, w, z), d, r),
          no = (q, d) =>
            eins(
              plus(
                d.map(x => x * q[0]),
                w,
                q[1]
              )
            ),
          a = pt(r0, z0, D[0]),
          b = pt(r0, z0, D[1]),
          c = pt(r1, z1, D[1]),
          d = pt(r1, z1, D[0]);
        if (r0 > 1e-6) tri(B, a, b, c, no(n0, D[0]), no(n0, D[1]), no(n1, D[1]), [u, u, u]);
        if (r1 > 1e-6) tri(B, a, c, d, no(n0, D[0]), no(n1, D[1]), no(n1, D[0]), [u, u, u]);
      }
    }
  }
  // the points of a way with its corners rounded by the radius R
  function weg(P, R) {
    const L = [P[0]];
    for (let i = 1; i + 1 < P.length; i++) {
      const a = minus(P[i - 1], P[i]),
        b = minus(P[i + 1], P[i]),
        la = Math.hypot(...a),
        lb = Math.hypot(...b),
        ea = eins(a),
        eb = eins(b),
        cos = Math.max(-1, Math.min(1, punkt(ea, eb))),
        w = Math.acos(cos);
      if (w > 3.05 || la < 1e-6 || lb < 1e-6) {
        L.push(P[i]);
        continue;
      }
      const t = Math.min(R / Math.tan(w / 2), la * 0.48, lb * 0.48),
        s = plus(P[i], ea, t),
        e = plus(P[i], eb, t),
        m = Math.max(2, Math.ceil((Math.PI - w) / 0.35));
      for (let k = 0; k <= m; k++) {
        const q = k / m;
        L.push([0, 1, 2].map(c => (1 - q) ** 2 * s[c] + 2 * q * (1 - q) * P[i][c] + q * q * e[c]));
      }
    }
    L.push(P[P.length - 1]);
    return L.filter((p, i) => !i || Math.hypot(...minus(p, L[i - 1])) > 1e-5);
  }
  function rohr(B, v) {
    const L = weg(v.p, v.biege),
      n = v.seg,
      u = zelle(v.f),
      T = L.map((p, i) => eins(minus(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)]))),
      R = [];
    let [e1] = quer(T[0]);
    L.forEach((p, i) => {
      e1 = eins(plus(e1, T[i], -punkt(e1, T[i])));
      const e2 = kreuz(T[i], e1);
      R.push(
        Array.from({ length: n }, (_, k) => {
          const t = (k / n) * 2 * Math.PI,
            d = plus(
              e1.map(x => x * Math.cos(t)),
              e2,
              Math.sin(t)
            );
          return [plus(p, d, v.r), d];
        })
      );
    });
    for (let i = 0; i + 1 < L.length; i++)
      for (let k = 0; k < n; k++) {
        const q = (k + 1) % n,
          E = [R[i][k], R[i][q], R[i + 1][q], R[i + 1][k]];
        viereck(B, ...E.map(e => e[0]), ...E.map(e => e[1]), u);
      }
    if (v.zu)
      for (const [i, s] of [
        [0, -1],
        [L.length - 1, 1],
      ]) {
        const nn = T[i].map(x => x * s);
        for (let k = 0; k < n; k++) {
          const a = R[i][k][0],
            b = R[i][(k + 1) % n][0];
          if (s > 0) tri(B, L[i], a, b, nn, nn, nn, [u, u, u]);
          else tri(B, L[i], b, a, nn, nn, nn, [u, u, u]);
        }
      }
  }
  function ring(B, v) {
    const w = achse(v.ax),
      [e1, e2] = quer(w),
      n = v.seg,
      m = 8,
      u = zelle(v.f),
      p = (i, j) => {
        const a = (i / n) * 2 * Math.PI,
          b = (j / m) * 2 * Math.PI,
          d = plus(
            e1.map(x => x * Math.cos(a)),
            e2,
            Math.sin(a)
          ),
          k = plus(
            d.map(x => x * Math.cos(b)),
            w,
            Math.sin(b)
          );
        return [plus(plus(v.c, d, v.R), k, v.r), k];
      };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const E = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
        viereck(B, ...E.map(e => e[0]), ...E.map(e => e[1]), u);
      }
  }
  const SEITE = { v: [[0, 1, 0], [-1, 0, 0]], h: [[0, -1, 0], [1, 0, 0]], r: [[1, 0, 0], [0, 1, 0]], l: [[-1, 0, 0], [0, -1, 0]], o: [[0, 0, 1], [-1, 0, 0]] }; // prettier-ignore
  function bild(B, v) {
    let [n, q] = SEITE[v.n]; // n: out of the picture, q: to its right as one looks at it
    let auf = v.n === 'o' ? [0, -1, 0] : [0, 0, 1];
    if (v.kipp) {
      // leaning back: its top away from the one who looks
      const c = Math.cos(v.kipp),
        s = Math.sin(v.kipp),
        n0 = n;
      n = plus(
        n.map(x => x * c),
        auf,
        s
      );
      auf = plus(
        auf.map(x => x * c),
        n0,
        -s
      );
    }
    const [x, y, w, h] = BILD[v.b],
      e = 0.6,
      U = [(x + e) / N, (x + w - e) / N],
      V = [1 - (y + h - e) / N, 1 - (y + e) / N],
      p = (s, t) => plus(plus(v.c, q, (s * v.w) / 2), auf, (t * v.h) / 2);
    if (v.rund) {
      // a round face: the picture's inner circle
      const n0 = 24,
        P = k => {
          const t = (k / n0) * 2 * Math.PI;
          return [
            p(Math.cos(t), Math.sin(t)),
            [
              (U[0] + U[1]) / 2 + (Math.cos(t) * (U[1] - U[0])) / 2.04,
              (V[0] + V[1]) / 2 + (Math.sin(t) * (V[1] - V[0])) / 2.04,
            ],
          ];
        },
        m = [(U[0] + U[1]) / 2, (V[0] + V[1]) / 2],
        E = punkt(kreuz(minus(P(0)[0], v.c), minus(P(1)[0], v.c)), n) > 0;
      for (let k = 0; k < n0; k++) {
        const [a, b] = E ? [P(k), P(k + 1)] : [P(k + 1), P(k)];
        tri(B, v.c, a[0], b[0], n, n, n, [m, a[1], b[1]]);
      }
      return;
    }
    const a = p(-1, -1),
      b = p(1, -1),
      c = p(1, 1),
      d = p(-1, 1);
    const E = punkt(kreuz(minus(b, a), minus(c, a)), n) > 0;
    const T = (i, j, k, u) => (E ? tri(B, i, j, k, n, n, n, u) : tri(B, i, k, j, n, n, n, [u[0], u[2], u[1]]));
    T(a, b, c, [[U[0], V[0]], [U[1], V[0]], [U[1], V[1]]]); // prettier-ignore
    T(a, c, d, [[U[0], V[0]], [U[1], V[1]], [U[0], V[1]]]); // prettier-ignore
  }
  // reed: v.n stalks round a place, each with four to six leaves that bend away, some with a plume – flat blades seen from both sides
  function schilf(B, v) {
    const w = (i, k) => {
        const x = Math.sin(i * 91.7 + k * 47.3 + v.k * 13.1) * 15731.743;
        return x - Math.floor(x);
      },
      blatt = (L, br, u, q) => {
        // a ribbon along the points L, br wide at its foot, running out to a tip; q: across it
        for (let i = 0; i + 1 < L.length; i++) {
          const b0 = br * (1 - (i / (L.length - 1)) ** 2),
            b1 = br * (1 - ((i + 1) / (L.length - 1)) ** 2),
            a = plus(L[i], q, -b0 / 2),
            b = plus(L[i], q, b0 / 2),
            c = plus(L[i + 1], q, b1 / 2),
            d = plus(L[i + 1], q, -b1 / 2),
            n = eins(kreuz(minus(b, a), minus(L[i + 1], L[i]))),
            m = n.map(x => -x),
            // lit as the leaf of a plant is: a good part from above
            nn = eins([n[0], n[1], Math.abs(n[2]) + 0.6]),
            mm = eins([m[0], m[1], Math.abs(m[2]) + 0.6]);
          viereck(B, a, b, c, d, nn, nn, nn, nn, u);
          viereck(B, b, a, d, c, mm, mm, mm, mm, u);
        }
      };
    for (let i = 0; i < v.n; i++) {
      const a = w(i, 1) * 6.283,
        r = Math.sqrt(w(i, 2)) * v.R,
        h = 1.15 + 0.6 * w(i, 3),
        x = v.c[0] + Math.cos(a) * r,
        y = v.c[1] + Math.sin(a) * r,
        nei = 0.1 * (w(i, 4) - 0.3),
        s = t => [x + Math.cos(a) * nei * t * t * h, y + Math.sin(a) * nei * t * t * h, v.c[2] + t * h],
        alt = w(i, 5) < 0.22,
        us = zelle(alt ? 'schilfalt' : 'schilf'),
        ub = zelle(alt ? 'schilfalt' : w(i, 6) < 0.5 ? 'halmgruen' : 'schilf'),
        q = [Math.cos(a + 0.7), Math.sin(a + 0.7), 0],
        ST = [0, 0.35, 0.7, 1].map(s);
      blatt(ST, 0.011, us, q);
      blatt(ST, 0.011, us, [-q[1], q[0], 0]);
      const nb = 4 + Math.floor(w(i, 7) * 3);
      for (let j = 0; j < nb; j++) {
        const t = 0.25 + (0.68 * j) / nb,
          b = a + j * 2.6 + w(i, 10 + j),
          l = 0.28 + 0.2 * w(i, 20 + j),
          p = s(t),
          e = [Math.cos(b), Math.sin(b), 0];
        blatt(
          [
            p,
            plus(plus(p, e, l * 0.35), [0, 0, l * 0.42]),
            plus(plus(p, e, l * 0.75), [0, 0, l * 0.5]),
            plus(plus(p, e, l * 1.08), [0, 0, l * 0.28]),
          ],
          0.024,
          ub,
          [-e[1], e[0], 0]
        );
      }
      if (alt || w(i, 8) < 0.3) {
        const t = s(1),
          e = [Math.cos(a), Math.sin(a), 0];
        for (const k of [0, 1.05, 2.1])
          blatt(
            [plus(t, [0, 0, -0.03]), plus(plus(t, e, 0.025), [0, 0, 0.08]), plus(plus(t, e, 0.07), [0, 0, 0.17])],
            0.05,
            zelle('kolben'),
            [Math.cos(a + k), Math.sin(a + k), 0]
          );
      }
    }
  }
  const ART = { kasten, dreh, rohr, ring, bild, schilf };
  function dreiecke(v) {
    const B = beutel();
    ART[v.art](B, v);
    return B;
  }
  // the triangles in the group's frame of gb_3d.js: x, up, −y
  function netz(p) {
    const B = dreiecke(p.vsw),
      n = B.pos.length,
      pos = new Float32Array(n),
      nor = new Float32Array(n);
    for (let i = 0; i < n; i += 3) {
      pos[i] = B.pos[i];
      pos[i + 1] = B.pos[i + 2];
      pos[i + 2] = -B.pos[i + 1];
      nor[i] = B.nor[i];
      nor[i + 1] = B.nor[i + 2];
      nor[i + 2] = -B.nor[i + 1];
    }
    return { pos, nor, uv: new Float32Array(B.uv) };
  }
  // the same shape with few faces, its corners joined – for the drawings of the building booklet (gbau/gb_heft_bild.js): { V, F: [{ v, n }] }
  function grob(v0) {
    const v = Object.assign({}, v0),
      V = [],
      F = [],
      M = new Map();
    if (v.seg) v.seg = Math.min(v.seg, v.art === 'dreh' ? 14 : 6);
    if (v.art === 'schilf') v.n = Math.min(4, v.n);
    const B = dreiecke(v).pos;
    for (let i = 0; i < B.length; i += 9) {
      const E = [0, 3, 6].map(k => {
          const p = B.slice(i + k, i + k + 3),
            key = p.map(x => Math.round(x * 5000)).join();
          if (!M.has(key)) {
            M.set(key, V.length);
            V.push(p);
          }
          return M.get(key);
        }),
        n = kreuz(minus(V[E[1]], V[E[0]]), minus(V[E[2]], V[E[0]]));
      if (new Set(E).size === 3 && Math.hypot(...n) > 1e-9) F.push({ v: E, n: eins(n) });
    }
    return { V, F };
  }
  function kit(K) {
    const F = { m: 'vsw' };
    const kasten_ = v => {
      if (v.box) return v.box; // v25-roboter: known without a triangle (pflege/rob_form.js huelle)
      const B = dreiecke(v).pos,
        a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (let i = 0; i < B.length; i += 3)
        for (let k = 0; k < 3; k++) {
          a[2 * k] = Math.min(a[2 * k], B[i + k]);
          a[2 * k + 1] = Math.max(a[2 * k + 1], B[i + k]);
        }
      for (let k = 0; k < 3; k++)
        if (a[2 * k + 1] - a[2 * k] < 0.002) {
          a[2 * k] -= 0.001;
          a[2 * k + 1] += 0.001;
        }
      return a.map(x => Math.round(x * 1e4) / 1e4);
    };
    // the box of a part after its shape was changed
    F.neu = p => {
      const q = kasten_(p.vsw);
      return Object.assign(p, {
        a: q,
        P: [
          [q[0], q[2]],
          [q[1], q[2]],
          [q[1], q[3]],
          [q[0], q[3]],
        ],
        a0: q[4],
        a1: q[5],
      });
    };
    // the kit's own box gives the part its phase and its name; then it becomes the shape
    const put = v => {
      const n0 = K.P.length;
      K.box(F.m, ...kasten_(v), null);
      const p = K.P[n0];
      return p ? F.neu(Object.assign(p, { t: 'stein', ax: 'z', vsw: v })) : null;
    };
    F.put = put; // v25-roboter
    F.kasten = (f, x0, x1, y0, y1, z0, z1, r = 0.004) => put({ art: 'kasten', f, q: [x0, x1, y0, y1, z0, z1], r });
    F.dreh = (f, c, p, x = {}) => {
      const rm = Math.max(...p.map(q => q[0]));
      return put({
        art: 'dreh',
        f,
        c,
        p,
        ax: x.ax || 'z',
        seg: x.seg || (rm > 0.2 ? 28 : rm > 0.07 ? 20 : rm > 0.025 ? 14 : 8),
      });
    };
    F.rohr = (f, p, r, x = {}) => put({ art: 'rohr', f, p, r, biege: x.biege ?? 3 * r, seg: x.seg || (r > 0.03 ? 14 : r > 0.012 ? 10 : 6), zu: x.zu !== false }); // prettier-ignore
    F.ring = (f, c, R, r, x = {}) => put({ art: 'ring', f, c, R, r, ax: x.ax || 'z', seg: x.seg || 20 });
    F.bild = (b, c, w, h, x = {}) =>
      put({
        art: 'bild',
        b,
        c,
        w,
        h,
        n: x.n || 'v',
        kipp: x.kipp || 0,
        rund: ['druck', 'thermo', 'kalt', 'warm', 'deckel', 'feuchte'].includes(b),
      });
    F.schilf = (x, y, z, n, k, R) => put({ art: 'schilf', c: [x, y, z], n, k, R: Math.max(0.03, R) });
    // a cylinder from z0 to z1 with softened rims, standing on c
    F.zyl = (f, c, r, h, x = {}) => {
      const k = Math.min(x.k ?? 0.004, r * 0.45, h * 0.45);
      return F.dreh(f, c, [[0, 0], [r - k, 0], [r, k], [r, h - k], [r - k, h], [0, h]], x); // prettier-ignore
    };
    return F;
  }
  // v25-roboter: further shapes join here (pflege/rob_form.js): ART[name] = (bag, v) => triangles; H: the tools to write them with
  const H = { tri, viereck, plus, minus, punkt, kreuz, eins, quer };
  return { FARBE, KEYS, BILD, N, zelle, netz, dreiecke, grob, weg, kit, ART, H };
})();
