// ---------------- garden trees: procedural ez-tree models (bark + leaf textures), instanced ----------------
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Tree } from '../eztree/tree.js';
import { BASE, QS, R, rnd, rr, scene, V } from '../core/head.js';
import {
  cellsOf,
  GI,
  instanceVariants,
  LM,
  markDirty,
  MODELS,
  patchSV,
  SV,
  VEG,
  vegReady,
  whenLoaded,
} from '../core/assets.js';
import { bldRects, BUILD, COL } from '../core/geo.js';
import { STREAM } from './stream_geo.js';
import { GEO_REAL, inLake, PATHS, S0 } from './env.js';
import { inLocal } from './site_base.js';
import { LAGE } from '../core/gartenrahmen.js';
import { BAUMSPAET } from '../grund/tempo/baum_spaet.js';
import { LADEVORRAT } from '../boot/laden_vorrat.js';
import { BAUMARTEN } from './baum_arten.js'; // natur-baeume
import { BAUMKRONE } from './baum_krone.js'; // natur-baeume
import { BAUMLICHT } from './baum_licht.js'; // natur-baeume
// lage: the site's border, its trees and the store at the south end are kept as drawn (SITE.garden, .trees, .garage); here they are where
// they really lie (without ?lage=echt the very same lists)
const echt = L => (LAGE.an && L ? L.map(p => LAGE.nach(p[0], p[1])) : L),
  GARTEN = echt(S0.garden),
  STORE = echt(S0.garage);
globalThis.EZ_TREE_BASE = BASE + 'tree/';
globalThis.EZ_TREE_MANAGER = LM;
// natur-baeume (22.12.2026, Falko: „Jetzt sehen alle etwas trist und langweilig aus“): the kinds (garden/baum_arten.js), how a crown takes the light
// (garden/baum_krone.js, once at the build) and how its leaves do (garden/baum_licht.js, in their material)
const TREE_KINDS = BAUMARTEN.LISTE;
const leafDepthMats = {},
  LODK = {
    get value() {
      return VEG.lodK; // the render tier's factor on the levels' distances (render/render.js applyTier)
    },
  };
// feat/wetter: each leaf material built here is handed to TREEHOOK.leaf right after it is made, before anything draws it (the weather's
// sway and snow – wetter/wx_wind.js; the garden planner's own kinds then share the garden's programs)
export const TREEHOOK = { leaf: null };
// natur-baeume: the material of leaves – how they take the light (BAUMLICHT, before every other patch), the garden's light, the weather's sway and
// snow. One program for all of them, also for the leaves on the ground (garden/baum_boden.js: flach)
export function blattStoff(map, color, { test = 0.5, px = 512, flach = 0, raum = false } = {}) {
  const leaf = patchSV(
    BAUMLICHT.blatt(
      new THREE.MeshStandardMaterial({
        color,
        map,
        alphaTest: test,
        side: THREE.DoubleSide,
        roughness: 0.8,
        envMapIntensity: 0.6,
        vertexColors: true,
      }),
      { px, flach, weit: LODK, raum }
    )
  );
  leaf.userData.leaf = true;
  if (TREEHOOK.leaf) TREEHOOK.leaf(leaf); // feat/wetter
  return leaf;
}
// natur-start: a net as plain rows of numbers and back (what is put away for the next visit: boot/laden_vorrat.js)
const reihen = g => ({
    a: Object.entries(g.attributes).map(([n, q]) => [n, q.array, q.itemSize, q.normalized]),
    i: g.index && g.index.array,
    b: g.boundingBox && Float64Array.of(...g.boundingBox.min, ...g.boundingBox.max),
    s: g.boundingSphere && Float64Array.of(...g.boundingSphere.center, g.boundingSphere.radius),
  }),
  netzAus = q => {
    const g = new THREE.BufferGeometry();
    for (const [n, a, k, norm] of q.a) g.setAttribute(n, new THREE.BufferAttribute(a, k, norm));
    if (q.i) g.setIndex(new THREE.BufferAttribute(q.i, 1));
    if (q.b) g.boundingBox = new THREE.Box3(new THREE.Vector3(...q.b.slice(0, 3)), new THREE.Vector3(...q.b.slice(3)));
    if (q.s) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...q.s.slice(0, 3)), q.s[3]);
    return g;
  };
