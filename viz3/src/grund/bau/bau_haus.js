// ===================== bau3d: a house (BAUHAUS, pure) =====================
// Put together from its look (bau_look.js), its roof (bau_dach.js) and its walls (bau_wand.js).
//   BAUHAUS.netz(haus, H) → bag (bau_netz.js)
//   BAUHAUS.fuss(haus, H) → the height all heights of the house count from (traufe, first, flaechen): the ground in the middle of its outline
import { BAUNETZ } from './bau_netz.js';
import { BAUDACH } from './bau_dach.js';
import { BAULOOK } from './bau_look.js';
import { BAUWAND } from './bau_wand.js';
export const BAUHAUS = (() => {
  const STOFFE = { ...BAUDACH.STOFFE, ...BAUWAND.STOFFE };
  // counter-clockwise, without points twice or in a straight line
  function rein(P0) {
    let P = P0.map(p => [p[0], p[1]]);
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    if (s < 0) P.reverse();
    for (let i = P.length - 1; i >= 0 && P.length > 3; i--) {
      const a = P[(i + P.length - 1) % P.length],
        b = P[i],
        c = P[(i + 1) % P.length],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      if (
        Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.02 ||
        Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < 0.01
      )
        P.splice(i, 1);
    }
    return P;
  }
  function mitte(P) {
    let f = 0,
      x = 0,
      y = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        k = a[0] * b[1] - b[0] * a[1];
      f += k;
      x += (a[0] + b[0]) * k;
      y += (a[1] + b[1]) * k;
    }
    return f ? [x / (3 * f), y / (3 * f)] : P[0];
  }
  const fuss = (d, H) => H.hoehe(...mitte(rein(d.grundriss)));
  function netz(d, H) {
    const N = BAUNETZ.neu(),
      P = rein(d.grundriss),
      L = BAULOOK.von({ ...d, grundriss: P }, { land: H.land, fern: !!H.fern }),
      z0 = fuss(d, H),
      D = BAUDACH.neu({ ...d, grundriss: P }, L);
    D.male(N, { z0, fein: H.fein, boden: H.hoehe });
    BAUWAND.baue(N, { P, boden: H.hoehe, z0, oben: D.oben, traufe: D.traufe, first: D.first, look: L, fein: H.fein });
    return N;
  }
  return { netz, fuss, rein, mitte, STOFFE };
})();
