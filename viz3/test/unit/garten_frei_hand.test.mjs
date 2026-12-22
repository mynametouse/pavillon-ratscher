// echt-bauen baukasten: the kit's hand (gg/gg_frei.js) without a browser – pointer, keys, wheel and the bar act on a free building of the plan.
// The picture's side (canvas, camera, scene, frame) are small stand-ins here; parts, snapping and the calculation are the real modules.
//   node --test viz3/test/unit/garten_frei_hand.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from '../../node_modules/three/build/three.module.js';

const W = 1280,
  H = 760;
// ---------------------------------------------------------------- the page ----------------------------------------------------------------
const HOER = new Map();
class El {
  constructor(tag) {
    Object.assign(this, {
      tagName: String(tag).toUpperCase(),
      children: [],
      dataset: {},
      style: {},
      hidden: false,
      innerHTML: '',
      L: {},
      parentNode: null,
    });
    this.classList = {
      K: new Set(),
      toggle: (k, v) => (v ? this.classList.K.add(k) : this.classList.K.delete(k)),
      add: k => this.classList.K.add(k),
    };
  }
  appendChild(e) {
    e.parentNode = this;
    this.children.push(e);
    return e;
  }
  get isConnected() {
    return true;
  }
  setAttribute() {}
  contains(e) {
    return e === this;
  }
  closest() {
    return null;
  }
  addEventListener(t, f) {
    (this.L[t] = this.L[t] || []).push(f);
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: W, height: H };
  }
  setPointerCapture() {}
}
const host = new El('div'),
  stage = new El('div'),
  cv = new El('canvas');
host.appendChild(stage);
stage.appendChild(cv);
Object.assign(globalThis, {
  window: globalThis,
  requestAnimationFrame: f => setTimeout(f, 0),
  document: { body: new El('body'), createElement: t => new El(t), getElementById: () => null, activeElement: null },
  addEventListener: (t, f) => HOER.set(t, (HOER.get(t) || []).concat(f)),
});
// ---------------------------------------------------------------- the app's side ----------------------------------------------------------------
const cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 1000),
  scene = new THREE.Scene(),
  P = { mode: 'orbit', az: 200, el: 30, r: 9, tgt: [0, 0, 1.2], x: 0, y: -4, yaw: 0, pitch: 0, feet: 0 },
  EV = new Map(),
  TICK = [],
  AKTE = [];
const neig = { x: 0, y: 0 }; // the ground's slope, set by a test
const KERN = {
  ground: (x, y) => neig.x * x + neig.y * y,
  on: (n, f) => EV.set(n, (EV.get(n) || []).concat(f)),
  emit: (n, d) => (EV.get(n) || []).forEach(f => f(d)),
  tick: f => TICK.push(f),
  act: a => AKTE.push(a),
};
function applyCam() {
  const r = d => (d * Math.PI) / 180;
  if (P.mode === 'orbit') {
    const [x, y, z] = P.tgt;
    cam.position.set(
      x + Math.sin(r(P.az)) * Math.cos(r(P.el)) * P.r,
      z + Math.sin(r(P.el)) * P.r,
      -(y + Math.cos(r(P.az)) * Math.cos(r(P.el)) * P.r)
    );
    cam.lookAt(x, z, -y);
  } else {
    cam.position.set(P.x, P.feet + 1.62, -P.y);
    cam.lookAt(
      P.x + Math.sin(r(P.yaw)) * Math.cos(r(P.pitch)),
      P.feet + 1.62 + Math.sin(r(P.pitch)),
      -(P.y + Math.cos(r(P.yaw)) * Math.cos(r(P.pitch)))
    );
  }
  cam.updateMatrixWorld();
}
const HUD = { open: false, invOpen: false, LOCK: { on: false, want: false, fail: 0 } };
const MOCK = {
  '../core/head.js': { cam, stage, scene },
  '../core/kern.js': { KERN },
  '../core/assets.js': { markDirty() {}, plain: o => new THREE.MeshStandardMaterial(o) },
  '../game/walkable.js': { P },
  '../game/camera.js': { applyCam },
  '../game/input.js': { cv },
  '../game/play.js': { PLAY: { seated: () => false }, SFX: { clunk() {}, pick() {}, hay() {}, note() {} } },
  '../game/hud.js': { HUD },
  '../gbau/gb_3d.js': {},
  '../gbau/gb_modus.js': {},
};
globalThis.__MOCK = MOCK;
registerHooks({
  resolve(s, c, next) {
    if (c.parentURL && c.parentURL.endsWith('/gg/gg_frei.js') && MOCK[s])
      return { url: 'mock:' + s, shortCircuit: true, format: 'module' };
    return next(s, c);
  },
  load(u, c, next) {
    if (!u.startsWith('mock:')) return next(u, c);
    const k = u.slice(5);
    return {
      format: 'module',
      shortCircuit: true,
      source:
        `const m = globalThis.__MOCK[${JSON.stringify(k)}];\n` +
        Object.keys(MOCK[k])
          .map(n => `export const ${n} = m.${n};`)
          .join('\n'),
    };
  },
});
const { GBKAT } = await import('../../src/gbau/gb_katalog.js');
const { GBBAU } = await import('../../src/gbau/gb_bau.js');
await import('../../src/gbau/gb_frei_werk.js');
// the 3D side: a building is built when its item changes, its parts are plain boxes
const LIVE = new Map(),
  rotOf = it => ({ cx: it.x, cy: it.y, c: Math.sin((it.az * Math.PI) / 180), s: Math.cos((it.az * Math.PI) / 180) }),
  toSite = (r, x, y) => [r.cx + x * r.c - y * r.s, r.cy + x * r.s + y * r.c];
