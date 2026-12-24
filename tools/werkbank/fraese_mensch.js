// The workbench page of the man at the router (gg/gg_fs_fraese.js), without the app: the machine from its pure models, moved by its program, the board, the clamps, he. window.FM:
//   WB_GROSS=1800x1350 node --no-warnings tools/werkbank/skizze_bild.mjs fraese_mensch x="FM.bogen({ n: 16 })"          the whole film from its own camera
//        … x="FM.bogen({ n: 12, ab: 'wenden', bis: 'wenden', von: [-1.4, -0.4, 1.6], nach: [0, 0.4, 0.95], fov: 44, B: { l: 498, b: 300, h: 35 }, arm: true })"
//        … x="FM.rund('spannen-A', 0.7, { um: [0, 0.4, 1], r: 2.2 })"          one moment from four sides
//        … --js p="FM.pruef()"          hands more than 40 mm off, how fast hands and feet go, feet in the machine – three sizes
//        … x="FM.arten()"  x="FM.gang()"          the free hands themselves (gg/gg_hand.js F.frei)
import { WB } from "./buehne.js";
import { GGHAND } from "../../viz3/src/gg/gg_hand.js";
import { GGFZWEI } from "../../viz3/src/gg/gg_fertigung_zwei.js";
import { GGFKIT } from "../../viz3/src/gg/gg_fertigung_kit.js";
import { FMASS } from "../../viz3/src/fert/fert_mass.js";
import { FBRETT } from "../../viz3/src/fert/fert_brett.js";
import { FBAHN } from "../../viz3/src/fert/fert_bahn.js";
import { FFRAESE } from "../../viz3/src/fert/fert_mod_fraese.js";
import { FTEILE } from "../../viz3/src/fert/fert_mod_fraese_teile.js";
import { FLEIT } from "../../viz3/src/fert/fert_leitung.js";
import { FSTOFF } from "../../viz3/src/fert/fert_stoff.js";
import { FZELLE } from "../../viz3/src/fert/fert_mod_zelle.js";
import { FNETZ } from "../../viz3/src/fert/fert_netz.js";
import { GGFSFRAESE } from "../../viz3/src/gg/gg_fs_fraese.js";
globalThis.document ||= {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => new Proxy({}, { set: () => true, get: (t, k) => () => (/Gradient|Pattern/.test(k) ? { addColorStop() {} } : k === 'measureText' ? { width: 0 } : undefined) }), // prettier-ignore
  }),
};
globalThis.GGSCHAU = { an: false, wer: (id) => GGHAND.figur(id) };
GGHAND.umgebung({ scene: WB.scene, lade: WB.lade, boden: WB.boden, dirty: WB.dirty, mat: WB.mat, cam: null, schatten: true }); // prettier-ignore
const FIG = ["falko", "christoph"].map((id) => GGHAND.figur(id));
const G = new WB.THREE.Group();
WB.scene.add(G);
const FM = {
  FIG,
  // every kind of free hand (gg/gg_hand.js F.frei) at a table 0.9 high: one sheet
  arten() {
    const T = WB.kasten([-1.6, 1.6, -0.75, 0, 0.86, 0.9]);
    const kugel = [0, 1].map(() =>
      WB.kasten([-0.008, 0.008, -0.008, 0.008, -0.008, 0.008], {
        color: 0x2255ee,
      }),
    );
    const F = [
      [
        "flach beide",
        { l: [0.2, -0.25, 0.9], r: [-0.2, -0.25, 0.9], oben: true },
      ],
      ["flach weit", { l: [0.3, -0.6, 0.9], r: [-0.3, -0.6, 0.9], oben: true }],
      [
        "greif oben",
        { r: [-0.2, -0.25, 0.98], rh: { art: "greif" }, oben: true },
      ],
      ["greif seite", { r: [-0.2, -0.25, 1.05], l: [0.2, -0.25, 1.05] }],
      ["spitz", { r: [-0.1, -0.3, 0.9], rh: { art: "spitz" } }],
      [
        "spitz schirm",
        {
          r: [-0.1, -0.35, 1.3],
          rh: { art: "spitz", f: [0.1, -1, 0.1], n: [0, -0.2, -1] },
        },
      ],
      [
        "haken",
        {
          l: [0.18, -0.2, 1.05],
          r: [-0.18, -0.2, 1.05],
          lh: { art: "haken" },
          rh: { art: "haken" },
        },
      ],
      [
        "kante",
        {
          l: [0.18, -0.2, 0.94],
          r: [-0.18, -0.2, 0.94],
          lh: { art: "kante" },
          rh: { art: "kante" },
        },
      ],
      ["tief", { l: [0.2, 0.1, 0.35], r: [-0.2, 0.1, 0.35], oben: true }],
      ["eine flach", { r: [-0.2, -0.5, 0.9], oben: true }],
      ["hoch", { l: [0.2, -0.2, 1.75], r: [-0.2, -0.2, 1.75] }],
      ["faust", { r: [-0.15, -0.3, 0.98], rh: { art: "faust" }, oben: true }],
    ];
    const Z = F.map(([text, w]) => {
      const q = {
        von: [-1.1, -1.45, 1.75],
        nach: [0, 0.0, 1.0],
        fov: 40,
        text,
      };
      q.vor = () => {
        T.visible = text !== "tief";
        const P = { x: 0, y: 0.32, az: 180, an: w.r || w.l };
        const h = (p, x) =>
          p ? Object.assign({ p, oben: !!w.oben }, x) : null;
        P.hand = { L: h(w.l, w.lh), R: h(w.r, w.rh) };
        for (const [i, p] of [w.l, w.r].entries())
          if (p) kugel[i].position.copy(WB.V(...p));
        FIG[0].g.visible = false;
        for (let i = 0; i < 30; i++) GGFZWEI.arbeit(G, [P, null], 1 / 30);
        q.text =
          text +
          " " +
          Math.round(1000 * FIG[0].mess.hand) +
          " mm " +
          Math.round(FIG[0].mess.gelenk) +
          "°";
      };
      return q;
    });
    WB.tafel(Z, 4);
    return Z.map((z) => z.text);
  },
};
// ---------------------------------------------------------------- the router ----------------------------------------------------------------
const { Z0 } = FMASS,
  W = FMASS,
  M = FFRAESE,
  ort = (x, y, z, w) => w.set(x, z, -y),
  TISCH = [-0.86, 0.3, M.TISCH.h];
