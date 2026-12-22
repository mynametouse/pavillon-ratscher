// The workbench page of the stage: a building plan played with people, without the app. window.SCHAU holds the calls for bild.py:
//   SCHAU.lade('schuppen', {})   SCHAU.bei(step, film seconds)   SCHAU.reihe(step, n)   SCHAU.film(from, to, per second)
import { WB } from './buehne.js';
import { geoOf, mat } from './bau.js';
import { GGHAND } from '../../viz3/src/gg/gg_hand.js';
import { GGSCHREIN } from '../../viz3/src/gg/gg_schau_rein.js';
import { GGSCHKERN } from '../../viz3/src/gg/gg_schau_kern.js';
import { GBBAU } from '../../viz3/src/gbau/gb_bau.js';
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, cam: null, schatten: true });
const KAM = { tgt: [0, 0, 1], r: 9, az: 30, el: 22 },
  RAD = Math.PI / 180,
  EREIGNIS = [];
let B = null,
  rand = { l: 0, r: 0, t: 0, b: 0 };
const U = {
  scene: WB.scene,
  geoOf,
  mat,
  figur: w => (SCHAU.puppen ? null : GGHAND.figur(w)),
  schlaege: a => (GGHAND.schlaege ? GGHAND.schlaege(a) : null),
  boden: () => 0,
  dirty: () => {},
  melde: (n, d) => EREIGNIS.push([n, d]),
  kamera: { fov: 40, lies: () => KAM, setze: k => Object.assign(KAM, k), rand: () => ({ ...rand, W: innerWidth, H: innerHeight }) },
};
function kamera() {
  const a = KAM.az * RAD,
    e = KAM.el * RAD,
    t = KAM.tgt;
  WB.blick([t[0] + Math.sin(a) * Math.cos(e) * KAM.r, t[1] + Math.cos(a) * Math.cos(e) * KAM.r, t[2] + Math.sin(e) * KAM.r], t, 40);
}
const warte = async () => {
  for (let i = 0; i < 400; i++) {
    const L = [0, 1, 2, 3].map(w => GGHAND.figur(w));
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
  return GGSCHREIN.notplan(Q);
}
const SCHAU = {
  puppen: false,
  U,
  KAM,
  EREIGNIS,
  get B() {
    return B;
  },
  lade(typ, o, az = 60) {
    if (B) B.ende();
    const W = typeof typ === 'string' ? plan(typ, o) : typ;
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
    WB.bild();
    return { i: B.i, tf: +B.tf.toFixed(2), tn: +B.tn.toFixed(2), dauer: +B.D.dauer.toFixed(1), text: B.S.text && B.S.text.t + ' | ' + B.S.text.sub, kam: [KAM.r, KAM.az, KAM.el].map(v => +v.toFixed(1)), leute: B.S.leute.map(q => q.tut + (q.g ? ':' + q.g.art : '')) };
  },
  // n moments of a step as one sheet
  async reihe(i, n = 12, spalten = 4, o = {}) {
    B.zu(i);
    B.spiel(true);
    B.springe();
    const zellen = [],
      d = B.D.dauer,
      bilder = [];
    // each cell plays on from the one before
    for (let k = 0; k < n; k++) {
      const bis = (d * (k + 0.5)) / n;
      zellen.push({
        vor: () => {
          while (B.i === i && B.tf < bis - 1e-3) B.takt(Math.min(0.05, bis - B.tf));
          const a = KAM.az * RAD,
            e = KAM.el * RAD,
            t = KAM.tgt,
            r = o.r || KAM.r;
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
  bild() {
    kamera();
    WB.bild();
  },
  setzeRand(q) {
    rand = q;
  },
};
window.SCHAU = SCHAU;
warte().then(ok => {
  SCHAU.lade('schuppen', {});
  SCHAU.bei(0, 1);
  window.FERTIG = true;
  if (!ok) console.log('Figuren fehlen');
});
