// ===================== tempo: what comes after the first picture, and how it goes up to the graphics card (NACHHER, HOCH) =====================
//   NACHHER.dann(f)      f runs when no file is waited for any more (from then on the network is free: the page makes its shader programs)
//   HOCH.nimm(texture, image, dann, sicht)      a photo is there. Before the first picture a colour is simply put in; later – and relief and shine always – it is
//        unpacked beside the page and goes up by itself, one a frame, so nobody notices. sicht: the textures that are seen (null: nobody sees it yet, it goes up when drawn)
//   HOCH.schichten(files, size) → Promise(texture)      photos of one size as the layers of one array, unpacked beside the page and sent up one a frame
import * as THREE from 'three';
import { R } from '../../core/head.js';
import { LADEBILDER } from '../../boot/laden_bilder.js';
import { LADETAKT } from '../../boot/laden_takt.js';
import { FEIN } from './fein.js';
export const NACHHER = { los: false, L: [] };
NACHHER.dann = f => (NACHHER.los ? f() : NACHHER.L.push(f));
NACHHER.jetzt = () => {
  NACHHER.los = true;
  for (const f of NACHHER.L.splice(0)) f();
};
export const HOCH = (() => {
  const S = { n: 0, wartet: 0 },
    W = [];
  let laeuft = false;
  // the photo into its texture; → who wears it
  const hinein = (t, im, dann) => {
    const fein = FEIN.wartet(t),
      L = fein ? FEIN.da(t, im) : [t];
    if (!fein) {
      t.image = im;
      t.needsUpdate = true;
    }
    dann();
    return L.length > 1 ? L.filter(q => q !== t) : L; // (the first of them is only what the others were copied from)
  };
  function nimm(t, im, dann, sicht) {
    if ((!window.PAV_LOADED && !FEIN.wartet(t)) || (window.PAV_LOADED && !sicht)) return void hinein(t, im, dann);
    W.push([t, im, dann, sicht]);
    S.wartet = W.length;
    if (!laeuft) los();
  }
  async function los() {
    laeuft = true;
    while (!window.PAV_LOADED) await LADETAKT.warte(60);
    while (W.length) {
      const [t, im, dann, sicht] = W.shift(),
        x = { image: im, source: { data: im }, flipY: t.flipY, premultiplyAlpha: t.premultiplyAlpha };
      try {
        await LADEBILDER.reihe([x])(0, () => {
          const L = hinein(t, im, dann);
          if (!sicht) return;
          t.source.data = x.source.data; // (unpacked)
          try {
            for (const q of L.concat(sicht)) R.initTexture(q);
          } finally {
            t.source.data = im;
          }
          S.n++;
        });
      } catch (e) {
        console.warn('HOCH', e);
      }
      S.wartet = W.length;
      await LADETAKT.bild();
    }
    laeuft = false;
  }
  async function schichten(files, n) {
    const gl = R.getContext(),
      A = gl.TEXTURE_2D_ARRAY,
      holen = files.map(f => (f ? fetch(f).then(r => (r.ok ? r.blob() : null)) : Promise.resolve(null)).catch(() => null)),
      t = new THREE.DataArrayTexture(null, n, n, files.length);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    t.source.dataReady = false; // (its place on the card only: the layers follow here)
    t.needsUpdate = true;
    await Promise.all(holen);
    while (!window.PAV_LOADED) await LADETAKT.warte(60);
    R.initTexture(t);
    const auf = () => R.state.bindTexture(A, R.properties.get(t).__webglTexture);
    for (const [i, h] of holen.entries()) {
      const b = await h,
        bm = b && (await createImageBitmap(b, { resizeWidth: n, resizeHeight: n, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => null)); // prettier-ignore
      auf();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      // (a photo that is missing: a grey, which the shaders take for „no detail“)
      gl.texSubImage3D(A, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, bm || new Uint8Array(n * n * 4).fill(128));
      if (bm) bm.close();
      S.n++;
      await LADETAKT.bild();
    }
    auf();
    gl.generateMipmap(A);
    R.state.unbindTexture();
    return t;
  }
  return { S, nimm, schichten };
})();
window.HOCH = HOCH;
