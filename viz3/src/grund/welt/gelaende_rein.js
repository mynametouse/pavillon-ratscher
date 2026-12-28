// ===================== planer: the ground of a property as nets of triangles (GELAENDEREIN, pure) =====================
// Site metres (x east, y north), z up. What is drawn and what one stands on is the same net: hoehe() reads the triangle, not the data behind it, so no foot, bench or wall
// hovers or sinks in, however rough the data is.
//   GELAENDEREIN.netz(h, weite, schritt) → { weite, schritt, n, pos, uv, ix, hoehe(x, y) }   a square round the origin over the heights h(x, y); uv: the picture of the ground (0 … 1, v north)
//   GELAENDEREIN.ring(netz, weit) → { pos, uv, ix }   from the square's own edge out to `weit` metres, coarser and coarser; far out the land runs level
export const GELAENDEREIN = (() => {
  function netz(h, weite, schritt) {
    const n = Math.round(weite / schritt),
      s = weite / n,
      m = n + 1,
      H = new Float32Array(m * m),
      pos = new Float32Array(m * m * 3),
      uv = new Float32Array(m * m * 2),
      ix = new Uint32Array(n * n * 6);
    for (let j = 0, i = 0; j < m; j++)
      for (let k = 0; k < m; k++, i++) {
        const x = -weite / 2 + k * s,
          y = -weite / 2 + j * s;
        H[i] = h(x, y);
        pos.set([x, y, H[i]], i * 3);
        uv.set([k / n, j / n], i * 2);
      }
    // a b
    // c d   (north up): the diagonal runs from c to b
    for (let j = 0, i = 0; j < n; j++)
      for (let k = 0; k < n; k++, i += 6) {
        const c = j * m + k,
          d = c + 1,
          a = c + m,
          b = a + 1;
        ix.set([c, d, b, c, b, a], i);
      }
    const halb = weite / 2,
      hoehe = (x, y) => {
        if (!(x >= -halb && x <= halb && y >= -halb && y <= halb)) return h(x, y);
        const u = (x + halb) / s,
          v = (y + halb) / s,
          k = Math.min(n - 1, Math.floor(u)),
          j = Math.min(n - 1, Math.floor(v)),
          fu = u - k,
          fv = v - j,
          i = j * m + k,
          c = H[i],
          b = H[i + m + 1];
        return fu >= fv ? c + (H[i + 1] - c) * (fu - fv) + (b - c) * fv : c + (H[i + m] - c) * (fv - fu) + (b - c) * fu;
      };
    return { weite, schritt: s, n, pos, uv, ix, hoehe, h };
  }
  function ring(G, weit) {
    const { n, schritt: s, weite, h } = G,
      halb = weite / 2,
      kante = [];
    // once round the edge, counter-clockwise from the south-west corner
    for (let k = 0; k < n; k++) kante.push([-halb + k * s, -halb]);
    for (let k = 0; k < n; k++) kante.push([halb, -halb + k * s]);
    for (let k = 0; k < n; k++) kante.push([halb - k * s, halb]);
    for (let k = 0; k < n; k++) kante.push([-halb, halb - k * s]);
    const f = [1];
    while (f[f.length - 1] * halb < weit) f.push(Math.min(weit / halb, f[f.length - 1] * (f.length < 4 ? 1.12 : 1.4)));
    const m = kante.length,
      mitte = kante.reduce((a, [x, y]) => a + G.hoehe(x, y), 0) / m,
      pos = new Float32Array(f.length * m * 3),
      uv = new Float32Array(f.length * m * 2),
      ix = new Uint32Array((f.length - 1) * m * 6);
    f.forEach((q, r) => {
      // beyond the data nothing is known: from half a kilometre on the land runs level, at the height of the surroundings
      const eben = Math.min(1, Math.max(0, (q * halb - 400) / 1200));
      kante.forEach(([x, y], k) => {
        const i = r * m + k,
          z = r ? h(x * q, y * q) * (1 - eben) + mitte * eben : G.hoehe(x, y);
        pos.set([x * q, y * q, z], i * 3);
        uv.set([0.5 + (x * q) / weite, 0.5 + (y * q) / weite], i * 2);
      });
    });
    for (let r = 0, i = 0; r < f.length - 1; r++)
      for (let k = 0; k < m; k++, i += 6) {
        const a = r * m + k,
          b = r * m + ((k + 1) % m),
          c = a + m,
          d = b + m;
        ix.set([a, c, d, a, d, b], i);
      }
    return { pos, uv, ix };
  }
  return { netz, ring };
})();
