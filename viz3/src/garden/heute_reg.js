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
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { COL, WALK } from '../core/geo.js';
import { GSEATS } from './garten_kit.js';

export const HEUTE = new Map();
window.HEUTE = HEUTE;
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
  const root = new THREE.Group();
  root.name = 'heute:' + a.key;
  root.userData.mergeRoot = 'heute:' + a.key;
  root.userData.heute = a.key;
  const O = a.o.ort || null; // lage
  if (O) hin(a, O);
  // the root stands at the origin: what the block made keeps its place in the world
  for (const k of scene.children.slice(a.n0)) root.add(k);
  scene.add(root);
  root.updateMatrixWorld(true);
  // the footprint along the heading o.az: every vertex of the thing in its local axes (x along the heading, y across, as rectCorners)
  const az = (a.o.az || 0) - (O ? O.da : 0),
    rad = (az * Math.PI) / 180,
    ux = [Math.sin(rad), Math.cos(rad)],
    vy = [-Math.cos(rad), Math.sin(rad)];
  let u0 = 1e9,
    u1 = -1e9,
    v0 = 1e9,
    v1 = -1e9;
  root.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const x = V.x,
        y = -V.z,
        u = x * ux[0] + y * ux[1],
        v = x * vy[0] + y * vy[1];
      if (u < u0) u0 = u;
      if (u > u1) u1 = u;
      if (v < v0) v0 = v;
      if (v > v1) v1 = v;
    }
  });
  if (!(u1 > u0)) return null;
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
  HEUTE.set(a.key, H);
  return H;
}
