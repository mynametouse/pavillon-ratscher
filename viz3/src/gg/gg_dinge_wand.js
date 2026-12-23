// ===================== natur-aussen: what hangs on a house outside (GGWAND) =====================
// Falko, 23.12.2026: „auch Beleuchtung, ob jetzt an den Gebäuden, … auf den Wiesen“. A lamp, a wreath: something with its back to a wall. Outside a house it
// takes hold of the wall under the pointer – of the houses of today and of the planned ones, at the height one points to –, its front looking away from it.
//   GGWAND.unter(rc, d)   rc a THREE.Raycaster, d a thing with wand and hoch → [x, y, z of its foot] in site metres with .wand = { az, z, tief }, or null
//   GGWAND.haengt(d)      does this thing belong on a wall outside
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { bldRects, BUILD, inRect } from '../core/geo.js';
import { GB3D } from '../gbau/gb_3d.js';
export const GGWAND = (() => {
  const haengt = d => !!(d && d.wand && d.hoch && d.neu && Array.isArray(d.passt) && d.passt.includes('draussen'));
  const da = o => {
    for (let q = o; q; q = q.parent) if (!q.visible) return false;
    return true;
  };
  // the houses a ray passes on its first 26 metres: what to look at more closely
  function haeuser(rc) {
    const o = rc.ray.origin,
      d = rc.ray.direction,
      L = [];
    const nah = r => {
      for (let t = 0.5; t < 26; t += 0.6) if (inRect(r, o.x + d.x * t, -(o.z + d.z * t), 0.5)) return true;
      return false;
    };
    for (const B of Object.values(BUILD))
      if (B && B.root && !B.weg && da(B.root) && bldRects(B).some(nah)) L.push(B.root);
    // the tin garage that stands on the slab today is none of them: a group of its own (garden/garage.js)
    const G = (window.PHASE | 0) < 1 && window.GRASS && GRASS.platz ? GRASS.platz() : null,
      A = G && nah(G) ? scene.getObjectByName('garage-alt') : null;
    if (A && da(A)) L.push(A);
    for (const l of GB3D.LIVE.values()) {
      const I = l.B.innen;
      if (!I || !I.raum || !I.raum.tuer || !l.group.visible) continue;
      const f = l.B.foot;
      if (nah({ c: [l.it.x, l.it.y], az: l.it.az, hx: f.hx, hy: f.hy })) L.push(l.group);
    }
    return L;
  }
  const N = new THREE.Vector3(),
    M = new THREE.Matrix3();
  function unter(rc, d) {
    const L = haeuser(rc);
    if (!L.length) return null;
    const H = [],
      weit = rc.far;
    rc.far = 26;
    for (const g of L)
      g.traverse(o => {
        if (o.isMesh && o.geometry && da(o) && !o.userData.schein && o.name !== 'gg-schein')
          rc.intersectObject(o, false, H);
      });
    rc.far = weit;
    H.sort((a, b) => a.distance - b.distance);
    const h = H.find(q => q.face);
    if (!h) return null;
    N.copy(h.face.normal).applyNormalMatrix(M.getNormalMatrix(h.object.matrixWorld)).normalize();
    // the first thing hit must be a wall (upright), seen from outside
    if (Math.abs(N.y) > 0.35) return null;
    if (N.dot(rc.ray.direction) > 0) N.negate();
    const n = Math.hypot(N.x, N.z) || 1,
      nx = N.x / n,
      ny = -N.z / n,
      x = h.point.x,
      y = -h.point.z,
      boden = KERN.ground ? KERN.ground(x + nx * 0.5, y + ny * 0.5) || 0 : 0,
      hoch = d.mass[1],
      z = Math.max(boden + 0.15, h.point.y - hoch * 0.55),
      tief = d.mass[2] / 2 + 0.004,
      p = [x + nx * tief, y + ny * tief, z];
    p.wand = {
      az: ((((Math.atan2(nx, ny) * 180) / Math.PI + 90) % 360) + 360) % 360,
      z: z - (KERN.ground ? KERN.ground(p[0], p[1]) || 0 : 0),
    };
    return p;
  }
  return { haengt, unter };
})();
window.GGWAND = GGWAND;
