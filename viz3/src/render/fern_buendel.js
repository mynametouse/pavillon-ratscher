// ===================== garten-buendel-fern (16.12.2026): the parts of each door and of the band saw's head merged per material (FERNBUENDEL) =====================
// render/zmerge.js never merges a door (its group turns or slides as one) nor the head of the band saw (garden/workshop.js WORKS.noMerge: it
// runs along the track, its saw unit goes up and down, the hubs turn): in the Vogelblick of „Garten gestalten“ 66 calls were door parts and 36
// the saw. Here, once at load right after zmerge, the meshes that hang directly under one and the same group of a door (its leaf, a pane's
// frame, …) or of the saw's head and saw unit are merged per material, shadow, draw order, phase, variant and visibility into one mesh in
// that group's own frame – it moves with the group as the parts did (core/geo.js hingeDoor/slideDoor/flapDoor turn or slide the door's group,
// game/walkable.js poseDoor). The merged mesh keeps the material object (never a clone: the seasons and the rebuild change the shared one)
// and carries userData.door (a click opens the door, game/input.js), ph/phEnd (phases, game/walkable.js applyVisibility) and var (variants).
// Not merged: machines (DOORS kind 'machine'), what is marked noMerge, glb or item, skinned, instanced or morphing meshes, meshes with
// children or attributes other than position/normal/uv, the saw's turning hubs (SAW.wheels), and every bucket of one mesh only.
// userData.fernR: the radius of the merged mesh's largest piece – CULL (core/assets.js scan) and FERN take the merged mesh as small as
// that, so a bucket of handles and hinges spread over a leaf is left out from as far as each of them was before.
// ?nobuendelfern: nothing merged (as before).
import * as THREE from 'three';
import { WORKS } from '../garden/workshop.js';

