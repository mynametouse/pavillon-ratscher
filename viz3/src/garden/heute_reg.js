// ===================== garten-bestand (V20t): the small things of today as things of their own (HEUTE) =====================
// Falko, 9.12.2026: „Es soll auch alles Bestehende in einem bestimmten Modus verschiebbar sein … Also alles soll grundsätzlich
// verschiebbar sein und veränderbar.“ garden/garten_heute.js builds the small things on Falko's photos one block at a time; heuteAn(key,
// name, o) before a thing and heuteAus() after it gather what the block made: its meshes go into one group of their own (merged per
// thing by render/zmerge.js – `mergeRoot` –, the group stands at the origin until a draft moves it), and its colliders, floors and seats
// are noted, so that a draft of the garden mode can move, turn or take it away (gbau/gb_bestand.js, gg/gg_bestand.js). Nothing changes
// for the game: the same meshes, colliders and seats as before.
//   HEUTE: key → { key, name, art, root, c: [x, y] the turning point, r0: { c, az, hx, hy } the footprint of today (compass heading of
//          its local x), col: [i0, i1) and walk: [i0, i1) in COL / WALK, seats: [{ s, c0, az0 }], fest: only taken away, never moved }
//   o: { az: the heading the footprint is measured along (default 0: north–south), art: a word for the kind, fest, c: the turning point,
//        ort: lage – the thing is written down where the drawing had it and really stands elsewhere: the motion there (garden/site_base.js
//        ortBei / ortVon; null without ?lage=echt) – its meshes, colliders, floors, seats, turning point and footprint go along }
//   v27-nachbarn: o.nachbar – a building of the neighbours (fuss: its outline [back N, front N, front S, back S]). What the block made stays where it is and goes into the
//        nets all things share (a group for each of them were eighty draw calls more); every mesh carries its key (userData.nb), render/zmerge.js writes down which corners
//        of a net are its own (userData.nbT), and gbau/gb_fernhaus.js moves those. root: a group for the ray alone; teile: what the block put into the scene; hoch: its
//        lowest and highest corner; glb: the models that stand in it (heuteDazu). It never changes a draft (gg/gg_bestand.js)
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { COL, WALK } from '../core/geo.js';
import { GSEATS } from './garten_kit.js';

