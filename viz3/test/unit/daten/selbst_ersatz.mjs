// What gg/gg_selbst.js asks of the page and the game beyond spiel_ersatz.mjs: head, kernel with events and ticks, camera, sound, a figure that only
// takes notes, and as much of a document as the card and the hints need. For natur_hand_app.test.mjs.
import * as THREE from 'three';
import * as E from './spiel_ersatz.mjs';
export * from './spiel_ersatz.mjs';
export const SPIEL2 =
  /\/(core\/(head|kern|save|assets)|render\/render|audio\/audio|game\/(camera|walkable)|gbau\/gb_3d|gg_hand|gg_schau_ton)\.js$/;
export const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 4000),
  scene = new THREE.Scene(),
  stage = { clientWidth: 1366, clientHeight: 768 };
const HOERT = new Map(),
  TICKS = [];
export const KERN = {
  ...E.KERN,
  on: (n, f) => HOERT.set(n, [...(HOERT.get(n) || []), f]),
  emit(n, d) {
    E.EREIGNISSE.push([n, d]);
    for (const f of HOERT.get(n) || []) f(d);
  },
  tick: f => TICKS.push(f),
  ground: () => 0,
};
export const takt = dt => TICKS.forEach(f => f(dt));
export const GB3D = { ...E.GB3D, mat: () => null };
export const audio = { raw: () => null },
  TOASTS = [],
  toast = t => TOASTS.push(t);
export const CAMSET = { fn: null },
  FAR0 = () => 4000;
// the film's camera: from the south, above
export const applyCam = () => {
  if (CAMSET.fn && CAMSET.fn()) return;
  cam.fov = 40;
  cam.position.set(9, 7, 9);
  cam.lookAt(0, 1, 0);
  cam.updateMatrixWorld();
};
export const TOENE = [],
  GGTON = { spiele: (n, p, q) => TOENE.push([n, q]) };
const FIG = new Map();
export const GRIFFE = new Set(),
  GGHAND = {
    figur(w) {
      if (!FIG.has(w)) {
        const f = { g: new THREE.Group(), da: () => true, fehler: null, wo: null };
        f.stelle = (x, y, z, az) => {
          if (![x, y, z, az].every(Number.isFinite)) throw new Error('a person at no place');
          f.wo = [x, y, z, az];
        };
        f.traegt = f.takt = f.ruhe = f.geh = () => {};
        f.griff = art => GRIFFE.add(art);
        FIG.set(w, f);
      }
      return FIG.get(w);
    },
  };
// ---- a document of one's own ----
class Teil {
  constructor() {
    this.dataset = {};
    this.kinder = new Map();
    this.hoert = {};
    this.klassen = new Set();
    this.textContent = this.html = this.className = this.title = '';
    this.hidden = false;
    this.style = {};
    this.da = true;
    this.classList = {
      toggle: (k, an) => (an ? this.klassen.add(k) : this.klassen.delete(k)),
      add: k => this.klassen.add(k),
      remove: k => this.klassen.delete(k),
    };
  }
  set innerHTML(t) {
    this.html = t;
  }
  get innerHTML() {
    return this.html;
  }
  querySelector(s) {
    if (!this.kinder.has(s)) this.kinder.set(s, new Teil());
    return this.kinder.get(s);
  }
  addEventListener(n, f) {
    this.hoert[n] = f;
  }
  appendChild(e) {
    this.letztes = e;
  }
  insertBefore(e) {
    this.letztes = e;
  }
  remove() {
    this.da = false;
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 1366, height: 768 };
  }
  blur() {}
}
export const seite = { host: new Teil(), leiste: new Teil() };
export function dokument() {
  globalThis.document = {
    body: { dataset: {} },
    activeElement: null,
    createElement: () => new Teil(),
    querySelector: () => null,
  };
}