export const FERNBUENDEL = (() => {
  const on = !/[?&]nobuendelfern\b/.test(location.search);
  const R = { on, gruppen: 0, vorher: 0, nachher: 0, tueren: 0, saege: 0, ms: 0 };
  const ATT = new Set(['position', 'normal', 'uv']);
  const BR = THREE.Object3D.prototype.onBeforeRender;
  const geht = (o, skip) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || skip.has(o) || o.children.length) return false;
    const u = o.userData,
      g = o.geometry;
    if (u.noMerge || u.glb || u.item || u.merged || o.morphTargetInfluences || o.onBeforeRender !== BR) return false;
    if (!g || !g.attributes.position || !g.attributes.normal || !g.attributes.uv) return false;
    if (Object.keys(g.morphAttributes || {}).length) return false;
    for (const k of Object.keys(g.attributes)) if (!ATT.has(k)) return false;
    if (o.layers.mask !== 1 || o.frustumCulled === false) return false;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (Array.isArray(o.material) && !g.groups.length) return false;
    return ms.every(m => !!m);
  };
  // the direct mesh children of p merged per bucket; returns how many meshes were there and how many are there now
  function buendle(p, skip, door) {
    const B = new Map();
    for (const o of p.children) {
      if (!geht(o, skip)) continue;
      const ms = Array.isArray(o.material) ? o.material : [o.material],
        gs = Array.isArray(o.material) ? o.geometry.groups : [{ start: 0, count: Infinity, materialIndex: 0 }],
        u = o.userData;
      for (const gr of gs) {
        const m = ms[gr.materialIndex];
        if (!m) continue;
        const key = [
          m.uuid,
          o.castShadow ? 'c' : 'n',
          o.receiveShadow ? 'r' : 'n',
          o.renderOrder || 0,
          u.ph ?? '',
          u.phEnd ?? '',
          u.var || '',
          o.visible ? 1 : 0,
          u.door || door || '',
        ].join('|');
        if (!B.has(key)) B.set(key, { m, o0: o, parts: [], meshes: new Set() });
        const b = B.get(key);
        b.parts.push({ o, gr });
        b.meshes.add(o);
      }
    }
    // a mesh goes only when every part of it lands in a bucket of two meshes or more
    const away = new Set();
    for (const b of B.values()) if (b.meshes.size >= 2) for (const o of b.meshes) away.add(o);
    for (const b of B.values()) if (b.meshes.size < 2) for (const o of b.meshes) away.delete(o);
    if (!away.size) return [0, 0];
    const flat = new Map();
    const geoOf = o => {
      if (!flat.has(o)) {
        if (o.matrixAutoUpdate) o.updateMatrix();
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(o.matrix);
        flat.set(o, g);
      }
      return flat.get(o);
    };
    let made = 0;
    for (const b of B.values()) {
      const parts = b.parts.filter(q => away.has(q.o));
      if (!parts.length) continue;
      const P = [],
        N = [],
        U = [];
      let teilR = 0; // the largest piece's radius: render/fern.js and CULL see the merged mesh as small as its largest piece
      for (const { o, gr } of parts) {
        const g = geoOf(o),
          n = g.attributes.position.count,
          s = Math.max(0, gr.start | 0),
          e = Math.min(n, gr.count === Infinity ? n : s + gr.count);
        P.push(g.attributes.position.array.subarray(s * 3, e * 3));
        N.push(g.attributes.normal.array.subarray(s * 3, e * 3));
        U.push(g.attributes.uv.array.subarray(s * 2, e * 2));
        if (!g.boundingSphere) g.computeBoundingSphere();
        teilR = Math.max(teilR, g.boundingSphere ? g.boundingSphere.radius : Infinity);
      }
      const cat = (L, k) => {
        const out = new Float32Array(L.reduce((a, x) => a + x.length, 0));
        let i = 0;
        for (const x of L) {
          out.set(x, i);
          i += x.length;
        }
        return new THREE.BufferAttribute(out, k);
      };
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', cat(P, 3));
      g.setAttribute('normal', cat(N, 3));
      g.setAttribute('uv', cat(U, 2));
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const o0 = b.o0,
        me = new THREE.Mesh(g, b.m);
      me.castShadow = o0.castShadow;
      me.receiveShadow = o0.receiveShadow;
      me.renderOrder = o0.renderOrder || 0;
      me.visible = o0.visible;
      me.matrixAutoUpdate = false;
      me.userData.merged = true;
      me.userData.fernBuendel = true;
      if (Number.isFinite(teilR) && teilR > 0) me.userData.fernR = teilR;
      const u = o0.userData;
      if (u.door || door) me.userData.door = u.door || door;
      if (u.ph !== undefined) me.userData.ph = u.ph;
      if (u.phEnd !== undefined) me.userData.phEnd = u.phEnd;
      if (u.var) me.userData.var = u.var;
      p.add(me);
      made++;
    }
    for (const o of away) p.remove(o);
    return [away.size, made];
  }
  // every group under root (root too): its direct mesh children merged
  function baum(root, skip, door) {
    const gs = [];
    root.traverse(o => {
      if (!o.isMesh) gs.push(o);
    });
    let a = 0,
      b = 0;
    for (const g of gs) {
      const [x, y] = buendle(g, skip, door);
      a += x;
      b += y;
      if (x) R.gruppen++;
    }
    return [a, b];
  }
  if (on) {
    const t0 = performance.now();
    try {
      const skip = new Set();
      // the doors of today (planned things are built later, by gbau/gb_3d.js – not here)
      for (const [k, d] of Object.entries(window.DOORS || {})) {
        if (!d || !d.group || d.kind === 'machine' || d.gbau) continue;
        d.group.updateMatrixWorld(true);
        const [a, b] = baum(d.group, skip, k);
        R.vorher += a;
        R.nachher += b;
        if (a) R.tueren++;
      }
      // the band saw's head and saw unit (they move as a whole; the hubs turn on their own)
      const m = WORKS && WORKS.machines && WORKS.machines.find(q => q.key === 'saw'),
        S = m && m.state;
      if (S && S.head) {
        for (const w of S.wheels || []) skip.add(w);
        for (const g of [S.head, S.unit].filter(Boolean)) {
          const [a, b] = buendle(g, skip, null);
          R.vorher += a;
          R.nachher += b;
          R.saege += a - b;
          if (a) R.gruppen++;
        }
      }
    } catch (e) {
      console.warn('FERNBUENDEL', e);
    }
    R.ms = +(performance.now() - t0).toFixed(1);
  }
  return R;
})();
window.FERNBUENDEL = FERNBUENDEL;
