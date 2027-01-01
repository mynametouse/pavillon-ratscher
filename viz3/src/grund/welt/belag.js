// ===================== planer: the ways, yards and terraces of today as what they are (BELAG) =====================
// The picture of the near ground (boden_bild.js) has a pixel for each hand's breadth: from the terrace door a terrace was a cream-coloured patch, a way a band with a ragged edge, and
// beside them lay the stones and the gravel of the draft. So after the first picture what the packet knows of ways, yards, terraces and beds is laid on the land as slabs, paving,
// asphalt, gravel and soil: outlines, rows, kerbs and fraying edges by grund/bau/ (BAUBODEN), on the very triangles of the ground, one mesh with one program (belag_stoff.js: stones
// and joints are reckoned, the grain comes from the photos the ground wears anyway – no picture more on the card).
// On the property always; round about only where no aerial photo lies on the land (an invented garden). Grass and meadows stay what the ground draws. Where the ground is shaped
// (grund/formen/) it is laid again.
//   BELAG.netz    the mesh or null       BELAG.neu()   lays everything again       BELAG.zahl   { dinge, dreiecke, ms }
//   BELAG.ohne(W, S) without what a plan has taken up (belag_weg.js, W as belag_weg_rein.js works it out; null: all of it); S: cut already, by
//   BELAG.schnitt(W) a generator that cuts the net in small steps
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { BAUBODEN } from '../bau/bau_boden.js';
import { BAUGITTER } from '../bau/bau_boden_gitter.js';
import { NACHHER } from '../tempo/an.js';
import { BELAGREIN } from './belag_rein.js';
import { BELAGWEGREIN } from './belag_weg_rein.js';
import { BELAGSTOFF } from './belag_stoff.js';
import { GELAENDE } from './gelaende.js';
export const BELAG = (() => {
  const P = window.GRUNDSTUECK,
    L = BELAGREIN.dinge(P),
    zahl = { dinge: L.length, dreiecke: 0, ms: 0 };
  let M = null,
    ganz = null, // as it lies on the ground, all of it
    W = null;
  function lege() {
    const F = window.FORMEN && window.FORMEN.FLICK,
      fein = F && F.zellen.length ? new Set(F.zellen) : null,
      // (a level garden has a few large cells until somebody digs in it)
      R = fein && GELAENDE.raster.schritt > 2 ? { weite: GELAENDE.raster.weite, schritt: 1.5, n: GELAENDE.raster.weite / 1.5 } : GELAENDE.raster, // prettier-ignore
      G = BAUGITTER.fremd({ ...R, hoehe: GELAENDE.hoehe }, fein ? (i, j) => (fein.has(j * R.n + i) ? F.fein : 1) : undefined), // prettier-ignore
      N = BELAGREIN.netz(P, L, { gitter: G, hoehe: GELAENDE.hoehe, BODEN: BAUBODEN });
    return N;
  }
  function neu() {
    ganz = null;
    zeige();
  }
  function* schnitt(w) {
    const von = (ganz ||= lege());
    return { von, N: yield* BELAGWEGREIN.schneideS(von, w) };
  }
  function zeige(S) {
    const t0 = performance.now(),
      N = S && S.von === ganz ? S.N : BELAGWEGREIN.schneide((ganz ||= lege()), W),
      alt = M;
    if (N) {
      const g = new THREE.BufferGeometry();
      for (const [k, n] of [['position', 3], ['normal', 3], ['aBe', 4], ['aBeT', 3]]) g.setAttribute(k, new THREE.BufferAttribute(N[k], n)); // prettier-ignore
      g.setIndex(new THREE.BufferAttribute(N.index, 1));
      M = new THREE.Mesh(g, BELAGSTOFF.stoff());
      M.name = 'belag-heute';
      M.receiveShadow = true;
      M.matrixAutoUpdate = false;
      M.userData.noMerge = true;
      scene.add(M);
      zahl.dreiecke = N.index.length / 3;
    } else M = null;
    if (alt) {
      alt.removeFromParent();
      alt.geometry.dispose();
    }
    zahl.ms = Math.round(performance.now() - t0);
    markDirty(true);
  }
  if (L.length) {
    NACHHER.dann(neu);
    KERN.on('boden:geformt', ({ kasten }) => {
      if (NACHHER.los && L.some(q => BELAGREIN.trifft(q, kasten))) neu();
    });
  }
  function ohne(w, S) {
    W = w;
    if (L.length && NACHHER.los) zeige(S);
  }
  return {
    neu,
    ohne,
    schnitt,
    zahl,
    get netz() {
      return M;
    },
  };
})();
window.BELAG = BELAG;