export const HEUTE = new Map();
window.HEUTE = HEUTE;
// V48: the dug earth of today, a net each with its reach in metres [{ m, r }] – it goes where something is laid or built over it (gbau/gb_strauch.js)
export const GRABEN = { L: [] };
let A = null;
const V = new THREE.Vector3();
export function heuteAn(key, name, o = {}) {
  A = { key, name, o, n0: scene.children.length, c0: COL.length, w0: WALK.length, s0: GSEATS.length };
}
// lage: everything the block made, from its place in the drawing to its real one (O: { f, da })
function hin(a, O) {
  const t = (O.da * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t),
    o = O.f(0, 0),
    M = new THREE.Matrix4().makeRotationY(t).setPosition(o[0], 0, -o[1]),
    neu = new Map(); // a turned box's frame may serve several boxes
  for (const k of scene.children.slice(a.n0)) k.applyMatrix4(M);
  const kasten = e => {
    const r = e[9];
    if (r) {
      if (!neu.has(r)) {
        const p = O.f(r.cx, r.cy);
        neu.set(r, { cx: p[0], cy: p[1], c: r.c * c - r.s * s, s: r.s * c + r.c * s });
      }
      e[9] = neu.get(r);
      return;
    }
    const p = O.f((e[0] + e[1]) / 2, (e[2] + e[3]) / 2),
      hx = (e[1] - e[0]) / 2,
      hy = (e[3] - e[2]) / 2;
    e[0] = -hx;
    e[1] = hx;
    e[2] = -hy;
    e[3] = hy;
    e[9] = { cx: p[0], cy: p[1], c, s };
  };
  for (let i = a.c0; i < COL.length; i++) kasten(COL[i]);
  for (let i = a.w0; i < WALK.length; i++) kasten(WALK[i]);
  for (const b of new Set(GSEATS.slice(a.s0).map(q => q.b))) {
    b.c = O.f(b.c[0], b.c[1]);
    b.az -= O.da;
  }
}
export function heuteAus() {
  const a = A;
  A = null;
  if (!a || HEUTE.has(a.key)) return null;
  const root = new THREE.Group(),
    nb = !!a.o.nachbar, // v27-nachbarn
    teile = nb ? scene.children.slice(a.n0) : null;
  root.name = 'heute:' + a.key;
  if (!nb) root.userData.mergeRoot = 'heute:' + a.key;
  root.userData.heute = a.key;
  const O = a.o.ort || null; // lage
  if (O) hin(a, O);
  // the root stands at the origin: what the block made keeps its place in the world
  if (!nb) for (const k of scene.children.slice(a.n0)) root.add(k);
  scene.add(root);
  root.updateMatrixWorld(true);
  // the footprint along the heading o.az: every vertex of the thing in its local axes (x along the heading, y across, as rectCorners)
  const F = (nb && a.o.fuss) || null,
    az = F ? (Math.atan2(F[1][0] - F[0][0], F[1][1] - F[0][1]) * 180) / Math.PI : (a.o.az || 0) - (O ? O.da : 0),
    rad = (az * Math.PI) / 180,
    ux = [Math.sin(rad), Math.cos(rad)],
    vy = [-Math.cos(rad), Math.sin(rad)];
  let u0 = 1e9,
    u1 = -1e9,
    v0 = 1e9,
    v1 = -1e9,
    z0 = 1e9,
    z1 = -1e9;
  const miss = o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    if (nb) o.userData.nb = a.key;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (V.y < z0) z0 = V.y;
      if (V.y > z1) z1 = V.y;
      const x = V.x,
        y = -V.z,
        u = x * ux[0] + y * ux[1],
        v = x * vy[0] + y * vy[1];
      if (u < u0) u0 = u;
      if (u > u1) u1 = u;
      if (v < v0) v0 = v;
      if (v > v1) v1 = v;
    }
  };
  for (const k of teile || [root]) {
    if (nb) k.updateMatrixWorld(true);
    k.traverse(miss);
  }
  if (!(u1 > u0)) return null;
  if (F) {
    // (its walls, not its eaves)
    const uv = F.map(p => [p[0] * ux[0] + p[1] * ux[1], p[0] * vy[0] + p[1] * vy[1]]);
    u0 = Math.min(...uv.map(q => q[0]));
    u1 = Math.max(...uv.map(q => q[0]));
    v0 = Math.min(...uv.map(q => q[1]));
    v1 = Math.max(...uv.map(q => q[1]));
  }
  const um = (u0 + u1) / 2,
    vm = (v0 + v1) / 2,
    c = [ux[0] * um + vy[0] * vm, ux[1] * um + vy[1] * vm],
    r0 = { c, az, hx: Math.max(0.15, (u1 - u0) / 2), hy: Math.max(0.15, (v1 - v0) / 2) };
  const H = {
    key: a.key,
    name: a.name,
    art: a.o.art || 'ding',
    root,
    c: a.o.c ? (O ? O.f(a.o.c[0], a.o.c[1]) : a.o.c.slice()) : c.slice(),
    r0,
    col: [a.c0, COL.length],
    walk: [a.w0, WALK.length],
    seats: GSEATS.slice(a.s0).map(s => ({ s, c0: s.b.c.slice(), az0: s.b.az })),
    fest: !!a.o.fest,
  };
  if (nb)
    Object.assign(H, { nachbar: true, teile, hoch: [z0, z1], glb: [], neigh: a.o.neigh || [], kahl: a.o.kahl || null }); // v27-nachbarn
  HEUTE.set(a.key, H);
  return H;
}
// v27-nachbarn: models put into a building of the neighbours after it was built (pavilion/interior.js placeGLB): they go with it
export function heuteDazu(key, fn) {
  const L = () => window.GLB_PLACED || [],
    n = L().length;
  fn();
  const H = HEUTE.get(key);
  if (H && H.glb) H.glb.push(...L().slice(n));
}
