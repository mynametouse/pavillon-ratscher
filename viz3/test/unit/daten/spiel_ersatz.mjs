// The parts of the game that gg/gg_mitbau.js asks for, as far as it asks: for the unit test without a browser (garten_mitbau.test.mjs) and the
// workbench (tools/werkbank/mitbau.mjs). One file stands for all the modules named in SPIEL.
import * as THREE from 'three';
export const SPIEL = /\/(core\/(kern|save|assets|geo)|render\/render|game\/(walkable|player|avatar)|gbau\/gb_3d)\.js$/;
export const EREIGNISSE = [];
const ACTS = new Map(),
  MUTED = new Set(),
  STORE = new Map(),
  SPEC = new Map();
export const KERN = {
  act: a => ACTS.set(a.id, a),
  unact: id => ACTS.delete(id),
  acts: () => [...ACTS.values()],
  emit: (n, d) => EREIGNISSE.push([n, d]),
  mute: (n, an) => (an ? MUTED.add(n) : MUTED.delete(n), MUTED.has(n)),
  muted: MUTED,
};
export const SAVE = {
  keys: () => [...SPEC.keys()].map(key => ({ key })),
  key: (k, s) => (SPEC.set(k, s), k),
  get: k => structuredClone(STORE.has(k) ? STORE.get(k) : SPEC.get(k).def),
  set: (k, v) => {
    if (SPEC.get(k).check && !SPEC.get(k).check(v)) throw new Error('unexpected shape ' + k);
    STORE.set(k, structuredClone(v));
    return true;
  },
};
export const markDirty = () => {};
export const plain = o => new THREE.MeshStandardMaterial(o);
export const COL = [],
  WALK = [];
export const MOTION = { lastMove: 0 };
export const P = { x: 0, y: 0, feet: 0, yaw: 0, body: 0, pitch: 0, speed: 0, mode: 'walk' };
export const NETZE = { n: 0 };
export const rebuildGrids = () => void NETZE.n++;
export const CAM3 = { want: true, on: true, cur: 3.3 };
export const setView3 = v => void (CAM3.want = CAM3.on = !!v);
export const AVATAR = { kind: 'm', fig: { g: { visible: true } } };
export const GB3D = { geoOf: p => (GB3D.von ? GB3D.von(p) : new THREE.BoxGeometry(0.1, 0.1, 0.1)) };
