// ===================== garten-umbau (V20z): a building of today rebuilt in a draft – applied to its model (GBUMBAU) =====================
// A draft may give a building of today a new coat of paint and a new roof covering (gbau/gb_umbau_rein.js: the format and what it
// costs). Here the model takes it. The buildings of today are built by their own modules (garden/bungalow.js …) into merged meshes, one
// per material; what is façade and what is roof covering is found on the model itself, once per building:
//   the façade         the boards outside: among the meshes that cast a shadow and are mostly upright faces (60 % of their area), made
//                      of boards or larch, the one with the largest wall area – and those of the same boards (the workshop's gables)
//   the roof covering  among the meshes that are mostly faces looking up or down (80 %) and lie above 1.5 m, the one whose upward
//                      faces lie highest (the covering lies on the boarding) – and those of the same material
// A new coat of paint is the catalogue's own board material in that finish (GB3D.mat 'fassV' | 'fassH': the boards keep their
// direction), a new covering the catalogue's roofing (GB3D.mat 'dach_…') on a copy of the geometry whose texture coordinates are laid
// anew in metres – u along the eaves, v up the slope –, as the catalogue's roofs have them. Nothing is thrown away: taken back, mesh
// by mesh the material and the geometry as built return.
//   GBUMBAU.setze(u)        apply a draft's { [key]: { farbe?, dach? } } (idempotent; gbau/gb_bestand.js with every change) → changed
//   GBUMBAU.fakten(key)     { fassade, dachfl: m², neig: the roof's mean pitch (°), kannFarbe, kannDach, farbe, dach: applied now } | null
//   GBUMBAU.aend(key)       { farbe?, dach? } applied now, or null
import * as THREE from 'three';
import { BUILD } from '../core/geo.js';
import { markDirty } from '../core/assets.js';
import { GB3D } from './gb_3d.js';
import { GBUMBAUREIN } from './gb_umbau_rein.js';
export const GBUMBAU = (() => {
  const { KEYS, norm } = GBUMBAUREIN;
  const TEILE = new Map(), // key → what was found { ph, fass: [mesh …], dach: [mesh …], senk, fassade, dachfl, neig }
    AKT = {}, // key → { farbe?, dach? } applied now
    ALT = new Map(), // mesh → { m, g }: its material and geometry as built
    DGEO = new WeakMap(); // geometry as built → its copy with the covering's texture coordinates
  const r1 = v => Math.round(v * 10) / 10;
  const A = new THREE.Vector3(),
    B2 = new THREE.Vector3(),
    C = new THREE.Vector3(),
    N = new THREE.Vector3();
  // a mesh's faces by where they look: upright (wand), up (auf, with their mean height zAuf and mean steepness), down (ab)
  function messen(o, y0) {
    const g = o.geometry,
      pos = g.attributes.position,
      idx = g.index,
      n = idx ? idx.count : pos.count,
      s = { o, wand: 0, auf: 0, ab: 0, zAuf: 0, cosAuf: 0, zmin: Infinity };
    let zs = 0,
      cs = 0;
    for (let i = 0; i + 2 < n; i += 3) {
      A.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
      B2.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
      C.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
      const my = (A.y + B2.y + C.y) / 3 - y0;
      s.zmin = Math.min(s.zmin, A.y - y0, B2.y - y0, C.y - y0);
      N.crossVectors(B2.sub(A), C.sub(A));
      const ar = N.length() / 2;
      if (ar < 1e-9) continue;
      const ny = N.y / (ar * 2);
      if (Math.abs(ny) < 0.3) s.wand += ar;
      else if (ny > 0) {
        s.auf += ar;
        zs += ar * my;
        cs += ar * ny;
      } else s.ab += ar;
    }
    if (s.auf > 0) {
      s.zAuf = zs / s.auf;
      s.cosAuf = cs / s.auf;
    }
    return s;
  }
  const zurueckMesh = o => {
    const a = ALT.get(o);
    if (!a) return;
    o.material = a.m;
    o.geometry = a.g;
  };
  function teile(k) {
    const B = BUILD[k];
    if (!B || !KEYS.includes(k)) return null;
    const ph = window.PHASE | 0;
    let T = TEILE.get(k);
    if (T && T.ph === ph) return T;
    // another building phase shows other meshes: what was changed returns to how it was built, then the model is read anew
    if (T) for (const o of [...T.fass, ...T.dach]) zurueckMesh(o);
    B.root.updateMatrixWorld(true);
    const y0 = B.root.getWorldPosition(new THREE.Vector3()).y,
      L = [];
    B.root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.castShadow) return;
      if (!o.material || !o.geometry || !o.geometry.attributes.position) return;
      // (the building itself may be taken away in this draft – its parts are read all the same)
      for (let p = o; p && p !== B.root; p = p.parent) if (!p.visible) return;
      L.push(messen(o, y0));
    });
    const ges = s => s.wand + s.auf + s.ab,
      holz = s => s.o.material.name === 'boards' || s.o.material.name === 'larch';
    const W = L.filter(s => holz(s) && s.wand >= 4 && s.wand >= 0.6 * ges(s)).sort((a, b) => b.wand - a.wand),
      haupt = W[0] || null,
      fass = haupt
        ? W.filter(
            s =>
              s === haupt ||
              s.o.material === haupt.o.material ||
              (s.o.material.name === haupt.o.material.name && s.o.material.color.equals(haupt.o.material.color))
          )
        : [];
    const D = L.filter(s => s.auf >= 5 && s.auf + s.ab >= 0.8 * ges(s) && s.zmin >= 1.5).sort(
        (a, b) => b.zAuf - a.zAuf
      ),
      top = D[0] || null,
      dach = top ? D.filter(s => s === top || s.o.material === top.o.material) : [];
    const auf = dach.reduce((n, s) => n + s.auf, 0),
      cos = auf ? dach.reduce((n, s) => n + s.cosAuf * s.auf, 0) / auf : 1,
      hm = haupt ? haupt.o.material : null;
    T = {
      ph,
      fass: fass.map(s => s.o),
      dach: dach.map(s => s.o),
      // the boards' direction: upright unless the material's picture is turned (garden/site_base.js boardMat)
      senk: !(hm && hm.map && Math.abs(hm.map.rotation) > 0.7),
      // the walls are boxes: outer and inner face – the façade is half of it
      fassade: r1(fass.reduce((n, s) => n + s.wand, 0) / 2),
      dachfl: r1(auf),
      neig: Math.round((Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI),
    };
    TEILE.set(k, T);
    return T;
  }
  // the geometry of a roof mesh with texture coordinates for a covering: in metres, u level along the eaves, v up the slope. The
  // meshes are merged boxes and prisms, every face with corners of its own, so a corner's normal is its face's.
  function dachGeo(g0) {
    let g = DGEO.get(g0);
    if (g) return g;
    g = g0.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position,
      nor = g.attributes.normal,
      uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        nx = nor.getX(i),
        ny = nor.getY(i),
        nz = nor.getZ(i),
        h = Math.hypot(nx, nz);
      if (h < 0.03) {
        uv[2 * i] = x;
        uv[2 * i + 1] = z;
      } else {
        // level along the face: (−nz, 0, nx) / h; up the face: (−nx·ny, h², −nz·ny) / h
        uv[2 * i] = (-nz * x + nx * z) / h;
        uv[2 * i + 1] = (-nx * ny * x + h * h * y - nz * ny * z) / h;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    DGEO.set(g0, g);
    return g;
  }
  function anlegen(k, c) {
    const T = teile(k);
    if (!T) return;
    for (const o of T.fass) {
      if (!ALT.has(o)) ALT.set(o, { m: o.material, g: o.geometry });
      o.material = c && c.farbe ? GB3D.mat(T.senk ? 'fassV' : 'fassH', { farbe: c.farbe }) : ALT.get(o).m;
    }
    for (const o of T.dach) {
      if (!ALT.has(o)) ALT.set(o, { m: o.material, g: o.geometry });
      const a = ALT.get(o);
      if (c && c.dach) {
        o.geometry = dachGeo(a.g);
        o.material = GB3D.mat('dach_' + c.dach, {});
      } else {
        o.geometry = a.g;
        o.material = a.m;
      }
    }
  }
  function setze(u) {
    const want = norm(u) || {},
      ph = window.PHASE | 0;
    let n = 0;
    for (const k of KEYS) {
      if (!BUILD[k]) continue;
      const c = want[k] || null,
        had = AKT[k] || null,
        T = TEILE.get(k),
        neuPh = !!T && T.ph !== ph && !!(c || had);
      if (!neuPh && ((!c && !had) || (!!c && !!had && c.farbe === had.farbe && c.dach === had.dach))) continue;
      anlegen(k, c);
      if (c) AKT[k] = c;
      else delete AKT[k];
      n++;
    }
    if (n) markDirty(false);
    return n > 0;
  }
  function fakten(k) {
    const T = teile(k);
    if (!T) return null;
    const a = AKT[k] || {};
    return {
      fassade: T.fassade,
      dachfl: T.dachfl,
      neig: T.neig,
      kannFarbe: T.fass.length > 0,
      kannDach: T.dach.length > 0,
      senk: T.senk,
      farbe: a.farbe || '',
      dach: a.dach || '',
    };
  }
  const aend = k => (AKT[k] ? Object.assign({}, AKT[k]) : null);
  return { KEYS, setze, fakten, aend };
})();
window.GBUMBAU = GBUMBAU;