// the shape of a kind: the bark near, from 30 m and from 110 m (b, m, f), the leaves (l), its height and radius. Depends on the options and the kind's look alone
function gestalt(t, k) {
  t.generate();
  const bg = t.branchesMesh.geometry,
    lg = t.leavesMesh.geometry;
  bg.computeBoundingBox();
  lg.computeBoundingBox();
  if (k.look && k.look.flach) BAUMKRONE.flach([bg, lg], lg.boundingBox.max.y, k.look.flach); // (a stone pine)
  const bb = bg.boundingBox.clone().union(lg.boundingBox);
  const H = bb.max.y - Math.max(0, bb.min.y),
    Rr = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
  // natur-baeume: how much light comes to each place in the crown, worked out once – the leaves' normals (outwards, clump by clump, not one
  // ball) and their greens, the shade on the boughs, the trunk's foot with its roots and its moss (k.look: a kind's own way)
  const F = BAUMKRONE.licht(lg, k.look);
  BAUMKRONE.laub(lg, F, k.look);
  const fuss = (k.look && k.look.fuss) ?? BAUMKRONE.STANDARD.fuss;
  BAUMKRONE.wurzel(bg, t.branchMeta, H, fuss, k.seed);
  if (k.look && k.look.knorrig) BAUMKRONE.knorrig(bg, t.branchMeta, k.look.knorrig); // (an olive)
  BAUMKRONE.rinde(bg, F, H, k.look);
  BAUMKRONE.knoten(bg, t.branchMeta, H, k.look && k.look.knoten);
  if (k.viertel != null) BAUMARTEN.viertel(lg, k.viertel); // (a quarter of a picture of four: the hedge)
  // V17g: the bark's levels of detail (barkLOD): without the twigs from 30 m, only the stem and the main boughs from 110 m
  const L = t.options.branch.levels,
    meta = t.branchMeta || [],
    bgMid = meta.length ? barkLOD(bg, meta, L >= 2 ? L - 1 : L, 0.5, 0.5) : null,
    bgFar = meta.length ? barkLOD(bg, meta, Math.min(1, Math.max(0, L - 1)), 0.34, 0.4) : null;
  if (meta.length && fuss > 0)
    for (const [g, kSeg] of [
      [bgMid, 0.5],
      [bgFar, 0.4],
    ])
      BAUMKRONE.fuss(g, Math.max(3, Math.round(meta[0][2] * kSeg)), fuss);
  return {
    b: reihen(bg),
    m: bgMid && reihen(bgMid),
    f: bgFar && reihen(bgFar),
    l: reihen(lg),
    m2: Float64Array.of(H, Rr),
  };
}
export function buildTreeKind(k) {
  const t = new Tree();
  t.loadPreset(k.preset, true); // natur-baeume: generated once, below
  t.options.seed = k.seed;
  if (k.mod) k.mod(t.options);
  if (BAUMARTEN.PLANER[k.key]) BAUMARTEN.PLANER[k.key](t.options); // natur-baeume: what is planted in the planner
  t.options.leaves.tint = k.tint;
  // natur-start: its shape – bark, twigs, leaves and how the light falls on them – is the same at every start (boot/laden_vorrat.js)
  const G = LADEVORRAT.hole('baum ' + JSON.stringify([k.seed, k.viertel, k.look, t.options]), () => gestalt(t, k));
  if (!t.leaves) {
    // (nothing was grown now: its two materials, with their pictures, are made all the same)
    t.rindenstoff();
    t.blattstoff();
  }
  const [H, Rr] = G.m2,
    bg = netzAus(G.b),
    lg = netzAus(G.l),
    bgMid = G.m ? netzAus(G.m) : bg,
    bgFar = G.f ? netzAus(G.f) : bg;
  const om = t.branchesMesh.material,
    ol = t.leavesMesh.material;
  const bark = patchSV(
    BAUMLICHT.holz(
      new THREE.MeshStandardMaterial({
        color: om.color,
        map: om.map || null,
        normalMap: om.normalMap || null,
        roughnessMap: om.roughnessMap || null,
        aoMap: om.aoMap || null,
        roughness: 1,
        envMapIntensity: 1.1, // natur-baeume: boughs in a light crown are brown, not black
        vertexColors: true, // natur-baeume
      })
    )
  );
  const art = {
    // V48: a tree's boughs keep out of the houses; a shrub makes room as a whole (gbau/gb_strauch.js), a climber belongs on its wall (raum: false)
    raum: k.viertel == null && k.raum !== false,
    test: Math.max(0.35, ol.alphaTest || 0.5),
    // (the kit's own twigs hold some thirty large leaves a card, the painted sprays some hundred: how far off they are still seen)
    px:
      k.viertel != null
        ? 256
        : /^laub_/.test(t.options.leaves.type)
          ? 512
          : t.options.leaves.type === 'pine'
            ? 256
            : 128,
  };
  const leaf = blattStoff(ol.map, ol.color, art);
  // (natur-baeume: one a picture, not one a preset – the kinds of one preset wear different leaves)
  const bild = t.options.leaves.type + (art.raum ? '' : '|');
  if (!leafDepthMats[bild])
    leafDepthMats[bild] = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: ol.map,
      alphaTest: leaf.alphaTest,
    });
  if (k.viertel != null) {
    // (the stems in the leaves' mesh throw their shadow too: einNetz)
    leafDepthMats[bild].onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n if ( vMapUv.x > 1.5 ) diffuseColor.a = 1.0;'
      );
    };
    leafDepthMats[bild].customProgramCacheKey = () => 'laub, holz';
  }
  if (art.raum && !leafDepthMats[bild].userData.raum) {
    BAUMLICHT.schatten(leafDepthMats[bild], true);
    leafDepthMats[bild].userData.raum = true;
  }
  return {
    bg,
    bgMid,
    bgFar,
    lg,
    bark,
    leaf,
    depth: leafDepthMats[bild],
    H,
    R: Rr,
    items: [],
    hoch: k.hoch,
    strauch: k.viertel != null,
    eigen: () => blattStoff(ol.map, ol.color, art), // natur-baeume: the same leaves in a material of one's own (garden/laub_jahr.js)
  };
}
// V17g: a coarser bark from the rings of the full model, so nothing moves when the level changes: branches up to maxLevel, of each about
// kSec of its rings and kSeg of its sides (at least 3). The bark was the largest cost of a frame (the alder alone 10 000 triangles, drawn
// even 250 m away) and of every shadow map.
export function barkLOD(bg, meta, maxLevel, kSec, kSeg) {
  const P = bg.attributes.position.array,
    N = bg.attributes.normal.array,
    C = bg.attributes.color ? bg.attributes.color.array : null, // natur-baeume
    L = []; // a branch: where it begins, its rings and sides, … of how many each is drawn
  let ecken = 0,
    dreiecke = 0;
  for (const [off, sec, seg, lv] of meta) {
    if (lv > maxLevel) continue;
    const ns = Math.max(1, Math.round(sec * kSec)),
      ng = Math.max(3, Math.round(seg * kSeg));
    L.push([off, sec, seg, ns, ng]);
    ecken += (ns + 1) * (ng + 1);
    dreiecke += ns * ng * 2;
  }
  const pos = new Float32Array(ecken * 3),
    nor = new Float32Array(ecken * 3),
    col = C && new Float32Array(ecken * 3),
    uv = new Float32Array(ecken * 2),
    idx = new (ecken > 65535 ? Uint32Array : Uint16Array)(dreiecke * 3);
  let e = 0,
    d = 0;
  for (const [off, sec, seg, ns, ng] of L) {
    const base = e;
    for (let m = 0; m <= ns; m++) {
      const i = Math.round((m * sec) / ns);
      for (let k = 0; k <= ng; k++, e++) {
        const v = (off + i * (seg + 1) + Math.round((k * seg) / ng)) * 3;
        for (let j = 0; j < 3; j++) {
          pos[e * 3 + j] = P[v + j];
          nor[e * 3 + j] = N[v + j];
          if (C) col[e * 3 + j] = C[v + j];
        }
        uv[e * 2] = k / ng;
        uv[e * 2 + 1] = m % 2;
      }
    }
    for (let m = 0; m < ns; m++)
      for (let k = 0; k < ng; k++) {
        const a = base + m * (ng + 1) + k,
          c = a + ng + 1;
        idx[d++] = a;
        idx[d++] = c;
        idx[d++] = a + 1;
        idx[d++] = a + 1;
        idx[d++] = c;
        idx[d++] = c + 1;
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (C) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
// the leaf cards' levels: all near, not half of them (enlarged) from 30 m, a fifth (more enlarged) from 110 m – the same cards, a subset each.
// natur-baeume: nothing jumps between them. Each card knows what becomes of it at the next level (attribute karte: its corner's way from the
// card's middle, and 1 grows / −1 goes before 30 m, 2 / −2 before 110 m): the leaf material (garden/baum_licht.js) lets it grow or shrink on
// the way there, tree by tree – a cell's levels change at the distance of its nearest edge, so each of its trees is there already
const STUFEN = [
  [0.45, 1.4],
  [0.22, 1.96],
];
export function treeLeafLevels(K) {
  if (K.fest) return K.gbStufen; // (a palm, a cactus: built three times over, gbau/gb_suedform_rein.js)
  if (!K.lgFar) K.lgFar = thinCards(K.lg, ...STUFEN[0]);
  if (!K.lgFar2) K.lgFar2 = thinCards(K.lg, ...STUFEN[1]);
  // (the same corners in every level: only where they lie differs – the rest is there once)
  for (const g of [K.lgFar, K.lgFar2])
    for (const n of ['normal', 'uv', 'color']) if (K.lg.attributes[n]) g.setAttribute(n, K.lg.attributes[n]);
  if (!K.lg.attributes.karte)
    [K.lg, K.lgFar].forEach((g, st) => {
      const P = g.attributes.position.array,
        ix = K.lg.index.array,
        A = new Float32Array((P.length / 3) * 4);
      for (let q = 0; q < ix.length / 6; q++) {
        const i0 = ix[q * 6],
          p = i0 * 3,
          geht = zufallKarte(q) > STUFEN[st][0] ? -1 - st : 1 + st;
        for (let j = 0; j < 3; j++) {
          const m = P[p + j] / 4 + P[p + 3 + j] / 4 + P[p + 6 + j] / 4 + P[p + 9 + j] / 4;
          for (let k = 0; k < 4; k++) A[(i0 + k) * 4 + j] = P[p + k * 3 + j] - m;
        }
        for (let k = 0; k < 4; k++) A[(i0 + k) * 4 + 3] = geht;
      }
      g.setAttribute('karte', new THREE.BufferAttribute(A, 4));
    });
  return [K.lg, K.lgFar, K.lgFar2];
}
// natur-baeume: a shrub's thin stems and its leaves in one mesh – half the draw calls of the hedge, and the stems sway with the leaves. The stems come
// first in the index (userData.holz entries: garden/laub_jahr.js draws them alone in winter), beside the picture (uv.x + 2: garden/baum_licht.js)
function einNetz(bg, lg) {
  const nb = bg.attributes.position.count,
    nl = lg.attributes.position.count,
    G = new THREE.BufferGeometry();
  for (const [n, k] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
    ['color', 3],
    ['karte', 4],
  ]) {
    const A = new Float32Array((nb + nl) * k);
    if (bg.attributes[n]) A.set(bg.attributes[n].array);
    if (lg.attributes[n]) A.set(lg.attributes[n].array, nb * k);
    if (n === 'uv') for (let i = 0; i < nb; i++) A[i * 2] += 2;
    G.setAttribute(n, new THREE.BufferAttribute(A, k));
  }
  G.setIndex([...bg.index.array, ...Array.from(lg.index.array, v => v + nb)]);
  G.userData.holz = bg.index.count;
  G.computeBoundingBox();
  G.computeBoundingSphere();
  return G;
}
export const TREES = {};
const treeTrunks = [];
export const TREEG = new THREE.Group();
TREEG.userData.noMerge = true;
scene.add(TREEG);
window.TREEG = TREEG; // trees within 55 m: hidden in the plan view on request
// garten-bestand (V20s): the trees of today (S0.trees by index) – the instances that draw each and its trunk's collider, so that a
// draft of the garden mode can fell one (gbau/gb_bestand.js): idx → { inst: [[InstancedMesh, i] …], col: index in COL | null }
export const BAUMREG = new Map();
window.BAUMREG = BAUMREG;
const baumReg = idx => {
  if (idx == null) return null;
  if (!BAUMREG.has(idx)) BAUMREG.set(idx, { inst: [], col: null });
  return BAUMREG.get(idx);
};
const GLBT = { fir: [], smalltree: [] };
// natur-baeume: every tree and shrub of the garden as it was planted, { kind, x, y, h, r, phEnd, idx } – what lies under them follows it
export const BAUMLISTE = [];
window.BAUMLISTE = BAUMLISTE; // (natur-insekten: bees in the fruit trees of today while they are in blossom, tiere/insekten_orte.js)
// v25-sinn: the shrubs of today, the ones that make room for what is planned (gbau/gb_strauch.js): { kind, x, y, h, r, inst: [[InstancedMesh, i] …], col }
export const STRAUCHREG = [];
window.STRAUCHREG = STRAUCHREG;
// phEnd: the tree is there until that construction phase only (a tree of today where the plan builds) – own group, collider until then
// idx: the index of a tree of today in S0.trees (garten-bestand: BAUMREG)
// s: a shrub's entry in STRAUCHREG (v25-sinn)
function addTreeInst(kind, x, y, h, r, phEnd, idx, s) {
  BAUMLISTE.push({ kind, x, y, h, r, phEnd, idx });
  const reg = baumReg(idx);
  if (phEnd != null && TREES[kind]) {
    TREES[kind].items.push([x, y, h, r, phEnd, idx]);
    treeTrunks.push([x, y, Math.min(0.28, 0.06 + h * 0.012), phEnd, idx]);
    return;
  }
  if (kind === 'pine' && MODELS.fir) {
    GLBT.fir.push({ x, y, rot: eigenheit(x, y, 4) * 6.283, s: (h / 14.08) * rr(0.95, 1.05), inst: reg && reg.inst });
    treeTrunks.push([x, y, 0.2, undefined, idx]);
    return;
  }
  if (kind === 'apple' && MODELS.smalltree) {
    const s = Math.min(h / 3.4, 1.9) * rr(0.9, 1.05);
    // natur-baeume: one turn for the whole tree (rot) – without it instanceVariants throws the dice for every part of a model: trunk, boughs and
    // leaves each stood turned their own way, the boughs never met the trunk
    GLBT.smalltree.push({
      x,
      y,
      // V48: the model stands on a flat grey cake of the ground it was taken from, two feet across: that lies under the lawn now
      z: -0.078 * s,
      rot: eigenheit(x, y, 4) * 6.283,
      s: [s * rr(0.9, 1.1), s, s * rr(0.9, 1.1)],
      inst: reg && reg.inst,
    });
    treeTrunks.push([x, y, 0.16, undefined, idx]);
    return;
  }
  const K = TREES[kind];
  if (!K) return;
  K.items.push([x, y, h, r, undefined, idx, s]);
  treeTrunks.push([x, y, Math.min(0.28, 0.06 + h * 0.012), undefined, idx, s]);
}
// distant trees: a third of the leaf cards, each card enlarged (same crown density from afar, a third of the triangles)
function zufallKarte(q) {
  const h = Math.sin(q * 12.9898) * 43758.5453;
  return h - Math.floor(h);
}
export function thinCards(geo, keep, grow) {
  const g2 = geo.clone(),
    idx = geo.index.array,
    P = g2.attributes.position.array,
    out = new idx.constructor(idx.length);
  let n = 0;
  for (let q = 0; q < idx.length / 6; q++) {
    if (zufallKarte(q) > keep) continue;
    const p = idx[q * 6] * 3;
    // each corner away from the card's middle
    for (let j = p; j < p + 3; j++) {
      const c = (P[j] + P[j + 3] + P[j + 6] + P[j + 9]) * 0.25;
      for (let k = j; k < p + 12; k += 3) P[k] = (P[k] - c) * grow + c;
    }
    for (let k = 0; k < 6; k++) out[n++] = idx[q * 6 + k];
  }
  g2.setIndex(new THREE.BufferAttribute(out.slice(0, n), 1));
  return g2;
}
const sector8 = it => Math.floor((Math.atan2(it.x - 2, it.y - 2) + Math.PI) / (Math.PI / 4));
// the trees of today that stand where the plan builds (the hall, the log store): one group per last phase, hidden by the phase switch
// (game/walkable.js applyVisibility reads userData.ph / phEnd); the near/far switch of the crowns inside stays as it is
const PHG = new Map();
function phaseGroup(phEnd) {
  let g = PHG.get(phEnd);
  if (!g) {
    g = new THREE.Group();
    g.userData.ph = 0;
    g.userData.phEnd = phEnd;
    g.userData.noMerge = true;
    g.visible = (window.PHASE ?? 0) < phEnd;
    TREEG.add(g);
    PHG.set(phEnd, g);
  }
  return g;
}
// natur-baeume: a tree's own chance from its place, 0…1 (k: which)
const eigenheit = (x, y, k) => {
    const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453;
    return v - Math.floor(v);
  },
  Q_NEIG = new THREE.Quaternion(),
  ACHSE = new THREE.Vector3();
function flushTreeInst() {
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0);
  for (const K of Object.values(TREES)) {
    if (!K.items.length) continue;
    const near = [],
      far = [];
    for (const a of K.items) (Math.hypot(a[0] - 2, a[1] - 2) < 55 ? near : far).push({ x: a[0], y: a[1], a });
    let LG = treeLeafLevels(K);
    if (K.strauch) LG = K.eins = K.eins || [K.bg, K.bgMid, K.bgFar].map((b, j) => einNetz(b, LG[j])); // natur-baeume
    // one InstancedMesh per 24 m cell in the garden (trees behind the camera are not drawn); the thinned ring outside is one mesh per kind
    const cellKey = it => (it.a[4] ?? '') + ':' + Math.floor(it.x / 24) + ':' + Math.floor(it.y / 24);
    for (const [grp, isFar] of [
      ...cellsOf(near, 24, cellKey).map(g => [g, false]),
      ...(far.length ? [[far, true]] : []),
    ]) {
      const parent = grp[0].a[4] != null ? phaseGroup(grp[0].a[4]) : isFar ? scene : TREEG;
      const ib = new THREE.InstancedMesh(isFar ? K.bgMid : K.bg, K.bark, grp.length),
        il = new THREE.InstancedMesh(LG[isFar ? 1 : 0], K.leaf, grp.length);
      grp.forEach(({ a }, i) => {
        const [x, y, h, r] = a;
        if (a[5] != null && BAUMREG.has(a[5])) BAUMREG.get(a[5]).inst.push([ib, i]); // garten-bestand
        if (a[6]) a[6].inst.push([ib, i]); // v25-sinn
        const sy = h / K.H,
          sx = THREE.MathUtils.clamp(r / K.R, sy * 0.75, sy * 1.3);
        q.setFromAxisAngle(up, rnd() * 6.283);
        // natur-baeume: no tree stands like a post, none is as green as the next (both from where it stands: the random numbers stay in step)
        const w0 = eigenheit(x, y, 1) * 6.283,
          neig = (0.2 + 0.8 * eigenheit(x, y, 2)) * (h > 9 ? 0.05 : 0.085),
          ton = eigenheit(x, y, 3) * 2 - 1,
          hell = rr(0.82, 1.06) * 1.04;
        q.premultiply(Q_NEIG.setFromAxisAngle(ACHSE.set(Math.cos(w0), 0, Math.sin(w0)), neig));
        m4.compose(V(x, y, -0.03), q, new THREE.Vector3(sx, sy, sx));
        ib.setMatrixAt(i, m4);
        il.setColorAt(i, new THREE.Color(hell * (1 + 0.13 * ton), hell * (1 + 0.03 * ton), hell * (1 - 0.18 * ton)));
      });
      il.instanceMatrix = ib.instanceMatrix; // bark and crown of every level: one set of instance matrices
      const ms = K.strauch ? [il] : [ib, il]; // (natur-baeume: a shrub is one mesh)
      // V17g near cells: three levels each for bark and crown (full within 30 m of the camera, mid to 110 m, far beyond); the shadow map is
      // drawn with the mid level
      const lv = isFar
        ? []
        : [1, 2].map(j => [
            K.strauch ? null : new THREE.InstancedMesh(j === 1 ? K.bgMid : K.bgFar, K.bark, grp.length),
            new THREE.InstancedMesh(LG[j], K.leaf, grp.length),
          ]);
      for (const [b, l] of lv) {
        l.instanceMatrix = ib.instanceMatrix;
        l.instanceColor = il.instanceColor;
        if (b) {
          b.instanceMatrix = ib.instanceMatrix;
          ms.push(b);
        }
        ms.push(l);
      }
      for (const im of ms) {
        im.castShadow = !isFar;
        im.receiveShadow = true;
        im.userData.noMerge = true;
        if (im.material === K.leaf) im.customDepthMaterial = K.depth;
        vegReady(im);
        parent.add(im);
      }
      if (!isFar) {
        if (!K.strauch) VEG.add({ ms: [ib, lv[0][0], lv[1][0]], d: [30, 110], sh: 1 });
        VEG.add({ ms: [il, lv[0][1], lv[1][1]], d: [30, 110], sh: 1 });
      }
    }
  }
  for (const [x, y, rad, ph, idx, s] of treeTrunks) {
    if (idx != null && BAUMREG.has(idx)) BAUMREG.get(idx).col = COL.length; // garten-bestand
    if (s) s.col = COL.length; // v25-sinn
    COL.push([x - rad, x + rad, y - rad, y + rad, 0, 4, 'tree', ph != null ? 0 : undefined, ph]);
  }
  // V17g: the glTF fir and apple trees thin their twigs and leaves beyond 30 / 40 m, the apples draw no boughs beyond 45 m (inside the crown)
  if (GLBT.fir.length)
    instanceVariants('fir', GLBT.fir, {
      env: 0.6,
      tint: 0xe8f0dc,
      cell: 24,
      parent: TREEG,
      lod: { match: /twig/i, keep: 0.38, grow: 1.5, d: 30, fern: { keep: 0.13, grow: 2.4, d: 120 } }, // (fern, holz: altlasten)
      holz: { match: /^fir_tree_01_(bark|trunk_b)$/i, d: [60, 130], k: [80, 30] },
    });
  if (GLBT.smalltree.length)
    instanceVariants('smalltree', GLBT.smalltree, {
      env: 0.6,
      cell: 24,
      // natur-baeume: its few large leaves are not drawn (garden/laub_jahr.js grows a crown of sprays on its boughs: garden/baum_apfel.js)
      thin: { match: /leaves/i, keep: 0, grow: 1 },
      partD: [/branches/i, 45],
      holz: { match: /^island_tree_02$/i, d: [60, 130], k: [40, 18] }, // altlasten: the trunk (6,000 triangles)
      parent: TREEG,
    });
}
const camPathPts = [];
for (const PA of PATHS) {
  for (const q of PA) camPathPts.push(q);
  for (let i = 0; i < PA.length - 1; i++)
    for (let f = 0; f < 1; f += 0.2)
      camPathPts.push([PA[i][0] + (PA[i + 1][0] - PA[i][0]) * f, PA[i][1] + (PA[i + 1][1] - PA[i][1]) * f]);
}
function nearPath(x, y, d) {
  for (const p of camPathPts) {
    if (Math.hypot(p[0] - x, p[1] - y) < d) return true;
  }
  for (const f of window.SITE_FOOT || []) if (inLocal(f.b, x, y, f.hx + 0.35, f.hy + 0.35, f.ox, f.oy)) return true;
  return false;
}
// nothing grows through a building (Falko, 29.10.2026): true when (x, y) is within m metres of a building's footprint – every registered
// building (BUILD rects: garden houses, workshop hall and lean-to, garage …), Hubert's sheds (site.json neigh) and the old garage
function inRectM(r, x, y, m) {
  const a = (r.az * Math.PI) / 180,
    dx = x - r.c[0],
    dy = y - r.c[1],
    u = dx * Math.sin(a) + dy * Math.cos(a),
    v = dx * Math.sin(a - Math.PI / 2) + dy * Math.cos(a - Math.PI / 2);
  return Math.abs(u) < r.hx + m && Math.abs(v) < r.hy + m;
}
function inPolyM(P, x, y, m) {
  let c = false,
    d = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i],
      [xj, yj] = P[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    const ex = xj - xi,
      ey = yj - yi,
      t = Math.max(0, Math.min(1, ((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey || 1)));
    d = Math.min(d, Math.hypot(x - xi - t * ex, y - yi - t * ey));
  }
  return c || d < m;
}
export function inBuilding(x, y, m) {
  for (const k in BUILD) for (const r of bldRects(BUILD[k])) if (inRectM(r, x, y, m)) return true;
  if ((S0.neigh || []).some(P => inPolyM(P, x, y, m))) return true;
  if (STORE && inPolyM(STORE, x, y, m)) return true;
  return false;
}
// inside the garden polygon (site.json) by at least m metres (m < 0: up to -m outside)
function inGarden(x, y, m = 0) {
  const P = GARTEN;
  let c = false,
    d = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i],
      [xj, yj] = P[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    const ex = xj - xi,
      ey = yj - yi,
      t = Math.max(0, Math.min(1, ((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey || 1)));
    d = Math.min(d, Math.hypot(x - xi - t * ex, y - yi - t * ey));
  }
  return c ? d >= m : -d >= m;
}
// hedge belts along the garden's edges as on Falko's photos of 26.10.2026: dense on the north side by the field path (with the two gates
// open), along the south end and the south-west corner behind the workshop; sparse bushes on the east fence; none on the west side, which
// opens onto Hubert's yard. A bush every ~1.7 m, 1 m inside the edge; never on a path or in a building (nearPath).
const GATES = LAGE.an
  ? [
      // lage: placed from the brook and the track as they really run (STREAM, t along the track from the gate TB)
      [...STREAM.wpt(STREAM.TB, 2.6), 2.6],
      [...STREAM.wpt(47.2, 5.5), 4.2], // the second crossing east of the garden (K2: t 45 to 49.4)
      [...STREAM.wpt(STREAM.TB - 9.1, 3.0), 2.3], // the board stack
    ]
  : [
      [4.0, 30.6, 2.6], // the double gate from the field path (x, y, half gap)
      [17.8, 20.4, 1.6], // the small gate by the stream
      [-8.86, 39.08, 2.5], // site.json entrance
      [-4.6, 34.0, 2.3], // not a gate: the board stack under the white tarpaulin beside the field path (garden/garten_heute.js)
    ];
// the hedge's count of bushA-bushD (bank + belt + fill): the 30 % cost cap (each bush costs leaf cards and a trunk collider)
let HEC = 0;
// the fill bushes' own counter with a fixed start (not rnd()/rr()): the trees after the hedges keep their place (Lehre)
const HFILL = (() => {
  let s = 0x9e3779b9 >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
})();
// the brook's banks are overgrown (photos of 26.10.2026): low bushes and tall weeds just outside both top edges of the ditch, with gaps;
// none at the bridge
function bankBushes() {
  const T = STREAM.TERR,
    // lage: the real axis is longer – the same 25 m to both sides of the gate (from Hubert's drive on), none on the two crossings east of it
    [t0, t1] = LAGE.an ? [STREAM.TB - 25, STREAM.TB + 25] : [1, STREAM.L0 - 1];
  for (let t = t0; t < t1; t += 1.5) {
    if (Math.abs(t - STREAM.TB) < 3.5) continue;
    if (LAGE.an && ((t > 43.4 && t < 51) || (t > 55 && t < 60))) continue;
    for (const side of [-1, 1]) {
      if (rnd() < 0.3) continue;
      if (side > 0 && Math.abs(t - T.t) < T.ht + 1.6) continue; // the slab terrace, its bench and the steps (garden/garten_heute.js)
      if (LAGE.an && side < 0 && Math.abs(t - STREAM.TB + 9.1) < 2.6) continue; // lage: the board stack stands there
      const dt = rr(-0.5, 0.5);
      let a = STREAM.WT + rr(0.35, 1.0);
      if (LAGE.an && side < 0) a = Math.min(a, STREAM.cOff(t) - STREAM.pathOff(t) - 2.45); // lage: not on the track's gravel
      const [x, y] = STREAM.wpt(t + dt, STREAM.cOff(t) + side * a);
      const r = rr(0.8, 1.3);
      if (nearPath(x, y, 1.2) || inBuilding(x, y, r)) continue;
      strauch(rnd(), x, y, rr(1.4, 2.3), r);
      HEC++;
    }
  }
}
// natur-baeume: what grows there – hazel, elder, hawthorn, dog rose, each in drifts of a few metres as birds and suckers plant a hedge, each as
// high as its kind grows (w: the place's own chance, one number as before)
function strauch(w, x, y, h, r) {
  const v = 0.42 * w + 0.58 * (0.5 + 0.62 * BAUMKRONE.rausch(x / 4.5, 0, y / 4.5, 5)),
    [kind, f, g] =
      v < 0.427
        ? ['bushA', 1.06, 1]
        : v < 0.53
          ? ['bushB', 0.94, 1.08]
          : v < 0.66
            ? ['bushC', 0.98, 0.98]
            : ['bushD', 0.62, 1.12];
  const s = { kind, x, y, h: h * f, r: r * g, inst: [], col: null };
  STRAUCHREG.push(s); // v25-sinn
  addTreeInst(kind, x, y, s.h, s.r, undefined, undefined, s);
}
function hedges() {
  bankBushes();
  const P = GARTEN,
    // (as drawn: which side of the garden it is; lage: the east side runs 3 m further west there)
    ost = LAGE.an ? 8 : 10,
    seite = f => (LAGE.an ? (x, y) => f(...LAGE.zurueck(x, y)) : f),
    dense = seite((x, y) => y > 18 || y < -36 || (x < -4 && y < -18)),
    sparse = seite((x, y) => x > ost && y > -36 && y <= 18),
    // lage: nothing on the track (its gravel is 4 m wide)
    weg = (x, y) => {
      if (!LAGE.an) return false;
      const [t, o] = STREAM.loc(x, y);
      return Math.abs(o - STREAM.pathOff(t)) < 2.6;
    };
  // (all sides, the closing one, too: a border put right in the plan may begin anywhere)
  for (let i = 0; i < P.length; i++) {
    const [x0, y0] = P[i],
      [x1, y1] = P[(i + 1) % P.length],
      L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 0.5) continue;
    // inward normal: the side the polygon lies on
    let nx = -(y1 - y0) / L,
      ny = (x1 - x0) / L;
    const mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2;
    if (!inGarden(mx + nx * 1.2, my + ny * 1.2)) {
      nx = -nx;
      ny = -ny;
    }
    for (let t = 0.85; t < L; t += 1.7) {
      const x = x0 + ((x1 - x0) * t) / L + nx * rr(0.7, 1.3),
        y = y0 + ((y1 - y0) * t) / L + ny * rr(0.7, 1.3);
      const d = dense(x, y),
        sp = !d && sparse(x, y);
      if (!d && !(sp && rnd() < 0.35)) continue;
      if (
        GATES.some(([gx, gy, r]) => Math.hypot(x - gx, y - gy) < r) ||
        nearPath(x, y, 1.4) ||
        STREAM.inDitch(x, y, 0.4) ||
        weg(x, y)
      )
        continue;
      const r = rr(1.3, 2.0);
      if (inBuilding(x, y, r * 0.9)) {
        // the crown keeps clear of walls and roofs. v51: today's workshop stands so near the southern fence that the hedge grows behind the wire there (the photos of 26.10.2026:
        // dense behind the lean-to). Its numbers are drawn as before, so every other bush stays where it was
        if (!LAGE.an || !BUILD.werkstatt || !bldRects(BUILD.werkstatt).some(q => inRectM(q, x, y, r * 0.9))) continue;
        const v = rnd(),
          h = rr(2.6, 3.4);
        strauch(v, x0 + ((x1 - x0) * t) / L - nx * 0.55, y0 + ((y1 - y0) * t) / L - ny * 0.55, h, 1.1);
        HEC++;
        continue;
      }
      strauch(rnd(), x, y, rr(2.6, 3.4), r); // calmer (E4.7): the belt's crowns differ by at most 0.8 m
      HEC++;
    }
  }
  // the fill (E4.7): lower bushes between the mains of the dense belt; own counter (Lehre); capped at 20 % (the 30 % cost cap)
  const vor = HEC;
  let budget = Math.floor(vor * 0.2);
  for (let i = 0; i < P.length - 1 && budget > 0; i++) {
    const [x0, y0] = P[i],
      [x1, y1] = P[i + 1],
      L = Math.hypot(x1 - x0, y1 - y0);
    if (L <= 2.55) continue; // two main bushes on either side for a midpoint to fit between
    let nx = -(y1 - y0) / L,
      ny = (x1 - x0) / L;
    const mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2;
    if (!inGarden(mx + nx * 1.2, my + ny * 1.2)) {
      nx = -nx;
      ny = -ny;
    }
    for (let t = 1.7; t < L - 0.85 && budget > 0; t += 1.7) {
      const x = x0 + ((x1 - x0) * t) / L + nx * (1.0 + 0.3 * HFILL()),
        y = y0 + ((y1 - y0) * t) / L + ny * (1.0 + 0.3 * HFILL());
      if (!dense(x, y)) continue;
      if (
        GATES.some(([gx, gy, r]) => Math.hypot(x - gx, y - gy) < r) ||
        nearPath(x, y, 1.2) ||
        STREAM.inDitch(x, y, 0.4) ||
        weg(x, y)
      )
        continue;
      const r = 1.0 + 0.5 * HFILL();
      if (inBuilding(x, y, r * 0.9)) continue;
      strauch(HFILL(), x, y, 1.6 + 0.8 * HFILL(), r);
      HEC++;
      budget--;
    }
  }
  window.HECKEN = { vor, nach: HEC, fill: HEC - vor };
}
// distant ring: cheap crown blobs
const farBlobs = [];
function buildTrees() {
  const t0 = performance.now();
  for (const k of TREE_KINDS) {
    try {
      TREES[k.key] = BAUMSPAET.huelle(k, buildTreeKind);
    } catch (e) {
      console.warn('tree', k.key, e);
    }
  }
  TREEG.userData.artenMs = Math.round(performance.now() - t0); // (what the kinds cost at the load: viz3/test/natur_baeume.py)
  // the garden's trees as Falko's photos of 26.10.2026 show them carry their kind (site.js: [x, y, crown radius, height, kind]); the
  // others (the measured crowns round the garden) get one from their size
  const KIND_OF = { alder: 'alder', cherry: 'kirsche', apple: 'apple', tree: 'ash', willow: 'weide' }; // natur-baeume
  S0.trees.forEach((t, i) => {
    if (t[4] === 'fehlt') return; // lage: a place holder (garden/site_lage.js)
    const [x, y] = LAGE.nach(t[0], t[1]),
      [, , r, h] = t;
    if (nearPath(x, y, 1.2)) return;
    // a trunk in a footprint: the tree would grow through the roof – not tested for a tree of today that stands where the plan builds
    // (t[5]: its last phase; it goes with that phase, and the buildings it stands beside today are not in the way)
    if (t[5] == null && inBuilding(x, y, 0.8)) return;
    if (KIND_OF[t[4]]) return addTreeInst(KIND_OF[t[4]], x, y, h, r, t[5], i);
    let kind = 'ash';
    if (r >= 4.5) kind = 'oakA';
    else if (h <= 8.0) kind = 'apple';
    // (natur-baeume: the slender white stems are birches)
    else if (r < 2.4 && h > 10.5) kind = i % 2 ? 'pine' : 'birke';
    else if (r >= 3.0) kind = i % 2 ? 'oakB' : 'oakA';
    else kind = i % 3 === 0 ? 'birke' : 'ash';
    addTreeInst(kind, x, y, h, r, undefined, i);
  });
  hedges();
  const keep0 = Object.fromEntries(Object.entries(TREES).map(([k, K]) => [k, K.items.length])),
    trunks0 = treeTrunks.length,
    liste0 = BAUMLISTE.length;
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2,
      r = rr(70, 900);
    const x = Math.sin(a) * r,
      y = Math.cos(a) * r;
    if (inLake(x, y) < 1.3) continue;
    if (Math.hypot(x - 5, y + 60) < 60 && rnd() < 0.6) continue;
    const h = rr(9, 15),
      cr = rr(3, 5);
    if (STREAM.inDitch(x, y, 0.6)) continue;
    if (r < 150) addTreeInst(['oakA', 'ash', 'oakB', 'aspen'][i % 4], x, y, h, cr);
    else {
      farTrees.push([x, y, h, cr, i % 4]);
      for (let k = 0; k < 3; k++) {
        const aa = rnd() * 6.283,
          d = rr(0, 0.5) * cr;
        farBlobs.push([x + Math.cos(aa) * d, y + Math.sin(aa) * d, h * 0.64 + rr(-0.15, 0.2) * h, cr * rr(0.4, 0.6)]);
      }
    }
  }
  // with the real surroundings the made-up trees are dropped again (the loop still runs: the random sequence for everything after stays the same)
  if (GEO_REAL) {
    for (const [k, n] of Object.entries(keep0)) TREES[k].items.length = n;
    treeTrunks.length = trunks0;
    BAUMLISTE.length = liste0;
    farTrees.length = 0;
    farBlobs.length = 0;
  }
  flushTreeInst();
  if (farBlobs.length) {
    const m4 = new THREE.Matrix4(),
      geo = new THREE.IcosahedronGeometry(1, 0),
      mat = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.5 });
    const items = farBlobs.map((b, i) => ({ x: b[0], y: b[1], b, i }));
    for (const grp of cellsOf(items, 0, sector8)) {
      const im = new THREE.InstancedMesh(geo, mat, grp.length);
      grp.forEach(({ b, i }, k) => {
        m4.compose(V(b[0], b[1], b[2]), new THREE.Quaternion(), new THREE.Vector3(b[3], b[3] * 0.9, b[3]));
        im.setMatrixAt(k, m4);
        im.setColorAt(k, new THREE.Color([0x4f6a38, 0x5a7440, 0x465f33, 0x627b45][i % 4]));
      });
      im.userData.noMerge = true;
      vegReady(im);
      scene.add(im);
      farBlobMeshes.push(im);
    }
  }
}
// far trees (150–900 m): once the bark and leaf pictures have loaded, each blob cluster becomes a crossed pair of cards showing a
// picture of a real generated tree of that kind (albedo only, rendered once at load) – tree silhouettes on the horizon instead of balls
const farTrees = [],
  farBlobMeshes = [];
