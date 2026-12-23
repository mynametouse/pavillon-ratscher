// ===================== natur-aussen: the lamps of the evening, reckoned (GGLICHTREIN, pure) =====================
// Which lamps get one of the few places in the array of small lights (core/assets.js NAHLICHT), how a flame flickers. No three.js, no page: tested in
// viz3/test/unit/natur_aussen_licht.test.mjs. Points as [x, y, z] of three's world, y up.
export const GGLICHTREIN = (() => {
  // lamps { p, c: [r, g, b], cd, w, gr, fl, s } → at most n groups { p, c: colour × candela, w, gr, fl, s, m: how many lamps }: what lies close together
  // as seen from the eye (its distance over its distance from there) is taken together, wider and wider until there is room – near lamps stay last
  function gruppen(L, auge, n) {
    const weit = p => Math.hypot(p[0] - auge[0], p[1] - auge[1], p[2] - auge[2]);
    let G = L.map(l => ({
      p: l.p.slice(),
      c: l.c.map(v => v * l.cd),
      cd: l.cd,
      w: l.w,
      gr: l.gr,
      fl: l.fl,
      s: l.s,
      m: 1,
      st: l.cd,
      d: weit(l.p),
    }));
    for (let eng = 0.05 + L.length * 0.0006; G.length > n; eng *= 1.22) {
      const Z = [];
      G.sort((a, b) => b.cd / (b.d + 3) - a.cd / (a.d + 3));
      for (const g of G) {
        let best = null,
          bk = eng * eng;
        for (const z of Z) {
          // (squares: this runs while the camera moves)
          const x = z.p[0] - g.p[0],
            y = z.p[1] - g.p[1],
            w = z.p[2] - g.p[2],
            e = (z.d < g.d ? z.d : g.d) + 1.5,
            k = (x * x + y * y + w * w) / (e * e);
          if (k < bk) {
            bk = k;
            best = z;
          }
        }
        if (best) {
          dazu(best, g);
          best.d = weit(best.p);
        } else Z.push(g);
      }
      G = Z;
    }
    return G;
  }
  // b's light into a: at the middle of their strengths, reaching as far as both did, softer because it is spread
  function dazu(a, b) {
    const s = a.cd + b.cd || 1,
      d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]),
      ra = (d * b.cd) / s,
      rb = d - ra;
    a.p = a.p.map((v, i) => (v * a.cd + b.p[i] * b.cd) / s);
    a.c = a.c.map((v, i) => v + b.c[i]);
    a.w = Math.max(a.w + ra, b.w + rb);
    a.gr = Math.min(2.5, Math.sqrt((a.cd * (a.gr * a.gr + ra * ra) + b.cd * (b.gr * b.gr + rb * rb)) / s));
    // two flames beside each other flicker against each other: together a little calmer
    a.fl = ((a.fl * a.cd + b.fl * b.cd) / s) * 0.85;
    if (b.st > a.st) {
      a.s = b.s;
      a.st = b.st;
    }
    a.cd = s;
    a.m += b.m;
  }
  const h = n => {
      const v = Math.sin(n * 127.1 + 0.37) * 43758.5453;
      return v - Math.floor(v);
    },
    rausch = x => {
      const i = Math.floor(x),
        f = x - i,
        u = f * f * (3 - 2 * f);
      return h(i) + (h(i + 1) - h(i)) * u;
    };
  // the flicker of the flame s at the time t: k its strength (about 1 on average), x, y, z how far its light has moved (m)
  function flacker(s, t, fl) {
    if (!(fl > 0.01)) return { k: 1, x: 0, y: 0, z: 0 };
    const o = s * 57.31,
      // slow breathing, quick trembling, now and then a gust that ducks the flame
      a = rausch(t * 1.7 + o),
      b = rausch(t * 6.3 + o * 1.7),
      c = rausch(t * 13.1 + o * 2.3),
      boe = Math.max(0, rausch(t * 0.45 + o * 0.7) - 0.72) / 0.28,
      k = 1 + fl * ((a - 0.5) * 0.7 + (b - 0.5) * 0.6 + (c - 0.5) * 0.35 - boe * 0.55 * rausch(t * 4.1 + o)),
      r = fl * 0.22;
    return {
      k: Math.max(0.15, k),
      x: (rausch(t * 2.9 + o + 11) - 0.5) * r,
      y: (rausch(t * 3.7 + o + 23) - 0.35) * r * 0.8,
      z: (rausch(t * 3.1 + o + 37) - 0.5) * r,
    };
  }
  return { gruppen, flacker, rausch };
})();
