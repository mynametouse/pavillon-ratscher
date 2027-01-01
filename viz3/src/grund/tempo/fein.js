// ===================== tempo: relief and shine come after the first picture; until then one neutral pixel (FEIN) =====================
// A garden stands there with its colours; the relief and the shine of its surfaces – a third of all the megabytes of the start – follow a moment later. Until then each of them
// is one pixel, flat and dull: nothing is black, and the shader programs are the ones it needs with the photos, too.
//   FEIN.art(file) → 'n' relief | 'o' shine and shade | '' (a colour, or a garden without SITE.tempo: nothing stands in for it)      FEIN.leer(art) → THREE.Texture
//   FEIN.da(texture, image) → [textures]   the photo is there: for the texture and for every copy made of it meanwhile      FEIN.wartet(texture)
//   FEIN.farbe(texture, tone) → texture   a colour that is on its way, and every copy made of it meanwhile, is handed to FEIN.tupfer (hoch.js): the card shows the photo's mean
//        colour (0xrrggbb, planer/leicht.js; unknown: a light tone) instead of black. The texture itself stays without a picture, for whoever asks map.image whether the photo is there
//   FEIN.ton(texture) → that mean colour | undefined
//   FEIN.gefragt(texture)   (bilder.js) the card is about to draw with a texture whose photo waits, wherever that is: in a shader's own uniform, in a scene of its own.
//        → true: that is known now, it need not say so again
import * as THREE from 'three';
import { TEMPO } from './an.js';
export const FEIN = (() => {
  const PIXEL = { n: [128, 128, 255, 255], o: [255, 225, 0, 255] },
    WARTET = new WeakMap(), // a source that waits → the textures that share it
    BUNT = new WeakSet(), // sources of colours that are on their way
    TON = new WeakMap(), // … and the mean colour of their photos
    kopiere = THREE.Texture.prototype.copy;
  const punkt = f => {
    const data = new Uint8ClampedArray(f);
    return typeof ImageData === 'function' ? new ImageData(data, 1, 1) : { data, width: 1, height: 1 };
  };
  const tupfe = t => t.source.data || !api.tupfer || api.tupfer(t, TON.get(t.source));
  // three reads this property of a picture in one place only, just before it is bound for drawing (WebGLTextures.setTexture2D); „true“ means: take what lies on the card, do not
  // look for a picture to send up (it would complain in every frame that there is none)
  const horche = t => {
    const art = { configurable: true, enumerable: true };
    let gesagt = false;
    const get = () => {
      if (!gesagt) gesagt = !!api.gefragt && api.gefragt(t);
      const da = !!t.source.data;
      if (gesagt && da) Object.defineProperty(t, 'isRenderTargetTexture', { ...art, value: false, writable: true });
      return !da;
    };
    return Object.defineProperty(t, 'isRenderTargetTexture', { ...art, get });
  };
  function farbe(t, ton) {
    BUNT.add(t.source);
    if (ton != null) TON.set(t.source, ton);
    tupfe(t);
    return horche(t);
  }
  const art = file =>
    !TEMPO.an ? '' : /_(nrm|normal)[_.]/.test(file) ? 'n' : /_(orm|ao|roughness)[_.]/.test(file) ? 'o' : '';
  if (TEMPO.an)
    THREE.Texture.prototype.copy = function (t) {
      kopiere.call(this, t);
      const L = WARTET.get(this.source);
      if (L) L.add(this);
      else if (BUNT.has(this.source)) tupfe(this);
      if (L || (BUNT.has(this.source) && !this.source.data)) horche(this);
      return this;
    };
  function leer(a) {
    const t = new THREE.Texture(punkt(PIXEL[a]));
    WARTET.set(t.source, new Set([t]));
    t.needsUpdate = true;
    return horche(t);
  }
  function da(t, bild) {
    const L = [...(WARTET.get(t.source) || [])];
    WARTET.delete(t.source);
    // (three keeps the size a texture was first uploaded with: every one that shares the pixel lets go of it before the photo is there)
    for (const q of L) q.dispose();
    if (L.length) t.source.data = bild;
    for (const q of L) q.needsUpdate = true;
    return L;
  }
  const api = { leer, da, art, farbe, tupfer: null, gefragt: null, ton: t => TON.get(t.source), wartet: t => WARTET.has(t.source) }; // prettier-ignore
  return api;
})();