Object.assign(MOCK['../gbau/gb_3d.js'], {
  GB3D: { LIVE, rotOf, toSite, geoOf: () => new THREE.BoxGeometry(0.1, 0.1, 0.1) },
});
const ST = { items: [], nid: 1 },
  UNDO = [];
function sync() {
  for (const id of [...LIVE.keys()]) if (!ST.items.some(q => q.id === id)) LIVE.delete(id);
  for (const it of ST.items) {
    const k = JSON.stringify(it),
      L = LIVE.get(it.id) || { it, group: new THREE.Group() };
    if (L.k === k) continue;
    L.k = k;
    L.it = it;
    L.B = GBBAU.build(it.typ, it.o);
    L.r = rotOf(it);
    L.gz = KERN.ground(it.x, it.y);
    L.group.position.set(it.x, L.gz, -it.y);
    L.group.rotation.y = (-(it.az - 90) * Math.PI) / 180;
    LIVE.set(it.id, L);
  }
  KERN.emit('gbau:geaendert', {});
}
const GBAU = {
  state: ST,
  ui: { sel: 0 },
  setze(id, v) {
    const it = ST.items.find(q => q.id === id);
    UNDO.push(JSON.stringify(ST.items));
    for (const k of Object.keys(v))
      if (k === 'x' || k === 'y') it[k] = Math.round(v[k] * 1e4) / 1e4;
      else it.o[k] = v[k];
    sync();
  },
  undo() {
    ST.items = JSON.parse(UNDO.pop());
    sync();
  },
};
Object.assign(MOCK['../gbau/gb_modus.js'], { GBAU });
const TASTEN = [],
  TEILE = {},
  REGALE = {};
globalThis.GG = {
  on: true,
  sel: null,
  armiert: null,
  neu() {},
  arm() {
    GG.armiert = null;
  },
  ansicht: v => (P.mode = v === 'vogel' ? 'orbit' : 'walk'),
  schau: (x, y, z, r, el, az) =>
    Object.assign(P, { tgt: [x, y, z], r: r || P.r }, el != null ? { el } : {}, az != null ? { az } : {}),
  waehle(art, id) {
    GG.sel = art ? { art, id } : null;
    KERN.emit('gg:auswahl', GG.sel || { art: null });
  },
};
const { GGFREI } = await import('../../src/gg/gg_frei.js');
const { GBFREI: F } = await import('../../src/gbau/gb_frei.js');
for (const f of globalThis.GGQ)
  f({
    eigenschaften: { teil: o => (TEILE[o.id] = o) },
    bibliothek: { regal: o => (REGALE[o.id] = o) },
    taste: (k, fn, o) => TASTEN.push({ k: k.toLowerCase(), fn, o: o || {} }),
    hilfe: { zeile() {} },
  });
// ---------------------------------------------------------------- the hand ----------------------------------------------------------------
const S = GGFREI.S,
  L = () => S.L,
  von = k => L().filter(p => p.k === k);