let FEST = null,
  R = null;
function rig(B, o = {}) {
  if (R) R.G.removeFromParent();
  if (!FEST) FEST = { m: M.bau().netze, g: FTEILE.gestell(), t: M.beistell() };
  const g = (R = { G: new WB.THREE.Group(), wz: {} });
  WB.scene.add(g.G);
  for (const t of [
    "fest",
    "portal",
    "schlitten",
    "pinole",
    "spindel",
    "absaug",
  ])
    g[t] = FSTOFF.gruppe(FEST.m, t);
  g.G.add(g.fest, FSTOFF.gruppe(FEST.g, "fest"), g.portal);
  g.portal.add(g.schlitten);
  g.schlitten.add(g.pinole, g.absaug);
  g.dreh = new WB.THREE.Group();
  ort(0, W.VOR, 0, g.dreh.position);
  ort(0, -W.VOR, 0, g.spindel.position);
  g.dreh.add(g.spindel);
  g.pinole.add(g.dreh);
  for (const w of FBAHN.SLOT) {
    const q = M.werkzeug(w, { r: B.rr, winkel: FBRETT.schraeg(B) });
    if (q && q.netze) g.G.add((g.wz[w] = FSTOFF.gruppe(q.netze, "wz")));
  }
  const r = FBRETT.roh(B),
    k = M.klemmen(r.l, r.b),
    sp = new WB.THREE.Group(),
    p = FBAHN.platz(B, r)[0];
  g.spann = {};
  for (const t of ["spann", "spannX", "spannY"])
    sp.add((g.spann[t] = FSTOFF.gruppe(k.netze, t)));
  ort(p[0], p[1], Z0, sp.position);
  g.G.add(sp);
  g.leitung = FLEIT.neu();
  g.leit = FSTOFF.gruppe(g.leitung.netze, "leit");
  g.G.add(g.leit);
  const wagen = FSTOFF.gruppe(FEST.t, "wagen");
  ort(TISCH[0], TISCH[1], 0, wagen.position);
  g.G.add(wagen);
  g.prog = FBAHN.programm(B, { mass: o.mass || "tippen", arm: !!o.arm });
  // the board: its upper side light, the lower one darker, so that one sees which is up
  const N = FNETZ.neu();
  N.teil("fest");
  FZELLE.brett(N, 0, 0, -r.dicke / 2000, {
    l: r.l / 1000,
    b: r.b / 1000,
    h: r.dicke / 1000,
    n: 12,
  });
  g.brett = new WB.THREE.Group();
  g.brett.add(FSTOFF.gruppe(N.fertig(), "fest"));
  const V = (...a) => new WB.THREE.Vector3(...a);
  g.brett.userData.ghBox = {
    c: V(0, 0, 0),
    a: [V(1, 0, 0), V(0, 0, 1), V(0, 1, 0)],
    h: [r.l / 2000, r.b / 2000, r.dicke / 2000],
  };
  g.G.add(g.brett);
  g.H = GGFSFRAESE.neu(g.prog, { arm: !!o.arm, tisch: TISCH });
  g.teile = GGFSFRAESE.teile(g.G);
  for (const f of FIG) (f.traegt(null), (f.g.visible = false));
  return g;
}
const WO = {};
function moment(t, schau = -1) {
  const g = R,
    w = FBAHN.stelle(g.prog, Math.min(t, g.prog.t), WO),
    H = g.H;
  ort(0, w.y - W.VOR, 0, g.portal.position);
  ort(w.x, 0, 0, g.schlitten.position);
  ort(0, 0, w.n, g.pinole.position);
  ort(0, 0, Z0 + w.absaug, g.absaug.position);
  for (const k of FBAHN.SLOT) {
    const o = g.wz[k];
    if (!o) continue;
    const L = W.LAENGE[k],
      i = W.NR[k] - 1;
    if (k === w.wz) ort(w.x, w.y, w.n - L, o.position);
    else ort(W.MAG.x[i], W.MAG.y, W.GREIF - L, o.position);
  }
  g.leitung.biege({ x: w.x, y: w.y, n: w.n, b: Z0 + w.absaug });
  H.w = w;
  GGFSFRAESE.stelle(H, t, schau, g.brett);
  ort(-W.HUB * (1 - H.zu[0]), 0, 0, g.spann.spannX.position);
  ort(0, -W.HUB * (1 - H.zu[1]), 0, g.spann.spannY.position);
  ort(...H.b0.p, g.brett.position);
  g.brett.quaternion.copy(H.b0.q);
  g.teile.stelle(H);
  g.G.updateMatrixWorld(true);
  return H;
}
// how fast the film runs in a step (gg_fertigung_fraese.js tempoVon)
const tempo = (s, soll = 10) => {
  const m =
    GGFSFRAESE.sekunden(s, R.H.arm) || (s.P && s.art !== "wechsel" ? 0 : 3.4);
  return m ? Math.min(soll, Math.max(1, s.t / m)) : soll;
};
const DT = 1 / 30;
// the film from second t0 of the program to t1, picture by picture
function lauf(t0, t1, je) {
  let t = t0;
  while (t < t1 - 1e-6) {
    const s = R.prog.schritte.findLast((q) => q.t0 <= t + 1e-9);
    // (what the machine does alone goes by in leaps: nothing of his happens there)
    t = Math.min(
      t1,
      t + (s.art === "bahn" ? Math.max(s.t / 45, 1) : DT * tempo(s)),
    );
    const H = moment(t);
    GGFZWEI.arbeit(R.G, H.leute, DT);
    if (je) je(s, t, H);
  }
  return t;
}
const BR = (B) =>
  FBRETT.ok(
    Object.assign(
      { l: 398, b: 250, h: 30, rille: true, unten: "schweizer" },
      B,
    ),
  );
