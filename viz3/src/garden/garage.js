// ===================== feat/garage (Falko, 23.10.2026 10:53): the old tin garage of construction phase 0 =====================
// „Denk dran, dass bei der alten Blechgarage so zwei Schiebetüren sind, die man aufschieben kann. Und dort sind Geräte drin, also
// Rasenmäher … Ansonsten sind dort diverse Werkzeuge in den Regalen. … Und die Tür geht nach Norden.“
// Built here (static, before render/zmerge.js, so it is merged): the garage on the slab (4 × 4 m of corrugated sheet; walls west, south
// and east, the north side with a 2.5 m opening under a lintel), the top rail with the two sliding leaves (not merged: they move), steel
// shelves with tools, boxes, tins and pots, a workbench with a pegboard, garden tools, a wheelbarrow. Shown only in phase 0 ('Bestand');
// from phase 1 the garage stands at the south end of the garden (garden/env.js). The models of the mower and the petrol can are made here
// (mkMower, mkPetrolCan) and where they and Hubert's diesel can stand (GARAGE.home); the playing part – doors, mower, petrol – is
// garden/garage_play.js (it needs the game layer further down). Site coordinates: x east, y north, z up (metres).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { scene, V } from '../core/head.js';
import { ANISO, dimIndoor, patchSV, pbrMat, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { LAGE } from '../core/gartenrahmen.js';
import { B, beam, bldBegin, bldEnd, BUILD, COL, cyl, LAGE9, PHN, phase, tagPh, WALK } from '../core/geo.js';
import { zS } from '../pavilion/house_base.js';
import { S0 } from './env.js';
import { gB, hauswaende, lcol, lwalk, rotDesc, siteGroup, worldOf } from './site_base.js'; // hauswaende: echt-bauen passung
import { garageDinge, regalding } from './details_haus2.js'; // natur-haus2
import { rausch } from './details_haus2_netz.js'; // natur-haus2
import { GROOMS } from './garten_kit.js'; // natur-haus2
// own seeded random numbers (core/head.js rnd() is one sequence for the whole scene – using it here would move the trees and the grass)
const rand = (
  s => () =>
    ((s = (s * 16807) % 2147483647) - 1) / 2147483646
)(2311);
const rr = (a, b) => a + (b - a) * rand();
// ---- measures ----
const Z0 = zS, // the garage floor: top of the slab
  HW = Z0 + 2.1, // top of the walls
  OP = { x0: 0.75, x1: 3.25, z1: Z0 + 1.98 }, // the door opening in the north wall
  LEAF = { w: 1.3, y0: 4.0, y1: 4.052, z0: Z0 + 0.025, z1: Z0 + 2.0, travel: 1.3 }, // sliding leaves on the outside of the north wall
  RAIL = { x0: -0.64, x1: 4.64, y0: 3.99, y1: 4.075, z0: Z0 + 2.035, z1: Z0 + 2.1 };
// ---- materials: indoor ones see less sky (dimIndoor as the walls of the site buildings: plain colours share their shader program) ----
const DIM = m => dimIndoor(m, 0.6, 0.6);
const pm = (c, r = 0.8, mt = 0) => DIM(plain({ color: c, roughness: r, metalness: mt }));
const wallIn = (() => {
  const m = MAT.metal.clone();
  delete m.userData.svPatched;
  m.userData.svDim = [0.6, 0.6];
  return patchSV(m);
})();
const GM = {
  wallIn,
  galv: pm(0x9aa2a8, 0.45, 0.7),
  board: pm(0xa98a62, 0.9),
  wood: pm(0x8a6a48, 0.8),
  handle: pm(0xb88a58, 0.65),
  dark: pm(0x2b2a28, 0.6, 0.2),
  steel: pm(0x8e959a, 0.4, 0.75),
  rust: pm(0x6e4630, 0.9, 0.3),
  red: pm(0xa8281f, 0.5, 0.1),
  blue: pm(0x2c5a9e, 0.5, 0.1),
  green: pm(0x3d6a3a, 0.6),
  yellow: pm(0xd4a020, 0.5),
  orange: pm(0xd0601c, 0.55),
  carton: pm(0xa27a4c, 0.95),
  terracotta: pm(0xb06038, 0.9),
  white: pm(0xd6d3cb, 0.6),
  grey: pm(0x5f6366, 0.7),
  sack: pm(0x5a4a38, 0.95),
};
// the tube's glass: emissive when the light is on (a uniform – no new shader)
const TUBE = plain({ color: 0xf4f6f2, roughness: 0.3, emissive: 0xeef4ff, emissiveIntensity: 0 });
// today's garage on Falko's photos of 26.10.2026 (7197, 7236): the sheet painted a light grey-green, the corners, the frame of the opening
// and the edges of the leaves white, the roof light grey (the colour scales the sheet's texture, so above 1 it lightens it)
const PAINT = (() => {
    const m = MAT.metal.clone();
    delete m.userData.svPatched;
    m.color.setRGB(1.75, 1.86, 1.7);
    m.metalness = 0.15;
    return patchSV(m);
  })(),
  ROOF0 = (() => {
    const m = MAT.metal.clone();
    delete m.userData.svPatched;
    m.color.setRGB(1.45, 1.48, 1.46);
    m.metalness = 0.35;
    return patchSV(m);
  })(),
  TRIM = plain({ color: 0xeceae3, roughness: 0.5 }),
  PAINT0 = PAINT.color.clone(); // garten-umbau (V21u): as today – a draft may paint it (GARAGE.anstrich)
// pegboard over the bench: hardboard with holes in a 25 mm grid and the outlines where the tools hang
const PEG = (() => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const q = c.getContext('2d');
  q.fillStyle = '#a88b66';
  q.fillRect(0, 0, 256, 128);
  q.fillStyle = '#3a2e22';
  for (let x = 4; x < 256; x += 8) for (let y = 4; y < 128; y += 8) q.fillRect(x - 1, y - 1, 2, 2);
  for (let i = 0; i < 200; i++) {
    q.fillStyle = `rgba(60,45,30,${Math.random() * 0.06})`;
    q.fillRect(Math.random() * 256, Math.random() * 128, 6 + Math.random() * 20, 3 + Math.random() * 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  return DIM(plain({ map: t, roughness: 0.9 }));
})();
// ---- helpers (site coordinates) ----
const box = (x0, x1, y0, y1, z0, z1, m, o = {}) =>
  B(x0, x1, y0, y1, z0, z1, m, Object.assign({ col: false, cast: false }, o));
const cylz = (x, y, z0, z1, r, m, seg = 14, r2) => cyl(x, y, z0, z1, r, m, seg, r2, { col: false, cast: false });
const _up = new THREE.Vector3(0, 1, 0);
// a round bar from p to q (site points), e.g. a tool handle
function rod(p, q, r, m, parent = scene, seg = 8) {
  const a = V(...p),
    b = V(...q),
    d = b.clone().sub(a),
    L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg);
  const me = new THREE.Mesh(g, m);
  me.position.copy(a).addScaledVector(d, 0.5);
  me.quaternion.setFromUnitVectors(_up, d.normalize());
  me.castShadow = false;
  me.receiveShadow = true;
  parent.add(me);
  return tagPh(me);
}
const col = (x0, x1, y0, y1, z0, z1) => COL.push([x0, x1, y0, y1, z0, z1, 'garage', PHN.bestand, PHN.garage]);
// merge the meshes of a group per material into one mesh each (the moving parts: a door leaf, the mower – few draw calls)
export function mergeByMat(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(),
    by = new Map();
  g.traverse(o => {
    if (!o.isMesh || o.userData.keep) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
      inv.clone().multiply(o.matrixWorld)
    );
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv)
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!by.has(o.material)) by.set(o.material, { geos: [], cast: false, kids: [] });
    const e = by.get(o.material);
    e.geos.push(geo);
    e.cast = e.cast || o.castShadow;
    e.kids.push(o);
  });
  for (const [m, e] of by) {
    for (const o of e.kids) o.parent.remove(o);
    const me = new THREE.Mesh(mergeGeometries(e.geos, false), m);
    me.castShadow = e.cast;
    me.receiveShadow = true;
    g.add(me);
  }
  return g;
}
// ======================= the garage of phase 0 =======================
// garten-umbau (V21u): what this block builds goes into one group of its own (merged by itself, render/zmerge.js mergeRoot, as the small
// things of today are, garden/heute_reg.js) – a draft that moves the garage or takes it down takes this one off the slab (GARAGE.entwurf)
const ALT0 = { n: scene.children.length, col: COL.length };
phase(PHN.bestand, PHN.garage);
// walls of corrugated sheet (ribs upright), the inner faces darker; the north wall beside and above the opening
{
  const W = (x0, x1, y0, y1, z0, z1, inner) =>
    B(x0, x1, y0, y1, z0, z1, { def: PAINT, [inner]: wallIn }, { grain: 'z' });
  // natur-haus2: the outer face of the three closed walls is a net of its own – forty years of balls, handlebars and snow shovels have left their
  // dents in it, and thin sheet is never quite flat
  W(0.055, 0.1, 0.02, 3.98, Z0, HW, 'e');
  W(3.9, 3.945, 0.02, 3.98, Z0, HW, 'w');
  W(0.1, 3.9, 0.055, 0.1, Z0, HW, 'n');
  const haut = (run, c, out, a0, a1, beulen) => {
    const nu = 44,
      nv = 16,
      pos = [],
      uv = [],
      idx = [],
      tief = (a, z) => {
        let d = 0.0035 * (rausch(a * 1.7 + c * 9, z * 1.3) - 0.5) * 2;
        for (const [ba, bz, r, t] of beulen) {
          const q = Math.hypot(a - ba, (z - Z0 - bz) * 0.9) / r;
          if (q < 1) d += t * (1 - q * q) ** 2;
        }
        return Math.min(0.028, d);
      };
    for (let i = 0; i <= nu; i++)
      for (let k = 0; k <= nv; k++) {
        const a = a0 + ((a1 - a0) * i) / nu,
          z = Z0 + ((HW - Z0) * k) / nv,
          t = c - out * tief(a, z),
          v = run === 'x' ? V(a, t, z) : V(t, a, z);
        pos.push(v.x, v.y, v.z);
        uv.push(a, z);
      }
    for (let i = 0; i < nu; i++)
      for (let k = 0; k < nv; k++) {
        const q = i * (nv + 1) + k,
          p = q + nv + 1;
        if ((run === 'x') === out < 0) idx.push(q, p, p + 1, q, p + 1, q + 1);
        else idx.push(q, p + 1, p, q, q + 1, p + 1);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const me = new THREE.Mesh(geo, PAINT);
    me.castShadow = me.receiveShadow = true;
    scene.add(tagPh(me));
  };
  // [along the wall, height, radius, depth]
  haut('y', 0.02, -1, 0.02, 3.98, [
    [1.25, 0.72, 0.3, 0.022],
    [2.62, 0.95, 0.24, 0.018],
    [2.85, 0.36, 0.2, 0.02],
    [3.5, 1.3, 0.17, 0.012],
  ]);
  haut('y', 3.98, 1, 0.02, 3.98, [
    [0.9, 0.5, 0.34, 0.024],
    [2.2, 1.12, 0.2, 0.014],
    [3.3, 0.62, 0.26, 0.02],
  ]);
  haut('x', 0.02, -1, 0.02, 3.98, [
    [0.8, 0.85, 0.28, 0.02],
    [1.9, 0.42, 0.36, 0.024],
    [3.15, 1.05, 0.22, 0.016],
  ]);
  W(0.1, OP.x0, 3.9, 3.98, Z0, HW, 's');
  W(OP.x1, 3.9, 3.9, 3.98, Z0, HW, 's');
  W(OP.x0, OP.x1, 3.9, 3.98, OP.z1, HW, 's');
  // white angles: the corners, the frame of the opening
  for (const [x, y] of [
    [0.0, 0.0],
    [3.94, 0.0],
    [0.0, 3.94],
    [3.94, 3.94],
  ])
    box(x, x + 0.06, y, y + 0.06, Z0, HW + 0.02, TRIM, { grain: 'z' });
  box(OP.x0 - 0.05, OP.x0, 3.88, 4.0, Z0, OP.z1, TRIM, { grain: 'z' });
  box(OP.x1, OP.x1 + 0.05, 3.88, 4.0, Z0, OP.z1, TRIM, { grain: 'z' });
  box(OP.x0 - 0.05, OP.x1 + 0.05, 3.88, 4.0, OP.z1 - 0.05, OP.z1, TRIM, { grain: 'x' });
  // roof: purlins and the sheet – a shallow gable, ridge north–south, the gables to north and south (Falko's photos of 26.10.2026)
  // natur-haus2 (22.12.2026): the purlins lie where they carry – under the sheet, following its slope, from gable to gable, the middle ones on a light
  // truss of angle steel (before: eight of them lay flat at the walls' height like a ceiling, up to 38 cm under the sheet they were to hold)
  {
    const zu = x => HW + 0.08 + (0.4 * ((x < 2 ? x : 4 - x) + 0.12)) / 2.12 - 0.016; // the sheet's underside
    for (const x of [0.55, 1.05, 1.55, 1.95, 2.05, 2.45, 2.95, 3.45])
      box(x - 0.02, x + 0.02, 0.045, 3.955, zu(x) - 0.052, zu(x) - 0.004, MAT.galv, { grain: 'y' });
    // over the side walls the sheet rests on short brackets: between them one sees the light under the eaves
    for (const x of [0.075, 3.925])
      for (const y of [0.1, 1.05, 2.0, 2.95, 3.9])
        box(x - 0.02, x + 0.02, y - 0.03, y + 0.03, HW - 0.02, zu(x), MAT.galv);
    for (const s of [-1, 1]) {
      const xa = 2 + s * 1.9,
        L = [
          [
            [xa, 2.0, HW + 0.02],
            [2 + s * 0.01, 2.0, zu(2) - 0.075],
          ],
          [
            [xa, 2.0, HW + 0.02],
            [2 + s * 0.01, 2.0, HW + 0.02],
          ],
          [
            [2 + s * 0.95, 2.0, HW + 0.03],
            [2 + s * 0.5, 2.0, zu(2 + s * 0.5) - 0.085],
          ],
        ];
      for (const [p, q] of L) beam(p, q, 0.04, 0.04, MAT.galv, { cast: false });
    }
    box(1.98, 2.02, 1.98, 2.02, HW + 0.02, zu(2) - 0.05, MAT.galv, { grain: 'z' });
  }
  {
    const RISE = 0.38,
      zr = HW + 0.1 + RISE;
    for (const [xa, xb] of [
      [-0.12, 2.0],
      [4.12, 2.0],
    ])
      beam([xa, 2.0, HW + 0.08], [xb, 2.0, zr], 4.18, 0.03, ROOF0, { cast: true });
    // the two gable triangles of corrugated sheet: the paint outside, inside as dark as the walls (natur-haus2: before, the paint on both faces and
    // no place in the sheet's picture – two bright flat triangles under the roof)
    for (const y of [0.04, 3.96])
      for (const s of [-1, 1]) {
        // (s < 0: it looks south)
        const P = [
            [s < 0 ? 0.02 : 3.98, HW],
            [s < 0 ? 3.98 : 0.02, HW],
            [2.0, zr - 0.02],
          ],
          geo = new THREE.BufferGeometry().setFromPoints(P.map(([x, z]) => V(x, y, z)));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.flat(), 2));
        geo.computeVertexNormals();
        const me = new THREE.Mesh(geo, s < 0 === y < 2 ? PAINT : wallIn);
        me.castShadow = true; // (both: the sun's shadow map draws the faces turned away from it)
        me.receiveShadow = true;
        scene.add(tagPh(me));
      }
  }
  // the top rail on the north side, on brackets; it runs on past both corners so the leaves can clear the opening
  box(RAIL.x0, RAIL.x1, RAIL.y0, RAIL.y1, RAIL.z0, RAIL.z1, MAT.galv, { grain: 'x', cast: true });
  for (const x of [-0.5, 0.35, 1.3, 2.0, 2.7, 3.65, 4.5]) {
    box(x - 0.03, x + 0.03, 3.98, RAIL.y1, RAIL.z1, RAIL.z1 + 0.05, MAT.galv);
    // natur-haus2: where the rail runs on past the corner a strut behind the leaf's plane carries its end back to the corner post (before, a
    // plate hung there from nothing); the end stops grip round the rail
    if (x < 0 || x > 4) {
      box(x - 0.03, x + 0.03, 3.955, 4.0, RAIL.z0, RAIL.z1 + 0.05, MAT.galv);
      beam([x, 3.97, RAIL.z0 + 0.02], [x < 0 ? 0.03 : 3.97, 3.97, RAIL.z0 - 0.46], 0.02, 0.035, MAT.galv);
    }
  }
  for (const x of [-0.6, 4.6])
    box(x - 0.022, x + 0.022, RAIL.y0 - 0.004, RAIL.y1 + 0.004, RAIL.z0 - 0.06, RAIL.z1 + 0.004, MAT.blacksteel); // end stops
  // floor guides at the foot of the leaves
  for (const x of [OP.x0 - 0.2, OP.x1 + 0.2]) box(x - 0.04, x + 0.04, 4.05, 4.12, Z0, Z0 + 0.06, MAT.blacksteel);
  // a fluorescent tube under the roof (it glows when switched on: garden/garage_play.js lends it a light) and its switch by the door
  box(1.4, 2.6, 1.95, 2.05, HW - 0.07, HW, GM.white);
  box(1.42, 2.58, 1.97, 2.03, HW - 0.1, HW - 0.07, TUBE);
  box(0.5, 0.6, 3.865, 3.9, Z0 + 1.3, Z0 + 1.42, GM.white);
  box(0.535, 0.565, 3.855, 3.865, Z0 + 1.34, Z0 + 1.38, GM.grey);
}
// ---- the two sliding leaves: a steel frame with corrugated sheet outside, hung from two rollers each, a handle; the east one carries the
//      hasp with the padlock. Closed they meet in the middle (xm); open each one slides `travel` to its side. Built in the coordinates of
//      `parent` (the scene: site coordinates; a building's group: its local frame), each leaf a group of its own (it moves) ----
// (natur-haus2: `innen` – the inner face of the sheet, a skin of 3 mm as dark as the walls inside: the paint outside shone in the shut garage)
function mkLeaves({ parent, keys, xm, w, y0, y1, z0, z1, zr, travel, sheet = MAT.metal, edge = null, innen = null }) {
  const out = [];
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? xm - w : xm,
      x1 = x0 + w,
      g = new THREE.Group(),
      o = { parent: g, col: false, cast: true };
    const yf = y0,
      ys = y1 - 0.012; // frame from y0 to ys, the sheet in front of it
    // frame (40 × 40 tube): sides, top, bottom, a middle rail, a diagonal brace on the inside
    B(x0, x0 + 0.04, yf, ys, z0, z1, MAT.galv, o);
    B(x1 - 0.04, x1, yf, ys, z0, z1, MAT.galv, o);
    B(x0, x1, yf, ys, z1 - 0.04, z1, MAT.galv, o);
    B(x0, x1, yf, ys, z0, z0 + 0.04, MAT.galv, o);
    B(x0, x1, yf, ys, z0 + 0.98, z0 + 1.02, MAT.galv, o);
    {
      const a = [side < 0 ? x0 + 0.06 : x1 - 0.06, yf + 0.015, z0 + 0.06],
        b = [side < 0 ? x1 - 0.06 : x0 + 0.06, yf + 0.015, z0 + 0.96];
      const me = rod(a, b, 0.016, MAT.galv, g, 6);
      me.castShadow = true;
    }
    // the sheet, ribs upright
    const yi = innen ? ys + 0.003 : ys;
    B(x0 + 0.005, x1 - 0.005, yi, y1, z0 + 0.01, z1 - 0.005, sheet, Object.assign({ grain: 'z' }, o));
    if (innen) B(x0 + 0.005, x1 - 0.005, ys, yi, z0 + 0.01, z1 - 0.005, innen, Object.assign({ grain: 'z' }, o));
    if (edge) {
      // painted edges on the outside of the sheet (today's garage: white frames on the photos)
      B(x0, x0 + 0.05, y1, y1 + 0.008, z0, z1, edge, o);
      B(x1 - 0.05, x1, y1, y1 + 0.008, z0, z1, edge, o);
      B(x0 + 0.05, x1 - 0.05, y1, y1 + 0.008, z1 - 0.05, z1, edge, o);
      B(x0 + 0.05, x1 - 0.05, y1, y1 + 0.008, z0, z0 + 0.05, edge, o);
    }
    // the handle near the meeting edge (outside), standing off on two bolts; a pull handle inside too
    const hx = side < 0 ? x1 - 0.16 : x0 + 0.16,
      zh = z0 - 0.025;
    B(hx - 0.012, hx + 0.012, y1 + 0.03, y1 + 0.055, zh + 0.86, zh + 1.34, MAT.blacksteel, o);
    for (const z of [zh + 0.9, zh + 1.3]) B(hx - 0.01, hx + 0.01, y1, y1 + 0.03, z - 0.01, z + 0.01, MAT.blacksteel, o);
    B(hx - 0.012, hx + 0.012, yf - 0.05, yf - 0.025, zh + 0.9, zh + 1.25, MAT.blacksteel, o);
    for (const z of [zh + 0.93, zh + 1.22])
      B(hx - 0.01, hx + 0.01, yf - 0.025, yf, z - 0.01, z + 0.01, MAT.blacksteel, o);
    // hangers with rollers in the rail
    for (const x of [x0 + 0.16, x1 - 0.16]) {
      B(x - 0.03, x + 0.03, yf + 0.015, yf + 0.03, z1 - 0.06, zr + 0.04, MAT.galv, o);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), MAT.blacksteel);
      wh.rotation.x = Math.PI / 2;
      wh.position.copy(V(x, yf + 0.03, zr + 0.035));
      g.add(wh);
    }
    if (side > 0) {
      // hasp and padlock at the meeting edge
      B(x0 + 0.01, x0 + 0.09, y1, y1 + 0.012, zh + 1.08, zh + 1.13, MAT.blacksteel, o);
      B(x0 + 0.05, x0 + 0.09, y1 + 0.012, y1 + 0.03, zh + 1.02, zh + 1.07, MAT.brass, o);
    }
    mergeByMat(g);
    g.traverse(m => {
      if (m.isMesh) {
        m.userData.noMerge = true;
        tagPh(m);
      }
    });
    tagPh(g);
    parent.add(g);
    out.push({
      key: keys[side < 0 ? 0 : 1],
      side,
      g,
      x0,
      x1,
      y: (y0 + y1) / 2, // the leaf's plane (in the frame)
      ey: (y1 - y0) / 2 + 0.008,
      hx, // its handle
      z0,
      z1,
      travel,
      k: 0,
      want: 0,
    });
  }
  return out;
}
const leaves = mkLeaves({
  parent: scene,
  keys: ['garageW', 'garageO'],
  sheet: PAINT,
  innen: wallIn,
  edge: TRIM,
  xm: 2.0,
  w: LEAF.w,
  y0: LEAF.y0,
  y1: LEAF.y1,
  z0: LEAF.z0,
  z1: LEAF.z1,
  zr: RAIL.z0,
  travel: LEAF.travel,
});
// ======================= inside: shelves, workbench, tools =======================
// v43-vor (Falko, 25.12.2026: „Übrigens soll die Garage später nach hinten an die Werkstatt als zusätzlicher Raum gestellt werden“): what stands in it is a
// group of its own, so that a draft can have it cleared out (GARAGE.raeume)
const INHALT0 = { n: scene.children.length, col: COL.length };
// steel shelf (Schwerlastregal): four perforated uprights, five chipboard levels, X braces at the back; the things on it come from fill(level)
function shelf(x0, x1, y0, y1, levels, fill, backAt) {
  const z1 = Z0 + 1.95;
  for (const x of [x0, x1 - 0.035]) for (const y of [y0, y1 - 0.035]) box(x, x + 0.035, y, y + 0.035, Z0, z1, GM.galv);
  for (const lz of levels) {
    const z = Z0 + lz;
    box(x0, x1, y0, y1, z, z + 0.022, GM.board, { grain: x1 - x0 > y1 - y0 ? 'x' : 'y' });
    // the steel beams under each level
    if (x1 - x0 > y1 - y0)
      for (const y of [y0, y1 - 0.03]) box(x0, x1, y, y + 0.03, z - 0.05, z, GM.galv, { grain: 'x' });
    else for (const x of [x0, x1 - 0.03]) box(x, x + 0.03, y0, y1, z - 0.05, z, GM.galv, { grain: 'y' });
  }
  // X brace at the back (against the wall)
  const L = backAt;
  if (L.axis === 'x') {
    rod([x0 + 0.02, L.at, Z0 + 0.1], [x1 - 0.02, L.at, z1 - 0.1], 0.006, GM.galv);
    rod([x1 - 0.02, L.at, Z0 + 0.1], [x0 + 0.02, L.at, z1 - 0.1], 0.006, GM.galv);
  } else {
    rod([L.at, y0 + 0.02, Z0 + 0.1], [L.at, y1 - 0.02, z1 - 0.1], 0.006, GM.galv);
    rod([L.at, y1 - 0.02, Z0 + 0.1], [L.at, y0 + 0.02, z1 - 0.1], 0.006, GM.galv);
  }
  for (const lz of levels) fill(Z0 + lz + 0.022);
}
// small things on a level, along a run (a0 → a1) at depth range (t0, t1); axis 'y': the shelf runs along y (west or east wall)
// (natur-haus2: `zu` a stretch where something else stands already – the tool boxes)
function things(axis, a0, a1, t0, t1, z, kinds, zu = null) {
  if (zu) {
    things(axis, a0, zu[0], t0, t1, z, kinds);
    things(axis, zu[1], a1, t0, t1, z, kinds);
    return;
  }
  let a = a0 + rr(0.0, 0.06);
  const P = (u, t) => (axis === 'y' ? [t, u] : [u, t]);
  while (a < a1 - 0.08) {
    const k = kinds[Math.floor(rand() * kinds.length)];
    const w = item(k, axis, a, t0, t1, z, P, a1);
    a += w + rr(0.02, 0.08);
  }
}
// one item; returns the width it takes along the run (natur-haus2: what does not fit on the board any more, up to a1, is left out – tins stood in
// the air beside the shelves' ends)
function item(k, axis, a, t0, t1, z, P, a1 = 1e9) {
  const w2 = regalding(k, axis, a, t0, t1, z, a1); // natur-haus2: things with their lids, caps, handles and drips (garden/details_haus2.js)
  if (w2 !== null) return w2;
  const voll = w => a + w > a1 + 0.012;
  const tm = (t0 + t1) / 2,
    d = t1 - t0;
  const bx = (u0, u1, s0, s1, z0, z1, m) => {
    if (u1 > a1 + 0.012) return;
    const p = P(u0, s0),
      q = P(u1, s1);
    box(Math.min(p[0], q[0]), Math.max(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[1], q[1]), z0, z1, m);
  };
  const cy = (u, s, z0, z1, r, m, r2) => {
    if (u + r > a1 + 0.012) return;
    const p = P(u, s);
    cylz(p[0], p[1], z0, z1, r, m, 12, r2);
  };
  switch (k) {
    case 'carton': {
      const w = rr(0.22, 0.38),
        h = rr(0.14, 0.3);
      if (voll(w)) return w;
      bx(a, a + w, tm - d * 0.42, tm + d * 0.42, z, z + h, GM.carton);
      bx(a + w * 0.3, a + w * 0.7, tm - d * 0.43, tm - d * 0.42, z + h * 0.55, z + h * 0.8, GM.white);
      return w;
    }
    case 'crate': {
      const w = rr(0.3, 0.4),
        h = rr(0.16, 0.22),
        m = [GM.blue, GM.grey, GM.dark, GM.green][Math.floor(rand() * 4)];
      bx(a, a + w, tm - d * 0.45, tm + d * 0.45, z, z + h, m);
      return w;
    }
    case 'tins': {
      // paint tins, some stacked
      let u = a;
      for (let i = 0; i < 3; i++) {
        const r = rr(0.07, 0.1),
          h = rr(0.1, 0.17),
          m = rand() < 0.5 ? GM.white : GM.steel;
        cy(u + r, tm + rr(-0.05, 0.05), z, z + h, r, m);
        if (rand() < 0.4) cy(u + r, tm, z + h, z + h + h * 0.9, r * 0.95, rand() < 0.5 ? GM.white : GM.steel);
        u += 2 * r + 0.015;
      }
      return u - a;
    }
    case 'oil': {
      // motor oil and other cans: flat bottles with a cap
      let u = a;
      for (let i = 0; i < 3; i++) {
        const w = 0.09,
          m = [GM.yellow, GM.dark, GM.green, GM.red][Math.floor(rand() * 4)];
        bx(u, u + w, tm - 0.06, tm + 0.06, z, z + 0.22, m);
        cy(u + w / 2, tm, z + 0.22, z + 0.25, 0.015, GM.dark);
        u += w + 0.01;
      }
      return u - a;
    }
    case 'pots': {
      // stacked terracotta pots, cones
      const r = rr(0.07, 0.11),
        n = 3 + Math.floor(rand() * 4);
      for (let i = 0; i < n; i++) cy(a + r, tm, z + i * 0.035, z + i * 0.035 + r * 1.2, r, GM.terracotta, r * 0.72);
      return 2 * r;
    }
    case 'spray': {
      let u = a;
      for (let i = 0; i < 4; i++) {
        cy(u + 0.03, tm + rr(-0.06, 0.06), z, z + 0.19, 0.028, [GM.red, GM.blue, GM.steel, GM.yellow][i]);
        u += 0.07;
      }
      return u - a;
    }
    case 'cable': {
      // a coiled orange extension cable
      if (voll(0.28)) return 0.3;
      const p = P(a + 0.14, tm);
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 16), GM.orange);
      t.rotation.x = -Math.PI / 2;
      t.position.copy(V(p[0], p[1], z + 0.025));
      scene.add(tagPh(t));
      const t2 = t.clone();
      t2.position.y += 0.045;
      t2.scale.setScalar(0.93);
      scene.add(tagPh(t2));
      return 0.3;
    }
    case 'jars': {
      let u = a;
      for (let i = 0; i < 4; i++) {
        cy(u + 0.04, tm, z, z + 0.12, 0.04, GM.steel);
        cy(u + 0.04, tm, z + 0.12, z + 0.135, 0.042, [GM.red, GM.green, GM.yellow, GM.blue][i]);
        u += 0.09;
      }
      return u - a;
    }
    case 'trimmer': {
      // an orange hedge trimmer lying lengthwise
      if (voll(0.62)) return 0.64;
      bx(a, a + 0.28, tm - 0.07, tm + 0.07, z, z + 0.12, GM.orange);
      bx(a + 0.28, a + 0.62, tm - 0.03, tm + 0.03, z + 0.03, z + 0.05, GM.steel);
      return 0.64;
    }
    case 'gloves': {
      bx(a, a + 0.2, tm - 0.08, tm + 0.08, z, z + 0.04, GM.yellow);
      return 0.2;
    }
    case 'bucket': {
      cy(a + 0.15, tm, z, z + 0.28, 0.15, GM.grey, 0.12);
      return 0.3;
    }
    default:
      return 0.1;
  }
}
// west wall: a shelf along it (1.8 m)
const SW = { x0: 0.12, x1: 0.57, y0: 0.22, y1: 2.02 };
shelf(
  SW.x0,
  SW.x1,
  SW.y0,
  SW.y1,
  [0.1, 0.52, 0.94, 1.36, 1.78],
  z =>
    things(
      'y',
      SW.y0 + 0.04,
      SW.y1 - 0.04,
      SW.x0 + 0.03,
      SW.x1 - 0.03,
      z,
      z < Z0 + 0.3
        ? ['bucket', 'carton', 'crate', 'pots']
        : z < Z0 + 1.0
          ? ['tins', 'pots', 'carton', 'jars', 'spray']
          : ['carton', 'crate', 'cable', 'tins']
    ),
  { axis: 'y', at: SW.x0 + 0.01 }
);
col(SW.x0, SW.x1, SW.y0, SW.y1, Z0, Z0 + 1.95);
// east wall: the second shelf
const SE = { x0: 3.43, x1: 3.88, y0: 0.85, y1: 2.65 };
shelf(
  SE.x0,
  SE.x1,
  SE.y0,
  SE.y1,
  [0.1, 0.52, 0.94, 1.36, 1.78],
  z =>
    things(
      'y',
      SE.y0 + 0.04,
      SE.y1 - 0.04,
      SE.x0 + 0.03,
      SE.x1 - 0.03,
      z,
      z < Z0 + 0.3
        ? ['crate', 'carton', 'bucket']
        : z < Z0 + 1.0
          ? ['oil', 'spray', 'gloves', 'trimmer', 'jars']
          : ['carton', 'tins', 'crate', 'oil'],
      Math.abs(z - Z0 - 0.542) < 0.01 ? [0.98, 1.48] : Math.abs(z - Z0 - 0.962) < 0.01 ? [1.6, 2.1] : null
    ),
  { axis: 'y', at: SE.x1 - 0.01 }
);
col(SE.x0, SE.x1, SE.y0, SE.y1, Z0, Z0 + 1.95);
// (natur-haus2: the two tool boxes on it: garden/details_haus2.js garageDinge)
// the workbench against the south wall: beech top on a steel frame, a shelf below, a vice; the pegboard above with tools
const WB = { x0: 1.2, x1: 2.9, y0: 0.12, y1: 0.72, z: Z0 + 0.9 };
{
  const { x0, x1, y0, y1, z } = WB;
  box(x0, x1, y0, y1, z - 0.045, z, MAT.oakF, { grain: 'x' });
  for (const x of [x0 + 0.04, x1 - 0.08])
    for (const y of [y0 + 0.02, y1 - 0.06]) box(x, x + 0.04, y, y + 0.04, Z0, z - 0.045, GM.dark);
  box(x0 + 0.04, x1 - 0.04, y0 + 0.04, y1 - 0.04, Z0 + 0.18, Z0 + 0.2, GM.board, { grain: 'x' });
  box(x0 + 0.04, x1 - 0.04, y1 - 0.06, y1 - 0.02, z - 0.12, z - 0.045, GM.dark);
  // the pegboard (natur-haus2: the vice, the tools on their pegs with their outlines, what lies on and under the bench: garden/details_haus2.js)
  box(x0 + 0.05, x1 - 0.05, 0.1, 0.115, z + 0.15, z + 0.85, PEG, { grain: 'x' });
  col(x0, x1, y0, y1, Z0, z);
}
// (natur-haus2: the garden tools at the south wall, the sacks and tyres in the south-east corner, the wheelbarrow along the west wall, the bow saw and the
// hose at the east wall: garden/details_haus2.js garageDinge)
col(2.98, 3.88, 0.12, 0.8, Z0, Z0 + 0.6);
col(0.13, 0.78, 2.06, 3.88, Z0, Z0 + 0.66);
const INHALT = new THREE.Group();
INHALT.name = 'garage-inhalt';
INHALT.userData.mergeRoot = 'garage:inhalt';
for (const o of scene.children.slice(INHALT0.n)) INHALT.add(o);
scene.add(INHALT);
// natur-haus2: the small things in and round it, the traces of the years (garden/details_haus2.js); they stand and go with this garage
const ALTB = { c: LAGE.nach(0, 0), az: LAGE.az(90) }; // its corner and the heading of its x axis: where its seat, its radio and its lantern are
const AMBLECH = garageDinge({ Z0, HW, WB, col, b: ALTB });
// natur-haus2: what it stands on where a draft puts it, for the slab stays where it is (Falko, 20.12.2026: „das Betonfundament der Garage aber nicht“). A finger's
// breadth smaller than the slab and a hair lower, so that nothing flickers where the two lie in each other. v45-aufbau: kerb stones round paving slabs of half a metre,
// as two people can lay it (fert/fert_werkstatt_bau.js, gg/gg_werkbau.js) – no block of concrete
const SOCKEL = new THREE.Group(),
  SOCKELW = WALK.length;
