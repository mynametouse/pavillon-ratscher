// lage (22.12.2026): runs the real modules of the pavilion and the old garage in Node – without a page, a graphics card or a browser – and prints
// where everything stands, in the coordinates of the garden's drawing. lage_pavillon.test.mjs starts it twice, without and with ?lage=echt.
//   node lage_pavillon_lauf.mjs [lage=echt]
// Stand-ins: the page (document, location), textures and materials (core/assets.js, core/mats.js), the scene without a renderer (core/head.js), the
// brook, the lawn and the render pipeline. Models load as plain boxes of their real size; one of them fails, so that its stand-in is built.
import { registerHooks } from 'node:module';
import fs from 'node:fs';
const SRC = new URL('../../src/', import.meta.url).href,
  V3 = new URL('../../', import.meta.url);
const MODELS = JSON.parse(fs.readFileSync(new URL('manifests.json', V3), 'utf8')).mm;
const FEHLT = 'side_table_small'; // this model does not load
const nichts = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : nichts),
  apply: () => nichts,
  set: () => true,
});
globalThis.window = globalThis;
globalThis.location = { search: process.argv[2] ? '?' + process.argv[2] : '' };
globalThis.document = {
  createElement: () => ({ getContext: () => nichts, style: {}, width: 1, height: 1 }),
  querySelectorAll: () => [],
  getElementById: () => null,
};
globalThis.SITE = JSON.parse(fs.readFileSync(new URL('site.json', V3), 'utf8'));
globalThis.addEventListener ??= () => {};
globalThis.__lage = { MODELS, FEHLT, laden: [] };
const STUB = {
  'core/head.js': `import * as THREE from 'three'; export const scene = new THREE.Scene(); export const V = (x, y, z) => new THREE.Vector3(x, z, -y);
    let s = 7; export const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; export const rr = (a, b) => a + (b - a) * rnd(); export const $ = () => null;
    export let VARIANT = 'B'; export const setVariantId = v => { VARIANT = v; window.VARIANT = v; }; window.VARIANT = 'B'; export const varOk = v => !v || v === VARIANT;`,
  'core/assets.js': `import * as THREE from 'three'; export const MODELS = __lage.MODELS, TEXMAN = {}, ANISO = 1; export const patchSV = m => m, dimIndoor = m => m, grime = m => m, markDirty = () => {};
    export const plain = o => new THREE.MeshStandardMaterial(Object.assign({}, o)); export const pbrMat = () => plain({});
    export const SV = { on: { value: 0 }, floor: { value: 0 } };
    export const loadModel = (id, cb) => __lage.laden.push(() => { if (id === __lage.FEHLT) return cb(null); const b = (MODELS[id] && MODELS[id].bbox) || [0.6, 0.8, 0.6]; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(...b), plain({})); m.position.set(0.1, b[1] / 2, 0.05); g.add(m); cb(g); });`,
  'core/mats.js': `import * as THREE from 'three'; export const MAT = new Proxy({}, { get: (t, k) => t[k] || (t[k] = Object.assign(new THREE.MeshStandardMaterial(), { name: String(k) })) });`,
  'garden/env.js': `export const S0 = window.SITE;`,
  'garden/stream_geo.js': `export const STREAM = { zAt: () => 0 };`,
  'garden/grass.js': `export const gravelMask = () => 0;`,
  'render/render.js': `export const giApply = () => {};`,
};
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && ctx.parentURL && ctx.parentURL.startsWith(SRC)) {
      const u = new URL(spec, ctx.parentURL).href;
      if (STUB[u.slice(SRC.length)]) return { url: u, format: 'module', shortCircuit: true };
    }
    return next(spec, ctx);
  },
  load(url, ctx, next) {
    const k = url.startsWith(SRC) ? url.slice(SRC.length) : '';
    return STUB[k] ? { format: 'module', source: STUB[k], shortCircuit: true } : next(url, ctx);
  },
});
const hol = p => import(SRC + p);
const { LAGE } = await hol('core/gartenrahmen.js'),
  { scene, setVariantId } = await hol('core/head.js'),
  { KERN } = await hol('core/kern.js'),
  THREE = await import('three');
