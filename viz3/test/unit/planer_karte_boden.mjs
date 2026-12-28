// planer: a made-up piece of ground as the laser from the air sees it, for the tests of wipfel.js, streifen.js and hochfund.js: bare crowns full of holes, conifers close, roofs and hedges
// smooth. boden(width, depth, cell, ceiling).laub(x, y, r, h).nadel(…).dach(…).hecke(…).schatten().R is what OBERFLAECHE.hole() gives
const zufall = i => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};
// a piece of ground around (0, 0), bx × hy metres, on which things are put; the higher one wins
export function boden(bx = 40, hy = 40, m = 0.25, decke = Infinity) {
  const b = Math.round(bx / m),
    h = Math.round(hy / m),
    x0 = -bx / 2,
    y1 = hy / 2,
    H = new Float32Array(b * h),
    W = new Float32Array(b * h); // (the true heights, above the ceiling, too)
  for (let i = 0; i < H.length; i++) H[i] = W[i] = (zufall(i) - 0.5) * 0.06;
  const R = { b, h, m, x0, y1, H, decke, art: 'laser' };
  const setz = (von, z) => {
    for (let i = 0; i < H.length; i++) {
      const x = x0 + ((i % b) + 0.5) * m,
        y = y1 - (((i / b) | 0) + 0.5) * m;
      const v = z(x, y, i + von * 7919);
      if (v !== null && v > W[i]) H[i] = Math.min((W[i] = v), decke + 0.04);
    }
    return A;
  };
  let n = 0;
  const gedreht = (x, y, w, d, grad) => {
    const c = Math.cos((grad * Math.PI) / 180),
      s = Math.sin((grad * Math.PI) / 180);
    return (px, py) => {
      const u = (px - x) * c + (py - y) * s,
        v = -(px - x) * s + (py - y) * c;
      return Math.abs(u) <= w / 2 && Math.abs(v) <= d / 2 ? [u, v] : null;
    };
  };
  const A = {
    R,
    // how high it truly is at a place, above the ceiling, too
    wahr: (x, y) => W[Math.floor((y1 - y) / m) * b + Math.floor((x - x0) / m)],
    // anything: z(x, y, random 0 … 1) → its height there | null
    etwas: z => setz(++n, (px, py, i) => z(px, py, zufall(i))),
    // the shaded relief of all that: metre cells, light from the north west, drawn in cells of half a metre
    schatten() {
      const g = Math.round(1 / m),
        B = Math.floor(b / g),
        HH = Math.floor(h / g),
        Z = (x, y) => {
          let v = 0;
          for (let q = 0; q < g; q++) for (let p = 0; p < g; p++) v = Math.max(v, W[(max0(y, HH) * g + q) * b + max0(x, B) * g + p]); // prettier-ignore
          return v;
        },
        max0 = (v, n) => Math.max(0, Math.min(n - 1, v));
      R.relief = { g: new Float32Array(4 * B * HH), b: 2 * B, h: 2 * HH, m: 0.5 };
      R.relief.g.forEach((_, i) => {
        const x = (i % (2 * B)) >> 1,
          y = Math.floor(i / (2 * B)) >> 1,
          steigt = (Z(x + 1, y + 1) - Z(x - 1, y - 1)) / 2.83;
        R.relief.g[i] = Math.max(0, Math.min(255, Math.round(143 + steigt * (steigt > 0 ? 75 : 95))));
      });
      return A;
    },
    // a bare crown: a third of the laser's hits falls through to a lower branch
    laub: (x, y, r, hoch, loch = 0.35) =>
      setz(++n, (px, py, i) => {
        const d = Math.hypot(px - x, py - y) / r;
        if (d > 1) return null;
        const z = hoch * (0.5 + 0.5 * Math.sqrt(1 - d * d));
        return zufall(i) < loch ? z * zufall(i + 5) * 0.7 : z - zufall(i + 9) * 0.08 * hoch;
      }),
    nadel: (x, y, r, hoch) =>
      setz(++n, (px, py, i) => {
        const d = Math.hypot(px - x, py - y) / r;
        return d > 1 ? null : hoch * (1 - 0.85 * d) - zufall(i) * 0.5;
      }),
    dach(x, y, w, d, traufe, first, grad = 0) {
      const in_ = gedreht(x, y, w, d, grad);
      return setz(++n, (px, py, i) => {
        const q = in_(px, py);
        return q && first - (first - traufe) * Math.abs((2 * q[1]) / d) + (zufall(i) - 0.5) * 0.04;
      });
    },
    hecke(a, b_, breite, hoch) {
      const l = Math.hypot(b_[0] - a[0], b_[1] - a[1]),
        in_ = gedreht((a[0] + b_[0]) / 2, (a[1] + b_[1]) / 2, l, breite, (Math.atan2(b_[1] - a[1], b_[0] - a[0]) * 180) / Math.PI); // prettier-ignore
      return setz(++n, (px, py, i) => (in_(px, py) ? hoch - zufall(i) * 0.2 : null));
    },
  };
  return A;
}
