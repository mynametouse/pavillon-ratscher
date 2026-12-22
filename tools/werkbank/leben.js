// The workbench page of „spiel“: the stage of „schau“ plays the winter garden, sound and life listen (gg/gg_schau_ton.js, gg_schau_leben.js) –
// bubbles over the figures, the topping-out, the games of skill, the card at the end. window.LEBEN holds the calls for bild.py:
//   LEBEN.film(step, seconds)   LEBEN.sagt(who, text)   LEBEN.richtfest(seconds)   LEBEN.probe('haemmern', seconds)   LEBEN.karte('selbst')
import { WB } from './buehne.js';
import * as THREE from 'three';
import { geoOf as geo0, mat } from './bau.js';
import { KERN } from '../../viz3/src/core/kern.js';
import { GGHAND } from '../../viz3/src/gg/gg_hand.js';
import { GGSCHKERN } from '../../viz3/src/gg/gg_schau_kern.js';
import { GGSCHUI } from '../../viz3/src/gg/gg_schau_ui.js';
import { GGTON } from '../../viz3/src/gg/gg_schau_ton.js';
import { GGLEBEN } from '../../viz3/src/gg/gg_schau_leben.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
// a slanting bar from … to (gbau/gb_3d.js 'stab')
function geoOf(p) {
  if (p.t !== 'stab') return geo0(p);
  const a = WB.V(...p.von),
    b = WB.V(...p.bis),
    d = b.clone().sub(a),
    g = new THREE.BoxGeometry(p.q[0], p.q[1], d.length()).toNonIndexed();
  return g.applyMatrix4(new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)).setPosition(a.add(b).multiplyScalar(0.5)));
}
const RAD = Math.PI / 180,
  // a gable like the bungalow's (viz3/test/unit/garten_wg.test.mjs)
  WIRT = {
    art: 'giebel',
    vor: 0.5,
    uk: [
      [-2.95, 3 - 0.42 * 2.95],
      [0, 3],
      [2.95, 3 - 0.42 * 2.95],
    ],
    first: { x: 0, z: 3, tan: 0.42 },
    wandOk: 2.15,
    oeff: [{ a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true }],
  },
  ORT = { x: 0, y: 0, az: 150, z: 0 },
  KAM = { tgt: [0, 0, 1], r: 9, az: 30, el: 22 };
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, cam: null, schatten: true });
// (pictures show the end of every movement of the page)
document.head.appendChild(document.createElement('style')).textContent = '#ggleben *{animation:none!important;transition:none!important}';
document.body.style.cssText += ';position:relative;height:100vh';
for (const f of ['css/layout.css', 'css/gestalten.css', 'css/gg_schau.css', 'css/gg_leben.css']) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = f;
  document.head.appendChild(l);
}
const Bau = GBBAU.build('anbau-wintergarten', { an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1 }),
  W = Bau.werk(),
  EREIGNIS = [];
