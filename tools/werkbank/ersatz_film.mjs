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
// where they stand today (from the page: WPLATZ.liste())
export const ORTE = [
  {
    typ: "ws-blockbandsaege",
    x: 0,
    y: 0,
    az: 90,
    key: "h:saege",
    heute: true,
    o: { l: 1.5 },
  },
  {
    typ: "ws-trommelschleifer",
    x: 5.2,
    y: 1.1,
    az: 0,
    key: "h:trommel",
    heute: true,
    o: {},
  },
  {
    typ: "ws-tischkreissaege",
    x: 8.2,
    y: 1.1,
    az: 0,
    key: "h:kreis",
    heute: true,
    o: {},
  },
];
export const WPLATZ = { liste: () => ORTE },
  WSTUECK = { von: () => null },
  WORKS = { loese() {} },
  WAGG = { laeuft() {} },
  GBAU = { state: { items: [] } },
  GB3D = { LIVE: new Map() },
  FTON = { S: { an: false }, lauf() {}, still() {}, klang() {} },
  audio = nichts;
