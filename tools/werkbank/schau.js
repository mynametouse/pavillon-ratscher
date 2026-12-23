// The workbench page of the stage: a building plan played with people, without the app. window.SCHAU holds the calls for bild.py:
//   SCHAU.lade('schuppen', {})   SCHAU.bei(step, film seconds)   SCHAU.reihe(step, n)   SCHAU.film(from, to, per second)
import { WB } from './buehne.js';
import { geoOf, mat } from './bau.js';
import { GGHAND } from '../../viz3/src/gg/gg_hand.js';
import { GGSCHBUCH } from '../../viz3/src/gg/gg_schau_buch.js';
import { GGSCHREIN } from '../../viz3/src/gg/gg_schau_rein.js';
import { GGSCHKERN } from '../../viz3/src/gg/gg_schau_kern.js';
import { GGSCHUI } from '../../viz3/src/gg/gg_schau_ui.js';
import { GGLOCH } from '../../viz3/src/gg/gg_loch.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
import '../../viz3/src/gbau/gb_werk.js'; // window.GBWERK
import '../../viz3/src/gg/gg_selbst_griffe.js'; // (adds a pose of the hand, before the figures load)
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, cam: null, schatten: true });
// a plain house with its gable at the back of the winter garden (as in the unit test of gbau/gb_wg.js)
const WIRT = { art: 'giebel', vor: 0.5, uk: [[-2.95, 3 - 0.42 * 2.95], [0, 3], [2.95, 3 - 0.42 * 2.95]], first: { x: 0, z: 3, tan: 0.42 }, wandOk: 2.15, oeff: [{ a: -0.4, b: 0.4, s: 0.12, h: 2.02, tuer: true }, { a: -1.32, b: -0.62, s: 1, h: 1.8, tuer: false }] };
const HAUS = new WB.THREE.Group();
WB.scene.add(HAUS);
function haus(an) {
  for (const e of [...HAUS.children]) HAUS.remove(e);
  if (!an) return;
  for (const p of [
    { t: 'prism', m: 'hauswand', ax: 'y', a0: -6.5, a1: -1.55, poly: [[-2.6, 0], [2.6, 0], [2.6, 1.9], [0, 2.99], [-2.6, 1.9]] },
    { t: 'prism', m: 'dach_pappe', ax: 'y', a0: -7, a1: -1.05, poly: [[-2.95, 1.76], [0, 3], [0, 3.1], [-2.95, 1.86]] },
    { t: 'prism', m: 'dach_pappe', ax: 'y', a0: -7, a1: -1.05, poly: [[0, 3], [2.95, 1.76], [2.95, 1.86], [0, 3.1]] },
    { t: 'box', m: 'trimw', a: [-0.45, 0.45, -1.56, -1.53, 0.1, 2.05] },
    { t: 'box', m: 'glas', a: [-1.3, -0.64, -1.56, -1.53, 1.02, 1.78] },
  ]) {
    const m = new WB.THREE.Mesh(geoOf(p), mat(p.m));
    m.castShadow = m.receiveShadow = true;
    HAUS.add(m);
  }
}
const KAM = { tgt: [0, 0, 1], r: 9, az: 30, el: 22 },
  RAD = Math.PI / 180,
  EREIGNIS = [];
let B = null,
  UI = null,
  rand = { l: 0, r: 0, t: 0, b: 0 };
