// ===================== natur-stauden 5: a plant of a kind, on a day of the year, as triangles (GBSTAUDEBAU, pure) =====================
//   GBSTAUDEBAU.ARTEN                          the kinds that have a model: { hoch, breit, zellen, bau }
//   GBSTAUDEBAU.modell(art, v, { tag } | { stufe }, fein)  → { n, tris, pos, nor, uv, far, zus, idx, blueten, zellen, hoch, breit } or null (not above
//                                              the ground on that day); v 0 … 2 the variant (each a few days earlier or later)
import { GBSTAUDEKIT as K } from './gb_staude_kit.js';
import { STAUDEN_A } from './gb_staude_a.js';
export const GBSTAUDEBAU = (() => {
  const ARTEN = Object.assign({}, STAUDEN_A);
  const STUFEN = {
    blatt: { g: 1, bl: 0, kn: 0, vb: 0, sa: 0, tr: 0, gelb: 0.02 },
    knospe: { g: 1, bl: 0.12, kn: 0.88, vb: 0, sa: 0, tr: 0, gelb: 0.02 },
    bluete: { g: 1, bl: 0.78, kn: 0.12, vb: 0.1, sa: 0, tr: 0, gelb: 0.03 },
    samen: { g: 1, bl: 0, kn: 0, vb: 0.1, sa: 0.9, tr: 0.6, gelb: 0.3 },
  };
  function modell(art, v = 0, z = {}, fein = 1) {
    const A = ARTEN[art];
    if (!A) return null;
    const S = z.stufe ? STUFEN[z.stufe] : STUFEN.bluete;
    if (!S) return null;
    let k = 7 + v * 131;
    for (let i = 0; i < art.length; i++) k = (Math.imul(k, 31) + art.charCodeAt(i)) | 0;
    const B = new K.Bau(),
      s = Object.assign({ R: K.zufall(k), fein, v }, S);
    A.bau(B, s);
    return B.fertig();
  }
  return { ARTEN, STUFEN, modell };
})();
