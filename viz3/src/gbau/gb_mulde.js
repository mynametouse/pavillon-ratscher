// ===================== echt-bauen gelaende: a basin in the ground as one sees it (GBMULDE, pure) =====================
// A pond is no box: its outline is round, its bottom goes down in terraces (marsh, shallows, the deep part), a brook's bed is a trough. The
// ground of the garden stays closed all the same (gg/gg_loch_rein.js says why): the picture of the basin lies in its opening. Here it is
// worked out point by point – from the eye through a point of the opening down to where the line of sight meets the bottom or the water.
//   M: { D: [[x, y, r] …] the discs whose union is the opening (as gb_bau.js draws a pond), P: [[s, t] …] the profile: how deep it is s
//        metres from the edge, von: from this depth on it is being dug (what was dug before), stoff: 'erde' | 'vlies' | 'folie',
//        wasser: the level of the water in it, metres under the edge | null }
//   GBMULDE.netz(D, teil)      → { pos: [x, y …], tri: [i …], s: [distance from the edge …] } the opening as a net (counter-clockwise from above)
//   GBMULDE.treffer(M, cut, c, h, x, y, out) → out [x, y, depth, 1 when it is the water] what one sees at (x, y); h: the eye above the ground
//   GBMULDE.farbe(M, cut, T, c, h, x, y, out) → out [r, g, b] (linear) of it
//   GBMULDE.teich(D), .bach(D) → { D, P, tief … } how a pond, a brook's bed is dug (assumed, as in garden handbooks); .liter(M) its water
//   GBMULDE.inhalt(M, bis)     → { flaeche, raum } m² of the opening, m³ below the level `bis` (metres under the edge)
export const GBMULDE = (() => {
  const HUMUS = 0.24;
  // how far inside the opening (m; negative: outside)
  function rand(D, x, y) {
    let s = -1e9;
    for (let i = 0; i < D.length; i++) {
      const d = D[i],
        q = d[2] - Math.hypot(x - d[0], y - d[1]);
      if (q > s) s = q;
    }
    return s;
  }
  function tiefe(P, s) {
    if (s <= 0) return 0;
    for (let i = 1; i < P.length; i++)
      if (s <= P[i][0]) {
        const a = P[i - 1],
          b = P[i];
        return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]);
      }
    return P[P.length - 1][1];
  }
  // the opening as a net: squares, cut along the edge (marching squares); teil: about so many points
  function netz(D, teil = 2200) {
    const x0 = Math.min(...D.map(d => d[0] - d[2])),
      x1 = Math.max(...D.map(d => d[0] + d[2])),
      y0 = Math.min(...D.map(d => d[1] - d[2])),
      y1 = Math.max(...D.map(d => d[1] + d[2])),
      q = Math.max(0.05, Math.min(0.14, Math.sqrt(((x1 - x0) * (y1 - y0)) / teil))),
      nx = Math.ceil((x1 - x0) / q) + 1,
      ny = Math.ceil((y1 - y0) / q) + 1,
      S = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) S.push(rand(D, x0 + (i - 0.5) * q, y0 + (j - 0.5) * q));
    const pos = [],
      tri = [],
      s = [],
      M = new Map(),
      punkt = (k, x, y, w) => {
        let n = M.get(k);
        if (n == null) {
          M.set(k, (n = pos.length / 2));
          pos.push(x, y);
          s.push(w);
        }
        return n;
      },
      ort = (i, j) => [x0 + (i - 0.5) * q, y0 + (j - 0.5) * q];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const E = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ],
          V = E.map(([a, b]) => S[b * (nx + 1) + a]);
        if (V.every(v => v <= 0)) continue;
        const R = [];
        for (let k = 0; k < 4; k++) {
          const a = E[k],
            b = E[(k + 1) % 4],
            va = V[k],
            vb = V[(k + 1) % 4],
            A = ort(...a),
            B = ort(...b);
          if (va > 0) R.push(punkt(a[1] * (nx + 1) + a[0], A[0], A[1], va));
          if (va > 0 !== vb > 0) {
            const u = va / (va - vb),
              // an edge has one name from both sides
              ka = a[1] * (nx + 1) + a[0],
              kb = b[1] * (nx + 1) + b[0];
            R.push(punkt('k' + Math.min(ka, kb) + '_' + Math.max(ka, kb), A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, 0));
          }
        }
        for (let k = 1; k + 1 < R.length; k++) tri.push(R[0], R[k], R[k + 1]);
      }
    return { pos, tri, s, q };
  }
  // along the line of sight: the first place where it is under the bottom (or under the water)
  function treffer(M, cut, c, h, x, y, out) {
    const { D, P } = M,
      ux = (x - c[0]) / h,
      uy = (y - c[1]) / h,
      wa = M.wasser == null ? 1e9 : M.wasser,
      grund = t => Math.min(cut, tiefe(P, rand(D, x + ux * t, y + uy * t))),
      DT = 0.045;
    let t = 0,
      nass = 0;
    if (grund(0) > 0) {
      let a = 0,
        b = DT;
      while (b < cut + DT && b < grund(b)) {
        a = b;
        b += DT;
      }
      for (let k = 0; k < 5; k++) {
        const m = (a + b) / 2;
        if (m < grund(m)) a = m;
        else b = m;
      }
      t = (a + b) / 2;
      if (t > wa) {
        t = wa;
        nass = 1;
      }
    }
    out[0] = x + ux * t;
    out[1] = y + uy * t;
    out[2] = t;
    out[3] = nass;
    return out;
  }
  // soft unevenness of earth: no pattern, no jumps when the eye moves
  const fleck = (x, y) =>
    Math.sin(x * 9.1 + Math.sin(y * 6.3) * 1.9) * Math.sin(y * 8.3 + Math.sin(x * 5.7 + 1.3) * 1.7) +
    0.5 * Math.sin(x * 23 + y * 17 + Math.sin(y * 13) * 2);
  // colours, linear: topsoil, loam, fleece, liner, water, the sky in the water
  const F = {
      humus: [0.071, 0.038, 0.019],
      lehm: [0.258, 0.15, 0.072],
      vlies: [0.62, 0.62, 0.58],
      folie: [0.028, 0.03, 0.033],
      sand: [0.42, 0.31, 0.18],
      wasser: [0.02, 0.045, 0.036],
      himmel: [0.3, 0.42, 0.5],
    },
    SO = [-0.42, -0.5, 0.757]; // where the light comes from in the pit (the material adds the real sun)
  function farbe(M, cut, T, c, h, x, y, out) {
    const [px, py, t, nass] = T,
      s = rand(M.D, px, py),
      boden = Math.min(cut, tiefe(M.P, s)),
      // the slope there, and which way is in
      e = 0.03,
      gx = (rand(M.D, px + e, py) - rand(M.D, px - e, py)) / (2 * e),
      gy = (rand(M.D, px, py + e) - rand(M.D, px, py - e)) / (2 * e),
      k = s <= 0 || boden >= cut - 1e-6 ? 0 : (tiefe(M.P, s + 0.02) - tiefe(M.P, Math.max(0, s - 0.02))) / 0.04,
      n = Math.hypot(k, 1),
      licht = Math.max(0, (k * gx * SO[0] + k * gy * SO[1] + SO[2]) / n) / SO[2],
      hell = (0.34 + 0.66 * Math.min(1.25, licht)) * (0.42 + 0.58 * Math.exp(-1.1 * boden)),
      f = fleck(px, py);
    let C, w;
    if (M.stoff === 'vlies') {
      C = F.vlies;
      w = 1 + 0.05 * f;
    } else if (M.stoff === 'folie') {
      C = F.folie;
      // creases run down the slopes
      w = 1 + (k > 0.2 ? 0.55 : 0.16) * Math.sin(Math.atan2(gy, gx) * 13 + f * 1.4) + 0.12 * f;
    } else {
      // topsoil over loam, the border wavy
      const u = Math.max(0, Math.min(1, (boden - HUMUS + 0.03 * f) / 0.05 + 0.5));
      C = F.humus.map((v, i) => v + (F.lehm[i] - v) * u);
      w = 1 + 0.14 * f;
    }
    for (let i = 0; i < 3; i++) out[i] = C[i] * hell * w;
    if (nass) {
      const tr = 1 - Math.exp(-2.6 * Math.max(0, boden - t)),
        cos = h / Math.hypot(x - c[0], y - c[1], h),
        sp = 0.03 + 0.6 * Math.pow(1 - cos, 4);
      for (let i = 0; i < 3; i++) {
        const v = out[i] * 0.7 * (1 - tr) + F.wasser[i] * tr;
        out[i] = v + (F.himmel[i] - v) * sp;
      }
    }
    return out;
  }
  function inhalt(M, bis = 0) {
    const D = M.D,
      x0 = Math.min(...D.map(d => d[0] - d[2])),
      x1 = Math.max(...D.map(d => d[0] + d[2])),
      y0 = Math.min(...D.map(d => d[1] - d[2])),
      y1 = Math.max(...D.map(d => d[1] + d[2])),
      q = Math.max(0.04, Math.sqrt(((x1 - x0) * (y1 - y0)) / 5000));
    let A = 0,
      V = 0;
    for (let x = x0 + q / 2; x < x1; x += q)
      for (let y = y0 + q / 2; y < y1; y += q) {
        const s = rand(D, x, y);
        if (s <= 0) continue;
        A += q * q;
        V += q * q * Math.max(0, tiefe(M.P, s) - bis);
      }
    return { flaeche: A, raum: V };
  }
  // ---------------------------------------------------------------- how deep ----------------------------------------------------------------
  // A pond in terraces, from the edge inwards: a ledge for the gravel (10 cm deep), the marsh (25 cm), the shallows (50 cm) and the deep part –
  // as deep as its width allows with sides no steeper than about 60° (sand and fleece slip off steeper ones) and a level bottom of 60 cm.
  // D: the discs with the band of gravel. → { D, P, tief, stufen: ['Kiesrand' …] }
  function teich(D) {
    const R = Math.max(...D.map(d => d[2])),
      tief = R >= 2 ? 1.1 : R >= 1.7 ? 1 : R >= 1.5 ? 0.9 : R >= 1.25 ? 0.8 : R >= 1 ? 0.6 : R >= 0.85 ? 0.5 : 0.4,
      b1 = Math.max(0.1, Math.min(0.35, R * 0.2)),
      b2 = Math.max(0.08, Math.min(0.35, R * 0.15)),
      P = [
        [0, 0],
        [0.05, 0.1],
        [0.17, 0.12],
        [0.27, 0.25],
        [0.27 + b1, 0.27],
      ],
      ende = () => P[P.length - 1];
    if (tief > 0.55) P.push([ende()[0] + 0.14, 0.5], [ende()[0] + 0.14 + b2, 0.52]);
    P.push([ende()[0] + (tief - ende()[1]) * 0.6, tief]);
    P.push([ende()[0] + 9, tief]);
    return { D, P, tief, flach: tief > 0.55, b1, b2 };
  }
  // a brook's bed: a trough, a hand and a half deep, a little deeper where it is wide
  function bach(D) {
    const R = Math.max(...D.map(d => d[2])),
      k = Math.min(1, R / 0.32),
      tief = R > 0.5 ? 0.35 : 0.3;
    return {
      D,
      P: [
        [0, 0],
        [0.04 * k, 0.08],
        [0.1 * k, 0.1],
        [0.24 * k, tief - 0.03],
        [Math.max(0.25, R * 0.95), tief],
        [9, tief],
      ],
      tief,
    };
  }
  // the litres of a pond: up to a hand under the edge of the ground (rounded to 100)
  const liter = M => Math.max(100, Math.round(inhalt(M, 0.05).raum * 10) * 100);
  return { rand, tiefe, netz, treffer, farbe, inhalt, teich, bach, liter, HUMUS };
})();
