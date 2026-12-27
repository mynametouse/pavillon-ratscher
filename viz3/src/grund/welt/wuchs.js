// ===================== planer: the vegetation's map of the property (WUCHSWELT) =====================
// bewuchs/bw_karte.js asks for the class of each place: here it is read off the packet (wuchs_rein.js), once over the near ground (240 m, half a metre), once finer over the
// property and what lies beside it.
//   WUCHSWELT.at(x, y)   the code (class | vigour << 5)        .KASTEN  { x0, x1, y0, y1 } the property with a few metres round it        .RES  metres per cell there
import { WUCHS } from './wuchs_rein.js';
export const WUCHSWELT = (() => {
  const P = window.GRUNDSTUECK,
    X = P.grenze.map(q => q[0]),
    Y = P.grenze.map(q => q[1]),
    RAND = 8,
    KASTEN = {
      x0: Math.max(-119, Math.floor(Math.min(...X)) - RAND),
      x1: Math.min(119, Math.ceil(Math.max(...X)) + RAND),
      y0: Math.max(-119, Math.floor(Math.min(...Y)) - RAND),
      y1: Math.min(119, Math.ceil(Math.max(...Y)) + RAND),
    },
    RES = Math.max(KASTEN.x1 - KASTEN.x0, KASTEN.y1 - KASTEN.y0) > 130 ? 0.5 : 0.25,
    raster = (x0, y0, x1, y1, res) => {
      const k = { x0, y0, w: Math.round((x1 - x0) / res), h: Math.round((y1 - y0) / res), res };
      return { k, A: WUCHS.raster(P, k) };
    },
    FERN = raster(-120, -120, 120, 120, 0.5),
    NAH = raster(KASTEN.x0, KASTEN.y0, KASTEN.x1, KASTEN.y1, RES),
    aus = ({ k, A }, x, y) => {
      const u = Math.floor((x - k.x0) / k.res),
        v = Math.floor((y - k.y0) / k.res);
      return u >= 0 && v >= 0 && u < k.w && v < k.h ? A[v * k.w + u] : -1;
    };
  const at = (x, y) => {
    const n = aus(NAH, x, y);
    if (n >= 0) return n;
    const f = aus(FERN, x, y);
    return f >= 0 ? f : 2 | (5 << 5); // beyond the near ground nothing is known: public green
  };
  return { at, KASTEN, RES };
})();