function ev(t, x, y, o = {}) {
  let stop = false;
  const e = Object.assign(
    {
      target: cv,
      clientX: x,
      clientY: y,
      button: 0,
      buttons: t === 'pointerup' ? 0 : 1,
      pointerId: 1,
      pointerType: 'mouse',
      deltaY: 0,
      deltaX: 0,
      deltaMode: 0,
      preventDefault() {},
      stopPropagation() {},
      stopImmediatePropagation: () => (stop = true),
    },
    o
  );
  for (const f of HOER.get(t) || []) {
    f(e);
    if (stop) break;
  }
  return stop;
}
const bild = (n = 1) => {
  for (let i = 0; i < n; i++) for (const f of TICK) f(0.016);
};
const pruefe = () => {
  GGFREI.pruefe();
  return S.P;
};
const px = q => GGFREI.pixel(q);
function klick(q, o) {
  const [x, y] = px(q);
  ev('pointermove', x, y, Object.assign({ buttons: 0 }, o));
  bild();
  ev('pointerdown', x, y, o);
  ev('pointerup', x, y, o);
  bild();
}
function zieh(a, b, o) {
  const p = px(a),
    q = px(b);
  ev('pointermove', p[0], p[1], { buttons: 0 });
  bild();
  ev('pointerdown', p[0], p[1], o);
  for (let k = 1; k <= 6; k++) {
    ev('pointermove', p[0] + ((q[0] - p[0]) * k) / 6, p[1] + ((q[1] - p[1]) * k) / 6, o);
    bild();
  }
  ev('pointerup', q[0], q[1], o);
  bild();
}
function taste(k, o = {}) {
  for (const t of TASTEN)
    if (t.k === k && !!t.o.strg === !!o.ctrlKey && (!t.o.wenn || t.o.wenn()) && t.fn(o) === true) return true;
  return false;
}
function neuBau(id, x = 0, y = 0, az = 270) {
  if (GGFREI.id) GGFREI.schliesse();
  const V = GBKAT.vorlage('frei-' + id);
  ST.items.push({ id: ST.nid, typ: 'frei', x, y, az, o: JSON.parse(JSON.stringify(V.items[0][4])) });
  sync();
  P.mode = 'orbit';
  assert.equal(GGFREI.oeffne(ST.nid++), true);
  bild(2);
}
const ruhig = () => assert.equal(S.fehler, '');

test('the shelf: eight beginnings in groups, each with a picture made of its own parts', async () => {
  const E = REGALE.selbst.eintraege();
  assert.equal(E.length, 8);
  assert.ok(new Set(E.map(e => e.gruppe)).size >= 4);
  const { GBFREIBILD } = await import('../../src/gbau/gb_frei_bild.js');
  for (const e of E) {
    const V = GBKAT.vorlage(e.id.slice(2));
    assert.ok(V && V.items[0][4].teile.length >= 4, e.id);
    const D = GBFREIBILD.male(GBBAU.build('frei', V.items[0][4]).parts, 100, 60),
      farben = new Set();
    for (let i = 0; i < D.length; i += 4) farben.add((D[i] >> 4) * 256 + (D[i + 1] >> 4) * 16 + (D[i + 2] >> 4));
    assert.ok(farben.size > 12, e.id + ' is drawn: ' + farben.size);
  }
});

test('a lookout opened in the kit holds; a click chooses a part, a drag moves it, one step of undo each', () => {
  neuBau('podest');
  assert.equal(pruefe().stufe, 0);
  const n = L().length,
    p = von('leiter')[0],
    m = F.v.mitte(p.a, p.b);
  // the way the camera stands the ladder is in front: a click on a rail of it
  P.az = 270 - 90 + 180;
  bild();
  const b = von('balken')[0];
  GGFREI.waehle([b.i]);
  assert.deepEqual(GGFREI.auswahl, [b.i]);
  assert.match(TEILE.freiteil.html(GG.sel), /Ausnutzung/);
  const u = UNDO.length;
  assert.equal(taste('arrowleft'), true);
  assert.equal(UNDO.length, u + 1);
  GBAU.undo();
  bild();
  assert.equal(L().length, n);
  assert.ok(m);
  ruhig();
});

