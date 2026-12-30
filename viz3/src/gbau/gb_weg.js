// ===================== natur-wege 1: ways that follow a hand-drawn line, their coverings and edgings (GBWEG, pure) =====================
// Falko, 22.12.2026: „die Kieswege sollen rund sein können … Rundungen sollen integriert werden, beziehungsweise sich ergeben, auch beim Ziehen
// der Wege“. A way is a free form (gb_form.js: o.f = { p, b }) with a covering (o.belag) and an edging (o.rand). Here are its parts, its list and
// its card data; the pictures of gravel, bark … are painted in gb_weg3d.js, drawn by hand it is in gg/gg_zeichnen.js.
// For every free form (beds, places … may use them, so that they match the ways):
//   GBWEG.belag(K, P, art, o)   a covering laid into the outline P (own frame) – art: 'kies' | 'splitt' | 'mulch' | 'erde'
//                                 o: { rand: 'weich' (thins out into the lawn) | anything else (ends at its edging), k: seed, lose: 0 … 1 loose
//                                 stones on it, gras: 0 … 1 blades hanging over the edge, hoch: m above the ground, tritt: 0 … 1 how much it is
//                                 walked on (a lighter, firmer middle), mitte(x, y) → 0 … 1 where that middle is }
//                                 What its points carry (f): red and green its tone, blue ÷ red how trodden, alpha its distance from the edge
//                                 (RAND.a) – the fraying itself is drawn per pixel (gb_weg3d.js)
//   GBWEG.rauschbild()          { n, px } soft noise without a seam, four kinds of it (RGBA) – for that fraying, for moss and damp places
//   GBWEG.ort(c, i, x, y)       the tone of a place of the garden, written into the colours c at i
//   GBWEG.rand(K, L, art, o)    an edging along the line L – art: 'stein' | 'holz' | 'stahl' | 'klinker'
//                                 o: { zu: L is closed, k: seed, aussen: ±1 the side away from the covering (left of L: 1) } → metres
//   GBWEG.randListe(K, m, art)  … and what it takes, for the list
//   GBWEG.platten(K, L, o) .tritte(K, L, o) .bohlen(K, L, o)   slabs, stepping stones, boards along a line
//   GBWEG.RAENDER               the choices of o.rand for a type's wahl
//   GBWEG.leicht                the id of a thing one of whose points is being dragged (gg/gg_zeichnen.js): built without plants and loose stones
// The triangles of small loose things are collected into one part each (K.netz), so a way costs three or four draw calls, however long it is.
import { GBFORM } from './gb_form.js';
import { GBGEL } from './gb_gelaende.js';
import { GBWEGGRUEN } from './gb_weg_gruen.js';
export const GBWEG = (() => {
  const SELBST = { leicht: 0 }, // what becomes GBWEG
    F = GBFORM,
    rnd = F.rnd,
    TAU = Math.PI * 2,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    glatt = (a, b, x) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100;

  // ---------------- a line with its lengths and directions ----------------
  function zug(L, zu = false) {
    const n = L.length,
      s = [0],
      u = [];
    for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    for (let i = 0; i < n; i++) {
      const a = zu ? L[(i + n - 1) % n] : L[Math.max(0, i - 1)],
        b = zu ? L[(i + 1) % n] : L[Math.min(n - 1, i + 1)],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      u.push([(b[0] - a[0]) / d, (b[1] - a[1]) / d]);
    }
    const G = s[n - 1] + (zu ? Math.hypot(L[0][0] - L[n - 1][0], L[0][1] - L[n - 1][1]) : 0);
    let j = 0;
    // the place s metres along: { p, u (direction), n (to its left) }
    function bei(w) {
      w = clamp(w, 0, G);
      if (s[j] > w) j = 0;
      while (j < n - 2 && s[j + 1] < w) j++;
      const letzt = zu && w > s[n - 1],
        i = letzt ? n - 1 : j,
        k = letzt ? 0 : Math.min(n - 1, j + 1),
        von = s[i],
        bis = letzt ? G : s[k],
        t = clamp((w - von) / (bis - von || 1), 0, 1),
        ux = mix(u[i][0], u[k][0], t),
        uy = mix(u[i][1], u[k][1], t),
        d = Math.hypot(ux, uy) || 1;
      return {
        p: [mix(L[i][0], L[k][0], t), mix(L[i][1], L[k][1], t)],
        u: [ux / d, uy / d],
        n: [-uy / d, ux / d],
      };
    }
    return { L: G, bei };
  }
  // an open line from s0 to s1 metres along it
  function stueckWeg(L, s0, s1) {
    const Z = zug(L),
      n = Math.max(1, Math.ceil((s1 - s0) / 0.25)),
      out = [];
    for (let i = 0; i <= n; i++) out.push(Z.bei(s0 + ((s1 - s0) * i) / n).p);
    return out;
  }
  // the place of an open line nearest to (x, y): d metres away, s metres along
  function nah(L, x, y) {
    let d = 1e9,
      s = 0,
      weg = 0;
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i],
        ux = L[i + 1][0] - a[0],
        uy = L[i + 1][1] - a[1],
        l = Math.hypot(ux, uy) || 1e-9,
        t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (l * l), 0, 1),
        q = Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y);
      if (q < d) {
        d = q;
        s = weg + t * l;
      }
      weg += l;
    }
    return { d, s };
  }
  // how the width swings along a way (as GBFORM.band does it for natur 1), [left, right] in metres
  const halbe = (b, s, k, weite) => {
    const w = weite ? weite(s) : 1;
    return [(b / 2) * w * (1 + 0.16 * F.welle(s, k + 1)), (b / 2) * w * (1 + 0.16 * F.welle(s, k + 7))];
  };

  // ---------------- soft noise ----------------
  // four kinds in one small picture without a seam: r broad patches, g the run of an edge, b crumbs, a where moss sits
  function rauschbild(n = 128) {
    const px = new Uint8Array(n * n * 4);
    [
      [4, 501, 3],
      [6, 511, 4],
      [24, 523, 2],
      [5, 541, 3],
    ].forEach(([m0, k, oktaven], c) => {
      const W = new Float32Array(n * n);
      for (let o = 0, g = 1, m = m0; o < oktaven; o++, g *= 0.52, m *= 2) {
        // (v26-fluss: each value of the lattice once, each column's place once – the picture was painted in the first frame with a path, and held it up)
        const Z = new Float64Array(m * m),
          A = new Uint8Array(n),
          FU = new Float64Array(n);
        for (let i = 0; i < m * m; i++) Z[i] = rnd(i, k + o);
        for (let i = 0; i < n; i++) {
          const u = (i / n) * m;
          A[i] = Math.floor(u);
          FU[i] = glatt(0, 1, u - A[i]);
        }
        for (let j = 0; j < n; j++) {
          const b0 = (A[j] % m) * m,
            b1 = ((A[j] + 1) % m) * m,
            fv = FU[j];
          for (let i = 0; i < n; i++) {
            const a0 = A[i] % m,
              a1 = (A[i] + 1) % m,
              fu = FU[i];
            W[j * n + i] += g * mix(mix(Z[a0 + b0], Z[a1 + b0], fu), mix(Z[a0 + b1], Z[a1 + b1], fu), fv);
          }
        }
      }
      let lo = 1e9,
        hi = -1e9;
      for (const w of W) {
        lo = Math.min(lo, w);
        hi = Math.max(hi, w);
      }
      for (let i = 0; i < n * n; i++) px[i * 4 + c] = Math.round((255 * (W[i] - lo)) / (hi - lo));
    });
    return { n, px };
  }
  // soft noise over the ground, 0 … 1
  function rausch(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = glatt(0, 1, x - i),
      v = glatt(0, 1, y - j),
      h = (p, q) => rnd(p + q * 2.4543, 0);
    return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v);
  }
  // the tone of a place of the garden for a covering's point: broad lighter and darker patches, a warmer or cooler tint, damp places that dry last.
  // It belongs to the place, not to the thing: two ways that meet have the same tone there. f0: the colours as belag() left them
  function ort(c, i, x, y, f0 = c) {
    const w = 0.62 * rausch(x * 0.31, y * 0.31) + 0.38 * rausch(x * 0.93 + 7.3, y * 0.93 - 3.1) - 0.5,
      warm = (rausch(x * 0.22 - 11.7, y * 0.22 + 5.9) - 0.5) * 0.12,
      nass = glatt(0.62, 0.8, rausch(x * 0.55 + 31.4, y * 0.55 - 17.2)),
      f = (1 + 0.34 * w) * (1 - 0.24 * nass),
      tr = f0[i + 2] / Math.max(1e-3, f0[i]);
    c[i] = f0[i] * f * (1 + warm);
    c[i + 1] = f0[i + 1] * f;
    c[i + 2] = c[i] * tr;
  }

  // ---------------- many small solids in one part ----------------
  const sammler = () => ({ pos: [], nor: [], c: [], uv: [], tri: [], stk: [], st: 0, n: 0 });
  // what follows is a piece of its own (a stone, a blade, a brick): where two ways meet whole pieces go (gb_weg3d.js treffen)
  const stueck = S => {
    while (S.stk.length < S.tri.length / 3) S.stk.push(S.st);
    S.st++;
  };
  function punkt(S, x, y, z, nx, ny, nz, c, u = 0, v = 0) {
    const l = Math.hypot(nx, ny, nz) || 1;
    S.pos.push(x, y, z);
    S.nor.push(nx / l, ny / l, nz / l);
    if (c) S.c.push(c[0], c[1], c[2]);
    S.uv.push(u, v);
    return S.n++;
  }
  // a stone half in the ground, a pebble: a dome over a ragged ring – n sides, h high, a × b wide, turned by w; ringe 2, 3: one shoulder more, two
  function kuppe(S, x, y, z, a, b, h, w, c, o = {}) {
    stueck(S);
    const n = o.n || 5,
      k = o.k || 0,
      co = Math.cos(w),
      si = Math.sin(w),
      ring = [],
      B = [];
    for (const [f, zz, nz] of o.ringe === 3
      ? [
          [0.96, 0, 0.02],
          [1, 0.4, 0.35],
          [0.76, 0.82, 1.3],
        ]
      : o.ringe === 2
        ? [
            [1, 0, 0.15],
            [0.82, 0.68, 0.9],
          ]
        : [[1, 0, 0.45]]) {
      const R = [];
      B.push([f, zz]);
      for (let i = 0; i < n; i++) {
        const g = (i / n) * TAU + (rnd(k + i * 3.1, 3) - 0.5) * (1.6 / n),
          r = f * (0.84 + 0.3 * rnd(k + i * 1.7, 4)),
          ex = Math.cos(g) * a * r,
          ey = Math.sin(g) * b * r,
          nx = Math.cos(g) / a,
          ny = Math.sin(g) / b,
          nl = Math.hypot(nx, ny) || 1;
        R.push(
          punkt(
            S,
            x + ex * co - ey * si,
            y + ex * si + ey * co,
            z + h * zz * (0.9 + 0.2 * rnd(k + i, 5)),
            (nx * co - ny * si) / nl,
            (nx * si + ny * co) / nl,
            nz,
            c
          )
        );
      }
      ring.push(R);
    }
    // (the picture lies over it like a cloth: its place on it is the way from the top, down over the shoulder – not smeared down the side)
    let weg = 0;
    for (let r = ring.length - 1; r >= 0; r--) {
      const [f, zz] = B[r],
        [f1, z1] = B[r + 1] || [0, 1];
      weg += Math.hypot((f - f1) * a, (z1 - zz) * h);
      ring[r].forEach((j, i) => {
        const g = (i / n) * TAU;
        S.uv[j * 2] = x + Math.cos(g + w) * weg;
        S.uv[j * 2 + 1] = y + Math.sin(g + w) * weg;
      });
    }
    const t = punkt(
        S,
        x + (rnd(k, 6) - 0.5) * a * 0.3,
        y + (rnd(k, 7) - 0.5) * b * 0.3,
        z + h,
        0,
        0,
        1,
        c && c.map(v => v * 1.04),
        x,
        y
      ),
      O = ring[ring.length - 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let r = 0; r + 1 < ring.length; r++) {
        const A = ring[r],
          B = ring[r + 1];
        S.tri.push(A[i], A[j], B[j], A[i], B[j], B[i]);
      }
      S.tri.push(O[i], O[j], t);
    }
  }
  // The photo of the wood ('weg_holz': tex/deck, weathered boards, nine to the metre): every piece lies within one board of it, its grain along the piece.
  // The colour of a point is a factor on it.
  const BRETT = [0.0615, 0.1807, 0.2949, 0.4033, 0.5088, 0.6113, 0.7187, 0.8281, 0.9424],
    brett = (b, quer) => BRETT[((Math.floor(b) % 9) + 9) % 9] + quer * 0.084,
    // oak and robinia out in the rain: grey-brown, now and then a lighter length
    holzton = (r, f = 1) => {
      const g = mix(0.78, 1.16, rnd(r * 7.7, 161)) * f,
        w = Math.pow(rnd(r * 3.1, 162), 1.5);
      return [mix(1.72, 1.9, w) * g, mix(1.66, 1.62, w) * g, mix(1.62, 1.24, w) * g];
    };
  // a board, a brick, a peg: a box along the direction u, hl and hb its half length and width, from z0 to z1, without its underside; its picture runs
  // along the length (uvm: metres of picture per metre), kipp: how much higher its far end lies
  function quader(S, x, y, u, hl, hb, z0, z1, c, o = {}) {
    stueck(S);
    const v = [-u[1], u[0]],
      k = o.kipp || 0,
      ke = o.keil || 0, // (a wedge: narrower by this at the far end, wider at the near one)
      E = (i, j, z) => [
        x + u[0] * hl * i + v[0] * (hb - ke * i) * j,
        y + u[1] * hl * i + v[1] * (hb - ke * i) * j,
        z + (k * i) / 2,
      ],
      dunkel = o.brett == null ? c : c.map(v => v * 0.72),
      seite = (A, N, w, h, laengs = true) => {
        const t = o.uv || [0, 0],
          x = [0, w, w, 0],
          y = [0, 0, h, h],
          // (a board of the photo: along the piece runs its grain, at its sawn ends only a hair of it)
          uv =
            o.brett == null
              ? i => [t[0] + x[i], t[1] + y[i]]
              : laengs
                ? i => [brett(o.brett, y[i] / h - 0.5), t[1] + x[i]]
                : i => [brett(o.brett, x[i] / w - 0.5), t[1] + y[i] * 0.2],
          I = A.map((q, i) => punkt(S, q[0], q[1], q[2], N[0], N[1], N[2], laengs ? c : dunkel, ...uv(i)));
        S.tri.push(I[0], I[1], I[2], I[0], I[2], I[3]);
      },
      d = z1 - z0;
    seite([E(-1, -1, z1), E(1, -1, z1), E(1, 1, z1), E(-1, 1, z1)], [0, 0, 1], hl * 2, hb * 2);
    seite([E(-1, -1, z0), E(1, -1, z0), E(1, -1, z1), E(-1, -1, z1)], [-v[0], -v[1], 0], hl * 2, d);
    seite([E(1, 1, z0), E(-1, 1, z0), E(-1, 1, z1), E(1, 1, z1)], [v[0], v[1], 0], hl * 2, d);
    seite([E(1, -1, z0), E(1, 1, z0), E(1, 1, z1), E(1, -1, z1)], [u[0], u[1], 0], hb * 2, d, false);
    seite([E(-1, 1, z0), E(-1, -1, z0), E(-1, -1, z1), E(-1, 1, z1)], [-u[0], -u[1], 0], hb * 2, d, false);
  }
  // a band on edge along a line: bent timber, sheet steel – t thick, from z0 to z1 (both may change with s)
  function hochkant(S, L, t, z0, z1, c, zu = false, bt = null) {
    const Z = zug(L, zu),
      n = L.length,
      N = zu ? n + 1 : n;
    let s = 0;
    const R = [];
    for (let i = 0; i < N; i++) {
      const q = L[i % n],
        a = zu ? L[(i + n - 1) % n] : L[Math.max(0, i - 1)],
        b = zu ? L[(i + 1) % n] : L[Math.min(n - 1, i + 1)],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = -(b[1] - a[1]) / d,
        ny = (b[0] - a[0]) / d;
      if (i) s += Math.hypot(q[0] - L[(i - 1) % n][0], q[1] - L[(i - 1) % n][1]);
      const u0 = typeof z0 === 'function' ? z0(s) : z0,
        u1 = typeof z1 === 'function' ? z1(s) : z1,
        l = [q[0] + (nx * t) / 2, q[1] + (ny * t) / 2],
        r = [q[0] - (nx * t) / 2, q[1] - (ny * t) / 2];
      // (its picture: metres along and round it – or, b given, two boards of the photo, its top on the first)
      const uv =
          bt == null
            ? [
                [s, 0],
                [s, u1 - u0],
                [s, u1 - u0],
                [s, u1 - u0 + t],
                [s, u1 - u0 + t],
                [s, 2 * (u1 - u0) + t],
              ]
            : [
                [bt, -0.5],
                [bt, 0.42],
                [bt, -0.2],
                [bt, 0.2],
                [bt + 1, 0.42],
                [bt + 1, -0.5],
              ].map(([j, q]) => [brett(j, q), s]),
        // darker where it stands in the soil, bleached on top
        unten = bt == null ? c : c.map(v => v * 0.62),
        oben = bt == null ? c : c.map(v => v * 1.14);
      R.push([
        punkt(S, l[0], l[1], u0, nx, ny, 0, unten, ...uv[0]),
        punkt(S, l[0], l[1], u1, nx, ny, 0, c, ...uv[1]),
        punkt(S, l[0], l[1], u1, 0, 0, 1, oben, ...uv[2]),
        punkt(S, r[0], r[1], u1, 0, 0, 1, oben, ...uv[3]),
        punkt(S, r[0], r[1], u1, -nx, -ny, 0, c, ...uv[4]),
        punkt(S, r[0], r[1], u0, -nx, -ny, 0, unten, ...uv[5]),
      ]);
    }
    for (let i = 0; i + 1 < R.length; i++) {
      stueck(S);
      const a = R[i],
        b = R[i + 1];
      for (const [p, q] of [
        [0, 1],
        [2, 3],
        [4, 5],
      ])
        S.tri.push(a[p], a[q], b[q], a[p], b[q], b[p]);
    }
    return Z.L;
  }
  // a few blades of grass leaning over from (x, y) towards the direction (rx, ry): both sides drawn, tips lighter
  const GRUEN = [
    [0.13, 0.2, 0.045],
    [0.17, 0.25, 0.06],
    [0.21, 0.28, 0.075],
    [0.27, 0.3, 0.1],
  ];
  function buschel(S, x, y, rx, ry, k, h, n) {
    stueck(S);
    for (let i = 0; i < n; i++) {
      const a = (rnd(k + i, 41) - 0.5) * 2.2,
        co = Math.cos(a),
        si = Math.sin(a),
        dx = rx * co - ry * si,
        dy = rx * si + ry * co,
        hh = h * (0.55 + 0.7 * rnd(k + i, 42)),
        w = 0.0032 + 0.0022 * rnd(k + i, 43),
        x0 = x + (rnd(k + i, 44) - 0.5) * 0.06,
        y0 = y + (rnd(k + i, 45) - 0.5) * 0.06,
        l = hh * (0.35 + 0.75 * rnd(k + i, 46)),
        c = GRUEN[Math.floor(rnd(k + i, 47) * 4)],
        g = (nz, um) => {
          const A = punkt(S, x0 - dy * w, y0 + dx * w, 0, 0, 0, 1, c),
            B = punkt(S, x0 + dy * w, y0 - dx * w, 0, 0, 0, 1, c),
            C = punkt(
              S,
              x0 + dx * l,
              y0 + dy * l,
              hh,
              dx * 0.3 * nz,
              dy * 0.3 * nz,
              1,
              c.map(v => v * 1.35)
            );
          if (um) S.tri.push(A, B, C);
          else S.tri.push(B, A, C);
        };
      g(1, true);
      g(-1, false);
    }
  }
  const ablegen = (K, m, S, x = {}) => {
    if (!S.tri.length) return;
    stueck(S);
    K.netz(
      m,
      Object.assign({ pos: S.pos, nor: S.nor, tri: S.tri, uv: S.uv, c: S.c.length ? S.c : null, stk: S.stk }, x)
    );
  };

  // ---------------- coverings ----------------
  // z: how high it lies, saum: the width over which a soft edge thins out, lose: loose stones per m² and per metre of edge, g: [size least, greatest],
  // gross: single larger stones per metre of edge
  const BELAG = {
    kies: { m: 'weg_kies', z: 0.036, saum: 0.26, lose: [5, 9], g: [0.011, 0.026], c: 'kies', gross: 1.5 },
    splitt: { m: 'weg_splitt', z: 0.034, saum: 0.2, lose: [4, 8], g: [0.008, 0.018], c: 'splitt', gross: 0.6 },
    mulch: { m: 'weg_mulch', z: 0.045, saum: 0.24, lose: [7, 10], g: [0.016, 0.042], c: 'mulch' },
    erde: { m: 'weg_erde', z: 0.02, saum: 0.3, lose: [0.6, 1.2], g: [0.01, 0.03], c: 'erde' },
  };
  // the tones of what lies loose (linear light)
  const TON = {
    kies: [
      [0.3, 0.26, 0.205],
      [0.38, 0.335, 0.265],
      [0.21, 0.19, 0.165],
      [0.44, 0.4, 0.335],
      [0.27, 0.205, 0.145],
    ],
    splitt: [
      [0.26, 0.26, 0.26],
      [0.34, 0.34, 0.33],
      [0.18, 0.185, 0.19],
      [0.42, 0.41, 0.39],
    ],
    mulch: [
      [0.105, 0.062, 0.034],
      [0.15, 0.092, 0.05],
      [0.07, 0.043, 0.026],
      [0.2, 0.135, 0.08],
    ],
    erde: [
      [0.2, 0.18, 0.15],
      [0.12, 0.1, 0.075],
      [0.28, 0.26, 0.22],
    ],
    laub: [
      [0.2, 0.115, 0.035],
      [0.27, 0.19, 0.045],
      [0.13, 0.075, 0.03],
      [0.24, 0.1, 0.03],
    ],
  };
  const ton = (art, r) => TON[art][Math.floor(r * TON[art].length) % TON[art].length];
  // how a point carries its distance from the edge in its alpha: 0.5 at the line where the cover thins out to nothing, 1 half a metre and more inside
  const RAND = { a: s => clamp(0.5 + s / 1.2, 0, 1), m: a => (a - 0.5) * 1.2, spill: 0.1 };
  function belag(K, P0, art, o = {}) {
    const B = BELAG[art] || BELAG.kies,
      k = o.k || 0,
      weich = (o.rand || 'weich') === 'weich',
      saum = weich ? B.saum : 0.07,
      z0 = o.hoch ?? B.z,
      tritt = clamp(o.tritt ?? 0, 0, 1),
      [hr, hg] = o.hell || [1, 1], // red and green, blue follows (gb_weg3d.js): dry earth is lighter and greyer than damp
      // (anticlockwise: the inside is to its left)
      P =
        P0.reduce((s, q, i) => s + q[0] * P0[(i + 1) % P0.length][1] - P0[(i + 1) % P0.length][0] * q[1], 0) < 0
          ? P0.slice().reverse()
          : P0,
      N = F.netz(P, o.zelle || (tritt ? 0.32 : 0.55), saum),
      n = N.s.length,
      pos = new Array(n * 3),
      f = new Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = N.pos[i * 2],
        y = N.pos[i * 2 + 1],
        s = N.s[i],
        // where feet go it is firm and lies a little lower, beside it the loose grain is pushed up
        m = tritt * (o.mitte ? o.mitte(x, y) : glatt(0.25, 0.85, s));
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] =
        (weich ? mix(0.004, z0, glatt(0.02, saum * 1.3, s)) : z0 - 0.006 * (1 - glatt(0, 0.1, s))) - 0.007 * m;
      f[i * 4] = hr;
      f[i * 4 + 1] = hg;
      f[i * 4 + 2] = m * hr;
      f[i * 4 + 3] = weich ? RAND.a(s - RAND.spill) : 1;
    }
    K.netz(B.m, { pos, tri: N.tri, f });
    // what lies loose on it and beyond a soft edge: pebbles, chips of bark, a few dry leaves, blades of grass over the edge
    const S = sammler(),
      L = [...P, P[0]],
      Z = zug(L),
      A = F.inhalt(P),
      kl = SELBST.leicht ? 0 : clamp(o.lose ?? 1, 0, 1),
      stein = (x, y, z, r, i) => {
        const g = mix(B.g[0], B.g[1], Math.pow(rnd(i, k + 51), 2.2)) * (r || 1),
          c = ton(B.c, rnd(i, k + 52)).map(v => v * (0.85 + 0.3 * rnd(i, k + 53)));
        if (art === 'mulch') spanNetz(S, x, y, z, g * 1.5, g * 0.42, rnd(i, k + 54) * TAU, c, i);
        else
          kuppe(
            S,
            x,
            y,
            z - g * 0.18,
            g,
            g * (0.62 + 0.33 * rnd(i, k + 55)),
            g * (0.6 + 0.35 * rnd(i, k + 56)),
            rnd(i, k + 54) * TAU,
            c,
            {
              n: g > 0.02 ? 6 : 5,
              k: i,
            }
          );
      };
    const nIn = Math.min(900, Math.round(A * B.lose[0] * kl)),
      KA = F.kasten(P);
    for (let i = 0, j = 0; i < nIn && j < nIn * 6; j++) {
      const x = mix(KA[0], KA[1], rnd(j, k + 61)),
        y = mix(KA[2], KA[3], rnd(j, k + 62));
      if (!F.drin(P, x, y) || F.abstand(P, x, y) < (weich ? saum * 0.7 : 0.05)) continue;
      stein(x, y, z0, 1, j);
      i++;
    }
    if (weich) {
      const nR = Math.min(1600, Math.round(Z.L * B.lose[1] * kl));
      for (let i = 0; i < nR; i++) {
        const q = Z.bei(rnd(i, k + 71) * Z.L),
          // most lie on the thinning band, single ones out in the lawn
          w = 0.02 + 0.24 * Math.pow(rnd(i, k + 72), 0.8) - (rnd(i, k + 73) > 0.93 ? 0.1 : 0),
          x = q.p[0] + q.n[0] * w,
          y = q.p[1] + q.n[1] * w;
        stein(x, y, w > 0 ? mix(0.008, z0, glatt(0, saum * 1.3, w)) : 0.006, 1.05, i + 5000);
      }
    }
    // single larger stones that worked their way up, most of them pushed to the side: half sunk, each its own shape
    if (B.gross && kl > 0) {
      const nG = Math.min(160, Math.round(Z.L * B.gross * kl));
      for (let i = 0; i < nG; i++) {
        const q = Z.bei(((i + rnd(i, k + 141)) / nG) * Z.L),
          w = weich ? mix(-0.02, 0.26, Math.pow(rnd(i, k + 142), 0.9)) : mix(0.03, 0.2, rnd(i, k + 142)),
          g = mix(0.022, 0.05, Math.pow(rnd(i, k + 143), 2.4)),
          h = g * mix(0.5, 0.85, rnd(i, k + 144)),
          e = rnd(i, k + 145);
        kuppe(
          S,
          q.p[0] + q.n[0] * w,
          q.p[1] + q.n[1] * w,
          (weich ? mix(0.002, z0, glatt(0.05, saum * 1.3, w)) : z0) - h * 0.32,
          g,
          g * mix(0.6, 0.95, rnd(i, k + 146)),
          h * 1.25,
          rnd(i, k + 147) * TAU,
          // (sandstone, brownish and grey, and some of the covering's own)
          (e < 0.3
            ? [0.26, 0.17, 0.105]
            : e < 0.5
              ? [0.2, 0.185, 0.165]
              : ton(B.c, rnd(i, k + 148)).map(v => v * 0.9)
          ).map(v => v * (0.8 + 0.4 * rnd(i, k + 149))),
          { n: 8, ringe: 2, k: i * 5 + 300 }
        );
      }
    }
    const halme = clamp(o.gras ?? (weich ? 1 : 0.45), 0, 1);
    if (halme > 0) {
      const nH = Math.min(1100, Math.round(Z.L * 9 * halme));
      for (let i = 0; i < nH; i++) {
        const q = Z.bei(((i + rnd(i, k + 81)) / nH) * Z.L),
          w = weich ? 0.02 + 0.13 * rnd(i, k + 82) : -0.05 - 0.04 * rnd(i, k + 82),
          m = F.welle(i * 0.31, k + 5) > (weich ? -0.55 : -0.1) ? 1 : 0; // (in tufts, not a fringe)
        if (m)
          buschel(
            S,
            q.p[0] + q.n[0] * w,
            q.p[1] + q.n[1] * w,
            q.n[0],
            q.n[1],
            i * 7 + k,
            0.085,
            3 + Math.floor(rnd(i, k + 83) * 3)
          );
      }
    }
    // (a leaf now and then all year; those of the autumn: gb_weg_gruen.js laub)
    const nL = Math.round(A * 0.1 * kl);
    for (let i = 0; i < nL; i++) {
      const x = mix(KA[0], KA[1], rnd(i, k + 91)),
        y = mix(KA[2], KA[3], rnd(i, k + 92));
      if (F.drin(P, x, y))
        blattNetz(
          S,
          x,
          y,
          z0 + 0.006,
          0.02 + 0.022 * rnd(i, k + 93),
          rnd(i, k + 94) * TAU,
          ton('laub', rnd(i, k + 95)),
          i
        );
    }
    ablegen(K, 'weg_lose', S);
    return A;
  }
  // a chip of bark: a thin splinter lying askew
  function spanNetz(S, x, y, z, a, b, w, c, k) {
    stueck(S);
    const co = Math.cos(w),
      si = Math.sin(w),
      h = b * 0.5 + 0.004,
      q = (i, j, zz) => [x + a * i * co - b * j * si, y + a * i * si + b * j * co, z + zz],
      e = (rnd(k, 57) - 0.5) * a * 0.5,
      A = q(-1, -0.7, 0),
      B = q(1, -0.45, Math.max(0, e)),
      C = q(0.92, 0.6, h + Math.max(0, e)),
      D = q(-0.95, 0.8, h),
      put = (p, nx, ny, nz, f = 1) =>
        punkt(
          S,
          ...p,
          nx,
          ny,
          nz,
          c.map(v => v * f)
        ),
      o = [put(A, 0, -0.3, 1), put(B, 0.1, -0.3, 1), put(C, 0, 0.15, 1, 1.1), put(D, 0, 0.15, 1, 1.1)],
      r = [
        put(D, -si, co, 0.3, 0.7),
        put(C, -si, co, 0.3, 0.7),
        put([C[0], C[1], z], -si, co, 0.1, 0.5),
        put([D[0], D[1], z], -si, co, 0.1, 0.5),
      ];
    S.tri.push(o[0], o[1], o[2], o[0], o[2], o[3], r[0], r[1], r[2], r[0], r[2], r[3]);
  }
  // a dry leaf: two halves folded a little along the middle
  function blattNetz(S, x, y, z, a, w, c, k) {
    stueck(S);
    const co = Math.cos(w),
      si = Math.sin(w),
      f = 0.25 + 0.4 * rnd(k, 58),
      q = (i, j, zz) => [x + a * i * co - a * j * si, y + a * i * si + a * j * co, z + zz * a];
    const m0 = q(-1.1, 0, 0.05),
      m1 = q(1.2, 0, 0.18 * rnd(k, 59)),
      l0 = q(-0.25, 0.62, f),
      r0 = q(-0.1, -0.58, f * 0.8),
      put = (p, nx, ny, b) =>
        punkt(
          S,
          ...p,
          nx,
          ny,
          1,
          c.map(v => v * b)
        );
    S.tri.push(put(m0, si * 0.3, -co * 0.3, 0.9), put(m1, si * 0.3, -co * 0.3, 1), put(l0, si * 0.3, -co * 0.3, 1.15));
    S.tri.push(put(m0, -si * 0.3, co * 0.3, 0.9), put(r0, -si * 0.3, co * 0.3, 1.1), put(m1, -si * 0.3, co * 0.3, 1));
  }

  // ---------------- edgings ----------------
  // the tone of a stone as a factor on the photo of natural stone: grey and yellow sandstone, limestone, now and then a reddish or a dark one
  const steinton = r => {
    const e = rnd(r, 171),
      f = mix(0.74, 1.12, rnd(r, 172));
    return (
      e < 0.34
        ? [1.3, 1.36, 1.4]
        : e < 0.62
          ? [1.4, 1.2, 1.02]
          : e < 0.86
            ? [1.05, 1.12, 1.2]
            : e < 0.94
              ? [1.25, 0.92, 0.82]
              : [0.62, 0.68, 0.76]
    ).map(v => v * f);
  };
  // (wenn: only for these coverings – v65: paving ends in a row set in concrete, it cannot thin out into the lawn)
  const gepflastert = o => PFLASTER.has(o.belag),
    PFLASTER = new Set(['pflaster', 'klinker', 'rasengitter']); // gbau/gb_pflaster.js
  const RAENDER = [
    { id: 'weich', name: 'verläuft', text: 'läuft in den Rasen aus, ohne Einfassung', wenn: o => !gepflastert(o) },
    { id: 'buendig', name: 'eben', text: 'die letzte Reihe liegt in Beton, eben mit dem Rasen', wenn: gepflastert },
    { id: 'bord', name: 'Randsteine', text: 'Beton, einen Finger höher als der Belag', wenn: gepflastert },
    { id: 'stein', name: 'Feldsteine', text: 'jeder anders, ein Drittel im Boden', wenn: o => !gepflastert(o) },
    { id: 'holz', name: 'Holz', text: 'gebogene Robinie an Pflöcken', wenn: o => !gepflastert(o) },
    { id: 'stahl', name: 'Stahl', text: 'schmales Band, rostet warm' },
    { id: 'klinker', name: 'Klinker', text: 'quer gelegt, in Splitt', wenn: o => !gepflastert(o) },
  ];
  function rand(K, L, art, o = {}) {
    if (!L || L.length < 2 || art === 'weich' || !art) return 0;
    const k = (o.k || 0) + 11,
      zu = !!o.zu,
      Z = zug(L, zu),
      G = Z.L,
      au = o.aussen || 1;
    if (art === 'stein') {
      // field stones as they come out of a field: large ones and small ones, some deep in the ground, no two alike; laid side by side by hand – here a gap
      // where grass comes through, there a small one wedged beside a large one
      const S = sammler();
      let s = 0.04,
        i = 0;
      while (s < G - 0.04 && i < 900) {
        const e = rnd(i, k),
          a =
            e > 0.95
              ? 0.16 + 0.05 * rnd(i, k + 8)
              : e > 0.6
                ? 0.11 + 0.045 * rnd(i, k + 8)
                : 0.058 + 0.05 * rnd(i, k + 8),
          q = Z.bei(s + a),
          b = a * (0.58 + 0.36 * rnd(i, k + 2)),
          h = Math.min(0.115, b * (0.5 + 0.5 * rnd(i, k + 3))),
          v = (rnd(i, k + 4) - 0.5) * 0.06,
          // (laid along the way, now and then one across)
          w = Math.atan2(q.u[1], q.u[0]) + (rnd(i, k + 5) - 0.5) * (a < 0.1 ? 1.4 : 0.55),
          tief = 0.22 + 0.4 * Math.pow(rnd(i, k + 9), 1.6),
          stein = (x, y, a, b, h, w, i, tief) =>
            kuppe(S, x, y, -h * tief, a, b, h * 1.2, w, steinton(i + k), {
              n: a > 0.14 ? 10 : 8,
              ringe: 3,
              k: i * 9 + k,
            });
        stein(q.p[0] + q.n[0] * v, q.p[1] + q.n[1] * v, a, b, h, w, i, tief);
        if (a > 0.11 && rnd(i, k + 10) > 0.55) {
          // (the small one beside it, on the lawn's side)
          const c = a * (0.3 + 0.2 * rnd(i, k + 11)),
            t = (rnd(i, k + 12) - 0.5) * a,
            n = (b + c * 0.55) * au;
          stein(
            q.p[0] + q.n[0] * n + q.u[0] * t,
            q.p[1] + q.n[1] * n + q.u[1] * t,
            c,
            c * 0.8,
            c * 0.7,
            rnd(i, k + 13) * TAU,
            i + 4000,
            0.4
          );
        }
        s += a * 2 * (0.9 + 0.13 * rnd(i, k + 7)) + (rnd(i, k + 14) > 0.86 ? 0.05 + 0.2 * rnd(i, k + 15) : 0);
        i++;
      }
      ablegen(K, 'weg_feld', S);
    } else if (art === 'klinker') {
      // bricks laid across, each a little askew and of its own red
      const S = sammler(),
        st = 0.112;
      const n = Math.max(1, Math.round(G / st));
      for (let i = 0; i < n; i++) {
        const q = Z.bei(((i + 0.5) / n) * G),
          f = 0.72 + 0.5 * rnd(i, k),
          e = rnd(i, k + 1),
          c = e > 0.88 ? [0.15 * f, 0.085 * f, 0.06 * f] : [0.27 * f, (0.105 + 0.03 * e) * f, 0.07 * f],
          a = (rnd(i, k + 2) - 0.5) * 0.05;
        quader(
          S,
          q.p[0] + q.n[0] * 0.05 * au,
          q.p[1] + q.n[1] * 0.05 * au,
          [q.n[0] + q.u[0] * a, q.n[1] + q.u[1] * a],
          0.1 + 0.002 * rnd(i, k + 3),
          0.0505,
          -0.02,
          0.042 + 0.007 * rnd(i, k + 4),
          c,
          { kipp: (rnd(i, k + 5) - 0.5) * 0.006 }
        );
      }
      ablegen(K, 'weg_rand', S);
    } else if (art === 'stahl') {
      const S = sammler();
      hochkant(S, L, 0.007, -0.03, 0.055, [0.17, 0.083, 0.045], zu);
      ablegen(K, 'weg_rand', S);
    } else {
      // bent robinia: split lengths of 1.5 to 2.5 m on edge, held by pegs outside, their tops not level
      const S = sammler(),
        Q = [];
      const n = Math.max(1, Math.round(G / 1.9));
      for (let j = 0; j < n; j++) {
        const a = (G * j) / n + 0.006,
          b = (G * (j + 1)) / n - 0.006,
          m = Math.max(2, Math.ceil((b - a) / 0.2)),
          T = [],
          h = 0.062 + 0.02 * rnd(j, k),
          v = (rnd(j, k + 2) - 0.5) * 0.016;
        for (let i = 0; i <= m; i++) {
          const q = Z.bei(a + ((b - a) * i) / m);
          T.push([q.p[0] + q.n[0] * v, q.p[1] + q.n[1] * v]);
        }
        hochkant(
          S,
          T,
          0.034 + 0.01 * rnd(j, k + 3),
          -0.03,
          s => h + 0.008 * F.welle(s * 1.7, j + k),
          holzton(j + k),
          false,
          Math.floor(rnd(j, k + 1) * 9)
        );
        for (const t of [0.12, b - a - 0.12, ...(b - a > 1.7 ? [(b - a) / 2] : [])]) Q.push([a + t, j]);
      }
      // round pegs with chamfered tops
      Q.forEach(([s, j], i) => {
        const q = Z.bei(s),
          c = holzton(i + k + 50, 0.92);
        pflock(
          S,
          q.p[0] + q.n[0] * 0.045 * au,
          q.p[1] + q.n[1] * 0.045 * au,
          0.024,
          0.095 + 0.03 * rnd(i, k + 9),
          c,
          i
        );
        void j;
      });
      ablegen(K, 'weg_holz', S);
    }
    return G;
  }
  function pflock(S, x, y, r, h, c, k) {
    stueck(S);
    const n = 7,
      A = [],
      B = [],
      C = [];
    for (let i = 0; i < n; i++) {
      const g = (i / n) * TAU + rnd(k, 31) * 3,
        co = Math.cos(g),
        si = Math.sin(g);
      const u = brett(k, 0.45 * co);
      A.push(
        punkt(
          S,
          x + co * r,
          y + si * r,
          -0.02,
          co,
          si,
          0,
          c.map(v => v * 0.6),
          u,
          0
        )
      );
      B.push(punkt(S, x + co * r, y + si * r, h - 0.012, co, si, 0.35, c, u, h));
      C.push(
        punkt(
          S,
          x + co * r * 0.72,
          y + si * r * 0.72,
          h,
          co * 0.3,
          si * 0.3,
          1,
          c.map(v => v * 1.2),
          brett(k, 0.3 * co),
          0.02 * si
        )
      );
    }
    const t = punkt(
      S,
      x,
      y,
      h + 0.002,
      0,
      0,
      1,
      c.map(v => v * 1.2),
      brett(k, 0),
      0
    );
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      S.tri.push(A[i], A[j], B[j], A[i], B[j], B[i], B[i], B[j], C[j], B[i], C[j], C[i], C[i], C[j], t);
    }
  }
  function randListe(K, m, art) {
    if (art === 'stein') K.fl('Garten', 'Feldsteine 15 bis 30 cm als Rand', Math.round(m * 4.6), 'Stück');
    else if (art === 'klinker') {
      K.fl('Garten', 'Klinker für den Rand, quer in Splitt gelegt', Math.round(m / 0.112), 'Stück');
      K.fl('Garten', 'Wegesplitt 2/5 als Bett', r2(m * 0.015), 'm³');
    } else if (art === 'stahl') K.fl('Garten', 'Randband aus Stahl, 100 × 5 mm, mit Erdankern', r1(m), 'm');
    else if (art === 'holz') {
      K.fl('Garten', 'Randholz Robinie, gebogen, 10 × 3 cm', r1(m), 'm');
      K.fl('Garten', 'Pflöcke Robinie, 40 cm', Math.round(m * 1.2) + 1, 'Stück');
    }
  }

  // ---------------- slabs, stepping stones, boards ----------------
  // an outline made a little ragged: points on long sides, each pushed by some millimetres – broken stone, not sawn
  function bruch(P, k, wie = 0.012) {
    const out = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        nx = (b[1] - a[1]) / (l || 1),
        ny = -(b[0] - a[0]) / (l || 1);
      out.push(a);
      if (l > 0.17) {
        const m = l > 0.42 ? 2 : 1;
        for (let j = 1; j <= m; j++) {
          const t = j / (m + 1) + (rnd(k + i * 5 + j, 63) - 0.5) * 0.16,
            e = -(0.15 + rnd(k + i * 5 + j, 64)) * wie * 0.8;
          out.push([a[0] + (b[0] - a[0]) * t + nx * e, a[1] + (b[1] - a[1]) * t + ny * e]);
        }
      }
    });
    return out;
  }
  // a slab as gb_gelaende.js breaks it (p), laid by hand: leaning a little (tx, ty: metres up per metre along x and y), collected in S
  function leg(S, p, tx, ty) {
    stueck(S);
    const N = GBGEL.netz(p),
      n = N.pos.length / 3,
      m = p.P.reduce((s, q) => [s[0] + q[0] / p.P.length, s[1] + q[1] / p.P.length], [0, 0]);
    for (let i = 0; i < n; i++) {
      const x = N.pos[i * 3],
        y = -N.pos[i * 3 + 2],
        nz = N.nor[i * 3 + 1];
      S.tri.push(
        punkt(
          S,
          x,
          y,
          N.pos[i * 3 + 1] + (x - m[0]) * tx + (y - m[1]) * ty,
          N.nor[i * 3] - tx * nz,
          -N.nor[i * 3 + 2] - ty * nz,
          nz,
          null,
          N.uv[i * 2],
          N.uv[i * 2 + 1]
        )
      );
    }
  }
  const platten3 = () => [sammler(), sammler(), sammler()],
    ablegen3 = (K, T) => T.forEach((S, j) => ablegen(K, 'weg_platte' + (j + 1), S));
  // natural stone slabs fitted along the curve: irregular cells in the way's own length and width, laid round the bend
  function platten(K, L, o = {}) {
    const Z = zug(L),
      k = o.k || 0,
      b = o.b || 1.2,
      gr = o.gross || (b < 0.75 ? 0.42 : 0.5),
      C = GBGEL.zellen(
        0,
        Z.L,
        -b / 2,
        b / 2,
        gr * 1.15,
        b / Math.max(1, Math.round(b / gr)),
        3.7 + k,
        o.fuge || 0.03,
        0.72
      );
    const T = platten3(),
      FORMEN = [];
    for (const c of C) {
      const Q = c.P.map((q, i) => {
        // the outer edge of the way is not cut: slabs stand out or stay back by some centimetres
        const aussen = Math.abs(Math.abs(q[1]) - b / 2) < 0.03 + (o.fuge || 0.03),
          w = halbe(b, clamp(q[0], 0, Z.L), k, o.weite),
          t = (q[1] >= 0 ? w[0] : w[1]) / (b / 2),
          y =
            q[1] * t +
            (aussen ? (o.kante ? -0.03 * rnd(c.k + i, 66) : (rnd(c.k + i, 66) - 0.45) * 0.1) * Math.sign(q[1]) : 0),
          z = Z.bei(clamp(q[0], 0, Z.L));
        return [z.p[0] + z.n[0] * y, z.p[1] + z.n[1] * y];
      });
      if (GBGEL.flaeche(Q) < 0.02) continue;
      const hoch = 0.05 + (rnd(c.k, 67) - 0.5) * 0.012,
        P = bruch(Q, c.k);
      leg(
        T[Math.floor(rnd(c.k, 68) * 3)],
        { ax: 'z', P, a0: -0.01, a1: hoch, r: 0.011, w: 0.004, k: c.k },
        (rnd(c.k, 69) - 0.5) * 0.026,
        (rnd(c.k, 70) - 0.5) * 0.026
      );
      FORMEN.push(P);
    }
    ablegen3(K, T);
    return FORMEN;
  }
  // places in the joints: scattered points along the way that lie beside every slab, [x, y, r 0 … 1]
  function fugen(L, b, FORMEN, k, je = 80) {
    const Z = zug(L),
      out = [],
      D = FORMEN.map(P => ({ P, K: F.kasten(P) }));
    for (let i = 0, n = Math.min(1400, Math.round(Z.L * b * je)); i < n; i++) {
      const q = Z.bei(rnd(i, k + 131) * Z.L),
        v = (rnd(i, k + 132) - 0.5) * b,
        x = q.p[0] + q.n[0] * v,
        y = q.p[1] + q.n[1] * v;
      if (!D.some(({ P, K }) => x > K[0] && x < K[1] && y > K[2] && y < K[3] && F.drin(P, x, y)))
        out.push([x, y, rnd(i, k + 133)]);
    }
    return out;
  }
  // stepping stones at a walking pace: the middle of one to the middle of the next, a little left and right of the line as feet fall. Each is a broken slab:
  // straight sides of unequal length, the corners knocked off; no two of one size
  const SCHRITT = 0.62;
  function tritte(K, L, o = {}) {
    const Z = zug(L),
      n = Math.max(1, Math.round((Z.L - 0.4) / SCHRITT) + 1),
      st = n > 1 ? (Z.L - 0.4) / (n - 1) : 0,
      k = o.k || 0,
      b = o.b || 0.45,
      R = [];
    for (let i = 0; i < n; i++) {
      const g = rnd(i, k + 102),
        q = Z.bei(n > 1 ? 0.2 + i * st + (i && i < n - 1 ? (rnd(i, k + 108) - 0.5) * 0.05 : 0) : Z.L / 2),
        v = (i % 2 ? 1 : -1) * 0.04 + (rnd(i, k + 101) - 0.5) * 0.07,
        x = q.p[0] + q.n[0] * v,
        y = q.p[1] + q.n[1] * v,
        // half its width across the way, half its depth along it
        a = clamp(b * 0.5, 0.17, 0.36) * mix(0.78, 1.26, g),
        e = clamp(st * 0.4 || 0.24, 0.15, 0.27) * mix(0.8, 1.1, rnd(i, k + 103)),
        w = Math.atan2(q.n[1], q.n[0]) + (rnd(i, k + 104) - 0.5) * 0.62,
        co = Math.cos(w),
        si = Math.sin(w),
        m = 5 + Math.floor(rnd(i, k + 105) * 3);
      // what is left of a rough block after m cuts
      let P = [
        [-a, -e],
        [a, -e],
        [a, e],
        [-a, e],
      ];
      for (let j = 0; j < m; j++) {
        const t = ((j + 0.5 + (rnd(i * 13 + j, k + 106) - 0.5) * 0.8) / m) * TAU,
          nx = Math.cos(t),
          ny = Math.sin(t),
          // (a corner is further out than a side: cuts near the corners take more off)
          d = Math.hypot(nx * a, ny * e) * mix(0.94, 1.12, rnd(i * 13 + j, k + 107));
        P = schnitt(P, nx, ny, d);
      }
      R.push({
        x,
        y,
        P: P.map(([px, py]) => [x + px * co - py * si, y + px * si + py * co]),
        w: (w * 180) / Math.PI,
        a,
        e,
        k: i * 17 + k,
      });
    }
    return R;
  }
  // a convex outline without what lies further than d along (nx, ny)
  function schnitt(P, nx, ny, d) {
    const out = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        a = p[0] * nx + p[1] * ny - d,
        c = q[0] * nx + q[1] * ny - d;
      if (a <= 0) out.push(p);
      if (a < 0 !== c < 0 && a !== c)
        out.push([p[0] + ((q[0] - p[0]) * a) / (a - c), p[1] + ((q[1] - p[1]) * a) / (a - c)]);
    });
    // (two corners closer than two centimetres are one)
    return out.filter(
      (q, i) => Math.hypot(q[0] - out[(i + 1) % out.length][0], q[1] - out[(i + 1) % out.length][1]) > 0.02
    );
  }
  // boards across the way like a fan: each at a right angle to the curve and cut to a wedge in a bend – the same finger's breadth between two all the
  // way across, no board wider outside than it can be sawn; on two bent bearers
  function bohlen(K, L, o = {}) {
    const Z = zug(L),
      k = o.k || 0,
      b = o.b || 1.2,
      S = sammler(),
      D = 0.14,
      FUGE = 0.011,
      zt = o.hoch || 0.115,
      // how much the way bends at s (1 / m, to the left positive)
      bug = s => {
        const a = Z.bei(s - 0.25),
          c = Z.bei(s + 0.25),
          l = Math.min(Z.L, s + 0.25) - Math.max(0, s - 0.25) || 1;
        return Math.asin(clamp(a.u[0] * c.u[1] - a.u[1] * c.u[0], -1, 1)) / l;
      },
      T = [];
    for (let s = 0; s < Z.L - 0.04 && T.length < 1200;) {
      const f = clamp(Math.abs(bug(s)) * b * 0.5, 0, 0.6),
        st = (D + FUGE) / (1 + f);
      T.push([s, st]);
      s += st;
    }
    // (the last one ends with the way: all of them give or take a hair)
    const g = Z.L / (T.length ? T[T.length - 1][0] + T[T.length - 1][1] : 1),
      n = T.length;
    T.forEach(([s0, st0], i) => {
      const st = st0 * g,
        s = s0 * g + st / 2,
        q = Z.bei(s),
        e = clamp(bug(s) * b * 0.5, -0.6, 0.6),
        // larch gone grey: one board like the next, now and then one replaced and still reddish
        f = mix(0.86, 1.12, rnd(i, k + 111)),
        c = (rnd(i, k + 112) > 0.9 ? [2.0, 1.52, 1.08] : [1.72, 1.6, 1.46]).map(v => v * f),
        v = (rnd(i, k + 113) - 0.5) * 0.045;
      quader(
        S,
        q.p[0] + q.n[0] * v,
        q.p[1] + q.n[1] * v,
        q.n,
        b / 2 + (rnd(i, k + 115) - 0.5) * 0.02,
        (st - FUGE) / 2,
        zt - 0.032,
        zt + (rnd(i, k + 116) - 0.5) * 0.004,
        c,
        {
          brett: Math.floor(rnd(i, k + 117) * 9),
          uv: [0, rnd(i, k + 118) * 3],
          // (a bend to the left: narrower on the left, where the board's direction points)
          keil: (st * e) / 2,
        }
      );
    });
    const U = S;
    for (const v of [-1, 1]) {
      const M = [];
      for (let i = 0, m = Math.max(2, Math.ceil(Z.L / 0.3)); i <= m; i++) {
        const q = Z.bei((Z.L * i) / m),
          e = v * (b / 2 - 0.14);
        M.push([q.p[0] + q.n[0] * e, q.p[1] + q.n[1] * e]);
      }
      hochkant(U, M, 0.09, -0.02, zt - 0.033, [0.9, 0.82, 0.72], false, v + 3);
    }
    ablegen(K, 'weg_holz', U);
    gehen(K, L, b, zt, 'wood');
    return { n, zt };
  }
  // one walks on it: pieces of half a metre, each turned with the curve (gb_3d.js gedreht: about (x, y) of the thing's frame) and laid at the ground's
  // height there (gb_weg3d.js); art: how it sounds underfoot ('wood', 'stone')
  function gehen(K, L, b, z, art) {
    const Z = zug(L),
      n = Math.max(1, Math.round(Z.L / 0.5)),
      l = Z.L / n / 2 + 0.03;
    for (let i = 0; i < n; i++) {
      const q = Z.bei(((i + 0.5) * Z.L) / n);
      K.W.push([
        -l,
        l,
        -b / 2,
        b / 2,
        z,
        { x: q.p[0], y: q.p[1], w: (Math.atan2(q.u[1], q.u[0]) * 180) / Math.PI },
        art,
      ]);
    }
  }

  // ---------------- the way itself ----------------
  const BELAEGE = [
    { id: 'kies', name: 'Kies', text: 'rund und hell, der Regen versickert' },
    { id: 'splitt', name: 'Splitt', text: 'kantig und fest, auch mit der Schubkarre' },
    { id: 'mulch', name: 'Rindenmulch', text: 'weich, aus eigenem Häcksel' },
    { id: 'platten', name: 'Naturstein', text: 'unregelmäßige Platten, der Kurve angepasst' },
    { id: 'tritt', name: 'Trittsteine', text: 'im Schrittmaß durch den Rasen' },
    { id: 'gras', name: 'Gemähter Pfad', text: 'kurz gemäht durch die hohe Wiese' },
    { id: 'bohlen', name: 'Holzbohlen', text: 'liegen wie ein Fächer in der Kurve' },
  ];
  const NAME = {
    kies: 'Kiesweg',
    splitt: 'Splittweg',
    mulch: 'Rindenmulchweg',
    platten: 'Natursteinweg',
    tritt: 'Trittsteine',
    gras: 'Gemähter Pfad',
    bohlen: 'Bohlenweg',
  };
  // (which edgings make sense: stepping stones, a mown path and boards have none)
  // natur-hirnholz: coverings that live in files of their own (gb_mehr_hirnholz.js adds 'hirnholz'): id → (K, T0, o, B, { L, G, b, k, band }) => B
  const MEHR = {},
    MEHR_RAT = {}, // … what the adviser says of them: id → B → [[level, key, sentence, more] …] (gbau/gb_pflaster.js)
    MEHR_REIN = [], // … (o as given, r as kept) → cleans what only they know
    MEHR_WAHL = []; // … and their choices, shown only for them (wenn)
  const MIT_RAND = new Set(['kies', 'splitt', 'mulch', 'platten']),
    MIT_TUER = new Set(['kies', 'splitt', 'mulch', 'platten', 'tritt']);
  function weg(K, T0, o, B) {
    const f = o.f,
      art = o.belag,
      rd = MIT_RAND.has(art) ? o.rand : 'weich',
      b = f.b,
      L = F.kurve(f.p, false, 0.25),
      G = F.laenge(L),
      k = 7,
      // where it runs into another way it widens like a funnel
      // (its end lies on the middle of the other: widest where it leaves the other's edge, then narrowing over a good metre)
      trichter = s => (s < b * 0.5 ? glatt(0, b * 0.45, s) : Math.pow(1 - clamp((s - b * 0.5) / 1.25, 0, 1), 2)) * 0.72,
      // … and before a door it is as wide as the step there and comes straight up to it
      tuer = MIT_TUER.has(art) ? o.tuer || 'ohne' : 'ohne',
      vorn = tuer === 'anfang' || tuer === 'beide',
      hinten = tuer === 'ende' || tuer === 'beide',
      tw = Math.max(0, 1.16 / b - 1),
      weite = s =>
        1 +
        (o.muend === 'anfang' || o.muend === 'beide' ? trichter(s) : 0) +
        (o.muend === 'ende' || o.muend === 'beide' ? trichter(G - s) : 0) +
        (vorn ? tw * (1 - glatt(0.4, 1.3, s)) : 0) +
        (hinten ? tw * (1 - glatt(0.4, 1.3, G - s)) : 0),
      kante = rd !== 'weich',
      band = (mehr, natur = 1, kappe = kante ? 0.1 : art === 'platten' ? 0.24 : 0.6) =>
        F.band(L, b + mehr, {
          natur: natur * (b / (b + mehr)),
          k,
          kappe: [vorn ? 0 : kappe, hinten ? 0 : kappe],
          weite,
        });
    B.drape = true;
    B.top = 0.1;
    B.name = NAME[art] || T0.name;
    B.bare = true;
    if (MEHR[art]) return MEHR[art](K, T0, o, B, { L, G, b, k, weite, band }); // natur-hirnholz
    // the step before a door: one broad slab, laid straight, its back a hand's breadth from the wall. What is laid stone by stone ends before it
    const stufen = [],
      S0 = platten3(),
      weg0 = zug(L),
      Lp = G > 1.6 && (vorn || hinten) ? stueckWeg(L, vorn ? 0.52 : 0, G - (hinten ? 0.52 : 0)) : L;
    for (const [da, s, um] of [
      [vorn, 0, 1],
      [hinten, G, -1],
    ]) {
      if (!da) continue;
      const q = weg0.bei(s),
        u = [q.u[0] * um, q.u[1] * um],
        n = [-u[1], u[0]],
        h = 0.6 + 0.04 * rnd(s, k + 151),
        P = bruch(
          [
            [0.02, -h],
            [0.46, -h * 0.97],
            [0.485, h * 0.96],
            [0.02, h],
          ].map(([x, y]) => [q.p[0] + u[0] * x + n[0] * y, q.p[1] + u[1] * x + n[1] * y]),
          31 + s,
          0.016
        );
      leg(S0[s ? 1 : 0], { ax: 'z', P, a0: -0.04, a1: 0.078, r: 0.016, w: 0.005, k: 31 }, u[0] * 0.012, u[1] * 0.012);
      stufen.push(P);
      const m = [q.p[0] + u[0] * 0.25, q.p[1] + u[1] * 0.25];
      K.W.push([-0.24, 0.24, -h, h, 0.08, { x: m[0], y: m[1], w: (Math.atan2(u[1], u[0]) * 180) / Math.PI }, 'stone']);
    }
    if (stufen.length) {
      ablegen3(K, S0);
      K.fl('Garten', 'Antrittsplatte aus Naturstein, 120 × 45 cm, 8 cm stark', stufen.length, 'Stück');
    }
    const frei = Q => (stufen.length ? Q.filter(e => !stufen.some(P => F.abstand(P, e.x, e.y) > -0.05)) : Q);
    const A = G * b,
      // feet keep to the middle, not to a ruler's line
      mitte = (x, y) => {
        const q = nah(L, x, y);
        return 1 - glatt(b * 0.1, b * 0.37, q.d + 0.09 * b * F.welle(q.s * 1.1, k + 21));
      },
      // what grows along both edges and here and there on the way itself, off the middle
      gruen = (P, wie, dicht = 1, weg = 0) => {
        const q =
          P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) < 0
            ? P.slice().reverse()
            : P;
        return SELBST.leicht ? [] : frei(GBWEGGRUEN.saum(zug([...q, q[0]]), { k, wie, dicht, weg }));
      },
      // fallen leaves in their season, on a covering z high
      blaetter = z => (SELBST.leicht ? [] : frei(GBWEGGRUEN.laub(weg0, { k, b, z })));
    if (art === 'gras') {
      // the vegetation template mows it: short lawn along the way, whatever grows beside it
      B.bare = false;
      B.klasse = 1;
      B.rang = 1;
      // natur-szenen: as wide as a room it is a mown place, not a path – no trodden patches through its middle, the garden's lawn stays
      if (b >= 1.8) B.name = 'Gemähter Platz';
      else {
        // where one walks the sod wears thin: dry, lighter patches one after another, a little to the left, a little to the right – never a line
        for (let s = 0.3 + 0.7 * rnd(1, k + 161), i = 0; s < G - 0.6; i++) {
          const l = Math.min(G - 0.2 - s, mix(0.6, 2.1, rnd(i, k + 162))),
            h = mix(1.3, 1.65, rnd(i, k + 165)),
            q = (rnd(i, k + 163) - 0.5) * b * 0.2,
            S = zug(stueckWeg(L, s, s + l)),
            M = [0, 0.25, 0.5, 0.75, 1].map(t => {
              const e = S.bei(t * S.L),
                v = q + 0.05 * F.welle(s + t * l * 1.7, k + 9);
              return [e.p[0] + e.n[0] * v, e.p[1] + e.n[1] * v];
            });
          belag(
            K,
            F.band(M, Math.max(0.24, b * mix(0.26, 0.44, rnd(i, k + 164))), { natur: 1, k: k + 3 + i, kappe: 1 }).P,
            'erde',
            {
              k: k + i * 5,
              lose: 0.4,
              gras: 0,
              hoch: 0.01,
              tritt: 1,
              hell: [h * 0.9, h],
              zelle: 0.3,
            }
          );
          s += l + mix(0.5, 1.8, rnd(i, k + 166));
        }
      }
      // where the mower turned: uncut tufts lean in from both sides
      K.P.push(GBWEGGRUEN.teil(gruen(band(0.06).P, 'wiese', 1), blaetter(0)));
      K.fl('Garten', 'Mähen: alle zwei Wochen, 5 cm hoch', r1(A), 'm²');
    } else if (art === 'tritt') {
      const R = tritte(K, Lp, { b, k }),
        T = platten3(),
        gr = [];
      B.bareForm = [];
      R.forEach((q, i) => {
        const P = bruch(q.P, q.k, 0.012),
          tx = (rnd(q.k, 71) - 0.5) * 0.05,
          ty = (rnd(q.k, 72) - 0.5) * 0.05;
        // set level with the turf: its middle two centimetres over the ground, one side a little deeper than the other
        leg(
          T[Math.floor(rnd(q.k, 68) * 3)],
          { ax: 'z', P, a0: -0.04, a1: 0.02 + 0.012 * rnd(q.k, 69), r: 0.012, w: 0.005, k: q.k },
          tx,
          ty
        );
        // the cut turf round it: a hem of soil and moss, two fingers wide
        const M = q.P.map(p => {
          const d = Math.hypot(p[0] - q.x, p[1] - q.y) || 1;
          return [p[0] + ((p[0] - q.x) / d) * 0.11, p[1] + ((p[1] - q.y) / d) * 0.11];
        });
        belag(K, M, 'erde', { rand: 'weich', k: q.k, lose: 0, gras: 0, hoch: 0.008, zelle: 0.3 });
        B.bareForm.push(q.P);
        K.W.push([-q.a * 0.8, q.a * 0.8, -q.e * 0.8, q.e * 0.8, 0.026, { x: q.x, y: q.y, w: q.w }, 'stone']);
        if (!SELBST.leicht)
          gr.push(...GBWEGGRUEN.saum(zug([...M, M[0]]), { k: q.k + i * 7, wie: 'tritt', dicht: 0.62, weg: 0.07 }));
      });
      ablegen3(K, T);
      K.P.push(GBWEGGRUEN.teil(frei(gr), blaetter(0)));
      K.fl('Garten', 'Trittplatten aus Naturstein, 40 bis 60 cm, 6 cm stark', R.length, 'Stück');
      K.fl('Garten', 'Wegesplitt 2/5 unter den Platten, 5 cm', r2(R.length * 0.012), 'm³');
      B.info = { weg: { lang: r1(G), breit: b, tritte: R.length, schritt: SCHRITT } };
      return B;
    } else if (art === 'bohlen') {
      const R = bohlen(K, L, { b, k });
      B.top = R.zt;
      K.fl('Garten', 'Lärchenbohlen, 14 cm breit, 3,2 cm stark', r1(A * 1.05), 'm²');
      K.holz('Garten', 'Lagerhölzer Robinie oder Lärche', [9, 9], Math.min(4, G), Math.max(2, Math.ceil(G / 4) * 2));
      K.fl('Garten', 'Terrassenschrauben 5 × 80, Edelstahl', R.n * 4, 'Stück');
      K.fl('Garten', 'Schotter 0/32 unter den Lagerhölzern', r2(G * 0.04), 'm³');
      B.info = { weg: { lang: r1(G), breit: b, bohlen: R.n } };
      return B;
    } else {
      const platt = art === 'platten',
        R = band(kante ? 0.02 : 0.16);
      let fuge = [];
      if (platt) {
        // in joints of a hand's breadth at most: chippings when it is edged, else soil and grass
        belag(K, R.P, kante ? 'splitt' : 'erde', { rand: rd, k, lose: 0.5, gras: 0, hoch: 0.022, zelle: 0.4 });
        const weit = Lp === L || !vorn ? weite : s => weite(s + 0.52),
          Q = platten(K, Lp, { b: b - (kante ? 0.05 : 0.02), k, weite: weit, kante, fuge: kante ? 0.028 : 0.042 });
        fuge = SELBST.leicht ? [] : frei(GBWEGGRUEN.fugen(fugen(Lp, b * 0.94, Q, k), { k, z: 0.016 }));
        B.info = { weg: { lang: r1(G), breit: b, platten: Q.length } };
        K.fl('Garten', 'Natursteinplatten 3–5 cm, unregelmäßig gebrochen', r1(A * 0.92), 'm²');
        K.fl('Garten', 'Wegesplitt 2/5 als Bett, 4 cm', r2(A * 0.04), 'm³');
      } else {
        belag(K, R.P, art, { rand: rd, k, gras: 0, tritt: 1, mitte });
        B.info = { weg: { lang: r1(G), breit: b } };
        if (art === 'mulch') K.fl('Garten', 'Mulch oder Häcksel für den Weg, 8 cm', r2(A * 0.08), 'm³');
        else
          K.fl(
            'Garten',
            art === 'splitt' ? 'Wegesplitt 5/8, 4 cm' : 'Wegekies 8/16, 5 cm',
            r2(A * (art === 'splitt' ? 0.04 : 0.05)),
            'm³'
          );
      }
      if (art !== 'mulch') gehen(K, L, b * 0.92, platt ? 0.05 : 0.036, 'stone');
      if (art !== 'mulch') K.fl('Garten', 'Schotter 0/32 als Tragschicht, 12 cm', r2(A * 0.12), 'm³');
      K.fl('Garten', 'Wegevlies, wasserdurchlässig', r1(A * 1.1), 'm²');
      const bl = blaetter(platt ? 0.045 : BELAG[art].z);
      if (kante) {
        const E = F.band(L, b + 0.05, { natur: b / (b + 0.05), k, kappe: 0, weite });
        const m = rand(K, E.l, rd, { k, aussen: 1 }) + rand(K, E.r, rd, { k: k + 40, aussen: -1 });
        randListe(K, m, rd);
        B.bareForm = band(0.24, 1, 0.12).P;
        K.P.push(GBWEGGRUEN.teil([...fuge, ...gruen(band(rd === 'stein' ? 0.42 : 0.26, 1, 0.12).P, 'rand', 0.8)], bl));
      } else {
        B.bareForm = band(-0.1).P;
        K.P.push(GBWEGGRUEN.teil([...fuge, ...gruen(R.P, platt ? 'platten' : art === 'mulch' ? 'mulch' : 'kies')], bl));
      }
    }
    return B;
  }
  // ---------------- the adviser's word (gb_regeln.js) ----------------
  // x: { P: its outline in site metres, site, inP, overlap } → through add(id, level, key, text, why)
  const TIPP = {
    // natur-hirnholz
    hirnholz: [
      'Hirnholz ist bei Nässe glatt: im Frühjahr mit dem Stahlbesen bürsten, Quarzsand einkehren.',
      'Auf Schotter und 5 cm Splitt legen, nie auf Erde: So trocknet es von unten ab. Robinie hält 15 bis 20 Jahre, Eiche 8 bis 12, Lärche 5 bis 8. Am Hang und an der Haustür lieber Stein.',
    ],
    kies: [
      'Kiesweg: 12 cm Schotter, Vlies, darüber höchstens 5 cm Kies.',
      'Dickere Lagen gehen sich wie Sand, und die Schubkarre sinkt ein. Rundkorn 8/16 sieht schön aus; Splitt 5/8 verkeilt sich und liegt fester. Ohne Rand einmal im Jahr nachharken.',
    ],
    splitt: [
      'Splittweg: in zwei Lagen abrütteln, dann trägt er auch Schubkarre und Fahrrad.',
      'Kantiges Korn 5/8 verkeilt sich. 12 cm Schotter darunter, ein leichtes Gefälle zur Seite (2 cm je Meter), damit kein Wasser steht.',
    ],
    mulch: [
      'Rindenmulchweg: jedes zweite Jahr eine Handbreit auffüllen.',
      'Häcksel aus dem eigenen Schnittgut hält zwei bis drei Jahre und geht sich weich. Direkt auf den gemähten Boden, ohne Schotter; am Hang schwemmt Regen ihn ab.',
    ],
    platten: [
      'Natursteinweg: die Platten erst lose auslegen, dann in Splitt setzen.',
      'Große Platten an den Rand, kleine in die Mitte, keine Fuge breiter als drei Finger. 4 cm Splitt auf 12 cm Schotter; in den Fugen wächst mit der Zeit Gras oder Thymian.',
    ],
    tritt: [
      'Trittsteine: den Weg einmal abgehen, bevor die Steine liegen.',
      '62 cm von Mitte zu Mitte sind ein bequemer Schritt, für kleine Leute 55. Ebenerdig setzen, dann fährt der Rasenmäher darüber.',
    ],
    gras: [
      'Gemähter Pfad: alle zwei Wochen eine Mäherbreite.',
      'Der Rest der Wiese darf blühen; der Pfad kann jedes Jahr anders laufen.',
    ],
    bohlen: [
      'Bohlenweg: zwischen den Bohlen einen Zentimeter Luft lassen.',
      'Lärche oder Robinie auf Lagerhölzern, die nicht im Nassen liegen. Bei Regen wird Holz glatt: an steilen Stellen quer aufrauen.',
    ],
  };
  function rat(add, it, x) {
    const o = it.B.o,
      f = it.B.facts,
      nm = f.name,
      site = x.site || {},
      T = TIPP[o.belag];
    if ((site.trees || []).some(t => x.inP([t[0], t[1]], x.P)))
      add(
        it.id,
        'hint',
        'weg-baum',
        `${nm}: ein Baum steht im Weg.`,
        'Einen Punkt neben dem Stamm greifen und zur Seite ziehen – der Weg schwingt dann darum herum. Eine Armlänge Abstand schont die Wurzeln.'
      );
    // through a building of today: more than its end at the door
    // (the site's list names the pavilion also while there is none – it is only an idea; today the old garage stands on that slab)
    const M = F.welt({ x: it.x, y: it.y, az: it.az }, F.kurve(o.f.p, false, 0.4)),
      heute = !(typeof window !== 'undefined' && window.PHASE | 0),
      h = (site.buildings || [])
        .map(b =>
          heute && b.key === 'pavillon'
            ? {
                name: 'Garage',
                g: 'f',
                foot: b.platte || [
                  [0, 0],
                  [4, 0],
                  [4, 4],
                  [0, 4],
                ],
              }
            : b
        )
        .find(b => M.filter(q => x.inP(q, b.foot)).length > 2);
    if (h)
      add(
        it.id,
        'hint',
        'weg-haus',
        `${nm} läuft durch ${{ m: 'den ', f: 'die ', n: 'das ' }[h.g] || ''}${h.name}.`,
        'Besser endet er an der Tür – die Punkte dahinter herausnehmen (Entf).'
      );
    if (T) add(it.id, 'tipp', 'weg-art', T[0], T[1]);
    if (MEHR_RAT[o.belag]) for (const q of MEHR_RAT[o.belag](it.B)) add(it.id, ...q);
  }

  const ratHirn = (add, it) => add(it.id, 'tipp', 'weg-art', ...TIPP.hirnholz); // natur-hirnholz

  // ---------------- the type in the catalogue ----------------
  // a gentle bend for the card, the preview and whoever asks for a way without a line
  const bogen = (b, m = 1) => ({
    p: [
      [-3 * m, -0.9 * m],
      [-1.3 * m, -0.55 * m],
      [0.5 * m, 0.55 * m],
      [2.9 * m, 0.75 * m],
    ],
    b,
  });
  const KARTEN = [
    [
      'kies',
      'Kiesweg',
      'Kies, der weich in den Rasen ausläuft – hell, trocken, der Regen versickert.',
      { belag: 'kies', rand: 'weich' },
      1.2,
    ],
    [
      'kies-stein',
      'Kiesweg mit Feldsteinen',
      'Kies zwischen Feldsteinen, jeder anders – so bleibt der Kies auf dem Weg.',
      { belag: 'kies', rand: 'stein' },
      1.2,
    ],
    [
      'mulch',
      'Rindenmulchweg',
      'Weicher Waldweg aus Häcksel oder Rinde – aus eigenem Schnittgut, jedes zweite Jahr auffüllen.',
      { belag: 'mulch', rand: 'weich' },
      1,
    ],
    [
      'platten',
      'Natursteinweg',
      'Unregelmäßige Platten, der Kurve angepasst, in den Fugen wächst Gras.',
      { belag: 'platten', rand: 'weich' },
      1.1,
    ],
    [
      'tritt',
      'Trittsteine',
      'Flache Steine im Schrittmaß von 62 cm – durch den Rasen, durchs Beet.',
      { belag: 'tritt', rand: 'weich' },
      0.5,
    ],
    [
      'splitt',
      'Splittweg mit Stahlkante',
      'Fester Splitt zwischen schmalen Stahlbändern – auch für Schubkarre und Fahrrad.',
      { belag: 'splitt', rand: 'stahl' },
      1.2,
    ],
    [
      'bohlen',
      'Bohlenweg',
      'Holzbohlen, die in der Kurve wie ein Fächer liegen – für nasse Stellen.',
      { belag: 'bohlen', rand: 'weich' },
      1.1,
    ],
    [
      'gras',
      'Gemähter Pfad',
      'Ein kurz gemähter Streifen durch die hohe Wiese – kostet nichts, führt überall hin.',
      { belag: 'gras', rand: 'weich' },
      1.1,
    ],
  ].map(([id, name, text, o, b]) => ({ id, name, text, o, f: bogen(b, id === 'tritt' ? 0.8 : 1) }));
  const SORTEN = {
    typen: (H, KLEIN) => [
      {
        id: 'weg-frei',
        name: 'Weg',
        gruppe: 'Flächen und Beete',
        regal: 'Wege – mit der Maus gezeichnet',
        kind: 'klein',
        fl: true,
        frei: 'linie',
        breit: [0.3, 1.2, 4],
        text: 'Mit gedrückter Maus gezeichnet, wird von selbst rund: Kies, Mulch, Naturstein, Trittsteine, Bohlen oder ein gemähter Pfad.',
        def: Object.assign(
          H({ w: 6, d: 2, h: 0.1, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: 'weg-frei', regen: false }),
          { belag: 'kies', rand: 'weich', muend: 'ohne', tuer: 'ohne' }
        ),
        gr: [],
        lim: { w: [0.3, 160], d: [0.3, 160], h: [0.1, 0.1] },
        fest: KLEIN,
        form: () => bogen(1.2),
        rein: (o, r) => MEHR_REIN.forEach(f => f(o, r)),
        zeichen: { fuell: '#c9c2b2' },
        wahl: [
          { k: 'belag', name: 'Belag', def: 'kies', opt: BELAEGE },
          { k: 'rand', name: 'Rand', def: 'weich', opt: RAENDER, wenn: o => MIT_RAND.has(o.belag) },
          {
            k: 'muend',
            name: 'Einmündung',
            def: 'ohne',
            opt: [
              { id: 'ohne', name: 'keine', text: 'beide Enden gleich breit' },
              { id: 'anfang', name: 'am Anfang', text: 'weitet sich, wo er beginnt' },
              { id: 'ende', name: 'am Ende', text: 'weitet sich, wo er endet' },
              { id: 'beide', name: 'beide', text: '' },
            ],
            wenn: o => MIT_RAND.has(o.belag),
          },
          ...MEHR_WAHL, // natur-hirnholz
          {
            k: 'tuer',
            name: 'Vor der Tür',
            def: 'ohne',
            opt: [
              { id: 'ohne', name: 'keine', text: 'läuft aus wie überall' },
              { id: 'anfang', name: 'am Anfang', text: 'eine breite Antrittsplatte, wo er beginnt' },
              { id: 'ende', name: 'am Ende', text: 'eine breite Antrittsplatte, wo er endet' },
              { id: 'beide', name: 'beide', text: '' },
            ],
            wenn: o => MIT_TUER.has(o.belag),
          },
        ],
        karten: KARTEN,
      },
    ],
    klein: { 'weg-frei': weg },
    ganz: {},
  };
  return Object.assign(SELBST, {
    MEHR, // natur-hirnholz
    MEHR_WAHL,
    MEHR_RAT,
    MEHR_REIN,
    PFLASTER,
    ratHirn,
    SORTEN,
    BELAEGE,
    RAENDER,
    NAME,
    KARTEN,
    MIT_RAND,
    MIT_TUER,
    SCHRITT,
    zug,
    belag,
    RAND,
    BELAG,
    rauschbild,
    rausch,
    ort,
    rand,
    randListe,
    platten,
    tritte,
    bohlen,
    gehen,
    rat,
    kuppe,
    quader,
    hochkant,
    buschel,
    sammler,
    stueck,
    punkt,
    ablegen,
    bogen,
  });
})();
if (typeof window !== 'undefined') window.GBWEG = GBWEG;
