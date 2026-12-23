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
  'core/assets.js': `import * as THREE from 'three'; export const MODELS = __lage.MODELS, TEXMAN = {}, ANISO = 1; export const patchSV = m => m, dimIndoor = m => m, grime = m => m, markDirty = () => {}, whenLoaded = () => {};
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
// ways through the house, walked as game/game.js physics does (the step, the push out of walls, the step that is too high, up and down a floor)
const G = window.GEO,
  Pw = W.P;
const geh = (sek, az, wendel) => {
  for (let t = 0; t < sek; t += 0.025) {
    let y = az;
    if (wendel) {
      const q = LAGE.zurueck(Pw.x, Pw.y),
        dx = q[0] - G.SC[0],
        dy = q[1] - G.SC[1],
        dir = Math.atan2(dy, dx) + Math.PI / 2 + Math.max(-0.6, Math.min(0.6, (Math.hypot(dx, dy) - 0.6) * 1.5));
      y = 90 - (dir * 180) / Math.PI;
    }
    const w = (LAGE.az(y) * Math.PI) / 180,
      sp = W.WALK_SPEED * (W.floorInfo(Pw.x, Pw.y, Pw.feet)[1] === 'ladder' ? 0.2 : 1) * 0.025,
      p = [Pw.x + Math.sin(w) * sp, Pw.y + Math.cos(w) * sp];
    W.collide(p, Pw.feet, true);
    if (W.blocked(p[0], p[1], Pw.feet)) {
      if (!W.blocked(p[0], Pw.y, Pw.feet)) p[1] = Pw.y;
      else if (!W.blocked(Pw.x, p[1], Pw.feet)) p[0] = Pw.x;
      else [p[0], p[1]] = [Pw.x, Pw.y];
    }
    Pw.x = p[0];
    Pw.y = p[1];
    const fl = W.floorAt(Pw.x, Pw.y, Pw.feet);
    Pw.feet = fl > Pw.feet ? fl : Math.max(fl, Pw.feet - 0.1);
  }
  const q = LAGE.zurueck(Pw.x, Pw.y);
  return [r3(q[0]), r3(q[1]), r3(Pw.feet)];
};
const weg = (x, y, z, az, sek, wendel) => {
  [Pw.x, Pw.y] = LAGE.nach(x, y);
  Pw.feet = z;
  return geh(sek, az, wendel);
};
aus.wege = {};
const N = aus.wege,
  tuer = (k, v) => W.setDoorNow(k, v),
  dy = (G.DOORY[0] + G.DOORY[1]) / 2;
W.setPhase(30);
for (const k of W.DKEYS()) tuer(k, false);
setVariantId('B');
{
  const g = window.GEO_B,
    x1 = (g.LAD1.x0 + g.LAD1.x1) / 2,
    x2 = (g.LAD2.x0 + g.LAD2.x1) / 2;
  N['B Haustür zu'] = weg(6.5, dy, 0, -90, 2);
  tuer('eg', true);
  N['B Haustür offen'] = weg(6.5, dy, 0, -90, 2.4);
  tuer('hatch', true);
  N['B Leiter hoch'] = weg(x1, g.LAD1.y1 + 0.35, g.zF, 180, 9);
  tuer('hatch', false);
  N['B Leiter unter der geschlossenen Luke'] = weg(x1, g.LAD1.y1 + 0.35, g.zF, 180, 9);
  N['B über die Luke'] = weg(x1, 0.2, g.zO, 0, 1);
  tuer('roofhatch', true);
  N['B Dachleiter hoch'] = weg(x2, g.LAD2.y0 - 0.35, g.zO, 0, 12);
  N['B Dachluke offen'] = weg(5.4, 3.1, g.zD, -90, 1.5);
  tuer('roofhatch', false);
  N['B über die Dachluke'] = weg(4.2, 4.6, g.zD, 180, 1.5);
  N['B Dach West'] = weg(2, 3.4, g.zD, -90, 4);
  N['B Glas West'] = weg(1, 2, g.zO, -90, 3);
}
setVariantId('A');
{
  const g = window.GEO_A;
  N['A Turmtür zu'] = weg(8, dy, 0, -90, 2);
  tuer('tower', true);
  N['A Turmtür offen'] = weg(8, dy, 0, -90, 1.6);
  tuer('eg', true);
  N['A in die Bibliothek'] = geh(2.2, -90);
  weg(g.SC[0] + 0.45, g.PASS.y0 + 0.3, g.zT0, 180, 0.5);
  N['A Wendeltreppe'] = geh(9, 0, true);
  tuer('ogE', true);
  N['A in den Arbeitsraum'] = weg(g.SC[0] + 0.3, g.PASS.y0 + 0.35, g.zO, -90, 2.4);
  weg(g.SC[0] + 0.25, g.PASS.y0 - 0.25, g.zO, -90, 0.05);
  N['A Wendeltreppe zum Dach'] = geh(9.5, 0, true);
  tuer('box', true);
  N['A aufs Dach'] = weg(g.SC[0] + 0.4, dy, g.zD, -90, 2.5);
}
setVariantId('B');
W.setPhase(0);
N['0 vor der Garage'] = weg(-3, 2, 0, 90, 2);
N['0 in der Garage nach Osten'] = weg(1.6, 1.6, 0.15, 90, 2);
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
// what the browser keeps about places (ORT.merke / lies): every 0.7 m in a square of 160 m around the garden, rounded as the modules do it
{
  let weit = 0,
    gleich = true;
  for (const st of [0.01, 0.1])
    for (let y = -80; y <= 80; y += 0.7)
      for (let x = -80; x <= 80; x += 0.7) {
        const a = W.ORT.merke(x, y),
          b = W.ORT.lies(Math.round(a[0] / st) * st, Math.round(a[1] / st) * st);
        gleich &&= a[0] === x && a[1] === y && a[2] === 0;
        weit = Math.max(weit, Math.hypot(b[0] - x, b[1] - y), Math.abs(a[2] + b[2])); // (the turns cancel out)
      }
  aus.merken = { weit: r3(weit), gleich, auto: W.ORT.lies(8.6, 33.4).map(r3) };
}
// one point outside the drawing's coordinates: that the turned state is really turned
aus.welt = LAGE.nach(4, 4).map(r3);
aus.gedreht = heim(BUILD.pavillon ? BUILD.pavillon.root.position : new THREE.Vector3(2, 0, -2));
void KERN;
process.stdout.write(JSON.stringify(aus), () => process.exit(0));