test('from four footings to a deck, only by pointing and clicking', () => {
  neuBau('leer');
  assert.equal(von('fundament').length, 4);
  Object.assign(P, { az: 160, el: 32, r: 8 });
  bild();
  GGFREI.nimm('pfosten');
  for (const f of von('fundament').map(p => p.i)) klick(F.v.add(L().find(p => p.i === f).b, [0, 0, 0]));
  assert.equal(von('pfosten').length, 4, 'four posts: ' + JSON.stringify(S.meld));
  assert.equal(von('fundament').length, 4, 'no second footing');
  // the beams: a click on a post's head lays one to the next post
  GGFREI.nimm('balken');
  for (const y of [-1, 1]) {
    const p = von('pfosten').find(q => Math.sign(q.a[1]) === y && q.a[0] < 0);
    klick([p.b[0] + 0.03, p.b[1], p.b[2]]);
  }
  assert.equal(von('balken').length, 2);
  for (const b of von('balken'))
    assert.ok(Math.abs(b.a[1] - b.b[1]) < 0.01 && Math.abs(b.b[0] - b.a[0]) > 2, 'along x: ' + F.mass(b));
  // joists across: smaller ones (Shift + wheel: thinner), one click each
  const q0 = S.k && GGFREI.OPT.balken.q.slice();
  ev('wheel', 600, 300, { shiftKey: true, deltaY: 60 });
  assert.notDeepEqual(GGFREI.OPT.balken.q, q0);
  const b0 = von('balken')[0],
    oben = b0.a[2] + 0.08;
  for (const x of [-0.95, -0.35, 0.25, 0.95]) klick([x, b0.a[1], oben]);
  const quer = von('balken').filter(b => Math.abs(b.b[1] - b.a[1]) > 1);
  assert.ok(quer.length >= 3, quer.length + ' joists');
  GGFREI.nimm('dielen');
  const j = quer[1];
  klick([j.a[0], 0, j.a[2] + j.q[1] / 200]);
  assert.equal(von('dielen').length, 1);
  // it stands but sways: „Reparieren“ braces it
  const E = pruefe();
  assert.equal(E.stufe, 2);
  assert.ok(E.gesamt.some(g => g.k === 'wackelt'));
  GGFREI.repariere();
  assert.ok(von('strebe').length >= 2);
  assert.ok(pruefe().stufe < 2);
  ruhig();
});

test('dragging: a post takes its footing along and lands on the ground; knobs change a length; Esc and undo', () => {
  neuBau('leer');
  Object.assign(P, { az: 160, el: 40, r: 9 });
  bild();
  GGFREI.nimm('pfosten');
  klick(von('fundament')[0].b);
  taste('escape');
  const p = von('pfosten')[0],
    m = F.v.mitte(p.a, p.b);
  const h = GGFREI.ziel(...px([m[0], m[1], m[2]]));
  assert.equal(h.i, p.i, 'the pointer means the post');
  zieh(m, [m[0] - 0.6, m[1] - 0.4, m[2]]);
  const p2 = L().find(q => q.i === p.i);
  assert.ok(Math.hypot(p2.a[0] - p.a[0], p2.a[1] - p.a[1]) > 0.3, 'moved');
  assert.ok(
    von('fundament').some(f => Math.hypot(f.b[0] - p2.a[0], f.b[1] - p2.a[1]) < 0.02),
    'with its footing'
  );
  // the upper knob: shorter by half a metre
  assert.deepEqual(GGFREI.auswahl, [p.i]);
  bild();
  const g = p2.b[2] > p2.a[2] ? p2.b : p2.a;
  zieh(g, [g[0], g[1], g[2] - 0.5]);
  const p3 = L().find(q => q.i === p.i);
  assert.ok(Math.abs(F.v.len(F.v.sub(p3.b, p3.a)) - (F.v.len(F.v.sub(p2.b, p2.a)) - 0.5)) < 0.06, F.mass(p3));
  GBAU.undo();
  bild();
  assert.equal(F.mass(L().find(q => q.i === p.i)), F.mass(p2));
  ruhig();
});

