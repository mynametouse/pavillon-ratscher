// ===================== natur 0: free forms – smooth lines and outlines (GBFORM, pure, imports nothing) =====================
// Falko, 22.12.2026: „… alles ist sehr gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch organische Strukturen“. A thing with a free form keeps
// o.f = { p: [[x, y, s?] …], b?, zu? } in its own frame (metres): p the points its smooth line runs through (s = 1: a sharp corner), zu a closed outline, else
// a centre line of width b. In that frame x runs along az, y to its left (gb_regeln.js corners, gb_3d.js toSite).
//   GBFORM.ok(f, art)              such a form cleaned up, or null       art: 'linie' | 'flaeche'
//   GBFORM.kurve(p, zu, q)         the smooth line (centripetal Catmull–Rom) as points no further apart than q
//   GBFORM.band(L, b, o)           { l, r, P }: both edges of a path along L and its outline     o: { natur: 0 … 1, k, kappe: 0 … 1 round ends, or [beginning, end] }
//   GBFORM.umriss(f, o)            the outline of either kind
//   GBFORM.strich(roh, tol, zu)    a stroke drawn by hand → few points p
//   GBFORM.rund(w, d, k, o)        points p of a natural outline in the place of a rectangle w × d       o: { wellig }
//   GBFORM.schwung(P, o)           a way in straight pieces → a gently swinging one     o: { frei(x, y) → may the way run here, k, weit }
//   GBFORM.laenge(L, zu) .inhalt(P) .drin(P, x, y) .abstand(P, x, y) (inside positive) .kasten(P) [x0, x1, y0, y1] .mitte(P) .kreuzt(P)
//   GBFORM.feld(P, q)              (x, y) → abstand, for many places of one outline
//   GBFORM.dreiecke(P)             triangles [i, j, k …] of an outline
//   GBFORM.netz(P, q, saum)        { pos: [x, y …], tri, s: [metres from the edge …] } triangles with inner points, a ring of width saum at the edge
//   GBFORM.streu(P, abst, k, rand) scattered points [x, y, r 0 … 1] at least 0.6 · abst apart, rand metres inside
//   GBFORM.gruppen(P, g, k)        planting in drifts: (x, y) → 0 … g.length − 1, the share of each after its weight g[i]
//   GBFORM.welt(it, L) .eigen(it, L)   between a thing's own frame and the site (a third value of a point is kept)
//   GBFORM.legen(L, o)             points of the site → { x, y, az, o: { w, d, f } } of a new thing     o: { zu, b, az = 90 }
// Deterministic: the same form always looks the same (k: a seed).
export const GBFORM = (() => {
  const zahl = Number.isFinite,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r2 = v => Math.round(v * 100) / 100,
    abst = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const rnd = (i, k = 0) => {
    const v = Math.sin(i * 127.1 + k * 311.7 + 0.137) * 43758.5453;
    return v - Math.floor(v);
  };
  // a calm wave along a length, −1 … 1
  const welle = (s, k) =>
    0.55 * Math.sin(s * 0.83 + rnd(1, k) * 6.283) +
    0.3 * Math.sin(s * 1.9 + rnd(2, k) * 6.283) +
    0.15 * Math.sin(s * 4.3 + rnd(3, k) * 6.283);

  // ---------------- the form as it is kept ----------------
  function ok(f, art) {
    if (!f || typeof f !== 'object' || !Array.isArray(f.p)) return null;
    const zu = art ? art === 'flaeche' : !!f.zu,
      p = [];
    for (const q of f.p) {
      if (!Array.isArray(q) || !zahl(q[0]) || !zahl(q[1]) || Math.abs(q[0]) > 80 || Math.abs(q[1]) > 80) continue;
      const z = [r2(q[0]), r2(q[1])],
        a = p[p.length - 1];
      if (a && abst(a, z) < 0.05) continue;
      if (q[2] === 1) z.push(1);
      p.push(z);
      if (p.length >= 80) break;
    }
    if (zu && p.length > 3 && abst(p[0], p[p.length - 1]) < 0.05) p.pop();
    if (p.length < (zu ? 3 : 2)) return null;
    const o = { p };
    if (zu) o.zu = true;
    else o.b = r2(clamp(zahl(f.b) ? f.b : 1, 0.1, 8));
    return o;
  }

  // ---------------- the smooth line ----------------
  function kurve(p, zu, q = 0.25) {
    const n = p.length;
    if (n < 2) return p.map(a => [a[0], a[1]]);
    const out = [],
      m = zu ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const A = p[i],
        B = p[(i + 1) % n],
        spiegel = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]],
        P0 = A[2] === 1 || (!zu && i === 0) ? spiegel(A, B) : p[(i + n - 1) % n],
        P3 = B[2] === 1 || (!zu && i === n - 2) ? spiegel(B, A) : p[(i + 2) % n],
        t1 = Math.sqrt(Math.max(1e-4, abst(P0, A))),
        t2 = t1 + Math.sqrt(Math.max(1e-4, abst(A, B))),
        t3 = t2 + Math.sqrt(Math.max(1e-4, abst(B, P3))),
        N = Math.max(1, Math.ceil((abst(A, B) * 1.12) / q));
      for (let j = 0; j < N; j++) {
        const t = t1 + ((t2 - t1) * j) / N,
          z = [0, 1].map(c => {
            const a1 = ((t1 - t) / t1) * P0[c] + (t / t1) * A[c],
              a2 = ((t2 - t) / (t2 - t1)) * A[c] + ((t - t1) / (t2 - t1)) * B[c],
              a3 = ((t3 - t) / (t3 - t2)) * B[c] + ((t - t2) / (t3 - t2)) * P3[c],
              b1 = ((t2 - t) / t2) * a1 + (t / t2) * a2,
              b2 = ((t3 - t) / (t3 - t1)) * a2 + ((t - t1) / (t3 - t1)) * a3;
            return ((t2 - t) / (t2 - t1)) * b1 + ((t - t1) / (t2 - t1)) * b2;
          });
        out.push(z);
      }
    }
    if (!zu) out.push([p[n - 1][0], p[n - 1][1]]);
    return out;
  }
  const laenge = (L, zu) => {
    let s = 0;
    for (let i = 0; i < L.length - (zu ? 0 : 1); i++) s += abst(L[i], L[(i + 1) % L.length]);
    return s;
  };

  // ---------------- a path of some width ----------------
  function band(L, b, o = {}) {
    const natur = o.natur || 0,
      k = o.k || 0,
      h = b / 2,
      l = [],
      r = [],
      n = L.length;
    let s = 0;
    for (let i = 0; i < n; i++) {
      if (i) s += abst(L[i - 1], L[i]);
      const a = L[Math.max(0, i - 1)],
        c = L[Math.min(n - 1, i + 1)],
        d = abst(a, c) || 1,
        nx = -(c[1] - a[1]) / d,
        ny = (c[0] - a[0]) / d,
        w = o.weite ? o.weite(s) : 1, // natur-wege: o.weite(s) – how much wider the band is s metres along (where a way runs into another)
        hl = h * w * (1 + natur * 0.16 * welle(s, k + 1)),
        hr = h * w * (1 + natur * 0.16 * welle(s, k + 7));
      l.push([L[i][0] + nx * hl, L[i][1] + ny * hl]);
      r.push([L[i][0] - nx * hr, L[i][1] - ny * hr]);
    }
    // inside a tight bend the edge would run back over itself: what lies nearer to the centre line than the edge may is left out
    const R = randVon(L, true),
      eng = h * (1 - natur * 0.16) * 0.94;
    const rein = E0 => {
      const E = ohneSchleifen(E0),
        F = E.filter((q, i) => i === 0 || i === E.length - 1 || R.nah(q[0], q[1], eng) > eng);
      return F.length >= 2 ? F : [E[0], E[E.length - 1]];
    };
    const li = rein(l),
      re = rein(r),
      kap2 = [].concat(o.kappe ?? 0, o.kappe ?? 0).slice(0, 2), // natur-wege: [its beginning, its end] may differ (straight before a door)
      ende = (a, c, e, kap0) => {
        const kap = clamp(Array.isArray(o.kappe) ? kap0 : (o.kappe ?? 0), 0, 1);
        // from a round to c, bulging out over the end e of the line
        if (kap <= 0) return [];
        const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2],
          u = [(a[0] - c[0]) / 2, (a[1] - c[1]) / 2],
          d = Math.hypot(e[0], e[1]) || 1,
          v = [(e[0] / d) * h * kap, (e[1] / d) * h * kap],
          Z = [];
        for (let j = 1; j < 6; j++) {
          const w = (Math.PI * j) / 6;
          Z.push([m[0] + u[0] * Math.cos(w) + v[0] * Math.sin(w), m[1] + u[1] * Math.cos(w) + v[1] * Math.sin(w)]);
        }
        return Z;
      },
      z = n - 1,
      P = [
        ...re,
        ...ende(re[re.length - 1], li[li.length - 1], [L[z][0] - L[z - 1][0], L[z][1] - L[z - 1][1]], kap2[1]),
        ...li.slice().reverse(),
        ...ende(li[0], re[0], [L[0][0] - L[1][0], L[0][1] - L[1][1]], kap2[0]),
      ];
    return { l: li, r: re, P };
  }
  // an edge without the small loops it makes inside a tight bend: cut where it crosses itself
  function ohneSchleifen(E) {
    let L = E;
    for (let mal = 0; mal < 12; mal++) {
      let gef = null;
      for (let i = 0; i < L.length - 3 && !gef; i++)
        for (let j = Math.min(L.length - 2, i + 60); j > i + 1; j--) {
          const a = L[i],
            b = L[i + 1],
            c = L[j],
            d = L[j + 1],
            n = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
          if (Math.abs(n) < 1e-12) continue;
          const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / n,
            u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / n;
          if (t > 0 && t < 1 && u > 0 && u < 1) {
            gef = { i, j, x: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] };
            break;
          }
        }
      if (!gef) break;
      L = [...L.slice(0, gef.i + 1), gef.x, ...L.slice(gef.j + 1)];
    }
    return L;
  }
  const umriss = (f, o = {}) =>
    f.zu
      ? kurve(f.p, true, o.q || 0.25)
      : band(kurve(f.p, false, o.q || 0.25), f.b || 1, Object.assign({ kappe: 0.5 }, o)).P;

  // ---------------- measures ----------------
  function fuss(q, a, b) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-12), 0, 1),
      p = [a[0] + dx * t, a[1] + dy * t];
    return { d: abst(q, p), p, t };
  }
  function richtung(P) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  }
  const inhalt = P => Math.abs(richtung(P));
  function drin(P, x, y) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  }
  // natur-flaechen: in one go and without a new object per side – a large bed asks for it a hundred thousand times. To the last digit the same as
  // the shortest Math.hypot over all sides (gardens drawn from a seed hang on it), the root only for the sides that can still be the nearest
  function abstand(P, x, y) {
    let d = 1e9,
      g = 1e18,
      c = false;
    const n = P.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = P[j][0],
        ay = P[j][1],
        bx = P[i][0],
        by = P[i][1],
        dx = bx - ax,
        dy = by - ay,
        t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-12),
        u = t < 0 ? 0 : t > 1 ? 1 : t,
        ex = ax + dx * u - x,
        ey = ay + dy * u - y,
        q = ex * ex + ey * ey;
      if (q < g * 1.000001) {
        if (q < g) g = q;
        d = Math.min(d, Math.hypot(ex, ey));
      }
      if (by > y !== ay > y && x < ((ax - bx) * (y - by)) / (ay - by) + bx) c = !c;
    }
    return c ? d : -d;
  }
  // ---- many places against one outline: how far is its edge, is it inside? (A meadow of a plot of 8000 m² has two hundred corners, and every half metre of the garden asks.) The
  // pieces lie in bundles of eight with a box round each; a bundle farther away than the nearest piece so far is not looked at. The answer is that of all pieces, to the last digit.
  //   R = randVon(P, offen)     P: an outline, offen: a line       (it copies the points: P may change afterwards)
  //   R.nah(x, y, bis)          metres to the edge, the shortest Math.hypot over all pieces; more than `bis`: Infinity
  //   R.quadrat(x, y, bis)      the square of it, no more than `bis`: for who takes the root himself
  //   R.abstand(x, y)           abstand(P, x, y)
  //   R.drin(x, y, vorn)        inside? as drin(P, x, y); vorn: where an edge crosses is reckoned from its first point (gb_natuerlich.js aussen)
  const BUND = 8;
  function randVon(P, offen) {
    const n = P.length,
      m = offen ? n - 1 : n,
      K = Math.ceil(m / BUND),
      F = z => new Float64Array(z),
      [ax, ay, ux, uy, l2, W] = [F(m), F(m), F(m), F(m), F(m), F(m)],
      [x0, x1, y0, y1] = [F(K).fill(Infinity), F(K).fill(-Infinity), F(K).fill(Infinity), F(K).fill(-Infinity)];
    for (let i = 0; i < m; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        k = (i / BUND) | 0;
      ax[i] = a[0];
      ay[i] = a[1];
      ux[i] = b[0] - a[0];
      uy[i] = b[1] - a[1];
      l2[i] = ux[i] * ux[i] + uy[i] * uy[i];
      x0[k] = Math.min(x0[k], a[0], b[0]);
      x1[k] = Math.max(x1[k], a[0], b[0]);
      y0[k] = Math.min(y0[k], a[1], b[1]);
      y1[k] = Math.max(y1[k], a[1], b[1]);
    }
    const bei = i => (l2[i] ? Math.max(0, Math.min(1, W[i])) : 0),
      nahe = new Int32Array(m); // the pieces that may be the nearest: two of them meet in a corner
    let zuletzt = 0, // the bundle that was nearest last time: the next place mostly lies beside it
      z = 0;
    // (a hair more than the nearest so far: two ways of rounding must not hide a piece)
    const haar = e => e * (1 + 1e-9) + 1e-12;
    function quadrat(x, y, bis = Infinity) {
      let e = bis,
        g = haar(e),
        da = zuletzt;
      z = 0;
      for (let q = -1; q < K; q++) {
        if (q === zuletzt) continue;
        const k = q < 0 ? zuletzt : q,
          dx = x < x0[k] ? x0[k] - x : x > x1[k] ? x - x1[k] : 0,
          dy = y < y0[k] ? y0[k] - y : y > y1[k] ? y - y1[k] : 0;
        if (dx * dx + dy * dy > g) continue;
        for (let i = k * BUND, l = Math.min(m, i + BUND); i < l; i++) {
          let t = l2[i] ? ((x - ax[i]) * ux[i] + (y - ay[i]) * uy[i]) / l2[i] : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = ax[i] + ux[i] * t - x,
            ey = ay[i] + uy[i] * t - y,
            f = ex * ex + ey * ey;
          if (f > g) continue;
          W[i] = t;
          if (haar(f) < e) z = 0;
          nahe[z++] = i;
          if (f < e) {
            e = f;
            g = haar(e);
            da = k;
          }
        }
      }
      zuletzt = da;
      return e;
    }
    // (nothing nearer than `bis`: then there is nothing some steps farther on either, which saves the middle of a lake the looking)
    let [lx, ly, leer] = [0, 0, -1];
    function weg(x, y) {
      let w = Infinity;
      for (let k = 0; k < K; k++) {
        const dx = x < x0[k] ? x0[k] - x : x > x1[k] ? x - x1[k] : 0,
          dy = y < y0[k] ? y0[k] - y : y > y1[k] ? y - y1[k] : 0;
        w = Math.min(w, dx * dx + dy * dy);
      }
      [lx, ly, leer] = [x, y, Math.sqrt(w) * (1 - 1e-9)];
    }
    function nah(x, y, bis = Infinity) {
      const r = leer - bis;
      if (r > 0 && (x - lx) ** 2 + (y - ly) ** 2 < r * r) return Infinity;
      quadrat(x, y, bis * bis);
      if (!z) weg(x, y);
      let d = Infinity;
      for (let j = 0; j < z; j++) {
        const i = nahe[j],
          t = bei(i);
        d = Math.min(d, Math.hypot(ax[i] + ux[i] * t - x, ay[i] + uy[i] * t - y));
      }
      return d > bis ? Infinity : d;
    }
    // (mostly asked row by row: where a row crosses the outline is reckoned once)
    const X = new Float64Array(m);
    let [zy, zv, zn] = [NaN, false, 0];
    function drin(x, y, vorn = false) {
      if (y !== zy || vorn !== zv) {
        [zy, zv, zn] = [y, vorn, 0];
        for (let k = 0; k < K; k++) {
          if (y0[k] > y || y1[k] <= y) continue;
          for (let i = k * BUND, l = Math.min(m, i + BUND); i < l; i++) {
            const sy = ay[i],
              j = i + 1 < m ? i + 1 : 0,
              ey = ay[j];
            if (sy > y === ey > y) continue;
            X[zn++] = vorn ? (ux[i] * (y - sy)) / uy[i] + ax[i] : ((ax[i] - ax[j]) * (y - ey)) / (sy - ey) + ax[j];
          }
        }
      }
      let c = false;
      for (let i = 0; i < zn; i++) if (x < X[i]) c = !c;
      return c;
    }
    return { quadrat, nah, drin, abstand: (x, y) => (drin(x, y) ? nah(x, y) : -nah(x, y)) };
  }
  // … and for many places of one outline: a grid of it, read between its points; near the edge it asks exactly
  function feld(P, q0 = 0.2) {
    const K = kasten(P),
      q = Math.max(q0, Math.sqrt(((K[1] - K[0]) * (K[3] - K[2])) / 2600)),
      x0 = K[0] - q,
      y0 = K[2] - q,
      nx = Math.ceil((K[1] - x0) / q) + 2,
      ny = Math.ceil((K[3] - y0) / q) + 2,
      H = new Float32Array(nx * ny),
      { abstand } = randVon(P);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = abstand(x0 + i * q, y0 + j * q);
    return (x, y) => {
      const u = (x - x0) / q,
        v = (y - y0) / q,
        i = Math.floor(u),
        j = Math.floor(v);
      if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return abstand(x, y);
      const a = u - i,
        b = v - j,
        o = j * nx + i,
        d = (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + nx] * (1 - a) + H[o + nx + 1] * a) * b;
      return d > -q * 1.5 && d < q * 1.5 ? abstand(x, y) : d;
    };
  }
  function kasten(P) {
    const k = [1e9, -1e9, 1e9, -1e9];
    for (const q of P) {
      k[0] = Math.min(k[0], q[0]);
      k[1] = Math.max(k[1], q[0]);
      k[2] = Math.min(k[2], q[1]);
      k[3] = Math.max(k[3], q[1]);
    }
    return k;
  }
  const mitte = P => {
    const k = kasten(P);
    return [(k[0] + k[1]) / 2, (k[2] + k[3]) / 2];
  };
  function kreuzt(P, zu = true) {
    const n = zu ? P.length : P.length - 1,
      ori = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let i = 0; i < n; i++)
      for (let j = i + 2; j < n; j++) {
        if (zu && i === 0 && j === n - 1) continue;
        const a = P[i],
          b = P[(i + 1) % P.length],
          c = P[j],
          d = P[(j + 1) % P.length];
        if (ori(a, b, c) * ori(a, b, d) < 0 && ori(c, d, a) * ori(c, d, b) < 0) return true;
      }
    return false;
  }

  // ---------------- from the hand to a form ----------------
  function duenn(L, tol) {
    if (L.length < 3) return L.slice();
    let best = 0,
      bi = -1;
    for (let i = 1; i < L.length - 1; i++) {
      const d = fuss(L[i], L[0], L[L.length - 1]).d;
      if (d > best) {
        best = d;
        bi = i;
      }
    }
    if (best <= tol) return [L[0], L[L.length - 1]];
    return duenn(L.slice(0, bi + 1), tol)
      .slice(0, -1)
      .concat(duenn(L.slice(bi), tol));
  }
  function gleichweit(L, q, zu) {
    const Q = zu ? [...L, L[0]] : L,
      G = laenge(Q),
      n = Math.max(2, Math.round(G / q)),
      out = [];
    let i = 0,
      weg = 0;
    for (let j = 0; j <= n - (zu ? 1 : 0); j++) {
      const s = (G * j) / n;
      while (i < Q.length - 2 && weg + abst(Q[i], Q[i + 1]) < s) weg += abst(Q[i], Q[++i]);
      const d = abst(Q[i], Q[i + 1]) || 1,
        t = clamp((s - weg) / d, 0, 1);
      out.push([Q[i][0] + (Q[i + 1][0] - Q[i][0]) * t, Q[i][1] + (Q[i + 1][1] - Q[i][1]) * t]);
    }
    return out;
  }
  function weich(L, zu, mal, darf) {
    let A = L.map(q => [q[0], q[1]]);
    const n = A.length;
    for (let m = 0; m < mal; m++)
      A = A.map((q, i) => {
        if (!zu && (i === 0 || i === n - 1)) return q;
        const a = A[(i + n - 1) % n],
          b = A[(i + 1) % n],
          z = [q[0] * 0.5 + (a[0] + b[0]) * 0.25, q[1] * 0.5 + (a[1] + b[1]) * 0.25];
        return darf && !darf(z[0], z[1]) ? q : z;
      });
    return A;
  }
  function strich(roh, tol = 0.3, zu = false) {
    const L = [];
    for (const q of roh || [])
      if (Array.isArray(q) && zahl(q[0]) && zahl(q[1]) && (!L.length || abst(L[L.length - 1], q) > 0.06))
        L.push([q[0], q[1]]);
    if (zu && L.length > 3 && abst(L[0], L[L.length - 1]) < 0.3) L.pop();
    if (L.length < (zu ? 3 : 2)) return L;
    const G = weich(gleichweit(L, 0.25, zu), zu, 4);
    let p = null;
    for (let t = tol; ; t *= 1.35) {
      if (zu) {
        // cut at the point furthest from the first one
        let w = 0,
          wi = Math.floor(G.length / 2);
        G.forEach((q, i) => {
          if (abst(q, G[0]) > w) {
            w = abst(q, G[0]);
            wi = i;
          }
        });
        p = duenn(G.slice(0, wi + 1), t)
          .slice(0, -1)
          .concat(duenn([...G.slice(wi), G[0]], t).slice(0, -1));
        if (p.length < 4) p = [0, 1, 2, 3].map(i => G[Math.floor((G.length * i) / 4)]);
      } else p = duenn(G, t);
      if (p.length <= 26) break;
    }
    return p.map(q => [r2(q[0]), r2(q[1])]);
  }
  function rund(w, d, k = 0, o = {}) {
    const wel = o.wellig ?? 0.1,
      n = clamp(Math.round((w + d) * 0.9), 7, 16),
      p = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + (rnd(i, k) - 0.5) * 0.35) / n) * 2 * Math.PI,
        c = Math.cos(a),
        s = Math.sin(a),
        // a superellipse fills the rectangle better than an ellipse and has no corner
        r =
          Math.pow(Math.pow(Math.abs(c), 2.7) + Math.pow(Math.abs(s), 2.7), -1 / 2.7) * (1 - wel * 1.6 * rnd(i, k + 5));
      p.push([(c * r * w) / 2, (s * r * d) / 2]);
    }
    // … and then exactly into its place
    const K = kasten(kurve(p, true, 0.2)),
      fx = w / (K[1] - K[0]),
      fy = d / (K[3] - K[2]);
    return p.map(q => [r2((q[0] - (K[0] + K[1]) / 2) * fx), r2((q[1] - (K[2] + K[3]) / 2) * fy)]);
  }
  function schwung(P, o = {}) {
    const frei = o.frei || (() => true),
      k = o.k || 0,
      weit = o.weit ?? 0.7;
    if (P.length < 2) return P.map(q => [q[0], q[1]]);
    let L = gleichweit(P, 0.5, false);
    L = weich(L, false, 26, frei);
    // a long straight stretch swings a little to one side and back
    const G = laenge(L),
      A = Math.min(weit, G * 0.05);
    if (G > 4 && A > 0.12) {
      const wellen = Math.max(1, Math.round(G / 9)),
        vz = rnd(4, k) < 0.5 ? -1 : 1;
      let s = 0;
      L = L.map((q, i) => {
        if (i) s += abst(L[i - 1], q);
        if (i === 0 || i === L.length - 1) return q;
        const a = L[i - 1],
          b = L[i + 1],
          d = abst(a, b) || 1,
          h = vz * A * Math.sin((Math.PI * wellen * s) / G) * Math.min(1, s / 1.5, (G - s) / 1.5);
        for (const f of [1, 0.5, -0.5]) {
          const z = [q[0] - ((b[1] - a[1]) / d) * h * f, q[1] + ((b[0] - a[0]) / d) * h * f];
          if (frei(z[0], z[1])) return z;
        }
        return q;
      });
      L = weich(L, false, 6, frei);
    }
    // few points – as few as keep the smooth line through them clear, too
    let p = L;
    for (const tol of [0.12, 0.06, 0.03, 0.012]) {
      p = duenn(L, tol).map(q => [r2(q[0]), r2(q[1])]);
      if (!o.frei || kurve(p, false, 0.2).every(q => frei(q[0], q[1]) || !P.every(z => frei(z[0], z[1])))) break;
    }
    return p;
  }

  // ---------------- triangles ----------------
  function dreiecke(P) {
    const n = P.length,
      I = P.map((_, i) => i),
      T = [];
    if (n < 3) return T;
    if (richtung(P) < 0) I.reverse();
    const ori = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let wache = n * n + 10;
    while (I.length > 3 && wache-- > 0) {
      let g = -1;
      for (let i = 0; i < I.length; i++) {
        const a = P[I[(i + I.length - 1) % I.length]],
          b = P[I[i]],
          c = P[I[(i + 1) % I.length]];
        if (ori(a, b, c) <= 1e-12) continue;
        let ohr = true;
        for (let j = 0; j < I.length; j++) {
          const q = P[I[j]];
          if (q === a || q === b || q === c) continue;
          if (ori(a, b, q) >= -1e-12 && ori(b, c, q) >= -1e-12 && ori(c, a, q) >= -1e-12) {
            ohr = false;
            break;
          }
        }
        if (ohr) {
          g = i;
          break;
        }
      }
      if (g < 0) g = 0; // (three points in a line, a point twice: it goes)
      const a = I[(g + I.length - 1) % I.length],
        b = I[g],
        c = I[(g + 1) % I.length];
      if (ori(P[a], P[b], P[c]) > 1e-12) T.push(a, b, c);
      I.splice(g, 1);
    }
    if (I.length === 3 && ori(P[I[0]], P[I[1]], P[I[2]]) > 1e-12) T.push(I[0], I[1], I[2]);
    return T;
  }
  // an outline cut to a cell [x0, x1, y0, y1] (Sutherland–Hodgman)
  function zelle(P, x0, x1, y0, y1) {
    let Q = P;
    for (const [c, g, sg] of [
      [0, x0, 1],
      [0, x1, -1],
      [1, y0, 1],
      [1, y1, -1],
    ]) {
      const Z = [];
      for (let i = 0; i < Q.length; i++) {
        const a = Q[i],
          b = Q[(i + 1) % Q.length],
          da = (a[c] - g) * sg,
          db = (b[c] - g) * sg;
        if (da >= 0) Z.push(a);
        if (da >= 0 !== db >= 0) {
          const t = da / (da - db);
          Z.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      Q = Z;
      if (Q.length < 3) return [];
    }
    return Q;
  }
  function netz(P0, q = 0.5, saum = 0.2) {
    const P = richtung(P0) < 0 ? P0.slice().reverse() : P0,
      n = P.length,
      pos = [],
      s = [],
      tri = [],
      idx = new Map();
    const punkt = (x, y, d) => {
      const key = Math.round(x * 2000) + ',' + Math.round(y * 2000);
      let i = idx.get(key);
      if (i == null) {
        i = s.length;
        idx.set(key, i);
        pos.push(x, y);
        s.push(d);
      }
      return i;
    };
    let I = P;
    if (saum > 0) {
      // the ring at the edge: each point a step inwards, less where the outline is narrow
      I = P.map((a, i) => {
        const v = P[(i + n - 1) % n],
          w = P[(i + 1) % n],
          d = abst(v, w) || 1,
          nx = -(w[1] - v[1]) / d,
          ny = (w[0] - v[0]) / d;
        for (let f = 1; f > 0.05; f *= 0.6) {
          const z = [a[0] + nx * saum * f, a[1] + ny * saum * f];
          if (abstand(P, z[0], z[1]) > saum * f * 0.7) return z;
        }
        return [a[0] + nx * saum * 0.05, a[1] + ny * saum * 0.05];
      });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          a = punkt(P[i][0], P[i][1], 0),
          b = punkt(P[j][0], P[j][1], 0),
          c = punkt(I[j][0], I[j][1], Math.max(0, abstand(P, I[j][0], I[j][1]))),
          d = punkt(I[i][0], I[i][1], Math.max(0, abstand(P, I[i][0], I[i][1])));
        if (a !== b && b !== c && a !== c) tri.push(a, b, c);
        if (a !== c && c !== d && a !== d) tri.push(a, c, d);
      }
    }
    const K = kasten(I);
    for (let x = Math.floor(K[0] / q) * q; x < K[1]; x += q)
      for (let y = Math.floor(K[2] / q) * q; y < K[3]; y += q) {
        const Z = zelle(I, x, x + q, y, y + q);
        if (Z.length < 3) continue;
        const T = dreiecke(Z);
        for (let i = 0; i < T.length; i += 3) {
          const D = [0, 1, 2].map(j => {
            const z = Z[T[i + j]];
            return punkt(z[0], z[1], Math.max(0, abstand(P, z[0], z[1])));
          });
          if (D[0] !== D[1] && D[1] !== D[2] && D[0] !== D[2]) tri.push(...D);
        }
      }
    return { pos, tri, s };
  }

  // ---------------- planting ----------------
  function streu(P, ab, k = 0, rand = 0) {
    const K = kasten(P),
      R = randVon(P),
      out = [];
    let j = 0;
    for (let y = K[2]; y <= K[3]; y += ab * 0.866, j++)
      for (let i = 0, x = K[0] + (j % 2 ? ab / 2 : 0); x <= K[1]; x += ab, i++) {
        const m = i * 7.13 + j * 191.7,
          a = x + (rnd(m, k) - 0.5) * ab * 0.4,
          b = y + (rnd(m, k + 3) - 0.5) * ab * 0.4;
        if (R.drin(a, b) && (rand <= 0 || R.nah(a, b, rand) >= rand)) out.push([a, b, rnd(m, k + 9)]);
      }
    return out;
  }
  function gruppen(P, g, k = 0) {
    const n = g.length,
      summe = g.reduce((a, b) => a + b, 0) || 1,
      A = inhalt(P),
      // many small drifts, each kind several of them, spread as far from one another as they can
      zahlG = clamp(Math.round(A / 1.6), n, 60),
      S = streu(P, Math.max(0.35, Math.sqrt(A / zahlG) * 0.55), k + 21),
      Z = [];
    if (!S.length) return () => 0;
    const nimm = q => Z.push({ x: q[0], y: q[1], a: rnd(Z.length, k) * Math.PI, i: 0 });
    nimm(S[Math.floor(rnd(1, k) * S.length)]);
    while (Z.length < Math.min(zahlG, S.length)) {
      let best = null,
        bd = -1;
      for (const q of S) {
        let d = 1e9;
        for (const z of Z) d = Math.min(d, Math.hypot(q[0] - z.x, q[1] - z.y));
        if (d > bd) {
          bd = d;
          best = q;
        }
      }
      if (bd < 1e-6) break;
      nimm(best);
    }
    // the kinds by their weight, neighbours different where that is possible
    const soll = g.map(v => (v / summe) * Z.length),
      hat = g.map(() => 0);
    Z.forEach((z, q) => {
      let bi = 0,
        bw = -1e9;
      for (let i = 0; i < n; i++) {
        const nachbar = Z.slice(0, q).some(y => y.i === i && Math.hypot(y.x - z.x, y.y - z.y) < 1.1),
          w = soll[i] - hat[i] - (nachbar ? 0.8 : 0) + rnd(q * 13 + i, k) * 0.5;
        if (w > bw) {
          bw = w;
          bi = i;
        }
      }
      z.i = bi;
      hat[bi]++;
    });
    return (x, y) => {
      let b = 0,
        bd = 1e9;
      for (const z of Z) {
        // a drift is longer than wide, its edge frays
        const dx = x - z.x,
          dy = y - z.y,
          u = dx * Math.cos(z.a) + dy * Math.sin(z.a),
          v = -dx * Math.sin(z.a) + dy * Math.cos(z.a),
          d = Math.hypot(u * 0.75, v * 1.25) + 0.12 * Math.sin(x * 5.1 + y * 3.7 + z.a * 9);
        if (d < bd) {
          bd = d;
          b = z.i;
        }
      }
      return b;
    };
  }

  // ---------------- a thing's own frame and the site ----------------
  const welt = (it, L) => {
    const a = (it.az * Math.PI) / 180,
      c = Math.sin(a),
      s = Math.cos(a);
    return L.map(q => [it.x + q[0] * c - q[1] * s, it.y + q[0] * s + q[1] * c, ...q.slice(2)]);
  };
  const eigen = (it, L) => {
    const a = (it.az * Math.PI) / 180,
      c = Math.sin(a),
      s = Math.cos(a);
    return L.map(q => {
      const dx = q[0] - it.x,
        dy = q[1] - it.y;
      return [dx * c + dy * s, -dx * s + dy * c, ...q.slice(2)];
    });
  };
  function legen(L, o = {}) {
    const az = o.az ?? 90,
      an = { x: 0, y: 0, az };
    let roh = eigen(an, L);
    if (roh.some(q => Math.abs(q[0]) > 80 || Math.abs(q[1]) > 80)) {
      const K = kasten(L);
      Object.assign(an, { x: (K[0] + K[1]) / 2, y: (K[2] + K[3]) / 2 });
      roh = eigen(an, L);
    }
    const f0 = ok({ p: roh, b: o.b, zu: o.zu }, o.zu ? 'flaeche' : 'linie');
    if (!f0) return null;
    const K0 = kasten(umriss(f0)),
      m = welt(an, [[(K0[0] + K0[1]) / 2, (K0[2] + K0[3]) / 2]])[0],
      x = Math.round(m[0] * 10) / 10,
      y = Math.round(m[1] * 10) / 10,
      f = ok({ ...f0, p: eigen({ x, y, az }, L) }, o.zu ? 'flaeche' : 'linie');
    return { x, y, az, o: { ...mass(f), f } };
  }
  // the size of the box a form needs round its thing's middle
  function mass(f) {
    const K = kasten(umriss(f)),
      auf = v => Math.round(Math.ceil(v * 10 - 1e-6)) / 10;
    return { w: auf(2 * Math.max(-K[0], K[1])), d: auf(2 * Math.max(-K[2], K[3])) };
  }
  // (planer) heights H along a way, at its metres S, laid calm as a mason does it, with a string: over a dip it runs straight from one shoulder to the other, as far as
  // lang metres and hoch metres above the ground. A slope stays a slope up to its ends, a rise stays a rise; the bends where the string begins are rounded
  function ruhig(S, H, lang = 6.5, hoch = 0.5) {
    const n = S.length,
      R = H.slice();
    for (let a = 0; a < n; a++)
      for (let b = a + 2; b < n && S[b] - S[a] <= lang; b++)
        for (let j = a + 1; j < b; j++) R[j] = Math.max(R[j], H[a] + ((H[b] - H[a]) * (S[j] - S[a])) / (S[b] - S[a]));
    for (let j = 0; j < n; j++) R[j] = Math.min(R[j], H[j] + hoch);
    // the straight line that fits best what lies within half a metre or so of a place
    return S.map(s => {
      let w = 0,
        a = 0,
        b = 0,
        aa = 0,
        ab = 0;
      S.forEach((t, i) => {
        const d = t - s,
          g = Math.exp(-d * d);
        w += g;
        a += g * d;
        b += g * R[i];
        aa += g * d * d;
        ab += g * d * R[i];
      });
      const D = w * aa - a * a;
      return D > 1e-9 ? (b * aa - a * ab) / D : b / w;
    });
  }
  return {
    ok,
    kurve,
    band,
    umriss,
    strich,
    rund,
    schwung,
    laenge,
    inhalt,
    drin,
    abstand,
    randVon,
    feld,
    kasten,
    mitte,
    kreuzt,
    fuss,
    dreiecke,
    netz,
    streu,
    gruppen,
    welt,
    eigen,
    legen,
    mass,
    duenn,
    rnd,
    welle,
    ruhig,
  };
})();
if (typeof window !== 'undefined') window.GBFORM = GBFORM;
