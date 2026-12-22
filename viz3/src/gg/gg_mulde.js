// ===================== echt-bauen gelaende: ponds and brooks while they are dug and lined (GGMULDE) =====================
// Draws what gbau/gb_mulde.js works out: a basin with a round outline and terraces, earth, fleece, liner or water in it, as a picture in
// its opening. gg/gg_loch.js takes it for every hole whose helper part carries `mulde` (the work plans of gbau/gb_gelaende_werk.js).
// Coloured anew only when the camera or the depth has changed.
//   const m = GGMULDE.netz(material, M)   → { mesh, setze(tief, voll, z), takt([x, y, z]), frei() }   (the frame of the building; three: x, z, −y)
import * as THREE from 'three';
import { GBMULDE } from '../gbau/gb_mulde.js';
export const GGMULDE = (() => {
  const R = GBMULDE;
  function netz(material, M0) {
    const M = R.bereit(M0),
      N = R.netz(M.D, 3600),
      n = N.pos.length / 2,
      P = new Float32Array(n * 3),
      U = new Float32Array(n * 3),
      C = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      P[i * 3] = N.pos[i * 2];
      P[i * 3 + 1] = 0;
      P[i * 3 + 2] = -N.pos[i * 2 + 1];
      U[i * 3 + 1] = 1;
    }
    const geo = new THREE.BufferGeometry(),
      col = new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(U, 3));
    geo.setAttribute('color', col);
    geo.setIndex(N.tri);
    const mesh = new THREE.Mesh(geo, material),
      alt = [NaN, NaN, NaN],
      T = [0, 0, 0, 0],
      f = [0, 0, 0],
      ganz = M.P[M.P.length - 1][1];
    mesh.receiveShadow = true;
    mesh.name = 'mulde';
    mesh.userData.noMerge = true;
    let cut = 0,
      neu = true;
    function setze(tief, voll = 0, z = 0) {
      const t = Math.max(0, Math.min(ganz, Math.max(M.von || 0, tief)) - voll);
      if (Math.abs(t - cut) > 1e-4) {
        cut = t;
        neu = true;
      }
      mesh.position.y = z + 0.006;
    }
    function takt(c) {
      if (!neu && Math.abs(c[0] - alt[0]) + Math.abs(c[1] - alt[1]) + Math.abs(c[2] - alt[2]) < 0.015) return false;
      neu = false;
      for (let i = 0; i < 3; i++) alt[i] = c[i];
      const h = c[2] - (mesh.position.y - 0.006);
      mesh.visible = h > 0.05 && cut > 0.005;
      if (!mesh.visible) return true;
      for (let i = 0; i < n; i++) {
        const x = N.pos[i * 2],
          y = N.pos[i * 2 + 1];
        R.farbe(M, cut, R.treffer(M, cut, c, h, x, y, T), c, h, x, y, f);
        C[i * 3] = f[0];
        C[i * 3 + 1] = f[1];
        C[i * 3 + 2] = f[2];
      }
      col.needsUpdate = true;
      return true;
    }
    return {
      mesh,
      setze,
      takt,
      frei() {
        geo.dispose();
        if (mesh.parent) mesh.parent.remove(mesh);
      },
    };
  }
  return { netz };
})();
if (typeof window !== 'undefined') window.GGMULDE = GGMULDE;
