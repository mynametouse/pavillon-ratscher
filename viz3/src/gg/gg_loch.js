// ===================== echt-bauen: holes in the ground for the building show (GGLOCH) =====================
// Draws what gg/gg_loch_rein.js works out: the inside of every hole as a flat picture in its opening, anew whenever the camera or a hole
// has moved. One mesh for all holes of a building; nothing is made in a frame.
//   const F = GGLOCH.feld(material)   material: a lit one with vertex colours (GGLOCH.MAT as the options for core/assets.js plain)
//   F.g                               its group, in the frame of the building like the parts (three: x, z, −y)
//   F.setze(id, { x0, x1, y0, y1, z, tief, voll, stoff })   F.weg(id)   F.leer()
//                                     mulde: { D, P, stoff … } a basin with a shaped bottom instead of a box (gbau/gb_mulde.js; echt-bauen gelaende)
//   F.takt([x, y, z])                 the camera in the building's frame → true when the picture changed     F.frei()
import * as THREE from 'three';
import { GGLOCHREIN } from './gg_loch_rein.js';
import { GGMULDE } from './gg_mulde.js'; // echt-bauen gelaende
export const GGLOCH = (() => {
  const MAT = { vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.75 };
  const lin = hex => new THREE.Color(hex).toArray(),
    FARBE = { humus: lin(0x4b3725), lehm: lin(0x8b6c4b), beton: lin(0xa7a59f), schotter: lin(0x8f8a80) },
    // the four walls catch the light differently, the bottom lies level
    WAND = [0.92, 0.7, 0.8, 0.62, 1];
  function feld(material, max = 6000) {
    const geo = new THREE.BufferGeometry(),
      pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage),
      nor = new Float32Array(max * 3),
      col = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < max; i++) nor[i * 3 + 1] = 1;
    geo.setAttribute('position', pos);
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', col);
    geo.setDrawRange(0, 0);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
    const mesh = new THREE.Mesh(geo, material),
      g = new THREE.Group(),
      M = new Map(),
      MU = new Map(), // echt-bauen gelaende: the basins, each its own mesh
      alt = [NaN, NaN, NaN];
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.name = 'loch';
    mesh.userData.noMerge = true;
    g.add(mesh);
    let neu = true;
    // echt-bauen gelaende
    const muWeg = id => {
      const m = MU.get(id);
      if (m) m.frei();
      return MU.delete(id);
    };
    function setze(id, L) {
      if (L.mulde) {
        if (!MU.has(id)) {
          MU.set(id, GGMULDE.netz(material, L.mulde));
          g.add(MU.get(id).mesh);
        }
        return MU.get(id).setze(L.tief, L.voll || 0, L.z || 0);
      }
      const a = M.get(id);
      if (
        a &&
        a.tief === L.tief &&
        a.voll === (L.voll || 0) &&
        a.x0 === L.x0 &&
        a.x1 === L.x1 &&
        a.y0 === L.y0 &&
        a.y1 === L.y1 &&
        a.z === (L.z || 0) &&
        a.stoff === (L.stoff || null)
      )
        return;
      M.set(id, {
        x0: L.x0,
        x1: L.x1,
        y0: L.y0,
        y1: L.y1,
        z: L.z || 0,
        tief: L.tief,
        voll: L.voll || 0,
        stoff: L.stoff || null,
      });
      neu = true;
    }
    const weg = id => {
        if (muWeg(id)) return;
        if (M.delete(id)) neu = true;
      },
      leer = () => {
        for (const id of [...MU.keys()]) muWeg(id);
        if (M.size) neu = true;
        M.clear();
      };
    function takt(c) {
      for (const m of MU.values()) m.takt(c); // echt-bauen gelaende
      if (!neu && Math.abs(c[0] - alt[0]) + Math.abs(c[1] - alt[1]) + Math.abs(c[2] - alt[2]) < 0.002) return false;
      neu = false;
      alt[0] = c[0];
      alt[1] = c[1];
      alt[2] = c[2];
      let n = 0;
      const P = pos.array,
        C = col.array;
      for (const L of M.values()) {
        const eng = 0.55 * Math.min(L.x1 - L.x0, L.y1 - L.y0);
        for (const s of GGLOCHREIN.sicht(L, c)) {
          const f = FARBE[s.stoff] || FARBE.lehm,
            w = WAND[s.wand];
          for (let i = 1; i + 1 < s.p.length && n + 3 <= max; i++)
            for (const q of [s.p[0], s.p[i], s.p[i + 1]]) {
              // the deeper and the narrower, the less sky gets in
              const hell = w * (0.16 + 0.84 / (1 + Math.pow(q[2] / (eng + 0.12), 1.4)));
              P[n * 3] = q[0];
              P[n * 3 + 1] = L.z + 0.006;
              P[n * 3 + 2] = -q[1];
              C[n * 3] = f[0] * hell;
              C[n * 3 + 1] = f[1] * hell;
              C[n * 3 + 2] = f[2] * hell;
              n++;
            }
        }
      }
      geo.setDrawRange(0, n);
      pos.needsUpdate = col.needsUpdate = true;
      mesh.visible = n > 0;
      return true;
    }
    function frei() {
      for (const id of [...MU.keys()]) muWeg(id); // echt-bauen gelaende
      geo.dispose();
      if (g.parent) g.parent.remove(g);
      M.clear();
    }
    return { g, setze, weg, leer, takt, frei };
  }
  return { feld, MAT };
})();
if (typeof window !== 'undefined') window.GGLOCH = GGLOCH;
