// ===================== feat/garten-modelle: the things of the garden mode's library (GGDINGE) =====================
// Furniture and small things to furnish the planned buildings and the garden with (stage C of „Garten gestalten“): each a free glTF
// model (CC0, loaded when first used through core/assets.js loadModel) or a thing built here. GGDINGE.bau(id, cb) hands out a
// THREE.Group in metres with the origin at the base centre and the front to +y (the frame of a building in gbau/gb_bau.js; three: X = x,
// Y = up, Z = −y) – place it like a building: group.position.copy(V(x, y, z)); group.rotation.y = (-(az - 90) * Math.PI) / 180.
// Nothing happens before the first bau(): no fetch, no geometry. A thing is made once (the prototype) and every bau() gets a copy that
// shares its geometry and materials – nothing to dispose per copy but a lamp's own glowing material (GGDINGE.weg does it).
// Data: gg/gg_dinge_daten.js. Sources and licences of the models: viz3/extra/garten-modelle/QUELLEN.md.
import * as THREE from 'three';
import { loadModel, markDirty, MODELS, patchSV } from '../core/assets.js';
import { GGDATEN } from './gg_dinge_daten.js';

export const GGDINGE = (() => {
  const D = GGDATEN,
    rad = d => (d * Math.PI) / 180;
  const S = { geladen: 0, gebaut: 0, kopien: 0, fehlt: 0 }; // counted for the tests and the feature doc
  const PROTO = new Map(); // id → { g: Group | null, wait: [cb] | null, tris, tex }
  // ---- a model or a built group into the thing's frame: turned, scaled, leaning, the base centre (or the top, for a hanging thing) at
  // the origin; its meshes directly in the group ----
  function stelle(d, inner) {
    const dreh = new THREE.Group(),
      lehn = new THREE.Group(),
      g = new THREE.Group();
    dreh.add(inner);
    dreh.rotation.y = rad(d.modell ? (d.dreh ?? 180) : 0);
    dreh.scale.setScalar(d.skal || 1);
    lehn.add(dreh);
    if (d.lehnt) lehn.rotation.x = rad(d.lehnt);
    g.add(lehn);
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(lehn, true);
    lehn.position.set(-(box.min.x + box.max.x) / 2, d.decke ? -box.max.y : -box.min.y, -(box.min.z + box.max.z) / 2);
    g.updateMatrixWorld(true);
    const meshes = [];
    g.traverse(o => {
      if (o.isMesh) meshes.push(o);
    });
    for (const m of meshes) g.attach(m);
    g.remove(lehn);
    const sz = box.getSize(new THREE.Vector3()),
      big = Math.max(sz.x, sz.y, sz.z) >= 0.3;
    let tris = 0;
    const tex = new Set();
    for (const m of meshes) {
      m.castShadow = big;
      m.receiveShadow = true;
      m.userData.noMerge = true;
      m.userData.ding = d.id;
      const ge = m.geometry;
      tris += (ge.index ? ge.index.count : ge.attributes.position.count) / 3;
      for (const mt of Array.isArray(m.material) ? m.material : [m.material]) {
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'])
          if (mt[k]) tex.add(mt[k].uuid);
        const nm = mt.name || '';
        // a lamp: what glows and what is only there when it burns (data: leucht, flamme – parts of a material's name). The glowing
        // part gets a material of its own, dark until the lamp is switched on (the model's own may glow all the time)
        if (d.leucht && nm.includes(d.leucht) && !Array.isArray(m.material)) {
          m.userData.leucht = true;
          m.material = dunkel(mt);
        }
        if (d.flamme && nm.includes(d.flamme)) {
          m.userData.flamme = true;
          m.visible = false;
          m.castShadow = false;
        }
      }
    }
    g.name = 'ding:' + d.id;
    g.userData.ding = d.id;
    g.userData.mass = [+sz.x.toFixed(3), +sz.y.toFixed(3), +sz.z.toFixed(3)];
    return { g, tris: Math.round(tris), tex: tex.size, meshes: meshes.length };
  }
  // a copy of a material that compiles to the same shader program (as garden/garten_kit.js twin), its glow switched off
  function dunkel(mt) {
    const c = mt.clone();
    delete c.userData.svPatched;
    patchSV(c);
    c.emissive.setHex(0x000000);
    c.emissiveIntensity = 0;
    return c;
  }
  function kopie(P, o) {
    const g = P.g.clone(true);
    if (o && o.schatten === false)
      g.traverse(m => {
        if (m.isMesh) m.castShadow = false;
      });
    S.kopien++;
    return g;
  }
  // ---- bau(id, cb, o): cb(group | null). o.schatten false: the thing stands under a roof and casts no shadow of the sun ----
  function bau(id, cb, o) {
    const d = D.byId.get(id);
    if (!d || (d.modell && !MODELS[d.modell])) {
      S.fehlt++;
      cb(null);
      return;
    }
    let P = PROTO.get(id);
    if (P && P.g) {
      cb(kopie(P, o));
      return;
    }
    if (P) {
      P.wait.push([cb, o]);
      return;
    }
    P = { g: null, wait: [[cb, o]], tris: 0, tex: 0, meshes: 0 };
    PROTO.set(id, P);
    const done = inner => {
      const w = P.wait;
      P.wait = null;
      if (!inner) {
        PROTO.delete(id);
        S.fehlt++;
        for (const [f] of w) f(null);
        return;
      }
      Object.assign(P, stelle(d, inner));
      for (const [f, oo] of w) f(kopie(P, oo));
      markDirty(true);
    };
    S.geladen++;
    loadModel(d.modell, done);
  }
  // ---- a lamp on or off: the glowing part gets its own material (same shader program), a flame shows only while it burns ----
  function licht(g, an) {
    const d = D.byId.get(g.userData.ding),
      n = d && (d.nutzen || []).find(q => q.art === 'licht');
    g.traverse(m => {
      if (!m.isMesh) return;
      if (m.userData.flamme) m.visible = !!an;
      if (m.userData.leucht) {
        if (!m.userData.eigen) {
          m.material = dunkel(m.material);
          m.userData.eigen = true;
        }
        m.material.emissive.setHex(an ? (n && n.farbe) || 0xffd9a0 : 0x000000);
        m.material.emissiveIntensity = an ? 1.4 : 0;
      }
    });
    g.userData.an = !!an;
    markDirty();
    return !!an;
  }
  // ---- a copy leaves: out of its parent, its own material freed (geometry and the other materials belong to the prototype) ----
  function weg(g) {
    if (!g) return;
    g.traverse(m => {
      if (m.isMesh && m.userData.eigen) m.material.dispose();
    });
    if (g.parent) g.parent.remove(g);
    markDirty(true);
  }
  // where a use of a placed thing is in the garden: pose { x, y, z, az } as a building's (az: compass direction of the local x axis)
  // → { x, y, z, eye, yaw } in site metres and compass degrees (PLAY.sit takes x, y, eye, yaw)
  function platz(id, i, pose) {
    const d = D.byId.get(id),
      n = d && (d.nutzen || [])[i];
    if (!n || !n.at) return null;
    const a = rad(pose.az || 0),
      c = Math.sin(a),
      s = Math.cos(a),
      z0 = pose.z || 0;
    return {
      art: n.art,
      x: pose.x + n.at[0] * c - n.at[1] * s,
      y: pose.y + n.at[0] * s + n.at[1] * c,
      z: z0 + (n.at[2] || 0),
      eye: n.eye !== undefined ? z0 + n.eye : undefined,
      yaw: n.yaw !== undefined ? ((((pose.az || 0) - 90 + n.yaw) % 360) + 360) % 360 : undefined,
    };
  }
  const info = id => {
    const P = PROTO.get(id);
    return P && P.g ? { tris: P.tris, tex: P.tex, meshes: P.meshes, mass: P.g.userData.mass.slice() } : null;
  };
  return {
    liste: D.DINGE,
    kat: D.KAT,
    finde: id => D.byId.get(id) || null,
    nach: D.nach,
    zeile: D.zeile,
    bau,
    licht,
    weg,
    platz,
    info,
    S,
  };
})();
window.GGDINGE = GGDINGE;
