// Stand-ins for the parts of the page that the film „Vom Block zum Brett“ asks for (gg/gg_fertigung_block.js and what belongs to it), so that all of it runs on the workbench without a
// browser: tools/werkbank/film.js. A level lawn, the workshop's machines where they stand today, a page that swallows everything.
import * as THREE from "three";
import { WB } from "./skizze.mjs";
export const V = WB.V,
  scene = WB.scene,
  cam = WB.cam;
// ---- the page ----
const nichts = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : nichts), set: () => true, apply: () => nichts, construct: () => nichts }); // prettier-ignore
class Ding {
  constructor() {
    this.dataset = {};
    this.style = {};
    this.classList = {
      add() {},
      remove() {},
      toggle() {},
      contains: () => false,
    };
    this.kinder = {};
    this.textContent = "";
    this.innerHTML = "";
  }
  querySelector(s) {
    return (this.kinder[s] ||= new Ding());
  }
  querySelectorAll() {
    return [];
  }
  addEventListener() {}
  removeEventListener() {}
  setAttribute() {}
  appendChild(e) {
    return e;
  }
  append() {}
  remove() {}
  focus() {}
  closest() {
    return null;
  }
  getContext() {
    return new Leinwand().getContext();
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 100, height: 20 };
  }
}
// a canvas that keeps what is painted into it by pixels, by other canvases and as plain rectangles: enough for the grain of the wood
class Leinwand extends Ding {
  set width(v) {
    this._w = v;
    this._d = null;
  }
  get width() {
    return this._w || 0;
  }
  set height(v) {
    this._h = v;
    this._d = null;
  }
  get height() {
    return this._h || 0;
  }
  get bild() {
    if (!this._d)
      this._d = new Uint8ClampedArray(this.width * this.height * 4).fill(255);
    return { d: this._d, w: this.width, h: this.height };
  }
  getContext() {
    if (this.ctx) return this.ctx;
    const C = this,
      Z = {
        fillStyle: "#000",
        globalAlpha: 1,
        globalCompositeOperation: "source-over",
      };
    const farbe = (s) => {
      const m = /rgba?\(([^)]+)\)/.exec(String(s));
      return m ? m[1].split(",").map(Number) : null;
    };
    const eigen = {
      canvas: C,
      createImageData: (w, h) => ({
        width: w,
        height: h,
        data: new Uint8ClampedArray(w * h * 4),
      }),
      getImageData: (x, y, w, h) => ({
        width: w,
        height: h,
        data: new Uint8ClampedArray(w * h * 4),
      }),
      putImageData(q, x, y, sx = 0, sy = 0, sw = q.width, sh = q.height) {
        const B = C.bild;
        if (x + sw > B.w || y + sh > B.h) return;
        for (let j = 0; j < sh; j++)
          B.d.set(
            q.data.subarray(
              (j + sy) * q.width * 4,
              ((j + sy) * q.width + sw) * 4,
            ),
            ((y + j) * B.w + x) * 4,
          );
      },
      drawImage(q, ...a) {
        const Q = q.bild,
          B = C.bild;
        if (!Q || !Q.w) return;
        const [x, y, w, h] =
            a.length > 4 ? a.slice(4) : [a[0], a[1], a[2] ?? Q.w, a[3] ?? Q.h],
          k = Z.globalAlpha;
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const s = ((((j / h) * Q.h) | 0) * Q.w + (((i / w) * Q.w) | 0)) * 4,
              z = (((y + j) | 0) * B.w + ((x + i) | 0)) * 4;
            for (let c = 0; c < 3; c++)
              B.d[z + c] = B.d[z + c] * (1 - k) + Q.d[s + c] * k;
          }
      },
      fillRect(x, y, w, h) {
        const f = farbe(Z.fillStyle),
          B = C.bild;
        if (!f) return;
        const mal = Z.globalCompositeOperation === "multiply",
          k = Z.globalAlpha * (f[3] ?? 1);
        for (
          let j = Math.max(0, y | 0);
          j < Math.min(B.h, Math.ceil(y + h));
          j++
        )
          for (
            let i = Math.max(0, x | 0);
            i < Math.min(B.w, Math.ceil(x + w));
            i++
          )
            for (let c = 0; c < 3; c++) {
              const z = (j * B.w + i) * 4 + c;
              B.d[z] =
                B.d[z] * (1 - k) + (mal ? (B.d[z] * f[c]) / 255 : f[c]) * k;
            }
      },
      measureText: () => ({ width: 0 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      createPattern: () => null,
    };
    return (this.ctx = new Proxy(eigen, { get: (t, k) => (k in t ? t[k] : k in Z ? Z[k] : () => {}), set: (t, k, v) => ((Z[k] = v), true) })); // prettier-ignore
  }
}
globalThis.document ||= Object.assign(new Ding(), { body: new Ding(), documentElement: new Ding(), createElement: t => (t === 'canvas' ? new Leinwand() : new Ding()), getElementById: () => null }); // prettier-ignore
export const $ = () => null,
  stage = new Ding();
