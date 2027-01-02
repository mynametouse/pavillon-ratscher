// ===================== tempo: how a picture that comes after the first one goes up to the graphics card (HOCH) =====================
//   HOCH.nimm(texture, image, dann)      a photo is there. Before the first picture a colour is simply put in; later – and relief and shine always – it waits its turn: if
//        something in sight wears it, it is unpacked beside the page and goes up by itself, one a frame, so nobody notices; if not, it goes up when it is first drawn
//   HOCH.getragen() → Set(textures)      worn by what the scene shows; IMMER: those only a shader knows (a uniform), seen all the time
//   HOCH.getragen(x)                     … by a mesh, a group, a material or a list of them, seen or not
//   (a colour that is still on its way is no black hole: one dot in the mean colour of its photo stands on the card in its place, FEIN.farbe)
//   HOCH.schichten(files, size) → Promise(texture)      photos of one size as the layers of one array, unpacked beside the page and sent up one a frame (of a page that knows
//        lighter versions, planer/leicht.js, the one that is just large enough; if it cannot be read, the photo itself)
import * as THREE from 'three';
import { R, scene } from '../../core/head.js';
import { LADEBILDER } from '../../boot/laden_bilder.js';
import { LADETAKT } from '../../boot/laden_takt.js';
import { BILDDA } from '../../core/bild_da.js';
import { FEIN } from './fein.js';
export const HOCH = (() => {
  const S = { n: 0, wartet: 0, wieder: 0 },
    W = [],
    IMMER = new Set(),
    KARTEN = ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap', 'alphaMap', 'bumpMap'];
  let laeuft = false;
  // three binds nothing where a picture is missing, and nothing is black: cushions and logs lay there like coal until their photo had come. The dot is a warm light grey (its
  // alpha 0, as nothing has it, too: leaves cut out of a picture stay unseen until then); as soon as the photo goes up, three puts its own in this place
  // planer: knows somebody the photo's mean colour (planer/leicht.js), the dot has that: a new bench is brown from the start, and only its grain comes later
  const PUNKTE = new Map();
  FEIN.tupfer = (t, ton) => {
    const q = R.properties.get(t);
    if (q.__webglInit) return;
    let punkt = PUNKTE.get(ton);
    if (!punkt) {
      const gl = R.getContext(),
        [art, farbe] =
          ton == null
            ? [gl.RGBA, [78, 70, 58, 0]]
            : [gl.SRGB8_ALPHA8, [(ton >> 16) & 255, (ton >> 8) & 255, ton & 255, 255]];
      PUNKTE.set(ton, (punkt = gl.createTexture()));
      R.state.activeTexture(gl.TEXTURE0);
      R.state.bindTexture(gl.TEXTURE_2D, punkt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, art, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(farbe));
      R.state.unbindTexture();
    }
    q.__webglTexture = punkt;
  };
  function getragen(x) {
    const L = new Set(x ? [] : IMMER),
      stoff = m => {
        for (const k of KARTEN) if (m && m[k]) L.add(m[k]);
      },
      ding = o => {
        if (Array.isArray(o.material)) o.material.forEach(stoff);
        else if (o.material) stoff(o.material);
      };
    if (!x) scene.traverseVisible(ding);
    else for (const q of [x].flat()) q.isMaterial ? stoff(q) : q.traverse(ding);
    return L;
  }
  const hinein = (t, im, dann) => {
    if (FEIN.wartet(t)) FEIN.da(t, im);
    else {
      t.image = im;
      t.needsUpdate = true;
    }
    dann();
  };
  function nimm(t, im, dann = () => {}) {
    if (!window.PAV_LOADED && !FEIN.wartet(t)) return void hinein(t, im, dann);
    W.push([t, im, dann]);
    S.wartet = W.length;
    if (!laeuft) los();
  }
  async function los() {
    laeuft = true;
    while (!window.PAV_LOADED) await LADETAKT.warte(60);
    let G = null,
      bis = 0;
    while (W.length) {
      const [t, im, dann] = W.shift();
      if (performance.now() > bis) {
        G = getragen();
        bis = performance.now() + 500;
      }
      const L = [...G].filter(q => q.source === t.source);
      if (!L.length) hinein(t, im, dann);
      else {
        const x = { image: im, source: { data: im }, flipY: t.flipY, premultiplyAlpha: t.premultiplyAlpha };
        try {
          await LADEBILDER.reihe([x])(0, () => {
            hinein(t, im, dann);
            t.source.data = x.source.data; // (unpacked)
            try {
              for (const q of L) R.initTexture(q);
            } finally {
              t.source.data = im;
            }
            S.n++;
          });
        } catch (e) {
          console.warn('HOCH', e);
        }
        await LADETAKT.bild();
      }
      S.wartet = W.length;
    }
    laeuft = false;
  }
  // (Safari loses a layer that comes as an ImageBitmap more often than one that comes as plain numbers: eleven gardens of seventeen had a black lawn in Apple's simulator, and none of six;
  // 2.1.2027, core/bild_da.js)
  let flaeche = null;
  function zahlen(bm, n) {
    if (!flaeche) {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      flaeche = c.getContext('2d', { willReadFrequently: true });
    }
    flaeche.clearRect(0, 0, n, n);
    flaeche.drawImage(bm, 0, 0);
    return new Uint8Array(flaeche.getImageData(0, 0, n, n).data.buffer);
  }
  async function schichten(files, n) {
    const LEICHT = window.LEICHT,
      gl = R.getContext(),
      A = gl.TEXTURE_2D_ARRAY,
      hol = f => fetch(f).then(r => (r.ok ? r.blob() : null)).catch(() => null), // prettier-ignore
      packe = b => b && createImageBitmap(b, { resizeWidth: n, resizeHeight: n, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => null), // prettier-ignore
      leicht = files.map(f => (f && LEICHT && LEICHT.fuer(f, Math.log2(1024 / n))) || null),
      holen = files.map((f, i) => (f ? hol(leicht[i] || f) : null)),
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
    const ab = async i => {
      let bm = await packe(await holen[i]);
      if (!bm && leicht[i]) {
        LEICHT.fehlt(leicht[i]);
        bm = await packe(await hol(files[i]));
      }
      auf();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      // (a photo that is missing: a grey, which the shaders take for „no detail“)
      const px = !bm ? new Uint8Array(n * n * 4).fill(128) : BILDDA.an ? zahlen(bm, n) : bm;
      gl.texSubImage3D(A, 0, 0, 0, i, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (bm) bm.close();
      S.n++;
      await LADETAKT.bild();
    };
    for (const i of files.keys()) await ab(i);
    const stufen = () => {
      auf();
      gl.generateMipmap(A);
    };
    stufen();
    // are they all there, near and from far away, and whole? What is missing goes up once more (BILDDA: only where that happens; the smallest level is the mean of a layer, and a photo lets
    // nothing through)
    const punkte = files.flatMap((f, z) => [{ x: n >> 1, y: n >> 1, z }, { x: 0, y: 0, z, stufe: Math.round(Math.log2(n)), voll: !!f }]); // prettier-ignore
    for (let k = 0; BILDDA.an && k < 6; k++) {
      const L = await BILDDA.fehlt(t, punkte);
      if (!L.length) break;
      S.wieder += L.length;
      for (const z of new Set(L.map(p => p.z))) await ab(z);
      stufen();
    }
    flaeche = null;
    R.state.unbindTexture();
    return t;
  }
  return { S, IMMER, getragen, nimm, schichten };
})();
window.HOCH = HOCH;
