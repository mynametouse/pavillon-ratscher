// ===================== feat/garten-buendel-schatten: a cheaper sun shadow map (SCHATTENWAHL) =====================
// The sun's shadow map (garden/env.js) is drawn anew when the sun moves on, when something new stands, when its box changes size and –
// in „Garten gestalten“ – while a thing is dragged. Every caster in the box was a draw call in it, however few texels its shadow covers
// and however many parts one thing has. This module wraps three's shadow pass of the sun's own map (after core/assets.js's wrapper,
// before foto/schatten.js's) and, in that pass only:
//   leer    leaves out an instanced mesh with no instance to draw (the vegetation's shrubs keep their meshes ready – from afar most are
//           empty – and three issues a call for each anyway);
//   klein   leaves out a single mesh whose shadow is smaller than about two texels of the map as it is now: its bounding sphere's
//           diameter (the most its shadow can be across) under two texels. A texel is the box's width over the map's size: on
//           „mittel“ (2048²) 1.6 cm on foot (±16 m), 2.3 cm in the Vogelblick at 30 m (±24 m), 5.5 cm at 74 m (±56 m), 9 cm in the
//           plan (±92 m); on „schnell“ (1024²) twice that. The rule is evaluated per pass against the box of then: closer, the box
//           shrinks and the shadow is back. Not for the parts of planned things (gbau groups: they keep every part);
//   buendel draws the parts of one thing that keeps its shape – a door, a planned thing, a building or a small thing of today, any
//           group under the scene; meshes right under the scene (under 16 m) by cells of 20 m – as one net (positions only,
//           render/schatten_wahl_netz.js) instead of a call per part. Only parts of three's plain depth (no alpha test, no own depth
//           material, not instanced, skinned or morphed, not the trees' levels of VEG; only what the camera draws now – CULL and
//           render/fern.js move small far things to layer 29, and a bundle is lost when they move one of its parts). Not while
//           walking (CULL moves the small parts in and out there). A bundle is checked in every pass before it stands in for its parts:
//           the thing still in the scene and shown, each part as it was built (shown, casting, the same material and geometry, the same
//           place within the thing). A thing that moves as a whole (dragged) keeps its bundle; one whose parts move, show or hide (a
//           door swinging inside its frame, a phase, a variant, an interior, a rebuild's paint) loses it at once – its parts are drawn
//           as before – and gets a new one when it has been still for a while (KERN.tick, a few ms at most per step).
// Nothing is changed on the scene's meshes (castShadow, visible, layers stay as they are – CULL, doors, phases, variants, interiors,
// the seasons, the rebuild, GBECHT see the scene as before): the calls are skipped inside the pass, and the bundles' nets are in the
// scene only during it (no picking, no outline, no compile ever sees them; their material is never drawn – the depth pass draws with
// three's own). The far tiles of foto/schatten.js draw with three's own pass and choose their casters themselves.
// ?nobuendelschatten: all of it off (the lead's emergency brake).
//   SCHATTENWAHL.state()      { an, n, buendel: { … }, letzt: { calls, tris, leer, klein, kleinTris, buendel, teile, ms, texel, half } }
//   SCHATTENWAHL.schalte(an)  on/off for comparisons (a new map is asked for); .set({ buendel: false }) the bundles alone;
//   SCHATTENWAHL.fertig()     the bundles that are due built at once (tests)
import * as THREE from 'three';
import { cam, QS, R, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, VEG } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { SCHATTENNETZ } from './schatten_wahl_netz.js';
export const SCHATTENWAHL = (() => {
  const S = {
    an: !QS.has('nobuendelschatten'),
    n: 0,
    letzt: null,
    summe: { calls: 0, tris: 0, leer: 0, klein: 0, kleinTris: 0, buendel: 0, teile: 0, ms: 0, vorMs: 0, sync: 0 },
    K: 1, // the bounding sphere's radius under K texels: the shadow (at most its diameter) under 2 K texels
  };
  const sm = R.shadowMap,
    SC = sun.shadow.camera;
  // the pass in hand: its counts, its limit (radius, m), its number and the draw it hands on to (three's own, or a test's counter)
  let P = null,
    lim = 0,
    next = null,
    pass = 0;
  const trisOf = (geometry, object, group) => {
    const n = geometry.index
      ? geometry.index.count
      : geometry.attributes.position
        ? geometry.attributes.position.count
        : 0;
    return Math.round((group ? group.count : n) / 3) * (object.isInstancedMesh ? object.count : 1);
  };
  // ---------------- bundles ----------------
  const B = {
    an: true,
    list: [],
    byRoot: new Map(),
    part: new WeakMap(), // a mesh → the bundle that stands in for it
    ruhe: new WeakMap(), // a thing → { t: when it last changed, k: how often } (no new bundle while it keeps changing)
    gross: new WeakSet(), // things with too many corners for a bundle
    zellen: new Map(), // the same two for the cells of loose meshes (keys are strings): 'r' + key → rest, 'g' + key → too large
    sig: '', // what the scene looked like at the last walk through it (geometries, children of the scene, bundles)
    due: 0, // a walk is due from then (a bundle lost: when its thing may have come to rest)
    C: new THREE.Group(), // the nets, in the scene only during the sun's pass
    scanT: -1e9,
    queue: [],
    st: { bundles: 0, teile: 0, ecken: 0, gebaut: 0, ms: 0, msMax: 0, verworfen: 0, fehler: '' },
  };
  B.C.name = 'schattenwahl';
  B.C.matrixAutoUpdate = false;
  B.C.matrixWorldAutoUpdate = false;
  // A net's material is the material of one of its parts: three's depth material takes from it what makes its program (the side, a
  // picture – sampled, but with no alpha test it cuts nothing), so a net draws with a depth program its parts use anyway – never a new
  // one (one without a picture where all of that side have one would be). The net itself is never drawn in a picture.
  const artOf = m => sideOf(m) + '|' + (m.map ? 'm' + m.map.channel + (m.map.isVideoTexture ? 'v' : '') : 'x');
  const SIDE = {
    [THREE.FrontSide]: THREE.BackSide,
    [THREE.BackSide]: THREE.FrontSide,
    [THREE.DoubleSide]: THREE.DoubleSide,
  };
  const NOOP = THREE.Object3D.prototype.onBeforeShadow;
  const MAXV = 60000, // vertices of one bundle at most
    ALLV = 600000, // … of all bundles
    MAXR = 40, // a thing larger than this (m, radius) is no bundle (the world's tiles, the village)
    STILL = 1500; // ms a thing must have kept its shape before it gets a bundle (more after it changed again and again)
  // a part that can stand in a bundle: a mesh drawn with three's plain depth material
  function plain(o) {
    if (
      !o.isMesh ||
      o.isInstancedMesh ||
      o.isSkinnedMesh ||
      o.isBatchedMesh ||
      !o.castShadow ||
      o.frustumCulled === false
    )
      return false;
    if (o.customDepthMaterial || o.onBeforeShadow !== NOOP || o.userData.schattenNetz) return false;
    // parked by its owner: its own bounding sphere empty, no frustum takes it – three never draws it (gbau/gb_buendel.js)
    if (o.boundingSphere && !(o.boundingSphere.radius >= 0)) return false;
    const m = o.material,
      g = o.geometry;
    if (!g || !g.attributes.position || (g.morphAttributes && g.morphAttributes.position)) return false;
    if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
    if (Array.isArray(m)) {
      // several materials: each group drawn with its own – all plain and of one side (the hidden ones' triangles are left out)
      if (!m.length || !g.groups.length) return false;
      let side = -1;
      for (const x of m) {
        if (!x || !plainMat(x)) return false;
        const ds = sideOf(x);
        if (side >= 0 && ds !== side) return false;
        side = ds;
      }
      return true;
    }
    return !!m && m.visible && plainMat(m);
  }
  // (any alpha test, even before its picture has arrived: with the picture three draws the depth with holes – a leaf card)
  function plainMat(m) {
    if (m.wireframe || m.alphaTest > 0 || m.alphaMap || m.alphaHash) return false;
    if (m.displacementMap && m.displacementScale !== 0) return false;
    if (m.clipShadows && m.clippingPlanes && m.clippingPlanes.length) return false;
    return true;
  }
  const sideOf = m => (m.shadowSide != null ? m.shadowSide : SIDE[m.side]);
  // the triangles three draws of a part (as indices into its positions): all of them, or those of its shown groups
  function triOf(o) {
    const g = o.geometry,
      ix = g.index ? g.index.array : null;
    if (!Array.isArray(o.material)) return ix;
    const out = [];
    for (const gr of g.groups) {
      const mm = o.material[gr.materialIndex];
      if (!mm || !mm.visible) continue;
      const end = Math.min(gr.start + gr.count, ix ? ix.length : g.attributes.position.count);
      for (let i = gr.start; i < end; i++) out.push(ix ? ix[i] : i);
    }
    return g.attributes.position.count > 65535 ? new Uint32Array(out) : new Uint16Array(out);
  }
  // what a part looked like when it was bundled: its materials (and whether each is shown)
  // … and what of a material decides how its depth is drawn – checked in every pass (a material changed in place, not swapped)
  const sigOf = x => (x.visible ? 1 : 0) + (plainMat(x) ? 2 : 0) + 4 * sideOf(x);
  const matSig = o =>
    Array.isArray(o.material) ? o.material.map(x => x.uuid + sigOf(x)).join(',') : sigOf(o.material);
  // the thing a mesh belongs to: the nearest group that is one (a door, a planned thing, a building or a small thing of today), else
  // the group right under the scene; none for a mesh right under the scene
  function rootOf(o) {
    let top = null;
    for (let a = o.parent; a; a = a.parent) {
      if (a === scene) return top;
      const u = a.userData;
      if (u && (u.door || u.gbau || u.mergeRoot || u.bldRoot)) return a;
      top = a;
    }
    return null;
  }
  const shown = (o, root) => {
    for (let a = o; a !== root; a = a.parent) if (!a || !a.visible) return false;
    return true;
  };
  const inScene = root => {
    for (let a = root; a; a = a.parent) {
      if (!a.visible) return false;
      if (a === scene) return true;
    }
    return false;
  };
  const _inv = new THREE.Matrix4(),
    _m = new THREE.Matrix4();
  const same = (a, b, eps) => {
    for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > eps) return false;
    return true;
  };
  // a bundle's key: its thing, or for meshes right under the scene the cell of 20 m they stand in (their root is the scene)
  const ruheOf = key => (typeof key === 'string' ? B.zellen.get('r' + key) : B.ruhe.get(key));
  const ruheSet = (key, r) => (typeof key === 'string' ? B.zellen.set('r' + key, r) : B.ruhe.set(key, r));
  const zuGross = key => (typeof key === 'string' ? B.zellen.has('g' + key) : B.gross.has(key));
  function drop(b, why) {
    for (const p of b.parts) if (B.part.get(p.o) === b) B.part.delete(p.o);
    for (const n of b.nets) {
      B.C.remove(n);
      n.geometry.dispose();
    }
    b.nets.length = 0;
    B.byRoot.delete(b.key);
    const i = B.list.indexOf(b);
    if (i >= 0) B.list.splice(i, 1);
    B.st.ecken -= b.ecken;
    if (why) {
      B.st.verworfen++;
      const r = ruheOf(b.key) || { t: 0, k: 0 };
      r.t = performance.now();
      r.k++;
      ruheSet(b.key, r);
      B.due = Math.min(B.due > performance.now() ? B.due : Infinity, r.t + STILL * Math.min(20, r.k) + 50);
    }
  }
  // a bundle built from the parts as they are now
  function build(key, root, meshes) {
    const t0 = performance.now();
    // (the frames as the last picture left them – nothing is updated here: a thing that sets its own may not be touched)
    _inv.copy(root.matrixWorld).invert();
    const bySide = new Map(),
      parts = [];
    let ecken = 0;
    let alle = 0;
    for (const o of meshes) alle += o.geometry.attributes.position.count;
    if (alle > MAXV) {
      if (typeof key === 'string') B.zellen.set('g' + key, 1);
      else B.gross.add(key);
      return null;
    }
    for (const o of meshes) {
      const g = o.geometry,
        pa = g.attributes.position,
        v = pa.count;
      let pos = pa.array;
      if (pa.isInterleavedBufferAttribute || pa.itemSize !== 3 || !(pos instanceof Float32Array) || pa.normalized) {
        pos = new Float32Array(v * 3);
        for (let i = 0; i < v; i++) {
          pos[i * 3] = pa.getX(i);
          pos[i * 3 + 1] = pa.getY(i);
          pos[i * 3 + 2] = pa.getZ(i);
        }
      } else if (pos.length !== v * 3) pos = pos.subarray(0, v * 3);
      const rel = _m.multiplyMatrices(_inv, o.matrixWorld).elements.slice(),
        mm = Array.isArray(o.material) ? o.material[0] : o.material,
        art = artOf(mm);
      if (!bySide.has(art)) bySide.set(art, { mat: mm, list: [] });
      bySide.get(art).list.push({ pos, idx: triOf(o), m: rel });
      parts.push({
        o,
        g,
        v: pa.version,
        iv: g.index ? g.index.version : -1,
        mat: o.material,
        ms: matSig(o),
        l: o.layers.mask,
        rel,
        w: o.matrixWorld.elements.slice(),
      });
      ecken += v;
    }
    if (parts.length < 2) return null;
    const b = {
      key,
      root,
      parts,
      nets: [],
      ecken,
      rw: root.matrixWorld.elements.slice(),
      stamp: -1,
      t: performance.now(),
    };
    for (const { mat, list } of bySide.values()) {
      const r = SCHATTENNETZ.merge(list),
        geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(r.pos, 3));
      geo.setIndex(new THREE.BufferAttribute(r.idx, 1));
      geo.computeBoundingSphere();
      const n = new THREE.Mesh(geo, mat);
      n.castShadow = true;
      n.receiveShadow = false;
      n.matrixAutoUpdate = false;
      n.matrixWorldAutoUpdate = false;
      n.visible = false;
      n.userData.schattenNetz = true;
      n.userData.noMerge = true;
      B.C.add(n);
      b.nets.push(n);
    }
    for (const p of parts) B.part.set(p.o, b);
    B.list.push(b);
    B.byRoot.set(key, b);
    B.st.ecken += ecken;
    B.st.gebaut++;
    const ms = performance.now() - t0;
    B.st.ms += ms;
    B.st.msMax = Math.max(B.st.msMax, ms);
    return b;
  }
  // still as it was built? (true: the net may stand in for the parts in this pass)
  function valid(b) {
    const root = b.root;
    if (!inScene(root)) return false;
    const rw = root.matrixWorld.elements,
      moved = !same(rw, b.rw, 1e-7);
    if (moved) _inv.copy(root.matrixWorld).invert();
    for (const p of b.parts) {
      const o = p.o;
      if (!o.castShadow || o.material !== p.mat || o.geometry !== p.g || o.layers.mask !== p.l) return false;
      if (Array.isArray(p.mat) ? matSig(o) !== p.ms : sigOf(p.mat) !== p.ms) return false;
      if (p.g.attributes.position.version !== p.v || (p.g.index ? p.g.index.version : -1) !== p.iv) return false;
      if (!shown(o, root) || (o.boundingSphere && !(o.boundingSphere.radius >= 0))) return false;
      if (!moved) {
        if (!same(o.matrixWorld.elements, p.w, 1e-7)) return false;
      } else if (!same(_m.multiplyMatrices(_inv, o.matrixWorld).elements, p.rel, 1e-5)) return false;
    }
    if (moved) {
      b.rw = rw.slice();
      for (const p of b.parts) p.w = p.o.matrixWorld.elements.slice();
    }
    return true;
  }
  // which things could have a bundle now (a walk through the scene, every few seconds; the building waits in a queue)
  function scan(force) {
    const vf = new Set(VEG.far);
    for (const L of VEG.lod) for (const m of L.ms || [L.hi, L.lo]) if (m) vf.add(m);
    const by = new Map(),
      gb = gbAn();
    scene.traverse(o => {
      if (o === B.C || !o.isMesh || vf.has(o) || !plain(o) || (gb && gbTeil(o)) || !o.layers.test(cam.layers)) return;
      let root = rootOf(o),
        key = root;
      if (!root && o.parent === scene && o.visible) {
        // a mesh right under the scene: with the others of its cell of 20 m, if it is small (the world's tiles are not)
        const g = o.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        const c = _c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
        if (!(g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 16)) return;
        root = scene;
        key = 'zelle ' + Math.floor(c.x / 20) + ' ' + Math.floor(c.z / 20);
      }
      if (!root || !shown(o, root)) return;
      let a = by.get(key);
      if (!a) by.set(key, (a = { root, meshes: [] }));
      a.meshes.push(o);
    });
    const now = performance.now(),
      q = [];
    for (const [key, { root, meshes }] of by) {
      if (meshes.length < 2 || !inScene(root) || zuGross(key)) continue;
      const have = B.byRoot.get(key);
      if (have) {
        // the same parts? (one new or gone: built anew)
        if (have.parts.length === meshes.length && meshes.every(o => B.part.get(o) === have)) continue;
        drop(have, true);
      }
      const r = ruheOf(key);
      if (r && !force && now - r.t < STILL * Math.min(20, r.k)) {
        B.due = Math.min(B.due > now ? B.due : Infinity, r.t + STILL * Math.min(20, r.k) + 50);
        continue;
      }
      const sph = new THREE.Sphere(),
        box = new THREE.Box3();
      for (const o of meshes) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        box.union(_box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
      }
      box.getBoundingSphere(sph);
      if (!(sph.radius < MAXR)) continue;
      q.push([key, root, meshes]);
    }
    // gone from the scene: their bundles too
    for (const b of B.list.slice()) if (b.root !== scene && !inScene(b.root) && !b.root.parent) drop(b, false);
    B.queue = q;
  }
  const _box = new THREE.Box3(),
    _c = new THREE.Vector3();
  // building, a few milliseconds at a time
  function work(budget) {
    const t0 = performance.now();
    while (B.queue.length && performance.now() - t0 < budget) {
      const [key, root, meshes] = B.queue.shift();
      if (B.byRoot.has(key) || !inScene(root)) continue;
      if (B.st.ecken > ALLV) {
        B.queue.length = 0;
        break;
      }
      // the parts still there and still plain?
      const gb = gbAn(),
        ok = meshes.filter(
          o =>
            plain(o) &&
            !(gb && gbTeil(o)) &&
            o.layers.test(cam.layers) &&
            shown(o, root) &&
            (root === scene ? o.parent === scene : rootOf(o) === root)
        );
      if (ok.length >= 2) build(key, root, ok);
    }
  }
  const walking = () => !!(window.GAME && GAME.P && GAME.P.mode === 'walk');
  KERN.tick(() => {
    if (!S.an || !B.an || walking()) return;
    try {
      // a walk through the scene only when it changed (a geometry more or less, a child of the scene, a bundle lost and its thing
      // come to rest) – and not more often than every 2.5 s
      const now = performance.now(),
        sig = R.info.memory.geometries + ':' + scene.children.length + ':' + B.list.length;
      if (now - B.scanT > 2500 && (sig !== B.sig || (B.due && now >= B.due))) {
        B.scanT = now;
        B.due = 0;
        scan();
        B.sig = R.info.memory.geometries + ':' + scene.children.length + ':' + B.list.length;
      }
      if (B.queue.length) {
        work(4); // (the next map uses them – none is asked for on their account: farb-buendel, 22.12.2026, takes parts out of them often)
      }
    } catch (e) {
      B.an = false;
      B.st.fehler = String((e && e.message) || e);
      console.warn('Schattenwahl: Bündel aus', e);
    }
  }, 'render/schatten_wahl');
  // ---------------- three's draw of one object (one group of it) in the pass ----------------
  // three keeps a depth material's program until the kind of mesh changes (WebGLRenderer.setProgram: instanced or not, skinned,
  // morphed, the material's version – an alpha test switched on or off), and then chooses – and keys – the new one with the mesh that
  // comes first. A call left out right where three would choose is still handed to three with nothing to draw (its program chosen as
  // before, the draw skipped before any buffer is bound), so leaving calls out never makes three compile a depth program it would not
  // have compiled. Where three would keep its program, the call is simply left out.
  const NIX = { start: 0, count: -1 };
  function waehlt(geometry, material, object) {
    const mp = R.properties && R.properties.get(material);
    if (!mp || !mp.currentProgram || mp.__version !== material.version) return true;
    if (R.localClippingEnabled || (R.clippingPlanes && R.clippingPlanes.length)) return true;
    const inst = object.isInstancedMesh === true,
      ma = geometry.morphAttributes,
      mt = ma.position || ma.normal || ma.color;
    return (
      (mp.instancing === true) !== inst ||
      (inst && (mp.instancingColor === true) !== (object.instanceColor !== null)) ||
      (inst && (mp.instancingMorph === true) !== (object.morphTexture !== null)) ||
      (mp.skinning === true) !== (object.isSkinnedMesh === true) ||
      (mp.batching === true) !== (object.isBatchedMesh === true) ||
      (mp.morphTargets === true) !== (ma.position !== undefined) ||
      (mp.morphNormals === true) !== (ma.normal !== undefined) ||
      (mp.morphColors === true) !== (ma.color !== undefined) ||
      (mp.morphTargetsCount || 0) !== (mt ? mt.length : 0)
    );
  }
  function skip(camera, scn, geometry, material, object) {
    if (!waehlt(geometry, material, object)) return;
    P.sync++;
    next.call(R, camera, scn, geometry, material, object, NIX);
  }
  // a planned thing keeps every part in the map, however small (the lead, 16.12. 08:50: gbau/gb_buendel.js builds its own bundles
  // from them – nothing here touches castShadow anyway, but its parts are left alone altogether)
  const inGbau = o => {
    const G = window.GBBUENDEL;
    for (let a = o.parent; a && a !== scene; a = a.parent)
      if ((a.userData && a.userData.gbau) || (G && a === G.ROOT)) return true;
    return false;
  };
  // GBBUENDEL (gbau/gb_buendel.js, buendel-plan) draws all planned things as one net per material under GBBUENDEL.ROOT and parks
  // the things' own meshes; it rewrites its nets' corners in place. While it is on, nothing of a planned thing (a gbau group, any
  // depth below it) and nothing under its ROOT is bundled here – the lead, 16.12. 08:55. (leer and klein stay.)
  const gbAn = () => !!(window.GBBUENDEL && window.GBBUENDEL.S && window.GBBUENDEL.S.an);
  function gbTeil(o) {
    const G = window.GBBUENDEL;
    for (let a = o; a && a !== scene; a = a.parent)
      if ((a.userData && a.userData.gbau) || (G && a === G.ROOT)) return true;
    return false;
  }
  function draw(camera, scn, geometry, material, object, group) {
    if (P && object.castShadow) {
      if (camera !== SC) {
        if (object.userData.schattenNetz) return; // (another light's shadow – none here today: the parts draw it)
      } else if (object.isInstancedMesh) {
        if (object.count === 0) {
          P.leer++;
          skip(camera, scn, geometry, material, object);
          return;
        }
      } else {
        const b = B.part.get(object);
        if (b && b.stamp === pass) {
          P.teile++;
          skip(camera, scn, geometry, material, object);
          return;
        }
        // (frustumCulled: a mesh drawn whatever the box is may fill its geometry later – its sphere is not to be trusted)
        if (object.frustumCulled !== false && !object.isSkinnedMesh && !object.userData.schattenNetz) {
          const bs = geometry.boundingSphere;
          if (bs && bs.radius * object.matrixWorld.getMaxScaleOnAxis() < lim && !inGbau(object)) {
            P.klein++;
            P.kleinTris += trisOf(geometry, object, group);
            skip(camera, scn, geometry, material, object);
            return;
          }
        }
        if (object.userData.schattenNetz) P.buendel++;
      }
      if (camera === SC) {
        P.calls++;
        P.tris += trisOf(geometry, object, group);
      }
    }
    return next.call(this, camera, scn, geometry, material, object, group);
  }
  // the bundles that may stand in for their parts in this pass: their nets shown, placed where their things are now
  function vor() {
    let n = 0;
    if (!B.an || walking() || !B.list.length) return 0;
    const gb = gbAn();
    for (const b of B.list.slice()) {
      let ok = false;
      try {
        ok = valid(b) && !(gb && b.root !== scene && gbTeil(b.root));
      } catch (e) {
        ok = false;
      }
      if (!ok) {
        drop(b, true);
        continue;
      }
      b.stamp = pass;
      for (const net of b.nets) {
        net.matrixWorld.copy(b.root.matrixWorld);
        net.visible = true;
      }
      n++;
    }
    if (n) scene.add(B.C);
    return n;
  }
  function nach() {
    if (B.C.parent) scene.remove(B.C);
    for (const b of B.list) for (const net of b.nets) net.visible = false;
  }
  const prev = sm.render;
  sm.render = function (lights, scn, camera) {
    if (!S.an || !sm.needsUpdate || scn !== scene || lights.indexOf(sun) < 0 || !sun.castShadow)
      return prev.call(sm, lights, scn, camera);
    const texel = (SC.right - SC.left) / Math.max(1, sun.shadow.mapSize.x),
      t0 = performance.now();
    pass++;
    P = {
      calls: 0,
      tris: 0,
      leer: 0,
      klein: 0,
      kleinTris: 0,
      buendel: 0,
      teile: 0,
      ms: 0,
      vorMs: 0,
      sync: 0,
      texel: +texel.toFixed(4),
      half: SC.right,
    };
    lim = texel * S.K;
    let nb = 0;
    const tv = performance.now();
    try {
      nb = vor();
      P.vorMs = +(performance.now() - tv).toFixed(2); // checking the bundles: what they cost in the pass
    } catch (e) {
      B.an = false;
      B.st.fehler = String((e && e.message) || e);
      console.warn('Schattenwahl: Bündel aus', e);
      nach();
    }
    next = R.renderBufferDirect;
    R.renderBufferDirect = draw;
    try {
      return prev.call(sm, lights, scn, camera);
    } finally {
      R.renderBufferDirect = next;
      next = null;
      if (nb) nach();
      P.ms = +(performance.now() - t0).toFixed(2);
      S.letzt = P;
      S.n++;
      for (const k of Object.keys(S.summe)) S.summe[k] += P[k];
      P = null;
    }
  };
  function schalte(an) {
    S.an = !!an;
    markDirty(true);
    return S.an;
  }
  function set(o = {}) {
    if (o.buendel !== undefined) {
      B.an = !!o.buendel;
      if (!B.an) for (const b of B.list.slice()) drop(b, false);
      B.scanT = -1e9;
      markDirty(true);
    }
    if (o.K !== undefined && o.K >= 0) {
      S.K = +o.K;
      markDirty(true);
    }
    return state();
  }
  // tests: the bundles that are due built now (as KERN.tick does it over a few frames)
  function fertig() {
    if (!S.an || !B.an || walking()) return state();
    B.scanT = performance.now();
    scan(true);
    work(1e9);
    markDirty(true);
    return state();
  }
  const state = () => ({
    an: S.an,
    n: S.n,
    K: S.K,
    buendel: Object.assign({ an: B.an, n: B.list.length, warten: B.queue.length }, B.st, {
      ms: +B.st.ms.toFixed(1),
      msMax: +B.st.msMax.toFixed(2),
    }),
    letzt: S.letzt,
    summe: Object.assign({}, S.summe),
  });
  return { S, B, state, schalte, set, fertig };
})();
window.SCHATTENWAHL = SCHATTENWAHL;