const U = {
  scene: WB.scene,
  geoOf,
  mat,
  leute: [0, 1, 2, 3], // natur-trupp: who is there – SCHAU.leute(n) before SCHAU.lade
  figur: w => (SCHAU.puppen ? null : GGHAND.figur(w)),
  schlaege: (a, d) => (GGHAND.schlaege ? GGHAND.schlaege(a, d) : null),
  loch: () => GGLOCH.feld(new WB.THREE.MeshStandardMaterial(GGLOCH.MAT)),
  auge: () => [WB.cam.position.x, -WB.cam.position.z, WB.cam.position.y],
  boden: () => 0,
  frei: null,
  hindernis: () => (HAUS.children.length ? [[-3.2, 3.2, -7, -1.5, 0, 2.9]] : []),
  dirty: () => {},
  melde: (n, d) => EREIGNIS.push([n, d]),
  kamera: { fov: 40, lies: () => KAM, setze: k => Object.assign(KAM, k), rand: () => ({ ...rand, W: WB.W, H: WB.H }) },
};
function kamera() {
  const a = KAM.az * RAD,
    e = KAM.el * RAD,
    t = KAM.tgt;
  WB.blick([t[0] + Math.sin(a) * Math.cos(e) * KAM.r, t[1] + Math.cos(a) * Math.cos(e) * KAM.r, t[2] + Math.sin(e) * KAM.r], t, 40);
}
const warte = async () => {
  for (let i = 0; i < 400; i++) {
    const L = [0, 1, 2, 3, 4, 5].map(w => GGHAND.figur(w));
    if (L.every(f => f.da() || f.fehler)) return true;
    await new Promise(r => setTimeout(r, 50));
  }
  return false;
};
function plan(typ, o) {
  const Q = GBBAU.build(typ, o || {});
  if (typeof Q.werk === 'function') return Q.werk();
  if (window.GBWERK) {
    const W = window.GBWERK.planVon(Q);
    if (W) return W;
  }
  return GGSCHBUCH.notplan(Q);
}
const SCHAU = {
  puppen: false,
  // natur-trupp: as many people from now on; a building that is shown gets them at once
  leute(n) {
    U.leute = GGSCHREIN.trupp(n);
    if (B) B.besetze(U.leute);
    return U.leute;
  },
  U,
  KAM,
  EREIGNIS,
  get B() {
    return B;
  },
  lade(typ, o, az = 60) {
    if (B) B.ende();
    const wg = typ === 'wg';
    haus(wg);
    if (wg) az = 90; // the building's own directions are the page's
    U.frei = wg ? (x, y) => !(y < -1.6 && Math.abs(x) < 3.3) : null;
    const W = typeof typ === 'string' ? (wg ? plan('anbau-wintergarten', { an: 'bungalow', traufe: 1.96, form: 'giebel', wirt: WIRT, w: 3.6, d: 3.1, ...o }) : plan(typ, o)) : typ;
    B = GGSCHKERN.buehne(U, W, { x: 0, y: 0, az, z: 0 });
    WB.sonne(0, 0, 9);
    B.zu(0);
    return { teile: W.teile.length, schritte: W.schritte.length, netze: B.Z.netze.length };
  },
  // the state at film second t of step i, from the step's beginning on in small steps (figures walk into it)
  bei(i, t, spring = true) {
    B.zu(i);
    B.spiel(true);
    if (spring) B.springe();
    const n = Math.max(1, Math.round(t / 0.05));
    for (let k = 0; k < n && B.i === i; k++) B.takt(0.05);
    if (spring) B.springe();
    kamera();
    B.takt(0);
    WB.bild();
    if (UI) UI.takt(1);
    return { i: B.i, tf: +B.tf.toFixed(2), tn: +B.tn.toFixed(2), dauer: +B.D.dauer.toFixed(1), text: B.S.text && B.S.text.t + ' | ' + B.S.text.sub, kam: [KAM.r, KAM.az, KAM.el].map(v => +v.toFixed(1)), leute: B.S.leute.map(q => q.tut + (q.g ? ':' + q.g.art : '')) };
  },
  // n moments of a step as one sheet (o.von, o.bis: only these film seconds, o.wer: close to this person – natur-trupp)
  async reihe(i, n = 12, spalten = 4, o = {}) {
    B.zu(i);
    B.spiel(true);
    B.springe();
    const zellen = [],
      d = B.D.dauer,
      bilder = [];
    // each cell plays on from the one before
    for (let k = 0; k < n; k++) {
      const bis = (o.von || 0) + (((o.bis || d) - (o.von || 0)) * (k + 0.5)) / n;
      zellen.push({
        vor: () => {
          while (B.i === i && B.tf < bis - 1e-3) B.takt(Math.min(0.05, bis - B.tf));
          const a = KAM.az * RAD,
            e = KAM.el * RAD,
            m = o.wer != null ? B.S.leute[o.wer] : null,
            t = m ? [...B.zuOrt(m.x, m.y), m.z + 0.9] : KAM.tgt,
            r = o.r || (m ? 3.4 : KAM.r);
          zellen[k].von = [t[0] + Math.sin(a) * Math.cos(e) * r, t[1] + Math.cos(a) * Math.cos(e) * r, t[2] + Math.sin(e) * r];
          zellen[k].nach = t.slice();
          zellen[k].text = `${i + 1}  ${B.tf.toFixed(1)} s  ${B.S.text ? B.S.text.t : ''}`;
          bilder.push(zellen[k].text);
        },
        von: [0, 0, 5],
        nach: [0, 0, 0],
        fov: 40,
      });
    }
    WB.tafel(zellen, spalten);
    return { titel: B.W.schritte[i].titel, dauer: +d.toFixed(1), bilder: bilder.length };
  },
  // natur-trupp: played without pictures from step i0 to i1 – what is wrong in how many of them: the hand away from the handle of its tool (as one
  // sees it, the way there included), the tool away from its place, a standing foot off the ground; the worst of each with step and second
  mess(i0, i1 = i0, dt = 1 / 25) {
    const O = {};
    const zu = (k, w, grenze, wo) => {
      const e = (O[k] ||= { bilder: 0, schlecht: 0, max: 0, wo: '' });
      e.bilder++;
      if (w > grenze) e.schlecht++;
      if (w > e.max) {
        e.max = +w.toFixed(3);
        e.wo = wo;
      }
    };
    for (let i = i0; i <= i1 && i < B.W.schritte.length; i++) {
      B.zu(i);
      B.spiel(true);
      B.springe();
      for (let n = 0; n < 3000 && B.i === i && B.tf < B.D.dauer - 0.02; n++) {
        B.takt(dt);
        for (const w of B.P.da) {
          const f = GGHAND.figur(w),
            o = B.S.leute[w];
          if (!f.da() || !f.rig) continue;
          const wo = `${i + 1} ${B.tf.toFixed(2)} s ${f.name}`,
            K = f._.K,
            art = o.g ? o.g.art : o.tut;
          if (K && K.W) {
            const d = f._.DB.abstand();
            for (const sd of ['R', 'L']) if (d[sd] >= 0) zu(art + ' Hand ' + sd, d[sd], 0.05, wo);
          }
          if (o.g) zu(art + ' Spitze', f.mess.spitze, 0.03, wo);
          zu('Fuß ' + art, f.mess.fuss, 0.03, wo);
        }
      }
    }
    return O;
  },
  // from any place: von and nach in site metres
  frei(von, nach, fov = 40) {
    WB.blick(von, nach, fov);
    WB.bild();
  },
  bild() {
    kamera();
    WB.bild();
  },
  // the panels over the picture, with the page's own style sheets (only in a browser)
  async ui() {
    document.body.style.cssText += ';position:relative;height:100vh';
    document.body.dataset.ggschau = 'zu';
    await Promise.all(
      ['layout', 'gestalten', 'gg_schau'].map(
        n =>
          new Promise(ok => {
            const l = document.createElement('link');
            l.rel = 'stylesheet';
            l.href = 'css/' + n + '.css';
            l.onload = l.onerror = ok;
            document.head.appendChild(l);
          })
      )
    );
    if (UI) UI.weg();
    const v = new WB.THREE.Vector3();
    UI = GGSCHUI.baue(document.body, B, {
      name: B.W.name,
      ende: () => {},
      selbst: () => {},
      punkt(p, o) {
        v.set(p[0], p[2], -p[1]).project(WB.cam);
        o[0] = ((v.x + 1) / 2) * innerWidth;
        o[1] = ((1 - v.y) / 2) * innerHeight;
        o[2] = Math.hypot(WB.cam.position.x - p[0], WB.cam.position.y - p[2], WB.cam.position.z + p[1]);
        return o;
      },
    });
    rand = UI.rand();
  },
  uiTakt() {
    if (UI) UI.takt(1);
  },
  setzeRand(q) {
    rand = q;
  },
};
window.SCHAU = SCHAU;
warte().then(ok => {
  for (const w of [4, 5]) GGHAND.figur(w).g.visible = false; // (in the app they load when they are asked for)
  SCHAU.lade('wg', {});
  SCHAU.bei(0, 1);
  window.FERTIG = true;
  if (!ok) console.log('Figuren fehlen');
});
