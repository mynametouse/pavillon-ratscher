// ===================== planer: posts, legs and beams are straight (RAUMSTANGE, pure) =====================
// The depth network knows a post by a few points across and lets it wave: at its foot it takes on the depth of the ground, at its head that of the beam, between them a little of the garden behind it.
// Here the narrow strips of the picture are found, row by row and column by column. One that goes up is set upright, as what people build does; one that runs along is made straight: a straight bar
// is a straight line in 1 / distance, too. Everything moves along its line of sight, so that from where the photograph was taken nothing changes, and what hangs on a post goes with it.
//   RAUMSTANGE.richte({ W, H }, raum, da, lz, { liegend }) → rho: Float32Array, how much further away each point really is; or null: no bars
//     raum: x, y (up), z (away) of every point, the eye at 0      da: the points that are used      lz: log of the nearness      liegend: bars that run along, too (not for round things)
export const RAUMSTANGE = (() => {
  const { abs, max, min, round, hypot } = Math,
    SPRUNG = 0.035;
  const mitte = (L, t = 0.5) => (L.length ? L.sort((a, b) => a - b)[min(L.length - 1, (L.length * t) | 0)] : 0);
  // the strips: chains of short runs, one per row (quer: one per column), each lying on the one before
  function streifen({ W, H }, da, lz, quer, breit, lang) {
    const [N, M] = quer ? [W, H] : [H, W], // along it, across it
      p = (t, s) => (quer ? s * W + t : t * W + s),
      offen = [],
      fertig = [];
    for (let t = 0; t < N; t++) {
      const L = [];
      for (let s = 0, a = -1; s <= M; s++) {
        const da1 = s < M && da[p(t, s)],
          weiter = da1 && a >= 0 && abs(lz[p(t, s)] - lz[p(t, s - 1)]) < SPRUNG;
        if (a >= 0 && !weiter) {
          if (s - a <= breit) L.push({ t, a, b: s - 1, frei: true });
          a = -1;
        }
        if (da1 && a < 0) a = s;
      }
      for (let k = offen.length - 1; k >= 0; k--) {
        const q = offen[k],
          z = q[q.length - 1];
        let bestes = null,
          top = 0;
        for (const r of L) {
          if (!r.frei) continue;
          const o = min(r.b, z.b) - max(r.a, z.a) + 1,
            w = [r.b - r.a + 1, z.b - z.a + 1];
          if (o < 0.5 * min(...w) || max(...w) > 1.8 * min(...w) + 1) continue;
          if (abs(lz[p(t, (r.a + r.b) >> 1)] - lz[p(z.t, (z.a + z.b) >> 1)]) > SPRUNG * (t - z.t)) continue;
          if (o > top) [top, bestes] = [o, r];
        }
        if (bestes) {
          bestes.frei = false;
          q.push(bestes);
        } else if (t - z.t > 2) {
          fertig.push(q);
          offen.splice(k, 1);
        }
      }
      for (const r of L) if (r.frei) offen.push([r]);
    }
    return [...fertig, ...offen]
      .filter(q => {
        const w = mitte(q.map(r => r.b - r.a + 1));
        return q.length >= lang && q.length >= 3 * w;
      })
      .map(q =>
        q.map(r => ({
          i: p(r.t, (r.a + r.b) >> 1),
          P: Array.from({ length: r.b - r.a + 1 }, (_, k) => p(r.t, r.a + k)),
        }))
      );
  }
  // the straight line most of them lie near: y = m + k · x
  function gerade(X, Y) {
    const n = X.length;
    let g = X.map(() => 1),
      m = 0,
      k = 0,
      s = 0;
    for (let r = 0; r < 12; r++) {
      let w = 0,
        x = 0,
        y = 0,
        xx = 0,
        xy = 0;
      for (let i = 0; i < n; i++) {
        w += g[i];
        x += g[i] * X[i];
        y += g[i] * Y[i];
        xx += g[i] * X[i] * X[i];
        xy += g[i] * X[i] * Y[i];
      }
      const D = w * xx - x * x;
      if (!(abs(D) > 1e-12)) return null;
      k = (w * xy - x * y) / D;
      m = (y - k * x) / w;
      const e = X.map((v, i) => abs(Y[i] - m - k * v));
      s = max(1e-9, 1.5 * mitte([...e]));
      g = e.map(v => 1 / (1 + (v / s) ** 2));
    }
    return { m, k, s };
  }
  function richte({ W, H }, raum, da, lz, { liegend = true } = {}) {
    const n = W * H,
      rho = new Float32Array(n).fill(1),
      fest = new Float32Array(n);
    let x0 = W,
      x1 = 0,
      y0 = H,
      y1 = 0;
    for (let i = 0; i < n; i++)
      if (da[i]) {
        x0 = min(x0, i % W);
        x1 = max(x1, i % W);
        y0 = min(y0, (i / W) | 0);
        y1 = max(y1, (i / W) | 0);
      }
    const gross = max(x1 - x0, y1 - y0),
      breit = max(5, 0.085 * gross);
    if (gross < 40) return null;
    let k = 0;
    const setze = (S, ziel) => {
      k++;
      S.forEach((r, j) => {
        const q = ziel(j);
        if (!(q > 0.6 && q < 1.6)) return;
        for (const i of r.P) {
          rho[i] = fest[i] ? (rho[i] * fest[i] + q) / (fest[i] + 1) : q;
          fest[i]++;
        }
      });
    };
    const hoehe = [0, 1].map(t => {
        const L = [];
        for (let i = 0; i < n; i += 3) if (da[i]) L.push(raum[i * 3 + 1]);
        return mitte(L, t ? 0.99 : 0.01);
      }),
      ganz = hoehe[1] - hoehe[0];
    for (const S of streifen({ W, H }, da, lz, false, breit, max(9, 0.09 * gross))) {
      const Y = S.map(r => raum[r.i * 3 + 1]),
        Z = S.map(r => raum[r.i * 3 + 2]),
        g = gerade(Y, Z),
        l = abs(Y[0] - Y[Y.length - 1]);
      if (!g || l < 0.08 * ganz) continue;
      // (a beam that runs towards us goes up in the picture, too)
      if (abs(g.k) > 0.6) {
        if (liegend) laengs(S);
        continue;
      }
      const steht = abs(g.k) < 0.36 ? 0 : g.k,
        ym = mitte([...Y]),
        z0 = mitte(Z.map((z, i) => z - steht * (Y[i] - ym)));
      setze(S, j => (z0 + steht * (Y[j] - ym)) / Z[j]);
    }
    function laengs(S) {
      const T = S.map((_, i) => i),
        D = S.map(r => 1 / hypot(raum[r.i * 3], raum[r.i * 3 + 1], raum[r.i * 3 + 2])),
        // (1 / distance from the plane of the picture is what is straight; the strip's own line of sight hardly turns against it)
        g = gerade(T, D);
      if (!g) return;
      const e = D.map((d, i) => d / (g.m + g.k * i) - 1);
      // (what is bent from end to end is meant to be: a rim, an arch)
      const drittel = (a, b) => mitte(e.slice((a * e.length) | 0, (b * e.length) | 0));
      if (abs(drittel(0.35, 0.65) - (drittel(0.05, 0.25) + drittel(0.75, 0.95)) / 2) > 0.05) return;
      setze(S, j => 1 + e[j]);
    }
    if (liegend) for (const S of streifen({ W, H }, da, lz, true, breit, max(12, 0.12 * gross))) laengs(S);
    if (!k) return null;
    // what hangs on them goes with them, less and less
    for (let t = 0; t < 70; t++)
      for (let u = 0; u < n; u++) {
        const i = t & 1 ? n - 1 - u : u;
        if (!da[i] || fest[i]) continue;
        let s = 0.012,
          g = 0.012;
        for (const d of [1, -1, W, -W]) {
          const j = i + d;
          if (j < 0 || j >= n || !da[j] || abs((j % W) - (i % W)) > 1 || abs(lz[i] - lz[j]) > SPRUNG) continue;
          s += rho[j];
          g++;
        }
        rho[i] = s / g;
      }
    return rho;
  }
  return { richte, streifen };
})();