function treeImpostor(K, px = 256) {
  const sc = new THREE.Scene();
  sc.add(new THREE.AmbientLight(0xffffff, Math.PI));
  sc.add(new THREE.Mesh(K.bg, K.bark), new THREE.Mesh(K.lg, K.leaf));
  const bb = new THREE.Box3().setFromObject(sc),
    sz = bb.getSize(new THREE.Vector3()),
    c = bb.getCenter(new THREE.Vector3()),
    hw = (Math.max(sz.x, sz.z) / 2) * 1.02,
    hh = (sz.y / 2) * 1.02;
  const cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 0.1, 400);
  cam.position.set(c.x, c.y, c.z + 150);
  cam.lookAt(c);
  const rt = new THREE.WebGLRenderTarget(Math.round((px * hw) / hh), px, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const sv = SV.on.value,
    gi = GI.on.value,
    env = scene.environment;
  SV.on.value = 0;
  GI.on.value = 0;
  const pt = R.getRenderTarget(),
    pc = R.getClearColor(new THREE.Color()),
    pa = R.getClearAlpha(),
    tm = R.toneMapping;
  R.setRenderTarget(rt);
  R.setClearColor(0x3f4b30, 0);
  R.clear();
  R.render(sc, cam); // foliage-coloured background: the mip levels of a far tree do not darken towards black
  // put everything back (since V16e these four statements were stuck inside the comment above – found 23.10.2026)
  R.setRenderTarget(pt);
  R.setClearColor(pc, pa);
  SV.on.value = sv;
  GI.on.value = gi;
  return { tex: rt.texture, w: hw * 2, h: hh * 2, base: bb.min.y - c.y + hh };
}
function buildFarImpostors() {
  if (!farTrees.length || QS.get('blobs')) return;
  const kinds = ['oakA', 'ash', 'oakB', 'aspen'].map(k => TREES[k]);
  if (kinds.some(K => !K || !K.leaf.map || !K.leaf.map.image)) return;
  const imp = kinds.map(K => treeImpostor(K));
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0);
  const cross = (() => {
    const a = new THREE.PlaneGeometry(1, 1),
      b = new THREE.PlaneGeometry(1, 1);
    b.rotateY(Math.PI / 2);
    const g = BufferGeometryUtils.mergeGeometries([a, b]);
    g.translate(0, 0.5, 0);
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    return g;
  })();
  imp.forEach((I, ki) => {
    const list = farTrees.filter(t => t[4] === ki);
    if (!list.length) return;
    const m0 = new THREE.MeshStandardMaterial({
      map: I.tex,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 1,
      envMapIntensity: 0.55,
    });
    // both sides keep the upward normal (a double-sided material would turn it down on the back faces: half of the trees went black)
    m0.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal = normalize( vNormal ); nonPerturbedNormal = normal;'
      );
    };
    m0.customProgramCacheKey = () => 'impostor';
    const mat = patchSV(m0);
    const items = list.map(([x, y, h, cr]) => ({ x, y, h, cr }));
    for (const grp of cellsOf(items, 0, sector8)) {
      const im = new THREE.InstancedMesh(cross, mat, grp.length);
      grp.forEach(({ x, y, h, cr }, k) => {
        const sy = h * rr(0.95, 1.1),
          sx = Math.max((sy * I.w) / I.h, cr * 2.1);
        q.setFromAxisAngle(up, rnd() * 6.283);
        m4.compose(V(x, y, -0.2), q, new THREE.Vector3(sx, sy, sx));
        im.setMatrixAt(k, m4);
        im.setColorAt(k, new THREE.Color(1, 1, 1).offsetHSL(rr(-0.02, 0.02), 0, rr(-0.06, 0.04)));
      });
      im.userData.noMerge = true;
      vegReady(im);
      scene.add(im);
    }
  });
  for (const m of farBlobMeshes) scene.remove(m);
  markDirty();
}
buildTrees();
whenLoaded(() => {
  try {
    buildFarImpostors();
  } catch (e) {
    console.warn('far trees', e);
  }
});
