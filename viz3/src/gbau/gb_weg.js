// ===================== natur-wege 1: ways that follow a hand-drawn line, their coverings and edgings (GBWEG, pure) =====================
// Falko, 22.12.2026: „die Kieswege sollen rund sein können … Rundungen sollen integriert werden, beziehungsweise sich ergeben, auch beim Ziehen
// der Wege“. A way is a free form (gb_form.js: o.f = { p, b }) with a covering (o.belag) and an edging (o.rand). Here are its parts, its list and
// its card data; the pictures of gravel, bark … are painted in gb_weg3d.js, drawn by hand it is in gg/gg_zeichnen.js.
// For every free form (beds, places … may use them, so that they match the ways):
//   GBWEG.belag(K, P, art, o)   a covering laid into the outline P (own frame) – art: 'kies' | 'splitt' | 'mulch' | 'erde'
//                                 o: { rand: 'weich' (thins out into the lawn) | anything else (ends at its edging), k: seed, lose: 0 … 1 loose
//                                 stones on it, gras: 0 … 1 blades hanging over the edge, hoch: m above the ground }
//   GBWEG.rand(K, L, art, o)    an edging along the line L – art: 'stein' | 'holz' | 'stahl' | 'klinker'
//                                 o: { zu: L is closed, k: seed, aussen: ±1 the side away from the covering (left of L: 1) } → metres
//   GBWEG.randListe(K, m, art)  … and what it takes, for the list
//   GBWEG.platten(K, L, o) .tritte(K, L, o) .bohlen(K, L, o)   slabs, stepping stones, boards along a line
//   GBWEG.RAENDER               the choices of o.rand for a type's wahl
// The triangles of small loose things are collected into one part each (K.netz), so a way costs three or four draw calls, however long it is.
import { GBFORM } from './gb_form.js';
import { GBGEL } from './gb_gelaende.js';
export const GBWEG = (() => {
  const F = GBFORM,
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
  // how the width swings along a way (as GBFORM.band does it for natur 1), [left, right] in metres
  const halbe = (b, s, k, weite) => {
    const w = weite ? weite(s) : 1;
    return [(b / 2) * w * (1 + 0.16 * F.welle(s, k + 1)), (b / 2) * w * (1 + 0.16 * F.welle(s, k + 7))];
  };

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
  // a stone half in the ground, a pebble: a dome over a ragged ring – n sides, h high, a × b wide, turned by w; ringe 2: a shoulder more
  function kuppe(S, x, y, z, a, b, h, w, c, o = {}) {
    stueck(S);
    const n = o.n || 5,
      k = o.k || 0,
      co = Math.cos(w),
      si = Math.sin(w),
      ring = [];
    for (const [f, zz, nz] of o.ringe === 2
      ? [
          [1, 0, 0.15],
          [0.82, 0.68, 0.9],
        ]
      : [[1, 0, 0.45]]) {
      const R = [];
      for (let i = 0; i < n; i++) {
        const g = (i / n) * TAU + (rnd(k + i * 3.1, 3) - 0.5) * (1.6 / n),
          r = f * (0.84 + 0.3 * rnd(k + i * 1.7, 4)),
          ex = Math.cos(g) * a * r,
          ey = Math.sin(g) * b * r,
          nx = Math.cos(g) / a,
          ny = Math.sin(g) / b,
          nl = Math.hypot(nx, ny) || 1,
          X = x + ex * co - ey * si,
          Y = y + ex * si + ey * co;
        R.push(
          punkt(
            S,
            X,
            Y,
            z + h * zz * (0.9 + 0.2 * rnd(k + i, 5)),
            (nx * co - ny * si) / nl,
            (nx * si + ny * co) / nl,
            nz,
            c,
            X,
            Y + zz * h
          )
        );
      }
      ring.push(R);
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
      if (ring.length > 1) S.tri.push(ring[0][i], ring[0][j], O[j], ring[0][i], O[j], O[i]);
      S.tri.push(O[i], O[j], t);
    }
  }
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
      seite = (A, N, w, h) => {
        const t = o.uv || [0, 0],
          I = A.map((q, i) =>
            punkt(S, q[0], q[1], q[2], N[0], N[1], N[2], c, t[0] + [0, w, w, 0][i], t[1] + [0, 0, h, h][i])
          );
        S.tri.push(I[0], I[1], I[2], I[0], I[2], I[3]);
      },
      d = z1 - z0;
    seite([E(-1, -1, z1), E(1, -1, z1), E(1, 1, z1), E(-1, 1, z1)], [0, 0, 1], hl * 2, hb * 2);
    seite([E(-1, -1, z0), E(1, -1, z0), E(1, -1, z1), E(-1, -1, z1)], [-v[0], -v[1], 0], hl * 2, d);
    seite([E(1, 1, z0), E(-1, 1, z0), E(-1, 1, z1), E(1, 1, z1)], [v[0], v[1], 0], hl * 2, d);
    seite([E(1, -1, z0), E(1, 1, z0), E(1, 1, z1), E(1, -1, z1)], [u[0], u[1], 0], hb * 2, d);
    seite([E(-1, 1, z0), E(-1, -1, z0), E(-1, -1, z1), E(-1, 1, z1)], [-u[0], -u[1], 0], hb * 2, d);
  }
  // a band on edge along a line: bent timber, sheet steel – t thick, from z0 to z1 (both may change with s)
  function hochkant(S, L, t, z0, z1, c, zu = false) {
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
      R.push([
        punkt(S, l[0], l[1], u0, nx, ny, 0, c, s, 0),
        punkt(S, l[0], l[1], u1, nx, ny, 0, c, s, u1 - u0),
        punkt(S, l[0], l[1], u1, 0, 0, 1, c, s, u1 - u0),
        punkt(S, r[0], r[1], u1, 0, 0, 1, c, s, u1 - u0 + t),
        punkt(S, r[0], r[1], u1, -nx, -ny, 0, c, s, u1 - u0 + t),
        punkt(S, r[0], r[1], u0, -nx, -ny, 0, c, s, 2 * (u1 - u0) + t),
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
  // z: how high it lies, saum: the width over which a soft edge thins out, lose: loose stones per m² and per metre of edge, [size least, greatest]
  const BELAG = {
    kies: { m: 'weg_kies', z: 0.036, saum: 0.26, lose: [5, 9], g: [0.011, 0.026], c: 'kies' },
    splitt: { m: 'weg_splitt', z: 0.034, saum: 0.2, lose: [4, 8], g: [0.008, 0.018], c: 'splitt' },
    mulch: { m: 'weg_mulch', z: 0.045, saum: 0.24, lose: [7, 10], g: [0.016, 0.042], c: 'mulch' },
    erde: { m: 'weg_erde', z: 0.02, saum: 0.3, lose: [0.6, 1.2], g: [0.01, 0.03], c: 'erde' },
  };
  // the tones of what lies loose (linear light)
  const TON = {
    kies: [
      [0.34, 0.31, 0.26],
      [0.46, 0.42, 0.35],
      [0.24, 0.225, 0.2],
      [0.55, 0.52, 0.46],
      [0.3, 0.24, 0.18],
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
  function belag(K, P0, art, o = {}) {
    const B = BELAG[art] || BELAG.kies,
      k = o.k || 0,
      weich = (o.rand || 'weich') === 'weich',
      saum = weich ? B.saum : 0.07,
      z0 = o.hoch ?? B.z,
      // (anticlockwise: the inside is to its left)
      P =
        P0.reduce((s, q, i) => s + q[0] * P0[(i + 1) % P0.length][1] - P0[(i + 1) % P0.length][0] * q[1], 0) < 0
          ? P0.slice().reverse()
          : P0,
      N = F.netz(P, o.zelle || 0.55, saum),
      n = N.s.length,
      pos = new Array(n * 3),
      f = new Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = N.pos[i * 2],
        y = N.pos[i * 2 + 1],
        s = N.s[i],
        // a soft edge: the cover falls to nothing and with it the height; trodden in the middle, a little moss and dust at the sides
        d = weich ? glatt(0, saum, s + (rnd(Math.round(x * 5) + Math.round(y * 5) * 31, k) - 0.5) * 0.12) : 1,
        rand = 1 - glatt(0.04, 0.5, s);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = weich ? mix(0.008, z0, glatt(0, saum * 1.3, s)) : z0 - 0.006 * (1 - glatt(0, 0.1, s));
      f[i * 4] = 1 - 0.1 * rand;
      f[i * 4 + 1] = 1 - 0.07 * rand;
      f[i * 4 + 2] = 1 - 0.15 * rand;
      f[i * 4 + 3] = weich ? (s <= 1e-6 ? 0 : 0.1 + 0.9 * d) : 1;
    }
    K.netz(B.m, { pos, tri: N.tri, f });
    // what lies loose on it and beyond a soft edge: pebbles, chips of bark, a few dry leaves, blades of grass over the edge
    const S = sammler(),
      L = [...P, P[0]],
      Z = zug(L),
      A = F.inhalt(P),
      kl = clamp(o.lose ?? 1, 0, 1),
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
          // most lie on the thinning band, single ones a hand's width out in the lawn
          w = (rnd(i, k + 72) - 0.35) * 0.3 + (rnd(i, k + 73) > 0.9 ? -0.14 : 0),
          x = q.p[0] + q.n[0] * w,
          y = q.p[1] + q.n[1] * w;
        stein(x, y, w > 0 ? mix(0.008, z0, glatt(0, saum * 1.3, w)) : 0.006, 1.05, i + 5000);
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
    const nL = Math.round(A * 0.35 * kl);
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
  const RAENDER = [
    { id: 'weich', name: 'verläuft', text: 'läuft in den Rasen aus, ohne Einfassung' },
    { id: 'stein', name: 'Feldsteine', text: 'jeder anders, ein Drittel im Boden' },
    { id: 'holz', name: 'Holz', text: 'gebogene Robinie an Pflöcken' },
    { id: 'stahl', name: 'Stahl', text: 'schmales Band, rostet warm' },
    { id: 'klinker', name: 'Klinker', text: 'quer gelegt, in Splitt' },
  ];
  function rand(K, L, art, o = {}) {
    if (!L || L.length < 2 || art === 'weich' || !art) return 0;
    const k = (o.k || 0) + 11,
      zu = !!o.zu,
      Z = zug(L, zu),
      G = Z.L,
      au = o.aussen || 1;
    if (art === 'stein') {
      // field stones one beside another, each its own size, sunk by a third, not in one line
      const T = [sammler(), sammler(), sammler()];
      let s = 0.05,
        i = 0;
      while (s < G - 0.04 && i < 900) {
        const a = 0.075 + 0.075 * Math.pow(rnd(i, k), 1.4) + (rnd(i, k + 1) > 0.93 ? 0.05 : 0),
          q = Z.bei(s + a),
          b = a * (0.62 + 0.3 * rnd(i, k + 2)),
          h = b * (0.62 + 0.4 * rnd(i, k + 3)),
          v = (rnd(i, k + 4) - 0.5) * 0.045,
          w = Math.atan2(q.u[1], q.u[0]) + (rnd(i, k + 5) - 0.5) * 0.5;
        kuppe(
          T[Math.floor(rnd(i, k + 6) * 3)],
          q.p[0] + q.n[0] * v,
          q.p[1] + q.n[1] * v,
          -h * 0.25,
          a,
          b,
          h * 1.25,
          w,
          null,
          {
            n: 8,
            ringe: 2,
            k: i * 9 + k,
          }
        );
        s += a * 2 * (0.9 + 0.12 * rnd(i, k + 7));
        i++;
      }
      T.forEach((S, j) => ablegen(K, 'weg_feld' + (j + 1), S));
    } else if (art === 'klinker') {
      // bricks laid across, each a little askew and of its own red
      const S = sammler(),
        st = 0.112;
      const n = Math.max(1, Math.round(G / st));
      for (let i = 0; i < n; i++) {
        const q = Z.bei(((i + 0.5) / n) * G),
          f = 0.72 + 0.5 * rnd(i, k),
          e = rnd(i, k + 1),
          c = e > 0.86 ? [0.11 * f, 0.075 * f, 0.07 * f] : [0.27 * f, (0.105 + 0.03 * e) * f, 0.07 * f],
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
          f = 0.8 + 0.4 * rnd(j, k + 1),
          v = (rnd(j, k + 2) - 0.5) * 0.016;
        for (let i = 0; i <= m; i++) {
          const q = Z.bei(a + ((b - a) * i) / m);
          T.push([q.p[0] + q.n[0] * v, q.p[1] + q.n[1] * v]);
        }
        hochkant(S, T, 0.034 + 0.01 * rnd(j, k + 3), -0.03, s => h + 0.008 * F.welle(s * 1.7, j + k), [
          0.235 * f,
          0.17 * f,
          0.105 * f,
        ]);
        for (const t of [0.12, b - a - 0.12, ...(b - a > 1.7 ? [(b - a) / 2] : [])]) Q.push([a + t, j]);
      }
      // round pegs with chamfered tops
      Q.forEach(([s, j], i) => {
        const q = Z.bei(s),
          c = [0.2, 0.145, 0.09].map(v => v * (0.75 + 0.5 * rnd(i, k + 8)));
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
      ablegen(K, 'weg_rand', S);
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
      A.push(punkt(S, x + co * r, y + si * r, -0.02, co, si, 0, c));
      B.push(punkt(S, x + co * r, y + si * r, h - 0.012, co, si, 0.35, c));
      C.push(
        punkt(
          S,
          x + co * r * 0.72,
          y + si * r * 0.72,
          h,
          co * 0.3,
          si * 0.3,
          1,
          c.map(v => v * 1.35)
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
      c.map(v => v * 1.35)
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
    let n = 0;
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
      const hoch = 0.05 + (rnd(c.k, 67) - 0.5) * 0.008;
      K.stein('gel_stein' + (1 + Math.floor(rnd(c.k, 68) * 3)), {
        ax: 'z',
        P: bruch(Q, c.k),
        a0: -0.01,
        a1: hoch,
        r: 0.011,
        w: 0.004,
        k: c.k,
      });
      n++;
    }
    return n;
  }
  // stepping stones at a walking pace: the middle of one to the middle of the next, a little left and right of the line as feet fall
  const SCHRITT = 0.62;
  function tritte(K, L, o = {}) {
    const Z = zug(L),
      n = Math.max(1, Math.round((Z.L - 0.4) / SCHRITT) + 1),
      st = n > 1 ? (Z.L - 0.4) / (n - 1) : 0,
      k = o.k || 0,
      b = o.b || 0.45,
      R = [];
    for (let i = 0; i < n; i++) {
      const q = Z.bei(n > 1 ? 0.2 + i * st : Z.L / 2),
        v = (i % 2 ? 1 : -1) * 0.035 + (rnd(i, k + 101) - 0.5) * 0.05,
        x = q.p[0] + q.n[0] * v,
        y = q.p[1] + q.n[1] * v,
        a = clamp(b * 0.5, 0.17, 0.32) * (0.94 + 0.16 * rnd(i, k + 102)),
        e = clamp(st * 0.42 || 0.24, 0.16, 0.27) * (0.92 + 0.16 * rnd(i, k + 103)),
        w = Math.atan2(q.n[1], q.n[0]) + (rnd(i, k + 104) - 0.5) * 0.5,
        m = 7 + Math.floor(rnd(i, k + 105) * 3),
        P = [];
      for (let j = 0; j < m; j++) {
        const g = ((j + (rnd(i * 13 + j, k + 106) - 0.5) * 0.45) / m) * TAU,
          r = Math.pow(Math.pow(Math.abs(Math.cos(g)), 2.6) + Math.pow(Math.abs(Math.sin(g)), 2.6), -1 / 2.6),
          f = 0.9 + 0.13 * rnd(i * 13 + j, k + 107),
          px = Math.cos(g) * r * a * f,
          py = Math.sin(g) * r * e * f;
        P.push([x + px * Math.cos(w) - py * Math.sin(w), y + px * Math.sin(w) + py * Math.cos(w)]);
      }
      R.push({ x, y, P, w: (w * 180) / Math.PI, a, e, k: i * 17 + k });
    }
    return R;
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
        f = 0.8 + 0.42 * rnd(i, k + 111),
        alt = rnd(i, k + 112) > 0.82,
        c = alt ? [0.21 * f, 0.185 * f, 0.155 * f] : [0.26 * f, 0.195 * f, 0.13 * f],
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
          uv: [rnd(i, k + 117) * 3, rnd(i, k + 118) * 3],
          // (a bend to the left: narrower on the left, where the board's direction points)
          keil: (st * e) / 2,
        }
      );
    });
    ablegen(K, 'weg_bohle', S);
    const U = sammler();
    for (const v of [-1, 1]) {
      const M = [];
      for (let i = 0, m = Math.max(2, Math.ceil(Z.L / 0.3)); i <= m; i++) {
        const q = Z.bei((Z.L * i) / m),
          e = v * (b / 2 - 0.14);
        M.push([q.p[0] + q.n[0] * e, q.p[1] + q.n[1] * e]);
      }
      hochkant(U, M, 0.09, -0.02, zt - 0.033, [0.13, 0.1, 0.07]);
    }
    ablegen(K, 'weg_kante', U);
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
    MEHR_WAHL = []; // … and their choices, shown only for them (wenn)
  const MIT_RAND = new Set(['kies', 'splitt', 'mulch', 'platten']);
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
      weite = s =>
        1 +
        (o.muend === 'anfang' || o.muend === 'beide' ? trichter(s) : 0) +
        (o.muend === 'ende' || o.muend === 'beide' ? trichter(G - s) : 0),
      kante = rd !== 'weich',
      band = (mehr, natur = 1, kappe = kante ? 0.1 : art === 'platten' ? 0.24 : 0.6) =>
        F.band(L, b + mehr, { natur: natur * (b / (b + mehr)), k, kappe, weite });
    B.drape = true;
    B.top = 0.1;
    B.name = NAME[art] || T0.name;
    B.bare = true;
    const A = G * b;
    if (MEHR[art]) return MEHR[art](K, T0, o, B, { L, G, b, k, weite, band }); // natur-hirnholz
    if (art === 'gras') {
      // the vegetation template mows it: short lawn along the way, whatever grows beside it; a trace of bare earth where one walks
      B.bare = false;
      B.klasse = 1;
      B.rang = 1;
      belag(K, F.band(L, Math.max(0.16, b * 0.3), { natur: 1, k: k + 3, kappe: 0.8 }).P, 'erde', {
        k,
        lose: 0.4,
        gras: 0.6,
        hoch: 0.012,
      });
      K.fl('Garten', 'Mähen: alle zwei Wochen, 5 cm hoch', r1(A), 'm²');
    } else if (art === 'tritt') {
      const R = tritte(K, L, { b, k });
      B.bareForm = [];
      for (const q of R) {
        K.stein('gel_stein' + (1 + Math.floor(rnd(q.k, 68) * 3)), {
          ax: 'z',
          P: bruch(q.P, q.k, 0.01),
          a0: -0.03,
          a1: 0.042 + 0.008 * rnd(q.k, 69),
          r: 0.013,
          w: 0.005,
          k: q.k,
        });
        B.bareForm.push(q.P);
        K.W.push([-q.a * 0.8, q.a * 0.8, -q.e * 0.8, q.e * 0.8, 0.045, { x: q.x, y: q.y, w: q.w }, 'stone']);
      }
      // blades that lean over the stones' edges
      const S = sammler();
      R.forEach((q, i) =>
        q.P.forEach((p, j) => {
          for (let m = 0; m < 2; m++) {
            const t = rnd(i * 31 + j * 7 + m, 120),
              n = q.P[(j + 1) % q.P.length],
              x = mix(p[0], n[0], t),
              y = mix(p[1], n[1], t),
              d = Math.hypot(q.x - x, q.y - y) || 1;
            if (rnd(i * 31 + j * 7 + m, 121) > 0.35)
              buschel(
                S,
                x - ((q.x - x) / d) * 0.02,
                y - ((q.y - y) / d) * 0.02,
                (q.x - x) / d,
                (q.y - y) / d,
                i * 50 + j * 5 + m,
                0.075,
                3
              );
          }
        })
      );
      ablegen(K, 'weg_lose', S);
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
      if (platt) {
        // in joints of a hand's breadth at most: chippings when it is edged, else soil and grass
        belag(K, R.P, kante ? 'splitt' : 'erde', { rand: rd, k, lose: 0.5, gras: kante ? 0.3 : 1, hoch: 0.022 });
        if (!kante) fugengras(K, L, b, k);
        const n = platten(K, L, { b: b - (kante ? 0.05 : 0.02), k, weite, kante, fuge: kante ? 0.026 : 0.036 });
        B.info = { weg: { lang: r1(G), breit: b, platten: n } };
        K.fl('Garten', 'Natursteinplatten 3–5 cm, unregelmäßig gebrochen', r1(A * 0.92), 'm²');
        K.fl('Garten', 'Wegesplitt 2/5 als Bett, 4 cm', r2(A * 0.04), 'm³');
      } else {
        belag(K, R.P, art, { rand: rd, k });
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
      if (kante) {
        const E = F.band(L, b + 0.05, { natur: b / (b + 0.05), k, kappe: 0, weite });
        const m = rand(K, E.l, rd, { k, aussen: 1 }) + rand(K, E.r, rd, { k: k + 40, aussen: -1 });
        randListe(K, m, rd);
        B.bareForm = band(0.24, 1, 0.12).P;
      } else B.bareForm = band(-0.1).P;
    }
    return B;
  }
  // grass standing in the joints of a slab path
  function fugengras(K, L, b, k) {
    const Z = zug(L),
      S = sammler(),
      n = Math.min(500, Math.round(Z.L * b * 16));
    for (let i = 0; i < n; i++) {
      const q = Z.bei(rnd(i, k + 131) * Z.L),
        v = (rnd(i, k + 132) - 0.5) * b,
        a = rnd(i, k + 133) * TAU;
      buschel(S, q.p[0] + q.n[0] * v, q.p[1] + q.n[1] * v, Math.cos(a), Math.sin(a), i * 11 + 900, 0.06, 2);
    }
    ablegen(K, 'weg_lose', S);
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
    const M = F.welt({ x: it.x, y: it.y, az: it.az }, F.kurve(o.f.p, false, 0.4)),
      h = (site.buildings || []).find(b => M.filter(q => x.inP(q, b.foot)).length > 2);
    if (h)
      add(
        it.id,
        'hint',
        'weg-haus',
        `${nm} läuft durch ${h.name}.`,
        'Besser endet er an der Tür – die Punkte dahinter herausnehmen (Entf).'
      );
    if (T) add(it.id, 'tipp', 'weg-art', T[0], T[1]);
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
          { belag: 'kies', rand: 'weich', muend: 'ohne' }
        ),
        gr: [],
        lim: { w: [0.3, 160], d: [0.3, 160], h: [0.1, 0.1] },
        fest: KLEIN,
        form: () => bogen(1.2),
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
        ],
        karten: KARTEN,
      },
    ],
    klein: { 'weg-frei': weg },
    ganz: {},
  };
  return {
    MEHR, // natur-hirnholz
    MEHR_WAHL,
    ratHirn,
    SORTEN,
    BELAEGE,
    RAENDER,
    NAME,
    KARTEN,
    MIT_RAND,
    SCHRITT,
    zug,
    belag,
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
    ablegen,
    bogen,
  };
})();
if (typeof window !== 'undefined') window.GBWEG = GBWEG;
