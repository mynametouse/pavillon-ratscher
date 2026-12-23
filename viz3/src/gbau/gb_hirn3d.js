// ===================== natur-hirnholz 3: wood cut across and along as materials (GBHIRN3D) =====================
// The pictures of gb_hirn_bild.js as textures of 512 px, painted in the browser when the first piece of that wood is built: at once coarse (64 px, a few
// milliseconds), then fine, some rows at a time between frames, so nothing stands still. One plain material per picture with a tone per point (gb_hirn.js);
// weathered wood has pictures of its own, oiled and wet wood are the raw one's with another colour and another shine.
//   GBHIRN3D.mat('hirn_<blick>_<art>_<zu>')   the material of a key of gb_hirn.js; 'hirn_rinde_<art>': the photo of bark in the kind's tone
//   GBHIRN3D.bild(blick, art, grau, N)        a canvas with that picture (the cutting plan of gg/gg_hirnholz.js)
//   GBHIRN3D.bereit                           Promise: every picture asked for so far is fine (tests, catalogue pictures)
import * as THREE from 'three';
import { ANISO, markDirty, pbrMat, plain } from '../core/assets.js';
import { GBHIRN } from './gb_hirn.js';
import { GBHIRNBILD } from './gb_hirn_bild.js';
export const GBHIRN3D = (() => {
  const S = { bilder: 0, ms: 0, offen: 0 },
    TEX = new Map(),
    N = 512;
  let kette = Promise.resolve();
  const warte = () => new Promise(r => setTimeout(r, 0));
  function daten(blick, art, grau, n) {
    const M = GBHIRNBILD.maler(blick, art, grau),
      B = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) GBHIRNBILD.zeile(M, blick, n, j, B);
    return B;
  }
  function textur(blick, art, grau) {
    const k = blick + art + grau;
    if (TEX.has(k)) return TEX.get(k);
    const t = new THREE.DataTexture(daten(blick, art, grau, 64), 64, 64);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    t.name = 'hirn ' + k;
    t.needsUpdate = true;
    TEX.set(k, t);
    S.offen++;
    kette = kette.then(async () => {
      const M = GBHIRNBILD.maler(blick, art, grau),
        B = new Uint8Array(N * N * 4);
      let t0 = performance.now();
      for (let j = 0; j < N; j++) {
        GBHIRNBILD.zeile(M, blick, N, j, B);
        if (performance.now() - t0 > 7) {
          S.ms += performance.now() - t0;
          await warte();
          t0 = performance.now();
        }
      }
      S.ms += performance.now() - t0;
      // (another size: the graphics card gets it as a new picture)
      t.dispose();
      t.image = { data: B, width: N, height: N };
      t.needsUpdate = true;
      S.bilder++;
      S.offen--;
      markDirty(true);
    });
    return t;
  }
  // colour and roughness of the states
  const ZU = {
    roh: [[1, 1, 1], 0.86],
    oel: [[0.84, 0.75, 0.64], 0.42],
    nass: [[0.5, 0.44, 0.38], 0.24],
    grau: [[1, 1, 1], 0.95],
    boden: [[1, 1, 1], 0.95],
  };
  const MAT = new Map();
  function mat(key) {
    if (MAT.has(key)) return MAT.get(key);
    const [, blick, art, zu] = key.split('_');
    let m;
    if (blick === 'wort') m = worte();
    else if (blick === 'licht')
      m = plain({ color: 0xffe2a8, emissive: 0xffa850, emissiveIntensity: 0.35, roughness: 0.6 });
    else if (blick === 'rinde') {
      const c = GBHIRNBILD.ARTEN[art] ? GBHIRNBILD.ARTEN[art].rinde : [90, 80, 70],
        // the photo is of a middle brown: the kind's tone over it
        f = new THREE.Color(...c.map(v => Math.min(1, v / 92)));
      m = pbrMat('bark', { fallback: 0x7a6650, nrm: 1, tile: [0.5, 0.5] });
      m.color.copy(f);
    } else {
      const Z = ZU[zu] || ZU.roh;
      m = plain({
        map: textur(blick, GBHIRNBILD.ARTEN[art] ? art : 'eiche', zu === 'grau' || zu === 'boden'),
        vertexColors: true,
        roughness: Z[1] + (blick === 'lang' ? 0 : 0.03),
        envMapIntensity: 0.85,
      });
      m.color.setRGB(...Z[0]);
    }
    // what lies in the ground: gb_weg3d.js draws the bed a little towards the eye, so the wood in it has to come a little more
    if (zu === 'boden') {
      m.polygonOffset = true;
      m.polygonOffsetFactor = -3;
      m.polygonOffsetUnits = -8;
    }
    m.name = key;
    MAT.set(key, m);
    return m;
  }
  // the light between the slices of the lamp: faint by day, warm when it gets dark (gg/gg_hirnholz.js) → did it change
  function nacht(an) {
    const m = MAT.get('hirn_licht_x_x'),
      v = an ? 2.6 : 0.35;
    if (!m || m.emissiveIntensity === v) return false;
    m.emissiveIntensity = v;
    return true;
  }
  // words burnt into a board: dark brown, scorched at their edges, nothing round them
  let gemalt = 0;
  function worte(alt) {
    if (alt && gemalt === GBHIRN.WORTE.length) return null;
    const c = alt ? alt.image : document.createElement('canvas');
    if (!alt) c.width = c.height = 1024;
    const q = c.getContext('2d');
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    q.font = '600 50px Georgia, "Times New Roman", serif';
    GBHIRN.WORTE.forEach((t, i) => {
      if (alt && i < gemalt) return;
      q.shadowColor = 'rgba(60,30,10,0.8)';
      q.shadowBlur = 5;
      q.fillStyle = '#23150c';
      q.fillText(t, i % 2 ? 768 : 256, (i >> 1) * 64 + 33, 490);
    });
    gemalt = GBHIRN.WORTE.length;
    if (alt) {
      alt.needsUpdate = true;
      return null;
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    // (settings as gb_karten.js material(): the same program)
    return plain({ map: t, alphaTest: 0.45, roughness: 0.95, metalness: 0, envMapIntensity: 0.6 });
  }
  GBHIRN.beiWort(() => MAT.has('hirn_wort_x_x') && worte(MAT.get('hirn_wort_x_x').map));
  function bild(blick, art, grau = false, n = 192) {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const q = c.getContext('2d'),
      I = q.createImageData(n, n);
    I.data.set(daten(blick, art, grau, n));
    q.putImageData(I, 0, 0);
    return c;
  }
  return {
    S,
    mat,
    bild,
    nacht,
    get bereit() {
      return kette;
    },
  };
})();
window.GBHIRN3D = GBHIRN3D;
