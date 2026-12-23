// The workbench page of one's own hands (gg/gg_selbst_kern.js): the tasks played by a script, seen through the worker's eyes.
//   node tools/werkbank/skizze_bild.mjs selbst mess="SELBST.anzeichnen()" saege="SELBST.saegen()"
import { WB } from "./buehne.js";
import { mat as bauMat } from "./bau.js";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
import { GGWERKZEUG } from "../../viz3/src/gg/gg_werkzeug.js";
import { GGSARME } from "../../viz3/src/gg/gg_selbst_arme.js";
import { GGSKERN } from "../../viz3/src/gg/gg_selbst_kern.js";
GGHAND.umgebung({
  scene: WB.scene,
  lade: WB.lade,
  boden: WB.boden,
  dirty: WB.dirty,
  mat: WB.mat,
  cam: null,
  schatten: true,
});
const T = WB.THREE,
  IDS = ["falko", "christoph", "sarah"],
  FIG = IDS.map((id) => GGHAND.figur(id));
let wer = 1,
  K = null;
const TOENE = [];
const U = {
  scene: WB.scene,
  mat: (o) => new T.MeshStandardMaterial(o),
  holz: bauMat ? bauMat("holz") : null,
  figur: () => FIG[wer],
  boden: () => 0,
  dirty() {},
  ton: (n, p, q) => TOENE.push([n, q]),
  lauf: () => ({ vol() {}, tempo() {}, aus() {} }),
  seite: () => U.as,
  as: 16 / 9,
};
const U2 = { mat: WB.mat, lade: WB.lade, dirty() {}, schatten: true };
const kam = (asp = U.as) => {
  const q = K.kam;
  WB.blick(q.p, q.z, q.fov, asp);
};
// where a point of the bench lies in the picture (−1 … 1): the script points at things as a hand with a mouse does
const zeig = (p) => {
  const q = K.kam;
  WB.blick(q.p, q.z, q.fov, U.as);
  const w = K.P.welt(p),
    v = new T.Vector3(w[0], w[2], -w[1]).project(WB.cam);
  K.zeiger(v.x, v.y);
};
const SELBST = {
  U,
  TOENE,
  FIG,
  get K() {
    return K;
  },
  // who works (0 Falko, 1 Christoph, 2 Sarah)
  get wer() {
    return wer;
  },
  set wer(n) {
    wer = n;
  },
  // as in the app: of oneself only the arms (an), or the whole person, to be looked at from outside
  ich(an) {
    FIG.forEach((f, i) => {
      const k = an && i === wer && K.kam;
      WB.scene.updateMatrixWorld(true);
      GGSARME.zeige(f, !!k, k && new T.Vector3(k.p[0], k.p[2], -k.p[1]));
    });
  },
  // a workplace made elsewhere (tools/werkbank/selbstbau.js)
  setze(k) {
    K = k;
  },
  neu(o = {}) {
    if (K) K.ende();
    wer = o.wer ?? 1;
    FIG.forEach((f, i) => (f.g.visible = i === wer));
    K = GGSKERN.bank(U, {
      ort: { x: 0, y: 0, z: 0, az: 90 + (o.blick || 0) },
      b: 0.08,
      h: 0.06,
      l: 0.874,
      name: "Kopfband",
      seed: 5,
      ...o,
    });
    return K;
  },
  // on by t seconds with the pointer at the point p(k) of the bench
  lauf(t, p, dt = 1 / 30) {
    const n = Math.max(1, Math.round(t / dt));
    for (let i = 0; i < n; i++) {
      if (p) zeig(typeof p === "function" ? p((i + 1) / n) : p);
      K.takt(dt);
    }
  },
  klick() {
    K.taste(true);
    K.takt(1 / 60);
    K.taste(false);
  },
  // the marking, with an error e (m); o.halt: stop in this phase after so many seconds
  zeichne(e = 0, nu = 0, auf) {
    const l = K.H.l,
      top = K.top,
      S = K.S;
    K.beginne("anzeichnen");
    const Q = [];
    const bild = (n) => auf && auf(n);
    if (S.ph === "null") {
      SELBST.lauf(0.7, [-l + 0.02, 0.03, top]);
      bild("null-daneben");
      SELBST.lauf(0.9, [-l + nu, 0.03, top]);
      bild("null");
    } else {
      SELBST.lauf(0.6, [-l, 0.03, top]);
      bild("haken");
    }
    SELBST.klick();
    SELBST.lauf(S.dauer * 0.5);
    bild("gleiten");
    while (S.ph === "gleiten") K.takt(1 / 30);
    SELBST.lauf(0.5, [-0.03, 0.03, top]);
    bild("strich-suchen");
    SELBST.lauf(0.8, [e, 0.03, top]);
    bild("strich");
    SELBST.klick();
    SELBST.lauf(0.5, [e, 0.03, top]);
    bild("strich-da");
    while (S.ph === "strich") K.takt(1 / 30);
    SELBST.lauf(0.7, [0.03, 0.03, top]);
    bild("winkel-suchen");
    SELBST.lauf(0.8, [e, 0.03, top]);
    bild("winkel");
    SELBST.klick();
    SELBST.lauf(0.3);
    bild("ziehen");
    while (S.ph === "ziehen") K.takt(1 / 30);
    SELBST.lauf(0.6);
    bild("kreuz");
    for (let i = 0; i < 90 && !K.fertig; i++) K.takt(1 / 30);
    return { ...K.fertig, Q };
  },
  // sawing with strokes of the time T and the side error e(k)
  saege(o = {}, auf) {
    const S = K.S,
      top = K.top,
      T0 = o.T || 1.3;
    K.beginne("saegen");
    const bild = (n) => auf && auf(n);
    SELBST.lauf(0.8, [S.linie + 0.03, 0.03, top]);
    bild("ansetzen-suchen");
    SELBST.lauf(0.7, [S.linie + 0.00105 + (o.x || 0), 0.03, top]);
    bild("ansetzen");
    SELBST.klick();
    let t = 0,
      n = 0;
    const v0 = K.P.zeig[1],
      L = (o.bei || [0.08, 0.3, 0.55, 0.8, 0.95]).slice();
    while (S.ph === "saegen" && t < 60) {
      t += 1 / 60;
      zeig([
        S.linie + 0.00105 + (o.x || 0) + (o.e ? o.e(S.K.S.d, t) : 0),
        0.03,
        top,
      ]);
      K.zeiger(
        o.senkrecht ? (S.u0 ? S.u0[0] : K.P.zeig[0]) : K.P.zeig[0],
        v0 + 0.36 * (1 - Math.cos((t / T0) * Math.PI * 2)),
      );
      K.takt(1 / 60);
      if (L.length && S.K.S.d > L[0] && Math.abs(S.s) < 0.05) {
        L.shift();
        bild("saegen " + Math.round(S.K.S.d * 100) + " %");
      }
      n++;
    }
    SELBST.lauf(0.25);
    bild("faellt");
    for (let i = 0; i < 120 && !K.fertig; i++) K.takt(1 / 30);
    bild("schau");
    return { ...K.fertig, sek: +t.toFixed(1), n };
  },
  // … as a sheet
  blatt(f, spalten = 4) {
    SELBST.ich(true);
    const z = [];
    const nimm = (n) => {
      const q = K.kam;
      z.push({
        k: { p: q.p.slice(), z: q.z.slice(), fov: q.fov },
        n,
        m: schnappschuss(),
      });
    };
    const w = f(nimm);
    WB.tafel(
      z.map((q) => ({
        vor: () => q.m(),
        von: q.k.p,
        nach: q.k.z,
        fov: q.k.fov,
        text: q.n,
        r: 1.2,
      })),
      spalten,
    );
    return w;
  },
  // one picture at the full size, stopped at the n-th of the moments
  eins(f, name) {
    SELBST.ich(true);
    let q = null;
    const w = f((n) => {
      if (n === name && !q) {
        kam();
        const k = K.kam;
        q = { m: schnappschuss(), p: k.p.slice(), z: k.z.slice(), fov: k.fov };
      }
    });
    if (q) {
      q.m();
      WB.blick(q.p, q.z, q.fov, WB.W / WB.H);
      WB.bild();
    }
    return w;
  },
  // stopped at one of the moments and seen from several sides (bench frame): [[von, nach, fov], …]
  seiten(f, name, L, spalten = 2) {
    let da = false;
    f((n) => {
      if (n !== name || da) return;
      da = true;
      WB.tafel(
        L.map(([v, z, fov]) => ({
          von: K.P.welt(v),
          nach: K.P.welt(z),
          fov: fov || 40,
          text: n,
          r: 2,
        })),
        spalten,
      );
    });
    return da;
  },
  // from anywhere: von, nach in the bench's frame (ich: as if the eyes were there, of oneself only the arms)
  von(v, n, fov = 45, ich = false) {
    SELBST.ich(ich);
    WB.blick(K.P.welt(v), K.P.welt(n), fov, WB.W / WB.H);
    WB.bild();
  },
};
// the scene as it is now, to be put back later (the sheet draws all cells at the end)
function schnappschuss() {
  const L = [];
  WB.scene.traverse((o) => {
    L.push([
      o,
      o.position.clone(),
      o.quaternion.clone(),
      o.scale.clone(),
      o.visible,
    ]);
  });
  const G = [];
  K.P.G.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    G.push([
      o.geometry,
      p.array.slice(),
      o.geometry.drawRange.count,
      o.isInstancedMesh ? o.instanceMatrix.array.slice() : null,
      o,
    ]);
  });
  const da = new Set(L.map((e) => e[0]));
  return () => {
    WB.scene.traverse((o) => {
      if (!da.has(o)) o.visible = false;
    });
    for (const [o, p, q, s, v] of L) {
      o.position.copy(p);
      o.quaternion.copy(q);
      o.scale.copy(s);
      o.visible = v;
      if (!o.parent && o !== WB.scene) continue;
    }
    for (const [g, a, n, im, o] of G) {
      if (g.attributes.position.array.length === a.length)
        g.attributes.position.array.set(a);
      g.setDrawRange(0, n);
      if (im) o.instanceMatrix.array.set(im);
    }
    WB.scene.updateMatrixWorld(true);
  };
}
window.SELBST = SELBST;
(async () => {
  for (let i = 0; i < 600 && !FIG.every((f) => f.da() || f.fehler); i++)
    await new Promise((r) => setTimeout(r, 50));
  // the tools' models come later than their stand-ins: once before the first picture
  for (const n of [
    "saege",
    "hammer",
    "bohrer",
    "vorbohrer",
    "akkuschrauber",
    "massband",
  ])
    if (GGWERKZEUG.BAU[n]) GGWERKZEUG.hol(n, U2);
  // … and in the hands of the one who works
  SELBST.neu();
  for (const w of ["anzeichnen", "saegen"]) {
    K.beginne(w);
    K.takt(0.02);
  }
  await new Promise((r) => setTimeout(r, 1200));
  // the near plane of the app's camera takes the own face away; here the head goes
  FIG.forEach((f) => f.rig && f.rig.n.Head.b.scale.setScalar(0.001));
  window.FERTIG = true;
})();