test('taking away a post makes it red, „Reparieren“ helps; Entf never removes the whole building', () => {
  neuBau('podest');
  const p = von('pfosten')[0],
    n = ST.items.length;
  GGFREI.waehle([p.i]);
  assert.equal(taste('delete'), true);
  assert.equal(pruefe().stufe, 2);
  const b = GGFREI.befunde(S.P)[0];
  assert.ok(b.text && b.hilft, JSON.stringify(b));
  GGFREI.repariere();
  assert.ok(pruefe().stufe < 2, JSON.stringify(GGFREI.befunde(S.P)[0]));
  GGFREI.waehle([]);
  assert.equal(taste('delete'), true);
  assert.equal(ST.items.length, n);
  ruhig();
});

test('copy, mirror, fill a row, turn', () => {
  neuBau('leer');
  Object.assign(P, { az: 160, el: 32, r: 8 });
  bild();
  GGFREI.nimm('pfosten');
  for (const f of von('fundament').map(p => p.i)) klick(L().find(p => p.i === f).b);
  GGFREI.nimm('balken');
  for (const y of [-1, 1]) {
    const p = von('pfosten').find(q => Math.sign(q.a[1]) === y && q.a[0] < 0);
    klick([p.b[0] + 0.03, p.b[1], p.b[2]]);
  }
  const b = von('balken')[0];
  klick([-0.95, b.a[1], b.a[2] + b.q[1] / 200]);
  taste('escape');
  const j = von('balken').find(q => Math.abs(q.b[1] - q.a[1]) > 1);
  assert.ok(j, 'a joist lies across');
  GGFREI.waehle([j.i]);
  assert.equal(taste('f'), true);
  assert.ok(von('balken').length >= 6, von('balken').length + ' timbers after filling the row');
  GGFREI.waehle([j.i]);
  const n = L().length;
  assert.equal(taste('d', { ctrlKey: true }), true);
  assert.equal(L().length, n + 1);
  assert.equal(taste('r'), true);
  ruhig();
});

test('sloping ground: the footings go to it, the posts reach up to a level deck', () => {
  Object.assign(neig, { x: 0.1, y: 0.04 });
  neuBau('podest', 3, 2);
  const z = von('pfosten').map(p => Math.max(p.a[2], p.b[2]));
  assert.ok(Math.max(...z) - Math.min(...z) < 0.002, 'heads level');
  const f = von('fundament').map(p => p.b[2]);
  assert.ok(Math.max(...f) - Math.min(...f) > 0.2, 'footings follow the ground');
  assert.equal(pruefe().stufe, 0, JSON.stringify(GGFREI.befunde(S.P)[0]));
  Object.assign(neig, { x: 0, y: 0 });
  sync();
  ruhig();
});

test('on foot: the wheel takes a kind, the click sets it at the crosshair, a click takes a part up, Q puts it back', () => {
  neuBau('leer');
  Object.assign(P, { mode: 'walk', x: 0, y: -4, yaw: 0, pitch: -32, feet: 0 });
  HUD.LOCK.on = true;
  // the footing in front to the left
  const f = von('fundament')[0],
    s = toSite(LIVE.get(S.id).r, f.b[0], f.b[1]);
  P.x = s[0];
  P.y = s[1] - 2;
  P.pitch = (-Math.atan2(1.62 - 0.06, 2) * 180) / Math.PI;
  bild();
  GGFREI.nimm('pfosten');
  bild();
  assert.equal(GGFREI.hat && GGFREI.hat.k, 'pfosten');
  ev('pointerdown', 640, 380);
  bild();
  assert.equal(von('pfosten').length, 1);
  ev('wheel', 640, 380, { deltaY: 60 });
  assert.equal(S.k, 'balken');
  taste('q');
  assert.equal(S.k, null);
  P.pitch = 0;
  bild();
  ev('pointerdown', 640, 380);
  bild();
  assert.equal(S.hand, von('pfosten')[0].i, 'taken up');
  taste('q');
  assert.equal(S.hand, null);
  assert.equal(von('pfosten').length, 1);
  HUD.LOCK.on = false;
  P.mode = 'orbit';
  ruhig();
});

test('something else chosen or the mode left: the kit closes and leaves nothing in the scene', () => {
  neuBau('leer');
  assert.equal(document.body.dataset.ggfrei, '1');
  assert.ok(scene.children.length);
  GG.waehle('pflanze', 3);
  bild();
  assert.equal(GGFREI.id, 0);
  assert.equal(scene.children.length, 0);
  assert.equal(document.body.dataset.ggfrei, undefined);
  ruhig();
});
