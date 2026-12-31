// ===================== planer „Ideen“: a material in another colour (GBTON) =====================
// The black pergola, the sage-green cushions of a picture: a twin of the garden's own material whose colour makes the mean of its photograph the wanted one. The grain, the weave, the
// weathering and the shader program stay as they are (the twin is made as the aged ones of gb_3d.js alt are). What light alone cannot do – dark or loud wood painted white – loses the
// photograph's colour and keeps its relief. Used by single things (gg/gg_dinge_ton.js) and by the timber of what is built (gb_3d.js mat, o.th).
//   GBTON.zwilling(base, '8899aa', ersatz)   → the twin, made once per colour      ersatz: the mean of its photograph where nobody knows it (a number, 0xc49a68)
//   GBTON.farbe(v)                           '8899aa' → the number, else −1        GBTON.lin(number) → [r, g, b] as light
//   GBTON.anstrich(number)                   → [r, g, b]: what a thing is painted with so that it looks like this colour in the sun of the garden
import * as THREE from 'three';
import { patchSV } from '../core/assets.js';
import { FEIN } from '../grund/tempo/fein.js';
export const GBTON = (() => {
  const eins = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    LIN = Float32Array.from({ length: 256 }, (_, i) => eins(i)),
    lin = n => [LIN[(n >> 16) & 255], LIN[(n >> 8) & 255], LIN[n & 255]],
    farbe = v => (typeof v === 'string' && /^[0-9a-f]{6}$/.test(v) ? parseInt(v, 16) : -1);
  // (a colour of a picture is one in the light; the catalogue's larch looks like #c49a68 and its photograph has #9a7853)
  const anstrich = n => lin(n).map(v => v * 0.68);
  // the photographs' means (their pixels leave the memory once the graphics card has them); measured from tex/<name>_col
  const FOTO = { larch: 0x9a7853, oak: 0x816042, weatherwood: 0x474541, deck: 0x6e675d, paintwood: 0xb5a79e, linen: 0xbeaf98, wool: 0xe2d5c7 }; // prettier-ignore
  // the mean of any other picture as light, or null (not there yet and unknown, or packed for the graphics card)
  const MITTE = new WeakMap();
  function mitte(t) {
    const ton = t && !t.image ? FEIN.ton(t) : null;
    if (ton != null) return lin(ton); // (planer: the photo waits, its mean is known)
    if (!t || !t.image || !t.image.width || t.isCompressedTexture || t.isDataTexture) return null;
    if (MITTE.has(t.image)) return MITTE.get(t.image);
    let m = null;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const q = c.getContext('2d', { willReadFrequently: true });
      q.drawImage(t.image, 0, 0, 32, 32);
      const p = q.getImageData(0, 0, 32, 32).data;
      m = [0, 0, 0];
      let w = 0;
      for (let i = 0; i < p.length; i += 4) {
        if (p[i + 3] < 128) continue;
        w++;
        for (let k = 0; k < 3; k++) m[k] += LIN[p[i + k]];
      }
      m = w ? m.map(v => v / w) : null;
    } catch {
      /* (a picture of another place) */
    }
    MITTE.set(t.image, m);
    return m;
  }
  // a white point in place of a photograph: the program keeps its picture, the colour alone speaks
  let WEISS = null;
  const weiss = () => {
    if (WEISS) return WEISS;
    WEISS = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    WEISS.colorSpace = THREE.SRGBColorSpace;
    WEISS.needsUpdate = true;
    return WEISS;
  };
  // the same material once more, to be changed: patched anew from what it was before the garden's patch, so that both share one program
  function kopie(base) {
    const m = base.clone();
    m.userData.svPatched = false;
    m.onBeforeCompile = base.svPrev || THREE.Material.prototype.onBeforeCompile;
    m.customProgramCacheKey = base.svKeyPrev || THREE.Material.prototype.customProgramCacheKey;
    if (base.nahK) m.nahK = base.nahK;
    if (base.svMoos) m.svMoos = base.svMoos;
    return patchSV(m);
  }
  const TW = new Map();
  function zwilling(base, hex, ersatz = 0x888888) {
    const n = typeof hex === 'number' ? hex : farbe(hex);
    if (!base || !base.color || n < 0) return base;
    const key = base.uuid + '|' + n;
    if (TW.has(key)) return TW.get(key);
    const m = kopie(base),
      Z = anstrich(n),
      C = [base.color.r, base.color.g, base.color.b],
      M = FOTO[base.name] ? lin(FOTO[base.name]) : mitte(base.map),
      B = M ? M.map((v, i) => v * C[i]) : lin(ersatz),
      hell = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2],
      // (nearly black, only the sky is left to see on it: a little of the wood's own warmth keeps it from turning blue)
      warm = 0.45 * Math.max(0, 1 - hell(Z) / 0.1),
      g = hell(Z) / Math.max(0.012, hell(B)),
      f = Z.map((v, i) => (v / Math.max(0.012, B[i])) * (1 - warm) + g * warm);
    if (m.map && Math.max(...f) > 2.4) {
      m.map = weiss();
      m.color.setRGB(...Z);
    } else if (m.map) m.color.setRGB(C[0] * f[0], C[1] * f[1], C[2] * f[2]);
    else m.color.setRGB(...Z);
    // (a photograph that is still on its way: coloured by the substitute for now, by itself the next time)
    if (!base.map || M) TW.set(key, m);
    return m;
  }
  return { zwilling, kopie, farbe, anstrich, lin, LIN, TW };
})();