for (const m of ['house_base', 'house_common', 'house_tower', 'house_ladder', 'interior', 'interior_ladder'])
  await hol(`pavilion/${m}.js`);
const { GARAGE } = await hol('garden/garage.js'),
  { BUILD, COL, itemCol, itemTheta, WALK } = await hol('core/geo.js'),
  { LATE } = await hol('core/late.js');
LATE.PHASES = Array.from({ length: 31 }, () => ({}));
LATE.phaseLabel = () => {};
const W = await hol('game/walkable.js');
// the planner's part of a model's arrival, as pavilion/plan.js registerItem and applyItem do it
window.registerItem = LATE.registerItem = it => {
  it.registered = true;
  itemCol(it); // (both runs with the boxes the planner writes – untouched furniture keeps a wider one along the drawing's axes in the page)
  if (!it.pending) return it;
  Object.assign(it, it.pending);
  delete it.pending;
  const r = it.root;
  if (it.kind === 'glb') {
    r.rotation.y = itemTheta(it);
    r.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(r),
      c = b.getCenter(new THREE.Vector3());
    r.position.set(r.position.x + it.x - c.x, r.position.y + it.z - b.min.y, r.position.z - it.y - c.z);
  } else {
    r.position.set(it.x, it.z, -it.y);
    r.rotation.y = (-it.rot * Math.PI) / 180;
  }
  itemCol(it);
  return it;
};
for (const it of window.GLB_PLACED) if (it.root) LATE.registerItem(it);
for (const f of globalThis.__lage.laden) f();
W.rebuildGrids();
// ---- what stands where, in the drawing's coordinates ----
const r3 = v => +v.toFixed(3) + 0;
const heim = v => {
  const p = LAGE.zurueck(v.x, -v.z);
  return [r3(p[0]), r3(p[1]), r3(v.y)];
};
const aus = {
  an: LAGE.an,
  netze: {},
  kasten: [],
  boden: {},
  stoss: {},
  tueren: {},
  lampen: [],
  moebel: {},
  garage: {},
  bauten: Object.keys(BUILD),
};
scene.updateMatrixWorld(true);
const eck = new THREE.Vector3();
const zaehl = {};
const SUED = BUILD.garage.root;
scene.traverse(o => {
  if (!o.isMesh || !o.geometry.attributes.position) return;
  for (let a = o; a; a = a.parent) if (a === SUED) return; // the garage at the south end: its place comes from site.json
  const p = o.geometry.attributes.position,
    k0 = [
      o.material.name || (Array.isArray(o.material) ? 'viele' : ''),
      p.count,
      o.userData.ph ?? '',
      o.userData.var ?? '',
    ].join('|'),
    k = k0 + '#' + (zaehl[k0] = (zaehl[k0] || 0) + 1);
  // three corners of every mesh: place, turn and mirror are fixed by them
  const E = [0, Math.floor(p.count / 3), p.count - 1].map(i => {
    eck.fromBufferAttribute(p, i);
    if (o.isInstancedMesh) {
      const m = new THREE.Matrix4();
      o.getMatrixAt(o.count - 1, m);
      eck.applyMatrix4(m);
    }
    return heim(eck.applyMatrix4(o.matrixWorld));
  });
  aus.netze[k] = E;
});
for (const e of COL)
  if (!(e[9] && BUILD.garage.rotSet.has(e[9]))) {
    const ec = [
      [e[0], e[2]],
      [e[1], e[2]],
      [e[1], e[3]],
    ]
      .map(q => W.toWorld(e, q[0], q[1]))
      .map(q => LAGE.zurueck(q[0], q[1]).map(r3));
    aus.kasten.push([ec, r3(e[4]), r3(e[5]), e[6], e[7] ?? null, e[8] ?? null, e[10] ?? null]);
  }
