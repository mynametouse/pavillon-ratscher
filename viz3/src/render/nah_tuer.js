// ===================== natur-nah 6: what holds a door – straps, pins, bolts, the bar's feet (NAHTUER) =====================
// A leaf of core/geo.js is a board with a bar in front of it: from half a metre it hung on nothing. This puts on what a joiner screws on: two long
// straps that taper to a round end, three bolts each, their knuckle on the pin at the hinge side; a sliding bolt on the room's side; two feet that
// carry the bar and a plate with a keyhole behind it. A glazed leaf gets three barrels instead of the straps. One small mesh a door in the black
// steel the bar already has (no new program), a child of the leaf: it swings with it. render/nah.js puts it on when one comes near and takes it off.
//   NAHTUER.beschlag(D) → Mesh | null    D: a door of core/geo.js (group, w, z, z1, sign)
//   NAHTUER.warm()                       once while loading
// What goes where: GBNAH.tuer (gbau/gb_nah.js, pure).
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAT } from '../core/mats.js';
import { GBNAH } from '../gbau/gb_nah.js';
export const NAHTUER = (() => {
  function form(p) {
    if (p.t === 'platte') {
      const g = new THREE.BoxGeometry(p.h[0] * 2, p.h[1] * 2, p.h[2] * 2);
      return g.translate(...p.c);
    }
    if (p.t === 'zyl') {
      const g = new THREE.CylinderGeometry(p.r1 || p.r, p.r2 || p.r, p.l, p.r > 0.007 ? 12 : 8);
      if (p.ax === 'x') g.rotateZ(Math.PI / 2);
      if (p.ax === 'z') g.rotateX(Math.PI / 2);
      return g.translate(...p.c);
    }
    // the strap: broad at the knuckle, tapering, its end a round leaf
    const S = new THREE.Shape(),
      { l, b0, b1 } = p,
      r = b1 * 1.75;
    S.moveTo(0, -b0);
    S.lineTo(l - r * 2.1, -b1);
    S.absarc(l - r, 0, r, -Math.PI * 0.72, Math.PI * 0.72, false);
    S.lineTo(l - r * 2.1, b1);
    S.lineTo(0, b0);
    S.closePath();
    const g = new THREE.ExtrudeGeometry(S, {
      depth: p.d,
      bevelEnabled: true,
      bevelThickness: 0.0009,
      bevelSize: 0.0009,
      bevelSegments: 1,
      curveSegments: 7,
    });
    return g.translate(0, p.y, p.s > 0 ? p.z : p.z - p.d);
  }
  // all of a leaf's fittings as one geometry, or null when it is too small to carry any
  function alles(w, h, sign, glas) {
    const T = GBNAH.tuer(w, h, sign, glas);
    if (!T.length) return null;
    const G = T.map(p => {
        const g = form(p),
          q = g.index ? g.toNonIndexed() : g;
        if (q !== g) g.dispose();
        return q;
      }),
      g = BufferGeometryUtils.mergeGeometries(G, false);
    for (const q of G) q.dispose();
    return g;
  }
  // once while the page loads: the first one takes the engine a while, and that must not be when somebody walks up to a door
  function warm() {
    const g = alles(0.85, 1.95, 1, false);
    if (g) g.dispose();
  }
  function beschlag(D) {
    if (!D || D.kind !== 'hinge' || !D.group || D.label === 'Tor') return null;
    let glas = false;
    for (const o of D.group.children) if (o.isMesh && o.material === MAT.glass) glas = true;
    const g = alles(D.w, D.z1 - D.z, D.sign, glas);
    if (!g) return null;
    const me = new THREE.Mesh(g, MAT.blacksteel);
    me.name = 'nah:tuer';
    me.castShadow = false;
    me.receiveShadow = true;
    me.userData.door = D.key;
    me.userData.noMerge = true;
    me.visible = false;
    D.group.add(me);
    return me;
  }
  return { beschlag, warm };
})();