SOCKEL.userData.platte = true;
SOCKEL.visible = false;
scene.add(SOCKEL);
const PLATTEN = pbrMat('pavers', { fallback: 0x9c968a, nrm: 0.9, rough: 1.1 }),
  RAND = { parent: SOCKEL, col: false, noMerge: true };
B(-0.06, 4.06, -0.06, 4.06, 0.095, Z0 - 0.003, PLATTEN, { parent: SOCKEL, walk: 'stone', col: false, noMerge: true, cast: false, grain: 'x' }); // prettier-ignore
for (const [x0, x1, y0, y1] of [[-0.14, -0.06, -0.14, 4.14], [4.06, 4.14, -0.14, 4.14], [-0.06, 4.06, -0.14, -0.06], [-0.06, 4.06, 4.06, 4.14]]) B(x0, x1, y0, y1, -0.35, Z0 - 0.003, MAT.conc, RAND); // prettier-ignore
phase(null);
const ALTG = new THREE.Group();
ALTG.name = 'garage-alt';
ALTG.userData.mergeRoot = 'garage:alt';
for (const o of scene.children.slice(ALT0.n)) if (!o.userData.platte) ALTG.add(o);
ALTG.add(SOCKEL);
scene.add(LAGE.stelle(ALTG)); // lage: with the slab under it at its real place (?lage=echt)
for (const o of scene.children.slice(ALT0.n)) if (o.userData.platte) LAGE.stelle(o); // … and what belongs to the slab itself
const ALTC = COL.slice(ALT0.col),
  ALTW = WALK[SOCKELW];
