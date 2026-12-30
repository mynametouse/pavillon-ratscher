// ===================== feat/garten-buendel-plan: the planned things in few draw calls (GBBUENDEL) =====================
// Falko, 15.12.2026 (laptop, onboard graphics): „Greifen und Abstecken hakt“, „Flüssiger und echter“. Every planned thing (gbau/gb_3d.js:
// one group per thing, one mesh per material, its shade on the ground) paid its materials again – the idea „wellness“ (32 things)
// cost 143 calls in the picture and 34 in the sun's shadow pass. Here the things' meshes are drawn together: one mesh per material
// object and draw state (shadow on/off, render order, the shade's per-frame hook), its vertices in site space (identity matrix, the
// same material object – never a copy: the seasons and the rebuild change the shared one in place – so no new shader program).
// The things' groups and meshes stay as they were: picked by the ray, looked into by the other modules and the tests, hidden, shown,
// recoloured. They are only not drawn while their copy is in a batch – an own bounding sphere that no frustum meets (three's
// Frustum.intersectsObject reads object.boundingSphere first, the ray reads the geometry's; garden/grass.js parks a mesh the same
// way). Nothing else of a mesh is touched: visible, layers, material and castShadow are switches of other modules.
// When: before every render (scene.onBeforeRender, chained), a fingerprint per thing (its meshes' world matrices, materials, flags,
// geometry versions; cheap, no merge). A new thing goes into the batches at once (one merge before it is first drawn: its own
// geometry never reaches the graphics chip). A thing that changed has its share of the batches made degenerate (a small upload) and
// is drawn on its own: rebuilt or recoloured, it is merged back at this render (at most every TAKT ms); moved (dragged, then put
// down) or hidden and shown again, it goes back into its old places without a merge – only its vertices are written anew. While it
// is dragged (GB3D.move) or a handle is (gg/gg_masse.js), it stays on its own: a drag or a handle never merges per frame. Holes of
// things gone are closed once nothing has changed for STILL ms. ?nobuendelplan (or GBBUENDEL.schalte(false)): as before.
// The furniture of a closed planned house (gg/gg_innen.js, marked line) is hidden while the camera is outside farther than NAH m, the
// house is not chosen and no lamp burns in it – one sees nothing of it through the roof; open and glass houses keep it.
import * as THREE from 'three';
import { QS, scene } from '../core/head.js';
import { markDirty } from '../core/assets.js';
import { HAEPPCHEN } from '../core/haeppchen.js'; // v26-fluss
import { MATRIZEN } from '../core/matrizen.js'; // v25-fluss: is it a picture of the page's own loop
import { GB3D } from './gb_3d.js';
export const GBBUENDEL = (() => {
  // an: batching at all; eimer: batches drawn; dinge: things in them; solo: things drawn on their own (changed lately); teile: meshes
  // in batches; tris; merges: how often batches were merged; ms: the last merge's time, msMax the longest, msSumme all; raus: how
  // often a thing was taken out (degenerate ranges)
  const S = {
    an: !QS.has('nobuendelplan'),
    eimer: 0,
    dinge: 0,
    solo: 0,
    teile: 0,
    tris: 0,
    merges: 0,
    gebaut: 0,
    ms: 0,
    msMax: 0,
    msSumme: 0,
    raus: 0,
    checks: 0,
    letzte: -1e9,
    aenderung: -1e9, // when a thing last changed (the holes are closed STILL ms later)
    msBlick: 0, // the look before a render (fingerprints, no merge): the last, the longest after the first 20
    msBlickMax: 0,
    zurueck: 0, // things put back into their places without a merge (moved, shown again), and the time of the last
    msZurueck: 0,
  };
  const RUHE = 400; // ms after its last move a dragged thing goes back into the batches (a drag given up without a drop)
  // garten-buendel-plan E5.1: a door leaf of a planned thing may sit in the batches only while it is closed (no open
  // angle, not opening), its house is not chosen and not dragged, and the thing is a planned one (not a house of today)
  function tuerDarf(t, target, gewaehlt, gezogen, geplant) {
    return geplant && t === 0 && target === 0 && !gewaehlt && !gezogen;
  }
  const NAH = 20; // m: the furniture of a closed house is drawn while the camera is this near (from its walls)
  const ROOT = new THREE.Group();
  ROOT.name = 'gbau:buendel';
  ROOT.matrixAutoUpdate = false;
  ROOT.userData.noMerge = true;
  const AUS = new THREE.Sphere(new THREE.Vector3(), -Infinity); // met by no frustum: the mesh is not drawn (picture and shadow)
  const NIE = () => {};
  // per thing id: { L, fp, seit (when it last changed), drin (its meshes are in the batches), teile: [members] }
  const DING = new Map();
  // batches by key: { key, mesh, sig, loecher (degenerate ranges in it), members: [{ me, D, geo, v0, nv, i0, ni }] }
  const EIMER = new Map();
  const OBR = new Map(); // a mesh's onBeforeRender → a small number for the batch key (the shade's light hook)
  const ATTR = new WeakMap(); // geometry → its attribute signature (or null: not batchable)
  // ---------------- what of a thing can be batched ----------------
  // a mesh of gb_3d's own (userData.gbau) or the thing's shade (userData.echt), straight in the thing's group – what others add (the
  // furniture, the phases, the cut, flames, water) is drawn on its own as before
  function kandidat(c, id) {
    if (!c.isMesh || c.isInstancedMesh || c.isSkinnedMesh || c.isBatchedMesh) return false;
    const u = c.userData;
    if (!(u.gbau === id || u.echt || u.door === id) || u.vsb) return false; // (vsb: natur-strom – a wheel, a mower: it moves)
    const m = c.material;
    return !!m && !Array.isArray(m) && c.frustumCulled !== false && !!c.geometry;
  }
  // v25-fluss: … and of a thing on free ground ('ding': a chair, a lantern, a table – gg/gg_innen.js hangs its model into a group of the thing's group) the
  // model's meshes: 66 of the 639 calls of a finished garden were such single models with 20 materials. Not what burns or shines (it is switched)
  const modell = m =>
    m.isMesh &&
    !m.isInstancedMesh &&
    !m.isSkinnedMesh &&
    !!m.userData.ding &&
    !m.userData.flamme &&
    !m.userData.leucht &&
    !!m.material &&
    !Array.isArray(m.material) &&
    m.frustumCulled !== false;
  function meshes(L, id) {
    const r = [];
    for (const c of L.group.children) {
      if (kandidat(c, id)) r.push(c);
      else if (c.isGroup && L.it.typ === 'ding')
        for (const g of c.children)
          if (g.isGroup && g.userData.ding) for (const m of g.children) if (modell(m)) r.push(m);
    }
    return r;
  }
  // whether a mesh of a thing shows, with the groups between them
  function offen(c, D) {
    for (let o = c; o && o !== D.L.group; o = o.parent) if (!o.visible) return false;
    return true;
  }
  // the attributes of a geometry, or null when it cannot be merged as it is (interleaved, morphs, a draw range, tangents)
  function attrSig(g) {
    if (ATTR.has(g)) return ATTR.get(g);
    let sig = g.index ? 'i' : 'n';
    const names = Object.keys(g.attributes).sort();
    let ok = names.includes('position') && !names.includes('tangent');
    for (const k of names) {
      const a = g.attributes[k];
      if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array) || a.normalized) ok = false;
      sig += '|' + k + a.itemSize;
    }
    if (Object.keys(g.morphAttributes).length) ok = false;
    if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) ok = false;
    if (g.index && !(g.index.array instanceof Uint16Array || g.index.array instanceof Uint32Array)) ok = false;
    const r = ok ? sig : null;
    ATTR.set(g, r);
    return r;
  }
  const obrId = f => {
    if (!f || f === THREE.Object3D.prototype.onBeforeRender) return 0;
    if (!OBR.has(f)) OBR.set(f, OBR.size + 1);
    return OBR.get(f);
  };
  const keyOf = (c, sig) =>
    c.material.id +
    '|' +
    (c.castShadow ? 1 : 0) +
    (c.receiveShadow ? 1 : 0) +
    '|' +
    c.renderOrder +
    '|' +
    obrId(c.onBeforeRender) +
    '|' +
    sig;
  // ---------------- the fingerprint of a thing: what it draws and where ----------------
  const mix = (h, x) => Math.imul(h ^ (x | 0), 16777619);
  const q = x => Math.round(x * 1000);
  function fpOf(L) {
    const g = L.group,
      id = L.it.id;
    let h = mix(2166136261, g.visible && g.parent === scene ? 1 : 2);
    h = mix(h, g.id);
    for (const c of meshes(L, id)) {
      const e = c.matrixWorld.elements,
        geo = c.geometry,
        p = geo.attributes.position;
      h = mix(h, c.id);
      h = mix(h, (offen(c, { L }) ? 1 : 0) | (c.castShadow ? 2 : 0) | (c.receiveShadow ? 4 : 0));
      h = mix(h, c.material.id);
      h = mix(h, c.renderOrder);
      h = mix(h, obrId(c.onBeforeRender));
      h = mix(h, geo.id);
      h = mix(h, p ? p.version : -1);
      h = mix(h, geo.index ? geo.index.version : -1);
      h = mix(h, q(e[12]));
      h = mix(h, q(e[13]));
      h = mix(h, q(e[14]));
      h = mix(h, q(e[0] * 100));
      h = mix(h, q(e[2] * 100));
      h = mix(h, q(e[5] * 100));
      h = mix(h, q(e[8] * 100));
    }
    return h;
  }
  // ---------------- a batch: the members' vertices in site space ----------------
  const _n3 = new THREE.Matrix3();
  // one member's vertices (and indices) into the batch's arrays at its range: positions and normals by its world matrix
  function schreib(x, out, idx) {
    const g = x.me.geometry,
      e = x.me.matrixWorld.elements,
      n = x.nv,
      v = x.v0;
    for (const k of Object.keys(out)) {
      const src = g.attributes[k].array,
        dst = out[k],
        s = g.attributes[k].itemSize;
      if (k === 'position') {
        for (let j = 0, o = v * 3; j < n * 3; j += 3, o += 3) {
          const px = src[j],
            py = src[j + 1],
            pz = src[j + 2];
          dst[o] = e[0] * px + e[4] * py + e[8] * pz + e[12];
          dst[o + 1] = e[1] * px + e[5] * py + e[9] * pz + e[13];
          dst[o + 2] = e[2] * px + e[6] * py + e[10] * pz + e[14];
        }
      } else if (k === 'normal') {
        const m = _n3.getNormalMatrix(x.me.matrixWorld).elements,
          unit = Math.abs(x.me.matrixWorld.determinant() - 1) < 1e-5;
        for (let j = 0, o = v * 3; j < n * 3; j += 3, o += 3) {
          const nx = src[j],
            ny = src[j + 1],
            nz = src[j + 2];
          let X = m[0] * nx + m[3] * ny + m[6] * nz,
            Y = m[1] * nx + m[4] * ny + m[7] * nz,
            Z = m[2] * nx + m[5] * ny + m[8] * nz;
          if (!unit) {
            const l = Math.hypot(X, Y, Z) || 1;
            X /= l;
            Y /= l;
            Z /= l;
          }
          dst[o] = X;
          dst[o + 1] = Y;
          dst[o + 2] = Z;
        }
      } else dst.set(src.length === n * s ? src : src.subarray(0, n * s), v * s);
    }
    if (idx) {
      const src = g.index.array;
      for (let j = 0; j < x.ni; j++) idx[x.i0 + j] = src[j] + v;
    }
  }
  function merge(list) {
    const a0 = list[0].me.geometry,
      names = Object.keys(a0.attributes),
      indexed = !!a0.index;
    let nv = 0,
      ni = 0;
    for (const x of list) {
      nv += x.me.geometry.attributes.position.count;
      if (indexed) ni += x.me.geometry.index.count;
    }
    const out = {};
    for (const k of names) out[k] = new Float32Array(nv * a0.attributes[k].itemSize);
    const idx = indexed ? (nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni)) : null;
    let v = 0,
      i = 0;
    for (const x of list) {
      const g = x.me.geometry;
      x.geo = g;
      x.v0 = v;
      x.nv = g.attributes.position.count;
      x.i0 = i;
      x.ni = indexed ? g.index.count : 0;
      schreib(x, out, idx);
      v += x.nv;
      i += x.ni;
    }
    const geo = new THREE.BufferGeometry();
    for (const k of names) geo.setAttribute(k, new THREE.BufferAttribute(out[k], a0.attributes[k].itemSize));
    if (idx) geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    return geo;
  }
  function bauEimer(key, list) {
    let B = EIMER.get(key);
    const geo = merge(list),
      c0 = list[0].me;
    if (!B) {
      const mesh = new THREE.Mesh(geo, c0.material);
      mesh.name = 'buendel';
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = c0.castShadow;
      mesh.receiveShadow = c0.receiveShadow;
      mesh.renderOrder = c0.renderOrder;
      if (obrId(c0.onBeforeRender)) mesh.onBeforeRender = c0.onBeforeRender;
      mesh.raycast = NIE; // never met by a ray: the things' own meshes are
      // drawn by every camera that draws layer 0; a second layer no one uses keeps CULL (core/assets.js: meshes on layer 0 alone) off
      // it – its cache would keep the extent of the batch's first geometry
      mesh.layers.mask = 1 | (1 << 30);
      mesh.userData.noMerge = true;
      mesh.userData.buendel = key;
      ROOT.add(mesh);
      B = { key, mesh };
      EIMER.set(key, B);
    } else {
      B.mesh.geometry.dispose();
      B.mesh.geometry = geo;
      // (the material object of a key is fixed; a mesh's material swapped by another module is another key)
    }
    B.members = list;
    B.loecher = 0;
    B.mesh.visible = true;
    S.gebaut++;
    return B;
  }
  function wegEimer(B) {
    ROOT.remove(B.mesh);
    B.mesh.geometry.dispose();
    EIMER.delete(B.key);
  }
  // ---------------- a thing out of the batches: drawn on its own, its ranges degenerate (no merge) ----------------
  const BERUEHRT = new Set(); // batches that got holes at this render
  function raus(D) {
    if (!D.drin) return;
    if (D.teile.length) D.alt = D.teile; // its places in the batches: a thing that moved or was hidden goes back into them (zurueck)
    for (const x of D.teile) {
      const B = x.B;
      if (B && EIMER.get(B.key) === B) {
        BERUEHRT.add(B);
        const geo = B.mesh.geometry;
        if (geo.index) {
          const ix = geo.index;
          for (let j = 0; j < x.ni; j++) ix.array[x.i0 + j] = x.v0;
          ix.addUpdateRange(x.i0, x.ni);
          ix.needsUpdate = true;
        } else {
          const p = geo.attributes.position;
          p.array.fill(0, x.v0 * 3, (x.v0 + x.nv) * 3);
          p.addUpdateRange(x.v0 * 3, x.nv * 3);
          p.needsUpdate = true;
        }
        B.loecher++;
        if (B.loecher >= B.members.length) B.mesh.visible = false; // nothing left to draw in it: no call
      }
      if (x.me.boundingSphere === AUS) delete x.me.boundingSphere;
    }
    D.teile = [];
    D.drin = false;
    S.raus++;
  }
  // ---------------- the batches anew: every thing that is in or may come in ----------------
  function neu(now, darf) {
    const t0 = performance.now(),
      by = new Map();
    let n = 0;
    for (const [id, D] of DING) {
      if (!(D.drin || (!D.halt && (D.neu || darf)))) continue;
      D.next = true;
      const g = D.L.group;
      if (!(g.visible && g.parent === scene)) continue;
      for (const c of meshes(D.L, id)) {
        if (!offen(c, D)) continue;
        const sig = attrSig(c.geometry);
        if (!sig || !c.geometry.attributes.position.count) {
          if (c.boundingSphere === AUS) delete c.boundingSphere;
          continue;
        }
        const k = keyOf(c, sig);
        if (!by.has(k)) by.set(k, []);
        by.get(k).push({ me: c, D, id });
        n++;
      }
    }
    let merged = 0,
      rest = 0; // v25-fluss: batches left for the next picture – a whole garden at once was a quarter of a second; until then their things are drawn one by one
    for (const [k, list] of by) {
      const sig = list.map(x => x.me.id + ':' + x.D.fp).join(',');
      const B = EIMER.get(k);
      if (B && B.sig === sig && !B.loecher) {
        // the same members: the ranges stay, the members are this round's objects
        for (let j = 0; j < list.length; j++) {
          const o = B.members[j];
          Object.assign(list[j], { geo: o.geo, v0: o.v0, nv: o.nv, i0: o.i0, ni: o.ni });
        }
        B.members = list;
        continue;
      }
      if (merged && MATRIZEN.S.schleife && performance.now() - t0 > HAEPPCHEN.ms(10)) {
        rest++;
        continue;
      }
      bauEimer(k, list).sig = sig;
      merged++;
    }
    S.rest = rest;
    if (rest) setTimeout(markDirty, 20);
    for (const B of [...EIMER.values()]) if (!by.has(B.key)) wegEimer(B);
    // who is in now: its meshes not drawn any more, its members noted
    for (const D of DING.values()) {
      if (!D.next) continue;
      D.next = false;
      D.neu = false;
      D.drin = true;
      D.teile = [];
      D.alt = null;
    }
    let tris = 0;
    for (const B of EIMER.values()) {
      for (const x of B.members) {
        x.B = B;
        x.D.teile.push(x);
        x.me.boundingSphere = AUS;
      }
      const g = B.mesh.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    }
    S.teile = n;
    S.tris = Math.round(tris);
    S.eimer = EIMER.size;
    S.letzte = performance.now();
    if (merged) {
      S.merges++;
      S.ms = +(S.letzte - t0).toFixed(1);
      S.msMax = Math.max(S.msMax, S.ms);
      S.msSumme = +(S.msSumme + S.ms).toFixed(1);
    }
  }
  // ---------------- a thing back into its old places (moved, turned, laid anew): no merge ----------------
  // Only when it draws exactly the meshes it had there – the same geometries, vertex counts and batches (material, shadow, order) – and
  // those batches were not merged since. Its vertices are written anew with its world matrices: a part upload of its ranges.
  const _sph = new THREE.Sphere();
  function zurueck(D, id) {
    const alt = D.alt,
      g = D.L.group;
    if (!alt || !alt.length || !(g.visible && g.parent === scene)) return false;
    let n = 0;
    for (const c of meshes(D.L, id)) {
      if (!offen(c, D)) continue;
      const sig = attrSig(c.geometry);
      if (!sig || !c.geometry.attributes.position.count) continue;
      const x = alt.find(q => q.me === c);
      if (!x || x.geo !== c.geometry || c.geometry.attributes.position.count !== x.nv) return false;
      if ((c.geometry.index ? c.geometry.index.count : 0) !== x.ni) return false;
      const B = EIMER.get(keyOf(c, sig));
      if (!B || B !== x.B || !B.members.includes(x)) return false;
      n++;
    }
    if (n !== alt.length) return false;
    const t0 = performance.now();
    for (const x of alt) {
      const geo = x.B.mesh.geometry,
        out = {};
      for (const k of Object.keys(geo.attributes)) out[k] = geo.attributes[k].array;
      schreib(x, out, geo.index ? geo.index.array : null);
      for (const k of Object.keys(geo.attributes)) {
        const a = geo.attributes[k];
        a.addUpdateRange(x.v0 * a.itemSize, x.nv * a.itemSize);
        a.needsUpdate = true;
      }
      if (geo.index) {
        geo.index.addUpdateRange(x.i0, x.ni);
        geo.index.needsUpdate = true;
      }
      // the batch's sphere takes the thing's new place in
      const bs = x.me.geometry.boundingSphere || (x.me.geometry.computeBoundingSphere(), x.me.geometry.boundingSphere);
      if (geo.boundingSphere) geo.boundingSphere.union(_sph.copy(bs).applyMatrix4(x.me.matrixWorld));
      x.B.loecher = Math.max(0, x.B.loecher - 1);
      x.B.mesh.visible = true;
      x.me.boundingSphere = AUS;
    }
    for (const B of new Set(alt.map(x => x.B))) B.sig = B.members.map(x => x.me.id + ':' + x.D.fp).join(',');
    D.teile = alt;
    D.alt = null;
    D.drin = true;
    S.zurueck++;
    S.msZurueck = +(performance.now() - t0).toFixed(2);
    return true;
  }
  // ---------------- before every render: what changed ----------------
  // A thing that changed goes back into the batches at this render – merged at most every TAKT ms (a run of changes, the year
  // slider: drawn on its own in between). Not while it is dragged (GB3D.move, marked line: while the drag is on – GBAU.ui.drag,
  // GGGRIFF.S.zug – and RUHE ms after its last move, or till its drop: gb_3d.js pose) or while a handle is dragged (gg/gg_masse.js:
  // the thing is built anew every 120 ms): drawn on its own.
  const TAKT = 100;
  const STILL = 1500; // ms without any change before the holes in the batches are closed (one merge)
  const ZIEHT = new Map(); // id → when it was last moved by hand
  let timer = 0;
  function haelt(id, D, now, griff, zug) {
    if (GB3D.steigt()) return true; // v25-fluss: a whole garden is rising: merged when it stands
    if (D.tuer) {
      // a door leaf: on its own while it is open (or opening), its house is chosen or dragged (E5.1)
      const d = window.DOORS && window.DOORS[id];
      if (!d || d.kind !== 'hinge') return true; // (no such door any more: on its own, safe)
      const gewaehlt =
        (window.GBAU && GBAU.ui && GBAU.ui.sel === D.parent) ||
        (window.GG && GG.sel && GG.sel.art === 'bau' && GG.sel.id === D.parent);
      const gezogen = ZIEHT.has(D.parent) || griff || zug;
      return !tuerDarf(d.t, d.target, gewaehlt, gezogen, true);
    }
    const t = ZIEHT.get(id);
    if (t != null) {
      if (zug || now - t < RUHE) return true;
      ZIEHT.delete(id);
    }
    return griff && !D.neu;
  }
  function pruefe() {
    if (!S.an) return;
    S.checks++;
    if (!ROOT.parent) scene.add(ROOT);
    const now = performance.now(),
      LIVE = GB3D.LIVE,
      griff = !!(window.GGMASSE && window.GGMASSE.zieht),
      // a drag of the Vogelblick's hand or of the plan is still on (the pointer held still a while: no merge either)
      // (V65: … or something is carried on foot, gg/gg_zufuss.js)
      zug = !!(
        (window.GBAU && GBAU.ui && GBAU.ui.drag) ||
        (window.GGGRIFF && GGGRIFF.S && (GGGRIFF.S.zug || GGGRIFF.S.hand))
      );
    for (const [id, L] of LIVE) {
      let D = DING.get(id);
      if (!D || D.L !== L) {
        // new to the garden: into the batches at once (before its first picture); built anew (size, colour, week): as a change
        if (D) raus(D);
        D = { L, fp: fpOf(L), seit: now, drin: false, teile: [], neu: !D, halt: false };
        DING.set(id, D);
        S.aenderung = now;
      } else {
        const fp = fpOf(L);
        if (fp !== D.fp) {
          D.fp = fp;
          D.seit = now;
          S.aenderung = now;
          raus(D);
        }
      }
    }
    for (const [id, L] of LIVE) {
      for (const k of L.doors) {
        // garten-buendel-plan E5.1: the door leaves of the thing - into the batches while closed, on their own while
        // open, chosen, or the house is dragged (the group is re-created on a move: re-point the entry, re-add meshes)
        const d = window.DOORS && window.DOORS[k];
        if (!d || d.kind !== 'hinge') continue;
        let D = DING.get(k);
        if (!D || D.L.group !== d.group) {
          if (D) raus(D);
          D = {
            L: { it: { id: k }, group: d.group },
            tuer: true,
            parent: id,
            fp: fpOf({ it: { id: k }, group: d.group }),
            seit: now,
            drin: false,
            teile: [],
            neu: !D,
            halt: false,
          };
          DING.set(k, D);
          S.aenderung = now;
        } else {
          const fp = fpOf({ it: { id: k }, group: d.group });
          if (fp !== D.fp) {
            D.fp = fp;
            D.seit = now;
            S.aenderung = now;
            raus(D);
          }
        }
      }
    }
    for (const [id, D] of DING) {
      if (D.tuer) {
        // a door leaf: gone when its house left the plan or this door is off
        const P = LIVE.get(D.parent);
        if (!P || P.doors.indexOf(id) < 0) {
          raus(D);
          DING.delete(id);
          S.aenderung = now;
        }
      } else if (!LIVE.has(id)) {
        raus(D); // (its ranges degenerate; they go when the batches are merged anew)
        DING.delete(id);
        S.aenderung = now;
      }
    }
    // a batch of nothing but things that went or were built anew goes at once (its geometry given back: no batch kept for nothing)
    for (const B of BERUEHRT) if (EIMER.get(B.key) === B && B.members.every(x => DING.get(x.id) !== x.D)) wegEimer(B);
    BERUEHRT.clear();
    const darf = !(now - S.letzte < TAKT);
    let brauche = false,
      warten = 0,
      ziehen = false;
    for (const [id, D] of DING) {
      if (D.drin) continue;
      // (v25-fluss: a model that sways or is used changes in every picture – it is drawn on its own until it has stood still for a moment)
      D.halt = haelt(id, D, now, griff, zug) || (!D.neu && D.L.it.typ === 'ding' && now - D.seit < 600);
      if (D.halt) {
        warten++;
        if (ZIEHT.has(id)) ziehen = true;
      } else if (D.alt && zurueck(D, id)) continue;
      else if (!D.neu && !zeigt(D, id)) {
        // hidden (the year slider, „Vorher“, a phase shown): nothing to draw – its places stay, empty, for when it shows again
        D.drin = true;
        D.teile = [];
      } else if (D.neu || darf) brauche = true;
      else warten++;
    }
    // the holes of things that went or were built anew: closed once nothing has changed for STILL ms (a slider, a run of clicks:
    // none); the places of hidden things stay for them (shown again: back without a merge)
    let tote = false;
    for (const B of EIMER.values()) if (B.loecher && B.members.some(x => DING.get(x.id) !== x.D)) tote = true;
    if (!brauche && !warten && tote && now - S.aenderung >= STILL) brauche = true;
    if (S.rest) brauche = true; // v25-fluss
    // v26-fluss: a garden rises a few things a picture – merged anew with each of them, a meadow's net was written ten times over. They wait for each other,
    // drawn one by one until then
    if (brauche && GB3D.steigt && GB3D.steigt()) {
      let n = 0;
      for (const D of DING.values()) if (!D.drin && !D.halt) n++;
      if (n < 18) {
        brauche = false;
        if (!timer)
          timer = setTimeout(() => {
            timer = 0;
            markDirty();
          }, 120);
      }
    }
    if (brauche) neu(now, darf);
    let solo = 0,
      drin = 0;
    for (const D of DING.values()) {
      if (D.drin) drin++;
      else solo++;
    }
    S.solo = solo;
    S.dinge = drin;
    // a frame when the waiting is over (the picture does not change; the calls go down, the holes close)
    if ((solo || (tote && !brauche)) && !timer)
      timer = setTimeout(
        () => {
          timer = 0;
          markDirty();
        },
        (solo ? (ziehen ? RUHE : TAKT) : STILL) + 10
      );
  }
  // whether a thing draws anything now (its group shown and in the scene, a mesh of it visible)
  function zeigt(D, id) {
    const g = D.L.group;
    if (!(g.visible && g.parent === scene)) return false;
    for (const c of meshes(D.L, id)) if (offen(c, D)) return true;
    return false;
  }
  // gb_3d.js (marked lines): a thing moved by hand (a drag: drawn on its own, no merge per frame) and put down (pose: back in)
  function zieht(id) {
    if (S.an) ZIEHT.set(id, performance.now());
  }
  function steht(id) {
    ZIEHT.delete(id);
  }
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (r, sc, cam, rt) {
    if (prev) prev.call(this, r, sc, cam, rt);
    try {
      const t0 = performance.now(),
        m0 = S.merges,
        z0 = S.zurueck;
      pruefe();
      // what the look before every render costs (frames without a merge or a return: those are counted in S.ms, S.msZurueck)
      if (S.merges === m0 && S.zurueck === z0) {
        S.msBlick = +(performance.now() - t0).toFixed(3);
        if (S.checks > 20) S.msBlickMax = Math.max(S.msBlickMax, S.msBlick);
      }
    } catch (e) {
      // never in the way of a picture: everything drawn on its own
      if (!S.err) console.warn('gbbuendel', e);
      S.err = String((e && e.message) || e);
      schalte(false);
    }
  };
  // on (true) or off (false): off, every thing is drawn on its own again (the batches given back); → whether it is on
  function schalte(an) {
    an = !!an;
    if (an === S.an) return S.an;
    S.an = an;
    if (!an) {
      for (const D of DING.values()) raus(D);
      DING.clear();
      for (const B of [...EIMER.values()]) wegEimer(B);
      if (ROOT.parent) ROOT.parent.remove(ROOT);
      S.eimer = S.dinge = S.teile = S.tris = S.solo = 0;
    }
    markDirty(true);
    return S.an;
  }
  // ---------------- the furniture of a closed house (gg/gg_innen.js asks, marked line) ----------------
  const GLASDACH = new WeakMap();
  const gewaehlt = id =>
    (window.GBAU && GBAU.ui && GBAU.ui.sel === id) || (window.GG && GG.sel && GG.sel.art === 'bau' && GG.sel.id === id);
  // → false when the furniture of the house of L is better not drawn now: closed (walls, no glass walls or roof), not chosen, no lamp
  // burning in it, and the camera outside farther than NAH m from its walls (from there one sees nothing inside through the roof or a
  // window)
  function innen(L) {
    if (!S.an || !L || !L.B || !L.group) return true;
    const fa = L.B.facts || {};
    if (!fa.geschlossen || fa.glas || gewaehlt(L.it.id)) return true;
    if (!GLASDACH.has(L.B))
      GLASDACH.set(
        L.B,
        L.B.parts.some(p => p.m === 'dach_glas')
      );
    if (GLASDACH.get(L.B)) return true;
    // a lamp burns in it (gg/gg_nutzen.js): its glow may show through a window at night – kept
    const N = window.GGNUTZEN;
    if (N && N.LAMPEN) for (const lp of N.LAMPEN.values()) if (lp.id === L.it.id && lp.an) return true;
    const cam = window.GAME && GAME.cam;
    if (!cam) return true;
    const p = cam.position,
      f = L.B.foot || { hx: 0, hy: 0 },
      d =
        Math.hypot(p.x - L.it.x, -p.z - L.it.y, p.y - (L.gz || 0)) - Math.hypot(f.hx || 0, (f.hy || 0) + (f.ver || 0));
    return d < NAH;
  }
  // for the tests and the feature doc: the batches by material name
  function liste() {
    return [...EIMER.values()].map(B => ({
      m: B.mesh.material.name || B.mesh.material.type,
      n: B.members.length,
      sh: B.mesh.castShadow,
      ro: B.mesh.renderOrder,
      v: B.mesh.geometry.attributes.position.count,
    }));
  }
  // in which batch the meshes of a thing are (tests): [{ key, v0, nv }]
  const von = id => {
    const D = DING.get(id);
    return D && D.drin ? D.teile.map(x => ({ key: x.B.key, v0: x.v0, nv: x.nv, ni: x.ni || 0 })) : [];
  };
  return { S, schalte, innen, liste, von, zieht, steht, ROOT, RUHE, TAKT, NAH, pruefe };
})();
window.GBBUENDEL = GBBUENDEL;