for (const d of Object.values(W.DOOR))
  if (d.pos) {
    const p = LAGE.zurueck(d.pos[0], d.pos[1]);
    aus.tueren[d.key] = [r3(p[0]), r3(p[1])];
  }
for (const l of window.LIGHTS) aus.lampen.push(heim(l.position));
for (const v of ['A', 'B']) for (const l of window.TLAMP[v]) aus.lampen.push(heim(l));
for (const it0 of window.GLB_PLACED) {
  const it = it0.registered ? it0 : Object.assign({}, it0, it0.pending), // (its stand-in was built: the planner reads its place from pending)
    p = LAGE.zurueck(it.x, it.y),
    w = LAGE.an ? it.rot - (it.kind === 'glb' ? 1 : -1) * LAGE.PHI : it.rot;
  aus.moebel[it.key] = [
    r3(p[0]),
    r3(p[1]),
    r3(it.z),
    +((((w % 360) + 360.0001) % 360) - 0.0001).toFixed(2),
    it.registered ? 1 : 0,
  ];
}
// floors and walls as the walker meets them: every phase of interest, both variants, doors and hatches shut and open
for (const [name, ph, va, auf] of [
  ['0', 0, 'B', 0],
  ['14B', 14, 'B', 0],
  ['30B zu', 30, 'B', 0],
  ['30B auf', 30, 'B', 1],
  ['30A zu', 30, 'A', 0],
  ['30A auf', 30, 'A', 1],
]) {
  setVariantId(va);
  W.setPhase(ph);
  for (const k of W.DKEYS()) W.setDoorNow(k, !!auf);
  const b = [],
    s = [];
  for (let x = -1.93; x < 7.4; x += 0.31)
    for (let y = -1.91; y < 6; y += 0.33)
      for (const z of [0, 0.316, 1.6, 2.986, 4.4, 5.95]) {
        const p = LAGE.nach(x, y);
        b.push(r3(W.floorAt(p[0], p[1], z)));
        const q = [...p];
        W.collide(q, z, true);
        const h = LAGE.zurueck(q[0], q[1]);
        s.push([r3(h[0] - x), r3(h[1] - y)]);
      }
  aus.boden[name] = b;
  aus.stoss[name] = s;
}
// a hatch lid standing open, seen as a mesh (its corners after poseDoor)
W.setPhase(30);
scene.updateMatrixWorld(true);
for (const k of ['hatch', 'roofhatch', 'eg']) {
  W.setDoorNow(k, true);
  const g = W.DOOR[k].group;
  g.updateWorldMatrix(true, true);
  aus.tueren[k + ' offen'] = heim(new THREE.Box3().setFromObject(g.children[0]).getCenter(eck));
}
{
  const h = GARAGE.home(0);
  for (const k in h) {
    const p = LAGE.zurueck(h[k][0], h[k][1]);
    aus.garage[k] = [r3(p[0]), r3(p[1]), r3(h[k][2]), +((((h[k][3] + LAGE.PHI) % 360) + 360.0001) % 360).toFixed(1)];
  }
  aus.garage.licht = heim(new THREE.Vector3(GARAGE.light[0], GARAGE.light[2], -GARAGE.light[1]));
  aus.garage.drin = [
    [2, 2],
    [0.3, 0.3],
    [-0.4, 2],
    [3.7, 3.7],
    [4.3, 1],
  ].map(p => GARAGE.inside(...LAGE.nach(...p)));
  const b = GARAGE.bare(0),
    c = LAGE.zurueck(b.c[0], b.c[1]);
  aus.garage.platz = [r3(c[0]), r3(c[1]), +((((b.az + LAGE.PHI) % 360) + 360.0001) % 360).toFixed(1)];
}
// one point outside the drawing's coordinates: that the turned state is really turned
aus.welt = LAGE.nach(4, 4).map(r3);
aus.gedreht = heim(BUILD.pavillon ? BUILD.pavillon.root.position : new THREE.Vector3(2, 0, -2));
void KERN;
process.stdout.write(JSON.stringify(aus), () => process.exit(0));
