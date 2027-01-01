// ===================== planer: hedges in an aerial photo (HECKEN, pure) =====================
// A hedge is leaves in a band: as long as it likes, 0.6 to 3.5 m wide, with something else on both sides. For 24 directions the fields of the photo are read in lines that run
// that way; where a line is leafier than what lies beside it over some metres, it is a candidate. The best ones first, whatever they cover goes; then both ends are moved until the
// band sits, its width is measured across, and its look in numbers (MARKEN) decides how sure one can be.
//   HECKEN.suche(F, T, az) → [{ p: [[x, y], [x, y]] in pixels of 0.2 … m → metres from the north-west corner, breite, s, f }]
import { RASTER } from './baeume_raster.js';
export const HECKEN = (() => {
  const { halb, weich, wert, anteil } = RASTER,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    rampe = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const MARKEN = ['Laub Mitte', 'Laub gegen Seiten', 'Laub gegen bessere Seite', 'grün Mitte', 'grün gegen Seiten', 'dunkel Schattenseite', 'dunkel Sonnenseite', 'Licht gegen Sonnenseite', 'rauh', 'durchgehend', 'Länge', 'Breite', 'gleich breit', 'dunkel Mitte', 'Laub satt', 'rauh satt', 'sehr breit', 'aus Kronen', 'ganz im Schatten', 'heller als Rasen']; // prettier-ignore
  const Q = 0.3; // step across, metres
  function lage(F, T, az) {
    let P = { w: F.w, h: F.h, m: F.m, T, G: F.gruen, S: F.dunkel, L: F.hell, R: F.rauh, D: F.dach };
    if (F.m < 0.3) {
      const [t, g, s, l, r, d] = [T, F.gruen, F.dunkel, F.hell, F.rauh, F.dach].map(a => halb(a, F.w, F.h));
      P = { w: t.w, h: t.h, m: F.m * 2, T: t.a, G: g.a, S: s.a, L: l.a, R: r.a, D: d.a };
    }
    // a roof beside a line counts as leaves: the strip of lawn along a wall is no hedge
    P.D = P.D || new Float32Array(P.w * P.h);
    P.T = P.T.map((v, i) => Math.max(v, 0.75 * P.D[i]));
    P.G = P.G.map((v, i) => Math.max(v, 0.12 * P.D[i]));
    P.W = P.w * P.m;
    P.H = P.h * P.m;
    P.e = Math.sin(az);
    P.n = -Math.cos(az);
    P.ref = F.ref;
    // the photo's own lawn: green, smooth and not in the shade
    const l = [];
    for (let i = 0; i < P.L.length; i += 3)
      if (P.R[i] < 0.045 && P.G[i] > 0.03 && P.L[i] > 0.5 * F.ref && P.D[i] < 0.1) l.push(P.L[i] / F.ref);
    P.rasen = l.length > 0.003 * P.L.length ? anteil(l, 0.5) : 1.1;
    return P;
  }
  // the mean look across a line from a to b (metres, x east, y south): rows of offsets −3.6 … 3.6 m; positive: the side the shadows fall to
  const N = 12;
  function profil(P, a, b) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6,
      ux = (b[0] - a[0]) / l,
      uy = (b[1] - a[1]) / l;
    let nx = -uy,
      ny = ux;
    if (nx * P.e + ny * P.n < 0) ((nx = -nx), (ny = -ny));
    const n = Math.max(3, Math.round(l / 0.5)),
      K = 2 * N + 1,
      A = { T: new Float32Array(K), G: new Float32Array(K), S: new Float32Array(K), L: new Float32Array(K), R: new Float32Array(K) }, // prettier-ignore
      laengs = [];
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n) * l,
        x = a[0] + ux * s,
        y = a[1] + uy * s,
        z = new Float32Array(K);
      for (let k = 0; k < K; k++) {
        const o = (k - N) * Q,
          u = (x + nx * o) / P.m - 0.5,
          v = (y + ny * o) / P.m - 0.5;
        z[k] = wert(P.T, P.w, P.h, u, v);
        A.T[k] += z[k] / n;
        A.G[k] += wert(P.G, P.w, P.h, u, v) / n;
        A.S[k] += wert(P.S, P.w, P.h, u, v) / n;
        A.L[k] += wert(P.L, P.w, P.h, u, v) / P.ref / n;
        A.R[k] += wert(P.R, P.w, P.h, u, v) / n;
      }
      laengs.push(z);
    }
    return { A, laengs, l, nx, ny, ux, uy };
  }
  const schnitt = (a, i, j) => {
    let s = 0;
    for (let k = i; k <= j; k++) s += a[k];
    return s / (j - i + 1);
  };
  // the band that stands out most: its half width in steps and where its middle lies
  function band(pr) {
    let best = null;
    const { T, G } = pr.A;
    for (let h = 1; h <= 6; h++)
      for (let c = N - 3; c <= N + 3; c++) {
        const i = c - h,
          j = c + h;
        if (i < 3 || j > 2 * N - 3) continue;
        const m = schnitt(T, i, j) + 2 * schnitt(G, i, j),
          a = schnitt(T, i - 3, i - 1) + 2 * schnitt(G, i - 3, i - 1),
          b = schnitt(T, j + 1, j + 3) + 2 * schnitt(G, j + 1, j + 3),
          v = m - 0.5 * (a + b) - 0.35 * Math.max(a, b) + 0.35 * m;
        if (!best || v > best.v) best = { v, h, c };
      }
    return best;
  }
  function marken(P, a, b, kronen) {
    const pr = profil(P, a, b),
      { h, c, v } = band(pr),
      { T, G, S, L, R } = pr.A,
      i = c - h,
      j = c + h,
      tm = schnitt(T, i, j),
      ta = schnitt(T, i - 3, i - 1),
      tb = schnitt(T, j + 1, j + 3),
      gm = schnitt(G, i, j);
    let da = 0;
    const B = [];
    for (const z of pr.laengs) {
      const m = schnitt(z, i, j);
      if (m > 0.35 && m > 0.5 * (schnitt(z, i - 3, i - 1) + schnitt(z, j + 1, j + 3)) + 0.08) da++;
      let w = 0;
      for (let k = i - 2; k <= j + 2; k++) w += z[k] > 0.5 ? 1 : 0;
      B.push(w);
    }
    const bm = B.reduce((x, y) => x + y, 0) / B.length,
      bs = Math.sqrt(B.reduce((x, y) => x + (y - bm) * (y - bm), 0) / B.length);
    const f = new Float32Array(MARKEN.length);
    f[0] = tm;
    f[1] = tm - (ta + tb) / 2;
    f[2] = tm - Math.max(ta, tb);
    f[3] = clamp(gm * 10, -1, 3);
    f[4] = clamp((gm - (schnitt(G, i - 3, i - 1) + schnitt(G, j + 1, j + 3)) / 2) * 10, -1.5, 2);
    f[5] = schnitt(S, j, j + 3);
    f[6] = schnitt(S, i - 3, i - 1);
    f[7] = clamp(schnitt(L, i - 3, i - 1) - schnitt(L, i, j), -0.6, 0.8);
    f[8] = Math.min(1, schnitt(R, i, j) * 8);
    f[9] = da / pr.laengs.length;
    f[10] = Math.min(3, pr.l / 8);
    f[11] = (2 * h + 1) * Q;
    f[12] = bs / (bm + 1);
    f[13] = schnitt(S, i, j);
    f[14] = rampe(0.4, 0.65, tm);
    f[15] = rampe(0.1, 0.3, f[8]);
    f[16] = rampe(2.7, 3.9, f[11]);
    f[17] = kronen ? ausKronen(a, b, f[11], kronen) : 0;
    f[18] = rampe(0.6, 0.9, f[13]);
    f[19] = clamp(schnitt(L, i, j) - P.rasen, -0.6, 0.6);
    return { f, v, breite: (2 * h + 1) * Q, versatz: (c - N) * Q, i, j, pr };
  }
  // both rims of a band, across it: where light and green change most, the nearer to where the leaves seem to end the better (those are smeared half a metre outwards)
  let RAND = { licht: 1.5, gruen: 4, laub: 0.3, ein: 0.8, breit: 1.6 };
  function raender(pr, i, j) {
    const { T, G, L } = pr.A,
      kante = (soll, von, bis) => {
        let s = 1e-6 * soll,
          g = 1e-6;
        for (let k = von; k < bis; k++) {
          if (k < 0 || k > 2 * N - 1) continue;
          const e = RAND.licht * Math.abs(L[k + 1] - L[k]) + RAND.gruen * Math.abs(G[k + 1] - G[k]) + RAND.laub * Math.abs(T[k + 1] - T[k]), // prettier-ignore
            v = e * e * Math.exp(-((k + 0.5 - soll) ** 2) / (2 * RAND.breit ** 2));
          s += v * (k + 0.5);
          g += v;
        }
        return s / g;
      },
      m = (i + j) >> 1,
      a = kante(i - 0.5 + RAND.ein, i - 3, m),
      b = kante(j + 0.5 - RAND.ein, m, j + 3);
    return { breite: clamp((b - a) * Q, 0.5, 4), versatz: ((a + b) / 2 - (i + j) / 2) * Q };
  }
  // how much of a line lies in crowns that are much wider than the band: then it is a row of trees
  function ausKronen(a, b, breite, kronen) {
    let s = 0;
    for (let k = 0; k < 16; k++) {
      const x = a[0] + ((b[0] - a[0]) * (k + 0.5)) / 16,
        y = a[1] + ((b[1] - a[1]) * (k + 0.5)) / 16;
      let v = 0;
      for (const c of kronen)
        if (2 * c.r > 1.5 * breite || c.r > 1.9) {
          const d = Math.hypot(c.x - x, c.y - y);
          if (d < c.r * 1.2 + 0.3 && abst(a, b, c.x, c.y) < 0.7 * c.r + 0.2) v = Math.max(v, rampe(0.2, 0.5, c.s));
        }
      s += v / 16;
    }
    return s;
  }
  let GEWICHT = [-0.97, 2.216, 3.88, -0.367, 4.52, 0.797, -0.436, 0.84, -1.173, 1.157, 1.783, -0.761, -1.205, -2.085, -1.145, 0.002, -1.077, -1.592, -0.733, -2.869, -3.499]; // prettier-ignore
  const sicher = f => {
    let z = GEWICHT[f.length];
    for (let i = 0; i < f.length; i++) z += GEWICHT[i] * f[i];
    return 1 / (1 + Math.exp(-z));
  };

  // ---------------- candidates: lines in 24 directions ----------------
  function linien(P) {
    const { w, h, m } = P,
      E = new Float32Array(w * h),
      aus = [],
      g = weich(P.G, w, h, 0.6);
    for (let i = 0; i < E.length; i++) E[i] = P.T[i] + 2 * clamp(g[i], -0.1, 0.25);
    const diag = Math.ceil(Math.hypot(w, h)),
      cx = w / 2,
      cy = h / 2,
      fern = Math.max(2, Math.round(1.6 / m)), // how far beside the line the other side is read
      lang = Math.round(2.2 / m); // half the length a mean runs over
    const R = new Float32Array(diag * diag),
      M = new Float32Array(diag * diag);
    for (let t = 0; t < 24; t++) {
      const c = Math.cos((t * Math.PI) / 24),
        s = Math.sin((t * Math.PI) / 24);
      R.fill(-1);
      for (let j = 0; j < diag; j++)
        for (let i = 0; i < diag; i++) {
          const a = i - diag / 2,
            b = j - diag / 2,
            x = cx + a * c - b * s,
            y = cy + a * s + b * c;
          if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) continue;
          R[j * diag + i] = wert(E, w, h, x, y);
        }
      // the line against what lies beside it, smoothed along
      for (let j = fern; j < diag - fern; j++) {
        let sum = 0,
          n = 0;
        const z = new Float32Array(diag);
        for (let i = 0; i < diag; i++) {
          const k = j * diag + i,
            q = R[k],
            a = R[k - fern * diag],
            b = R[k + fern * diag];
          z[i] = q < -0.5 || a < -0.5 || b < -0.5 ? NaN : q - 0.5 * (a + b) - 0.3 * Math.max(a, b) + 0.3 * q;
        }
        for (let i = -lang; i < diag; i++) {
          const v = z[i + lang],
            o = z[i - lang - 1];
          if (v === v && v !== undefined) ((sum += v), n++);
          if (o === o && o !== undefined) ((sum -= o), n--);
          if (i >= 0) M[j * diag + i] = n > lang ? sum / n : -1;
        }
      }
      for (let j = fern + 1; j < diag - fern - 1; j++)
        for (let i = 0; i < diag; i++) {
          const an = k => M[j * diag + k] > 0.16 && M[j * diag + k] >= M[(j - 1) * diag + k] - 0.03 && M[j * diag + k] >= M[(j + 1) * diag + k] - 0.03; // prettier-ignore
          if (!an(i)) continue;
          let e = i,
            luecke = 0,
            sum = 0;
          for (let k = i; k < diag && luecke < 3; k++) {
            if (an(k)) ((e = k), (luecke = 0), (sum += M[j * diag + k]));
            else luecke++;
          }
          const l = (e - i + 1) * m;
          if (l >= 2.4) {
            const o = b => [(cx + (b - diag / 2) * c - (j - diag / 2) * s + 0.5) * m, (cy + (b - diag / 2) * s + (j - diag / 2) * c + 0.5) * m]; // prettier-ignore
            aus.push({ a: o(i - lang * 0.3), b: o(e + lang * 0.3), k: (sum / (e - i + 1)) * Math.min(l + 2, 26) });
          }
          i = e + 1;
        }
    }
    return aus.sort((p, q) => q.k - p.k);
  }
  const abst = (a, b, x, y) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9), 0, 1);
    return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
  };
  function suche(F, T, az, o = {}) {
    const P = lage(F, T, az),
      da = [];
    for (const c of linien(P)) {
      if (da.length >= (o.hoechstens || 160)) break;
      // how much of it is covered already
      let zu = 0;
      for (let k = 0; k < 9; k++) {
        const x = c.a[0] + ((c.b[0] - c.a[0]) * k) / 8,
          y = c.a[1] + ((c.b[1] - c.a[1]) * k) / 8;
        if (da.some(q => abst(q.a, q.b, x, y) < 1.5)) zu++;
      }
      if (zu > 4) continue;
      // both ends to and fro until the band sits
      let { a, b } = c,
        best = marken(P, a, b);
      const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]),
        nx = -(b[1] - a[1]) / l0,
        ny = (b[0] - a[0]) / l0;
      for (const q of [0.6, 0.3])
        for (const [i, j] of [
          [1, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          // prettier-ignore
          const a2 = [a[0] + nx * q * i, a[1] + ny * q * i],
            b2 = [b[0] + nx * q * j, b[1] + ny * q * j],
            v = marken(P, a2, b2);
          if (v.v > best.v + 0.004) ((a = a2), (b = b2), (best = v));
        }
      // its middle, then its ends: cut off what is no longer leafier than its sides, go on while it is
      const v = best.versatz,
        { nx: mx, ny: my, ux, uy } = best.pr;
      a = [a[0] + mx * v, a[1] + my * v];
      b = [b[0] + mx * v, b[1] + my * v];
      const h = Math.max(1, Math.round((best.breite / Q - 1) / 2)),
        gut = (x, y) => {
          if (x < 0 || y < 0 || x > P.W || y > P.H) return false;
          const z = d => wert(P.T, P.w, P.h, (x + mx * d) / P.m - 0.5, (y + my * d) / P.m - 0.5),
            m = (z(0) + z(0.3) + z(-0.3)) / 3,
            s = h * Q + 0.75;
          return m > 0.35 && m > 0.5 * (z(s) + z(-s)) + 0.06;
        };
      const ende = (p, ri) => {
        let s = 0,
          fehl = 0,
          bis = 0;
        // (inwards first)
        for (s = 0; s < l0 / 2 && !(gut(p[0] - ux * ri * s, p[1] - uy * ri * s) && gut(p[0] - ux * ri * (s + 0.4), p[1] - uy * ri * (s + 0.4))); s += 0.4); // prettier-ignore
        if (s > 0) return [p[0] - ux * ri * s, p[1] - uy * ri * s];
        for (s = 0.4; s < 12 && fehl < 3; s += 0.4)
          if (gut(p[0] + ux * ri * s, p[1] + uy * ri * s)) ((bis = s), (fehl = 0));
          else fehl++;
        return [p[0] + ux * ri * bis, p[1] + uy * ri * bis];
      };
      a = ende(a, -1);
      b = ende(b, 1);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 2.2) continue;
      let dach = 0;
      for (let k = 0; k < 12; k++) dach += wert(P.D, P.w, P.h, (a[0] + ((b[0] - a[0]) * (k + 0.5)) / 12) / P.m - 0.5, (a[1] + ((b[1] - a[1]) * (k + 0.5)) / 12) / P.m - 0.5) / 12; // prettier-ignore
      if (dach > 0.25) continue;
      const e = marken(P, a, b, o.kronen);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 2.2 * e.breite) continue; // (as long as wide: a crown)
      // (its place and width as one sees them)
      const r = raender(e.pr, e.i, e.j),
        d = e.versatz + r.versatz,
        an = p => [p[0] + e.pr.nx * d, p[1] + e.pr.ny * d];
      da.push({ a: an(a), b: an(b), breite: r.breite, f: e.f, s: sicher(e.f), k: c.k });
    }
    if (o.alle) return da;
    // the surest first: what runs mostly beside or on a surer one is the same hedge, what lies mostly in crowns is a row of trees
    const aus = [];
    for (const h of da.sort((p, q) => q.s - p.s)) {
      if (h.f[17] > 0.55) continue;
      let zu = 0;
      for (let k = 0; k < 12; k++) {
        const x = h.a[0] + ((h.b[0] - h.a[0]) * (k + 0.5)) / 12,
          y = h.a[1] + ((h.b[1] - h.a[1]) * (k + 0.5)) / 12;
        if (aus.some(q => abst(q.a, q.b, x, y) < Math.max(1.5, 0.45 * (q.breite + h.breite + 0.9)))) zu++;
      }
      if (zu < 7) aus.push(h);
    }
    return aus;
  }
  // ---------------- pieces that go on in one another become one hedge ----------------
  function verbinde(L, weit = 2.2, knick = 1.75) {
    const Z = L.map(({ a, b, p = [a, b], breite, s }) => ({ p, breite, s, l: p.reduce((l, q, i) => l + (i && Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])), 0) })), // prettier-ignore
      ri = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let mal = 0; mal < 60; mal++) {
      let best = null;
      for (let i = 0; i < Z.length; i++)
        for (let j = i + 1; j < Z.length; j++)
          for (const [vi, vj] of [
            [0, 0],
            [0, 1],
            [1, 0],
            [1, 1],
          ]) {
            // prettier-ignore
            const A = vi ? Z[i].p : Z[i].p.slice().reverse(), // … ends where the other begins
              B = vj ? Z[j].p.slice().reverse() : Z[j].p,
              e = A[A.length - 1],
              f = B[0],
              d = Math.hypot(e[0] - f[0], e[1] - f[1]);
            if (d > weit) continue;
            let w = Math.abs(ri(A[A.length - 2], e) - ri(f, B[1]));
            w = Math.min(w, 2 * Math.PI - w);
            if (w > knick) continue; // (a corner of a garden is 90°)
            const v = d + w;
            if (!best || v < best.v) best = { v, i, j, A, B, w };
          }
      if (!best) break;
      const { i, j, A, B, w } = best,
        e = A[A.length - 1],
        f = B[0],
        a = A[A.length - 2],
        b = B[1],
        n = (e[0] - a[0]) * (b[1] - f[1]) - (e[1] - a[1]) * (b[0] - f[0]);
      let m = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2];
      // at a corner: where the two lines meet
      if (w > 0.35 && Math.abs(n) > 1e-6) {
        const t = ((f[0] - a[0]) * (b[1] - f[1]) - (f[1] - a[1]) * (b[0] - f[0])) / n,
          q = [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t];
        if (Math.hypot(q[0] - m[0], q[1] - m[1]) < weit) m = q;
      }
      const l = Z[i].l + Z[j].l,
        neu = {
          p: [...A.slice(0, -1), m, ...B.slice(1)],
          breite: (Z[i].breite * Z[i].l + Z[j].breite * Z[j].l) / l,
          s: (Z[i].s * Z[i].l + Z[j].s * Z[j].l) / l,
          l,
        };
      Z.splice(j, 1);
      Z.splice(i, 1, neu);
    }
    return Z;
  }
  const setze = (g, r) => ((GEWICHT = g || GEWICHT), (RAND = { ...RAND, ...r }));
  return { suche, verbinde, MARKEN, setze, sicher, abst };
})();
