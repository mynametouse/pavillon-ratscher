// ===================== natur-flaechen 6: the planned mounds lie on the garden's ground (GBHUEGEL3D) =====================
// A mound (gb_huegel.js) is not a thing on the lawn, it is the lawn: its heights join the ground everything asks for (KERN.ground, a provider of its own
// above the terrain) – the walker, the planned things (gb_3d.js lays them anew when a mound comes, moves or goes), the blades of the grass. Its skin
// is drawn with the very material of the garden's ground, at the same place of its picture: no edge shows, the seasons are the lawn's.
//   GBHUEGEL3D.liegt(L, on)     a thing of gb_3d.js stands (or no longer): is it a mound, its field joins the ground → true when the ground changed
//   GBHUEGEL3D.unter(it)        the ground at a thing's middle without this mound itself
//   GBHUEGEL3D.haut(p)          the skin (part { t: 'haut' }) as geometry in the group's frame, flat – drape lifts it
//   GBHUEGEL3D.lege(L, e, toSite)   … its place in the ground's picture and its normals, once it lies
//   GBHUEGEL3D.boden()          the ground's material
//   GBHUEGEL3D.LAGE             the mounds that lie: [{ id, x, y, c, s, F, R }]
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GBHUEGEL } from './gb_huegel.js';
export const GBHUEGEL3D = (() => {
  const LAGE = [],
    GSZ = 240; // the near ground's picture: 240 × 240 m round the origin (garden/env.js)
  // the ground as it is without any mound
  const flach = (x, y, z) => {
    const v = window.ROADS && ROADS.groundAt ? ROADS.groundAt(x, y, z) : 0;
    return Number.isFinite(v) ? v : 0;
  };
  function hoehe(x, y, ohne) {
    let h = 0;
    for (const m of LAGE) {
      if (m.id === ohne) continue;
      const dx = x - m.x,
        dy = y - m.y;
      if (dx > m.R || dx < -m.R || dy > m.R || dy < -m.R) continue;
      const v = m.F.hoehe(dx * m.c + dy * m.s, -dx * m.s + dy * m.c);
      if (v > h) h = v; // (two mounds run into one another: the higher one shows)
    }
    return h;
  }
  KERN.provide(
    'ground',
    (x, y, z) => {
      if (!LAGE.length) return undefined;
      const h = hoehe(x, y);
      return h > 0 ? flach(x, y, z) + h : undefined;
    },
    12
  );
  const unter = it => flach(it.x, it.y) + hoehe(it.x, it.y, it.id);
  function liegt(L, on) {
    if (L.it.typ !== 'huegel-frei') return false;
    const it = L.it,
      i = LAGE.findIndex(m => m.id === it.id),
      war = i >= 0 ? LAGE[i] : null;
    if (!on) {
      if (war) LAGE.splice(i, 1);
      if (war) halme();
      return !!war;
    }
    const a = (it.az * Math.PI) / 180,
      F = GBHUEGEL.feld(L.B.o.f, L.B.o.h),
      m = {
        id: it.id,
        x: it.x,
        y: it.y,
        c: Math.sin(a),
        s: Math.cos(a),
        F,
        R: Math.hypot(L.B.foot.hx, L.B.foot.hy) + 0.5,
      };
    if (war && war.x === m.x && war.y === m.y && war.c === m.c && war.s === m.s && war.F === F) return false;
    if (war) LAGE[i] = m;
    else LAGE.push(m);
    halme();
    return true;
  }
  // the blades of the lawn remember the ground's heights: they ask again
  function halme() {
    const H = window.BWHALM;
    if (H && H.z && H.z.clear) {
      H.z.clear();
      if (H.update) H.update(true);
    }
  }
  let BODEN = null;
  function boden() {
    if (!BODEN)
      scene.traverse(o => {
        const p = o.isMesh && o.geometry && o.geometry.parameters;
        if (!BODEN && p && p.width === GSZ && p.height === GSZ) BODEN = o.material;
      });
    return BODEN;
  }
  function haut(p) {
    const n = p.pos.length / 2,
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) {
      pos[i * 3] = p.pos[i * 2];
      pos[i * 3 + 1] = p.z || 0;
      pos[i * 3 + 2] = -p.pos[i * 2 + 1];
      nor[i * 3 + 1] = 1;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(p.tri) : new Uint16Array(p.tri), 1));
    return g;
  }
  function lege(L, e, toSite) {
    const uv = e.g.attributes.uv,
      nor = e.g.attributes.normal,
      b = e.base,
      r = L.r,
      E = 0.12;
    for (let i = 0; i < uv.count; i++) {
      const [x, y] = toSite(r, b[i * 3], -b[i * 3 + 2]);
      uv.setXY(i, x / GSZ + 0.5, y / GSZ + 0.5);
      // the slope there, turned into the thing's own frame
      const gx = (hoehe(x + E, y) - hoehe(x - E, y)) / (2 * E),
        gy = (hoehe(x, y + E) - hoehe(x, y - E)) / (2 * E),
        l = Math.hypot(gx, gy, 1);
      nor.setXYZ(i, -(gx * r.c + gy * r.s) / l, 1 / l, (-gx * r.s + gy * r.c) / l);
    }
    uv.needsUpdate = nor.needsUpdate = true;
  }
  return { LAGE, liegt, unter, haut, lege, boden, hoehe, flach };
})();
window.GBHUEGEL3D = GBHUEGEL3D;
