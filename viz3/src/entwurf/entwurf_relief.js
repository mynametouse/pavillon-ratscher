// ===================== entwurf 16: the lie of the land (ENTRELIEF, pure) =====================
// Falko, 28.12.2026, 18:08: „… dass dies nun nicht speziell für dieses grundstück sondern alle möglichen kleineren bis größeren grundstück auch mit unterschiedlichen geologischen
// begeben heiten und höhenunterschienden funktionieren muss (auch mit hängen etc.)“
// A plot is not a sheet of paper: what has to stand level goes where it is nearly level, water where it gathers, trees where nobody can mow, and a way climbs along the slope and not straight up.
// All of it is read from the heights a plot brings along (site.boden: { x0, y0, schritt, nx, ny, z: [cm] }, the same as grund/entwuerfe/entw_lage.js makes them).
//   ENTRELIEF.lies(site, R, innen, lat)   → null where the plot is as good as level, else fields on the raster R (R.n cells):
//     { z: metres, steil: metres of fall per metre, gu, gv: which way it rises (house grid), senke: -1 on a top … 1 in a hollow, sonn: -1 leaning away from the sun at noon … 1 towards it,
//       hoch: 0 the lowest … 1 the highest ground of the plot, spanne: metres between them, mittel: how steep on average, flach(s): what share of the ground is less steep than s }
//   ENTRELIEF.hoehe(site)                 → (x, y) → metres
//   ENTRELIEF.linien(site, schritt)       → contour lines: [{ z, dick, L: [[x, y] …] }], schritt left out: what suits the plot
export const ENTRELIEF = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    RAD = Math.PI / 180;
  function hoehe(site) {
    const G = site && site.boden;
    if (!G || !G.z) return () => 0;
    return (x, y) => {
      const u = clamp((x - G.x0) / G.schritt, 0, G.nx - 1.001),
        v = clamp((y - G.y0) / G.schritt, 0, G.ny - 1.001),
        i = u | 0,
        j = v | 0,
        a = u - i,
        b = v - j,
        k = j * G.nx + i;
      return ((G.z[k] * (1 - a) + G.z[k + 1] * a) * (1 - b) + (G.z[k + G.nx] * (1 - a) + G.z[k + G.nx + 1] * a) * b) / 100; // prettier-ignore
    };
  }
  function lies(site, R, innen, lat = 51) {
    if (!site.boden || !site.boden.z) return null;
    const h = hoehe(site),
      m2 = innen.reduce((s, v) => s + v, 0) * R.q * R.q,
      // (over so many metres to each side: a molehill is no slope)
      a = clamp(Math.sqrt(m2) / 24, 1.2, 3.2),
      // cells of about a metre are enough for a slope; between them it is taken over
      s = Math.max(1, Math.round(clamp(Math.sqrt(m2) / 60, 0.5, 1.6) / R.q)),
      z = new Float32Array(R.n),
      steil = new Float32Array(R.n),
      gu = new Float32Array(R.n),
      gv = new Float32Array(R.n),
      senke = new Float32Array(R.n),
      sonn = new Float32Array(R.n),
      hoch = new Float32Array(R.n),
      // the noon sun in the house grid
      su = lat < 0 ? [R.U[1], R.V[1]] : [-R.U[1], -R.V[1]],
      weit = clamp(Math.sqrt(m2) * 0.17, 5, 18);
    let [lo, hi, summe, n] = [1e9, -1e9, 0, 0];
    const O = [],
      K = Array.from({ length: 16 }, (_, i) => [Math.cos(i * 22.5 * RAD), Math.sin(i * 22.5 * RAD), i % 2 ? 0.55 : 1]);
    for (let j = 0; j < R.nv; j += s)
      for (let i = 0; i < R.nu; i += s) {
        const jj = Math.min(R.nv - 1, j + (s >> 1)),
          ii = Math.min(R.nu - 1, i + (s >> 1)),
          k = jj * R.nu + ii,
          [x, y] = R.welt(...R.ort(k)),
          c = h(x, y),
          fu = (h(x + R.U[0] * a, y + R.U[1] * a) - h(x - R.U[0] * a, y - R.U[1] * a)) / (2 * a),
          fv = (h(x + R.V[0] * a, y + R.V[1] * a) - h(x - R.V[0] * a, y - R.V[1] * a)) / (2 * a),
          g = Math.hypot(fu, fv);
        // lower or higher than what lies round it
        let r = 0,
          w = 0;
        for (const q of K) {
          r += h(x + q[0] * weit * q[2], y + q[1] * weit * q[2]);
          w++;
        }
        const d = r / w - c,
          so = g > 0.01 ? -(fu * su[0] + fv * su[1]) : 0;
        let da = false;
        for (let y2 = j; y2 < Math.min(R.nv, j + s); y2++)
          for (let x2 = i; x2 < Math.min(R.nu, i + s); x2++) {
            const l = y2 * R.nu + x2;
            steil[l] = g;
            gu[l] = fu;
            gv[l] = fv;
            senke[l] = clamp(d / (0.035 * weit + 0.25), -1, 1);
            sonn[l] = clamp(so / 0.25, -1, 1);
            if (innen[l]) da = true;
          }
        if (!da) continue;
        O.push(g);
        summe += g;
        n++;
      }
    for (let k = 0; k < R.n; k++) {
      const p = R.welt(...R.ort(k));
      z[k] = h(p[0], p[1]);
      if (!innen[k]) continue;
      if (z[k] < lo) lo = z[k];
      if (z[k] > hi) hi = z[k];
    }
    if (!n) return null;
    const spanne = hi - lo,
      mittel = summe / n;
    // (a hand's breadth here and there is no lie of the land)
    if (mittel < 0.02 && spanne < 0.6) return null;
    for (let k = 0; k < R.n; k++) hoch[k] = clamp((z[k] - lo) / (spanne || 1), 0, 1);
    O.sort((p, q) => p - q);
    const flach = x => {
      let [p, q] = [0, O.length];
      while (p < q) {
        const m = (p + q) >> 1;
        if (O[m] <= x) p = m + 1;
        else q = m;
      }
      return p / O.length;
    };
    return { z, steil, gu, gv, senke, sonn, hoch, spanne, mittel, lo, hi, flach };
  }
  // contour lines: where the heights pass a round number (marching squares, the pieces joined)
  function linien(site, schritt) {
    const G = site && site.boden;
    if (!G || !G.z) return [];
    const Z = G.z.map(v => v / 100),
      lo = Math.min(...Z),
      hi = Math.max(...Z),
      dz = schritt || [0.25, 0.5, 1, 2, 5].find(d => (hi - lo) / d <= 16) || 10,
      aus = [];
    if (hi - lo < 0.3) return [];
    for (let c = Math.ceil(lo / dz) * dz, nr = Math.round(c / dz); c < hi; c = ++nr * dz) {
      const S = new Map(), // end → the pieces that end there
        lege = (a, b) => {
          for (const [p, q] of [
            [a, b],
            [b, a],
          ]) {
            // prettier-ignore
            const k = p.join();
            (S.get(k) || S.set(k, []).get(k)).push({ p, q, t: null });
          }
          const [x, y] = [S.get(a.join()).at(-1), S.get(b.join()).at(-1)];
          x.t = y;
          y.t = x;
        },
        // (a height that is exactly the round number counts as just above it)
        e = 1e-4,
        ort = (i, j, i2, j2) => {
          const p = Z[j * G.nx + i] + e - c,
            q = Z[j2 * G.nx + i2] + e - c,
            t = p / (p - q);
          return [Math.round((G.x0 + (i + (i2 - i) * t) * G.schritt) * 1000) / 1000, Math.round((G.y0 + (j + (j2 - j) * t) * G.schritt) * 1000) / 1000]; // prettier-ignore
        };
      for (let j = 0; j + 1 < G.ny; j++)
        for (let i = 0; i + 1 < G.nx; i++) {
          const E = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], // prettier-ignore
            o = E.map(([x, y]) => Z[y * G.nx + x] + e > c),
            P = [];
          for (let k = 0; k < 4; k++) if (o[k] !== o[(k + 1) % 4]) P.push(k % 2 ? (k === 1 ? ort(i + 1, j, i + 1, j + 1) : ort(i, j, i, j + 1)) : k ? ort(i, j + 1, i + 1, j + 1) : ort(i, j, i + 1, j)); // prettier-ignore
          for (let k = 0; k + 1 < P.length; k += 2) if (P[k].join() !== P[k + 1].join()) lege(P[k], P[k + 1]);
        }
      const weg = new Set();
      for (const anfang of [true, false])
        for (const A of S.values())
          for (const s of A) {
            if (weg.has(s) || (anfang && A.length !== 1)) continue;
            const L = [s.p];
            let t = s;
            while (t && !weg.has(t)) {
              weg.add(t);
              weg.add(t.t);
              L.push(t.q);
              t = (S.get(t.q.join()) || []).find(x => !weg.has(x));
            }
            if (L.length > 2) aus.push({ z: c, dick: nr % 5 === 0, L });
          }
    }
    return aus;
  }
  return { lies, hoehe, linien };
})();
