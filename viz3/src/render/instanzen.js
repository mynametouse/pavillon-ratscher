// ===================== v26-fluss: what is the same is drawn at once (INSTANZEN) =====================
// The trees, the hedges, the cars at the road are instanced cell by cell, so that what lies behind one's back is left out – from above, over a finished garden,
// all cells are in view and one birch was nine calls with one tree each. Here the cells in view that share form, material and state are drawn as one: one mesh
// per kind with the places of all of them, written anew only when another cell comes into view, changes its level or its count. Nothing more is drawn than before
// (only cells in view are in it), no new shader (the same material, the same kind of mesh), and the cells themselves stay as they are: their levels, their
// thinning, their shadows (the sun's pass draws them one by one as before) go on; in the picture they are skipped (render/werte.js).
//   INSTANZEN.S             { an, gruppen, gespart (calls in the last picture), geschrieben }          INSTANZEN.schalte(an)     ?noinstanzen: off
import * as THREE from 'three';
import { QS, R, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { WERTE } from './werte.js';
export const INSTANZEN = (() => {
  const S = { an: !QS.has('noinstanzen') && WERTE.S.an, gruppen: 0, gespart: 0, geschrieben: 0, unruhig: 0 };
  const MAX = 400, // places in one cell: more than that (blades of grass) is worth its own call …
    KLEIN = 8, // … but not of cards of up to so many triangles (the forests far away): up to MAXK
    MAXK = 2500,
    FEST = 24000, // triangles: a kind with no more than that is written with all its cells, also those behind one's back – then turning round writes nothing
    NIE = () => {},
    BR = THREE.Object3D.prototype.onBeforeRender,
    AR = THREE.Object3D.prototype.onAfterRender,
    ROOT = new THREE.Group();
  ROOT.name = 'instanzen';
  ROOT.matrixAutoUpdate = false;
  ROOT.userData.noMerge = true;
  let G = []; // { key, me, L: [{ o, an, n, v, c }], cap, neu, ruhe }
  const dreiecke = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const geht = o =>
    o.isInstancedMesh &&
    !Array.isArray(o.material) &&
    o.material &&
    o.geometry.attributes.position &&
    o.instanceMatrix.count <= (dreiecke(o.geometry) <= KLEIN ? MAXK : MAX) &&
    !o.morphTexture &&
    !o.userData.instanzen &&
    o.onBeforeRender === BR &&
    o.onAfterRender === AR;
  // the same form: the same object – or, of a card, the same few numbers (every cell of a forest was given a cross of its own)
  const FORM = new WeakMap();
  function form(g) {
    let k = FORM.get(g);
    if (k === undefined) {
      k = 'g' + g.id;
      const A = Object.entries(g.attributes);
      if (
        dreiecke(g) <= KLEIN &&
        g.drawRange.count === Infinity &&
        A.every(([, a]) => a.isBufferAttribute && a.array && a.count < 40)
      )
        k = JSON.stringify(
          A.map(([n, a]) => [n, a.itemSize, a.normalized, Array.from(a.array)]).concat([
            g.index ? Array.from(g.index.array) : 0,
          ])
        );
      FORM.set(g, k);
    }
    return k;
  }
  // one mesh per form, material and state
  function suche() {
    const by = new Map();
    scene.traverse(o => {
      if (!geht(o)) return;
      const k = [
        o.geometry.id,
        o.material.id,
        +o.receiveShadow,
        o.renderOrder,
        o.layers.mask,
        o.instanceColor ? 1 : 0,
      ].join('|');
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(o);
    });
    const alt = new Map(G.map(g => [g.key, g]));
    G = [];
    for (const [key, L] of by) {
      if (L.length < 2) continue;
      const cap = L.reduce((s, o) => s + o.instanceMatrix.count, 0),
        da = alt.get(key);
      if (da && da.cap >= cap && da.L.length === L.length && da.L.every((e, i) => e.o === L[i])) {
        G.push(da);
        alt.delete(key);
        continue;
      }
      const o = L[0],
        me = new THREE.InstancedMesh(o.geometry, o.material, cap);
      if (o.instanceColor) me.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      me.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      me.name = 'instanzen';
      me.castShadow = false;
      me.receiveShadow = o.receiveShadow;
      me.renderOrder = o.renderOrder;
      me.layers.mask = o.layers.mask;
      me.frustumCulled = false; // (only cells in view are in it)
      me.matrixAutoUpdate = false;
      me.visible = false;
      me.count = 0;
      me.raycast = NIE; // (a ray meets the cells)
      Object.assign(me.userData, { noMerge: true, instanzen: true });
      ROOT.add(me);
      G.push({
        key,
        me,
        cap,
        fest: dreiecke(o.geometry) * cap <= FEST,
        L: L.map(q => ({ o: q, an: false, n: -1, v: -1, c: -1 })),
        wechsel: 0,
        aus: false,
      });
    }
    for (const g of alt.values()) {
      for (const e of g.L) e.o._zusammen = false;
      ROOT.remove(g.me);
      g.me.dispose();
    }
    if (!ROOT.parent) scene.add(ROOT);
    S.gruppen = G.length;
  }
  const F = new THREE.Frustum(),
    PM = new THREE.Matrix4(),
    MM = new THREE.Matrix4(),
    EINS = new THREE.Matrix4();
  const da = (o, cam) => {
    if (!(o.count > 0) || !o.layers.test(cam.layers)) return false;
    for (let a = o; a !== scene; a = a.parent) if (!a || !a.visible) return false;
    return true;
  };
  function schreibe(g) {
    const M = g.me.instanceMatrix.array,
      C = g.me.instanceColor && g.me.instanceColor.array;
    let n = 0;
    for (const e of g.L) {
      if (!e.an) continue;
      const o = e.o,
        A = o.instanceMatrix.array;
      if (o.matrixWorld.equals(EINS)) M.set(A.subarray(0, o.count * 16), n * 16);
      else
        for (let i = 0; i < o.count; i++)
          MM.fromArray(A, i * 16)
            .premultiply(o.matrixWorld)
            .toArray(M, (n + i) * 16);
      if (C) C.set(o.instanceColor.array.subarray(0, o.count * 3), n * 3);
      n += o.count;
    }
    g.me.count = n;
    g.me.instanceMatrix.needsUpdate = true;
    if (C) g.me.instanceColor.needsUpdate = true;
    S.geschrieben++;
  }
  // before every picture: which cells are in it; a kind with two or more of them is drawn at once
  function vor(cam) {
    F.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let gespart = 0;
    for (const g of G) {
      let n = 0,
        neu = false,
        inhalt = false;
      for (const e of g.L) {
        const o = e.o,
          sicht = !g.aus && o.parent !== null && da(o, cam),
          blick = sicht && (o.frustumCulled === false || F.intersectsObject(o)),
          an = g.fest ? sicht : blick;
        if (blick) n++;
        const v = o.instanceMatrix.version,
          c = o.instanceColor ? o.instanceColor.version : 0;
        if (an !== e.an) neu = true;
        else if (an && (o.count !== e.n || v !== e.v || c !== e.c)) neu = inhalt = true;
        e.an = an;
        e.n = o.count;
        e.v = v;
        e.c = c;
      }
      const zus = n > 1;
      for (const e of g.L) e.o._zusammen = zus && e.an;
      if (zus && (neu || !g.war)) schreibe(g);
      // (what moves by itself – birds, blades in the hand – would be written in every picture: left alone)
      if (inhalt && ++g.wechsel > 40) {
        g.aus = true;
        S.unruhig++;
      }
      g.war = zus;
      g.me.visible = zus;
      if (zus) gespart += n - 1;
    }
    S.gespart = gespart;
  }
  const alt = scene.onBeforeRender;
  scene.onBeforeRender = function (r, sc, cam, rt) {
    if (alt) alt.call(this, r, sc, cam, rt);
    if (S.an && G.length) vor(cam);
  };
  function schalte(an) {
    S.an = !!an && WERTE.S.an;
    if (!S.an) {
      for (const g of G) {
        g.me.visible = g.war = false;
        for (const e of g.L) e.o._zusammen = false;
      }
      S.gespart = 0;
    }
    markDirty();
  }
  // new kinds are looked for when the number of forms has changed, at most every three seconds
  let t = 2,
    formen = -1;
  KERN.tick(dt => {
    t += dt;
    if (!S.an || t < 3) return;
    t = 0;
    const n = R.info.memory.geometries + scene.children.length * 1e5;
    if (n === formen) return;
    formen = n;
    suche();
  }, 'render/instanzen');
  return {
    S,
    schalte,
    suche,
    get gruppen() {
      return G;
    },
  };
})();
window.INSTANZEN = INSTANZEN;