// ---- the game ----
export const TICKS = [];
export const KERN = { lights: { borrow() {} }, tick: fn => TICKS.push(fn), emit() {}, on() {}, ground: () => 0, act() {}, unact() {} }; // prettier-ignore
export const markDirty = () => {},
  warmUp = () => {},
  MOTION = { bis: 0 },
  floorAt = () => 0,
  ANISO = 4,
  patchSV = (m) => m;
export const plain = (o) => {
  const { envMapIntensity, ...q } = o || {};
  return new THREE.MeshStandardMaterial(q);
};
export const CAMSET = { fn: null, schatten: null };
// where they stand today (as WPLATZ.liste() has them), seen from the mill: the rails run into the lean-to, the drum sander at its one side, the table saw at the other, behind that two benches
export const ORTE = [
  ["ws-blockbandsaege", "h:saege", 0, 0, 90, { l: 1.5 }, 1.5, 1.4],
  ["ws-trommelschleifer", "h:trommel", 1.2, 2.28, 90, {}, 0.9, 1.35],
  ["ws-tischkreissaege", "h:kreis", 1, -2.15, 90, {}, 0.82, 0.86],
  ["ws-werkbank", "h:hinten", 2.355, -2.705, 0, {}, 1.82, 0.63],
  ["ws-werkbank", "h:west", 1.51, -3.305, 90, {}, 1.06, 0.62],
].map(([typ, key, x, y, az, o, w, d]) => ({ typ, x, y, az, key, heute: true, o, w, d })); // prettier-ignore
// the lean-to: a wall behind and at the far end
const DACH = { key: "werkstatt", x: 1.45, y: -0.245, az: 0, l: 6.8, d: 2.5, h: 2.2, offen: ["n", "o"] }; // prettier-ignore
export const WPLATZ = { liste: () => ORTE, gebaeude: () => DACH },
  STUECKE = new Map(), // key → { g } of a machine of today that has a picture of its own
  WSTUECK = { von: (k) => STUECKE.get(k) || null },
  WORKS = { loese() {}, covered: () => true },
  WAGG = { laeuft() {} },
  GBAU = { state: { items: [] } },
  GB3D = { LIVE: new Map() },
  FTON = { S: { an: false }, lauf() {}, still() {}, klang() {} },
  audio = nichts;
// (V65: what the film has asked for since: leaves before the eye, colliders, doors, the frame of the garden, the garage)
export const BAUMLICHT = { BLICK: { value: { x: 0, y: 0, z: 0, w: 0 } }, AST: { value: 0 } },
  COL = [],
  CG = new Map(),
  cellItems = () => [],
  phOk = () => true,
  toLocal = (e, x, y) => [x, y],
  BUILD = [],
  DOORS = [],
  LAGE = { nach: (x, y) => [x, y], zurueck: (x, y) => [x, y], az: a => a, winkel: a => a },
  GARAGE = { frei: false, inside: () => false, innen: (x, y) => [x, y], gestell() {} };
