// ===================== planer: what grows where, read off the packet (WUCHS, pure) =====================
// The vegetation asks for one byte per place: class (bits 0 … 4, the names below: bewuchs/bw_phaeno.js CLASSES) + 32 × vigour. The maps of the other garden were made from
// aerial images; here the packet says it: a lawn inside the border, what the surroundings are outside, public green where nothing is known, nothing on ways, water and in houses.
//   WUCHS.raster(paket, { x0, y0, w, h, res }) → Uint8Array   w × h cells of res metres from (x0, y0) on, row by row northwards
import { GBFORM } from '../../gbau/gb_form.js';
export const WUCHS = (() => {
  const K = [
    'nichts', 'zierrasen', 'oeffentlich', 'bankett', 'maehwiese', 'weide', 'streuobst', 'saum', 'ufer', 'acker', 'ackerrand', 'waldboden', 'gebuesch', 'beet', 'gemuese',
    'verkehrsgruen', 'friedhof', 'sportrasen',
  ]; // prettier-ignore
  const code = (k, kraft = 5) => K.indexOf(k) | (kraft << 5);
  // surfaces on which something grows; every other one is bare
  const GRUEN = {
    rasen: code('zierrasen', 6), gras: code('zierrasen', 4), wiese: code('maehwiese'), weide: code('weide'), obstwiese: code('streuobst'), acker: code('acker'), wald: code('waldboden'),
    gebuesch: code('gebuesch'), park: code('oeffentlich'), gruen: code('oeffentlich'), friedhof: code('friedhof'), sport: code('sportrasen'),
  }; // prettier-ignore
  // each cell whose middle lies inside an outline
  function fuelle(A, k, P, c) {
    const { x0, y0, w, h, res } = k,
      [xa, xb, ya, yb] = GBFORM.kasten(P);
    if (xb < x0 || yb < y0 || xa > x0 + w * res || ya > y0 + h * res) return;
    const v0 = Math.max(0, Math.floor((ya - y0) / res - 0.5)),
      v1 = Math.min(h - 1, Math.ceil((yb - y0) / res - 0.5));
    for (let v = v0; v <= v1; v++) {
      const y = y0 + (v + 0.5) * res,
        X = [];
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (P[i][1] > y !== P[j][1] > y) X.push(P[j][0] + ((y - P[j][1]) / (P[i][1] - P[j][1])) * (P[i][0] - P[j][0]));
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) {
        const a = Math.max(0, Math.ceil((X[i] - x0) / res - 0.5)),
          b = Math.min(w - 1, Math.floor((X[i + 1] - x0) / res - 0.5));
        if (b >= a) A.fill(c, v * w + a, v * w + b + 1);
      }
    }
  }
  // each cell whose middle lies within half the width of a line
  function strich(A, k, L, breite, c) {
    const { x0, y0, w, h, res } = k,
      r = breite / 2;
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        l2 = dx * dx + dy * dy || 1e-9,
        u0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - x0) / res)),
        u1 = Math.min(w - 1, Math.ceil((Math.max(a[0], b[0]) + r - x0) / res)),
        v0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - y0) / res)),
        v1 = Math.min(h - 1, Math.ceil((Math.max(a[1], b[1]) + r - y0) / res));
      for (let v = v0; v <= v1; v++)
        for (let u = u0; u <= u1; u++) {
          const x = x0 + (u + 0.5) * res - a[0],
            y = y0 + (v + 0.5) * res - a[1],
            t = Math.min(1, Math.max(0, (x * dx + y * dy) / l2));
          if ((x - t * dx) ** 2 + (y - t * dy) ** 2 <= r * r) A[v * w + u] = c;
        }
    }
  }
  function raster(P, k) {
    const U = P.umgebung || {},
      B = P.bestand || [],
      A = new Uint8Array(k.w * k.h).fill(code('oeffentlich'));
    const lege = (d, c, breite) =>
        d.umriss ? fuelle(A, k, d.umriss, c) : d.linie && strich(A, k, d.linie, d.breite || breite, c),
      // what is bare keeps a third of a cell free round it: a cell is half a metre, and no thistle grows in the middle of a slab
      kahl = (d, breite) => {
        if (d.umriss) (lege(d, 0), strich(A, k, [...d.umriss, d.umriss[0]], 0.7 * k.res, 0));
        else if (d.linie) strich(A, k, d.linie, (d.breite || breite) + 0.7 * k.res, 0);
      },
      flaeche = d => (GRUEN[d.art] ? lege(d, GRUEN[d.art]) : kahl(d)),
      weg = d => d.belag !== 'gras' && kahl(d, 1.2),
      wasser = d => lege(d, 0, 1);
    for (const d of U.flaechen || []) flaeche(d);
    fuelle(A, k, P.grenze, GRUEN.rasen);
    for (const d of B) if (d.typ === 'flaeche') flaeche(d);
    for (const d of [...(U.wasser || []), ...B.filter(q => q.typ === 'wasser')]) wasser(d);
    for (const d of [...(U.wege || []), ...B.filter(q => q.typ === 'weg')]) weg(d);
    for (const d of [...(U.haeuser || []), ...B.filter(q => q.typ === 'haus')]) fuelle(A, k, d.grundriss, 0);
    return A;
  }
  return { K, raster };
})();