if (LAGE.an) for (const e of ALTC) e[9] = LAGE9;
// v43-vor: the colliders of what stands inside (not those of the row of tiles by its west wall), the nets of the loose things
const INHALTC = new Set(COL.slice(INHALT0.col).filter(e => e[0] > 0.09 && e[1] < 3.91 && e[2] > 0.09 && e[3] < 3.91)),
  INHALTG = [],
  GESTELL = new Map(); // V49: the nets of its frame that step aside just now → their layers
ALTG.traverse(o => /^garage:(regale|gross|klein)$/.test(o.userData.haus2 || '') && INHALTG.push([o, o.parent]));
ALTW.splice(0, 4, -0.14, 4.14, -0.14, 4.14); // (one walks on the kerb stones too)
ALTW[6] = 1e9; // (no floor as long as it stands on the slab)
// ---- natur-haus2 (Falko, 23.12.2026: „grundsätzlich wollen wir vom jetzigen Heute-Stand ausgehen, wo die Garage noch da steht“): as long as the garden of
// today is shown this one is the garage – also where a draft of the planner moves or turns it: walls, leaves, shelves and everything in them, lamp, seat,
// colliders and the footprint go as one rigid body (GARAGE.entwurf). ORT: null on its slab, else the frame its drawing (0 … 4) lies in, as a collider's
// (core/geo.js, index 9: site = (cx, cy) + turned local) ----
const ALT9 = { cx: 0, cy: 0, c: 1, s: 0 },
  HEIM = { p: ALTG.position.clone(), q: ALTG.quaternion.clone() };
