// ===================== natur-budget 2b: walls and roofs as they are made, board by board, tile by tile (GBBFEIN, pure, imports nothing) =====================
// Falko, 22.12.2026: „Umso höher das Budget pro Gebäude, desto besser wird es“ – and one sees it: rough boards of any width whose ends hang unevenly
// under roofing felt held down by battens; planed boards lapped one over the other under plain tiles with round tails.
// A part of gb_bau.js stays what it is – one box for a piece of wall, one prism for a side of the roof: the list, the building plan, the phases and the
// colliders read it as ever. gb_budget_bau.js only writes p.fein on it ({ art, … }), and gb_3d.js geoOf asks here for its surface:
//   GBBFEIN.geo(p) → { pos, nor, uv } (Float32Array, three points a triangle, in the group's frame: x, z up, −y) or null
//   GBBFEIN.laengs(p) → how the grain runs along a slanting timber of any building (gb_3d.js geoOf), or null
// Texture coordinates are metres as everywhere (core/geo.js siteUV): 'fassV' u across the board, v along it; 'fassH' u along, v across. Every board
// takes a board of the photo for itself (fein.foto: [its width in metres, how many there are]), so no joint of the photo runs through a real board.
export const GBBFEIN = (() => {
  // numbers from a place, not from chance: the same building looks the same every time
  const zuf = (i, k = 0) => {
    const s = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453;
    return s - Math.floor(s);
  };
  // a growing mesh; points in the building's frame (x, y, z up)
  function netz() {
    const P = [],
      N = [],
      U = [];
    const punkt = (p, n, u) => {
      P.push(p[0], p[2], -p[1]);
      N.push(n[0], n[2], -n[1]);
      U.push(u[0], u[1]);
    };
    // three corners, their outer side towards aus; n: their normals where the face shall look rounded
    function drei(a, b, c, ua, ub, uc, aus, n) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        k = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        l = Math.hypot(k[0], k[1], k[2]);
      if (l < 1e-9) return;
      const s = k[0] * aus[0] + k[1] * aus[1] + k[2] * aus[2] < 0 ? -1 : 1,
        m = [(s * k[0]) / l, (s * k[1]) / l, (s * k[2]) / l];
      punkt(a, n ? n[0] : m, ua);
      if (s > 0) {
        punkt(b, n ? n[1] : m, ub);
        punkt(c, n ? n[2] : m, uc);
      } else {
        punkt(c, n ? n[2] : m, uc);
        punkt(b, n ? n[1] : m, ub);
      }
    }
    function vier(a, b, c, d, ua, ub, uc, ud, aus, n) {
      drei(a, b, c, ua, ub, uc, aus, n && [n[0], n[1], n[2]]);
      drei(a, c, d, ua, uc, ud, aus, n && [n[0], n[2], n[3]]);
    }
    return {
      drei,
      vier,
      fertig: () =>
        P.length
          ? { pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(U), n: P.length / 9 }
          : null,
    };
  }
  // ---------------------------------------------------------------- slanting timbers ----------------------------------------------------------------
  // A rafter or a knee brace (p.t 'prism', long in its own plane, thin across it). The picture of a prism lies level in the world: every joint between
  // the photo's boards crossed the rafter, it looked like blocks in a row. Here the picture runs along the timber, each side on one board of the photo.
  // foto: [a board's width in it, how many] → (b, z, a, nb, nz, na) => [u, v] for a corner at b, z of the polygon's plane and a along p.ax, with its
  // normal; null when p is no such timber (a gable, a roof)
  const LAERCHE = [1.89 / 13, 13]; // core/mats.js kvh and larch (gb_budget_daten.js FOTO)
  function laengs(p, foto = LAERCHE) {
    if (p.t !== 'prism' || p.poly.length > 8 || Math.abs(p.a1 - p.a0) > 0.25) return null;
    const Q = p.poly,
      tief = Math.abs(p.a1 - p.a0);
    let L = 0,
      d = [1, 0];
    Q.forEach((q, i) => {
      const r = Q[(i + 1) % Q.length],
        l = Math.hypot(r[0] - q[0], r[1] - q[1]);
      if (l > L) {
        L = l;
        d = [(r[0] - q[0]) / l, (r[1] - q[1]) / l];
      }
    });
    const T = Q.map(([b, z]) => z * d[0] - b * d[1]),
      t0 = Math.min(...T),
      dick = Math.max(...T) - t0;
    if (dick > 0.32 || L < 0.25 || L < 2.2 * Math.max(dick, tief)) return null;
    const [br, n] = foto,
      k = Math.round((p.a0 + Q[0][0] * 3) * 50),
      rand = br * 0.03,
      passt = w => Math.min(1, (br - 2 * rand) / w), // one wider than a board of the photo draws it a little larger
      u1 = Math.floor(zuf(k, 71) * n) * br + rand,
      u2 = Math.floor(zuf(k, 72) * n) * br + rand,
      v0 = zuf(k, 73) * 1.9,
      f1 = passt(dick),
      f2 = passt(tief);
    return (b, z, a, nb, nz, na) => {
      const t = (z * d[0] - b * d[1] - t0) * f1,
        q = Math.abs(a - p.a0) * f2;
      if (Math.abs(na) > 0.5) return [u1 + t, v0 + b * d[0] + z * d[1]]; // its sides
      if (Math.abs(nb * d[0] + nz * d[1]) > 0.7) return [u2 + q, v0 + t]; // its ends
      return [u2 + q, v0 + b * d[0] + z * d[1]]; // top and underside
    };
  }
  // ---------------------------------------------------------------- walls ----------------------------------------------------------------
  // fein of a wall: run ('x' | 'y': the axis it runs along), out (1 | −1: where outside is), t (its outer face), w (which wall, for the numbers), fuss
  // (the height of its foot). A point of it: along the wall a, inwards from the outer face d, height z
  const wand = f => (a, d, z) => (f.run === 'x' ? [a, f.t - f.out * d, z] : [f.t - f.out * d, a, z]);
  const nachAussen = f => (f.run === 'x' ? [0, f.out, 0] : [f.out, 0, 0]);
  const spanne = (p, f) =>
    p.t === 'box'
      ? f.run === 'x'
        ? [p.a[0], p.a[1], p.a[4], p.a[5]]
        : [p.a[2], p.a[3], p.a[4], p.a[5]]
      : [
          Math.min(...p.poly.map(q => q[0])),
          Math.max(...p.poly.map(q => q[0])),
          Math.min(...p.poly.map(q => q[1])),
          Math.max(...p.poly.map(q => q[1])),
        ];
  // the outline of a gable: its upper edge over b, and how wide it is at the height z
  function oben(poly, b) {
    let z = -1e9;
    for (let i = 0; i < poly.length; i++) {
      const [b0, z0] = poly[i],
        [b1, z1] = poly[(i + 1) % poly.length];
      if (Math.abs(b1 - b0) < 1e-9) {
        if (Math.abs(b - b0) < 1e-6) z = Math.max(z, z0, z1);
        continue;
      }
      const t = (b - b0) / (b1 - b0);
      if (t >= -1e-9 && t <= 1 + 1e-9) z = Math.max(z, z0 + (z1 - z0) * t);
    }
    return z;
  }
  function breit(poly, z) {
    let lo = 1e9,
      hi = -1e9;
    for (let i = 0; i < poly.length; i++) {
      const [b0, z0] = poly[i],
        [b1, z1] = poly[(i + 1) % poly.length];
      if (Math.abs(z1 - z0) < 1e-9) {
        if (Math.abs(z - z0) < 1e-6) {
          lo = Math.min(lo, b0, b1);
          hi = Math.max(hi, b0, b1);
        }
        continue;
      }
      const t = (z - z0) / (z1 - z0);
      if (t >= -1e-9 && t <= 1 + 1e-9) {
        const b = b0 + (b1 - b0) * t;
        lo = Math.min(lo, b);
        hi = Math.max(hi, b);
      }
    }
    return hi >= lo ? [lo, hi] : null;
  }
  // where the k-th joint of a wall of rough boards lies: none as wide as the next (gb_bau.js sets a cover strip every 15 cm)
  const RASTER = 0.15,
    fuge = (k, w, glatt) => k * RASTER + (glatt ? 0 : (zuf(k + 40, w) - 0.5) * 0.056),
    ende = (k, w, s) => -0.004 - 0.026 * zuf(k + 40, w + s); // how far its lower end hangs below the foot line
  // upright boards, one beside the other, a gable's end under the roof: rough ones, or planed (f.glatt: all of one width, cut on one line)
  function brett(p, f) {
    const M = netz(),
      W = wand(f),
      aus = nachAussen(f),
      [a0, a1, z0, z1] = spanne(p, f),
      giebel = p.t === 'prism',
      amFuss = !giebel && Math.abs(z0 - f.fuss) < 0.005,
      [fb, fn] = f.foto || [0.3, 5];
    for (let k = Math.floor(a0 / RASTER) - 1; k * RASTER < a1 + RASTER; k++) {
      const p0 = Math.max(a0, fuge(k, f.w, f.glatt)),
        p1 = Math.min(a1, fuge(k + 1, f.w, f.glatt));
      if (p1 - p0 < 0.004) continue;
      const d = f.glatt ? 0 : 0.005 * zuf(k + 40, f.w + 20),
        zu = amFuss && !f.glatt ? z0 + ende(k, f.w, 4) : z0,
        // its own board of the photo, a little narrower than the photo's: finer grain
        i = Math.floor(zuf(k + 40, f.w + 30) * fn),
        v0 = zuf(k + 40, f.w + 31) * 1.5,
        ua = a =>
          (i + 0.06 + (0.88 * (a - fuge(k, f.w, f.glatt))) / (fuge(k + 1, f.w, f.glatt) - fuge(k, f.w, f.glatt))) * fb,
        // (the ridge may lie over the middle of a board)
        S = giebel ? [p0, ...p.poly.map(q => q[0]).filter(b => b > p0 + 1e-3 && b < p1 - 1e-3), p1] : [p0, p1];
      for (let j = 0; j + 1 < S.length; j++) {
        const [q0, q1] = [S[j], S[j + 1]],
          h0 = giebel ? oben(p.poly, q0) : z1,
          h1 = giebel ? oben(p.poly, q1) : z1;
        M.vier(
          W(q0, d, zu),
          W(q1, d, zu),
          W(q1, d, Math.max(zu, h1)),
          W(q0, d, Math.max(zu, h0)),
          [ua(q0), v0 + zu],
          [ua(q1), v0 + zu],
          [ua(q1), v0 + h1],
          [ua(q0), v0 + h0],
          aus
        );
      }
      // its sawn end
      if (amFuss)
        M.vier(
          W(p0, d, zu),
          W(p1, d, zu),
          W(p1, 0.02, zu),
          W(p0, 0.02, zu),
          [ua(p0), 0],
          [ua(p1), 0],
          [ua(p1), 0.02],
          [ua(p0), 0.02],
          [0, 0, -1]
        );
    }
    return M.fertig();
  }
  // the strip over the joint: from 3,6 to 5,8 cm wide, a finger out of plumb (planed: 4,5 cm)
  function leiste(p, f) {
    const M = netz(),
      W = wand(f),
      aus = nachAussen(f),
      [a0, a1, z0, z1] = spanne(p, f),
      k = Math.round((a0 + a1) / 2 / RASTER),
      c = fuge(k, f.w, f.glatt),
      b = f.glatt ? 0.0225 : 0.018 + 0.011 * zuf(k + 40, f.w + 50),
      d = f.glatt ? -0.014 : -0.0112 - 0.0033 * zuf(k + 40, f.w + 51), // (a casing stands 16 mm before the wall)
      schief = f.glatt ? 0 : (zuf(k + 40, f.w + 52) - 0.5) * 0.011,
      amFuss = Math.abs(z0 - f.fuss) < 0.005,
      zu = amFuss && !f.glatt ? z0 + ende(k, f.w, 8) : z0,
      m = z => c + (schief * (z - f.fuss)) / 2.2,
      [fb, fn] = f.foto || [0.3, 5],
      u0 = (Math.floor(zuf(k + 40, f.w + 53) * fn) + 0.2 + 0.4 * zuf(k + 40, f.w + 54)) * fb,
      v0 = zuf(k + 40, f.w + 55) * 1.5,
      seite = f.run === 'x' ? [1, 0, 0] : [0, 1, 0];
    const zt = z1;
    M.vier(
      W(m(zu) - b, d, zu),
      W(m(zu) + b, d, zu),
      W(m(zt) + b, d, zt),
      W(m(zt) - b, d, zt),
      [u0, v0 + zu],
      [u0 + 2 * b, v0 + zu],
      [u0 + 2 * b, v0 + zt],
      [u0, v0 + zt],
      aus
    );
    for (const s of [-1, 1])
      M.vier(
        W(m(zu) + s * b, d, zu),
        W(m(zu) + s * b, 0.004, zu),
        W(m(zt) + s * b, 0.004, zt),
        W(m(zt) + s * b, d, zt),
        [u0, v0 + zu],
        [u0 + 0.014, v0 + zu],
        [u0 + 0.014, v0 + zt],
        [u0, v0 + zt],
        seite.map(v => v * s)
      );
    M.vier(
      W(m(zu) - b, d, zu),
      W(m(zu) + b, d, zu),
      W(m(zu) + b, 0.004, zu),
      W(m(zu) - b, 0.004, zu),
      [u0, 0],
      [u0 + 2 * b, 0],
      [u0 + 2 * b, 0.02],
      [u0, 0.02],
      [0, 0, -1]
    );
    return M.fertig();
  }
  // lying boards: 'stulp' lapped, each one's foot a finger before the next one's head; 'block' planks with a chamfered joint
  function liegend(p, f) {
    const M = netz(),
      W = wand(f),
      aus = nachAussen(f),
      [a0, a1, z0, z1] = spanne(p, f),
      giebel = p.t === 'prism',
      block = f.art === 'block',
      h = f.h || 0.145,
      [fb, fn] = f.foto || [0.0857, 21],
      zw = z => (giebel ? breit(p.poly, z) : [a0, a1]),
      tief = 0.016,
      fase = 0.007;
    for (let i = Math.floor((z0 - f.fuss) / h - 1e-6); f.fuss + i * h < z1 - 1e-4; i++) {
      const b0 = f.fuss + i * h,
        b1 = b0 + h,
        n = i + 60,
        // its own board of the photo; its upper edge lies in the photo's dark joint: the shade under the board above
        q = Math.floor(zuf(n, f.w + 60) * fn),
        u0 = zuf(n, f.w + 61) * 1.6,
        v = z => (q + 0.05 + (0.97 * (z - b0)) / h) * fb,
        flach = (za, zb, da, db, nn, norm) => {
          const lo = Math.max(za, z0),
            hi = Math.min(zb, z1);
          if (hi - lo < 5e-4) return;
          const d = z => da + ((db - da) * (z - za)) / (zb - za),
            B0 = zw(lo + 1e-6),
            B1 = zw(hi - 1e-6);
          if (!B0 || !B1) return;
          M.vier(
            W(B0[0], d(lo), lo),
            W(B0[1], d(lo), lo),
            W(B1[1], d(hi), hi),
            W(B1[0], d(hi), hi),
            [u0 + B0[0], v(lo)],
            [u0 + B0[1], v(lo)],
            [u0 + B1[1], v(hi)],
            [u0 + B1[0], v(hi)],
            nn || aus,
            norm
          );
        };
      if (block) {
        flach(b0, b0 + fase, fase, 0);
        flach(b0 + fase, b1 - fase, 0, 0);
        flach(b1 - fase, b1, 0, fase);
      } else {
        const los = 0.002 * zuf(n, f.w + 62), // none lies quite as tight as the next
          nu = f.run === 'x' ? [0, f.out * 0.25, -0.97] : [f.out * 0.25, 0, -0.97];
        flach(b0, b1 - 0.011, -los, tief - 0.001);
        // the shade under the next board's foot: a strip that looks to the ground
        flach(b1 - 0.011, b1, tief - 0.001, tief, null, [nu, nu, nu, nu]);
        // the underside of its foot, where it stands before the board below
        if (b0 > z0 + 1e-3) {
          const B = zw(b0);
          if (B)
            M.vier(
              W(B[0], -los, b0),
              W(B[1], -los, b0),
              W(B[1], tief, b0),
              W(B[0], tief, b0),
              [u0 + B[0], v(b0)],
              [u0 + B[1], v(b0)],
              [u0 + B[1], v(b0) - 0.004],
              [u0 + B[0], v(b0) - 0.004],
              [0, 0, -1]
            );
        }
      }
    }
    return M.fertig();
  }
  // ---------------------------------------------------------------- roofs ----------------------------------------------------------------
  // one side of a roof (gb_bau.js roof: a prism of four corners, extruded along the eaves): a along the eaves, s up the slope from its lower edge, h
  // square to it over the boards the covering lies on
  function seite(p) {
    const [u0, u1, o1, o0] = p.poly, // lower face: first and last corner, upper face above them
      lo = u0[1] <= u1[1] ? [u0, u1, o0] : [u1, u0, o1],
      db = lo[1][0] - lo[0][0],
      dz = lo[1][1] - lo[0][1],
      L = Math.hypot(db, dz) || 1e-6,
      e = [db / L, dz / L],
      n = [-e[1] * Math.sign(e[0] || 1), Math.abs(e[0])],
      dick = (lo[2][1] - lo[0][1]) * n[1],
      P = (a, s, h) => {
        const b = lo[0][0] + e[0] * s + n[0] * h,
          z = lo[0][1] + e[1] * s + n[1] * h;
        return p.ax === 'x' ? [a, b, z] : [b, a, z];
      },
      R = (ea, es, en) => {
        const b = e[0] * es + n[0] * en,
          z = e[1] * es + n[1] * en;
        return p.ax === 'x' ? [ea, b, z] : [b, ea, z];
      };
    return { L, a0: p.a0, a1: p.a1, dick, P, R };
  }
  // the flat body under a covering, closed at its edges
  function koerper(M, S, h, uv) {
    const { P, R, a0, a1, L } = S,
      c = uv || ((a, s) => [a, s]);
    M.vier(P(a0, 0, h), P(a1, 0, h), P(a1, L, h), P(a0, L, h), c(a0, 0), c(a1, 0), c(a1, L), c(a0, L), R(0, 0, 1));
    M.vier(
      P(a0, 0, 0),
      P(a1, 0, 0),
      P(a1, 0, h),
      P(a0, 0, h),
      c(a0, 0),
      c(a1, 0),
      c(a1, 0.02),
      c(a0, 0.02),
      R(0, -1, 0)
    );
    M.vier(
      P(a0, L, 0),
      P(a1, L, 0),
      P(a1, L, h),
      P(a0, L, h),
      c(a0, 0),
      c(a1, 0),
      c(a1, 0.02),
      c(a0, 0.02),
      R(0, 1, 0)
    );
    for (const [a, s] of [
      [a0, -1],
      [a1, 1],
    ])
      M.vier(P(a, 0, 0), P(a, L, 0), P(a, L, h), P(a, 0, h), c(0, 0), c(0, L), c(0.02, L), c(0.02, 0), R(s, 0, 0));
  }
  // plain tiles with round tails (Biberschwanz), 18 cm wide, laid double: a row every 15,5 cm, each half a tile aside of the one below. A picture
  // of 4 × 4 tiles (gb_budget_3d.js): each takes one, so no two neighbours have the same red
  const ATLAS = 4;
  const zelle = i => {
    const x = i % ATLAS,
      y = Math.floor(i / ATLAS) % ATLAS;
    return (u, v) => [(x + 0.03 + 0.94 * u) / ATLAS, (y + 0.03 + 0.94 * v) / ATLAS];
  };
  function biber(p) {
    const M = netz(),
      S = seite(p),
      { P, R, a0, a1, L, dick } = S,
      flaeche = L * (a1 - a0),
      gross = flaeche > 24 ? 1.25 : 1, // (a big roof: bigger tiles, fewer triangles)
      bw = 0.18 * gross,
      reihe = 0.155 * gross,
      n = flaeche > 40 ? 4 : 5,
      hoch = dick + 0.012, // the tail's upper edge over the boards
      z0 = zelle(0);
    // (its body reaches over the barge boards' upper edge, half as high as the covering: it shone white under the tiles)
    koerper(M, S, Math.max(0.012, dick - 0.018), (a, s) => z0(0.5, 0.92 + 0.0001 * (a + s)));
    const nr = Math.max(1, Math.round((L - 0.05) / reihe)),
      st = (L - 0.05) / nr;
    // (r −1: the short course under the first one, half a tile aside, so that no batten shows between the tails at the eaves)
    for (let r = -1; r < nr + 1; r++) {
      const s0 = Math.max(0, r) * st,
        par = (r + 2) % 2,
        unten = r < 0 ? 0.0142 : 0,
        lang = Math.min(st + 0.075 * gross, L - s0);
      if (lang < 0.03) continue;
      const von = Math.floor(-0.5 - par / 2),
        nt = Math.ceil((a1 - a0) / bw) + 1;
      for (let i = von; i < nt; i++) {
        const m = a0 + (i + 0.5 + par / 2) * bw,
          lo = Math.max(a0, m - bw / 2 + 0.0012),
          hi = Math.min(a1, m + bw / 2 - 0.0012);
        if (hi - lo < 0.02) continue;
        const k = r * 57 + i + 11,
          C = zelle(Math.floor(zuf(k, 1) * ATLAS * ATLAS)),
          kipp = (zuf(k, 2) - 0.5) * 0.005, // none lies quite flat
          hebt = zuf(k, 3) * 0.003,
          rutscht = (zuf(k, 4) - 0.5) * 0.007,
          H = (a, s) => hoch - unten + hebt - (0.02 * s) / (st + 0.075 * gross) + (kipp * (a - m)) / (bw / 2),
          // the tail: a shallow arc
          tail = a => s0 + rutscht + 0.046 * gross * Math.pow(Math.min(1, Math.abs((a - m) / (bw / 2))), 2.3),
          uv = (a, s) => C((a - m) / bw + 0.5, 0.02 + (0.9 * (s - s0)) / (st + 0.075 * gross));
        for (let j = 0; j < n; j++) {
          const p0 = lo + ((hi - lo) * j) / n,
            p1 = lo + ((hi - lo) * (j + 1)) / n,
            t0 = Math.max(0, tail(p0)),
            t1 = Math.max(0, tail(p1)),
            so = s0 + lang;
          M.vier(
            P(p0, t0, H(p0, 0)),
            P(p1, t1, H(p1, 0)),
            P(p1, so, H(p1, lang)),
            P(p0, so, H(p0, lang)),
            uv(p0, t0),
            uv(p1, t1),
            uv(p1, so),
            uv(p0, so),
            R(0, 0, 1)
          );
          // the edge of the tail, 1,4 cm thick
          const ka = (t1 - t0) / (p1 - p0 || 1);
          M.vier(
            P(p0, t0, H(p0, 0)),
            P(p1, t1, H(p1, 0)),
            P(p1, t1 + 0.002, H(p1, 0) - 0.015),
            P(p0, t0 + 0.002, H(p0, 0) - 0.015),
            uv(p0, s0 + 0.002),
            uv(p1, s0 + 0.002),
            uv(p1, s0),
            uv(p0, s0),
            R(ka, -1, 0)
          );
        }
      }
    }
    return M.fertig();
  }
  // the ridge: hollow tiles in mortar, each one's wide end over the next one's narrow end
  function firstziegel(p) {
    const M = netz(),
      quer = p.a[1] - p.a[0] < p.a[3] - p.a[2], // the ridge runs along y
      [a0, a1] = quer ? [p.a[2], p.a[3]] : [p.a[0], p.a[1]],
      c = quer ? (p.a[0] + p.a[1]) / 2 : (p.a[2] + p.a[3]) / 2,
      zu = p.a[4] - 0.035,
      n = Math.max(2, Math.round((a1 - a0) / 0.36)),
      l = (a1 - a0) / n,
      Q = (a, b, z) => (quer ? [c + b, a, z] : [a, c + b, z]);
    const SEG = 8;
    for (let i = 0; i < n; i++) {
      const C = zelle(Math.floor(zuf(i, 71) * 16)),
        p0 = a0 + i * l,
        p1 = Math.min(a1, p0 + l + 0.03),
        r0 = 0.112,
        r1 = 0.094,
        dz = (zuf(i, 72) - 0.5) * 0.006,
        K = (r, w) => [Math.cos(w) * r, Math.sin(w) * r * 0.92];
      for (let j = 0; j < SEG; j++) {
        const w0 = (Math.PI * j) / SEG,
          w1 = (Math.PI * (j + 1)) / SEG,
          [b0, h0] = K(r0, w0),
          [b1, h1] = K(r0, w1),
          [c0, g0] = K(r1, w0),
          [c1, g1] = K(r1, w1),
          no = w => (quer ? [Math.cos(w), 0, Math.sin(w)] : [0, Math.cos(w), Math.sin(w)]);
        M.vier(
          Q(p0, b0, zu + h0 + dz),
          Q(p0, b1, zu + h1 + dz),
          Q(p1, c1, zu + g1 + dz),
          Q(p1, c0, zu + g0 + dz),
          C(j / SEG, 0.05),
          C((j + 1) / SEG, 0.05),
          C((j + 1) / SEG, 0.95),
          C(j / SEG, 0.95),
          no((w0 + w1) / 2),
          [no(w0), no(w1), no(w1), no(w0)]
        );
        // the rim of its wide end; the two ends of the ridge are closed with mortar
        const [e0, f0] = K(r0 - 0.016, w0),
          [e1, f1] = K(r0 - 0.016, w1);
        M.vier(
          Q(p0, b0, zu + h0 + dz),
          Q(p0, b1, zu + h1 + dz),
          Q(p0, e1, zu + f1 + dz),
          Q(p0, e0, zu + f0 + dz),
          C(0.1, 0.02),
          C(0.2, 0.02),
          C(0.2, 0.05),
          C(0.1, 0.05),
          Q(-1, 0, 0).map((v, q) => v - Q(0, 0, 0)[q])
        );
        if (!i || i === n - 1) {
          const a = i ? p1 - 0.012 : p0 + 0.012,
            [m0, k0] = i ? K(r1, w0) : [e0, f0],
            [m1, k1] = i ? K(r1, w1) : [e1, f1];
          M.drei(
            Q(a, m0, zu + k0 + dz),
            Q(a, m1, zu + k1 + dz),
            Q(a, 0, zu),
            C(0.1, 0.95),
            C(0.2, 0.95),
            C(0.15, 0.98),
            Q(i ? 1 : -1, 0, 0).map((v, q) => v - Q(0, 0, 0)[q])
          );
        }
      }
    }
    return M.fertig();
  }
  // roofing felt: lanes of 1 m along the eaves, each 10 cm over the one below, soft waves and blisters in it. The picture (1 m a lane, gb_budget_3d.js)
  // has the line of tar and the nails at the lane's lower edge
  function pappe(p) {
    const M = netz(),
      S = seite(p),
      { P, R, a0, a1, L, dick } = S,
      nb = Math.max(1, Math.ceil((L - 0.15) / 0.9)),
      st = L / nb,
      na = Math.max(4, Math.round((a1 - a0) / 0.26)),
      welle = (a, s) =>
        0.0032 * Math.sin(a * 7.3 + 1.7 * Math.sin(s * 3.1)) +
        0.0026 * Math.sin(s * 11 + a * 2.1) +
        0.0022 * Math.sin((a + s) * 17.7);
    koerper(M, S, Math.max(0.003, dick - 0.004));
    for (let r = 0; r < nb; r++) {
      const s0 = r * st,
        s1 = Math.min(L, s0 + st + (r + 1 < nb ? 0.09 : 0)),
        rand = a => s0 + (r ? 0.006 * Math.sin(a * 5.1 + r * 2) + 0.004 * Math.sin(a * 13.7 + r) : 0),
        T = [0, 0.05, 0.35, 0.68, 1],
        // (at the eaves it goes over the board that stands there a finger higher)
        H = (a, k) =>
          dick +
          0.0075 +
          (r ? 0.005 * (1 - k) : 0.009 * Math.max(0, 1 - (k * st) / 0.16)) +
          0.75 * welle(a, s0 + k * st),
        q = (a, k) => rand(a) + (s1 - rand(a)) * k,
        nn = (a, k) => {
          const e = 0.03,
            da = (welle(a + e, s0 + k * st) - welle(a - e, s0 + k * st)) / (2 * e),
            ds = (welle(a, s0 + k * st + e) - welle(a, s0 + k * st - e)) / (2 * e),
            v = R(-da * 1.6, -ds * 1.6, 1),
            l = Math.hypot(...v);
          return v.map(z => z / l);
        };
      for (let i = 0; i < na; i++) {
        const p0 = a0 + ((a1 - a0) * i) / na,
          p1 = a0 + ((a1 - a0) * (i + 1)) / na;
        for (let j = 0; j + 1 < T.length; j++) {
          const [k0, k1] = [T[j], T[j + 1]],
            uv = (a, k) => [a + r * 0.37, 0.015 + 0.95 * k];
          M.vier(
            P(p0, q(p0, k0), H(p0, k0)),
            P(p1, q(p1, k0), H(p1, k0)),
            P(p1, q(p1, k1), H(p1, k1)),
            P(p0, q(p0, k1), H(p0, k1)),
            uv(p0, k0),
            uv(p1, k0),
            uv(p1, k1),
            uv(p0, k1),
            R(0, 0, 1),
            [nn(p0, k0), nn(p1, k0), nn(p1, k1), nn(p0, k1)]
          );
        }
        // over the verge it is folded down too, right where its waves end
        if (!i || i === na - 1) {
          const e = i ? a1 : a0;
          for (let j = 0; j + 1 < T.length; j++)
            M.vier(
              P(e, q(e, T[j]), H(e, T[j])),
              P(e, q(e, T[j + 1]), H(e, T[j + 1])),
              P(e, q(e, T[j + 1]), -0.03),
              P(e, q(e, T[j]), -0.03),
              [T[j] * st, 0.4],
              [T[j + 1] * st, 0.4],
              [T[j + 1] * st, 0.45],
              [T[j] * st, 0.45],
              R(i ? 1 : -1, 0, 0)
            );
        }
        // the lane's lower edge; at the eaves it is folded down over the board
        const tief = r ? dick - 0.004 : -0.035;
        M.vier(
          P(p0, q(p0, 0), H(p0, 0)),
          P(p1, q(p1, 0), H(p1, 0)),
          P(p1, q(p1, 0) + 0.001, tief),
          P(p0, q(p0, 0) + 0.001, tief),
          [p0, 0.05],
          [p1, 0.05],
          [p1, 0.01],
          [p0, 0.01],
          R(0, -1, 0)
        );
      }
    }
    return M.fertig();
  }
  // any single board – a corner board, a casing (a box) or a barge board (a prism of four corners along the slope): its grain along it, all of it out of
  // one board of the photo, so that no joint runs across
  function bohle(p) {
    const M = netz(),
      sitz = p.t === 'box' ? p.a[0] * 3.1 + p.a[2] * 5.3 + p.a[4] * 7.7 : p.a0 * 3.1 + p.poly[0][0] * 5.3,
      n = Math.round(sitz * 100),
      u0 = Math.floor(zuf(n, 97) * 5) * 0.3 + 0.03 + 0.05 * zuf(n, 98),
      v0 = zuf(n, 99) * 1.5;
    if (p.t === 'box') {
      const A = p.a,
        L = [A[1] - A[0], A[3] - A[2], A[5] - A[4]],
        l = L.indexOf(Math.max(...L)); // along this axis
      for (let k = 0; k < 3; k++)
        for (const s of [0, 1]) {
          // a side square to the axis k; w: across it
          const [e, w] = k === l ? [(k + 1) % 3, (k + 2) % 3] : [l, 3 - k - l],
            ecke = (x, y) => {
              const q = [0, 0, 0];
              q[k] = A[2 * k + s];
              q[e] = A[2 * e + x];
              q[w] = A[2 * w + y];
              return q;
            },
            uv = (x, y) =>
              k === l
                ? [u0 + x * Math.min(0.22, L[e]), v0 + y * Math.min(0.03, L[w])]
                : [u0 + y * Math.min(0.22, L[w]), v0 + x * L[e]],
            aus = [0, 0, 0];
          aus[k] = s ? 1 : -1;
          M.vier(ecke(0, 0), ecke(1, 0), ecke(1, 1), ecke(0, 1), uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1), aus);
        }
      return M.fertig();
    }
    // the four corners: first and last of the lower edge, last and first of the upper one
    const [a, b, c, d] = p.poly,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      h = Math.min(0.22, Math.hypot(d[0] - a[0], d[1] - a[1])),
      t = p.a1 - p.a0,
      Q = (q, x) => (p.ax === 'x' ? [x, q[0], q[1]] : [q[0], x, q[1]]),
      m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2],
      seit = s => (p.ax === 'x' ? [s, 0, 0] : [0, s, 0]);
    for (const [x, s] of [
      [p.a0, -1],
      [p.a1, 1],
    ])
      M.vier(Q(a, x), Q(b, x), Q(c, x), Q(d, x), [u0, v0], [u0, v0 + l], [u0 + h, v0 + l], [u0 + h, v0], seit(s));
    for (const [q, r, e] of [
      [a, b, l],
      [b, c, 0.02],
      [c, d, l],
      [d, a, 0.02],
    ]) {
      const w = [(q[0] + r[0]) / 2 - m[0], (q[1] + r[1]) / 2 - m[1]];
      M.vier(
        Q(q, p.a0),
        Q(r, p.a0),
        Q(r, p.a1),
        Q(q, p.a1),
        [u0, v0],
        [u0, v0 + e],
        [u0 + t, v0 + e],
        [u0 + t, v0],
        p.ax === 'x' ? [0, w[0], w[1]] : [w[0], 0, w[1]]
      );
    }
    return M.fertig();
  }
  // a batten nailed on the slope, its grain along it
  function latte(p) {
    const M = netz(),
      S = seite(p),
      { P, R, a0, a1, L, dick } = S,
      v0 = zuf(Math.round(a0 * 50), 95) * 1.5,
      u0 = Math.floor(zuf(Math.round(a0 * 50), 96) * 5) * 0.3 + 0.08,
      b = a1 - a0;
    M.vier(
      P(a0, 0, dick),
      P(a1, 0, dick),
      P(a1, L, dick),
      P(a0, L, dick),
      [u0, v0],
      [u0 + b, v0],
      [u0 + b, v0 + L],
      [u0, v0 + L],
      R(0, 0, 1)
    );
    for (const [a, q] of [
      [a0, -1],
      [a1, 1],
    ])
      M.vier(
        P(a, 0, 0),
        P(a, L, 0),
        P(a, L, dick),
        P(a, 0, dick),
        [u0 + 0.06, v0],
        [u0 + 0.06, v0 + L],
        [u0 + 0.06 + dick, v0 + L],
        [u0 + 0.06 + dick, v0],
        R(q, 0, 0)
      );
    for (const [t, q] of [
      [0, -1],
      [L, 1],
    ])
      M.vier(
        P(a0, t, 0),
        P(a1, t, 0),
        P(a1, t, dick),
        P(a0, t, dick),
        [u0, v0],
        [u0 + b, v0],
        [u0 + b, v0 + 0.02],
        [u0, v0 + 0.02],
        R(0, q, 0)
      );
    return M.fertig();
  }
  // a strip of felt folded over the ridge (the box of gb_bau.js: 20 cm wide)
  function firstpappe(p, f) {
    const M = netz(),
      quer = p.a[1] - p.a[0] < p.a[3] - p.a[2],
      [a0, a1] = quer ? [p.a[2], p.a[3]] : [p.a[0], p.a[1]],
      c = quer ? (p.a[0] + p.a[1]) / 2 : (p.a[2] + p.a[3]) / 2,
      zt = p.a[4] + 0.05,
      b = 0.17,
      dz = b * (f.tan || 0.45),
      n = Math.max(3, Math.round((a1 - a0) / 0.3)),
      Q = (a, s, z) => (quer ? [c + s, a, z] : [a, c + s, z]),
      rand = (a, s) => b + 0.007 * Math.sin(a * 6.1 + s * 2) + 0.004 * Math.sin(a * 15 + s);
    for (let i = 0; i < n; i++) {
      const p0 = a0 + ((a1 - a0) * i) / n,
        p1 = a0 + ((a1 - a0) * (i + 1)) / n;
      for (const s of [-1, 1]) {
        const aus = quer ? [s * (f.tan || 0.45), 0, 1] : [0, s * (f.tan || 0.45), 1],
          r0 = rand(p0, s),
          r1 = rand(p1, s);
        M.vier(
          Q(p0, 0, zt),
          Q(p1, 0, zt),
          Q(p1, s * r1, zt - dz * (r1 / b)),
          Q(p0, s * r0, zt - dz * (r0 / b)),
          [p0, 0.2],
          [p1, 0.2],
          [p1, 0.03],
          [p0, 0.03],
          aus
        );
        M.vier(
          Q(p0, s * r0, zt - dz * (r0 / b)),
          Q(p1, s * r1, zt - dz * (r1 / b)),
          Q(p1, s * r1, zt - dz * (r1 / b) - 0.008),
          Q(p0, s * r0, zt - dz * (r0 / b) - 0.008),
          [p0, 0.05],
          [p1, 0.05],
          [p1, 0.02],
          [p0, 0.02],
          quer ? [s, 0, 0] : [0, s, 0]
        );
      }
    }
    return M.fertig();
  }
  // bitumen shingles: strips of three tabs, a row every 14 cm, each a third of a tab aside, some lying a little proud. Pictures as for the tiles: a tone
  // for every tab
  function schindel(p) {
    const M = netz(),
      S = seite(p),
      { P, R, a0, a1, L, dick } = S,
      bw = 0.32,
      nr = Math.max(1, Math.round((L - 0.02) / 0.142)),
      st = (L - 0.02) / nr,
      z0 = zelle(5);
    koerper(M, S, Math.max(0.003, dick - 0.004), (a, s) => z0(0.5, 0.5 + 0.0001 * (a + s)));
    for (let r = 0; r <= nr; r++) {
      const s0 = r * st,
        lang = Math.min(st + 0.02, L - s0);
      if (lang < 0.02) continue;
      const v = ((r % 3) / 3) * bw + 0.02 * zuf(r, 100);
      for (let i = -1; a0 + i * bw + v < a1; i++) {
        const lo = Math.max(a0, a0 + i * bw + v + 0.003),
          hi = Math.min(a1, a0 + (i + 1) * bw + v - 0.003);
        if (hi - lo < 0.012) continue;
        const k = r * 41 + i + 7,
          C = zelle(Math.floor(zuf(k, 101) * ATLAS * ATLAS)),
          t0 = s0 + 0.003 * zuf(k, 102),
          h0 = dick + 0.004 + 0.0035 * zuf(k, 103),
          h1 = dick + 0.0012,
          uv = a => (a - (a0 + i * bw + v)) / bw,
          so = s0 + lang;
        M.vier(
          P(lo, t0, h0),
          P(hi, t0, h0),
          P(hi, so, h1),
          P(lo, so, h1),
          C(uv(lo), 0.02),
          C(uv(hi), 0.02),
          C(uv(hi), 0.95),
          C(uv(lo), 0.95),
          R(0, -0.02, 1)
        );
        M.vier(
          P(lo, t0, h0),
          P(hi, t0, h0),
          P(hi, t0 + 0.001, h0 - 0.007),
          P(lo, t0 + 0.001, h0 - 0.007),
          C(uv(lo), 0.99),
          C(uv(hi), 0.99),
          C(uv(hi), 0.97),
          C(uv(lo), 0.97),
          R(0, -1, 0)
        );
      }
    }
    return M.fertig();
  }
  // … their ridge: caps bent over it, one lapping the next
  function firstschindel(p, f) {
    const M = netz(),
      quer = p.a[1] - p.a[0] < p.a[3] - p.a[2],
      [a0, a1] = quer ? [p.a[2], p.a[3]] : [p.a[0], p.a[1]],
      c = quer ? (p.a[0] + p.a[1]) / 2 : (p.a[2] + p.a[3]) / 2,
      tan = f.tan || 0.45,
      zt = p.a[4] + 0.05,
      n = Math.max(3, Math.round((a1 - a0) / 0.145)),
      l = (a1 - a0) / n,
      Q = (a, s, z) => (quer ? [c + s, a, z] : [a, c + s, z]);
    for (let i = 0; i < n; i++) {
      const C = zelle(Math.floor(zuf(i, 104) * ATLAS * ATLAS)),
        p0 = a0 + i * l,
        p1 = Math.min(a1, p0 + l + 0.02),
        b = 0.135 + 0.006 * zuf(i, 105),
        h = 0.006 + 0.003 * zuf(i, 106);
      for (const s of [-1, 1]) {
        const aus = quer ? [s * tan, 0, 1] : [0, s * tan, 1],
          vorn = quer ? [0, -1, 0] : [-1, 0, 0],
          z = (q, x) => zt + x - q * tan;
        M.vier(
          Q(p0, 0, z(0, h)),
          Q(p1, 0, z(0, 0.001)),
          Q(p1, s * b, z(b, 0.001)),
          Q(p0, s * b, z(b, h)),
          C(0.5, 0.05),
          C(0.5, 0.9),
          C(0.95, 0.9),
          C(0.95, 0.05),
          aus
        );
        M.vier(
          Q(p0, 0, z(0, h)),
          Q(p0, s * b, z(b, h)),
          Q(p0, s * b, z(b, -0.004)),
          Q(p0, 0, z(0, -0.004)),
          C(0.5, 0.99),
          C(0.95, 0.99),
          C(0.95, 0.97),
          C(0.5, 0.97),
          vorn
        );
        M.vier(
          Q(p0, s * b, z(b, h)),
          Q(p1, s * b, z(b, 0.001)),
          Q(p1, s * b, z(b, -0.008)),
          Q(p0, s * b, z(b, -0.008)),
          C(0.1, 0.99),
          C(0.9, 0.99),
          C(0.9, 0.97),
          C(0.1, 0.97),
          quer ? [s, 0, 0] : [0, s, 0]
        );
      }
    }
    return M.fertig();
  }
  // corrugated sheet: waves of 76 mm, 18 mm deep, sheets of 76 cm one wave over the next
  function welle(p) {
    const M = netz(),
      S = seite(p),
      { P, R, a0, a1, L, dick } = S,
      n = Math.max(3, Math.round((a1 - a0) / 0.076)),
      w = (a1 - a0) / n,
      SEG = 6,
      tief = 0.009,
      h = a => dick - 0.012 + tief + tief * Math.sin(((a - a0) / w) * 2 * Math.PI),
      nn = a => {
        const d = tief * Math.cos(((a - a0) / w) * 2 * Math.PI) * ((2 * Math.PI) / w),
          l = Math.hypot(d, 1);
        return R(-d / l, 0, 1 / l);
      };
    for (let i = 0; i < n * SEG; i++) {
      const p0 = a0 + (w * i) / SEG,
        p1 = a0 + (w * (i + 1)) / SEG,
        // every tenth wave a sheet ends on the next: a hair higher
        auf = Math.floor(i / SEG / 10) % 2 ? 0.0012 : 0;
      M.vier(
        P(p0, 0, h(p0) + auf),
        P(p1, 0, h(p1) + auf),
        P(p1, L, h(p1) + auf),
        P(p0, L, h(p0) + auf),
        [p0, 0],
        [p1, 0],
        [p1, L],
        [p0, L],
        R(0, 0, 1),
        [nn(p0), nn(p1), nn(p1), nn(p0)]
      );
      M.vier(
        P(p0, 0, h(p0) + auf),
        P(p1, 0, h(p1) + auf),
        P(p1, 0, h(p1) - 0.0016),
        P(p0, 0, h(p0) - 0.0016),
        [p0, 0],
        [p1, 0],
        [p1, 0.01],
        [p0, 0.01],
        R(0, -1, 0)
      );
      // (seen from below, where the roof stands over)
      M.vier(
        P(p0, 0, h(p0) - 0.0016),
        P(p1, 0, h(p1) - 0.0016),
        P(p1, 0.05, h(p1) - 0.0016),
        P(p0, 0.05, h(p0) - 0.0016),
        [p0, 0],
        [p1, 0],
        [p1, 0.05],
        [p0, 0.05],
        R(0, 0, -1)
      );
    }
    for (const [a, s] of [
      [a0, -1],
      [a1, 1],
    ])
      M.vier(P(a, 0, 0), P(a, L, 0), P(a, L, h(a)), P(a, 0, h(a)), [0, 0], [L, 0], [L, 0.03], [0, 0.03], R(s, 0, 0));
    // screws with their caps on the crests, in rows
    for (let r = 0; r < Math.max(2, Math.round(L / 0.8)); r++) {
      const s = 0.08 + ((L - 0.16) * r) / Math.max(1, Math.round(L / 0.8) - 1);
      for (let i = 1; i < n; i += 3) {
        const a = a0 + w * (i + 0.25),
          t = 0.007,
          z = h(a) + 0.005;
        M.vier(
          P(a - t, s - t, z),
          P(a + t, s - t, z),
          P(a + t, s + t, z),
          P(a - t, s + t, z),
          [a, s],
          [a, s],
          [a, s],
          [a, s],
          R(0, 0, 1)
        );
        M.vier(
          P(a - t, s - t, z),
          P(a + t, s - t, z),
          P(a + t, s - t, z - 0.006),
          P(a - t, s - t, z - 0.006),
          [a, s],
          [a, s],
          [a, s],
          [a, s],
          R(0, -1, 0)
        );
      }
    }
    return M.fertig();
  }
  // sheet metal with standing seams every half metre, the sheets between them not quite flat
  function falz(p) {
    const M = netz(),
      S = seite(p),
      { P, R, a0, a1, L, dick } = S,
      nb = Math.max(2, Math.round((a1 - a0) / 0.5)),
      st = (a1 - a0) / nb;
    koerper(M, S, Math.max(0.004, dick - 0.006));
    for (let i = 0; i < nb; i++) {
      const b0 = a0 + i * st,
        nl = Math.max(2, Math.round(L / 0.9));
      for (let j = 0; j < nl; j++) {
        const s0 = (L * j) / nl,
          s1 = (L * (j + 1)) / nl,
          m = s => dick + 0.0025 * Math.sin(s * 5 + i * 2.3) + 0.001,
          am = b0 + st / 2,
          N = s => {
            const v = R(0.02 * Math.sin(s * 5 + i * 2.3), 0, 1);
            return v;
          },
          Nl = s => {
            const v = R(-0.02 * Math.sin(s * 5 + i * 2.3), 0, 1);
            return v;
          };
        M.vier(
          P(b0, s0, dick),
          P(am, s0, m(s0)),
          P(am, s1, m(s1)),
          P(b0, s1, dick),
          [b0, s0],
          [am, s0],
          [am, s1],
          [b0, s1],
          R(0, 0, 1),
          [Nl(s0), Nl(s0), Nl(s1), Nl(s1)]
        );
        M.vier(
          P(am, s0, m(s0)),
          P(b0 + st, s0, dick),
          P(b0 + st, s1, dick),
          P(am, s1, m(s1)),
          [am, s0],
          [b0 + st, s0],
          [b0 + st, s1],
          [am, s1],
          R(0, 0, 1),
          [N(s0), N(s0), N(s1), N(s1)]
        );
      }
    }
    for (let i = 0; i <= nb; i++) {
      const a = Math.min(a1 - 0.006, Math.max(a0 + 0.006, a0 + i * st)),
        h = dick + 0.027,
        k = 0.005;
      M.vier(
        P(a - k, 0, h),
        P(a + k, 0, h),
        P(a + k, L, h),
        P(a - k, L, h),
        [a, 0],
        [a + 0.01, 0],
        [a + 0.01, L],
        [a, L],
        R(0, 0, 1)
      );
      for (const s of [-1, 1])
        M.vier(
          P(a + s * k, 0, dick - 0.004),
          P(a + s * k, L, dick - 0.004),
          P(a + s * k, L, h),
          P(a + s * k, 0, h),
          [0, 0],
          [0, L],
          [0.03, L],
          [0.03, 0],
          R(s, 0, 0)
        );
      M.vier(
        P(a - k, 0, dick),
        P(a + k, 0, dick),
        P(a + k, 0, h),
        P(a - k, 0, h),
        [a, 0],
        [a + 0.01, 0],
        [a + 0.01, 0.03],
        [a, 0.03],
        R(0, -1, 0)
      );
    }
    return M.fertig();
  }
  // stonecrop on a thin layer of soil: cushions, one higher than the next, a strip of pebbles left free at the edge (gb_budget_bau.js lays it)
  function sedum(p, f) {
    const M = netz(),
      S = seite(p),
      { P, R, a0, a1, L, dick } = S,
      r = f.rand || 0,
      q = 0.13,
      na = Math.max(4, Math.round((a1 - a0 - 2 * r) / q)),
      ns = Math.max(4, Math.round((L - 2 * r) / q)),
      h = (a, s) => {
        const e = Math.min(1, Math.min(a - a0 - r, a1 - r - a, s - r, L - r - s) / 0.12 + 0.02),
          k =
            0.5 +
            0.5 * Math.sin(a * 9.1 + 2.2 * Math.sin(s * 5.3)) * Math.cos(s * 8.3 + 1.9 * Math.sin(a * 4.1)) +
            0.25 * Math.sin((a * 1.3 + s) * 21);
        return dick - 0.03 + Math.max(0, e) * (0.012 + 0.036 * Math.max(0, k));
      };
    koerper(M, S, Math.max(0.01, dick - 0.034));
    const N = (a, s) => {
      const e = 0.03,
        v = R((h(a - e, s) - h(a + e, s)) / (2 * e), (h(a, s - e) - h(a, s + e)) / (2 * e), 1),
        l = Math.hypot(...v);
      return v.map(x => x / l);
    };
    for (let i = 0; i < na; i++)
      for (let j = 0; j < ns; j++) {
        const A = k => a0 + r + ((a1 - a0 - 2 * r) * k) / na,
          T = k => r + ((L - 2 * r) * k) / ns,
          wa = (x, y) => (x > 0 && x < na ? 0.04 * (zuf(x * 31 + y, 81) - 0.5) : 0),
          ws = (x, y) => (y > 0 && y < ns ? 0.04 * (zuf(x * 31 + y, 82) - 0.5) : 0),
          E = (x, y) => [A(x) + wa(x, y), T(y) + ws(x, y)],
          [e0, e1, e2, e3] = [E(i, j), E(i + 1, j), E(i + 1, j + 1), E(i, j + 1)],
          pt = e => P(e[0], e[1], h(e[0], e[1]));
        M.vier(pt(e0), pt(e1), pt(e2), pt(e3), e0, e1, e2, e3, R(0, 0, 1), [N(...e0), N(...e1), N(...e2), N(...e3)]);
      }
    return M.fertig();
  }
  const ART = {
    brett,
    leiste,
    stulp: liegend,
    block: liegend,
    biber,
    first: firstziegel,
    pappe,
    firstpappe,
    latte,
    bohle,
    schindel,
    firstschindel,
    welle,
    falz,
    sedum,
  };
  function geo(p) {
    const f = p && p.fein;
    return f && ART[f.art] ? ART[f.art](p, f) : null;
  }
  return { geo, laengs, ART: Object.keys(ART), ATLAS, RASTER, fuge, seite, zuf };
})();
