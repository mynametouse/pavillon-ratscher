// ===================== natur-flaechen 11: meadows, free beds, pond plants on the ground (GBWIESE3D) =====================
// What gb_bausatz.js puts together from its pieces as three.js geometry, and how it is laid on the ground: a plant stands where its foot stands, all its
// corners are lifted by the same height – one question to the ground per plant instead of one per corner.
//   GBWIESE3D.geo(p)                  a part { t: 'bausatz' | 'gruen', liste, fein, schnitt } in the state of today (GBKARTEN.doy)
//   GBWIESE3D.lege(L, e, hoehe)       lays it; hoehe(x, y): the height above the group for a place in the thing's frame → false: not one of these
//   GBWIESE3D.S                       { teile, tris, ms } what was built last
import * as THREE from 'three';
import { GBBAUSATZ } from './gb_bausatz.js';
import { GBKARTEN } from './gb_karten.js';
export const GBWIESE3D = (() => {
  const S = { teile: 0, tris: 0, ms: 0 };
  function geo(p) {
    const t0 = performance.now(),
      n = GBBAUSATZ.netz(p.liste, { tag: p.tag ?? GBKARTEN.doy(), fein: p.fein ?? 1, schnitt: p.schnitt }),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(n.uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(n.col, 4));
    g.setAttribute('wind', new THREE.BufferAttribute(n.wind, 1));
    g.setIndex(new THREE.BufferAttribute(n.idx, 1));
    g.userData.stiele = n.stiele;
    S.teile++;
    S.tris = n.n;
    S.ms = +(performance.now() - t0).toFixed(1);
    return g;
  }
  function lege(L, e, hoehe) {
    const T = e.g.userData.stiele;
    if (!T) return false;
    const p = e.g.attributes.position,
      P = p.array,
      b = e.base;
    for (let i = 0; i < T.length; i += 4) {
      const h = hoehe(T[i + 2], T[i + 3]);
      for (let j = T[i] * 3 + 1, m = (T[i] + T[i + 1]) * 3; j < m; j += 3) P[j] = b[j] + h;
    }
    p.needsUpdate = true;
    e.g.computeBoundingSphere();
    return true;
  }
  return { S, geo, lege };
})();
window.GBWIESE3D = GBWIESE3D;