let ORT = null;
const altW = (x, y) => (ORT ? [ORT.cx + x * ORT.c - y * ORT.s, ORT.cy + x * ORT.s + y * ORT.c] : LAGE.nach(x, y)),
  altL = (x, y) =>
    ORT
      ? [(x - ORT.cx) * ORT.c + (y - ORT.cy) * ORT.s, -(x - ORT.cx) * ORT.s + (y - ORT.cy) * ORT.c]
      : LAGE.zurueck(x, y);
// ort: { c: its middle, az: the compass heading of its door } or null: back on the slab, exactly as built → true when it moved
function altStellen(ort) {
  if (!ort && !ORT) return false;
  if (ort) {
    const a = (-ort.az * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a),
      cx = ort.c[0] - 2 * c + 2 * s,
      cy = ort.c[1] - 2 * s - 2 * c;
    if (ORT && Math.abs(cx - ORT.cx) + Math.abs(cy - ORT.cy) + Math.abs(c - ORT.c) + Math.abs(s - ORT.s) < 1e-7)
      return false;
    ORT = Object.assign(ALT9, { cx, cy, c, s });
    ALTG.position.copy(V(cx, cy, 0));
    ALTG.rotation.set(0, a, 0);
  } else {
    ORT = null;
    ALTG.position.copy(HEIM.p);
    ALTG.quaternion.copy(HEIM.q);
  }
  ALTG.updateMatrixWorld(true);
  for (const e of ALTC) e[9] = ORT || LAGE9;
  ALTW[9] = ORT || LAGE9;
  ALTB.c = altW(0, 0);
  ALTB.az = ORT ? (((ort.az + 90) % 360) + 360) % 360 : LAGE.az(90);
  return true;
}
// ======================= from phase 1: the same garage at the south end of the garden, the store for the Klingenholz =======================
// (garden/env.js built it as a closed box until 23.10.2026) Corrugated walls on a plank floor over concrete pads, the flat roof with its two
// PV modules, the north end open under a lintel with a rail and the two sliding leaves; inside boards stacked on stickers along the walls,
// the mower's and the cans' places by the door. A movable building ('garage' – plan view). Local frame (garden/site_base.js): x across
// (≈ east), y along it (≈ north: the door), z up.
const SB = (() => {
  const r = S0.garage.map(p => LAGE.nach(p[0], p[1])), // lage: the store turns with the garden
    c = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2],
    hy = Math.hypot(r[3][0] - r[0][0], r[3][1] - r[0][1]) / 2,
    hx = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) / 2,
    azN = (Math.atan2(r[3][0] - r[0][0], r[3][1] - r[0][1]) * 180) / Math.PI;
  return { b: { c, az: azN + 90 }, hx, hy, azN, zf: 0.14, zw: 0.14 + 2.2, op: 1.1 };
})();
phase(PHN.garage);
bldBegin('garage', 'Blechgarage', SB.b.c, { short: 'Garage', pad: 0.2 });
const SUED = (() => {
  const { b, hx, hy, zf, zw, op } = SB,
    g = siteGroup(b),
    r = rotDesc(b),
    T = 0.06,
    G = (x0, x1, y0, y1, z0, z1, m, o = {}) => gB(g, x0, x1, y0, y1, z0, z1, m, Object.assign({ cast: false }, o));
  // echt-bauen passung: thin sheet metal – what is built on stands before it on its own
  hauswaende('garage', b, [
    ['y', -hx, -hy, hy, -1, 'blech'],
    ['y', hx, -hy, hy, 1, 'blech'],
    ['x', -hy, -hx, hx, -1, 'blech'],
    ['x', hy + 0.1, -hx, hx, 1, 'blech', [{ a0: -op, a1: op, s: zf, h: zf + 1.98 }]],
  ]);
  // concrete pads, joists, plank floor (walkable)
  for (const x of [-hx + 0.2, hx - 0.2])
    for (const y of [-hy + 0.25, 0, hy - 0.25]) G(x - 0.2, x + 0.2, y - 0.2, y + 0.2, 0, 0.06, MAT.conc);
  for (const x of [-hx + 0.2, 0, hx - 0.2]) G(x - 0.05, x + 0.05, -hy, hy, 0.06, zf - 0.03, MAT.kvh, { grain: 'y' });
  G(-hx, hx, -hy, hy, zf - 0.03, zf, MAT.plank, { grain: 'y' });
  lwalk(r, -hx, hx, -hy, hy, zf, 'wood');
  // walls (ribs upright), the inner faces darker as in the old garage; the north end beside and above the opening
  const W = (x0, x1, y0, y1, inner, z0 = zf - 0.03) => {
    G(x0, x1, y0, y1, z0, zw, { def: MAT.metal, [inner]: wallIn }, { grain: 'z', cast: true });
    if (z0 < zf) lcol(r, x0, x1, y0, y1, z0, zw, 'wall');
  };
  W(-hx, -hx + T, -hy, hy, 'e');
  W(hx - T, hx, -hy, hy, 'w');
  W(-hx + T, hx - T, -hy, -hy + T, 'n');
  W(-hx + T, -op, hy - T, hy, 's');
  W(op, hx - T, hy - T, hy, 's');
  W(-op, op, hy - T, hy, 's', zf + 1.98);
  for (const [x, y] of [
    [-hx, -hy],
    [hx - 0.06, -hy],
    [-hx, hy - 0.06],
    [hx - 0.06, hy - 0.06],
  ])
    G(x, x + 0.06, y, y + 0.06, zf - 0.03, zw + 0.02, MAT.galv, { grain: 'z' });
  G(-op - 0.05, -op, hy - 0.12, hy + 0.01, zf, zf + 1.98, MAT.galv, { grain: 'z' });
  G(op, op + 0.05, hy - 0.12, hy + 0.01, zf, zf + 1.98, MAT.galv, { grain: 'z' });
  G(-op - 0.05, op + 0.05, hy - 0.12, hy + 0.01, zf + 1.93, zf + 1.98, MAT.galv, { grain: 'x' });
  // flat roof with the two PV modules (as before)
  G(-hx - 0.1, hx + 0.1, -hy - 0.12, hy + 0.12, zw, zw + 0.06, MAT.roofGrey, { cast: true });
  for (const y of [-1.0, 0.9]) {
    G(-0.58, 0.58, y - 0.88, y + 0.88, zw + 0.06, zw + 0.1, MAT.pvframe);
    G(-0.55, 0.55, y - 0.85, y + 0.85, zw + 0.1, zw + 0.12, MAT.pv, { cast: true });
  }
  // the rail beyond both sides of the opening, on brackets, and the leaves
  const zr = zf + 2.06;
  G(-op * 2 - 0.2, op * 2 + 0.2, hy + 0.01, hy + 0.095, zr, zr + 0.065, MAT.galv, { grain: 'x', cast: true });
  for (const x of [-op * 2 - 0.1, -op * 0.6, op * 0.6, op * 2 + 0.1])
    G(x - 0.03, x + 0.03, hy, hy + 0.095, zr + 0.065, zr + 0.11, MAT.galv);
  const lv = mkLeaves({
    parent: g,
    keys: ['suedW', 'suedO'],
    xm: 0,
    w: op + 0.05,
    y0: hy + 0.02,
    y1: hy + 0.072,
    z0: zf + 0.025,
    z1: zf + 2.02,
    zr,
    travel: op + 0.05,
  });
  // the store: boards on stickers, stacked along both long walls on bearers; a few beams standing at the back
  const stack = (x0, x1, y0, y1, n, seed) => {
    const R = (
      s => () =>
        ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    )(seed);
    for (const y of [y0 + 0.15, (y0 + y1) / 2, y1 - 0.15])
      G(x0, x1, y - 0.05, y + 0.05, zf, zf + 0.1, MAT.kvh, { grain: 'x' });
    let z = zf + 0.1;
    for (let i = 0; i < n; i++) {
      const t = 0.026 + R() * 0.026;
      let x = x0;
      while (x < x1 - 0.08) {
        const w = Math.min(x1 - x, 0.12 + R() * 0.12);
        G(x, x + w - 0.012, y0 + R() * 0.06, y1 - R() * 0.06, z, z + t, MAT.larch, { grain: 'y' });
        x += w;
      }
      z += t;
      if (i < n - 1)
        for (const y of [y0 + 0.15, (y0 + y1) / 2, y1 - 0.15])
          G(x0 + 0.02, x1 - 0.02, y - 0.012, y + 0.012, z, z + 0.022, MAT.kvh, { grain: 'x' });
      z += 0.022;
    }
    lcol(r, x0, x1, y0, y1, zf, z, 'holz');
  };
  stack(-hx + 0.12, -0.7, -hy + 0.15, 1.5, 16, 71);
  stack(0.7, hx - 0.12, -hy + 0.15, 0.8, 12, 72);
  for (let i = 0; i < 5; i++) {
    const x = -0.45 + i * 0.2;
    beam([x, -hy + 0.1, zf], [x + 0.05, -hy + 0.3, zf + 2.0], 0.1, 0.1, MAT.kvh, { cast: false, parent: g });
  }
  lcol(r, -0.55, 0.55, -hy + 0.06, -hy + 0.35, zf, zf + 2.0, 'holz');
  return { g, r, leaves: lv };
})();
// (its own copy of the centre: core/geo.js bldSet writes the moved place into it, and sW below moves SB.b's by BUILD.garage.tf – with one
// array for both a moved garage's doors and the mower's place lay twice as far away: garten-umbau V21u)
bldEnd({ c: SB.b.c.slice(), az: SB.azN + 180, L: SB.hy * 2, W: SB.hx * 2 });
phase(null);
// ======================= models: the mower and the petrol can (garden/garage_play.js uses them) =======================
// colours outdoors (they leave the garage)
const MM = {
  deck: plain({ color: 0x2f6a35, roughness: 0.45, metalness: 0.3 }),
  black: plain({ color: 0x1b1b1a, roughness: 0.6 }),
  tyre: plain({ color: 0x232322, roughness: 0.92 }),
  engine: plain({ color: 0x8a8f93, roughness: 0.5, metalness: 0.6 }),
  hub: plain({ color: 0xb8bdc0, roughness: 0.4, metalness: 0.7 }),
  bag: plain({ color: 0x2e3a2c, roughness: 0.95 }),
  cap: plain({ color: 0xe0b020, roughness: 0.5 }),
  red: plain({ color: 0xb8241c, roughness: 0.4, metalness: 0.05 }),
  redDark: plain({ color: 0x7a1912, roughness: 0.5 }),
};
// a petrol push mower (local frame: x right, y forward, z up; origin on the ground under the middle of the deck): green steel deck, four
// wheels, a grey engine with a black starter cover, a grass catcher behind, the handle back to the grip at y −0.98, z 0.93 with the safety bar
export const MOWER = { grip: [0, -0.98, 0.93], deck: [0.56, 0.6], len: 1.9 };
export function mkMower() {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    wheels = [];
  g.add(body);
  const add = (geo, m, x, y, z, o = {}) => {
    const me = new THREE.Mesh(geo, m);
    me.position.copy(V(x, y, z));
    if (o.rz) me.rotation.z = o.rz;
    if (o.rx) me.rotation.x = o.rx;
    if (o.ry) me.rotation.y = o.ry;
    me.castShadow = true;
    me.receiveShadow = true;
    (o.to || body).add(me);
    return me;
  };
  // deck: a rounded shell, a skirt, the chute at the back
  add(new RoundedBoxGeometry(0.54, 0.16, 0.58, 3, 0.06), MM.deck, 0, 0.0, 0.17);
  add(new THREE.BoxGeometry(0.56, 0.05, 0.6), MM.deck, 0, 0, 0.085);
  add(new THREE.BoxGeometry(0.3, 0.08, 0.06), MM.black, 0, -0.31, 0.16);
  // engine: block, starter cover, air filter, fuel cap, muffler
  add(new THREE.CylinderGeometry(0.12, 0.13, 0.12, 18), MM.engine, 0.0, 0.03, 0.31);
  add(new THREE.CylinderGeometry(0.13, 0.125, 0.09, 18), MM.black, 0.0, 0.03, 0.415);
  add(new THREE.BoxGeometry(0.1, 0.1, 0.12), MM.black, -0.13, 0.06, 0.34);
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), MM.cap, 0.1, -0.04, 0.38);
  add(new THREE.BoxGeometry(0.07, 0.07, 0.1), MM.engine, 0.15, 0.13, 0.29);
  // wheels with hubs
  for (const [x, y, r] of [
    [-0.3, 0.2, 0.09],
    [0.3, 0.2, 0.09],
    [-0.3, -0.21, 0.1],
    [0.3, -0.21, 0.1],
  ]) {
    const w = new THREE.Group();
    w.position.copy(V(x, y, r));
    g.add(w);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.045, 16), MM.tyre);
    t.rotation.z = Math.PI / 2;
    t.castShadow = true;
    w.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.05, 12), MM.hub);
    h.rotation.z = Math.PI / 2;
    w.add(h);
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.052, r * 1.5, 0.012), MM.hub);
      s.rotation.x = (i * Math.PI) / 3;
      w.add(s);
    }
    mergeByMat(w);
    wheels.push({ g: w, r });
  }
  // grass catcher between the handle bars
  add(new THREE.BoxGeometry(0.4, 0.28, 0.42), MM.bag, 0, -0.55, 0.3);
  add(new THREE.BoxGeometry(0.42, 0.04, 0.44), MM.deck, 0, -0.55, 0.46);
  add(new THREE.BoxGeometry(0.1, 0.03, 0.04), MM.black, 0, -0.33, 0.49);
  // handle: two tubes from the back of the deck up to the grip, a cross brace, the safety bar, the starter rope's grip on the right tube
  const tube = (p, q, r, m) => {
    const a = V(...p),
      b = V(...q),
      d = b.clone().sub(a),
      L = d.length(),
      me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 8), m);
    me.position.copy(a).addScaledVector(d, 0.5);
    me.quaternion.setFromUnitVectors(_up, d.normalize());
    me.castShadow = true;
    body.add(me);
    return me;
  };
  const G = MOWER.grip;
  for (const s of [-1, 1]) {
    tube([s * 0.22, -0.27, 0.2], [s * 0.235, -0.62, 0.55], 0.012, MM.black);
    tube([s * 0.235, -0.62, 0.55], [s * 0.24, G[1], G[2]], 0.012, MM.black);
  }
  tube([-0.24, G[1], G[2]], [0.24, G[1], G[2]], 0.016, MM.black);
  tube([-0.235, -0.66, 0.6], [0.235, -0.66, 0.6], 0.009, MM.black);
  tube([-0.22, G[1] + 0.05, G[2] - 0.03], [0.22, G[1] + 0.05, G[2] - 0.03], 0.008, MM.red);
  for (const s of [-1, 1])
    tube([s * 0.22, G[1] + 0.05, G[2] - 0.03], [s * 0.235, G[1] + 0.02, G[2] - 0.1], 0.007, MM.red);
  add(new THREE.BoxGeometry(0.08, 0.025, 0.03), MM.black, 0.27, -0.72, 0.66);
  tube([0.27, -0.72, 0.66], [0.06, 0.04, 0.42], 0.003, MM.black);
  mergeByMat(body);
  g.traverse(o => {
    if (o.isMesh) o.userData.noMerge = true;
  });
  return { g, body, wheels };
}
// the red 10 l petrol can (plastic): body, handle on top, the spout cap at the front corner; origin on the ground under its middle,
// long side along local y
export function mkPetrolCan(s = 1) {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z) => {
    const me = new THREE.Mesh(geo, m);
    me.position.copy(V(x * s, y * s, z * s));
    me.scale.setScalar(s);
    me.castShadow = true;
    me.receiveShadow = true;
    g.add(me);
    return me;
  };
  add(new RoundedBoxGeometry(0.15, 0.28, 0.3, 2, 0.025), MM.red, 0, 0, 0.14);
  add(new RoundedBoxGeometry(0.035, 0.05, 0.16, 1, 0.012), MM.red, 0, -0.01, 0.305);
  add(new RoundedBoxGeometry(0.035, 0.05, 0.03, 1, 0.01), MM.red, 0, -0.07, 0.29);
  add(new RoundedBoxGeometry(0.035, 0.05, 0.03, 1, 0.01), MM.red, 0, 0.05, 0.29);
  add(new THREE.CylinderGeometry(0.022, 0.024, 0.04, 12), MM.black, 0, 0.105, 0.3);
  add(new THREE.BoxGeometry(0.152, 0.004, 0.2), MM.redDark, 0, 0.0, 0.12);
  mergeByMat(g);
  g.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return g;
}
// Hubert's diesel can (the metal jerrycan model of game/quests.js): repainted olive, the rust stays
export function oliveCan(root) {
  root.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.map || !o.material.map.image) return;
    try {
      const img = o.material.map.image,
        w = img.width,
        h = img.height,
        c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const q = c.getContext('2d');
      q.drawImage(img, 0, 0);
      const d = q.getImageData(0, 0, w, h),
        a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        const r = a[i],
          gg = a[i + 1],
          b = a[i + 2],
          red = r - (gg + b) / 2,
          L = 0.3 * r + 0.59 * gg + 0.11 * b,
          k = Math.min(1, Math.max(0, (red - 25) / 50)),
          f = L / 95;
        a[i] = r + (92 * f - r) * k;
        a[i + 1] = gg + (100 * f - gg) * k;
        a[i + 2] = b + (55 * f - b) * k;
      }
      q.putImageData(d, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = o.material.map.flipY;
      t.wrapS = o.material.map.wrapS;
      t.wrapT = o.material.map.wrapT;
      t.anisotropy = ANISO;
      o.material = o.material.clone();
      o.material.map = t;
    } catch (e) {
      console.warn('olive can', e);
    }
  });
  return root;
}
// ======================= where the things stand =======================
// the two garages: the old one on the slab (phase 0; its frame is the garden's drawing: LAGE – or where a draft puts it: altW, altL above) and the one at the south end (from phase 1; its frame follows
// the building when it is moved in the plan view – BUILD.garage.tf). Per garage: toW/toL between its frame and the site, axes, inside,
// the door (opening x0..x1 at the outside face y), the leaves, home places in its frame ([lx, ly, compass degrees in the frame])
const sW = (lx, ly) => {
  const w = worldOf(SB.b, lx, ly),
    Bg = BUILD.garage;
  return Bg ? Bg.tf(w[0], w[1]) : w;
};
const sAxes = () => {
  const o = sW(0, 0),
    x = sW(1, 0),
    y = sW(0, 1);
  return { o, ax: [x[0] - o[0], x[1] - o[1]], ay: [y[0] - o[0], y[1] - o[1]] };
};
const GAR = {
  alt: {
    id: 'alt',
    ph: [PHN.bestand, PHN.garage],
    leaves,
    toW: altW,
    toL: altL,
    axes: () => {
      const o = altW(0, 0),
        x = altW(1, 0),
        y = altW(0, 1);
      return { o, ax: [x[0] - o[0], x[1] - o[1]], ay: [y[0] - o[0], y[1] - o[1]] };
    },
    inside: (lx, ly) => lx > 0.1 && lx < 3.9 && ly > 0.1 && ly < 3.9,
    door: { x0: OP.x0, x1: OP.x1, y: 3.98 },
    zf: Z0,
    home: { mower: [2.0, 2.78, 0], petrol: [3.63, 3.12, 0], diesel: [3.62, 3.6, 90] },
    bare: { c: [2.0, 5.0], hx: 1.35, hy: 0.9 },
  },
  sued: {
    id: 'sued',
    ph: [PHN.garage, 1e9],
    leaves: SUED.leaves,
    toW: sW,
    toL: (x, y) => {
      const { o, ax, ay } = sAxes(),
        dx = x - o[0],
        dy = y - o[1];
      return [dx * ax[0] + dy * ax[1], dx * ay[0] + dy * ay[1]];
    },
    axes: sAxes,
    inside: (lx, ly) => Math.abs(lx) < SB.hx - 0.06 && Math.abs(ly) < SB.hy - 0.06,
    door: { x0: -SB.op, x1: SB.op, y: SB.hy },
    zf: SB.zf,
    home: { mower: [0, SB.hy - 1.3, 0], petrol: [1.12, SB.hy - 0.45, 0], diesel: [1.12, SB.hy - 0.95, 90] },
    bare: { c: [0, SB.hy + 0.9], hx: SB.op + 0.25, hy: 0.85 },
  },
};
for (const G of Object.values(GAR)) for (const L of G.leaves) L.gar = G;
// the heading (compass degrees) of a garage's local +y – its door side
const headOf = G => {
  const { ay } = G.axes();
  return (Math.atan2(ay[0], ay[1]) * 180) / Math.PI;
};
// v43-vor: cleared out, the mower and the cans stand in the shed the draft has near it, without one outside along its east wall
function schuppen(G) {
  const m = G.toW(2, 2),
    d = it => Math.hypot(it.x - m[0], it.y - m[1]),
    it = ((window.GBAU && window.GBAU.state.items) || []).filter(q => q.typ === 'schuppen' && d(q) < 45).sort((a, b) => d(a) - d(b))[0], // prettier-ignore
    o = {};
  // (v51: a draft may say at which wall – beside a hall the east one is not always free)
  const a = it ? (it.az * Math.PI) / 180 : 0,
    [lx, ly] = GARAGE.neben || [4.75, 1.6],
    kx = lx > 2 ? lx - 0.15 : lx + 0.15;
  for (const [k, l, q] of [
    ['mower', [lx, ly], 0],
    ['petrol', [kx, ly - 0.9], 0.55],
    ['diesel', [kx, ly - 1.25], 0.8],
  ]) {
    const w = it ? [it.x + Math.sin(a) * q, it.y + Math.cos(a) * q] : G.toW(...l);
    o[k] = [w[0], w[1], it ? 0.1 : 0, it ? it.az : headOf(G)];
  }
  return o;
}
export const GARAGE = {
  GAR,
  alt: ALTG, // the old one on the slab, all its parts
  leaves: [...GAR.alt.leaves, ...GAR.sued.leaves],
  tube: TUBE,
  // where the tube's light shines from, its switch (natur-haus2: where the garage stands now)
  get light() {
    return [...altW(2.0, 2.0), HW - 0.16];
  },
  get switch() {
    return [...altW(0.55, 3.86), Z0 + 1.36];
  },
  Z0,
  HW,
  stoff: { dach: ROOF0, blech: PAINT, innen: wallIn, weiss: TRIM, stahl: MAT.galv, platten: PLATTEN, rand: MAT.conc }, // v45-aufbau: what its sheets and bars are made of
  sockel: SOCKEL,
  OP,
  LEAF,
  // garten-umbau (V21u): the garage in a draft of the garden (gbau/gb_bestand.js, after every change): '' as it is; 'weg' taken down –
  // the slab is bare; 'neu' moved: natur-haus2 (23.12.2026) – in the garden of today the old one itself stands where the draft puts it (ort: its middle and
  // the heading of its door), on a base of its own; the garage of the later phases (BUILD.garage) follows the draft by itself and is not shown before its
  // phase. The slab stays (Falko, 20.12.2026). off: taken down. n: counted up there whenever the garage's place has changed, z: here with every step of
  // it, a drag's too (garden/garage_play.js: the mower and the cans go along)
  stand: '',
  n: 0,
  z: 0,
  off: false,
  // v43-vor: cleared out in a draft – shelves, bench, garden tools, mower: the room is there for something else → true when that changed
  frei: false,
  neben: null, // v51: where the mower stands outside then, in its own frame [x, y] (null: at its east wall)
  raeume(on) {
    if (GARAGE.frei === !!on) return false;
    GARAGE.frei = !!on;
    INHALT.visible = !on;
    for (const [o, g] of INHALTG)
      if (on) g.remove(o);
      else g.add(o);
    for (const e of INHALTC) e[7] = on || GARAGE.off ? 1e9 : PHN.bestand;
    GARAGE.z++;
    return true;
  },
  // v51: a hall stands right before its gate and has a way through for it (gbau/gb_mehr_werkbau.js 'durch'): its two leaves are taken off, the rail stays → true when that changed
  angedockt: false,
  dock(on, immer = false) {
    if (GARAGE.angedockt === !!on && !immer) return false;
    GARAGE.angedockt = !!on;
    for (const L of leaves) L.g.visible = !on;
    GARAGE.z++;
    return true;
  },
  get amBlech() {
    return AMBLECH.visible; // V48: rust, run-off, moss, webs on its sheets
  },
  // v44-werk: looked into from above – its roof off, with waende its sheets as well (frame, floor and what stands in it stay)
  offen(dach, waende = false) {
    ROOF0.visible = !dach;
    PAINT.visible = wallIn.visible = AMBLECH.visible = !waende;
  },
  // V49: … and its frame, its rail and its leaves, as long as they stand right before the eye (gg/gg_fertigung_halle.js): the floor and what stands on it stay
  gestell(weg) {
    if (!weg === !GESTELL.size) return;
    const nimm = o => {
      if (o === SOCKEL || o === INHALT || INHALTG.some(e => e[0] === o)) return;
      if (o.isMesh) {
        GESTELL.set(o, o.layers.mask);
        o.layers.mask = 0;
      }
      o.children.forEach(nimm);
    };
    if (weg) return nimm(ALTG);
    for (const [o, m] of GESTELL) o.layers.mask = m;
    GESTELL.clear();
  },
  get gestellWeg() {
    return GESTELL.size;
  },
  // where a point of the site lies in its drawing (0 … 4 between its walls)
  innen: (x, y) => altL(x, y),
  entwurf(st, ort = null) {
    const bewegt = altStellen(ort);
    if (st === GARAGE.stand && !bewegt) return false;
    GARAGE.stand = st;
    GARAGE.off = ALTB.weg = st === 'weg';
    ALTG.visible = !GARAGE.off;
    SOCKEL.visible = !!ORT;
    for (const e of ALTC) e[7] = GARAGE.off || (GARAGE.frei && INHALTC.has(e)) ? 1e9 : PHN.bestand;
    ALTW[6] = GARAGE.off || !ORT ? 1e9 : PHN.bestand;
    GARAGE.z++;
    return true;
  },
  // its frame now, a copy ({ cx, cy, c, s }: site = (cx, cy) + turned drawing)
  lage: () => {
    const { o, ax } = GAR.alt.axes();
    return { cx: o[0], cy: o[1], c: ax[0], s: ax[1] };
  },
  // its footprint: the 4 × 4 m under its walls (core/geo.js inRect: az the heading of its x axis)
  recht: () => (ORT ? { c: altW(2, 2), az: ALTB.az, hx: 2, hy: 2 } : LAGE.kasten([0, 4, 0, 4])),
  // the sheet to paint on it, m²: its four sides (the leaves cover the opening) and the two gables
  blech: 4 * 3.96 * (HW - Z0) + 3.96 * 0.46,
  // a coat of paint in a draft (gbau/gb_umbau.js, the same sum as its paint on sheet): the old garage's walls and leaves; null: as today
  anstrich(hex) {
    if (hex == null) PAINT.color.copy(PAINT0);
    else {
      const c = new THREE.Color(hex);
      PAINT.color.setRGB(c.r / 0.34, c.g / 0.34, c.b / 0.34);
    }
  },
  // the garage standing in phase ph
  at: ph => (ph <= PHN.bestand ? GAR.alt : GAR.sued),
  // inside the old garage (site coordinates)
  inside: (x, y) => GAR.alt.inside(...altL(x, y)),
  // inside the garage of phase ph
  insideAt(ph, x, y) {
    const G = GARAGE.at(ph),
      l = G.toL(x, y);
    return G.inside(l[0], l[1]);
  },
  headOf,
  // home(phase): where the mower (deck middle, heading in compass degrees), the petrol can and the diesel can stand: [x, y, z, az]
  home(ph) {
    const G = GARAGE.at(ph),
      hd = headOf(G),
      o = {};
    if (GARAGE.frei && ph <= PHN.bestand) return schuppen(G);
    for (const k of ['mower', 'petrol', 'diesel']) {
      const [lx, ly, a] = G.home[k],
        w = G.toW(lx, ly);
      o[k] = [w[0], w[1], G.zf, a + hd];
    }
    return o;
  },
  // the worn patch in front of the door of the garage of phase ph: a rect for GRASS.bare
  bare(ph) {
    const G = GARAGE.at(ph);
    return { c: G.toW(G.bare.c[0], G.bare.c[1]), az: headOf(G) + 90, hx: G.bare.hx, hy: G.bare.hy };
  },
};
window.GARAGE = GARAGE;
// natur-haus2: the eye opens in the dark tin garage – the deeper one stands in it, less when one looks out through the open door, a little already on the
// threshold when one looks in
GROOMS.push((x, y) => {
  if ((window.PHASE ?? 99) > PHN.bestand || GARAGE.off) return 0;
  const [lx, ly] = altL(x, y),
    P = window.GAME && window.GAME.P,
    auf = Math.max(...GAR.alt.leaves.map(L => L.k)),
    raus = P ? Math.cos(((P.yaw - headOf(GAR.alt)) * Math.PI) / 180) : 0;
  if (lx < 0.1 || lx > 3.9 || ly < 0.1 || ly > 5) return 0;
  if (ly > 3.9) return lx > 0.75 && lx < 3.25 ? (1.2 * auf * Math.max(0, -raus) * (5 - ly)) / 1.1 : 0;
  const tief = Math.max(0, Math.min(1, (3.7 - ly) / 1.6));
  return 1.7 * (1 - auf * (1 - tief)) * (1 - 0.65 * auf * Math.max(0, raus));
});
