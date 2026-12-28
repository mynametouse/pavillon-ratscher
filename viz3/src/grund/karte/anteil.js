// ===================== planer: how much of a property an area of some map covers (ANTEIL, pure) =====================
// Protected areas, development plans: their outlines have thousands of corners, a property has ten. So both are laid on a grid.
//   const K = ANTEIL.gitter(border, frame)  → { b, h, m, x0, y1 }: cells of half a metre, coarser on large land, so many metres around the border
//   ANTEIL.fuelle(F, K, [ring, ring …])     the cells inside get a 1, holes are rings as well      F: Uint8Array(K.b * K.h)
//   const wie = ANTEIL.messer(border, K);  wie(F) → 0 … 1, the share of the property; 0: it does not reach in, 1: all of it
//   ANTEIL.stueck([ring, holes …], border) → { umriss: ring, loecher?: [ring …] } | null: where one outline lies, cut to the property and RAND metres round it, as exact as it came
//   ANTEIL.wo(F, K, border) → [such pieces], out of the cells: where a map gives no outline, or one torn into tiles (give the grid RAND as its frame)
//   ANTEIL.lies(such a list) → the same as it may be used, null if it is none: a file or a link brings anything      ANTEIL.drin(list | null: everywhere, x, y)
import { GBFORM } from '../../gbau/gb_form.js';
import { ABTAST } from './abtasten.js';
import { NASS } from './nass.js';
export const ANTEIL = (() => {
  const { max, min, round, ceil } = Math,
    SAUM = 3; // metres: along the border the lines of map and register may differ that much
  function gitter(grenze, rand = 0) {
    const [w, o, s, n] = GBFORM.kasten(grenze),
      m = max(0.5, max(o - w, n - s) / 600);
    return { b: ceil((o - w + 2 * rand) / m), h: ceil((n - s + 2 * rand) / m), m, x0: w - rand, y1: n + rand };
  }
  // line by line, from crossing to crossing
  function fuelle(F, { b, h, m, x0, y1 }, ringe) {
    const Q = Array.from({ length: h }, () => []);
    for (const R of ringe)
      R.forEach((p, i) => {
        const q = R[(i + 1) % R.length],
          [u, o] = p[1] < q[1] ? [p, q] : [q, p];
        for (let j = max(0, ceil((y1 - o[1]) / m - 0.5)); j < h; j++) {
          const y = y1 - (j + 0.5) * m;
          if (y <= u[1]) break;
          if (y <= o[1]) Q[j].push(u[0] + ((o[0] - u[0]) * (y - u[1])) / (o[1] - u[1]));
        }
      });
    Q.forEach((L, j) => {
      L.sort((a, c) => a - c);
      for (let k = 0; k + 1 < L.length; k += 2)
        for (let i = max(0, ceil((L[k] - x0) / m - 0.5)); i < b && x0 + (i + 0.5) * m < L[k + 1]; i++) F[j * b + i] = 1;
    });
    return F;
  }
  function messer(grenze, { b, h, m, x0, y1 }) {
    const tief = GBFORM.feld(grenze),
      D = Float32Array.from({ length: b * h }, (_, q) => tief(x0 + ((q % b) + 0.5) * m, y1 - (((q / b) | 0) + 0.5) * m)), // prettier-ignore
      saum = min(SAUM, D.reduce((a, d) => max(a, d), 0) / 2);
    return F => {
      let ganz = 0,
        davon = 0,
        rein = 0, // how far the area reaches into the property …
        raus = 0; // … and what lies outside of it
      D.forEach((d, q) => {
        if (d <= 0) return;
        ganz++;
        if (F[q]) (davon++, (rein = max(rein, d)));
        else raus = max(raus, d);
      });
      return rein <= saum ? 0 : raus <= saum ? 1 : max(0.01, round((davon / ganz) * 100) / 100);
    };
  }
  const wo = (F, K, grenze) => NASS.flaechen({ ...K, K: F }, grenze, { gerade: true }).map(({ umriss, loecher }) => ({ umriss, ...(loecher && { loecher }) })); // prettier-ignore
  function stueck(ringe, grenze) {
    const [w, o, s, n] = GBFORM.kasten(grenze);
    // one side of the box after the other; where a ring leaves it, it goes on along its edge
    const kappe = R => {
      for (const [k, v, z] of [
        [0, w - NASS.RAND, 1],
        [0, o + NASS.RAND, -1],
        [1, s - NASS.RAND, 1],
        [1, n + NASS.RAND, -1],
      ])
        // prettier-ignore
        R = R.flatMap((p, i) => {
          const q = R[(i + 1) % R.length],
            a = (p[k] - v) * z,
            b = (q[k] - v) * z,
            t = a / (a - b);
          return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [p.map((c, j) => c + (q[j] - c) * t)] : [])];
        });
      if (R.length < 3) return null;
      const P = ABTAST.ecken(R, 0.1).map(i => R[i].map(c => round(c * 10) / 10 || 0)),
        f = P.length > 2 ? GBFORM.inhalt(P) : 0;
      return Math.abs(f) < 1 ? null : f < 0 ? P.reverse() : P;
    };
    const [umriss, ...loecher] = ringe.map(kappe),
      L = loecher.filter(Boolean);
    return umriss && { umriss, ...(L.length && { loecher: L }) };
  }
  const lies = L => !Array.isArray(L) ? null : L.filter(f => f && NASS.ring(f.umriss)).map(f => ({ umriss: f.umriss, loecher: (Array.isArray(f.loecher) ? f.loecher : []).filter(NASS.ring) })); // prettier-ignore
  const drin = (L, x, y) => !L || L.some(f => GBFORM.drin(f.umriss, x, y) && !(f.loecher || []).some(l => GBFORM.drin(l, x, y))); // prettier-ignore
  return { RAND: NASS.RAND + 2, gitter, fuelle, messer, stueck, wo, lies, drin };
})();
