// ===================== planer: one screenshot of many pictures, cut into its pictures (IDSCHNITT, pure) =====================
// Neither Pinterest nor Instagram lets another page read their pictures. What stands on somebody's own screen they can frame themselves (Windows + Shift + S): a whole board, or all they
// have saved. Such a screenshot is a grid – pictures with gaps of one colour between them, lines of text below them – and this finds the pictures in it again.
//   IDSCHNITT.teile(px, b, h)   px: RGBA of b × h points → [{ x, y, b, h }] from top to bottom, or [] when it is no grid of at least three pictures
// How: rows and columns of one colour from edge to edge say which colour the gaps have; then a cut along every such gap, again and again, until there is none left (an XY cut).
// What is too small, too empty (text) or too plain (a button) to be a picture is left out.
export const IDSCHNITT = (() => {
  const NAH = 12, // so far may a gap be from its colour (a screenshot that was sent on as a JPEG)
    FEHL = 0.02, // so much of a gap may be something else (a scroll bar, the pointer)
    LUECKE = 2, // the narrowest gap, in points
    BREIT = 80, // the smallest picture that says something
    HOCH = 64;
  function grund(px, b, h) {
    const N = new Map();
    const zaehl = (von, schritt, n) => {
      const m = von + (n >> 1) * schritt,
        [r, g, d] = [px[m], px[m + 1], px[m + 2]],
        darf = n * FEHL;
      let aus = 0;
      for (let i = 0, p = von; i < n; i++, p += schritt)
        if (Math.abs(px[p] - r) > NAH || Math.abs(px[p + 1] - g) > NAH || Math.abs(px[p + 2] - d) > NAH)
          if (++aus > darf) return;
      const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (d >> 4),
        e = N.get(k);
      if (e) e.n++;
      else N.set(k, { n: 1, f: [r, g, d] });
    };
    for (let y = 0; y < h; y++) zaehl(y * b * 4, 4, b);
    for (let x = 0; x < b; x++) zaehl(x * 4, b * 4, h);
    const beste = [...N.values()].sort((p, q) => q.n - p.n)[0];
    return beste ? beste.f : null;
  }
  // what lies between the gaps: [[from, to], …]      S: how many points of each row (column) have the colour of the gaps, voll: so many make it a gap
  function laeufe(S, voll) {
    const R = [];
    let a = -1,
      letzte = -1;
    for (let i = 0; i <= S.length; i++) {
      if (i < S.length && S[i] < voll) {
        if (a < 0) a = i;
        letzte = i;
      } else if (a >= 0 && (i === S.length || i - letzte >= LUECKE)) {
        R.push([a, letzte + 1]);
        a = -1;
      }
    }
    return R;
  }
  function teile(px, b, h) {
    if (b < 3 * BREIT || h < HOCH) return [];
    const F = grund(px, b, h);
    if (!F) return [];
    const G = new Uint8Array(b * h),
      L = [];
    for (let i = 0, p = 0; i < G.length; i++, p += 4)
      G[i] = Math.abs(px[p] - F[0]) <= NAH && Math.abs(px[p + 1] - F[1]) <= NAH && Math.abs(px[p + 2] - F[2]) <= NAH ? 1 : 0; // prettier-ignore
    (function schneide(x0, y0, x1, y1) {
      const B = x1 - x0,
        H = y1 - y0;
      if (B < BREIT || H < HOCH) return;
      const sp = new Uint32Array(B),
        ze = new Uint32Array(H);
      let leer = 0;
      for (let y = 0; y < H; y++)
        for (let x = 0, i = (y0 + y) * b + x0; x < B; x++, i++)
          if (G[i]) {
            sp[x]++;
            ze[y]++;
            leer++;
          }
      const X = laeufe(sp, H * (1 - FEHL)),
        Y = laeufe(ze, B * (1 - FEHL));
      if (!X.length || !Y.length) return;
      if (X.length > 1) return X.forEach(([a, e]) => schneide(x0 + a, y0, x0 + e, y1));
      if (Y.length > 1) return Y.forEach(([a, e]) => schneide(x0, y0 + a, x1, y0 + e));
      const [[xa, xe]] = X,
        [[ya, ye]] = Y;
      // (its margin came off: what was no gap before may be one now)
      if (xe - xa < B || ye - ya < H) return schneide(x0 + xa, y0 + ya, x0 + xe, y0 + ye);
      L.push({ x: x0, y: y0, b: B, h: H, voll: 1 - leer / (B * H) });
    })(0, 0, b, h);
    // so many different colours has it in 24 × 24 of its points: a photo has them by the dozen, a button two
    const bunt = q => {
      const S = new Set();
      for (let j = 0; j < 24; j++)
        for (let i = 0; i < 24; i++) {
          const p = (((q.y + ((j + 0.5) * q.h) / 24) | 0) * b + ((q.x + ((i + 0.5) * q.b) / 24) | 0)) * 4;
          S.add(((px[p] >> 4) << 8) | ((px[p + 1] >> 4) << 4) | (px[p + 2] >> 4));
        }
      return S.size;
    };
    let P = L.filter(q => q.voll > 0.55 && q.b < 4 * q.h && q.h < 4 * q.b && bunt(q) >= 16);
    // (the round picture of whoever collected them, a row cut off at the edge)
    const mitte = P.map(q => q.b * q.h).sort((p, q) => p - q)[P.length >> 1];
    P = P.filter(q => q.b * q.h >= mitte * 0.2);
    // (rounded corners: a little less all around, and nothing of the page shows)
    const rund = q => {
      const ecken = [[0, 0], [q.b - 1, 0], [0, q.h - 1], [q.b - 1, q.h - 1]]; // prettier-ignore
      const r =
        ecken.filter(([i, j]) => G[(q.y + j) * b + q.x + i]).length > 1
          ? Math.max(2, Math.round(Math.min(q.b, q.h) * 0.024))
          : 0;
      return { x: q.x + r, y: q.y + r, b: q.b - 2 * r, h: q.h - 2 * r };
    };
    return P.length < 3 ? [] : P.sort((p, q) => p.y - q.y || p.x - q.x).map(rund);
  }
  return { teile };
})();
