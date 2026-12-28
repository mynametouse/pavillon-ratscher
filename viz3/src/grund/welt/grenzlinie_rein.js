// ===================== planer: the triangles of the border's line, and how long its dashes are (GRENZREIN, pure) =====================
//   GRENZREIN.netz([[x, y] …], height(x, y)) → { position, aHin, aLage, index, mitte, lang } in three's axes (x east, y up, z south) | null
//     each point twice: aHin the way on (metres), aLage [side −1 | 1, metres along the border]; the width is given where it is drawn (grenzlinie.js)
//   GRENZREIN.takt(metres a pixel) → metres from dash to dash: 0.25 · 2ⁿ, seven to fourteen pixels
export const GRENZREIN = (() => {
  const SCHRITT = 0.5, // metres: a point at least so often, so that the line follows the land
    HOCH = 0.06;
  function netz(P, hoehe) {
    if (!P || P.length < 3) return null;
    const pos = [],
      hin = [],
      lage = [],
      ix = [];
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.01) continue;
      const n = Math.max(1, Math.ceil(l / SCHRITT)),
        Q = Array.from({ length: n + 1 }, (_, k) => {
          const x = a[0] + ((b[0] - a[0]) * k) / n,
            y = a[1] + ((b[1] - a[1]) * k) / n;
          return [x, hoehe(x, y) + HOCH, -y];
        });
      for (let k = 0; k <= n; k++) {
        const v = pos.length / 3,
          [p, q] = k < n ? [Q[k], Q[k + 1]] : [Q[k - 1], Q[k]];
        for (const seite of [-1, 1]) {
          pos.push(...Q[k]);
          hin.push(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
          lage.push(seite, s + (l * k) / n);
        }
        if (k < n) ix.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
      }
      s += l;
    }
    if (!ix.length) return null;
    const X = P.map(p => p[0]),
      Y = P.map(p => p[1]),
      m = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2];
    return {
      position: new Float32Array(pos),
      aHin: new Float32Array(hin),
      aLage: new Float32Array(lage),
      index: pos.length / 3 > 65535 ? new Uint32Array(ix) : new Uint16Array(ix),
      mitte: [m[0], hoehe(...m), -m[1]],
      lang: s,
    };
  }
  const takt = px => 0.25 * 2 ** Math.max(0, Math.ceil(Math.log2((7 * px) / 0.25)));
  return { netz, takt };
})();
