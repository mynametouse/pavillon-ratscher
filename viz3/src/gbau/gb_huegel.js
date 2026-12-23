// ===================== natur-flaechen 5: gentle mounds in any outline (GBHUEGEL, pure) =====================
// Falko, 22.12.2026: „schön organisch, natürlich gestaltet … vielleicht sogar kleine Erhöhungen“. A mound rises out of the lawn without an edge: its height
// at a place follows from how far inside its outline that place lies – level at the rim, steepest half way, level on top –, one flank a little gentler than
// the other, never steeper than soil lies still. The heights are kept on a grid of 20 cm (wider under a large one); the garden's ground (KERN.ground, through gb_huegel_3d.js)
// carries them, so whatever stands on a mound stands on it, paths and beds lie over it, one walks over it, the blades of the lawn grow on it.
//   GBHUEGEL.feld(f, hoch)       { x0, y0, q, nx, ny, H, hoehe(x, y), hoch, D, m3, steil } of a closed form f (gb_form.js), hoch: the wished height (m)
//   GBHUEGEL.hoechst(D)          the highest a mound may be whose innermost point lies D metres inside its outline
import { GBFORM } from './gb_form.js';
export const GBHUEGEL = (() => {
  const { min, max, floor, ceil, sin, cos, hypot } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => t * t * t * (t * (t * 6 - 15) + 10);
  const Q = 0.2,
    NEIG = 0.5; // the steepest slope: 1 : 2, about 27° – planted it holds, mown it is work (1 : 3 and gentler for a lawn)
  // the smooth step of feld() is steepest in its middle: 1.875 × height / reach
  const hoechst = D => (NEIG * D) / 1.875;
  const MERK = new Map();
  function feld(f, wunsch) {
    const key = JSON.stringify(f.p) + '|' + wunsch;
    if (MERK.has(key)) return MERK.get(key);
    if (MERK.size > 24) MERK.clear();
    const P = GBFORM.umriss(f, { q: 0.35 }),
      K = GBFORM.kasten(P),
      q = max(Q, Math.sqrt(((K[1] - K[0]) * (K[3] - K[2])) / 4500)), // (a mound as large as a meadow: a wider grid)
      x0 = floor(K[0] / q) * q - q,
      y0 = floor(K[2] / q) * q - q,
      nx = ceil((K[1] - x0) / q) + 2,
      ny = ceil((K[3] - y0) / q) + 2,
      N = nx * ny,
      A = new Float32Array(N);
    let D = 0.2;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const d = GBFORM.abstand(P, x0 + i * q, y0 + j * q);
        A[j * nx + i] = d;
        if (d > D) D = d;
      }
    const hoch = clamp(wunsch, 0.1, hoechst(D)),
      k = GBFORM.rnd(P.length, 5) * 6.283,
      M = GBFORM.mitte(P),
      R = max(0.3, hypot(K[1] - K[0], K[3] - K[2]) / 2);
    let H = new Float32Array(N);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const d = A[j * nx + i];
        if (d <= 0) continue;
        const x = x0 + i * q - M[0],
          y = y0 + j * q - M[1],
          // one flank gentler, the back of the mound not quite even
          s = (x * cos(k) + y * sin(k)) / R,
          w = 1 + 0.09 * sin(x * 1.1 + k) * cos(y * 0.9 - k);
        H[j * nx + i] = hoch * glatt(clamp((d / D) * (1 - 0.16 * s) * 1.06, 0, 1)) * w;
      }
    // the ridges where two flanks meet are rounded off (three soft passes; nothing is carried beyond the outline)
    for (let m = 0; m < 3; m++) {
      const G = new Float32Array(N);
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const o = j * nx + i;
          if (A[o] <= 0) continue;
          G[o] =
            (4 * H[o] +
              2 * (H[o - 1] + H[o + 1] + H[o - nx] + H[o + nx]) +
              H[o - nx - 1] +
              H[o - nx + 1] +
              H[o + nx - 1] +
              H[o + nx + 1]) /
            16;
        }
      H = G;
    }
    let m3 = 0,
      top = 0,
      steil = 0;
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = j * nx + i;
        m3 += H[o] * q * q;
        top = max(top, H[o]);
        steil = max(steil, hypot(H[o + 1] - H[o - 1], H[o + nx] - H[o - nx]) / (2 * q));
      }
    // the height at any place of its own frame, between the grid's points
    function hoehe(x, y) {
      const u = (x - x0) / q,
        v = (y - y0) / q,
        i = floor(u),
        j = floor(v);
      if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return 0;
      const a = u - i,
        b = v - j,
        o = j * nx + i;
      return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + nx] * (1 - a) + H[o + nx + 1] * a) * b;
    }
    const F = { x0, y0, q, nx, ny, H, hoehe, hoch: top, wunsch, D, m3, steil, P };
    MERK.set(key, F);
    return F;
  }
  return { feld, hoechst, Q };
})();
if (typeof window !== 'undefined') window.GBHUEGEL = GBHUEGEL;
