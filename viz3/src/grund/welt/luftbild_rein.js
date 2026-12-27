// ===================== planer: the aerial photo in the 3D garden – which piece of the ground, and what is drawn over it (LUFTREIN, pure) =====================
//   LUFTREIN.kasten(grenze) → { x0, x1, y0, y1, mProPx }   a square with the border and room round it, whole metres
//   LUFTREIN.linien(paket, kasten) → { haus: [{ id, foot }], nb: [outline … next door], weg: [line …], bach: [line …] }   ways and water by both their edges
import { GBFORM } from '../../gbau/gb_form.js';
export const LUFTREIN = (() => {
  const RAND = 25, // so much is seen round the border (m)
    MIND = 100, // … and the piece is never smaller
    PX = 2000; // no service has to draw more than this a side
  function kasten(P) {
    const [a, b, c, d] = GBFORM.kasten(P),
      s = Math.ceil(Math.max(MIND, Math.max(b - a, d - c) + 2 * RAND)),
      x0 = Math.floor((a + b - s) / 2),
      y0 = Math.floor((c + d - s) / 2);
    return { x0, x1: x0 + s + 1, y0, y1: y0 + s + 1, mProPx: Math.max(0.1, (s + 1) / PX) };
  }
  function linien(p, K) {
    const U = p.umgebung || {},
      hier = L => L.some(q => q[0] > K.x0 && q[0] < K.x1 && q[1] > K.y0 && q[1] < K.y1),
      von = typ => p.bestand.filter(d => d.typ === typ),
      kanten = L =>
        L.flatMap(d => {
          if (d.umriss) return [[...d.umriss, d.umriss[0]]];
          const B = GBFORM.band(d.linie, d.breite || 2);
          return [B.l, B.r];
        }).filter(hier);
    return {
      haus: von('haus').map(d => ({ id: d.id, foot: d.grundriss })),
      nb: (U.haeuser || []).map(d => d.grundriss).filter(hier),
      weg: kanten([...von('weg'), ...(U.wege || [])]),
      bach: kanten([...von('wasser'), ...(U.wasser || [])]),
    };
  }
  return { kasten, linien };
})();
