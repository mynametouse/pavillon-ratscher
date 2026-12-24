// natur-ernte: a small stand-in for the page (camera, clock, plan, planned things, fire) – enough to let gg/gg_ernte*.js run their whole course in node:
// picking, hanging up, preserving, cooking, eating (natur_ernte_ablauf.test.mjs). What draws and reckons is the real thing.
import fs from 'node:fs';
import * as T3 from 'three';
const R = new URL('../../', import.meta.url).href;
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
// (core/gartenrahmen.js asks the address how the garden lies: at its real place, as on the website)
globalThis.location = globalThis.location || { search: '?lage=echt', hostname: 'localhost' };
const ctx2 = () =>
  new Proxy(
    { canvas: {} },
    {
      get: (t, k) =>
        k in t
          ? t[k]
          : k === 'createImageData'
            ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
            : k === 'createRadialGradient' || k === 'createLinearGradient'
              ? () => ({ addColorStop() {} })
              : k === 'measureText'
                ? s => ({ width: s.length * 15 })
                : () => {},
      set: (t, k, v) => ((t[k] = v), true),
    }
  );
const el = tag => {
  const e = {
    tag,
    hidden: false,
    dataset: {},
    className: '',
    style: { setProperty() {} },
    _h: '',
    children: [],
    addEventListener() {},
    setAttribute() {},
    appendChild(c) {
      e.children.push(c);
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    getContext: () => ctx2(),
    toDataURL: () => 'data:,x',
    offsetHeight: 240,
    clientWidth: 1200,
    blur() {},
    remove() {},
  };
  Object.defineProperty(e, 'innerHTML', {
    get: () => e._h,
    set: v => {
      e._h = v;
    },
  });
  return e;
};
globalThis.document = { createElement: el, body: Object.assign(el('body')), activeElement: null };
export const LOG = [];
export const $ = () => null,
  stage = el('div'),
  scene = new T3.Scene(),
  cam = new T3.PerspectiveCamera(60, 1.7, 0.1, 500),
  V = (x, y, z) => new T3.Vector3(x, z, -y);
export const TICKS = [],
  ACTS = [],
  HOR = {};
const boden = (x, y) => 0.02 * x + 0.01 * y;
export const KERN = {
  ground: boden,
  act: o => ACTS.push(o),
  acts: () => ACTS, // (natur-korb: a seat at the plate)
  tick: f => TICKS.push(f),
  on: (k, f) => (HOR[k] = HOR[k] || []).push(f),
  emit: (k, d) => {
    LOG.push('emit ' + k + ' ' + JSON.stringify(d));
    (HOR[k] || []).forEach(f => f(d));
  },
  spots: () => ({}),
};
export const markDirty = () => {},
  plain = o => new T3.MeshStandardMaterial(o),
  LATE = {};
const ST = new Map();
export const SAVE = {
  keys: () => [],
  key() {},
  get: k => ST.get(k) ?? null,
  set: (k, v) => ST.set(k, JSON.parse(JSON.stringify(v))),
  folge() {}, // (another window of the page: there is none here)
};
export const siteUV = () => {};
export const MAT = { larch: new T3.MeshStandardMaterial() };
export const SFX = { pick() {}, match() {}, brush() {} };
export const P = { mode: 'orbit', x: 0, y: 0, yaw: 0, pitch: 0, feet: 0, eyeH: 1.62, speed: 0, tgt: [0, 0, 0] };
const kamera = () => {
  const s = PLAY.seat;
  cam.position.copy(V(P.x, P.y, s ? s.eye : boden(P.x, P.y) + 1.6));
  const a = (P.yaw * Math.PI) / 180,
    b = (P.pitch * Math.PI) / 180;
  cam.lookAt(
    cam.position.x + Math.sin(a) * Math.cos(b),
    cam.position.y + Math.sin(b),
    cam.position.z - Math.cos(a) * Math.cos(b)
  );
  cam.updateMatrixWorld(true);
};
// natur-korb: the walk's floor (a house's floor lies 14 cm up), places as they are kept, what the new modules ask for besides
export const BODEN = { extra: null };
export const floorAt = (x, y, z) => (BODEN.extra ? (BODEN.extra(x, y, z) ?? boden(x, y)) : boden(x, y));
// (what the drawing keeps can be a step beside the place: game/walkable.js neben)
export const ORT = { merke: (x, y) => [x + 0.4, y - 0.7, 20], lies: (x, y) => [x, y, -20] };
export const STREAM = { zAt: () => 0 };
export const HUD = { open: false, invOpen: false };
export const CV = { anchor: null, inside: () => false, zf: 0.5 };
export const GGINNEN = { ALL: new Map() };
export const PLAY = {
  seat: null,
  carry: null,
  hold: null,
  select() {},
  sit(o) {
    if (PLAY.seat) return false;
    if (![o.x, o.y, o.eye, o.yaw, o.pitch].every(Number.isFinite)) throw new Error('sit ' + JSON.stringify(o));
    o.back = o.back || [P.x, P.y, 0];
    PLAY.seat = o;
    P.x = o.x;
    P.y = o.y;
    P.yaw = o.yaw;
    P.pitch = o.pitch;
    kamera();
    return true;
  },
  stand() {
    const s = PLAY.seat;
    if (!s) return false;
    PLAY.seat = null;
    P.x = s.back[0];
    P.y = s.back[1];
    if (s.onLeave) s.onLeave();
    return true;
  },
  think: t => LOG.push('denkt: ' + t),
  zweitFns: [],
  zweit: f => PLAY.zweitFns.push(f),
  zweite: () => PLAY.zweitFns.map(f => f()).find(Boolean) || null,
};
export const CAM3 = { on: false, want: false },
  setView3 = v => {
    CAM3.on = v;
    LOG.push('view3 ' + v);
  };
export const audio = { raw: () => null },
  toast = t => LOG.push('toast: ' + t);
export const CLOCK = { t: 14 * 60, ui() {} };
export const DN = { e0: Math.round(Date.UTC(2026, 11, 23) / 864e5) };
export const AVATAR = { ready: false },
  ZFP = {},
  warmUp = () => {};
export const BLD = { bungalow: { c: [12, -30], az: 14, L: 5, W: 5 } };
globalThis.BUILD = { bungalow: { weg: false, root: { visible: true } } };
export const worldOf = (b, lx, ly) => {
  const a = (b.az * Math.PI) / 180;
  return [
    b.c[0] + lx * Math.sin(a) + ly * Math.sin(a - Math.PI / 2),
    b.c[1] + lx * Math.cos(a) + ly * Math.cos(a - Math.PI / 2),
  ];
};
globalThis.GBKARTEN = {
  doy: () => {
    const d = new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5);
    return Math.round((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1;
  },
  woche: () => Math.floor(GBKARTEN.doy() / 7),
  bereit: true,
};
const J = n => JSON.parse(fs.readFileSync(new URL('extra/pflanzen/dist/gartenplaner/' + n, R)));
const { GPMODEL: M } = await import(R + 'src/gplan/gplan_model.js');
const { GBBAU } = await import(R + 'src/gbau/gb_bau.js');
const { GBKAT } = await import(R + 'src/gbau/gb_katalog.js');
const { GPKUECHE } = await import(R + 'src/gplan/gp_ernte_arten.js');
const db = M.index({ pflanzen: J('pflanzen.json'), regeln: J('regeln.json'), gilden: J('gilden.json') });
export const GPLAN = {
  ready: true,
  data: { db },
  state: { items: [], show: true, age: 0, ernte: {} },
  gday: () => DN.e0 + Math.floor(CLOCK.t / 1440),
  changed: o => {
    LOG.push('gplan geändert ' + JSON.stringify(o));
    if (!o.no3d) GPLAN.view3d();
  },
  year: () => new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCFullYear(),
  site: () => ({
    boundary: [
      [-20, -50],
      [20, -50],
      [20, 40],
      [-20, 40],
    ],
    trees: [[-6, -8, 2.4, 0, 'apple']],
    buildings: [],
    paths: [],
  }),
  entries: () =>
    GPLAN.state.items.map((it, i) => ({
      p: db.byId.get(it.id),
      x: it.x,
      y: it.y,
      age: it.alter ?? 8,
      seed: M.seedOf(it),
      it,
      i,
      planted: it.st === 'gepflanzt',
      vis: true,
      picked: false,
      kraft: 1,
      bluete: 1,
    })),
  view3d() {
    const E = globalThis.GGERNTE;
    if (!E) return;
    E.sitzeNeu();
    for (const e of GPLAN.entries()) {
      E.rest(e);
      if (M.isTree(e.p) || e.p.schicht === 'strauch') {
        const C = new Float32Array(180).map((v, k) =>
          k % 3 === 1 ? 1 + ((k * 7) % 13) / 10 : Math.sin(k * 1.7) * 1.1
        );
        E.sitze(e, C, new T3.Matrix4().setPosition(e.x, boden(e.x, e.y), -e.y));
      }
    }
  },
};
let nr = 1;
export const GBAU = {
  on: true,
  state: { items: [] },
  add(typ, x, y, o = {}) {
    const it = { id: nr++, typ, x, y, az: o.az ?? 0, o: o.o || {} };
    GBAU.state.items.push(it);
    return it.id;
  },
  built: it => GBBAU.build(it.typ, it.o),
};
const toSite = (r, lx, ly) => [r.cx + lx * r.c - ly * r.s, r.cy + lx * r.s + ly * r.c];
export const GB3D = {
  LIVE: new Map(),
  toSite,
  n: 0,
  sync(items) {
    for (const it of items) {
      const E = globalThis.GGERNTE,
        key = JSON.stringify(it) + (E ? E.schluessel(it.id) : '') + GBKARTEN.woche(),
        alt = GB3D.LIVE.get(it.id);
      if (alt && alt.key === key) continue;
      const a = (it.az * Math.PI) / 180,
        B = GBBAU.build(it.typ, it.o);
      GPKUECHE.beet(B, it.id, GBKARTEN.doy(), E);
      GB3D.LIVE.set(it.id, {
        it,
        key,
        B,
        r: { cx: it.x, cy: it.y, c: Math.sin(a), s: Math.cos(a) },
        gz: boden(it.x, it.y),
        group: new T3.Group(),
      });
      GB3D.n++;
    }
    for (const id of [...GB3D.LIVE.keys()]) if (!items.some(q => q.id === id)) GB3D.LIVE.delete(id);
  },
};
export const GGBLUETE = {
  an: false,
  platzFuer: p => ({ x: p.id === 'feuerplatz' ? -4 : 3, y: p.id === 'feuerplatz' ? -22 : -14 }),
  blick() {},
  zeige() {},
};
const Q = new Map();
export const GGFEUER = {
  Q,
  zustand: k => Q.get(k) || null,
  einlegen: k => (Q.get(k).holz = 1),
  anzuenden: k => (Q.get(k).brennt = true),
  nachlegen: () => {},
  klang: () => {},
};
export const step = (dt = 0.05, n = 1) => {
  for (let i = 0; i < n; i++) {
    for (const it of GBAU.state.items)
      if (it.typ === 'feuerstelle' && !Q.has(it.id + ':0'))
        Q.set(it.id + ':0', {
          key: it.id + ':0',
          id: it.id,
          art: 'feuer',
          x: 0,
          y: 0,
          z: 0.25,
          brennt: false,
          holz: 0,
        });
    kamera();
    for (const f of TICKS) f(dt);
  }
};
export const HAENDE = { n: 0, max: 0 };
globalThis.GGERNTEHAND = {
  S: { an: false },
  zeig(T) {
    for (const k of ['R', 'L'])
      if (T[k]) {
        const q = T[k];
        for (const v of [q.p, q.z, q.y])
          if (![v.x, v.y, v.z].every(Number.isFinite)) throw new Error('Hand nicht endlich');
        HAENDE.max = Math.max(HAENDE.max, q.p.distanceTo(cam.position));
      }
    HAENDE.n++;
    return true;
  },
  aus() {},
};
export { M, db };