const welt = (x, y, z) => {
  // as gb_3d.js: az is the way the front's x axis points
  const c = Math.sin(ORT.az * RAD),
    s = Math.cos(ORT.az * RAD);
  return [ORT.x + x * c - y * s, ORT.y + x * s + y * c, ORT.z + z];
};
const first = P => {
  let b = null;
  for (const p of P) if (p.t === 'box' && /holz/.test(p.m) && (!b || p.a[5] > b[5]) && p.a[3] - p.a[2] > 1.2) b = p.a;
  return b ? welt((b[0] + b[1]) / 2, b[3] - 0.12, b[5]) : null;
};
const m2 = new Map();
GGLEBEN.umgebung({
  stage: document.body,
  cam: WB.cam,
  scene: WB.scene,
  mat: o => m2.get(JSON.stringify(o)) || (m2.set(JSON.stringify(o), WB.mat(o)), WB.mat(o)),
  kopf: w => (GGHAND.figur(w).g.visible ? B.kopf(w, [0, 0, 0]) : null),
  bau: () => ({ plan: W, typ: W.typ, name: W.name, first: first(Bau.parts), mitte: welt(0, 0, 0) }),
  wetter: () => ({ regen: 0, schnee: 0, temp: 15, wind: 3, wolken: 0.2, sicht: 30000 }),
  stunde: () => 15,
  hell: () => true,
  heute: () => '22. Dezember 2026',
});
GGTON.verbinde(KERN);
GGLEBEN.verbinde(KERN);
KERN.on('*', (d, n) => EREIGNIS.push(n));
const B = GGSCHKERN.buehne(
  {
    scene: WB.scene,
    geoOf,
    mat,
    figur: w => GGHAND.figur(w),
    schlaege: a => GGHAND.schlaege(a),
    boden: () => 0,
    dirty: () => {},
    blick: () => GGLEBEN.blick(),
    melde: (n, d) => KERN.emit(n, d),
    kamera: { fov: 40, lies: () => KAM, setze: k => Object.assign(KAM, k), rand: () => ({ l: 0, r: 0, t: 60, b: 90, W: innerWidth, H: innerHeight }) },
  },
  W,
  ORT
);
WB.sonne(0, 0, 9);
// the stage's own panels, as in the app: the card of the step, the bar, names over the heads
const _v = new THREE.Vector3();
let UI = null;
function tafel() {
  UI =
    UI ||
    GGSCHUI.baue(document.body, B, {
      name: W.name,
      ende() {},
      selbst() {},
      punkt(p, o) {
        _v.set(p[0], p[2], -p[1]).project(WB.cam);
        o[0] = ((_v.x + 1) / 2) * innerWidth;
        o[1] = ((1 - _v.y) / 2) * innerHeight;
        o[2] = Math.hypot(WB.cam.position.x - p[0], WB.cam.position.y - p[2], WB.cam.position.z + p[1]);
        return o;
      },
    });
  document.body.dataset.ggschau = 'zu';
  start(); // (the switches come into the bar with the start)
}
function bild() {
  const a = KAM.az * RAD,
    e = KAM.el * RAD,
    t = KAM.tgt;
  WB.blick([t[0] + Math.sin(a) * Math.cos(e) * KAM.r, t[1] + Math.cos(a) * Math.cos(e) * KAM.r, t[2] + Math.sin(e) * KAM.r], t, 40);
  KERN.update(0.001);
  if (UI) UI.takt(1);
  WB.bild();
}
// the film and the life go on together for s seconds
function lauf(s, film = true, d = 0.05) {
  for (let t = 0; t < s; t += d) {
    if (film) B.takt(d);
    KERN.update(d);
  }
}
let an = false;
function start(art = 'zuschauen') {
  KERN.emit('schau:start', { id: 1, name: W.name, art, plan: W });
  an = true;
}
// what slides or fades in has arrived in the picture
const ruht = async v => {
  await new Promise(r => setTimeout(r, 650));
  return v;
};
window.LEBEN = {
  ruht,
  B,
  W,
  KAM,
  GGLEBEN,
  GGTON,
  EREIGNIS,
  tafel,
  // the end of the film: the last step, then what comes after it (s seconds)
  ende(s, art) {
    start(art);
    B.zu(B.N - 1);
    B.spiel(true);
    for (let i = 0; i < 100 && !B.fertig; i++) lauf(0.5);
    B.springe();
    lauf(s);
    bild();
    return ruht(GGLEBEN.stand());
  },
  film(i, s, art) {
    start(art);
    B.zu(i);
    B.springe();
    B.spiel(true);
    lauf(s);
    bild();
    return GGLEBEN.stand();
  },
  weiter(s) {
    lauf(s);
    bild();
    return GGLEBEN.stand();
  },
  sagt(w, t, o) {
    if (!an) start();
    lauf(0.4, false);
    GGLEBEN.sage(w, t, o);
    bild();
    lauf(0.5, false);
    bild();
    return ruht(GGLEBEN.stand().sagt);
  },
  richtfest(s) {
    GGLEBEN.richtfest();
    lauf(s, false);
    bild();
    return ruht(GGLEBEN.stand());
  },
  blick(o) {
    Object.assign(KAM, o);
    bild();
  },
  probe(art, s, tasten = [], o = {}) {
    const p = GGLEBEN.probe(art, Object.assign({ an: [0, 0, 1], mass: 312.4 }, o));
    if (!p) return null;
    let e = null;
    p.fertig(x => (e = x)).start();
    let k = 0;
    for (let t = 0; t < s && !e; t += 1 / 60) {
      while (k < tasten.length && tasten[k][0] <= t) p.taste(tasten[k++][1]);
      KERN.update(1 / 60);
    }
    bild();
    return ruht({ stand: p.stand(), e });
  },
  karte(art = 'selbst') {
    KERN.emit('schau:phase', { von: W.schritte[W.schritte.length - 1].phase, zu: '' });
    lauf(3.4, false);
    bild();
    return ruht(GGLEBEN.stand());
  },
  bild,
  // the sounds through a real audio graph: rendered offline, measured (peak, effective value per half second)
  async ton() {
    const sr = 32000,
      c = new OfflineAudioContext(2, sr * 8, sr);
    GGTON.umgebung({ raw: () => ({ ctx: c, sfx: c.destination }), ohr: () => ({ p: [0, -8, 2], r: [1, 0] }) });
    const L = ['nagel', 'saege', 'schrauber', 'stampfer', 'kies', 'stein', 'holz', 'stab'],
      da = L.map((a, i) => !!GGTON.spiele(a, [i - 4, 0, 1], { nach: i * 0.9, kg: 20, p: 0.5 }));
    const lied = !!GGTON.spiele('ukulele', null, { lied: 'feierabend', nach: 7.2, laut: 0.4 }),
      b = await c.startRendering(),
      x = b.getChannelData(0),
      y = b.getChannelData(1),
      E = [];
    let pk = 0;
    for (let k = 0; k < L.length; k++) {
      let s = 0,
        r = 0;
      for (let i = Math.round(k * 0.9 * sr); i < (k + 1) * 0.9 * sr; i++) {
        pk = Math.max(pk, Math.abs(x[i]), Math.abs(y[i]));
        s += x[i] * x[i];
        r += y[i] * y[i];
      }
      E.push([L[k], +(10 * Math.log10((s + r) / (1.8 * sr))).toFixed(1), +(10 * Math.log10(r / s)).toFixed(1)]);
    }
    return { gespielt: da.every(Boolean) && lied, spitze: +pk.toFixed(2), 'dB, rechts minus links': E, ms: GGTON.S.ms };
  },
};
(async () => {
  for (let i = 0; i < 400; i++) {
    if ([0, 1, 2, 3].map(w => GGHAND.figur(w)).every(f => f.da() || f.fehler)) break;
    await new Promise(r => setTimeout(r, 50));
  }
  bild();
  window.FERTIG = true;
})();