const seite = { p: [-1.35, -0.42, 1.68], z: [0.02, 0.42, 0.98], fov: 46 };
Object.assign(FM, {
  schritte: (B) =>
    FBAHN.programm(BR(B), {})
      .schritte.map((s) => s.id + " " + s.t.toFixed(1))
      .join(" · "),
  bogen(o = {}) {
    const g = rig(BR(o.B), o),
      S = g.prog.schritte,
      wer = S.filter((s) =>
        o.alles ? true : s.art !== "bahn" && s.art !== "wechsel",
      ),
      a = o.ab ? wer.findIndex((s) => s.id === o.ab) : 0,
      e = o.bis ? wer.findIndex((s) => s.id === o.bis) : wer.length - 1,
      L = wer.slice(a, e + 1),
      T = L.map((s) => s.t / tempo(s)),
      sum = T.reduce((x, y) => x + y, 0),
      n = o.n || 16,
      Z = [];
    let t = Math.max(0, L[0].t0 - (a ? 0.4 * tempo(L[0]) : 0));
    moment(t);
    GGFZWEI.arbeit(g.G, g.H.leute, 0);
    for (let i = 0; i < n; i++) {
      let x = ((i + 0.5) / n) * sum,
        k = 0;
      while (k < L.length - 1 && x > T[k]) x -= T[k++];
      const ziel = L[k].t0 + (x / T[k]) * L[k].t,
        q = {
          text: "",
          von: o.von || seite.p,
          nach: o.nach || seite.z,
          fov: o.fov || seite.fov,
        };
      q.vor = () => {
        t = lauf(t, ziel);
        const b = !o.von && GGFSFRAESE.blick(g.H);
        if (b) [q.von, q.nach, q.fov] = GGFSFRAESE.BLICKE[b][o.kam || 0];
        q.text =
          L[k].id +
          " " +
          (x / T[k]).toFixed(2) +
          " " +
          Math.round(1000 * FIG[0].mess.hand) +
          " " +
          Math.round(FIG[0].mess.gelenk) +
          "°" +
          (b ? " " + b : "");
      };
      Z.push(q);
    }
    WB.tafel(Z, o.spalten || 4);
    return Z.map((q) => q.text).join(" | ");
  },
  rund(id, u = 0.5, o = {}) {
    const g = rig(BR(o.B), o),
      s = g.prog.schritte.find((q) => q.id === id),
      m = o.um || [0, 0.4, 1],
      r = o.r || 2.2;
    moment(Math.max(0, s.t0 - 1));
    GGFZWEI.arbeit(g.G, g.H.leute, 0);
    lauf(Math.max(0, s.t0 - 1), s.t0 + u * s.t);
    WB.tafel((o.winkel || [250, 200, 300, 20]).map((w) => ({ von: [m[0] + r * Math.sin((w * Math.PI) / 180), m[1] + r * Math.cos((w * Math.PI) / 180), m[2] + (o.hoch ?? 0.6)], nach: m, fov: o.fov || 40, text: `${id} ${u} von ${w}°` })), 2); // prettier-ignore
    return Math.round(1000 * FIG[0].mess.hand);
  },
});
window.FM = FM;
const warte = async () => {
  for (let i = 0; i < 1200 && !FIG.every((f) => f.da() || f.fehler); i++)
    await new Promise((r) => setTimeout(r, 25));
  window.FERTIG = true;
};
warte();
FM.probe = () => {
  const P = {
    x: 0,
    y: 0.32,
    az: 180,
    an: [0, -0.6, 0.9],
    hand: {
      L: { p: [0.3, -0.6, 0.9], oben: true },
      R: { p: [-0.3, -0.6, 0.9], oben: true },
    },
  };
  for (let i = 0; i < 30; i++) {
    globalThis.FREIDBG = i === 29;
    GGFZWEI.arbeit(G, [P, null], 1 / 30);
  }
  return FIG[0].rig.mass;
};
// walking with a hand on the table, places that jump, a thing taken up: does anything jump? (a strip of pictures, the fastest a wrist and a foot go)
FM.gang = (von = 0, bis = 7, n = 16) => {
  const T = WB.kasten([-1.6, 1.6, -0.75, 0, 0.86, 0.9]);
  const V3 = WB.THREE.Vector3,
    brett = WB.kasten([-0.2, 0.2, -0.125, 0.125, 0, 0.033]);
  brett.userData.ghBox = {
    c: new V3(),
    a: [new V3(1, 0, 0), new V3(0, 0, 1), new V3(0, 1, 0)],
    h: [0.2, 0.125, 0.0165],
  };
  brett.userData.pkt = { l: [0.2, 0, 0], r: [-0.2, 0, 0], lokal: true };
  const lage = (t) => {
    const P = {
      x: 0,
      y: 0.32,
      az: 180,
      an: null,
      e: null,
      pkt: null,
      hand: null,
    };
    brett.position.copy(WB.V(0.75, -0.3, 0.917));
    if (t < 2) {
      P.x = -1 + 1.1 * t * 0.75;
      P.az = 150;
      P.hand = { L: null, R: { p: [P.x - 0.15, -0.2, 0.9], oben: true } };
    } else if (t < 3) {
      P.x = 0.65;
      P.hand = {
        L: { p: [0.8, -0.1, 0.9], oben: true },
        R: { p: [0.5, -0.45, 0.9], art: "spitz" },
      };
    } else if (t < 4) {
      P.x = 0.75;
      P.hand = {
        L: { p: [0.95, -0.3, 0.92], art: "kante" },
        R: { p: [0.55, -0.3, 0.92], art: "kante" },
      };
    } else if (t < 6) {
      const k = Math.min(1, (t - 4) / 0.8);
      P.x = 0.75 - Math.max(0, t - 4.8) * 1.1;
      P.e = brett;
      P.pkt = brett.userData.pkt;
      P.hand = { L: null, R: null };
      brett.position.copy(WB.V(P.x, -0.3 + 0.24 * k, 0.917 + 0.15 * k));
    } else {
      P.x = 0.75 - 1.2 * 1.1;
      brett.position.copy(WB.V(0.3, -0.3, 0.917));
    }
    P.an =
      P.hand && P.hand.R
        ? P.hand.R.p
        : [brett.position.x, -brett.position.z, brett.position.y];
    return P;
  };
  const f = FIG[0],
    DT = 1 / 30,
    v = { hand: 0, fuss: 0, wo: "" },
    alt = {};
  f.g.visible = false;
  let t = 0;
  const w = new V3(),
    schritt = () => {
      const P = lage(t);
      WB.scene.updateMatrixWorld(true);
      GGFZWEI.arbeit(G, [P, null], DT);
      f.g.updateMatrixWorld(true);
      for (const k of ["LeftHand", "RightHand", "LeftFoot", "RightFoot"]) {
        f.rig.n[k].b.getWorldPosition(w);
        if (alt[k]) {
          const s = w.distanceTo(alt[k]) / DT;
          if (globalThis.SPUR && s > SPUR)
            console.log(t.toFixed(3), k, s.toFixed(2));
          const a = /Hand/.test(k) ? "hand" : "fuss";
          if (!(t < 0.1) && s > v[a])
            ((v[a] = +s.toFixed(2)), (v[a + "_t"] = k + " " + t.toFixed(2)));
        }
        alt[k] = (alt[k] || new V3()).copy(w);
      }
      t += DT;
    };
  while (t < von) schritt();
  const Z = Array.from({ length: n }, (_, i) => {
    const q = {
      von: [-1.6, -2.2, 1.8],
      nach: [0, 0.0, 0.95],
      fov: 44,
      text: "",
    };
    q.vor = () => {
      while (t < von + ((i + 0.5) / n) * (bis - von)) schritt();
      q.text = t.toFixed(2) + " " + Math.round(1000 * f.mess.hand);
    };
    return q;
  });
  WB.tafel(Z, 4);
  T.removeFromParent();
  brett.removeFromParent();
  return v;
};
